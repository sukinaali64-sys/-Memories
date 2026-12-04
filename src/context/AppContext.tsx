import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, googleProvider, isOwnerIdentity, OWNER_UID } from '../firebase';
import {
  saveSiteAppearanceInFirestore,
  subscribeSiteAppearance,
} from '../services/appearanceFirestore';
import { subscribeNovels } from '../services/novelsFirestore';
import {
  checkCatalogInitialized,
  createMusicAlbumInFirestore,
  createMusicArtistInFirestore,
  createMusicTrackInFirestore,
  deleteMusicAlbumInFirestore,
  deleteMusicArtistInFirestore,
  deleteMusicTrackInFirestore,
  seedInitialMusicCatalogIfNeeded,
  subscribeMusicCatalog,
  updateMusicAlbumInFirestore,
  updateMusicArtistInFirestore,
  updateMusicTrackInFirestore,
  verifyAndBootstrapOwnerAdmin,
} from '../services/musicFirestore';
import {
  bootstrapOrFetchUserAccount,
  createUserPostInFirestore,
  DEFAULT_SITE_POLICY,
  deleteUserPhotoInFirestore,
  deleteUserPostInFirestore,
  saveMyAccountWallpaper,
  saveSitePolicyInFirestore,
  setUserBannedStatusInFirestore,
  subscribeAllUsersForAdmin,
  subscribeCurrentUserProfile,
  subscribeMyAccountWallpaper,
  subscribePublicUserProfiles,
  subscribeSitePolicy,
  subscribeUserPhotos,
  subscribeUserPosts,
  updatePersonalUserSettingsInFirestore,
  updateUserPhotoInFirestore,
  updateUserPostInFirestore,
  uploadUserPhotoInFirestore,
} from '../services/userFirestore';
import {
  addGroupMembers,
  blockUserAccount,
  createGroupConversation,
  deleteConversationForMeOnly,
  deleteMessageForEveryone,
  deleteUserMediaCompletely,
  forwardMessageToConversation,
  getOrCreateDmConversation,
  hideMessageForMeOnly,
  isConversationHiddenForUser,
  isConversationUnreadForUser,
  markConversationRead,
  removeGroupMember,
  saveMyChatWallpaper,
  sendChatMessage,
  setGroupMemberAdminRole,
  subscribeMyUserBlocks,
  subscribeMyUserMedia,
  subscribeUserChatStates,
  subscribeUserConversations,
  toggleMessageReaction,
  unblockUserAccount,
  updateGroupDetails,
} from '../services/chatFirestore';
import {
  AccountRole,
  AccountWallpaper,
  AppearancePrefs,
  ChatMessage,
  ChatParticipantSummary,
  ChatReactionEmoji,
  ChatWallpaperMode,
  CommentItem,
  CommentStatus,
  Conversation,
  EntryStatus,
  InterestCategory,
  InterestItem,
  Language,
  MessageReplyRef,
  MusicAlbum,
  MusicArtist,
  MusicTrackItem,
  Novel,
  PhotoCategory,
  PhotoEntry,
  ProfileVisibility,
  RouteId,
  SitePolicy,
  ThemeMode,
  UserBlock,
  UserChatState,
  UserFontChoice,
  UserMediaRecord,
  UserPhoto,
  UserPhotoCategory,
  UserPost,
  UserProfile,
  UserProfileTheme,
  WritingCategory,
  WritingEntry,
} from '../types';
import {
  IMAGES,
  INITIAL_ALBUMS,
  INITIAL_APPEARANCE,
  INITIAL_ARTISTS,
  INITIAL_COMMENTS,
  INITIAL_INTERESTS,
  INITIAL_NOVELS,
  INITIAL_PHOTOS,
  INITIAL_TRACKS,
  INITIAL_WRITINGS,
} from '../data/initialData';

interface CreateEntryPayload {
  type: 'photo' | 'writing' | 'interest';
  title: string;
  description?: string;
  category?: string;
  mediaUrl?: string;
}

export interface GoogleSignInResult {
  ok: boolean;
  role: AccountRole;
  banned?: boolean;
}

