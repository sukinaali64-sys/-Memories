import {
  AppearancePrefs,
  CommentItem,
  InterestItem,
  MusicAlbum,
  MusicArtist,
  MusicTrackItem,
  Novel,
  NovelChapter,
  PhotoEntry,
  WritingEntry,
} from '../types';

export const IMAGES = {
  profilePortrait:
    'https://lh3.googleusercontent.com/aida/ALJJyrAoaFsECbRc7V5C5Z4umQDFHQszFkct33NtvqIr76Y7OUOJncn_zzjcL6dhi5f-AhFnAdWtVjgdomY4H2cd2oSqPeiYCTNVO4bSPKIht62t7YXtpSz0h2sDlA2bUmEPuuUgwdxtFQRh18UOqKdg9tCyRd05L5R3kKBC2WpIhRN5CcOZnj6NBtxb_T2hNoIOdkq4TOIftLkc8w4zGqBnUxvNtUUkeXfi15LhgpLnwt6nAxL_6lVDKHf5dQ',
  kyotoMist:
    'https://lh3.googleusercontent.com/aida/ALJJyrBGZVvsDLzQj1ocRC0mLkRRmMeISqQGP4j-7C62uJxyDvAVUkpR8GzkZn3BcqNUbFn7aYgNdRc2ub4BewxCsgc6Z4rJeW-rws7O8iElYOI134q2h9eZQCxdT7WQgqLVbB833nUI7jS8JBn_OIH7luuBGpYIra-qezwtKLiDYrd0YBq3np6ST7IzNg8WLu4jRZGr30TNkiMu1fzIHZTZw0qllQ7Z9t9Tn18l_d2r92QSbKPsZwnko9lcng',
  brutalistShadow:
    'https://lh3.googleusercontent.com/aida/ALJJyrDZW4Gx4-atfy3HxqyPiOcUdooPELxRmVkTtg8dJvoddWYp0xQDyvtiJrEE9KEsBSC1YyRP3Rd4fyFiGl2yU7I5zhzcSrNxrBxDUAq3cGaBQi8mPz9xNxdhaJVXgz4U185fTtXxGpL7qjGPTvjxJ5f9blPbaSlChgnC-e_NebUzTFRbumssRhpz4gA-uVp6qiB12_M_XhFMDeFZXxB9aLQNJ066RYo6XYw23CVNM8CgMlCqff6xwjjhuy_m_bP1Cos',
  rainWindow:
    'https://lh3.googleusercontent.com/aida/ALJJyrCYfxt5VWXwRyNwNKomhNHNeva_m4NF0X-qgNTxIvxXGXEBCfUMsu9C_u_taVNpG2sIM2-Xymr37CgzcDXZyG_gDYZSPwLeDad2ryn2_qe7rW5A4rAod24TLLX-d4-qp8hXmk1MMntmaxUutljwM17LPT8VlgFDQOP17J7cCYeIjJxvpUz92oDmLmhe-90gD_5dga9XD3eWdEW_bvcz68tr18GhVPx1TjopzAD7WYjRUTzNg01jt_yP2A',
  minimalDesk:
    'https://lh3.googleusercontent.com/aida/ALJJyrDxmGFmNufhaNoh3bvYo1JcSA2D7LgsytPJ-Kt1Mx6WKqK0pJoa9heU8eYNeVb-O2g-4VXhRVoz5ij_7e5r0BIpzNlviAL4HLzHsgpWuQSKBVuwv_ANZzpiKcNIhzDfrgj1iPBYSuro1RboqSOZtD9G-B82oW9ZYoBvlAlKnsfCRnUisQiXAMYh6VRBiI70aHdLTF_DvdaG2ebXOcyIyG_YNBZ2pcS8nj4VvSgZ6-ZeprIRq53yv-7cuVw4VQ',
  albumNocturne:
    'https://lh3.googleusercontent.com/aida/ALJJyrDcgm3rhDTFdObBBNxfFPX-ZVD7zDzQLglbl9WJy9hwiG-pYm_rcLRgztivjRmnxCqt3mbLxl6BZQ97_85hvJdt9sV0hxPPFTvs_G-NtXXPxOxOC6eWbULSFaY44ti6xFkRBwgCCQw3doRhdNVJ2o3p-ERSq0cJl7M2bydPwEF1gW94zm5aTmLDaBW7JLzSXrv4_Ev8MSe_wUzCipMVgyzarWaBEQdLhjqGnYAyKeFGwxptey4ebEgd',
  albumStatic:
    'https://lh3.googleusercontent.com/aida/ALJJyrC1g8Mnb6XJRWy2WCjS_u6D2VGkP_ew-aE6wuah-cVt04x5JgPlcBJeUqi4yEPkSVWuaTPS7PqWr9To-iIXTiIT4PL6JM_GZoJh7sbTiI6uKCQypMEeN1qiAl9BaKonvseTwiGYBjKg1OklIjpA4-yYuKGI-uGVEY91pNr1fQ2-Wrrv_7oI8_5dtqwCNQbU6puf2KGDVw--teoYfpO800km4yivVmkZCBwYJPWDLXw6IxvCGxU',
  interestAnime:
    'https://lh3.googleusercontent.com/aida/ALJJyrCkAYBOFVi4a3R_raZGG6pM8uxtUQltH4TrrBXYbFnzNJXEHIEA33zgdZGpYpAjSTa-04Pf1DFKuwL5EuOdbasug31uRiYolBuWnpA8l-7SEtKRED9uCayJogz6b8MXicSeTZgdLBojT7h9wyXiimLPCI9BS2IEn2KuwaIfp7p5H2aTyWS9qb0r6eYuijasQ3DaCq_3BAiBtl2TXMq50ZN53I46ik3y8cTqjJoqRVQfYIQeI4I9_jJnJ58vCXo9',
  interestBooks:
    'https://lh3.googleusercontent.com/aida/ALJJyrA6OOhXv_lQzxgq5ph5rm3hngdQM1_7skqGgK0_z_f-2InrX92wRSz1IJGYPFipST2aNLC6jqCIUB-hOCniSkCOp9QnsqHGRbYgz1bgqT9DI8LmAGgg6eYMzBuG_DwRGyN6yrmCKrsc0oVE76mhitJUBkTHCV29lRDNblCufXWdF6f6hKR4TAGj-BQ7lYCTh_Swlo3BEe6Eo3m1MCKgIROPImhXKmNql3p4ajXFLJ7-qOef7VBvDeqfN6YnSxo',
};

