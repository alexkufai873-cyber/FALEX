import type { Timestamp } from 'firebase/firestore';

export type ThemeAccent = 'pink' | 'violet' | 'rose';
export type ThemeName = 'midnight' | 'rose' | 'violet' | 'emerald' | 'sunset';
export type FontFamily =
  | 'playfair'
  | 'inter'
  | 'jakarta'
  | 'lora'
  | 'cinzel'
  | 'misans'
  | 'honey_baby'
  | 'modern_loves'
  | 'pink_rose'
  | 'jasmine'
  | 'can_you_feel_it'
  | 'bianca'
  | 'xdtct110'
  | 'rabbit_cute'
  | 'super_rainbow'
  | 'rainbow_mt'
  | 'rain_smile'
  | 'rain_dancer'
  | 'rosemary_bold'
  | 'rosemary'
  | 'comic_rosemary'
  | 'cool_jazzz'
  | 'cool_jazz_bold'
  | 'madness'
  | 'a_nice_day'
  | 'always_with_you'
  | 'beautiful_melody'
  | 'fesal_mehr_rosmary';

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
  | 'truth_or_dare'
  | 'know_me'
  | 'guess_answer'
  | 'this_or_that'
  | 'would_you_rather'
  | 'who_more_likely'
  | 'complete_sentence';

export type TodPhase = 'choosing' | 'writing_prompt' | 'answering' | 'reviewing';
export type TodChoice = '' | 'truth' | 'dare';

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
  todPhase?: TodPhase;
  todAskerId?: string;
  todResponderId?: string;
  todChoice?: TodChoice;
  todPrompt?: string;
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
  mediaUrl?: string;
  promptText?: string;
  todChoice?: TodChoice;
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
  | 'partner_connected'
  | 'compatibility_complete'
  | 'compatibility_shared'
  | 'compatibility_daily'
  | 'thinking_of_you'
  | 'bucket_list';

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

export type CompatibilityCategoryId =
  | 'love_languages'
  | 'communication'
  | 'personality'
  | 'trust_understanding'
  | 'future_goals'
  | 'lifestyle'
  | 'emotional_connection'
  | 'fun_interests';

export interface CompatibilityChoice {
  id: 'A' | 'B' | 'C' | 'D';
  label: string;
  cluster: string;
  summary: string;
}

export interface CompatibilityQuestion {
  id: string;
  categoryId: CompatibilityCategoryId;
  topic: string;
  prompt: string;
  choices: [CompatibilityChoice, CompatibilityChoice, CompatibilityChoice, CompatibilityChoice];
  conversationStarter: string;
}

export interface CompatibilityCategoryMeta {
  id: CompatibilityCategoryId;
  title: string;
  shortTitle: string;
  description: string;
}

export interface CompatibilityTestSession {
  id: string;
  coupleId: string;
  partnerIds: string[];
  attemptNumber: number;
  createdBy: string;
  status: 'in_progress' | 'completed';
  submittedBy: string[];
  completedAt?: Timestamp;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CompatibilityTestResponse {
  id: string;
  testId: string;
  coupleId: string;
  partnerIds: string[];
  authorId: string;
  partnerId: string;
  answers: Record<string, 'A' | 'B' | 'C' | 'D'>;
  isRevealed: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CompatibilityDailyAnswer {
  id: string;
  coupleId: string;
  partnerIds: string[];
  dateKey: string;
  questionId: string;
  authorId: string;
  partnerId: string;
  choiceId: 'A' | 'B' | 'C' | 'D';
  note?: string;
  isRevealed: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CompatibilityCategoryScore {
  categoryId: CompatibilityCategoryId;
  title: string;
  shortTitle: string;
  score: number;
  exactMatches: number;
  similarPreferences: number;
  differences: number;
  highlight: string;
}

export interface CompatibilityComparisonItem {
  question: CompatibilityQuestion;
  myChoice: CompatibilityChoice;
  partnerChoice: CompatibilityChoice;
  matchTier: 'exact' | 'similar' | 'different';
  points: number;
}

export interface CompatibilityComparisonReport {
  overallScore: number;
  categoryScores: CompatibilityCategoryScore[];
  sharedInterests: CompatibilityComparisonItem[];
  similarPreferences: CompatibilityComparisonItem[];
  differencesAndTopics: CompatibilityComparisonItem[];
  conversationSuggestions: {
    id: string;
    categoryTitle: string;
    topic: string;
    suggestion: string;
    myLabel: string;
    partnerLabel: string;
  }[];
  summaryHeadline: string;
  summaryReflection: string;
}

export type CoupleMoodId =
  | 'in_love'
  | 'missing_you'
  | 'happy'
  | 'cozy'
  | 'playful'
  | 'grateful'
  | 'tired'
  | 'excited';

export interface CoupleMood {
  id: string;
  coupleId: string;
  partnerIds: string[];
  authorId: string;
  mood: CoupleMoodId;
  note: string;
  loveTapCount: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type BucketListCategory = 'date_night' | 'travel' | 'milestone' | 'cozy' | 'adventure';

export interface BucketListItem {
  id: string;
  coupleId: string;
  partnerIds: string[];
  authorId: string;
  title: string;
  category: BucketListCategory;
  notes: string;
  isCompleted: boolean;
  completedBy: string;
  completedDate: string;
  isFavorite: boolean;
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
  | { type: 'memories' }
  | { type: 'bucket_list' }
  | { type: 'notifications' }
  | {
      type: 'compatibility_test';
      initialTestId?: string;
      initialTab?: 'overview' | 'take' | 'daily' | 'history';
    }
  | { type: 'game_lobby'; gameType: GameType; roomId?: string };