interface AppContextValue {
  route: RouteId;
  navigate: (to: RouteId) => void;
  selectedPhotoId: string | null;
  setSelectedPhotoId: (id: string | null) => void;
  selectedWritingId: string | null;
  setSelectedWritingId: (id: string | null) => void;
  theme: ThemeMode;
  toggleTheme: () => void;
  setThemeMode: (mode: ThemeMode) => void;
  language: Language;
  toggleLanguage: () => void;
  appearance: AppearancePrefs;
  activeAppearance: AppearancePrefs;
  resolvedAvatarUrl: string;
  setPreviewAppearance: (draft: AppearancePrefs | null) => void;
  saveAppearance: (prefs: AppearancePrefs, themeOverride?: ThemeMode) => Promise<void>;
  updateProfileAvatar: (avatarUrl: string, avatarStoragePath: string) => Promise<void>;
  sitePolicy: SitePolicy;
  saveSitePolicy: (policy: SitePolicy) => Promise<void>;
  photos: PhotoEntry[];
  writings: WritingEntry[];
  novels: Novel[];
  hasFirestoreNovels: boolean;
  artists: MusicArtist[];
  albums: MusicAlbum[];
  tracks: MusicTrackItem[];
  interests: InterestItem[];
  comments: CommentItem[];
  authReady: boolean;
  firebaseUser: User | null;
  accountRole: AccountRole;
  isOwnerAuthed: boolean;
  isUserAuthed: boolean;
  isUserBanned: boolean;
  authDeniedUnauthorized: boolean;
  ownerEmail: string | null;
  ownerUid: string | null;
  authError: string | null;
  catalogInitialized: boolean;
  currentUserProfile: UserProfile | null;
  publicUserProfiles: UserProfile[];
  allUsersForAdmin: UserProfile[];
  userPhotos: UserPhoto[];
  userPosts: UserPost[];
  signInWithGoogle: () => Promise<GoogleSignInResult>;
  signOutOwner: () => Promise<void>;
  signOutAccount: () => Promise<void>;
  updateCurrentUserSettings: (
    updates: Partial<{
      displayName: string;
      username: string;
      bio: string;
      avatarUrl: string;
      avatarStoragePath: string;
      textColor: string;
      secondaryTextColor: string;
      useCustomTextColor: boolean;
      fontChoice: UserFontChoice;
      fontSize: '14px' | '16px' | '18px';
      profileTheme: UserProfileTheme;
      profileVisibility: ProfileVisibility;
      defaultContentVisibility: ProfileVisibility;
    }>
  ) => Promise<void>;
  setUserBannedStatus: (targetUid: string, banned: boolean) => Promise<void>;
  uploadPersonalPhoto: (input: {
    title: string;
    description: string;
    category: UserPhotoCategory;
    file: File;
    visibility: ProfileVisibility;
  }) => Promise<string>;
  updatePersonalPhoto: (
    photoId: string,
    updates: Partial<{
      title: string;
      description: string;
      category: UserPhotoCategory;
      visibility: ProfileVisibility;
    }>
  ) => Promise<void>;
  deletePersonalPhoto: (photo: UserPhoto) => Promise<void>;
  createPersonalPost: (input: {
    title: string;
    body: string;
    visibility: ProfileVisibility;
  }) => Promise<string>;
  updatePersonalPost: (
    postId: string,
    updates: Partial<{ title: string; body: string; visibility: ProfileVisibility }>
  ) => Promise<void>;
  deletePersonalPost: (postId: string) => Promise<void>;
  addWriting: (category: WritingCategory, title: string, body: string) => WritingEntry;
  createAdminEntry: (payload: CreateEntryPayload) => void;
  toggleEntryStatus: (kind: 'photo' | 'writing' | 'interest', id: string) => void;
  deleteEntry: (kind: 'photo' | 'writing' | 'interest', id: string) => void;
  createMusicArtist: (input: {
    name: string;
    shortName: string;
    imageUrl: string;
    status: EntryStatus;
  }) => Promise<void>;
  updateMusicArtist: (
    id: string,
    updates: Partial<{ name: string; shortName: string; imageUrl: string; status: EntryStatus }>
  ) => Promise<void>;
  deleteMusicArtist: (id: string) => Promise<void>;
  createMusicAlbum: (input: {
    title: string;
    artist: string;
    year: string;
    imageUrl: string;
    audioUrl: string;
    status: EntryStatus;
  }) => Promise<void>;
  updateMusicAlbum: (
    id: string,
    updates: Partial<{
      title: string;
      artist: string;
      year: string;
      imageUrl: string;
      audioUrl: string;
      status: EntryStatus;
    }>
  ) => Promise<void>;
  deleteMusicAlbum: (id: string) => Promise<void>;
  createMusicTrack: (input: {
    title: string;
    subtitle: string;
    type: 'track' | 'playlist';
    externalUrl: string;
    audioUrl: string;
    imageUrl: string;
    status: EntryStatus;
  }) => Promise<void>;
  updateMusicTrack: (
    id: string,
    updates: Partial<{
      title: string;
      subtitle: string;
      type: 'track' | 'playlist';
      externalUrl: string;
      audioUrl: string;
      imageUrl: string;
      status: EntryStatus;
    }>
  ) => Promise<void>;
  deleteMusicTrack: (id: string) => Promise<void>;
  addComment: (author: string, text: string, targetId: string, targetTitle: string) => void;
  updateCommentStatus: (id: string, status: CommentStatus) => void;
  // Messaging, Groups, Wallpapers & Uploaded Media
  conversations: Conversation[];
  chatStates: Record<string, UserChatState>;
  userMedia: UserMediaRecord[];
  activeConversationId: string | null;
  setActiveConversationId: (id: string | null) => void;
  totalUnreadChats: number;
  currentParticipantSummary: ChatParticipantSummary | null;
  chatUsersDirectory: ChatParticipantSummary[];
  startDirectChat: (other: ChatParticipantSummary) => Promise<string>;
  createNewGroup: (input: {
    title: string;
    description: string;
    photoFile?: File | null;
    members: ChatParticipantSummary[];
  }) => Promise<string>;
  editGroupInfo: (
    conv: Conversation,
    input: { title: string; description: string; photoFile?: File | null; removePhoto?: boolean }
  ) => Promise<void>;
  inviteGroupMembers: (conv: Conversation, newMembers: ChatParticipantSummary[]) => Promise<void>;
  removeMemberFromGroup: (conv: Conversation, targetUid: string) => Promise<void>;
  toggleGroupAdminRole: (
    conv: Conversation,
    targetUid: string,
    makeAdmin: boolean
  ) => Promise<void>;
  sendMessageToConversation: (
    conv: Conversation,
    input: {
      messageId?: string;
      text: string;
      imageFile?: File | null;
      replyTo?: MessageReplyRef;
    }
  ) => Promise<string>;
  reactToChatMessage: (
    convId: string,
    msg: ChatMessage,
    emoji: ChatReactionEmoji
  ) => Promise<void>;
  deleteChatMessageForMe: (convId: string, messageId: string) => Promise<void>;
  deleteChatMessageForEveryone: (conv: Conversation, msg: ChatMessage) => Promise<void>;
  forwardChatMessage: (
    sourceMsg: ChatMessage,
    sourceIsGroup: boolean,
    targetConv: Conversation
  ) => Promise<string>;
  markChatAsRead: (
    convId: string,
    lastMessageAtMs?: number,
    currentMemberLastReadMs?: number
  ) => Promise<void>;
  hideConversationForMe: (convId: string) => Promise<void>;
  blockedByMeUsers: UserBlock[];
  blockedMeUids: string[];
  isUserBlockedByMe: (uid: string) => boolean;
  hasBlockedMe: (uid: string) => boolean;
  isPairBlocked: (uid: string) => boolean;
  blockUser: (target: ChatParticipantSummary) => Promise<void>;
  unblockUser: (targetUid: string) => Promise<void>;
  accountWallpaper: AccountWallpaper | null;
  updateMyAccountWallpaper: (input: {
    mode: ChatWallpaperMode;
    color?: string;
    gradient?: string;
    imageFile?: File | null;
  }) => Promise<{ mode: ChatWallpaperMode; storedIn: 'firebase-storage' | 'firestore-inline' | 'none' }>;
  updateMyChatWallpaper: (
    convId: string,
    input: {
      mode: ChatWallpaperMode;
      color?: string;
      gradient?: string;
      imageFile?: File | null;
    }
  ) => Promise<void>;
  deleteUploadedMedia: (media: UserMediaRecord) => Promise<void>;
}

