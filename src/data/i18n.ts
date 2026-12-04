import { Language } from '../types';

export const COPY: Record<
  Language,
  {
    langButton: string;
    nav: {
      home: string;
      gallery: string;
      writings: string;
      music: string;
      messages: string;
      profile: string;
    };
    home: {
      date: string;
      greeting: string;
      secFeatured: string;
      secPhotos: string;
      secWritings: string;
      secMusic: string;
      seeAll: string;
      archive: string;
      open: string;
    };
    gallery: {
      title: string;
      searchPlaceholder: string;
      all: string;
      kyoto: string;
      architecture: string;
      stillness: string;
      personal: string;
      communityTag: string;
      uploadPhotoBtn: string;
      uploadSuccessToast: string;
      emptyTitle: string;
      emptyDesc: string;
    };
    writings: {
      title: string;
      writeBtn: string;
      all: string;
      notes: string;
      thoughts: string;
      journal: string;
      quotes: string;
      archiveBack: string;
      newWriting: string;
      ownerTag: string;
      titlePlaceholder: string;
      bodyPlaceholder: string;
      publishEntry: string;
      readerNotes: string;
      leaveNote: string;
      yourName: string;
      notePlaceholder: string;
      submitNote: string;
      noteSubmitted: string;
    };
    music: {
      title: string;
      favoriteArtists: string;
      albums: string;
      songsPlaylists: string;
      connectPrompt: string;
      openLink: string;
    };
    profile: {
      title: string;
      changeAvatarBtn: string;
      collections: string;
      photos: string;
      writings: string;
      boards: string;
      spaces: string;
      interestsTitle: string;
      interestsSub: string;
      settingsTitle: string;
      settingsSub: string;
      userSettingsTitle: string;
      userSettingsSub: string;
      loginTitle: string;
      loginSub: string;
      loginUserSub: string;
      dashboardTitle: string;
      dashboardSub: string;
      continueGoogle: string;
      signOut: string;
      ownerBadge: string;
      memberBadge: string;
      privateBadge: string;
      publicBadge: string;
      suspendedBanner: string;
      communitySpaces: string;
      noPublicPosts: string;
      messagesTitle: string;
      messagesSub: string;
      mediaManagerTitle: string;
      mediaManagerSub: string;
    };
    auth: {
      backLabel: string;
      continueGoogle: string;
      signingIn: string;
      signOut: string;
      switchAccount: string;
      returnHome: string;
      ownerSessionBadge: string;
      memberSessionBadge: string;
      openOwnerDashboard: string;
      openMySettings: string;
      openGlobalSettings: string;
      welcomeTitle: string;
      welcomeSub: string;
      memberWelcomeSub: string;
      suspendedTitle: string;
      suspendedDesc: string;
      ownerOnlyErrorTitle: string;
      ownerOnlyErrorDesc: string;
      popupClosedError: string;
      footerNote: string;
    };
    userSettings: {
      title: string;
      save: string;
      saving: string;
      savedToast: string;
      signInRequired: string;
      suspendedMsg: string;
      previewTitle: string;
      identitySection: string;
      displayName: string;
      username: string;
      bio: string;
      avatarSection: string;
      avatarSubtitle: string;
      changeAvatarBtn: string;
      avatarLockedByOwner: string;
      customizationSection: string;
      profileThemeLabel: string;
      themeGlass: string;
      themeFrost: string;
      themeObsidian: string;
      useCustomColors: string;
      headingColor: string;
      secondaryColor: string;
      fontFamilyLabel: string;
      fontDefault: string;
      fontSizeLabel: string;
      lockedByOwner: string;
      privacySection: string;
      profileVisibilityLabel: string;
      defaultContentVisibilityLabel: string;
      publicOption: string;
      privateOption: string;
      contentSection: string;
      quotaLabel: string;
      uploadPhotoTitle: string;
      photoTitlePlaceholder: string;
      photoDescPlaceholder: string;
      photoUploadBtn: string;
      photoUploading: string;
      photoUploadSuccess: string;
      myPhotosLabel: string;
      newPostTitle: string;
      postTitlePlaceholder: string;
      postBodyPlaceholder: string;
      publishPostBtn: string;
      myPostsLabel: string;
      deleteBtn: string;
      makePublic: string;
      makePrivate: string;
      noPhotosYet: string;
      noPostsYet: string;
      quotaReachedError: string;
      fileTooLargeError: string;
    };
    interests: {
      title: string;
      kicker: string;
      all: string;
      anime: string;
      books: string;
      games: string;
      hobbies: string;
    };
    avatarModal: {
      title: string;
      uploadBtn: string;
      chooseAnotherBtn: string;
      applySaveBtn: string;
      savingBtn: string;
      resetDefaultBtn: string;
      savedToast: string;
      resetToast: string;
      zoomLabel: string;
      recenterBtn: string;
      dragHint: string;
      selectPrompt: string;
      invalidType: string;
      fileTooLarge: string;
      ownerOnlyHint: string;
      ownerSignInBtn: string;
      disabledByOwnerHint: string;
    };
    novels: {
      tabArticles: string;
      tabNovels: string;
      tabCommunity: string;
      shelfTitle: string;
      newNovelBtn: string;
      editNovelBtn: string;
      deleteNovelBtn: string;
      continueWritingBtn: string;
      readNovelBtn: string;
      copySampleToEditBtn: string;
      statusPublished: string;
      statusDraft: string;
      chaptersLabel: string;
      wordsLabel: string;
      emptyNovelsTitle: string;
      emptyNovelsDesc: string;
      modalCreateTitle: string;
      modalEditTitle: string;
      novelTitleLabel: string;
      novelTitlePlaceholder: string;
      novelDescLabel: string;
      novelDescPlaceholder: string;
      novelCoverLabel: string;
      uploadCoverBtn: string;
      uploadingCoverBtn: string;
      removeCoverBtn: string;
      coverHint: string;
      coverUploadedSuccess: string;
      coverInvalidType: string;
      coverTooLarge: string;
      directionLabel: string;
      dirRtl: string;
      dirLtr: string;
      visibilityLabel: string;
      publishVisible: string;
      hideDraft: string;
      saveNovelBtn: string;
      savingNovelBtn: string;
      confirmDeleteNovel: string;
      tocTitle: string;
      noPublishedChapters: string;
      chapterPrefix: string;
      prevChapterBtn: string;
      nextChapterBtn: string;
      backToShelfBtn: string;
      backToOverviewBtn: string;
      studioTitle: string;
      chaptersListBtn: string;
      focusModeOn: string;
      focusModeOff: string;
      newChapterBtn: string;
      defaultChapterTitle: string;
      renameChapterLabel: string;
      deleteChapterBtn: string;
      confirmDeleteChapter: string;
      chapterPublished: string;
      chapterHidden: string;
      dragReorderHint: string;
      saveChapterBtn: string;
      stateSaved: string;
      stateSaving: string;
      stateUnsaved: string;
      stateError: string;
      chapterWords: string;
      totalNovelWords: string;
      resumedHint: string;
      editorPlaceholder: string;
      toolbarH1: string;
      toolbarH2: string;
      toolbarBold: string;
      toolbarItalic: string;
      toolbarDivider: string;
      toolbarAlignStart: string;
      toolbarAlignCenter: string;
      toolbarAlignJustify: string;
      spacingCompact: string;
      spacingComfortable: string;
      spacingAiry: string;
      previewMode: string;
      writeMode: string;
      chapterTitlePlaceholder: string;
      moveUp: string;
      moveDown: string;
    };
    settings: {
      title: string;
      save: string;
      saving: string;
      savedToast: string;
      savedLocalToast: string;
      livePreview: string;
      previewTag: string;
      avatarSection: string;
      avatarSubtitle: string;
      changeAvatarBtn: string;
      identitySection: string;
      appTitleLabel: string;
      displayNameLabel: string;
      usernameLabel: string;
      bioLabel: string;
      appearanceSection: string;
      lightMist: string;
      obsidianDark: string;
      resetColors: string;
      bgColor: string;
      cardColor: string;
      headingColor: string;
      secondaryTextColor: string;
      glassOpacity: string;
      backdropBlur: string;
      reflectionIntensity: string;
      transitionSpeed: string;
      speedCalm: string;
      speedNatural: string;
      speedBrisk: string;
      typographySection: string;
      uploadFontBtn: string;
      uploadingFont: string;
      removeFontBtn: string;
      fontHint: string;
      fontActiveLabel: string;
      fontPreviewSample: string;
      fontPreviewArabic: string;
      fontInvalidType: string;
      fontTooLarge: string;
      fontStorageSuccess: string;
      fontPreviewOnly: string;
      englishFont: string;
      arabicFont: string;
      baseFontSize: string;
      ownerSyncHint: string;
      ownerSignInBtn: string;
    };
    messages: {
      title: string;
      searchPlaceholder: string;
      newChatBtn: string;
      newGroupBtn: string;
      mediaBtn: string;
      signInTitle: string;
      signInDesc: string;
      bannedTitle: string;
      bannedDesc: string;
      emptyTitle: string;
      emptyDesc: string;
      dmBadge: string;
      groupBadge: string;
      noMessagesYet: string;
      photoPreview: string;
      unreadLabel: string;
      deleteForMe: string;
      deleteConfirmTitle: string;
      deleteConfirmDesc: string;
      cancelBtn: string;
      confirmBtn: string;
      typingOne: string;
      typingMany: string;
      messagePlaceholder: string;
      attachImageAria: string;
      sendAria: string;
      sendingStatus: string;
      sentStatus: string;
      failedStatus: string;
      retrySend: string;
      uploadErrorTitle: string;
      newChatTitle: string;
      userSearchPlaceholder: string;
      noMatchingUsers: string;
      createGroupTitle: string;
      groupNameLabel: string;
      groupNamePlaceholder: string;
      groupDescLabel: string;
      groupDescPlaceholder: string;
      groupPhotoLabel: string;
      chooseGroupPhoto: string;
      selectMembersLabel: string;
      createGroupSubmit: string;
      creatingGroup: string;
      groupInfoTitle: string;
      groupCreatorBadge: string;
      groupAdminBadge: string;
      groupMemberBadge: string;
      makeAdminBtn: string;
      removeAdminBtn: string;
      removeMemberBtn: string;
      addMembersBtn: string;
      leaveGroupBtn: string;
      saveGroupBtn: string;
      groupSavedToast: string;
      membersCountLabel: string;
      wallpaperTitle: string;
      wallpaperSubtitle: string;
      wallpaperDefault: string;
      wallpaperColor: string;
      wallpaperGradient: string;
      wallpaperImage: string;
      wallpaperUploadBtn: string;
      wallpaperResetBtn: string;
      wallpaperApplyBtn: string;
      wallpaperSavedToast: string;
      wallpaperResetToast: string;
      deletedImageNotice: string;
      reactAction: string;
      replyAction: string;
      copyTextAction: string;
      copiedToast: string;
      shareAction: string;
      deleteMessageAction: string;
      deleteMessageForMeBtn: string;
      deleteMessageForEveryoneBtn: string;
      deleteMessageConfirmTitle: string;
      deleteMessageConfirmDesc: string;
      deleteGroupChatForMeDesc: string;
      deletedMessageNotice: string;
      replyingToLabel: string;
      cancelReplyAria: string;
      forwardedLabel: string;
      readStatus: string;
      shareModalTitle: string;
      shareSearchPlaceholder: string;
      sharePreviewLabel: string;
      shareBlockedLabel: string;
      shareSendBtn: string;
      shareSendingBtn: string;
      shareSuccessToast: string;
      shareErrorToast: string;
      noEligibleChats: string;
      convActionsTitle: string;
      blockUserBtn: string;
      unblockUserBtn: string;
      blockConfirmTitle: string;
      blockConfirmDesc: string;
      blockSuccessToast: string;
      unblockSuccessToast: string;
      blockedBannerBlocker: string;
      blockedBannerBlocked: string;
      blockedBadge: string;
      viewProfileBtn: string;
      userProfileTitle: string;
      startDmBtn: string;
      blockedUsersSection: string;
      blockedUsersTitle: string;
      blockedUsersSubtitle: string;
      blockedUsersEmpty: string;
      unblockActionBtn: string;
      closeBtn: string;
    };
    mediaManager: {
      title: string;
      subtitle: string;
      filterAll: string;
      filterPhotos: string;
      filterChat: string;
      filterGroups: string;
      filterWallpapers: string;
      filterAvatars: string;
      emptyTitle: string;
      emptyDesc: string;
      deleteBtn: string;
      confirmTitle: string;
      confirmDesc: string;
      deletingBtn: string;
      cancelBtn: string;
      deletedToast: string;
      scopePhoto: string;
      scopeChat: string;
      scopeGroup: string;
      scopeWallpaper: string;
      scopeAccountWallpaper: string;
      scopeAvatar: string;
      signInRequired: string;
    };
    accountWallpaper: {
      sectionTitle: string;
      cardTitle: string;
      subtitle: string;
      previewLabel: string;
      previewSampleTitle: string;
      previewSampleSub: string;
      modeDefault: string;
      modeColor: string;
      modeGradient: string;
      modeImage: string;
      chooseImageBtn: string;
      changeImageBtn: string;
      imageHint: string;
      applyBtn: string;
      savingBtn: string;
      resetBtn: string;
      savedToast: string;
      resetToast: string;
      pickImageError: string;
    };
  }