export const INITIAL_APPEARANCE: AppearancePrefs = {
  appTitle: 'MEMORIES',
  displayName: 'Layla Al-Mansoor',
  username: '@layla.archive',
  location: 'Amman / Kyoto',
  bio: 'Visual archivist & essayist documenting monochrome stillness, 35mm film frames, and bilingual notebooks in English and Arabic.',
  shortBio: 'Quiet monochrome photographs, bilingual essays, and late-night listening logs.',
  profileAvatarUrl: '',
  profileAvatarStoragePath: '',
  bgColor: '#ECECEF',
  cardColor: '#FFFFFF',
  textColor: '#1B1B1E',
  headingColor: '#0B0B0D',
  secondaryTextColor: '#5F5E64',
  useCustomColors: false,
  glassOpacity: 68,
  backdropBlur: 18,
  reflectionIntensity: 62,
  transitionSpeed: 'natural',
  englishFont: 'Inter',
  arabicFont: 'IBM Plex Sans Arabic',
  baseFontSize: '16px',
  customFontName: '',
  customFontUrl: '',
  customFontStoragePath: '',
  customFontFormat: '',
};

export const INITIAL_PHOTOS: PhotoEntry[] = [
  {
    id: 'photo-1',
    title: 'Stone Alley Before Dawn',
    shortTitle: 'Stone Alley',
    category: 'kyoto',
    album: 'Kyoto Morning',
    date: '2026.11.18',
    camera: 'Leica M6 · Ilford HP5 400',
    description: 'First light drifting through wet cedar eaves before the morning trains.',
    imageUrl: IMAGES.kyotoMist,
    aspect: 'portrait',
    featured: true,
    kicker: 'KYOTO MORNING · 35MM',
    status: 'published',
  },
  {
    id: 'photo-2',
    title: 'Concrete & Noon Geometry',
    shortTitle: 'Noon Geometry',
    category: 'architecture',
    album: 'Architecture',
    date: '2026.10.29',
    camera: 'Contax G2 · Tri-X 400',
    description: 'Sharp afternoon angles across the museum courtyard.',
    imageUrl: IMAGES.brutalistShadow,
    aspect: 'portrait',
    status: 'published',
  },
  {
    id: 'photo-3',
    title: 'October Rain on Glass',
    shortTitle: 'October Rain',
    category: 'stillness',
    album: 'Stillness',
    date: '2026.10.12',
    camera: '35mm · 1/60s f/2',
    description: 'City lights softened behind evening rain.',
    imageUrl: IMAGES.rainWindow,
    aspect: 'square',
    status: 'published',
  },
  {
    id: 'photo-4',
    title: 'Morning Desk Notes',
    shortTitle: 'Morning Desk',
    category: 'stillness',
    album: 'Stillness',
    date: '2026.09.22',
    camera: '50mm · Natural Window Light',
    description: 'Linen notebook, fountain pen, and espresso.',
    imageUrl: IMAGES.minimalDesk,
    aspect: 'square',
    status: 'published',
  },
];

