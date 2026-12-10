import React, { useRef, useState, useEffect } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  query,
  where,
  updateDoc,
  serverTimestamp,
  deleteDoc,
  setDoc,
} from 'firebase/firestore';
import {
  Check,
  CheckCheck,
  Copy,
  Heart,
  Mic,
  MoreVertical,
  Paperclip,
  Pause,
  Pencil,
  Phone,
  Play,
  Send,
  Sparkles,
  Trash2,
  X,
  ZoomIn,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType, resizeImageToBlob, triggerHaptic } from '../lib/firebase';
import type { CallType, ChatMessage, Couple, CoupleCall, UserProfile } from '../types/falex';
import { CallModal } from './CallModal';

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const ChatScreen: React.FC<{
  profile: UserProfile;
  couple: Couple;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}> = ({ profile, couple, onToast }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);

  // Active call state
  const [activeCall, setActiveCall] = useState<CoupleCall | null>(null);
  const [startingCall, setStartingCall] = useState(false);

  // Media attachment state
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Voice note recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordIntervalRef = useRef<number | null>(null);

  // Audio message playback state
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const [audioProgress, setAudioProgress] = useState<{ [id: string]: number }>({});

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Long-press action menu & editing state
  const [menuMessage, setMenuMessage] = useState<ChatMessage | null>(null);
  const [editingMessage, setEditingMessage] = useState<ChatMessage | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const pressOriginRef = useRef<{ x: number; y: number } | null>(null);

  const isP1 = couple.partner1Id === profile.uid;
  const partnerId = isP1 ? couple.partner2Id : couple.partner1Id;
  const partnerName = isP1 ? couple.partner2Name || 'Partner' : couple.partner1Name;
  const partnerPhoto = isP1 ? couple.partner2Photo : couple.partner1Photo;

  // Real-time Messages listener
  const lastMsgKeyRef = useRef<string>('');
  useEffect(() => {
    const q = query(
      collection(db, 'messages'),
      where('coupleId', '==', couple.id),
      where('partnerIds', 'array-contains', profile.uid)
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as ChatMessage));
        list.sort((a, b) => (a.createdAt?.toMillis() || 0) - (b.createdAt?.toMillis() || 0));
        setMessages(list);

        // Mark unread partner messages as read
        list.forEach((m) => {
          if (m.senderId !== profile.uid && m.status !== 'read') {
            updateDoc(doc(db, 'messages', m.id), {
              status: 'read',
              updatedAt: serverTimestamp(),
            }).catch(() => {});
          }
        });

        const nextKey = list.length > 0 ? `${list.length}:${list[list.length - 1].id}` : '';
        if (nextKey && nextKey !== lastMsgKeyRef.current) {
          const isInitial = lastMsgKeyRef.current === '';
          lastMsgKeyRef.current = nextKey;
          window.requestAnimationFrame(() => {
            messagesEndRef.current?.scrollIntoView({
              behavior: isInitial ? 'auto' : 'smooth',
            });
          });
        }
      },
      () => {}
    );
    return unsub;
  }, [couple.id, profile.uid]);

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current !== null) {
        window.clearTimeout(longPressTimerRef.current);
      }
    };
  }, []);

  // Audio Playback Handler
  const handleTogglePlayAudio = (msgId: string, audioUrl: string) => {
    if (playingAudioId === msgId) {
      audioPlayerRef.current?.pause();
      setPlayingAudioId(null);
      return;
    }

    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
    }

    const audio = new Audio(audioUrl);
    audioPlayerRef.current = audio;
    setPlayingAudioId(msgId);

    audio.ontimeupdate = () => {
      if (audio.duration) {
        const pct = (audio.currentTime / audio.duration) * 100;
        setAudioProgress((prev) => ({ ...prev, [msgId]: pct }));
      }
    };

    audio.onended = () => {
      setPlayingAudioId(null);
      setAudioProgress((prev) => ({ ...prev, [msgId]: 0 }));
    };

    audio.play().catch(() => {
      setPlayingAudioId(null);
    });
  };

  // Image Selection Handler
  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const blob = await resizeImageToBlob(file, 960, 0.82);
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          setSelectedImage(reader.result);
          triggerHaptic(8, profile.hapticsEnabled);
        }
      };
      reader.readAsDataURL(blob);
    } catch {
      onToast('error', 'Unable to process image. Try another photo.');
    }
  };

  // Start Voice Recording
  const startVoiceRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingSeconds(0);
      triggerHaptic(14, profile.hapticsEnabled);

      recordIntervalRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch {
      onToast('info', 'Microphone permission required to record voice notes.');
    }
  };

  // Cancel Voice Recording
  const cancelVoiceRecording = () => {
    if (recordIntervalRef.current) {
      clearInterval(recordIntervalRef.current);
      recordIntervalRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    setRecordingSeconds(0);
    audioChunksRef.current = [];
    triggerHaptic(8, profile.hapticsEnabled);
  };

  // Send Voice Note
  const sendVoiceRecording = async () => {
    if (recordIntervalRef.current) {
      clearInterval(recordIntervalRef.current);
      recordIntervalRef.current = null;
    }

    if (!mediaRecorderRef.current) return;

    const durationSnapshot = recordingSeconds;
    mediaRecorderRef.current.onstop = async () => {
      const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
      const reader = new FileReader();
      reader.onloadend = async () => {
        if (typeof reader.result === 'string') {
          const msgId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
          try {
            await setDoc(doc(db, 'messages', msgId), {
              id: msgId,
              coupleId: couple.id,
              partnerIds: couple.partnerIds,
              senderId: profile.uid,
              senderName: (profile.displayName || 'Me').slice(0, 80),
              senderPhoto: (profile.photoURL || '').slice(0, 250000),
              text: '',
              mediaUrl: reader.result,
              mediaType: 'audio',
              audioDuration: durationSnapshot,
              isFavorite: false,
              status: 'sent',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            triggerHaptic(10, profile.hapticsEnabled);
          } catch (error) {
            handleFirestoreError(error, OperationType.CREATE, 'messages');
            onToast('error', 'Failed to send voice note.');
          }
        }
      };
      reader.readAsDataURL(audioBlob);
    };

    mediaRecorderRef.current.stop();
    setIsRecording(false);
    setRecordingSeconds(0);
  };

  // Send Message (Text and/or Image) or Save Edited Message
  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const text = inputText.trim();

    if (editingMessage) {
      if (!text && editingMessage.mediaType !== 'image') {
        onToast('info', 'Message cannot be empty. Tap Unsend to remove it.');
        return;
      }
      if (text === editingMessage.text) {
        setEditingMessage(null);
        setInputText('');
        return;
      }
      setSending(true);
      const target = editingMessage;
      try {
        await updateDoc(doc(db, 'messages', target.id), {
          text,
          isEdited: true,
          editedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setEditingMessage(null);
        setInputText('');
        triggerHaptic(10, profile.hapticsEnabled);
        onToast('success', 'Message updated');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `messages/${target.id}`);
        onToast('error', 'Failed to edit message.');
      } finally {
        setSending(false);
      }
      return;
    }

    if (!text && !selectedImage) return;

    setSending(true);
    const mediaToSend = selectedImage || '';
    const typeToSend = selectedImage ? 'image' : 'text';

    setInputText('');
    setSelectedImage(null);

    try {
      const msgId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      await setDoc(doc(db, 'messages', msgId), {
        id: msgId,
        coupleId: couple.id,
        partnerIds: couple.partnerIds,
        senderId: profile.uid,
        senderName: (profile.displayName || 'Me').slice(0, 80),
        senderPhoto: (profile.photoURL || '').slice(0, 250000),
        text,
        mediaUrl: mediaToSend,
        mediaType: typeToSend,
        isFavorite: false,
        status: 'sent',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      triggerHaptic(10, profile.hapticsEnabled);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'messages');
      onToast('error', 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  // Start Audio Call
  const handleStartCall = async (callType: CallType = 'audio') => {
    if (startingCall || activeCall) return;
    if (!partnerId || couple.partnerIds.length !== 2) {
      onToast('error', 'Connect with your partner before making a call.');
      return;
    }

    setStartingCall(true);
    triggerHaptic(16, profile.hapticsEnabled);
    const callId = `call_${couple.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const newCall: CoupleCall = {
      id: callId,
      coupleId: couple.id,
      partnerIds: couple.partnerIds,
      callerId: profile.uid,
      callerName: (profile.displayName || 'Me').slice(0, 80),
      callerPhoto: (profile.photoURL || '').slice(0, 250000),
      receiverId: partnerId,
      receiverName: (partnerName || 'Partner').slice(0, 80),
      callType,
      status: 'ringing',
    };

    try {
      await setDoc(doc(db, 'calls', callId), {
        ...newCall,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setActiveCall(newCall);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `calls/${callId}`);
      onToast('error', `Unable to initiate ${callType} call.`);
    } finally {
      setStartingCall(false);
    }
  };

  // Message Reaction toggle
  const handleToggleFavorite = async (msg: ChatMessage) => {
    try {
      await updateDoc(doc(db, 'messages', msg.id), {
        isFavorite: !msg.isFavorite,
        updatedAt: serverTimestamp(),
      });
      triggerHaptic(8, profile.hapticsEnabled);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `messages/${msg.id}`);
    }
  };

  // Long-press handlers
  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    pressOriginRef.current = null;
  };

  const openMessageMenu = (msg: ChatMessage) => {
    triggerHaptic(16, profile.hapticsEnabled);
    setMenuMessage(msg);
  };

  const handlePointerDown = (e: React.PointerEvent, msg: ChatMessage) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    clearLongPress();
    pressOriginRef.current = { x: e.clientX, y: e.clientY };
    longPressTimerRef.current = window.setTimeout(() => {
      openMessageMenu(msg);
      pressOriginRef.current = null;
    }, 450);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!pressOriginRef.current) return;
    const dx = Math.abs(e.clientX - pressOriginRef.current.x);
    const dy = Math.abs(e.clientY - pressOriginRef.current.y);
    if (dx > 10 || dy > 10) {
      clearLongPress();
    }
  };

  const handleStartEdit = (msg: ChatMessage) => {
    setMenuMessage(null);
    setSelectedImage(null);
    setEditingMessage(msg);
    setInputText(msg.text || '');
    window.setTimeout(() => {
      inputRef.current?.focus();
    }, 60);
  };

  const handleCancelEdit = () => {
    setEditingMessage(null);
    setInputText('');
  };

  const handleUnsendMessage = async (msg: ChatMessage) => {
    if (msg.senderId !== profile.uid) return;
    setMenuMessage(null);
    if (editingMessage?.id === msg.id) {
      setEditingMessage(null);
      setInputText('');
    }
    try {
      await deleteDoc(doc(db, 'messages', msg.id));
      triggerHaptic(14, profile.hapticsEnabled);
      onToast('info', 'Message unsent');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `messages/${msg.id}`);
      onToast('error', 'Could not unsend message.');
    }
  };

  const handleCopyMessage = async (msg: ChatMessage) => {
    setMenuMessage(null);
    if (!msg.text) return;
    try {
      await navigator.clipboard.writeText(msg.text);
      triggerHaptic(8, profile.hapticsEnabled);
      onToast('success', 'Copied to clipboard');
    } catch {
      onToast('error', 'Unable to copy text.');
    }
  };

  return (
    <div className="flex flex-col h-[calc(100dvh-7.5rem)] max-w-3xl mx-auto rounded-3xl bg-theme-card border border-white/10 overflow-hidden shadow-2xl relative">
      {/* WhatsApp Style Top Header */}
      <div className="px-4 py-3 bg-theme-deep border-b border-white/10 flex items-center justify-between shrink-0 shadow-md">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative shrink-0">
            <img
              src={partnerPhoto || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
              alt={partnerName}
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-full object-cover border-2 border-theme-accent/60 shadow"
            />
            <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-theme-deep" />
          </div>

          <div className="min-w-0">
            <h1 className="font-display font-semibold text-sm sm:text-base text-theme-text truncate">
              {partnerName}
            </h1>
            <p className="text-[11px] text-emerald-400 font-medium flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Online
            </p>
          </div>
        </div>

        {/* WhatsApp Audio Call Button */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => handleStartCall('audio')}
            className="w-10 h-10 rounded-full bg-white/5 hover:bg-white/10 text-theme-text flex items-center justify-center transition-colors border border-white/10 shadow-sm"
            title="Start Audio Call"
            aria-label="Start Audio Call"
          >
            <Phone className="w-4 h-4 text-theme-accent" />
          </button>
        </div>
      </div>

      {/* Messages Scroll Feed with Theme Wallpaper */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5 bg-radial from-theme-elevated/40 to-theme-bg/90">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4">
            <div className="w-16 h-16 rounded-3xl bg-theme-elevated border border-white/10 flex items-center justify-center text-theme-accent mb-3 shadow-xl">
              <Sparkles className="w-7 h-7 animate-pulse" />
            </div>
            <h2 className="font-display font-semibold text-lg text-theme-text">Your Private Space</h2>
            <p className="mt-1 text-xs text-theme-muted max-w-xs leading-relaxed">
              Send messages, share photos, record voice notes, or make live audio calls with {partnerName}. Long press any message to edit or unsend.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.senderId === profile.uid;
            const isAudio = msg.mediaType === 'audio';
            const isImage = msg.mediaType === 'image';
            const isCall = msg.mediaType === 'call';
            const isEditingTarget = editingMessage?.id === msg.id;

            return (
              <div
                key={msg.id}
                className={`flex items-end gap-2 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}
              >
                {!isMe && (
                  <img
                    src={msg.senderPhoto || partnerPhoto}
                    alt={msg.senderName}
                    referrerPolicy="no-referrer"
                    className="w-7 h-7 rounded-full object-cover shrink-0 mb-1"
                  />
                )}

                <div
                  onPointerDown={(e) => handlePointerDown(e, msg)}
                  onPointerMove={handlePointerMove}
                  onPointerUp={clearLongPress}
                  onPointerCancel={clearLongPress}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    clearLongPress();
                    openMessageMenu(msg);
                  }}
                  className={`max-w-[82%] sm:max-w-[70%] rounded-2xl relative group shadow-lg transition-all select-none touch-pan-y ${
                    isCall
                      ? 'w-full max-w-sm mx-auto bg-theme-elevated border border-theme-accent/30 p-3.5 text-center my-2'
                      : isMe
                        ? 'bg-gradient-to-r from-theme-accent to-theme-accent2 text-white rounded-br-none p-3'
                        : 'bg-theme-elevated border border-white/10 text-theme-text rounded-bl-none p-3'
                  } ${isEditingTarget ? 'ring-2 ring-theme-accent ring-offset-2 ring-offset-theme-bg' : ''}`}
                >
                  {/* Image Attachment View */}
                  {isImage && msg.mediaUrl && (
                    <div className="mb-2 rounded-xl overflow-hidden cursor-pointer relative group/img">
                      <img
                        src={msg.mediaUrl}
                        alt="Shared media"
                        onClick={() => setLightboxImage(msg.mediaUrl)}
                        className="w-full max-h-72 object-cover rounded-xl hover:opacity-95 transition-opacity"
                      />
                      <div className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/60 text-white opacity-0 group-hover/img:opacity-100 transition-opacity">
                        <ZoomIn className="w-4 h-4" />
                      </div>
                    </div>
                  )}

                  {/* Voice Note View (WhatsApp Style) */}
                  {isAudio && msg.mediaUrl && (
                    <div className="flex items-center gap-3 py-1 min-w-[200px]">
                      <button
                        type="button"
                        onClick={() => handleTogglePlayAudio(msg.id, msg.mediaUrl)}
                        className="w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center shrink-0 transition-colors shadow"
                        aria-label={playingAudioId === msg.id ? 'Pause' : 'Play voice note'}
                      >
                        {playingAudioId === msg.id ? (
                          <Pause className="w-5 h-5 fill-current" />
                        ) : (
                          <Play className="w-5 h-5 fill-current ml-0.5" />
                        )}
                      </button>

                      <div className="flex-1 min-w-0">
                        {/* Audio Progress Bar */}
                        <div className="w-full h-1.5 bg-white/20 rounded-full overflow-hidden">
                          <div
                            style={{ width: `${audioProgress[msg.id] || 0}%` }}
                            className="h-full bg-white rounded-full transition-all duration-100"
                          />
                        </div>
                        <div className="flex items-center justify-between text-[10px] mt-1 text-white/80">
                          <span>Voice note</span>
                          <span>{msg.audioDuration ? formatTimer(msg.audioDuration) : '0:00'}</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Call Log Message View */}
                  {isCall && (
                    <div className="flex items-center justify-between gap-3 text-left">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-full bg-theme-accent/20 text-theme-accent flex items-center justify-center shrink-0">
                          <Phone className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-theme-text">{msg.text}</p>
                          <p className="text-[10px] text-theme-muted">Tap to call back · Long press for options</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleStartCall('audio')}
                        className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-xs font-semibold text-white shadow hover:opacity-95"
                      >
                        Call
                      </button>
                    </div>
                  )}

                  {/* Text Message Content */}
                  {!isCall && msg.text && (
                    <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">{msg.text}</p>
                  )}

                  {/* Message Meta: Time, Edited badge & WhatsApp Checkmarks */}
                  {!isCall && (
                    <div
                      className={`mt-1 flex items-center justify-end gap-1.5 text-[10px] ${
                        isMe ? 'text-white/80' : 'text-theme-muted'
                      }`}
                    >
                      {msg.isEdited && (
                        <span className="italic opacity-85">Edited</span>
                      )}

                      <span>
                        {msg.createdAt?.toDate
                          ? msg.createdAt.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                          : 'Just now'}
                      </span>

                      {/* WhatsApp Double Checkmarks */}
                      {isMe && (
                        <span>
                          {msg.status === 'read' ? (
                            <CheckCheck className="w-3.5 h-3.5 text-cyan-300" />
                          ) : msg.status === 'delivered' ? (
                            <CheckCheck className="w-3.5 h-3.5 text-white/70" />
                          ) : (
                            <Check className="w-3.5 h-3.5 text-white/70" />
                          )}
                        </span>
                      )}

                      {/* Heart Reaction */}
                      <button
                        type="button"
                        onClick={() => handleToggleFavorite(msg)}
                        className={`ml-0.5 transition-opacity ${
                          msg.isFavorite ? 'opacity-100 text-rose-200' : 'opacity-0 group-hover:opacity-100 focus:opacity-100'
                        }`}
                        aria-label="Heart message"
                      >
                        <Heart className={`w-3.5 h-3.5 ${msg.isFavorite ? 'fill-current' : ''}`} />
                      </button>

                      {/* Quick Options Menu Trigger for Desktop / Accessibility */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openMessageMenu(msg);
                        }}
                        className="opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity p-0.5 rounded hover:bg-white/10"
                        aria-label="Message options"
                      >
                        <MoreVertical className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Editing Message Banner */}
      {editingMessage && (
        <div className="px-4 py-2 bg-theme-elevated border-t border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-xl bg-theme-accent/20 text-theme-accent flex items-center justify-center shrink-0">
              <Pencil className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-theme-accent">Editing message</p>
              <p className="text-xs text-theme-muted truncate">{editingMessage.text || 'Photo caption'}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCancelEdit}
            className="p-1.5 rounded-full bg-white/10 text-theme-muted hover:text-theme-text transition-colors shrink-0"
            aria-label="Cancel edit"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Selected Image Preview (Prior to sending) */}
      {selectedImage && !editingMessage && (
        <div className="px-4 py-2 bg-theme-deep border-t border-white/10 flex items-center gap-3">
          <div className="relative w-14 h-14 rounded-xl overflow-hidden border border-white/20 shrink-0">
            <img src={selectedImage} alt="Selected preview" className="w-full h-full object-cover" />
            <button
              type="button"
              onClick={() => setSelectedImage(null)}
              className="absolute top-0.5 right-0.5 p-1 rounded-full bg-black/70 text-white"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
          <span className="text-xs text-theme-muted">Photo ready to send with your message</span>
        </div>
      )}

      {/* Voice Recording Active Bar */}
      {isRecording ? (
        <div className="p-3 sm:p-4 bg-theme-deep border-t border-white/10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="w-3 h-3 rounded-full bg-rose-500 animate-ping" />
            <span className="font-mono text-sm font-semibold text-rose-400">
              Recording {formatTimer(recordingSeconds)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={cancelVoiceRecording}
              className="p-2.5 rounded-2xl bg-white/10 text-theme-muted hover:text-rose-400 hover:bg-white/15 transition-colors"
              title="Cancel recording"
            >
              <Trash2 className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={sendVoiceRecording}
              className="px-4 py-2 rounded-2xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-white text-xs font-semibold flex items-center gap-1.5 shadow-lg"
            >
              <Send className="w-4 h-4" />
              <span>Send Voice</span>
            </button>
          </div>
        </div>
      ) : (
        /* Standard WhatsApp Message Input Bar */
        <form
          onSubmit={handleSendMessage}
          className="p-2.5 sm:p-3 bg-theme-deep border-t border-white/10 flex items-center gap-2 shrink-0"
        >
          {/* Media Attachment Button (hidden while editing an existing message) */}
          {!editingMessage && (
            <>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-10 h-10 rounded-2xl bg-white/5 hover:bg-white/10 text-theme-muted hover:text-theme-text flex items-center justify-center shrink-0 transition-colors"
                title="Attach photo"
                aria-label="Attach photo"
              >
                <Paperclip className="w-4 h-4" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageSelect}
                className="hidden"
              />
            </>
          )}

          {/* Text Input Field */}
          <input
            ref={inputRef}
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={editingMessage ? 'Edit your message...' : `Message ${partnerName}...`}
            className="flex-1 min-h-[44px] px-4 rounded-2xl bg-theme-card border border-white/10 text-sm text-theme-text placeholder:text-theme-muted/50 focus:outline-none focus:border-theme-accent transition-colors"
          />

          {/* Submit / Save Edit or Voice Note */}
          {editingMessage || inputText.trim() || selectedImage ? (
            <button
              type="submit"
              disabled={sending}
              className="w-11 h-11 rounded-2xl bg-gradient-to-r from-theme-accent to-theme-accent2 text-white flex items-center justify-center shrink-0 hover:opacity-95 shadow-lg transition-transform active:scale-95"
              aria-label={editingMessage ? 'Save edited message' : 'Send message'}
            >
              {editingMessage ? <Check className="w-4 h-4" /> : <Send className="w-4 h-4" />}
            </button>
          ) : (
            <button
              type="button"
              onClick={startVoiceRecording}
              className="w-11 h-11 rounded-2xl bg-white/10 hover:bg-white/15 text-theme-text flex items-center justify-center shrink-0 shadow transition-colors"
              title="Record voice note"
              aria-label="Record voice note"
            >
              <Mic className="w-4 h-4 text-theme-accent" />
            </button>
          )}
        </form>
      )}

      {/* Long-Press Message Action Sheet */}
      {menuMessage && (
        <div
          onClick={() => setMenuMessage(null)}
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-4 animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-theme-card border border-white/15 p-4 shadow-2xl space-y-3"
          >
            {/* Preview Snippet */}
            <div className="px-3.5 py-2.5 rounded-2xl bg-theme-elevated/80 border border-white/10 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-theme-accent">
                  {menuMessage.senderId === profile.uid ? 'Your message' : menuMessage.senderName}
                </p>
                <p className="text-xs text-theme-text truncate mt-0.5">
                  {menuMessage.text
                    ? menuMessage.text
                    : menuMessage.mediaType === 'audio'
                      ? 'Voice note'
                      : menuMessage.mediaType === 'image'
                        ? 'Photo'
                        : 'Call summary'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMenuMessage(null)}
                className="p-1.5 rounded-full bg-white/10 text-theme-muted hover:text-theme-text shrink-0"
                aria-label="Close menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              {/* Heart Reaction */}
              {menuMessage.mediaType !== 'call' && (
                <button
                  type="button"
                  onClick={() => {
                    const target = menuMessage;
                    setMenuMessage(null);
                    handleToggleFavorite(target);
                  }}
                  className="w-full min-h-[46px] px-4 rounded-2xl bg-white/5 hover:bg-white/10 text-sm font-medium text-theme-text flex items-center gap-3 transition-colors"
                >
                  <Heart
                    className={`w-4 h-4 ${
                      menuMessage.isFavorite ? 'text-rose-400 fill-current' : 'text-theme-accent'
                    }`}
                  />
                  <span>{menuMessage.isFavorite ? 'Remove Heart' : 'React with Heart'}</span>
                </button>
              )}

              {/* Copy Text */}
              {menuMessage.text && menuMessage.mediaType !== 'call' && (
                <button
                  type="button"
                  onClick={() => handleCopyMessage(menuMessage)}
                  className="w-full min-h-[46px] px-4 rounded-2xl bg-white/5 hover:bg-white/10 text-sm font-medium text-theme-text flex items-center gap-3 transition-colors"
                >
                  <Copy className="w-4 h-4 text-theme-muted" />
                  <span>Copy Text</span>
                </button>
              )}

              {/* Edit Message (Sender only, non-audio & non-call) */}
              {menuMessage.senderId === profile.uid &&
                menuMessage.mediaType !== 'audio' &&
                menuMessage.mediaType !== 'call' && (
                  <button
                    type="button"
                    onClick={() => handleStartEdit(menuMessage)}
                    className="w-full min-h-[46px] px-4 rounded-2xl bg-white/5 hover:bg-white/10 text-sm font-medium text-theme-text flex items-center gap-3 transition-colors"
                  >
                    <Pencil className="w-4 h-4 text-theme-accent" />
                    <span>Edit Message</span>
                  </button>
                )}

              {/* Unsend Message (Sender only) */}
              {menuMessage.senderId === profile.uid && (
                <button
                  type="button"
                  onClick={() => handleUnsendMessage(menuMessage)}
                  className="w-full min-h-[46px] px-4 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/25 text-sm font-semibold text-rose-300 flex items-center gap-3 transition-colors"
                >
                  <Trash2 className="w-4 h-4 text-rose-400" />
                  <span>Unsend for Everyone</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Lightbox Modal for Full Screen Image View */}
      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4 backdrop-blur-md animate-in fade-in duration-150"
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            className="absolute top-5 right-5 p-3 rounded-full bg-white/15 text-white hover:bg-white/25 transition-colors"
            aria-label="Close"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={lightboxImage}
            alt="Full view"
            className="max-w-full max-h-[90vh] object-contain rounded-2xl shadow-2xl"
          />
        </div>
      )}

      {/* Live Audio Call Modal */}
      {activeCall && (
        <CallModal
          key={activeCall.id}
          call={activeCall}
          profile={profile}
          couple={couple}
          onClose={() => setActiveCall(null)}
          onToast={onToast}
        />
      )}
    </div>
  );
};
