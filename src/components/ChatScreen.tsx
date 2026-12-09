import React, { useRef, useState, useEffect } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  query,
  where,
  addDoc,
  updateDoc,
  serverTimestamp,
  deleteDoc,
  setDoc,
} from 'firebase/firestore';
import {
  Check,
  CheckCheck,
  Heart,
  Image as ImageIcon,
  Mic,
  MicOff,
  MoreVertical,
  Paperclip,
  Pause,
  Phone,
  Play,
  RotateCcw,
  Send,
  Smile,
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

  const isP1 = couple.partner1Id === profile.uid;
  const partnerId = isP1 ? couple.partner2Id : couple.partner1Id;
  const partnerName = isP1 ? couple.partner2Name || 'Partner' : couple.partner1Name;
  const partnerPhoto = isP1 ? couple.partner2Photo : couple.partner1Photo;

  // Real-time Messages listener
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

        window.setTimeout(() => {
          messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      },
      () => {}
    );
    return unsub;
  }, [couple.id, profile.uid]);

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
              senderPhoto: (profile.photoURL || '').slice(0, 1000),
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

  // Send Message (Text and/or Image)
  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const text = inputText.trim();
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
        senderPhoto: (profile.photoURL || '').slice(0, 1000),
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
    triggerHaptic(16, profile.hapticsEnabled);
    const callId = `call_${couple.id}`;
    const newCall: CoupleCall = {
      id: callId,
      coupleId: couple.id,
      partnerIds: couple.partnerIds,
      callerId: profile.uid,
      callerName: profile.displayName,
      callerPhoto: profile.photoURL,
      receiverId: partnerId,
      receiverName: partnerName,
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
    } catch {
      onToast('error', `Unable to initiate ${callType} call.`);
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

  return (
    <div className="flex flex-col h-[calc(100dvh-7.5rem)] max-w-3xl mx-auto rounded-3xl bg-[#161228] border border-white/10 overflow-hidden shadow-2xl relative">
      {/* WhatsApp Style Top Header */}
      <div className="px-4 py-3 bg-[#110D20] border-b border-white/10 flex items-center justify-between shrink-0 shadow-md">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative shrink-0">
            <img
              src={partnerPhoto || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
              alt={partnerName}
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-full object-cover border-2 border-[#FF477E]/60 shadow"
            />
            <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-[#110D20]" />
          </div>

          <div className="min-w-0">
            <h1 className="font-display font-semibold text-sm sm:text-base text-[#FFF7FA] truncate">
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
            className="w-10 h-10 rounded-full bg-white/5 hover:bg-white/10 text-[#FFF7FA] flex items-center justify-center transition-colors border border-white/10 shadow-sm"
            title="Start Audio Call"
            aria-label="Start Audio Call"
          >
            <Phone className="w-4 h-4 text-[#FF477E]" />
          </button>
        </div>
      </div>

      {/* Messages Scroll Feed with WhatsApp Chat Wallpaper Pattern */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5 bg-radial from-[#1A1430]/40 to-[#100D1E]/90">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4">
            <div className="w-16 h-16 rounded-3xl bg-[#211638] border border-white/10 flex items-center justify-center text-[#FF477E] mb-3 shadow-xl">
              <Sparkles className="w-7 h-7 animate-pulse" />
            </div>
            <h2 className="font-display font-semibold text-lg text-[#FFF7FA]">Your Private Space</h2>
            <p className="mt-1 text-xs text-[#AAA6B7] max-w-xs leading-relaxed">
              Send messages, share photos, record voice notes, or make live audio calls with {partnerName}.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.senderId === profile.uid;
            const isAudio = msg.mediaType === 'audio';
            const isImage = msg.mediaType === 'image';
            const isCall = msg.mediaType === 'call';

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
                  className={`max-w-[82%] sm:max-w-[70%] rounded-2xl relative group shadow-lg transition-all ${
                    isCall
                      ? 'w-full max-w-sm mx-auto bg-[#231A38] border border-[#FF477E]/30 p-3.5 text-center my-2'
                      : isMe
                        ? 'bg-gradient-to-r from-[#FF477E] to-[#8D4DE8] text-[#FFF7FA] rounded-br-none p-3'
                        : 'bg-[#201836] border border-white/10 text-[#FFF7FA] rounded-bl-none p-3'
                  }`}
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
                        <div className="w-9 h-9 rounded-full bg-[#FF477E]/20 text-[#FF477E] flex items-center justify-center shrink-0">
                          <Phone className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-[#FFF7FA]">{msg.text}</p>
                          <p className="text-[10px] text-[#AAA6B7]">Tap to call back</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleStartCall('audio')}
                        className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#FF477E] to-[#8D4DE8] text-xs font-semibold text-white shadow hover:opacity-95"
                      >
                        Call
                      </button>
                    </div>
                  )}

                  {/* Text Message Content */}
                  {!isCall && msg.text && (
                    <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">{msg.text}</p>
                  )}

                  {/* Message Meta: Time & WhatsApp Checkmarks */}
                  {!isCall && (
                    <div
                      className={`mt-1 flex items-center justify-end gap-1.5 text-[10px] ${
                        isMe ? 'text-white/80' : 'text-[#AAA6B7]'
                      }`}
                    >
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
                        className={`ml-1 transition-opacity ${
                          msg.isFavorite ? 'opacity-100 text-rose-300' : 'opacity-0 group-hover:opacity-100'
                        }`}
                        aria-label="Heart message"
                      >
                        <Heart className={`w-3.5 h-3.5 ${msg.isFavorite ? 'fill-current' : ''}`} />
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

      {/* Selected Image Preview (Prior to sending) */}
      {selectedImage && (
        <div className="px-4 py-2 bg-[#120E22] border-t border-white/10 flex items-center gap-3">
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
          <span className="text-xs text-[#AAA6B7]">Photo ready to send with your message</span>
        </div>
      )}

      {/* Voice Recording Active Bar */}
      {isRecording ? (
        <div className="p-3 sm:p-4 bg-[#140F24] border-t border-white/10 flex items-center justify-between gap-4">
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
              className="p-2.5 rounded-2xl bg-white/10 text-[#AAA6B7] hover:text-rose-400 hover:bg-white/15 transition-colors"
              title="Cancel recording"
            >
              <Trash2 className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={sendVoiceRecording}
              className="px-4 py-2 rounded-2xl bg-gradient-to-r from-[#FF477E] to-[#8D4DE8] text-white text-xs font-semibold flex items-center gap-1.5 shadow-lg"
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
          className="p-2.5 sm:p-3 bg-[#110D20] border-t border-white/10 flex items-center gap-2 shrink-0"
        >
          {/* Media Attachment Button */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-10 h-10 rounded-2xl bg-white/5 hover:bg-white/10 text-[#AAA6B7] hover:text-[#FFF7FA] flex items-center justify-center shrink-0 transition-colors"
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

          {/* Text Input Field */}
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={`Message ${partnerName}...`}
            className="flex-1 min-h-[44px] px-4 rounded-2xl bg-[#1A1430] border border-white/10 text-sm text-[#FFF7FA] placeholder:text-[#AAA6B7]/50 focus:outline-none focus:border-[#FF477E] transition-colors"
          />

          {/* If text or image present: Send button; Else: WhatsApp Mic button */}
          {inputText.trim() || selectedImage ? (
            <button
              type="submit"
              disabled={sending}
              className="w-11 h-11 rounded-2xl bg-gradient-to-r from-[#FF477E] to-[#8D4DE8] text-white flex items-center justify-center shrink-0 hover:opacity-95 shadow-lg transition-transform active:scale-95"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={startVoiceRecording}
              className="w-11 h-11 rounded-2xl bg-white/10 hover:bg-white/15 text-[#FFF7FA] flex items-center justify-center shrink-0 shadow transition-colors"
              title="Record voice note"
              aria-label="Record voice note"
            >
              <Mic className="w-4 h-4 text-[#FF477E]" />
            </button>
          )}
        </form>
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