> = {
  en: {
    langButton: 'عربي',
    nav: {
      home: 'Home',
      gallery: 'Gallery',
      writings: 'Writings',
      music: 'Music',
      messages: 'Messages',
      profile: 'Profile',
    },
    home: {
      date: 'DEC 02, 2026',
      greeting: 'Good afternoon',
      secFeatured: 'Featured memory',
      secPhotos: 'Recent photos',
      secWritings: 'Recent writings',
      secMusic: 'Favorite music',
      seeAll: 'See all',
      archive: 'Archive',
      open: 'Open',
    },
    gallery: {
      title: 'Gallery',
      searchPlaceholder: 'Search albums or frames...',
      all: 'All',
      kyoto: 'Kyoto',
      architecture: 'Architecture',
      stillness: 'Stillness',
      personal: 'Shared',
      communityTag: 'Added Frame',
      uploadPhotoBtn: 'Upload Photo',
      uploadSuccessToast: 'Photo uploaded and saved to Gallery.',
      emptyTitle: 'No matching frames',
      emptyDesc: 'Try another album or clear your search.',
    },
    writings: {
      title: 'Writings',
      writeBtn: 'Write',
      all: 'All',
      notes: 'Notes',
      thoughts: 'Thoughts',
      journal: 'Journal',
      quotes: 'Quotes',
      archiveBack: 'Archive',
      newWriting: 'New Writing',
      ownerTag: 'OWNER',
      titlePlaceholder: 'Title...',
      bodyPlaceholder: 'Write in English or Arabic...',
      publishEntry: 'Publish entry',
      readerNotes: 'Reader notes',
      leaveNote: 'Leave a note for moderation',
      yourName: 'Your name',
      notePlaceholder: 'Share a quiet reflection...',
      submitNote: 'Send note',
      noteSubmitted: 'Submitted for owner review.',
    },
    music: {
      title: 'Music',
      favoriteArtists: 'Favorite artists',
      albums: 'Albums',
      songsPlaylists: 'Songs & playlists',
      connectPrompt: 'Connect audio URL in Owner Admin',
      openLink: 'Open link',
    },
    profile: {
      title: 'Profile',
      changeAvatarBtn: 'Change Profile Picture',
      collections: 'Personal collections',
      photos: 'Photos',
      writings: 'Writings',
      boards: 'Boards',
      spaces: 'Spaces & preferences',
      interestsTitle: 'Interests & Moodboards',
      interestsSub: 'Anime, books, games & hobbies',
      settingsTitle: 'Site Appearance (Owner)',
      settingsSub: 'Global glass, colors & typography',
      userSettingsTitle: 'My Account Settings',
      userSettingsSub: 'Profile, personal theme, privacy & uploads',
      loginTitle: 'Google Sign In & Account',
      loginSub: 'Sign in with Google to create your space',
      loginUserSub: 'Manage session or switch Google account',
      dashboardTitle: 'Owner Dashboard',
      dashboardSub: 'Music, users, governance & content control',
      continueGoogle: 'Continue with Google',
      signOut: 'Sign out',
      ownerBadge: 'Owner',
      memberBadge: 'Member',
      privateBadge: 'Private Profile',
      publicBadge: 'Public Profile',
      suspendedBanner: 'This account is suspended by the Owner. Posting and uploads are disabled.',
      communitySpaces: 'Community Member Spaces',
      noPublicPosts: 'No public member posts yet.',
      messagesTitle: 'Messages & Groups',
      messagesSub: 'Private chats, group rooms & custom wallpapers',
      mediaManagerTitle: 'Uploaded Images Manager',
      mediaManagerSub: 'Review and permanently delete your uploaded photos',
    },
    auth: {
      backLabel: 'Back',
      continueGoogle: 'Continue with Google',
      signingIn: 'Signing in with Google...',
      signOut: 'Sign out',
      switchAccount: 'Switch Google account',
      returnHome: 'Return to Home',
      ownerSessionBadge: 'EXCLUSIVE OWNER ACCOUNT',
      memberSessionBadge: 'GOOGLE MEMBER ACCOUNT',
      openOwnerDashboard: 'Open Owner Dashboard',
      openMySettings: 'Open My Account Settings',
      openGlobalSettings: 'Global Site Settings',
      welcomeTitle: 'Welcome to MEMORIES',
      welcomeSub: 'Sign in in one tap with Google to create your personal space, customize your profile, and share photos or writings.',
      memberWelcomeSub: 'Your personal profile, privacy settings, and uploads are isolated to your account.',
      suspendedTitle: 'Account Suspended',
      suspendedDesc: 'Your account has been suspended by the site Owner. Writing, uploading, and profile changes are currently disabled.',
      ownerOnlyErrorTitle: 'Owner Permission Required',
      ownerOnlyErrorDesc: 'This section belongs exclusively to the site Owner. Your regular account settings are available in My Account Settings.',
      popupClosedError: 'Google sign-in window was closed before completing authentication.',
      footerNote: 'Protected by Firebase Auth & Firestore Security Rules',
    },
    userSettings: {
      title: 'My Account Settings',
      save: 'Save Changes',
      saving: 'Saving...',
      savedToast: 'Your personal settings were saved without altering site-wide design.',
      signInRequired: 'Continue with Google to customize your personal space, privacy, and uploads.',
      suspendedMsg: 'Account suspended by Owner — changes and uploads are disabled.',
      previewTitle: 'PERSONAL PROFILE PREVIEW',
      identitySection: 'PERSONAL IDENTITY',
      displayName: 'Display name',
      username: 'Username',
      bio: 'Short bio',
      avatarSection: 'PERSONAL PROFILE PICTURE',
      avatarSubtitle: 'Saved only to your personal account',
      changeAvatarBtn: 'Change Photo',
      avatarLockedByOwner: 'Profile picture uploads are currently locked by the Owner.',
      customizationSection: 'PERSONAL APPEARANCE (SCOPED TO YOUR PROFILE)',
      profileThemeLabel: 'Profile Card Style',
      themeGlass: 'iOS Glass',
      themeFrost: 'Silver Frost',
      themeObsidian: 'Obsidian Tint',
      useCustomColors: 'Use personal text colors on my profile',
      headingColor: 'Personal heading color',
      secondaryColor: 'Personal secondary text',
      fontFamilyLabel: 'Personal font',
      fontDefault: 'Site Default',
      fontSizeLabel: 'Personal text size',
      lockedByOwner: 'Restricted by Owner governance policy.',
      privacySection: 'PRIVACY & VISIBILITY',
      profileVisibilityLabel: 'Profile visibility',
      defaultContentVisibilityLabel: 'Default photo & writing visibility',
      publicOption: 'Public (Visible to visitors)',
      privateOption: 'Private (Only me & Owner)',
      contentSection: 'MY PHOTOS & WRITINGS',
      quotaLabel: 'Uploads used',
      uploadPhotoTitle: 'Add Personal Photo',
      photoTitlePlaceholder: 'Photo title...',
      photoDescPlaceholder: 'Short caption or memory...',
      photoUploadBtn: 'Choose & Upload Image',
      photoUploading: 'Uploading...',
      photoUploadSuccess: 'Photo uploaded and saved to your account.',
      myPhotosLabel: 'My Uploaded Photos',
      newPostTitle: 'Write Personal Post',
      postTitlePlaceholder: 'Post title...',
      postBodyPlaceholder: 'Write a personal thought in Arabic or English...',
      publishPostBtn: 'Publish to My Space',
      myPostsLabel: 'My Writings',
      deleteBtn: 'Delete',
      makePublic: 'Make Public',
      makePrivate: 'Make Private',
      noPhotosYet: 'No uploaded photos yet.',
      noPostsYet: 'No personal writings yet.',
      quotaReachedError: 'Upload quota reached. Delete an existing photo or contact the Owner.',
      fileTooLargeError: 'File exceeds the Owner size limit.',
    },
    interests: {
      title: 'Interests',
      kicker: 'MOODBOARDS',
      all: 'All',
      anime: 'Anime',
      books: 'Books',
      games: 'Games',
      hobbies: 'Hobbies',
    },
    avatarModal: {
      title: 'Profile Picture',
      uploadBtn: 'Upload Image from Device',
      chooseAnotherBtn: 'Choose Another Image',
      applySaveBtn: 'Crop & Save Profile Picture',
      savingBtn: 'Uploading...',
      resetDefaultBtn: 'Remove Photo & Reset to Default',
      savedToast: 'Profile picture updated successfully.',
      resetToast: 'Profile picture reset to default.',
      zoomLabel: 'Zoom',
      recenterBtn: 'Reset Position',
      dragHint: 'Drag image to reposition inside circle',
      selectPrompt: 'Supports JPG, PNG, WEBP',
      invalidType: 'Unsupported image format. Choose JPG, PNG, or WEBP.',
      fileTooLarge: 'Image file exceeds the allowed size limit.',
      ownerOnlyHint: 'Sign in with Google to upload and crop your profile picture.',
      ownerSignInBtn: 'Continue with Google',
      disabledByOwnerHint: 'Avatar uploads are currently disabled by the Owner policy.',
    },
    novels: {
      tabArticles: 'Notes & Essays',
      tabNovels: 'My Novels',
      tabCommunity: 'Member Writings',
      shelfTitle: 'Novels Library',
      newNovelBtn: 'New Novel',
      editNovelBtn: 'Edit Details',
      deleteNovelBtn: 'Delete Novel',
      continueWritingBtn: 'Continue Writing',
      readNovelBtn: 'Read Novel',
      copySampleToEditBtn: 'Open in Writing Studio',
      statusPublished: 'Published',
      statusDraft: 'Hidden Draft',
      chaptersLabel: 'chapters',
      wordsLabel: 'words',
      emptyNovelsTitle: 'No novels published yet',
      emptyNovelsDesc: 'Create your first novel with chapters, cover art, and focused writing tools.',
      modalCreateTitle: 'Create New Novel',
      modalEditTitle: 'Edit Novel Details',
      novelTitleLabel: 'Novel title',
      novelTitlePlaceholder: 'Enter novel title...',
      novelDescLabel: 'Synopsis / Description',
      novelDescPlaceholder: 'Short premise or summary...',
      novelCoverLabel: 'Cover image',
      uploadCoverBtn: 'Upload Cover',
      uploadingCoverBtn: 'Uploading...',
      removeCoverBtn: 'Remove cover',
      coverHint: 'JPG, PNG, WEBP · Uploaded to Firebase Storage',
      coverUploadedSuccess: 'Novel cover uploaded successfully.',
      coverInvalidType: 'Unsupported image format. Choose JPG, PNG, or WEBP.',
      coverTooLarge: 'Cover image exceeds 8 MB.',
      directionLabel: 'Writing direction',
      dirRtl: 'Arabic / RTL',
      dirLtr: 'English / LTR',
      visibilityLabel: 'Visibility for visitors',
      publishVisible: 'Published (Visible)',
      hideDraft: 'Hidden (Owner Only)',
      saveNovelBtn: 'Save Novel',
      savingNovelBtn: 'Saving...',
      confirmDeleteNovel: 'Delete this novel and all its chapters permanently?',
      tocTitle: 'Chapters',
      noPublishedChapters: 'No published chapters yet.',
      chapterPrefix: 'Chapter',
      prevChapterBtn: 'Previous Chapter',
      nextChapterBtn: 'Next Chapter',
      backToShelfBtn: 'All Novels',
      backToOverviewBtn: 'Novel Overview',
      studioTitle: 'Writing Studio',
      chaptersListBtn: 'Chapters',
      focusModeOn: 'Exit Focus',
      focusModeOff: 'Focus Mode',
      newChapterBtn: 'New Chapter',
      defaultChapterTitle: 'Chapter',
      renameChapterLabel: 'Rename',
      deleteChapterBtn: 'Delete',
      confirmDeleteChapter: 'Delete this chapter permanently?',
      chapterPublished: 'Published',
      chapterHidden: 'Draft',
      dragReorderHint: 'Drag chapters to reorder',
      saveChapterBtn: 'Save Chapter',
      stateSaved: 'Saved',
      stateSaving: 'Saving...',
      stateUnsaved: 'Unsaved changes',
      stateError: 'Save error',
      chapterWords: 'chapter words',
      totalNovelWords: 'novel total',
      resumedHint: 'Resumed from your last position',
      editorPlaceholder: 'Begin writing this chapter cleanly without distractions...',
      toolbarH1: 'Heading',
      toolbarH2: 'Subheading',
      toolbarBold: 'Bold',
      toolbarItalic: 'Italic',
      toolbarDivider: 'Break',
      toolbarAlignStart: 'Align Start',
      toolbarAlignCenter: 'Center',
      toolbarAlignJustify: 'Justify',
      spacingCompact: 'Compact',
      spacingComfortable: 'Standard',
      spacingAiry: 'Airy',
      previewMode: 'Preview',
      writeMode: 'Write',
      chapterTitlePlaceholder: 'Chapter title...',
      moveUp: 'Move up',
      moveDown: 'Move down',
    },
    settings: {
      title: 'Site Appearance (Owner)',
      save: 'Save',
      saving: 'Saving...',
      savedToast: 'Settings saved to Firebase and applied site-wide.',
      savedLocalToast: 'Saved on this device. Sign in as Owner to publish to all visitors.',
      livePreview: 'LIVE IOS GLASS PREVIEW',
      previewTag: 'PREVIEW',
      avatarSection: 'OWNER PROFILE PICTURE',
      avatarSubtitle: 'Synced to Firebase Storage across all pages',
      changeAvatarBtn: 'Change Photo',
      identitySection: 'APP & PROFILE IDENTITY',
      appTitleLabel: 'Application title (editable)',
      displayNameLabel: 'Display name',
      usernameLabel: 'Username',
      bioLabel: 'Biography',
      appearanceSection: 'APPEARANCE',
      lightMist: 'Light Mist',
      obsidianDark: 'Obsidian Dark',
      resetColors: 'Use default theme colors',
      bgColor: 'Background',
      cardColor: 'Glass tint',
      headingColor: 'Heading color',
      secondaryTextColor: 'Secondary text',
      glassOpacity: 'Glass opacity',
      backdropBlur: 'Blur strength',
      reflectionIntensity: 'Reflection intensity',
      transitionSpeed: 'Transition speed',
      speedCalm: 'Calm',
      speedNatural: 'Natural',
      speedBrisk: 'Brisk',
      typographySection: 'TYPOGRAPHY',
      uploadFontBtn: 'Upload Font File',
      uploadingFont: 'Uploading to Firebase...',
      removeFontBtn: 'Remove & Reset Default',
      fontHint: 'Supports TTF, OTF, WOFF, WOFF2 · Max 5 MB',
      fontActiveLabel: 'Active custom font',
      fontPreviewSample: 'Quiet monochrome light, captured on 35mm.',
      fontPreviewArabic: 'ضوء هادئ وتفاصيل محفوظة بعناية.',
      fontInvalidType: 'Unsupported format. Please select a TTF, OTF, WOFF, or WOFF2 file.',
      fontTooLarge: 'Font file is too large. Maximum size is 5 MB.',
      fontStorageSuccess: 'Font uploaded to Firebase Storage. Click Save to apply for all visitors.',
      fontPreviewOnly: 'Live preview active locally. Sign in as Owner to upload to Firebase Storage.',
      englishFont: 'English default font',
      arabicFont: 'Arabic default font',
      baseFontSize: 'Base font size',
      ownerSyncHint: 'Owner account required to modify global site appearance and fonts.',
      ownerSignInBtn: 'Owner Sign In',
    },
    messages: {
      title: 'Messages',
      searchPlaceholder: 'Search conversations or groups...',
      newChatBtn: 'New Chat',
      newGroupBtn: 'New Group',
      mediaBtn: 'My Images',
      signInTitle: 'Sign in for Private Messages & Groups',
      signInDesc: 'Continue with Google to start private chats, create custom groups, and personalize conversation wallpapers.',
      bannedTitle: 'Messaging Disabled',
      bannedDesc: 'Your account has been suspended by the Owner. Messaging and group actions are disabled.',
      emptyTitle: 'No conversations yet',
      emptyDesc: 'Start a private 1-on-1 conversation or create a group with members.',
      dmBadge: 'Direct',
      groupBadge: 'Group',
      noMessagesYet: 'Say hello to begin the conversation.',
      photoPreview: 'Photo',
      unreadLabel: 'unread',
      deleteForMe: 'Delete from my list',
      deleteConfirmTitle: 'Delete conversation from your list?',
      deleteConfirmDesc: 'This removes the chat history and hides the conversation only for your account. Other participants keep their copy.',
      cancelBtn: 'Cancel',
      confirmBtn: 'Delete for me',
      typingOne: 'is typing...',
      typingMany: 'are typing...',
      messagePlaceholder: 'iMessage...',
      attachImageAria: 'Attach image',
      sendAria: 'Send message',
      sendingStatus: 'Sending...',
      sentStatus: 'Sent',
      failedStatus: 'Failed',
      retrySend: 'Retry',
      uploadErrorTitle: 'Image not sent',
      newChatTitle: 'Start Private Chat',
      userSearchPlaceholder: 'Search by name or @username...',
      noMatchingUsers: 'No matching accounts found.',
      createGroupTitle: 'Create New Group',
      groupNameLabel: 'Group name',
      groupNamePlaceholder: 'e.g. Midnight Film Club',
      groupDescLabel: 'Description',
      groupDescPlaceholder: 'What is this group about...',
      groupPhotoLabel: 'Group photo',
      chooseGroupPhoto: 'Choose Group Photo',
      selectMembersLabel: 'Invite members',
      createGroupSubmit: 'Create Group',
      creatingGroup: 'Creating...',
      groupInfoTitle: 'Group Info & Members',
      groupCreatorBadge: 'Creator',
      groupAdminBadge: 'Admin',
      groupMemberBadge: 'Member',
      makeAdminBtn: 'Make Admin',
      removeAdminBtn: 'Remove Admin',
      removeMemberBtn: 'Remove',
      addMembersBtn: 'Add Selected Members',
      leaveGroupBtn: 'Leave Group',
      saveGroupBtn: 'Save Group Info',
      groupSavedToast: 'Group details saved successfully.',
      membersCountLabel: 'members',
      wallpaperTitle: 'Chat Wallpaper',
      wallpaperSubtitle: 'Customizes this conversation only for your account without changing anyone else’s view or site theme.',
      wallpaperDefault: 'Default Glass',
      wallpaperColor: 'Solid Tint',
      wallpaperGradient: 'Soft Gradient',
      wallpaperImage: 'Custom Photo',
      wallpaperUploadBtn: 'Upload Wallpaper Image',
      wallpaperResetBtn: 'Reset to Default',
      wallpaperApplyBtn: 'Apply Wallpaper',
      wallpaperSavedToast: 'Chat wallpaper updated for your account.',
      wallpaperResetToast: 'Chat wallpaper reset to default.',
      deletedImageNotice: 'Image removed by sender',
      reactAction: 'React',
      replyAction: 'Reply',
      copyTextAction: 'Copy text',
      copiedToast: 'Message copied to clipboard.',
      shareAction: 'Share',
      deleteMessageAction: 'Delete message',
      deleteMessageForMeBtn: 'Delete for me only',
      deleteMessageForEveryoneBtn: 'Delete for everyone',
      deleteMessageConfirmTitle: 'Delete message',
      deleteMessageConfirmDesc: 'Choose whether to hide this message only for your account or delete it for everyone in this chat.',
      deleteGroupChatForMeDesc: 'This clears the group chat history and hides it only from your list. Other members and shared group files stay unaffected.',
      deletedMessageNotice: 'This message was deleted',
      replyingToLabel: 'Replying to',
      cancelReplyAria: 'Cancel reply',
      forwardedLabel: 'Forwarded',
      readStatus: 'Read',
      shareModalTitle: 'Share Message to Chat',
      shareSearchPlaceholder: 'Search a chat or group...',
      sharePreviewLabel: 'Message preview',
      shareBlockedLabel: 'Blocked',
      shareSendBtn: 'Send',
      shareSendingBtn: 'Sending...',
      shareSuccessToast: 'Message forwarded successfully.',
      shareErrorToast: 'Could not share message to that conversation.',
      noEligibleChats: 'No matching conversations found.',
      convActionsTitle: 'Conversation Options',
      blockUserBtn: 'Block user',
      unblockUserBtn: 'Unblock user',
      blockConfirmTitle: 'Block this user?',
      blockConfirmDesc: 'You and this user will no longer be able to send messages, typing indicators, or reactions in direct chat. Previous chat history stays preserved, and you can unblock anytime from Settings.',
      blockSuccessToast: 'User blocked. Direct messaging is now disabled.',
      unblockSuccessToast: 'User unblocked. Direct messaging is restored.',
      blockedBannerBlocker: 'You blocked this user. Unblock to send new messages.',
      blockedBannerBlocked: 'Messaging is unavailable in this conversation.',
      blockedBadge: 'Blocked',
      viewProfileBtn: 'Profile & Options',
      userProfileTitle: 'Member Profile',
      startDmBtn: 'Send Direct Message',
      blockedUsersSection: 'BLOCKED USERS',
      blockedUsersTitle: 'Blocked Accounts',
      blockedUsersSubtitle: 'Blocked users cannot message you directly or react in direct chats. Unblock anytime.',
      blockedUsersEmpty: 'You have not blocked any users.',
      unblockActionBtn: 'Unblock',
      closeBtn: 'Close',
    },
    mediaManager: {
      title: 'My Uploaded Images',
      subtitle: 'Manage and permanently delete your uploaded photos from Storage and app records.',
      filterAll: 'All',
      filterPhotos: 'Photos',
      filterChat: 'Chats',
      filterGroups: 'Groups',
      filterWallpapers: 'Wallpapers',
      filterAvatars: 'Avatars',
      emptyTitle: 'No uploaded images yet',
      emptyDesc: 'Images you upload in Gallery, Chats, Groups, Wallpapers, or Profile will appear here.',
      deleteBtn: 'Delete',
      confirmTitle: 'Delete uploaded image permanently?',
      confirmDesc: 'This removes the image from Firebase Storage and deletes its linked record so it can no longer be viewed anywhere.',
      deletingBtn: 'Deleting...',
      cancelBtn: 'Cancel',
      deletedToast: 'Image deleted from Firebase Storage and Firestore.',
      scopePhoto: 'Personal Photo',
      scopeChat: 'Chat Attachment',
      scopeGroup: 'Group Photo',
      scopeWallpaper: 'Chat Wallpaper',
      scopeAccountWallpaper: 'Account Background',
      scopeAvatar: 'Profile Picture',
      signInRequired: 'Sign in with Google to view and delete your uploaded images.',
    },
    accountWallpaper: {
      sectionTitle: 'MY ACCOUNT BACKGROUND',
      cardTitle: 'Personal App Background',
      subtitle: 'Saved exclusively inside your account and persists across page refreshes without changing other users’ backgrounds.',
      previewLabel: 'LIVE PERSONAL BACKDROP PREVIEW',
      previewSampleTitle: 'Your Personal Space',
      previewSampleSub: 'Glass cards remain crisp and legible above your chosen background.',
      modeDefault: 'Default Glass',
      modeColor: 'Solid Color',
      modeGradient: 'Gradient',
      modeImage: 'Custom Image',
      chooseImageBtn: 'Choose Background Image',
      changeImageBtn: 'Choose Another Image',
      imageHint: 'Supports JPG, PNG, WEBP',
      applyBtn: 'Save My Background',
      savingBtn: 'Uploading & Saving...',
      resetBtn: 'Reset to Default',
      savedToast: 'Personal background saved to your account and preserved across refreshes.',
      resetToast: 'Background reset to default.',
      pickImageError: 'Please select a background image first.',
    },
  },
  ar: {
    langButton: 'EN',
    nav: {
      home: 'الرئيسية',
      gallery: 'المعرض',
      writings: 'الكتابات',
      music: 'الموسيقى',
      messages: 'المحادثات',
      profile: 'الملف',
    },
    home: {
      date: '٠٢ ديسمبر ٢٠٢٦',
      greeting: 'مساء الخير',
      secFeatured: 'ذكرى مختارة',
      secPhotos: 'أحدث الصور',
      secWritings: 'أحدث الكتابات',
      secMusic: 'الموسيقى المفضلة',
      seeAll: 'عرض الكل',
      archive: 'الأرشيف',
      open: 'فتح',
    },
    gallery: {
      title: 'المعرض',
      searchPlaceholder: 'ابحث في الألبومات أو الصور...',
      all: 'الكل',
      kyoto: 'كيوتو',
      architecture: 'العمارة',
      stillness: 'السكون',
      personal: 'مضافة',
      communityTag: 'صورة مضافة',
      uploadPhotoBtn: 'رفع صورة',
      uploadSuccessToast: 'تم رفع الصورة وحفظها في المعرض بنجاح.',
      emptyTitle: 'لا توجد صور مطابقة',
      emptyDesc: 'جرّب تصنيفاً آخر أو امسح نص البحث.',
    },
    writings: {
      title: 'الكتابات',
      writeBtn: 'كتابة',
      all: 'الكل',
      notes: 'ملاحظات',
      thoughts: 'خواطر',
      journal: 'يوميات',
      quotes: 'اقتباسات',
      archiveBack: 'الأرشيف',
      newWriting: 'تدوينة جديدة',
      ownerTag: 'المالكة',
      titlePlaceholder: 'العنوان...',
      bodyPlaceholder: 'اكتب بالعربية أو الإنجليزية...',
      publishEntry: 'نشر التدوينة',
      readerNotes: 'ملاحظات القراء',
      leaveNote: 'أضف ملاحظة للمراجعة',
      yourName: 'الاسم',
      notePlaceholder: 'شارك انطباعك بهدوء...',
      submitNote: 'إرسال الملاحظة',
      noteSubmitted: 'تم الإرسال لمراجعة المالكة.',
    },
    music: {
      title: 'الموسيقى',
      favoriteArtists: 'الفنانون المفضلون',
      albums: 'الألبومات',
      songsPlaylists: 'المقطوعات والقوائم',
      connectPrompt: 'أضف رابط الصوت من لوحة المالكة',
      openLink: 'فتح الرابط',
    },
    profile: {
      title: 'الملف الشخصي',
      changeAvatarBtn: 'تغيير صورة الحساب',
      collections: 'المجموعات الشخصية',
      photos: 'صور',
      writings: 'كتابات',
      boards: 'لوحات',
      spaces: 'المساحات والتفضيلات',
      interestsTitle: 'الاهتمامات ولوحات الإلهام',
      interestsSub: 'أنمي، كتب، ألعاب وهوايات',
      settingsTitle: 'إعدادات الموقع العامة (المالكة)',
      settingsSub: 'المظهر العام، الزجاج، الألوان والخطوط',
      userSettingsTitle: 'إعدادات حسابي',
      userSettingsSub: 'الصورة، المظهر الشخصي، الخصوصية ومنشوراتي',
      loginTitle: 'الحساب والدخول عبر Google',
      loginSub: 'سجّل بضغطة واحدة لإنشاء مساحتك الشخصية',
      loginUserSub: 'إدارة الجلسة أو تبديل حساب Google',
      dashboardTitle: 'لوحة تحكم المالكة',
      dashboardSub: 'الموسيقى، إدارة المستخدمين والسياسات',
      continueGoogle: 'المتابعة باستخدام Google',
      signOut: 'تسجيل الخروج',
      ownerBadge: 'المالكة',
      memberBadge: 'عضو',
      privateBadge: 'حساب خاص',
      publicBadge: 'حساب عام',
      suspendedBanner: 'هذا الحساب محظور حالياً من قِبل المالكة. تم تعطيل النشر والرفع.',
      communitySpaces: 'مساحات الأعضاء العامة',
      noPublicPosts: 'لا توجد كتابات عامة للأعضاء بعد.',
      messagesTitle: 'المحادثات والمجموعات',
      messagesSub: 'محادثات خاصة، مجموعات وخلفيات مخصصة لكل محادثة',
      mediaManagerTitle: 'إدارة الصور المرفوعة',
      mediaManagerSub: 'استعراض وحذف صورك المرفوعة نهائياً من التخزين',
    },
    auth: {
      backLabel: 'رجوع',
      continueGoogle: 'Continue with Google · المتابعة بحساب Google',
      signingIn: 'جارٍ تسجيل الدخول عبر Google...',
      signOut: 'تسجيل الخروج',
      switchAccount: 'تبديل حساب Google',
      returnHome: 'العودة للرئيسية',
      ownerSessionBadge: 'حساب المالكة الرئيسي',
      memberSessionBadge: 'حساب عضو عبر Google',
      openOwnerDashboard: 'فتح لوحة تحكم المالكة',
      openMySettings: 'فتح إعدادات حسابي',
      openGlobalSettings: 'إعدادات الموقع العامة',
      welcomeTitle: 'مرحباً بك في MEMORIES',
      welcomeSub: 'سجّل الدخول أو أنشئ حسابك بضغطة واحدة عبر Google بدون كلمة مرور لتخصيص ملفك ونشر صورك وكتاباتك.',
      memberWelcomeSub: 'إعداداتك الشخصية وخصوصيتك وملفاتك مستقلة تماماً عن إعدادات الموقع العامة.',
      suspendedTitle: 'الحساب محظور',
      suspendedDesc: 'تم حظر هذا الحساب من قِبل المالكة. لا يمكنك النشر أو رفع الملفات أو تعديل الإعدادات.',
      ownerOnlyErrorTitle: 'صلاحية المالكة مطلوبة',
      ownerOnlyErrorDesc: 'هذا القسم حصري لحساب المالكة فقط. يمكنك إدارة حسابك الشخصي من «إعدادات حسابي».',
      popupClosedError: 'تم إغلاق نافذة تسجيل الدخول بـ Google قبل إتمام العملية.',
      footerNote: 'محمي عبر Firebase Authentication وقواعد الأمان',
    },
    userSettings: {
      title: 'إعدادات حسابي',
      save: 'حفظ التغييرات',
      saving: 'جارٍ الحفظ...',
      savedToast: 'تم حفظ إعداداتك الشخصية بنجاح دون التأثير على تصميم الموقع العام.',
      signInRequired: 'سجّل باستخدام Google لتخصيص حسابك الشخصي وخصوصيتك ورفع صورك.',
      suspendedMsg: 'حسابك محظور حالياً — تم تعطيل التعديل والرفع.',
      previewTitle: 'معاينة ملفك الشخصي',
      identitySection: 'الهوية الشخصية',
      displayName: 'الاسم الظاهر',
      username: 'اسم المستخدم',
      bio: 'نبذة قصيرة',
      avatarSection: 'صورة الحساب الشخصية',
      avatarSubtitle: 'تُحفظ لحسابك الشخصي فقط',
      changeAvatarBtn: 'تغيير الصورة',
      avatarLockedByOwner: 'تم تعطيل رفع الصور الشخصية حالياً من إعدادات المالكة.',
      customizationSection: 'المظهر الشخصي (داخل صفحتك فقط)',
      profileThemeLabel: 'نمط بطاقة الحساب',
      themeGlass: 'زجاج iOS',
      themeFrost: 'فضي شفاف',
      themeObsidian: 'داكن زجاجي',
      useCustomColors: 'تفعيل ألوان نصوص مخصصة لحسابي',
      headingColor: 'لون العناوين الشخصي',
      secondaryColor: 'لون النصوص الثانوية',
      fontFamilyLabel: 'الخط الشخصي',
      fontDefault: 'خط الموقع الافتراضي',
      fontSizeLabel: 'حجم الخط الشخصي',
      lockedByOwner: 'مقيد حالياً بواسطة سياسة المالكة.',
      privacySection: 'الخصوصية والظهور',
      profileVisibilityLabel: 'ظهور الملف الشخصي',
      defaultContentVisibilityLabel: 'الظهور الافتراضي للصور والكتابات',
      publicOption: 'عام (ظاهر للزوار)',
      privateOption: 'خاص (لي وللمالكة فقط)',
      contentSection: 'صوري وكتاباتي الخاصة',
      quotaLabel: 'الحصة المستخدمة',
      uploadPhotoTitle: 'إضافة صورة شخصية',
      photoTitlePlaceholder: 'عنوان الصورة...',
      photoDescPlaceholder: 'وصف قصير أو ذكرى...',
      photoUploadBtn: 'اختيار ورفع صورة',
      photoUploading: 'جارٍ الرفع...',
      photoUploadSuccess: 'تم رفع الصورة وحفظها في حسابك بنجاح.',
      myPhotosLabel: 'صوري المرفوعة',
      newPostTitle: 'كتابة منشور شخصي',
      postTitlePlaceholder: 'عنوان المنشور...',
      postBodyPlaceholder: 'اكتب خاطرة أو نصاً بالعربية أو الإنجليزية...',
      publishPostBtn: 'نشر في مساحتي',
      myPostsLabel: 'كتاباتي',
      deleteBtn: 'حذف',
      makePublic: 'تحويل لعام',
      makePrivate: 'تحويل لخاص',
      noPhotosYet: 'لم ترفع أي صور بعد.',
      noPostsYet: 'لم تكتب أي منشورات بعد.',
      quotaReachedError: 'تم الوصول للحد الأقصى للملفات. احذف صورة سابقة للمتابعة.',
      fileTooLargeError: 'حجم الملف يتجاوز الحد المسموح به من المالكة.',
    },
    interests: {
      title: 'الاهتمامات',
      kicker: 'لوحات الإلهام',
      all: 'الكل',
      anime: 'أنمي',
      books: 'كتب',
      games: 'ألعاب',
      hobbies: 'هوايات',
    },
    avatarModal: {
      title: 'صورة الحساب',
      uploadBtn: 'رفع صورة من الجهاز',
      chooseAnotherBtn: 'اختيار صورة أخرى',
      applySaveBtn: 'قص وحفظ صورة الحساب',
      savingBtn: 'جارٍ الرفع...',
      resetDefaultBtn: 'حذف الصورة والعودة للافتراضية',
      savedToast: 'تم تحديث صورة الحساب وحفظها بنجاح.',
      resetToast: 'تمت إعادة صورة الحساب إلى الافتراضية.',
      zoomLabel: 'التكبير',
      recenterBtn: 'إعادة ضبط الموضع',
      dragHint: 'اسحب الصورة لضبط موضعها داخل الدائرة',
      selectPrompt: 'يدعم JPG و PNG و WEBP',
      invalidType: 'صيغة غير مدعومة. يرجى اختيار صورة JPG أو PNG أو WEBP.',
      fileTooLarge: 'حجم الصورة يتجاوز الحد المسموح به.',
      ownerOnlyHint: 'سجّل الدخول بحساب Google لرفع صورة حسابك وتعديلها.',
      ownerSignInBtn: 'المتابعة باستخدام Google',
      disabledByOwnerHint: 'تم إيقاف رفع صور الحسابات حالياً من سياسة المالكة.',
    },
    novels: {
      tabArticles: 'المقالات والمذكرات',
      tabNovels: 'رواياتي',
      tabCommunity: 'كتابات الأعضاء',
      shelfTitle: 'مكتبة الروايات',
      newNovelBtn: 'رواية جديدة',
      editNovelBtn: 'تعديل التفاصيل',
      deleteNovelBtn: 'حذف الرواية',
      continueWritingBtn: 'متابعة الكتابة',
      readNovelBtn: 'قراءة الرواية',
      copySampleToEditBtn: 'فتح في استوديو الكتابة',
      statusPublished: 'منشورة',
      statusDraft: 'مخفية (مسودة)',
      chaptersLabel: 'فصول',
      wordsLabel: 'كلمة',
      emptyNovelsTitle: 'لا توجد روايات منشورة بعد',
      emptyNovelsDesc: 'أنشئ روايتك الأولى مع غلاف مستقل وقائمة فصول ومحرر كتابة متكامل.',
      modalCreateTitle: 'إنشاء رواية جديدة',
      modalEditTitle: 'تعديل تفاصيل الرواية',
      novelTitleLabel: 'عنوان الرواية',
      novelTitlePlaceholder: 'أدخل عنوان الرواية...',
      novelDescLabel: 'وصف الرواية',
      novelDescPlaceholder: 'نبذة مختصرة عن الرواية...',
      novelCoverLabel: 'صورة الغلاف',
      uploadCoverBtn: 'رفع غلاف من الجهاز',
      uploadingCoverBtn: 'جارٍ الرفع...',
      removeCoverBtn: 'إزالة الغلاف',
      coverHint: 'JPG أو PNG أو WEBP · يُحفظ في Firebase Storage',
      coverUploadedSuccess: 'تم رفع صورة غلاف الرواية بنجاح.',
      coverInvalidType: 'صيغة غير مدعومة. اختر JPG أو PNG أو WEBP.',
      coverTooLarge: 'حجم الغلاف يتجاوز 8 ميجابايت.',
      directionLabel: 'اتجاه الكتابة',
      dirRtl: 'عربي (من اليمين لليسار)',
      dirLtr: 'إنجليزي (من اليسار لليمين)',
      visibilityLabel: 'الظهور للزوار',
      publishVisible: 'منشورة للزوار',
      hideDraft: 'مخفية عن الزوار',
      saveNovelBtn: 'حفظ الرواية',
      savingNovelBtn: 'جارٍ الحفظ...',
      confirmDeleteNovel: 'هل تريد حذف هذه الرواية وجميع فصولها نهائياً؟',
      tocTitle: 'فهرس الفصول',
      noPublishedChapters: 'لا توجد فصول منشورة بعد.',
      chapterPrefix: 'الفصل',
      prevChapterBtn: 'الفصل السابق',
      nextChapterBtn: 'الفصل التالي',
      backToShelfBtn: 'جميع الروايات',
      backToOverviewBtn: 'صفحة الرواية',
      studioTitle: 'استوديو الكتابة',
      chaptersListBtn: 'الفصول',
      focusModeOn: 'إظهار الفصول',
      focusModeOff: 'وضع التركيز',
      newChapterBtn: 'فصل جديد',
      defaultChapterTitle: 'الفصل',
      renameChapterLabel: 'إعادة تسمية',
      deleteChapterBtn: 'حذف',
      confirmDeleteChapter: 'هل تريد حذف هذا الفصل نهائياً؟',
      chapterPublished: 'منشور',
      chapterHidden: 'مسودة',
      dragReorderHint: 'اسحب الفصول لإعادة الترتيب',
      saveChapterBtn: 'حفظ الفصل',
      stateSaved: 'تم الحفظ',
      stateSaving: 'جارٍ الحفظ...',
      stateUnsaved: 'تعديلات غير محفوظة',
      stateError: 'تعذر الحفظ',
      chapterWords: 'كلمة في الفصل',
      totalNovelWords: 'إجمالي الرواية',
      resumedHint: 'تمت متابعة الكتابة من آخر موضع',
      editorPlaceholder: 'ابدأ الكتابة هنا بهدوء دون تشتيت...',
      toolbarH1: 'عنوان رئيسي',
      toolbarH2: 'عنوان فرعي',
      toolbarBold: 'عريض',
      toolbarItalic: 'مائل',
      toolbarDivider: 'فاصل',
      toolbarAlignStart: 'محاذاة البداية',
      toolbarAlignCenter: 'توسيط',
      toolbarAlignJustify: 'ضبط',
      spacingCompact: 'متقارب',
      spacingComfortable: 'مريح',
      spacingAiry: 'واسع',
      previewMode: 'معاينة',
      writeMode: 'تحرير',
      chapterTitlePlaceholder: 'عنوان الفصل...',
      moveUp: 'تحريك لأعلى',
      moveDown: 'تحريك لأسفل',
    },
    settings: {
      title: 'إعدادات الموقع العامة',
      save: 'حفظ',
      saving: 'جارٍ الحفظ...',
      savedToast: 'تم حفظ الإعدادات في Firebase وتطبيقها على كامل الموقع.',
      savedLocalToast: 'تم الحفظ محلياً. سجّل دخول المالكة لحفظها لجميع الزوار.',
      livePreview: 'معاينة زجاجية مباشرة',
      previewTag: 'معاينة',
      avatarSection: 'صورة حساب المالكة',
      avatarSubtitle: 'تُحفظ في Firebase Storage وتتحدّث في جميع الصفحات',
      changeAvatarBtn: 'تغيير الصورة',
      identitySection: 'هوية التطبيق والملف العام',
      appTitleLabel: 'عنوان التطبيق (قابل للتعديل)',
      displayNameLabel: 'الاسم الظاهر',
      usernameLabel: 'اسم المستخدم',
      bioLabel: 'السيرة المختصرة',
      appearanceSection: 'المظهر والزجاج (Appearance)',
      lightMist: 'ضباب فاتح',
      obsidianDark: 'داكن أوبسيديان',
      resetColors: 'استخدام ألوان السمة الافتراضية',
      bgColor: 'لون الخلفية',
      cardColor: 'لون البطاقة',
      headingColor: 'لون العناوين',
      secondaryTextColor: 'النصوص الثانوية',
      glassOpacity: 'شفافية الزجاج',
      backdropBlur: 'قوة الضبابية Blur',
      reflectionIntensity: 'شدة الانعكاسات',
      transitionSpeed: 'سرعة الانتقالات',
      speedCalm: 'هادئ',
      speedNatural: 'طبيعي',
      speedBrisk: 'سريع',
      typographySection: 'تخصيص الخط (Typography)',
      uploadFontBtn: 'رفع ملف خط من الجهاز',
      uploadingFont: 'جارٍ الرفع إلى Firebase...',
      removeFontBtn: 'إزالة الخط والعودة للافتراضي',
      fontHint: 'يدعم TTF و OTF و WOFF و WOFF2 · الحد الأقصى 5 ميجابايت',
      fontActiveLabel: 'الخط المخصص النشط',
      fontPreviewSample: 'Quiet monochrome light, captured on 35mm.',
      fontPreviewArabic: 'ضوء هادئ وتفاصيل محفوظة بعناية.',
      fontInvalidType: 'صيغة غير مدعومة. يرجى اختيار ملف TTF أو OTF أو WOFF أو WOFF2.',
      fontTooLarge: 'حجم ملف الخط كبير جداً. الحد الأقصى 5 ميجابايت.',
      fontStorageSuccess: 'تم رفع الخط إلى Firebase Storage. اضغط حفظ لتطبيقه على جميع الصفحات.',
      fontPreviewOnly: 'المعاينة المباشرة نشطة محلياً. سجّل دخول المالكة لرفع الخط وحفظه سحابياً.',
      englishFont: 'الخط الإنجليزي الافتراضي',
      arabicFont: 'الخط العربي الافتراضي',
      baseFontSize: 'حجم الخط الأساسي',
      ownerSyncHint: 'حساب المالكة فقط يمكنه تعديل تصميم الموقع العام وحفظه للجميع.',
      ownerSignInBtn: 'دخول المالكة',
    },
    messages: {
      title: 'المحادثات',
      searchPlaceholder: 'ابحث في المحادثات أو المجموعات...',
      newChatBtn: 'محادثة جديدة',
      newGroupBtn: 'مجموعة جديدة',
      mediaBtn: 'صوري المرفوعة',
      signInTitle: 'سجّل الدخول للمحادثات والمجموعات',
      signInDesc: 'تابع باستخدام حساب Google لبدء محادثات خاصة وإنشاء مجموعات وتخصيص خلفية كل محادثة.',
      bannedTitle: 'المحادثات معطّلة',
      bannedDesc: 'هذا الحساب محظور حالياً من قِبل المالكة. تم تعطيل المراسلة والمجموعات.',
      emptyTitle: 'لا توجد محادثات بعد',
      emptyDesc: 'ابدأ محادثة خاصة أو أنشئ مجموعة ودعُ الأعضاء إليها.',
      dmBadge: 'خاصة',
      groupBadge: 'مجموعة',
      noMessagesYet: 'أرسل رسالة لبدء المحادثة.',
      photoPreview: 'صورة مرفقة',
      unreadLabel: 'غير مقروءة',
      deleteForMe: 'حذف من قائمتي فقط',
      deleteConfirmTitle: 'حذف المحادثة من قائمتك؟',
      deleteConfirmDesc: 'سيتم حذف المحادثة وإخفاء السجل من حسابك فقط دون حذفها من حساب الطرف الآخر.',
      cancelBtn: 'إلغاء',
      confirmBtn: 'حذف من حسابي',
      typingOne: 'يكتب الآن...',
      typingMany: 'يكتبون الآن...',
      messagePlaceholder: 'اكتب رسالة...',
      attachImageAria: 'إرفاق صورة',
      sendAria: 'إرسال الرسالة',
      sendingStatus: 'جارٍ الإرسال...',
      sentStatus: 'تم الإرسال',
      failedStatus: 'فشل الإرسال',
      retrySend: 'إعادة المحاولة',
      uploadErrorTitle: 'لم يتم إرسال الصورة',
      newChatTitle: 'بدء محادثة خاصة',
      userSearchPlaceholder: 'ابحث بالاسم أو @اسم_المستخدم...',
      noMatchingUsers: 'لا توجد حسابات مطابقة.',
      createGroupTitle: 'إنشاء مجموعة جديدة',
      groupNameLabel: 'اسم المجموعة',
      groupNamePlaceholder: 'مثال: نادي التصوير الهادئ',
      groupDescLabel: 'وصف المجموعة',
      groupDescPlaceholder: 'اكتب وصفاً مختصراً للمجموعة...',
      groupPhotoLabel: 'صورة المجموعة',
      chooseGroupPhoto: 'اختيار صورة المجموعة',
      selectMembersLabel: 'إضافة الأعضاء',
      createGroupSubmit: 'إنشاء المجموعة',
      creatingGroup: 'جارٍ الإنشاء...',
      groupInfoTitle: 'معلومات المجموعة والأعضاء',
      groupCreatorBadge: 'المنشئ',
      groupAdminBadge: 'مشرف',
      groupMemberBadge: 'عضو',
      makeAdminBtn: 'ترقية لمشرف',
      removeAdminBtn: 'إزالة الإشراف',
      removeMemberBtn: 'إزالة',
      addMembersBtn: 'إضافة الأعضاء المحددين',
      leaveGroupBtn: 'مغادرة المجموعة',
      saveGroupBtn: 'حفظ تعديلات المجموعة',
      groupSavedToast: 'تم حفظ تعديلات المجموعة بنجاح.',
      membersCountLabel: 'أعضاء',
      wallpaperTitle: 'خلفية المحادثة',
      wallpaperSubtitle: 'تُطبّق هذه الخلفية على هذه المحادثة في حسابك فقط دون التأثير على الطرف الآخر أو بقية الموقع.',
      wallpaperDefault: 'الافتراضية الزجاجية',
      wallpaperColor: 'لون هادئ',
      wallpaperGradient: 'تدرج لوني',
      wallpaperImage: 'صورة مخصصة',
      wallpaperUploadBtn: 'رفع صورة خلفية',
      wallpaperResetBtn: 'إعادة للافتراضية',
      wallpaperApplyBtn: 'تطبيق الخلفية',
      wallpaperSavedToast: 'تم حفظ خلفية المحادثة لحسابك بنجاح.',
      wallpaperResetToast: 'تمت إعادة خلفية المحادثة للافتراضية.',
      deletedImageNotice: 'تم حذف الصورة من المرسل',
      reactAction: 'تفاعل',
      replyAction: 'رد',
      copyTextAction: 'نسخ النص',
      copiedToast: 'تم نسخ نص الرسالة.',
      shareAction: 'مشاركة',
      deleteMessageAction: 'حذف الرسالة',
      deleteMessageForMeBtn: 'حذف لي فقط',
      deleteMessageForEveryoneBtn: 'حذف للجميع',
      deleteMessageConfirmTitle: 'خيارات حذف الرسالة',
      deleteMessageConfirmDesc: 'اختر إخفاء الرسالة من حسابك فقط أو حذفها نهائياً لدى جميع أطراف المحادثة.',
      deleteGroupChatForMeDesc: 'سيتم مسح سجل المجموعة وإخفاؤها من قائمتك فقط. لن تتأثر المجموعة أو رسائل وملفات بقية الأعضاء.',
      deletedMessageNotice: 'تم حذف هذه الرسالة',
      replyingToLabel: 'الرد على',
      cancelReplyAria: 'إلغاء الرد',
      forwardedLabel: 'محوّلة',
      readStatus: 'تمت القراءة',
      shareModalTitle: 'مشاركة الرسالة إلى محادثة',
      shareSearchPlaceholder: 'ابحث عن محادثة أو مجموعة...',
      sharePreviewLabel: 'معاينة الرسالة',
      shareBlockedLabel: 'محظور',
      shareSendBtn: 'إرسال',
      shareSendingBtn: 'جارٍ الإرسال...',
      shareSuccessToast: 'تمت مشاركة الرسالة بنجاح.',
      shareErrorToast: 'تعذر إرسال الرسالة إلى هذه المحادثة.',
      noEligibleChats: 'لا توجد محادثات مطابقة.',
      convActionsTitle: 'خيارات المحادثة',
      blockUserBtn: 'حظر المستخدم',
      unblockUserBtn: 'إلغاء الحظر',
      blockConfirmTitle: 'حظر هذا المستخدم؟',
      blockConfirmDesc: 'لن يتمكن أي منكما من إرسال رسائل أو تفاعلات في المحادثة الخاصة، مع بقاء السجل السابق محفوظاً، ويمكنك فك الحظر لاحقاً من الإعدادات.',
      blockSuccessToast: 'تم حظر المستخدم وإيقاف المراسلة الخاصة بينكما.',
      unblockSuccessToast: 'تم إلغاء الحظر واستعادة إمكانية المراسلة.',
      blockedBannerBlocker: 'قمت بحظر هذا المستخدم. ألغِ الحظر للتمكن من المراسلة مجدداً.',
      blockedBannerBlocked: 'المراسلة غير متاحة حالياً في هذه المحادثة.',
      blockedBadge: 'محظور',
      viewProfileBtn: 'الملف الشخصي والخيارات',
      userProfileTitle: 'ملف العضو',
      startDmBtn: 'بدء محادثة خاصة',
      blockedUsersSection: 'المستخدمون المحظورون',
      blockedUsersTitle: 'قائمة الحظر',
      blockedUsersSubtitle: 'الحسابات المحظورة لا يمكنها مراسلتك أو التفاعل في المحادثات الخاصة. يمكنك فك الحظر في أي وقت.',
      blockedUsersEmpty: 'لا يوجد مستخدمون محظورون حالياً.',
      unblockActionBtn: 'إلغاء الحظر',
      closeBtn: 'إغلاق',
    },
    mediaManager: {
      title: 'إدارة الصور المرفوعة',
      subtitle: 'استعرض جميع الصور التي رفعتها واحذفها نهائياً من Firebase Storage وقاعدة البيانات.',
      filterAll: 'الكل',
      filterPhotos: 'الصور الشخصية',
      filterChat: 'المحادثات',
      filterGroups: 'المجموعات',
      filterWallpapers: 'الخلفيات',
      filterAvatars: 'صور الحساب',
      emptyTitle: 'لا توجد صور مرفوعة بعد',
      emptyDesc: 'الصور التي ترفعها في المعرض أو المحادثات أو المجموعات أو الخلفيات ستظهر هنا.',
      deleteBtn: 'حذف',
      confirmTitle: 'حذف الصورة نهائياً؟',
      confirmDesc: 'سيتم حذف الصورة من Firebase Storage وإزالة ارتباطها من قاعدة البيانات بشكل دائم.',
      deletingBtn: 'جارٍ الحذف...',
      cancelBtn: 'إلغاء',
      deletedToast: 'تم حذف الصورة نهائياً من التخزين وقاعدة البيانات.',
      scopePhoto: 'صورة شخصية',
      scopeChat: 'صورة محادثة',
      scopeGroup: 'صورة مجموعة',
      scopeWallpaper: 'خلفية محادثة',
      scopeAccountWallpaper: 'خلفية حسابي',
      scopeAvatar: 'صورة الحساب',
      signInRequired: 'سجّل الدخول بحساب Google لعرض صورك المرفوعة وإدارتها.',
    },
    accountWallpaper: {
      sectionTitle: 'خلفية حسابي الخاصة',
      cardTitle: 'خلفية التطبيق لحسابك فقط',
      subtitle: 'تُحفظ داخل حسابك فقط وتظهر لك بعد تحديث الصفحة دون تغيير خلفيات بقية المستخدمين.',
      previewLabel: 'معاينة خلفية حسابك المباشرة',
      previewSampleTitle: 'مساحتك الخاصة',
      previewSampleSub: 'تبقى البطاقات الزجاجية واضحة وسهلة القراءة فوق الخلفية المختارة.',
      modeDefault: 'الافتراضية الزجاجية',
      modeColor: 'لون هادئ',
      modeGradient: 'تدرج لوني',
      modeImage: 'صورة من جهازي',
      chooseImageBtn: 'اختيار صورة خلفية من الجهاز',
      changeImageBtn: 'تغيير صورة الخلفية',
      imageHint: 'يدعم JPG و PNG و WEBP',
      applyBtn: 'حفظ خلفيتي الشخصية',
      savingBtn: 'جارٍ الرفع والحفظ...',
      resetBtn: 'إزالة الخلفية والعودة للافتراضية',
      savedToast: 'تم حفظ خلفية حسابك وتطبيقها على حسابك فقط.',
      resetToast: 'تمت إعادة الخلفية للافتراضية.',
      pickImageError: 'يرجى اختيار صورة خلفية أولاً.',
    },
  },
};