export const INITIAL_WRITINGS: WritingEntry[] = [
  {
    id: 'writing-1',
    category: 'note',
    dir: 'ltr',
    meta: 'NOTE · 4 MIN',
    date: '2026.11.24',
    title: 'On keeping an unhurried archive',
    excerpt: 'Why personal spaces feel calmer when they behave like a quiet bookshelf.',
    paragraphs: [
      'Most digital spaces are built to accelerate. A personal archive should feel like a quiet bookshelf.',
      'When photographs, fragments of prose, and late-night records live together without algorithmic urgency, memory begins to breathe at its own cadence.',
    ],
    status: 'published',
  },
  {
    id: 'writing-2',
    category: 'journal',
    dir: 'rtl',
    meta: 'مذكرة · ٣ دقائق',
    date: '2026.11.09',
    title: 'عن الهدوء في تفاصيل الأشياء',
    excerpt: 'مساحة صغيرة لحفظ اللحظات العابرة، والصور التي تشبه صمت الفجر.',
    paragraphs: [
      'مساحة صغيرة لحفظ اللحظات العابرة، والصور التي تشبه صمت الفجر قبل بداية اليوم.',
      'أحياناً تكفي صفحة واحدة هادئة لنعود إلى معنى ما رأيناه دون ضجيج.',
    ],
    status: 'published',
  },
  {
    id: 'writing-3',
    category: 'thought',
    dir: 'ltr',
    meta: 'THOUGHT · 2 MIN',
    date: '2026.10.17',
    title: 'Silver gelatin and memory',
    excerpt: 'Removing color asks you to look at light, texture, and distance instead.',
    paragraphs: [
      'Removing color asks you to look at light, texture, and distance instead.',
      'Grain holds time the way paper holds ink: imperfectly, honestly, and with tactile weight.',
    ],
    status: 'published',
  },
  {
    id: 'writing-4',
    category: 'quote',
    dir: 'ltr',
    meta: 'QUOTATION',
    date: '2026.09.30',
    title: 'In Praise of Shadows',
    excerpt: '“We find beauty not in the thing itself, but in the patterns of shadows...”',
    authorNote: '— Jun\'ichirō Tanizaki',
    paragraphs: [
      '“We find beauty not in the thing itself, but in the patterns of shadows, the light and the darkness, that one thing against another creates.” — Jun\'ichirō Tanizaki',
    ],
    status: 'published',
  },
];

export const INITIAL_ARTISTS: MusicArtist[] = [
  {
    id: 'artist-1',
    name: 'Ryuichi Sakamoto',
    shortName: 'R. Sakamoto',
    imageUrl: IMAGES.albumNocturne,
    status: 'published',
  },
  {
    id: 'artist-2',
    name: 'Ichiko Aoba',
    shortName: 'Ichiko Aoba',
    imageUrl: IMAGES.albumStatic,
    status: 'published',
  },
  {
    id: 'artist-3',
    name: 'Le Trio Joubran',
    shortName: 'Trio Joubran',
    imageUrl: IMAGES.minimalDesk,
    status: 'published',
  },
  {
    id: 'artist-4',
    name: 'Nils Frahm',
    shortName: 'Nils Frahm',
    imageUrl: IMAGES.rainWindow,
    status: 'published',
  },
];

export const INITIAL_ALBUMS: MusicAlbum[] = [
  {
    id: 'album-1',
    title: 'Nocturnes for Tape',
    artist: 'R. Sakamoto',
    year: '2024',
    imageUrl: IMAGES.albumNocturne,
    audioUrl: '',
    status: 'published',
  },
  {
    id: 'album-2',
    title: 'Saltwater Horizon',
    artist: 'Nils Frahm',
    year: '2025',
    imageUrl: IMAGES.albumStatic,
    audioUrl: '',
    status: 'published',
  },
];

export const INITIAL_TRACKS: MusicTrackItem[] = [
  {
    id: 'track-1',
    title: 'Solitude in Silver',
    subtitle: 'Haruka Nakamura · External link',
    type: 'track',
    externalUrl: 'https://bandcamp.com',
    imageUrl: IMAGES.albumNocturne,
    status: 'published',
  },
  {
    id: 'track-2',
    title: 'Rain on Cedar',
    subtitle: 'Ichiko Aoba · External link',
    type: 'track',
    externalUrl: 'https://open.spotify.com',
    imageUrl: IMAGES.albumStatic,
    status: 'published',
  },
  {
    id: 'track-3',
    title: 'Late Night Rain (Playlist)',
    subtitle: '14 tracks · Ambient & Oud',
    type: 'playlist',
    externalUrl: 'https://open.spotify.com',
    imageUrl: IMAGES.rainWindow,
    status: 'published',
  },
];

