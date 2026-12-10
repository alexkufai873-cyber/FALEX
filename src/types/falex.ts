import type { Timestamp } from 'firebase/firestore';

export type ThemeAccent = 'pink' | 'violet' | 'rose';
export type ThemeName = 'midnight' | 'rose' | 'violet' | 'emerald' | 'sunset';
export type FontFamily = 'playfair' | 'inter' | 'jakarta' | 'lora' | 'cinzel';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  coupleId: string;
  notifGames: boolean;
  notifMemories: boolean;
  notifNotes: boolean;
  notifDates: boolean;
  themeAccent: ThemeAccent;
  themeName: ThemeName;
  fontFamily: FontFamily;
  hapticsEnabled: boolean;
  privacyHidePreviews: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Couple {
  id: string;
  partnerIds: string[];
  partner1Id: string;
  partner1Name: string;
  partner1Photo: string;
  partner2Id: string;
  partner2Name: string;
  partner2Photo: string;
  inviteCode: string;
  status: 'waiting' | 'connected';
  relationshipStartDate: string;
  dailyMessage: string;
  connectedAt?: Timestamp;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Invitation {
  code: string;
  coupleId: string;
  creatorId: string;
  creatorName: string;
  creatorPhoto: string;
  status: 'pending' | 'accepted' | 'cancelled';
  acceptedBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type GameType =
  | 'know_me'
  | 'guess_answer'
  | 'this_or_that'
  | 'would_you_rather'
  | 'who_more_likely'
  | 'complete_sentence';

export interface GameRoom {
  id: string;
  coupleId: string;
  partnerIds: string[];
  roomCode: string;
  gameType: GameType;
  hostId: string;
  guestId: string;
  status: 'waiting' | 'ready' | 'playing' | 'completed';
  currentQuestionIndex: number;
  totalQuestions: number;
  questionIds: string[];
  roundSubmittedBy: string[];
  score: number;
  matchedCount: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface GameQuestionSaved {
  id: string;
  coupleId: string;
  partnerIds: string[];
  authorId: string;
  questionId: string;
  category: string;
  prompt: string;
  isFavorite: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface GameAnswer {
  id: string;
  coupleId: string;
  partnerIds: string[];
  roomId: string;
  questionId: string;
  questionIndex: number;
  authorId: string;
  partnerId: string;
  answerText: string;
  isRevealed: boolean;
  isFavorite: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type MediaType = 'text' | 'image' | 'audio' | 'video' | 'call';

export interface ChatMessage {
  id: string;
  coupleId: string;
  partnerIds: string[];
  senderId: string;
  senderName: string;
  senderPhoto: string;
  text: string;
  mediaUrl: string;
  mediaType?: MediaType;
  audioDuration?: number;
  status?: 'sent' | 'delivered' | 'read';
  isFavorite: boolean;
  isEdited?: boolean;
  editedAt?: Timestamp;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type CallType = 'audio';
export type CallStatus = 'ringing' | 'accepted' | 'declined' | 'ended' | 'missed';

export interface CoupleCall {
  id: string;
  coupleId: string;
  partnerIds: string[];
  callerId: string;
  callerName: string;
  callerPhoto: string;
  receiverId: string;
  receiverName: string;
  callType: CallType;
  status: CallStatus;
  offer?: string;
  answer?: string;
  callerIce?: string;
  receiverIce?: string;
  startedAt?: Timestamp;
  endedAt?: Timestamp;
  duration?: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Album {
  id: string;
  coupleId: string;
  partnerIds: string[];
  createdBy: string;
  title: string;
  coverUrl: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Memory {
  id: string;
  coupleId: string;
  partnerIds: string[];
  authorId: string;
  albumId: string;
  photoUrl: string;
  caption: string;
  memoryDate: string;
  isFavorite: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ImportantDate {
  id: string;
  coupleId: string;
  partnerIds: string[];
  authorId: string;
  title: string;
  category: 'anniversary' | 'birthday' | 'special' | 'plan';
  date: string;
  notes: string;
  recurring: boolean;
  reminderDaysBefore: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface LoveNote {
  id: string;
  coupleId: string;
  partnerIds: string[];
  authorId: string;
  authorName: string;
  category: 'romantic' | 'appreciation' | 'surprise';
  message: string;
  isFavorite: boolean;
  isRead: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type NotificationType =
  | 'game_invite'
  | 'partner_joined_game'
  | 'memory_added'
  | 'love_note'
  | 'important_date'
  | 'daily_challenge'
  | 'partner_connected';

export interface AppNotification {
  id: string;
  coupleId: string;
  recipientId: string;
  senderId: string;
  type: NotificationType;
  title: string;
  body: string;
  targetRoute: string;
  targetId: string;
  isRead: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface DailyChallenge {
  id: string;
  coupleId: string;
  partnerIds: string[];
  dateKey: string;
  title: string;
  description: string;
  completedBy: string[];
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type MainTab = 'home' | 'chat' | 'games' | 'calendar' | 'profile';

export type SubView =
  | { type: 'none' }
  | { type: 'love_questions' }
  | { type: 'love_notes' }
  | { type: 'daily_challenge' }
  | { type: 'our_journey' }
  | { type: 'notifications' }
  | { type: 'game_lobby'; gameType: GameType; roomId?: string };
