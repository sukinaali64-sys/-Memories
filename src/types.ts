export type Language = 'en' | 'ar';
export type ThemeMode = 'light' | 'dark';

export type RouteId =
  | 'home'
  | 'gallery'
  | 'writings'
  | 'music'
  | 'messages'
  | 'media-manager'
  | 'profile'
  | 'interests'
  | 'settings'
  | 'user-settings'
  | 'owner-login'
  | 'owner-admin';

export type AccountRole = 'guest' | 'user' | 'owner';
export type ProfileVisibility = 'public' | 'private';
export type UserProfileTheme = 'glass' | 'frost' | 'obsidian';
export type UserFontChoice =
  | 'default'
  | 'Inter'
  | 'DM Sans'
  | 'IBM Plex Sans Arabic'
  | 'Noto Sans Arabic';

export type PhotoCategory = 'kyoto' | 'architecture' | 'stillness';
export type UserPhotoCategory = PhotoCategory | 'personal';
export type WritingCategory = 'note' | 'thought' | 'journal' | 'quote';
export type InterestCategory = 'anime' | 'books' | 'games' | 'hobbies';
export type CommentStatus = 'pending' | 'approved' | 'hidden';
export type EntryStatus = 'published' | 'draft';

export interface PhotoEntry {
  id: string;
  title: string;
  shortTitle: string;
  category: PhotoCategory;
  album: string;
  date: string;
  camera: string;
  description: string;
  imageUrl: string;
  aspect: 'portrait' | 'square';
  featured?: boolean;
  kicker?: string;
  status: EntryStatus;
}

export interface WritingEntry {
  id: string;
  category: WritingCategory;
  dir: 'ltr' | 'rtl';
  meta: string;
  date: string;
  title: string;
  excerpt: string;
  paragraphs: string[];
  authorNote?: string;
  status: EntryStatus;
}

export interface MusicArtist {
  id: string;
  name: string;
  shortName: string;
  imageUrl: string;
  status: EntryStatus;
  ownerUid?: string;
}

export interface MusicAlbum {
  id: string;
  title: string;
  artist: string;
  year: string;
  imageUrl: string;
  audioUrl?: string;
  status: EntryStatus;
  ownerUid?: string;
}

export interface MusicTrackItem {
  id: string;
  title: string;
  subtitle: string;
  type: 'track' | 'playlist';
  externalUrl: string;
  audioUrl?: string;
  imageUrl: string;
  status: EntryStatus;
  ownerUid?: string;
}

export interface InterestItem {
  id: string;
  category: InterestCategory;
  kicker: string;
  title: string;
  description: string;
  imageUrl?: string;
  aspect?: '16/9' | '4/3';
  status: EntryStatus;
}

export interface CommentItem {
  id: string;
  author: string;
  text: string;
  targetTitle: string;
  targetId: string;
  date: string;
  status: CommentStatus;
}

export type TransitionSpeed = 'calm' | 'natural' | 'brisk';

export interface AppearancePrefs {
  appTitle: string;
  displayName: string;
  username: string;
  location: string;
  bio: string;
  shortBio: string;
  profileAvatarUrl: string;
  profileAvatarStoragePath: string;
  bgColor: string;
  cardColor: string;
  textColor: string;
  headingColor: string;
  secondaryTextColor: string;
  useCustomColors: boolean;
  glassOpacity: number;
  backdropBlur: number;
  reflectionIntensity: number;
  transitionSpeed: TransitionSpeed;
  englishFont: 'Inter' | 'DM Sans';
  arabicFont: 'IBM Plex Sans Arabic' | 'Noto Sans Arabic';
  baseFontSize: '14px' | '16px' | '18px';
  customFontName: string;
  customFontUrl: string;
  customFontStoragePath: string;
  customFontFormat: string;
}

export interface SitePolicy {
  allowUserRegistrations: boolean;
  allowUserAvatarUpload: boolean;
  allowUserTextColor: boolean;
  allowUserFontChoice: boolean;
  allowUserProfileTheme: boolean;
  maxUploadSizeMb: number;
  maxFilesPerUser: number;
}

export interface UserProfile {
  uid: string;
  ownerUid: string;
  email?: string;
  displayName: string;
  username: string;
  bio: string;
  avatarUrl: string;
  avatarStoragePath: string;
  role: 'user';
  banned: boolean;
  textColor: string;
  secondaryTextColor: string;
  useCustomTextColor: boolean;
  fontChoice: UserFontChoice;
  fontSize: '14px' | '16px' | '18px';
  profileTheme: UserProfileTheme;
  profileVisibility: ProfileVisibility;
  defaultContentVisibility: ProfileVisibility;
  uploadCount: number;
}

export interface UserPhoto {
  id: string;
  ownerUid: string;
  authorName: string;
  authorUsername: string;
  title: string;
  description: string;
  category: UserPhotoCategory;
  imageUrl: string;
  storagePath: string;
  fileSizeBytes: number;
  visibility: ProfileVisibility;
  createdAtMs: number;
}