export const INITIAL_INTERESTS: InterestItem[] = [
  {
    id: 'interest-1',
    category: 'anime',
    kicker: 'ANIME · MOODBOARD',
    title: 'Mushishi & 5cm per Second',
    description: 'Quiet pacing, train platforms at night, and hand-painted rain.',
    imageUrl: IMAGES.interestAnime,
    aspect: '16/9',
    status: 'published',
  },
  {
    id: 'interest-2',
    category: 'books',
    kicker: 'BOOKS · COLLECTION',
    title: 'In Praise of Shadows',
    description: 'Essays on architecture, walking, and quiet spaces.',
    imageUrl: IMAGES.interestBooks,
    aspect: '4/3',
    status: 'published',
  },
  {
    id: 'interest-3',
    category: 'games',
    kicker: 'GAMES · CONTEMPLATIVE',
    title: 'Shadow of the Colossus',
    description: 'Minimalist worlds told through architecture, fog, and silence.',
    status: 'published',
  },
  {
    id: 'interest-4',
    category: 'hobbies',
    kicker: 'HOBBIES · ANALOG',
    title: '35mm Film & Fountain Pens',
    description: 'Developing black-and-white film and keeping paper notebooks.',
    imageUrl: IMAGES.minimalDesk,
    aspect: '4/3',
    status: 'published',
  },
];

export const INITIAL_COMMENTS: CommentItem[] = [
  {
    id: 'comment-1',
    author: 'Nadia K.',
    text: '"The monochrome framing feels remarkably calm."',
    targetTitle: 'Stone Alley Before Dawn',
    targetId: 'photo-1',
    date: '2026.11.28',
    status: 'pending',
  },
  {
    id: 'comment-2',
    author: 'Tariq S.',
    text: '"Reading the Arabic and English notes side by side feels like opening a real journal."',
    targetTitle: 'On keeping an unhurried archive',
    targetId: 'writing-1',
    date: '2026.11.25',
    status: 'approved',
  },
];

export const INITIAL_NOVELS: Novel[] = [
  {
    id: 'novel-sample-1',
    title: 'رسائل من محطة الضباب',
    description:
      'رواية هادئة تدور فصولها بين محطات القطار الليلية ودفاتر الملاحظات القديمة، حيث تتقاطع الذاكرة مع صوت المطر.',
    coverUrl: IMAGES.rainWindow,
    coverStoragePath: '',
    languageDir: 'rtl',
    status: 'published',
    totalWordCount: 84,
    chapterCount: 2,
    lastEditedChapterId: 'chapter-sample-2',
    lastEditedPosition: 0,
  },
];

export const INITIAL_CHAPTERS: Record<string, NovelChapter[]> = {
  'novel-sample-1': [
    {
      id: 'chapter-sample-1',
      novelId: 'novel-sample-1',
      title: 'الرصيف الرابع عند الفجر',
      orderIndex: 0,
      content:
        '# البداية تحت سقف المحطة\n\nلم يكن في المحطة سوى ضوء مصباح خافت ينعكس على الأسفلت المبتل، وصوت القطار الأول يقترب من البعيد.\n\n***\n\nفتحت الحقيبة الجلدية وأخرجت الدفتر الرمادي؛ كانت الصفحة الأولى لا تزال تنتظر جملتها الأولى منذ شتاءٍ طويل.',
      textAlign: 'start',
      lineSpacing: 'comfortable',
      wordCount: 41,
      cursorOffset: 0,
      novelStatus: 'published',
      status: 'published',
    },
    {
      id: 'chapter-sample-2',
      novelId: 'novel-sample-1',
      title: 'حكاية الزجاج والمطر',
      orderIndex: 1,
      content:
        '# نافذة العربة الأخيرة\n\nتتساقط قطرات المطر على الزجاج في خطوط مائلة تشبه سطوراً تُكتب ثم تُمحى قبل أن تُقرأ.\n\nكل مدينة مررنا بها تركت أثراً صغيراً في الهامش: تذكرة قديمة، أو اسم شارع، أو كوب شاي لم يكتمل.',
      textAlign: 'start',
      lineSpacing: 'comfortable',
      wordCount: 43,
      cursorOffset: 0,
      novelStatus: 'published',
      status: 'published',
    },
  ],
};