const STORAGE_KEYS = {
  theme: 'memories_theme',
  lang: 'memories_lang',
  appearance: 'memories_appearance_v1',
  photos: 'memories_photos_v1',
  writings: 'memories_writings_v1',
  interests: 'memories_interests_v1',
  comments: 'memories_comments_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

function hexToRgbTuple(hex: string, fallback: string): string {
  const clean = (hex || '').replace('#', '').trim();
  if (!/^[0-9A-Fa-f]{6}$/.test(clean)) return fallback;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `${r}, ${g}, ${b}`;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<RouteId>('home');
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);
  const [selectedWritingId, setSelectedWritingId] = useState<string | null>(null);

  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.theme) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [language, setLanguage] = useState<Language>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.lang) === 'ar' ? 'ar' : 'en';
    } catch {
      return 'en';
    }
  });

  const [appearance, setAppearance] = useState<AppearancePrefs>(() => {
    const saved = readStorage<Partial<AppearancePrefs>>(STORAGE_KEYS.appearance, {});
    const merged: AppearancePrefs = { ...INITIAL_APPEARANCE, ...saved };
    try {
      const legacyTitle = localStorage.getItem('memories_app_title');
      if (legacyTitle && merged.appTitle === INITIAL_APPEARANCE.appTitle) {
        return { ...merged, appTitle: legacyTitle };
      }
    } catch {
      // ignore
    }
    return merged;
  });

  const [previewAppearance, setPreviewAppearance] = useState<AppearancePrefs | null>(null);
  const activeAppearance = previewAppearance || appearance;
  const [sitePolicy, setSitePolicy] = useState<SitePolicy>(DEFAULT_SITE_POLICY);
  const sitePolicyRef = useRef<SitePolicy>(DEFAULT_SITE_POLICY);

  const [photos, setPhotos] = useState<PhotoEntry[]>(() => readStorage(STORAGE_KEYS.photos, INITIAL_PHOTOS));
  const [writings, setWritings] = useState<WritingEntry[]>(() =>
    readStorage(STORAGE_KEYS.writings, INITIAL_WRITINGS)
  );
  const [interests, setInterests] = useState<InterestItem[]>(() =>
    readStorage(STORAGE_KEYS.interests, INITIAL_INTERESTS)
  );
  const [comments, setComments] = useState<CommentItem[]>(() =>
    readStorage(STORAGE_KEYS.comments, INITIAL_COMMENTS)
  );

  // Firebase Auth & RBAC state
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isOwnerAuthed, setIsOwnerAuthed] = useState(false);
  const [currentUserProfile, setCurrentUserProfile] = useState<UserProfile | null>(null);
  const [authDeniedUnauthorized, setAuthDeniedUnauthorized] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [catalogInitialized, setCatalogInitialized] = useState(false);

  const [fsArtists, setFsArtists] = useState<MusicArtist[]>([]);
  const [fsAlbums, setFsAlbums] = useState<MusicAlbum[]>([]);
  const [fsTracks, setFsTracks] = useState<MusicTrackItem[]>([]);
  const [fsNovels, setFsNovels] = useState<Novel[]>([]);
  const [publicUserProfiles, setPublicUserProfiles] = useState<UserProfile[]>([]);
  const [allUsersForAdmin, setAllUsersForAdmin] = useState<UserProfile[]>([]);
  const [userPhotos, setUserPhotos] = useState<UserPhoto[]>([]);
  const [userPosts, setUserPosts] = useState<UserPost[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [chatStates, setChatStates] = useState<Record<string, UserChatState>>({});
  const [userMedia, setUserMedia] = useState<UserMediaRecord[]>([]);
  const [blockedByMeUsers, setBlockedByMeUsers] = useState<UserBlock[]>([]);
  const [blockedMeUids, setBlockedMeUids] = useState<string[]>([]);
  const [accountWallpaper, setAccountWallpaper] = useState<AccountWallpaper | null>(null);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);

  const isUserBanned = Boolean(!isOwnerAuthed && currentUserProfile?.banned);
  const isUserAuthed = Boolean(
    !isOwnerAuthed && firebaseUser && currentUserProfile && !currentUserProfile.banned
  );
  const accountRole: AccountRole = isOwnerAuthed ? 'owner' : isUserAuthed ? 'user' : 'guest';

  useEffect(() => {
    sitePolicyRef.current = sitePolicy;
  }, [sitePolicy]);

  // Subscribe to global Governance Policy immediately
  useEffect(() => {
    const unsub = subscribeSitePolicy((policy) => {
      sitePolicyRef.current = policy;
      setSitePolicy(policy);
    });
    return () => unsub();
  }, []);

  // Auth listener: Owner vs Google User vs Guest
  useEffect(() => {
    let unsubUserDoc: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      unsubUserDoc?.();
      unsubUserDoc = null;
      setFirebaseUser(user);
      setAuthError(null);

      if (!user) {
        setIsOwnerAuthed(false);
        setCurrentUserProfile(null);
        setAuthDeniedUnauthorized(false);
        setAuthReady(true);
        return;
      }

      try {
        if (isOwnerIdentity(user.uid, user.email, user.emailVerified)) {
          const verifiedOwner = await verifyAndBootstrapOwnerAdmin(
            user.uid,
            user.email,
            user.emailVerified
          );
          if (verifiedOwner) {
            setIsOwnerAuthed(true);
            setCurrentUserProfile(null);
            setAuthDeniedUnauthorized(false);
            await seedInitialMusicCatalogIfNeeded(user.uid);
            setCatalogInitialized(true);
            return;
          }
        }

        setIsOwnerAuthed(false);
        setAuthDeniedUnauthorized(false);
        const profile = await bootstrapOrFetchUserAccount(user, sitePolicyRef.current);
        setCurrentUserProfile(profile);

        unsubUserDoc = subscribeCurrentUserProfile(
          user.uid,
          user.email || undefined,
          (liveProfile) => {
            setCurrentUserProfile(liveProfile);
          }
        );
      } catch (err) {
        setIsOwnerAuthed(false);
        setCurrentUserProfile(null);
        setAuthError(err instanceof Error ? err.message : 'Authentication failed');
      } finally {
        setAuthReady(true);
      }
    });

    return () => {
      unsubUserDoc?.();
      unsubAuth();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Subscribe to Firestore music catalog, site appearance, novels, public users, user photos & posts
  useEffect(() => {
    if (!authReady) return;

    let active = true;
    checkCatalogInitialized().then((inited) => {
      if (active) setCatalogInitialized(inited);
    });

    const ownerUid = isOwnerAuthed && firebaseUser ? firebaseUser.uid : null;
    const activeRegularUid = isUserAuthed && firebaseUser ? firebaseUser.uid : null;

    const unsubMusic = subscribeMusicCatalog(
      ownerUid,
      (items) => setFsArtists(items),
      (items) => setFsAlbums(items),
      (items) => setFsTracks(items)
    );

    const unsubAppearance = subscribeSiteAppearance((remote) => {
      setAppearance((prev) => {
        const cleaned = Object.fromEntries(
          Object.entries(remote).filter(([, v]) => v !== undefined)
        ) as Partial<AppearancePrefs> & { themeMode?: ThemeMode };
        const { themeMode, ...rest } = cleaned;
        const merged: AppearancePrefs = { ...prev, ...rest };
        writeStorage(STORAGE_KEYS.appearance, merged);
        if (themeMode) {
          setTheme(themeMode);
        }
        return merged;
      });
    });

    const unsubNovels = subscribeNovels(ownerUid, (items) => {
      setFsNovels(items);
    });

    const canSubscribeDirectory = Boolean(
      !isUserBanned && firebaseUser && (activeRegularUid || isOwnerAuthed)
    );
    let unsubPublicUsers: (() => void) | null = null;
    if (canSubscribeDirectory) {
      unsubPublicUsers = subscribePublicUserProfiles((profiles) => {
        setPublicUserProfiles(profiles);
      });
    } else {
      setPublicUserProfiles([]);
    }

    const unsubUserPhotos = subscribeUserPhotos(
      activeRegularUid,
      isOwnerAuthed,
      (items) => setUserPhotos(items)
    );

    let unsubUserPosts: (() => void) | null = null;
    if (activeRegularUid || isOwnerAuthed) {
      unsubUserPosts = subscribeUserPosts(
        activeRegularUid,
        isOwnerAuthed,
        (items) => setUserPosts(items)
      );
    } else {
      setUserPosts([]);
    }

    let unsubAdminUsers: (() => void) | null = null;
    if (isOwnerAuthed) {
      unsubAdminUsers = subscribeAllUsersForAdmin((list) => {
        setAllUsersForAdmin(list);
      });
    } else {
      setAllUsersForAdmin([]);
    }

    const messagingUid =
      !isUserBanned && firebaseUser && (isOwnerAuthed || isUserAuthed) ? firebaseUser.uid : null;

    let unsubConvs: (() => void) | null = null;
    let unsubChatStates: (() => void) | null = null;
    let unsubMedia: (() => void) | null = null;
    let unsubAccountWallpaper: (() => void) | null = null;
    let unsubUserBlocks: (() => void) | null = null;

    if (messagingUid) {
      unsubConvs = subscribeUserConversations(messagingUid, (items) => {
        setConversations(items);
      });
      unsubChatStates = subscribeUserChatStates(messagingUid, (map) => {
        setChatStates(map);
      });
      unsubMedia = subscribeMyUserMedia(messagingUid, isOwnerAuthed, (items) => {
        setUserMedia(items);
      });
      unsubAccountWallpaper = subscribeMyAccountWallpaper(
        messagingUid,
        isOwnerAuthed,
        (wp) => {
          setAccountWallpaper(wp);
        }
      );
      unsubUserBlocks = subscribeMyUserBlocks(messagingUid, ({ blockedByMe, blockedMeUids: incomingBlocks }) => {
        setBlockedByMeUsers(blockedByMe);
        setBlockedMeUids(incomingBlocks);
      });
    } else {
      setConversations([]);
      setChatStates({});
      setUserMedia([]);
      setBlockedByMeUsers([]);
      setBlockedMeUids([]);
      setAccountWallpaper(null);
      setActiveConversationId(null);
    }

    return () => {
      active = false;
      unsubMusic();
      unsubAppearance();
      unsubNovels();
      unsubPublicUsers?.();
      unsubUserPhotos();
      unsubUserPosts?.();
      unsubAdminUsers?.();
      unsubConvs?.();
      unsubChatStates?.();
      unsubMedia?.();
      unsubAccountWallpaper?.();
      unsubUserBlocks?.();
    };
  }, [authReady, isOwnerAuthed, isUserAuthed, isUserBanned, firebaseUser]);

  const hasFirestoreMusic =
    catalogInitialized || fsArtists.length > 0 || fsAlbums.length > 0 || fsTracks.length > 0;
  const artists = hasFirestoreMusic ? fsArtists : INITIAL_ARTISTS;
  const albums = hasFirestoreMusic ? fsAlbums : INITIAL_ALBUMS;
  const tracks = hasFirestoreMusic ? fsTracks : INITIAL_TRACKS;

  const hasFirestoreNovels = fsNovels.length > 0;
  const novels = hasFirestoreNovels ? fsNovels : INITIAL_NOVELS;
  const resolvedAvatarUrl = activeAppearance.profileAvatarUrl || IMAGES.profilePortrait;

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.theme, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('lang', language);
    root.setAttribute('dir', language === 'ar' ? 'rtl' : 'ltr');
    try {
      localStorage.setItem(STORAGE_KEYS.lang, language);
    } catch {
      // ignore
    }
  }, [language]);

  // Dynamically load custom font file into FontFace registry when activeAppearance.customFontUrl changes
  useEffect(() => {
    let styleEl = document.getElementById('memories-custom-font-style') as HTMLStyleElement | null;
    if (!activeAppearance.customFontUrl) {
      if (styleEl) styleEl.textContent = '';
      return;
    }

    const formatHintMap: Record<string, string> = {
      ttf: 'truetype',
      otf: 'opentype',
      woff: 'woff',
      woff2: 'woff2',
    };
    const fmt = formatHintMap[activeAppearance.customFontFormat.toLowerCase()] || 'truetype';

    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'memories-custom-font-style';
      document.head.appendChild(styleEl);
    }

    styleEl.textContent = `
      @font-face {
        font-family: "MemoriesCustomFont";
        src: url("${activeAppearance.customFontUrl}") format("${fmt}");
        font-weight: 100 900;
        font-style: normal;
        font-display: swap;
      }
    `;

    if (typeof FontFace !== 'undefined') {
      const face = new FontFace(
        'MemoriesCustomFont',
        `url("${activeAppearance.customFontUrl}") format("${fmt}")`
      );
      face
        .load()
        .then((loaded) => {
          document.fonts.add(loaded);
        })
        .catch(() => {
          // fallback handled by standard @font-face style tag
        });
    }
  }, [activeAppearance.customFontUrl, activeAppearance.customFontFormat]);

  // Apply ONLY Owner's global site typography, color, and glassmorphism tokens site-wide
  useEffect(() => {
    const root = document.documentElement;
    const hasCustomFont = Boolean(activeAppearance.customFontUrl);
    const enStack = hasCustomFont
      ? `"MemoriesCustomFont", "${activeAppearance.englishFont}", sans-serif`
      : `"${activeAppearance.englishFont}", sans-serif`;
    const arStack = hasCustomFont
      ? `"MemoriesCustomFont", "${activeAppearance.arabicFont}", "Inter", sans-serif`
      : `"${activeAppearance.arabicFont}", "Inter", sans-serif`;

    root.style.setProperty('--app-font-en', enStack);
    root.style.setProperty('--app-font-ar', arStack);
    root.style.setProperty('--app-base-size', activeAppearance.baseFontSize);
    root.style.setProperty('--glass-opacity', String((activeAppearance.glassOpacity || 68) / 100));
    root.style.setProperty('--glass-blur', `${activeAppearance.backdropBlur ?? 18}px`);
    root.style.setProperty(
      '--glass-reflection',
      String((activeAppearance.reflectionIntensity ?? 62) / 100)
    );

    if (activeAppearance.useCustomColors) {
      root.setAttribute('data-custom-colors', 'true');
      root.style.setProperty('--app-bg-color', activeAppearance.bgColor);
      root.style.setProperty('--app-heading-color', activeAppearance.headingColor);
      root.style.setProperty('--app-secondary-text-color', activeAppearance.secondaryTextColor);
      root.style.setProperty(
        '--glass-card-rgb',
        hexToRgbTuple(activeAppearance.cardColor, theme === 'dark' ? '30, 30, 35' : '255, 255, 255')
      );
    } else {
      root.removeAttribute('data-custom-colors');
      root.style.removeProperty('--app-bg-color');
      root.style.removeProperty('--app-heading-color');
      root.style.removeProperty('--app-secondary-text-color');
      root.style.removeProperty('--glass-card-rgb');
    }

    const routeLabels: Record<RouteId, string> = {
      home: 'Home',
      gallery: 'Gallery',
      writings: 'Writings',
      music: 'Music',
      messages: 'Messages',
      'media-manager': 'My Uploaded Images',
      profile: 'Profile',
      interests: 'Interests',
      settings: 'Site Settings',
      'user-settings': 'My Account Settings',
      'owner-login': 'Account Sign In',
      'owner-admin': 'Owner Dashboard',
    };
    document.title = `${routeLabels[route]} — ${activeAppearance.appTitle || 'MEMORIES'}`;
  }, [activeAppearance, theme, route]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.photos, photos);
  }, [photos]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.writings, writings);
  }, [writings]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.interests, interests);
  }, [interests]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.comments, comments);
  }, [comments]);

  const navigate = (to: RouteId) => {
    if (to !== 'settings') {
      setPreviewAppearance(null);
    }
    if (to === 'owner-admin' && !isOwnerAuthed) {
      setAuthDeniedUnauthorized(Boolean(firebaseUser && !isOwnerAuthed));
      setRoute('owner-login');
      window.scrollTo(0, 0);
      return;
    }
    if (to === 'settings' && isUserAuthed && !isOwnerAuthed) {
      setRoute('user-settings');
      window.scrollTo(0, 0);
      return;
    }
    setAuthDeniedUnauthorized(false);
    setRoute(to);
    window.scrollTo(0, 0);
  };

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  const setThemeMode = (mode: ThemeMode) => setTheme(mode);
  const toggleLanguage = () => setLanguage((prev) => (prev === 'en' ? 'ar' : 'en'));

  const saveAppearance = async (prefs: AppearancePrefs, themeOverride?: ThemeMode) => {
    if (!isOwnerAuthed || !firebaseUser) {
      throw new Error('Owner permission required to modify global site appearance.');
    }
    setAppearance(prefs);
    setPreviewAppearance(null);
    writeStorage(STORAGE_KEYS.appearance, prefs);
    try {
      localStorage.setItem('memories_app_title', prefs.appTitle || 'MEMORIES');
    } catch {
      // ignore
    }
    await saveSiteAppearanceInFirestore(firebaseUser.uid, themeOverride || theme, prefs);
  };

  const updateProfileAvatar = async (avatarUrl: string, avatarStoragePath: string) => {
    if (!isOwnerAuthed || !firebaseUser) {
      throw new Error('Owner permission required to modify Owner profile picture.');
    }
    const next: AppearancePrefs = {
      ...appearance,
      profileAvatarUrl: avatarUrl,
      profileAvatarStoragePath: avatarStoragePath,
    };
    setAppearance(next);
    setPreviewAppearance((prev) =>
      prev
        ? { ...prev, profileAvatarUrl: avatarUrl, profileAvatarStoragePath: avatarStoragePath }
        : null
    );
    writeStorage(STORAGE_KEYS.appearance, next);
    await saveSiteAppearanceInFirestore(firebaseUser.uid, theme, next);
  };

  const saveSitePolicy = async (policy: SitePolicy) => {
    if (!isOwnerAuthed || !firebaseUser) {
      throw new Error('Owner permission required to modify site governance policy.');
    }
    await saveSitePolicyInFirestore(firebaseUser.uid, policy);
  };

  const signInWithGoogle = async (): Promise<GoogleSignInResult> => {
    setAuthError(null);
    setAuthDeniedUnauthorized(false);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;

      if (isOwnerIdentity(user.uid, user.email, user.emailVerified)) {
        const verified = await verifyAndBootstrapOwnerAdmin(
          user.uid,
          user.email,
          user.emailVerified
        );
        if (verified) {
          setIsOwnerAuthed(true);
          setCurrentUserProfile(null);
          await seedInitialMusicCatalogIfNeeded(user.uid);
          setCatalogInitialized(true);
          return { ok: true, role: 'owner' };
        }
      }

      setIsOwnerAuthed(false);
      const profile = await bootstrapOrFetchUserAccount(user, sitePolicy);
      setCurrentUserProfile(profile);
      if (profile.banned) {
        return { ok: false, role: 'guest', banned: true };
      }
      return { ok: true, role: 'user' };
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError(
          language === 'ar'
            ? 'تم إغلاق نافذة تسجيل الدخول بـ Google قبل إتمام العملية.'
            : 'Google sign-in popup was closed before completing authentication.'
        );
      } else {
        setAuthError(err instanceof Error ? err.message : 'Google sign-in failed.');
      }
      return { ok: false, role: 'guest' };
    }
  };

  const signOutAccount = async () => {
    await signOut(auth);
    setIsOwnerAuthed(false);
    setCurrentUserProfile(null);
    setAuthDeniedUnauthorized(false);
    setAuthError(null);
    setConversations([]);
    setChatStates({});
    setUserMedia([]);
    setBlockedByMeUsers([]);
    setBlockedMeUids([]);
    setAccountWallpaper(null);
    setActiveConversationId(null);
    if (route === 'owner-admin' || route === 'user-settings' || route === 'messages' || route === 'media-manager') {
      setRoute('profile');
    }
  };

  const updateCurrentUserSettings = async (
    updates: Partial<{
      displayName: string;
      username: string;
      bio: string;
      avatarUrl: string;
      avatarStoragePath: string;
      textColor: string;
      secondaryTextColor: string;
      useCustomTextColor: boolean;
      fontChoice: UserFontChoice;
      fontSize: '14px' | '16px' | '18px';
      profileTheme: UserProfileTheme;
      profileVisibility: ProfileVisibility;
      defaultContentVisibility: ProfileVisibility;
    }>
  ) => {
    if (!firebaseUser || !currentUserProfile || currentUserProfile.banned) {
      throw new Error('Active non-suspended member account required.');
    }
    await updatePersonalUserSettingsInFirestore(
      firebaseUser.uid,
      currentUserProfile,
      updates,
      sitePolicy
    );
  };

  const setUserBannedStatus = async (targetUid: string, banned: boolean) => {
    if (!isOwnerAuthed) {
      throw new Error('Owner permission required to suspend or reinstate users.');
    }
    await setUserBannedStatusInFirestore(targetUid, banned);
  };

  const uploadPersonalPhoto = async (input: {
    title: string;
    description: string;
    category: UserPhotoCategory;
    file: File;
    visibility: ProfileVisibility;
  }): Promise<string> => {
    if (!firebaseUser || (!isOwnerAuthed && (!currentUserProfile || currentUserProfile.banned))) {
      throw new Error('Active authenticated account required to upload photos.');
    }
    return uploadUserPhotoInFirestore({
      uid: firebaseUser.uid,
      isOwner: isOwnerAuthed,
      authorName: isOwnerAuthed
        ? appearance.displayName
        : currentUserProfile?.displayName || 'Member',
      authorUsername: isOwnerAuthed
        ? appearance.username
        : currentUserProfile?.username || '@member',
      title: input.title,
      description: input.description,
      category: input.category,
      file: input.file,
      visibility: input.visibility,
      currentUploadCount: currentUserProfile?.uploadCount || 0,
      policy: sitePolicy,
      language,
    });
  };

  const updatePersonalPhoto = async (
    photoId: string,
    updates: Partial<{
      title: string;
      description: string;
      category: UserPhotoCategory;
      visibility: ProfileVisibility;
    }>
  ) => {
    await updateUserPhotoInFirestore(photoId, updates);
  };

  const deletePersonalPhoto = async (photo: UserPhoto) => {
    await deleteUserPhotoInFirestore(
      photo,
      currentUserProfile?.uploadCount || 0,
      isOwnerAuthed
    );
  };

  const createPersonalPost = async (input: {
    title: string;
    body: string;
    visibility: ProfileVisibility;
  }): Promise<string> => {
    if (!firebaseUser || (!isOwnerAuthed && (!currentUserProfile || currentUserProfile.banned))) {
      throw new Error('Active authenticated account required to publish posts.');
    }
    return createUserPostInFirestore({
      uid: firebaseUser.uid,
      authorName: isOwnerAuthed
        ? appearance.displayName
        : currentUserProfile?.displayName || 'Member',
      authorUsername: isOwnerAuthed
        ? appearance.username
        : currentUserProfile?.username || '@member',
      title: input.title,
      body: input.body,
      visibility: input.visibility,
    });
  };

  const updatePersonalPost = async (
    postId: string,
    updates: Partial<{ title: string; body: string; visibility: ProfileVisibility }>
  ) => {
    await updateUserPostInFirestore(postId, updates);
  };

  const deletePersonalPost = async (postId: string) => {
    await deleteUserPostInFirestore(postId);
  };

  const formatToday = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}.${m}.${d}`;
  };

  const detectRtl = (text: string) => /[\u0600-\u06FF]/.test(text);

  const addWriting = (category: WritingCategory, title: string, body: string): WritingEntry => {
    const paragraphs = body
      .split(/\n+/)
      .map((p) => p.trim())
      .filter(Boolean);
    const isRtl = detectRtl(title + ' ' + body);
    const wordCount = body.trim().split(/\s+/).filter(Boolean).length;
    const mins = Math.max(1, Math.round(wordCount / 160));
    const metaMap: Record<WritingCategory, string> = isRtl
      ? {
          note: `ملاحظة · ${mins} د`,
          thought: `خاطرة · ${mins} د`,
          journal: `مذكرة · ${mins} د`,
          quote: 'اقتباس',
        }
      : {
          note: `NOTE · ${mins} MIN`,
          thought: `THOUGHT · ${mins} MIN`,
          journal: `JOURNAL · ${mins} MIN`,
          quote: 'QUOTATION',
        };

    const newEntry: WritingEntry = {
      id: `writing-${Date.now()}`,
      category,
      dir: isRtl ? 'rtl' : 'ltr',
      meta: metaMap[category],
      date: formatToday(),
      title: title.trim(),
      excerpt: paragraphs[0] || title.trim(),
      paragraphs: paragraphs.length ? paragraphs : [title.trim()],
      status: 'published',
    };
    setWritings((prev) => [newEntry, ...prev]);
    return newEntry;
  };

  const createAdminEntry = (payload: CreateEntryPayload) => {
    const today = formatToday();
    if (payload.type === 'photo') {
      const cat = (payload.category as PhotoCategory) || 'stillness';
      const newPhoto: PhotoEntry = {
        id: `photo-${Date.now()}`,
        title: payload.title.trim(),
        shortTitle: payload.title.trim().slice(0, 18),
        category: cat,
        album: cat === 'kyoto' ? 'Kyoto Morning' : cat === 'architecture' ? 'Architecture' : 'Stillness',
        date: today,
        camera: '35mm · Monochrome',
        description: payload.description?.trim() || 'Added from Owner Dashboard.',
        imageUrl: payload.mediaUrl?.trim() || IMAGES.kyotoMist,
        aspect: 'square',
        status: 'published',
      };
      setPhotos((prev) => [newPhoto, ...prev]);
      return;
    }

    if (payload.type === 'writing') {
      addWriting(
        (payload.category as WritingCategory) || 'note',
        payload.title,
        payload.description || payload.title
      );
      return;
    }

    if (payload.type === 'interest') {
      const cat = (payload.category as InterestCategory) || 'hobbies';
      const newInterest: InterestItem = {
        id: `interest-${Date.now()}`,
        category: cat,
        kicker: `${cat.toUpperCase()} · CURATED`,
        title: payload.title.trim(),
        description: payload.description?.trim() || 'Curated moodboard addition.',
        imageUrl: payload.mediaUrl?.trim() || IMAGES.interestBooks,
        aspect: '4/3',
        status: 'published',
      };
      setInterests((prev) => [newInterest, ...prev]);
    }
  };

  const toggleEntryStatus = (kind: 'photo' | 'writing' | 'interest', id: string) => {
    const flip = <T extends { id: string; status: 'published' | 'draft' }>(list: T[]) =>
      list.map((item) =>
        item.id === id ? { ...item, status: item.status === 'published' ? 'draft' : 'published' } : item
      );
    if (kind === 'photo') setPhotos((prev) => flip(prev));
    if (kind === 'writing') setWritings((prev) => flip(prev));
    if (kind === 'interest') setInterests((prev) => flip(prev));
  };

  const deleteEntry = (kind: 'photo' | 'writing' | 'interest', id: string) => {
    if (kind === 'photo') setPhotos((prev) => prev.filter((item) => item.id !== id));
    if (kind === 'writing') setWritings((prev) => prev.filter((item) => item.id !== id));
    if (kind === 'interest') setInterests((prev) => prev.filter((item) => item.id !== id));
  };

  const addComment = (author: string, text: string, targetId: string, targetTitle: string) => {
    const next: CommentItem = {
      id: `comment-${Date.now()}`,
      author: author.trim() || 'Reader',
      text: `"${text.trim()}"`,
      targetId,
      targetTitle,
      date: formatToday(),
      status: 'pending',
    };
    setComments((prev) => [next, ...prev]);
  };

  const updateCommentStatus = (id: string, status: CommentStatus) => {
    setComments((prev) => prev.map((c) => (c.id === id ? { ...c, status } : c)));
  };

  // ---------- MESSAGING & UPLOADED MEDIA HELPERS ----------

  const currentParticipantSummary = useMemo<ChatParticipantSummary | null>(() => {
    if (!firebaseUser || isUserBanned) return null;
    if (isOwnerAuthed) {
      return {
        uid: firebaseUser.uid,
        displayName: activeAppearance.displayName || 'Archive Owner',
        username: activeAppearance.username || '@archive',
        avatarUrl: resolvedAvatarUrl,
        isOwner: true,
      };
    }
    if (isUserAuthed && currentUserProfile) {
      return {
        uid: currentUserProfile.uid,
        displayName: currentUserProfile.displayName,
        username: currentUserProfile.username,
        avatarUrl: currentUserProfile.avatarUrl,
        isOwner: false,
      };
    }
    return null;
  }, [
    firebaseUser,
    isUserBanned,
    isOwnerAuthed,
    isUserAuthed,
    currentUserProfile,
    activeAppearance.displayName,
    activeAppearance.username,
    resolvedAvatarUrl,
  ]);

  const chatUsersDirectory = useMemo<ChatParticipantSummary[]>(() => {
    const map = new Map<string, ChatParticipantSummary>();
    map.set(OWNER_UID, {
      uid: OWNER_UID,
      displayName: activeAppearance.displayName || 'Archive Owner',
      username: activeAppearance.username || '@archive',
      avatarUrl: resolvedAvatarUrl,
      isOwner: true,
    });

    const sourceList = isOwnerAuthed ? allUsersForAdmin : publicUserProfiles;
    sourceList.forEach((u) => {
      if (!u.banned && u.uid !== OWNER_UID) {
        map.set(u.uid, {
          uid: u.uid,
          displayName: u.displayName,
          username: u.username,
          avatarUrl: u.avatarUrl,
          isOwner: false,
        });
      }
    });

    return Array.from(map.values());
  }, [
    activeAppearance.displayName,
    activeAppearance.username,
    resolvedAvatarUrl,
    isOwnerAuthed,
    allUsersForAdmin,
    publicUserProfiles,
  ]);

  const totalUnreadChats = useMemo(() => {
    if (!firebaseUser || isUserBanned) return 0;
    return conversations.reduce((count, conv) => {
      const state = chatStates[conv.id];
      if (isConversationHiddenForUser(conv, state)) return count;
      return isConversationUnreadForUser(conv, firebaseUser.uid, state) ? count + 1 : count;
    }, 0);
  }, [conversations, chatStates, firebaseUser, isUserBanned]);

  const assertActiveMessenger = (): ChatParticipantSummary => {
    if (!currentParticipantSummary || isUserBanned) {
      throw new Error('Active authenticated non-suspended account required.');
    }
    return currentParticipantSummary;
  };

  const isUserBlockedByMe = (uid: string) =>
    Boolean(uid && blockedByMeUsers.some((b) => b.blockedUid === uid));

  const hasBlockedMe = (uid: string) => Boolean(uid && blockedMeUids.includes(uid));

  const isPairBlocked = (uid: string) => isUserBlockedByMe(uid) || hasBlockedMe(uid);

  const startDirectChat = async (other: ChatParticipantSummary): Promise<string> => {
    const me = assertActiveMessenger();
    const sorted = [me.uid.trim(), other.uid.trim()].sort();
    const dmConvId = `dm_${sorted[0]}_${sorted[1]}`.slice(0, 128);
    const convId = await getOrCreateDmConversation(me, other, chatStates[dmConvId], {
      isBlocked: isPairBlocked(other.uid),
      language,
    });
    setActiveConversationId(convId);
    return convId;
  };

  const createNewGroup = async (input: {
    title: string;
    description: string;
    photoFile?: File | null;
    members: ChatParticipantSummary[];
  }): Promise<string> => {
    const me = assertActiveMessenger();
    const convId = await createGroupConversation(me, {
      ...input,
      isOwner: isOwnerAuthed,
      maxUploadSizeMb: sitePolicy.maxUploadSizeMb,
      language,
    });
    setActiveConversationId(convId);
    return convId;
  };

  const editGroupInfo = async (
    conv: Conversation,
    input: { title: string; description: string; photoFile?: File | null; removePhoto?: boolean }
  ) => {
    const me = assertActiveMessenger();
    await updateGroupDetails(conv, me.uid, {
      ...input,
      isOwner: isOwnerAuthed,
      maxUploadSizeMb: sitePolicy.maxUploadSizeMb,
      language,
    });
  };

  const inviteGroupMembers = async (conv: Conversation, newMembers: ChatParticipantSummary[]) => {
    const me = assertActiveMessenger();
    await addGroupMembers(conv, me.uid, newMembers);
  };

  const removeMemberFromGroup = async (conv: Conversation, targetUid: string) => {
    const me = assertActiveMessenger();
    await removeGroupMember(conv, me.uid, targetUid);
  };

  const toggleGroupAdminRole = async (
    conv: Conversation,
    targetUid: string,
    makeAdmin: boolean
  ) => {
    const me = assertActiveMessenger();
    await setGroupMemberAdminRole(conv, me.uid, targetUid, makeAdmin);
  };

  const sendMessageToConversation = async (
    conv: Conversation,
    input: {
      messageId?: string;
      text: string;
      imageFile?: File | null;
      replyTo?: MessageReplyRef;
    }
  ) => {
    const me = assertActiveMessenger();
    return sendChatMessage(conv, me, {
      ...input,
      isOwner: isOwnerAuthed,
      maxUploadSizeMb: sitePolicy.maxUploadSizeMb,
      myChatState: chatStates[conv.id],
      language,
    });
  };

  const reactToChatMessage = async (
    convId: string,
    msg: ChatMessage,
    emoji: ChatReactionEmoji
  ) => {
    const me = assertActiveMessenger();
    await toggleMessageReaction(convId, msg, me.uid, emoji);
  };

  const deleteChatMessageForMe = async (convId: string, messageId: string) => {
    const me = assertActiveMessenger();
    await hideMessageForMeOnly(me.uid, convId, messageId, chatStates[convId]);
  };

  const deleteChatMessageForEveryone = async (conv: Conversation, msg: ChatMessage) => {
    const me = assertActiveMessenger();
    await deleteMessageForEveryone(conv, msg, me.uid);
  };

  const forwardChatMessage = async (
    sourceMsg: ChatMessage,
    sourceIsGroup: boolean,
    targetConv: Conversation
  ) => {
    const me = assertActiveMessenger();
    if (targetConv.type === 'dm') {
      const otherUid = targetConv.memberUids.find((id) => id !== me.uid) || '';
      if (otherUid && isPairBlocked(otherUid)) {
        throw new Error(
          language === 'ar'
            ? 'لا يمكن مشاركة الرسالة إلى محادثة محظورة.'
            : 'Cannot forward a message to a blocked conversation.'
        );
      }
    }
    return forwardMessageToConversation(sourceMsg, sourceIsGroup, targetConv, me, {
      isOwner: isOwnerAuthed,
      maxUploadSizeMb: sitePolicy.maxUploadSizeMb,
      targetChatState: chatStates[targetConv.id],
      language,
    });
  };

  const markChatAsRead = async (
    convId: string,
    lastMessageAtMs?: number,
    currentMemberLastReadMs?: number
  ) => {
    if (!firebaseUser || isUserBanned) return;
    await markConversationRead(
      firebaseUser.uid,
      convId,
      chatStates[convId],
      lastMessageAtMs,
      currentMemberLastReadMs
    );
  };

  const hideConversationForMe = async (convId: string) => {
    const me = assertActiveMessenger();
    await deleteConversationForMeOnly(me.uid, convId, chatStates[convId]);
    if (activeConversationId === convId) {
      setActiveConversationId(null);
    }
  };

  const blockUser = async (target: ChatParticipantSummary) => {
    const me = assertActiveMessenger();
    await blockUserAccount(me.uid, target);
  };

  const unblockUser = async (targetUid: string) => {
    const me = assertActiveMessenger();
    await unblockUserAccount(me.uid, targetUid);
  };

  const updateMyChatWallpaper = async (
    convId: string,
    input: {
      mode: ChatWallpaperMode;
      color?: string;
      gradient?: string;
      imageFile?: File | null;
    }
  ) => {
    const me = assertActiveMessenger();
    await saveMyChatWallpaper(me.uid, convId, chatStates[convId], {
      ...input,
      isOwner: isOwnerAuthed,
      maxUploadSizeMb: sitePolicy.maxUploadSizeMb,
      language,
    });
  };

  const updateMyAccountWallpaper = async (input: {
    mode: ChatWallpaperMode;
    color?: string;
    gradient?: string;
    imageFile?: File | null;
  }) => {
    const me = assertActiveMessenger();
    return saveMyAccountWallpaper(me.uid, isOwnerAuthed, accountWallpaper, {
      ...input,
      maxUploadSizeMb: sitePolicy.maxUploadSizeMb,
      language,
    });
  };

  const deleteUploadedMedia = async (media: UserMediaRecord) => {
    const me = assertActiveMessenger();
    await deleteUserMediaCompletely(media, {
      actorUid: me.uid,
      isOwner: isOwnerAuthed,
      currentUserUploadCount: currentUserProfile?.uploadCount || 0,
      currentAvatarStoragePath: currentUserProfile?.avatarStoragePath || '',
      currentAvatarUrl: currentUserProfile?.avatarUrl || '',
      ownerAvatarStoragePath: appearance.profileAvatarStoragePath || '',
      ownerAvatarUrl: appearance.profileAvatarUrl || '',
      onClearOwnerAvatar: isOwnerAuthed ? () => updateProfileAvatar('', '') : undefined,
      onClearUserAvatar:
        isUserAuthed && currentUserProfile
          ? () => updateCurrentUserSettings({ avatarUrl: '', avatarStoragePath: '' })
          : undefined,
    });
  };

  return (
    <AppContext.Provider
      value={{
        route,
        navigate,
        selectedPhotoId,
        setSelectedPhotoId,
        selectedWritingId,
        setSelectedWritingId,
        theme,
        toggleTheme,
        setThemeMode,
        language,
        toggleLanguage,
        appearance,
        activeAppearance,
        resolvedAvatarUrl,
        setPreviewAppearance,
        saveAppearance,
        updateProfileAvatar,
        sitePolicy,
        saveSitePolicy,
        photos,
        writings,
        novels,
        hasFirestoreNovels,
        artists,
        albums,
        tracks,
        interests,
        comments,
        authReady,
        firebaseUser,
        accountRole,
        isOwnerAuthed,
        isUserAuthed,
        isUserBanned,
        authDeniedUnauthorized,
        ownerEmail: firebaseUser?.email || null,
        ownerUid: firebaseUser?.uid || null,
        authError,
        catalogInitialized,
        currentUserProfile,
        publicUserProfiles,
        allUsersForAdmin,
        userPhotos,
        userPosts,
        signInWithGoogle,
        signOutOwner: signOutAccount,
        signOutAccount,
        updateCurrentUserSettings,
        setUserBannedStatus,
        uploadPersonalPhoto,
        updatePersonalPhoto,
        deletePersonalPhoto,
        createPersonalPost,
        updatePersonalPost,
        deletePersonalPost,
        addWriting,
        createAdminEntry,
        toggleEntryStatus,
        deleteEntry,
        createMusicArtist: createMusicArtistInFirestore,
        updateMusicArtist: updateMusicArtistInFirestore,
        deleteMusicArtist: deleteMusicArtistInFirestore,
        createMusicAlbum: createMusicAlbumInFirestore,
        updateMusicAlbum: updateMusicAlbumInFirestore,
        deleteMusicAlbum: deleteMusicAlbumInFirestore,
        createMusicTrack: createMusicTrackInFirestore,
        updateMusicTrack: updateMusicTrackInFirestore,
        deleteMusicTrack: deleteMusicTrackInFirestore,
        addComment,
        updateCommentStatus,
        conversations,
        chatStates,
        userMedia,
        activeConversationId,
        setActiveConversationId,
        totalUnreadChats,
        currentParticipantSummary,
        chatUsersDirectory,
        startDirectChat,
        createNewGroup,
        editGroupInfo,
        inviteGroupMembers,
        removeMemberFromGroup,
        toggleGroupAdminRole,
        sendMessageToConversation,
        reactToChatMessage,
        deleteChatMessageForMe,
        deleteChatMessageForEveryone,
        forwardChatMessage,
        markChatAsRead,
        hideConversationForMe,
        blockedByMeUsers,
        blockedMeUids,
        isUserBlockedByMe,
        hasBlockedMe,
        isPairBlocked,
        blockUser,
        unblockUser,
        accountWallpaper,
        updateMyAccountWallpaper,
        updateMyChatWallpaper,
        deleteUploadedMedia,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