export interface UserPost {
  id: string;
  ownerUid: string;
  authorName: string;
  authorUsername: string;
  title: string;
  body: string;
  dir: 'ltr' | 'rtl';
  visibility: ProfileVisibility;
  createdAtMs: number;
}

export type ChapterTextAlign = 'start' | 'center' | 'justify';
export type ChapterLineSpacing = 'compact' | 'comfortable' | 'airy';

export interface Novel {
  id: string;
  title: string;
  description: string;
  coverUrl: string;
  coverStoragePath: string;
  languageDir: 'ltr' | 'rtl';
  status: EntryStatus;
  totalWordCount: number;
  chapterCount: number;
  lastEditedChapterId: string;
  lastEditedPosition: number;
  ownerUid?: string;
}

export interface NovelChapter {
  id: string;
  novelId: string;
  title: string;
  orderIndex: number;
  content: string;
  textAlign: ChapterTextAlign;
  lineSpacing: ChapterLineSpacing;
  wordCount: number;
  cursorOffset: number;
  novelStatus: EntryStatus;
  status: EntryStatus;
  ownerUid?: string;
}

// ---------- MESSAGING, GROUPS, WALLPAPERS & MEDIA MANAGER ----------

export type ConversationType = 'dm' | 'group';
export type ChatWallpaperMode = 'default' | 'color' | 'gradient' | 'image';
export type UserMediaScope =
  | 'profile_photo'
  | 'chat_image'
  | 'group_avatar'
  | 'chat_wallpaper'
  | 'account_wallpaper'
  | 'avatar';

export interface AccountWallpaper {
  ownerUid: string;
  mode: ChatWallpaperMode;
  color: string;
  gradient: string;
  imageUrl: string;
  storagePath: string;
  mediaId: string;
  updatedAtMs: number;
}

export interface ChatParticipantSummary {
  uid: string;
  displayName: string;
  username: string;
  avatarUrl: string;
  isOwner?: boolean;
}

export interface Conversation {
  id: string;
  type: ConversationType;
  dmKey: string;
  title: string;
  description: string;
  photoUrl: string;
  photoStoragePath: string;
  createdBy: string;
  adminUids: string[];
  memberUids: string[];
  lastMessageText: string;
  lastMessageType: 'none' | 'text' | 'image';
  lastMessageSenderUid: string;
  lastMessageAtMs: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export const CHAT_REACTION_EMOJIS = ['❤️', '👍', '😂', '😮', '😢', '🙏'] as const;
export type ChatReactionEmoji = (typeof CHAT_REACTION_EMOJIS)[number];

export interface MessageReplyRef {
  messageId: string;
  senderName: string;
  textPreview: string;
  type: 'none' | 'text' | 'image';
}

export interface MessageForwardRef {
  isForwarded: boolean;
  senderName: string;
  isGroup: boolean;
}

export interface ConversationMember {
  uid: string;
  conversationId: string;
  displayName: string;
  username: string;
  avatarUrl: string;
  role: 'admin' | 'member';
  addedByUid: string;
  lastReadAtMs?: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderUid: string;
  senderName: string;
  senderAvatarUrl: string;
  type: 'text' | 'image';
  text: string;
  imageUrl: string;
  imageStoragePath: string;
  mediaId: string;
  isDeleted: boolean;
  deletedByUid?: string;
  reactions?: Record<string, string>;
  replyTo?: MessageReplyRef;
  forwardedFrom?: MessageForwardRef;
  createdAtMs: number;
  updatedAtMs: number;
  deliveryState?: 'sending' | 'sent' | 'failed';
}

export interface ChatTypingState {
  uid: string;
  displayName: string;
  isTyping: boolean;
  updatedAtMs: number;
}

export interface UserChatState {
  convId: string;
  ownerUid: string;
  hidden: boolean;
  clearedBeforeMs: number;
  hiddenMessageIds?: string[];
  lastReadMs: number;
  wallpaperMode: ChatWallpaperMode;
  wallpaperColor: string;
  wallpaperGradient: string;
  wallpaperImageUrl: string;
  wallpaperStoragePath: string;
  wallpaperMediaId: string;
  updatedAtMs: number;
}

export interface UserBlock {
  id: string;
  blockerUid: string;
  blockedUid: string;
  blockedName: string;
  blockedUsername: string;
  blockedAvatarUrl: string;
  createdAtMs: number;
}

export interface UserMediaRecord {
  id: string;
  ownerUid: string;
  scope: UserMediaScope;
  conversationId: string;
  messageId: string;
  photoDocId: string;
  title: string;
  imageUrl: string;
  storagePath: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  fileSizeBytes: number;
  visibility: 'public' | 'members' | 'private';
  createdAtMs: number;
  updatedAtMs: number;
}
