import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../context/AppContext';
import { COPY } from '../data/i18n';
import { ArchiveImage } from '../components/ArchiveImage';
import { IosNavIconButton } from '../components/IosNavIcons';
import { getPageTransition, getSpringTransition } from '../motionConfig';

interface ActiveTrack {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  audioUrl?: string;
  externalUrl?: string;
}

export const MusicView: React.FC = () => {
  const { language, toggleLanguage, toggleTheme, artists, albums, tracks, activeAppearance } =
    useApp();
  const t = COPY[language].music;
  const langBtn = COPY[language].langButton;
  const spring = getSpringTransition(activeAppearance.transitionSpeed);
  const fade = getPageTransition(activeAppearance.transitionSpeed);

  const publishedArtists = artists.filter((a) => a.status === 'published');
  const publishedAlbums = albums.filter((a) => a.status === 'published');
  const publishedTracks = tracks.filter((tr) => tr.status === 'published');

  const [selectedArtist, setSelectedArtist] = useState<string | null>(null);
  const [activeTrack, setActiveTrack] = useState<ActiveTrack>(() => {
    const first = publishedAlbums[0] || albums[0];
    return {
      id: first?.id || 'album-1',
      title: first?.title || 'Nocturnes for Tape',
      subtitle: first?.audioUrl || (first ? `${first.artist} · ${first.year}` : t.connectPrompt),
      imageUrl: first?.imageUrl || '',
      audioUrl: first?.audioUrl,
    };
  });

  const [isPlayingPreview, setIsPlayingPreview] = useState(false);
  const [linkModal, setLinkModal] = useState<ActiveTrack | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscStopRef = useRef<(() => void) | null>(null);
  const htmlAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (publishedAlbums.length > 0 && !publishedAlbums.some((a) => a.id === activeTrack.id)) {
      const stillInTracks = publishedTracks.some((tr) => tr.id === activeTrack.id);
      const stillInArtists = publishedArtists.some((ar) => ar.id === activeTrack.id);
      if (!stillInTracks && !stillInArtists) {
        const first = publishedAlbums[0];
        setActiveTrack({
          id: first.id,
          title: first.title,
          subtitle: first.audioUrl || `${first.artist} · ${first.year}`,
          imageUrl: first.imageUrl,
          audioUrl: first.audioUrl,
        });
      }
    }
  }, [publishedAlbums, publishedTracks, publishedArtists, activeTrack.id]);

  useEffect(() => {
    return () => {
      oscStopRef.current?.();
      if (htmlAudioRef.current) {
        htmlAudioRef.current.pause();
        htmlAudioRef.current = null;
      }
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  const stopPlayback = () => {
    oscStopRef.current?.();
    oscStopRef.current = null;
    if (htmlAudioRef.current) {
      htmlAudioRef.current.pause();
      htmlAudioRef.current = null;
    }
    setIsPlayingPreview(false);
  };

  const togglePlayback = () => {
    if (isPlayingPreview) {
      stopPlayback();
      return;
    }

    if (activeTrack.audioUrl) {
      try {
        const audio = new Audio(activeTrack.audioUrl);
        htmlAudioRef.current = audio;
        audio.onended = () => setIsPlayingPreview(false);
        audio.onerror = () => {
          setIsPlayingPreview(false);
          setLinkModal(activeTrack);
        };
        audio.play().catch(() => {
          setIsPlayingPreview(false);
          setLinkModal(activeTrack);
        });
        setIsPlayingPreview(true);
        return;
      } catch {
        // fallback to gentle ambient preview
      }
    }

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = audioCtxRef.current || new AudioCtx();
      audioCtxRef.current = ctx;
      if (ctx.state === 'suspended') ctx.resume();

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.045, ctx.currentTime + 0.6);
      gain.connect(ctx.destination);

      const freqs = [220, 277.18, 329.63];
      const oscs = freqs.map((f) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, ctx.currentTime);
        osc.connect(gain);
        osc.start();
        return osc;
      });

      oscStopRef.current = () => {
        try {
          gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.25);
          setTimeout(() => {
            oscs.forEach((o) => {
              try {
                o.stop();
                o.disconnect();
              } catch {
                // ignore
              }
            });
            gain.disconnect();
          }, 260);
        } catch {
          // ignore
        }
      };

      setIsPlayingPreview(true);
    } catch {
      setLinkModal(activeTrack);
    }
  };

  const selectAlbum = (albumId: string) => {
    const found = publishedAlbums.find((a) => a.id === albumId);
    if (!found) return;
    stopPlayback();
    setActiveTrack({
      id: found.id,
      title: found.title,
      subtitle: found.audioUrl ? found.audioUrl : `${found.artist} · ${found.year}`,
      imageUrl: found.imageUrl,
      audioUrl: found.audioUrl,
    });
  };

  const selectTrackRow = (tr: (typeof publishedTracks)[number]) => {
    stopPlayback();
    setActiveTrack({
      id: tr.id,
      title: tr.title,
      subtitle: tr.subtitle,
      imageUrl: tr.imageUrl,
      externalUrl: tr.externalUrl,
      audioUrl: tr.audioUrl,
    });
  };

  return (
    <div className="min-h-screen flex flex-col max-w-2xl md:max-w-3xl mx-auto relative">
      {/* Compact Native iOS Glass Top App Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between px-4 py-3 ios-glass-header">
        <h1 className="text-title-lg text-light-on-surface dark:text-dark-on-surface">{t.title}</h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleLanguage}
            className="px-3.5 min-h-[36px] rounded-full ios-glass-pill text-label-md text-light-on-surface dark:text-dark-on-surface cursor-pointer whitespace-nowrap ios-pressable"
          >
            {langBtn}
          </button>
          <IosNavIconButton onClick={toggleTheme} ariaLabel="Toggle appearance">
            <span className="material-symbols-outlined text-[20px] opacity-80" aria-hidden="true">
              contrast
            </span>
          </IosNavIconButton>
        </div>
      </header>

      <main className="flex-1 px-4 pt-4 pb-48 flex flex-col gap-6">
        {/* Favorite Artists Strip */}
        <section className="flex flex-col gap-2.5">
          <h2 className="text-title-md text-light-on-surface dark:text-dark-on-surface">
            {t.favoriteArtists}
          </h2>
          {publishedArtists.length > 0 ? (
            <div className="flex gap-3 overflow-x-auto pb-1.5 no-scrollbar">
              {publishedArtists.map((artist) => {
                const isSelected = selectedArtist === artist.id;
                return (
                  <motion.button
                    key={artist.id}
                    type="button"
                    whileTap={{ scale: 0.95 }}
                    transition={spring}
                    onClick={() => {
                      const next = isSelected ? null : artist.id;
                      setSelectedArtist(next);
                      if (next) {
                        stopPlayback();
                        setActiveTrack({
                          id: artist.id,
                          title: artist.name,
                          subtitle: artist.shortName,
                          imageUrl: artist.imageUrl,
                        });
                      }
                    }}
                    className="shrink-0 flex flex-col items-center gap-1.5 w-20 cursor-pointer group"
                  >
                    <div
                      className={`w-16 h-16 rounded-full overflow-hidden border transition-all ios-glass-card p-0.5 ${
                        isSelected
                          ? 'ring-2 ring-light-primary dark:ring-dark-primary scale-[1.04]'
                          : ''
                      }`}
                    >
                      <ArchiveImage
                        src={artist.imageUrl}
                        alt={artist.name}
                        className="rounded-full"
                      />
                    </div>
                    <span className="text-label-sm archive-secondary text-light-on-surface dark:text-dark-on-surface text-center truncate w-full">
                      {artist.shortName}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          ) : (
            <p className="text-body-md archive-secondary text-light-on-surface-variant dark:text-dark-on-surface-variant">
              No published artists yet.
            </p>
          )}
        </section>

        {/* Albums Grid */}
        <section className="flex flex-col gap-2.5">
          <h2 className="text-title-md text-light-on-surface dark:text-dark-on-surface">
            {t.albums}
          </h2>
          {publishedAlbums.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {publishedAlbums.map((album) => {
                const isCurrent = activeTrack.id === album.id;
                return (
                  <motion.article
                    key={album.id}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.98 }}
                    transition={spring}
                    className={`rounded-[20px] ios-glass-card p-3 ${
                      isCurrent ? 'ring-1 ring-light-primary dark:ring-dark-primary' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => selectAlbum(album.id)}
                      className="w-full text-start flex flex-col gap-2 cursor-pointer"
                    >
                      <ArchiveImage
                        src={album.imageUrl}
                        alt={album.title}
                        className="w-full aspect-square rounded-[14px] object-cover"
                      />
                      <div className="flex flex-col min-w-0">
                        <span className="archive-heading text-label-lg font-medium text-light-on-surface dark:text-dark-on-surface truncate">
                          {album.title}
                        </span>
                        <span className="text-label-sm archive-secondary text-light-on-surface-variant dark:text-dark-outline truncate">
                          {album.artist} · {album.year}
                        </span>
                      </div>
                    </button>
                  </motion.article>
                );
              })}
            </div>
          ) : (
            <p className="text-body-md archive-secondary text-light-on-surface-variant dark:text-dark-on-surface-variant">
              No published albums yet.
            </p>
          )}
        </section>

        {/* Songs & Playlists */}
        <section className="flex flex-col gap-2.5">
          <h2 className="text-title-md text-light-on-surface dark:text-dark-on-surface">
            {t.songsPlaylists}
          </h2>
          {publishedTracks.length > 0 ? (
            <div className="rounded-[22px] ios-glass-card divide-y divide-white/25 dark:divide-white/10 overflow-hidden">
              {publishedTracks.map((tr) => (
                <div
                  key={tr.id}
                  className="p-3.5 flex items-center justify-between gap-3 hover:bg-white/25 dark:hover:bg-white/5 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => selectTrackRow(tr)}
                    className="flex flex-col min-w-0 flex-1 text-start cursor-pointer"
                  >
                    <span className="archive-heading text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                      {tr.title}
                    </span>
                    <span className="text-body-md archive-secondary text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      {tr.subtitle}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      selectTrackRow(tr);
                      setLinkModal({
                        id: tr.id,
                        title: tr.title,
                        subtitle: tr.subtitle,
                        imageUrl: tr.imageUrl,
                        externalUrl: tr.externalUrl,
                        audioUrl: tr.audioUrl,
                      });
                    }}
                    aria-label={`Open ${tr.title}`}
                    className="w-10 h-10 rounded-full ios-glass-pill inline-flex items-center justify-center shrink-0 text-light-on-surface dark:text-dark-on-surface cursor-pointer ios-pressable"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      {tr.type === 'playlist' ? 'queue_music' : 'open_in_new'}
                    </span>
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-body-md archive-secondary text-light-on-surface-variant dark:text-dark-on-surface-variant">
              No published songs or playlists yet.
            </p>
          )}
        </section>
      </main>

      {/* Compact Floating iOS Glass Mini-Player */}
      <div className="fixed bottom-[5.35rem] inset-x-3 md:max-w-lg md:mx-auto z-30 rounded-[22px] ios-glass-dock p-2.5 flex items-center gap-3">
        <ArchiveImage
          src={activeTrack.imageUrl}
          alt={activeTrack.title}
          className="w-10 h-10 rounded-[10px] object-cover shrink-0 border border-white/30 dark:border-white/10"
        />
        <div className="flex-1 min-w-0 flex flex-col">
          <span className="archive-heading text-label-lg font-medium text-light-on-surface dark:text-dark-on-surface truncate">
            {activeTrack.title}
          </span>
          <span className="text-label-sm archive-secondary text-light-on-surface-variant dark:text-dark-outline truncate">
            {isPlayingPreview ? 'Listening preview active' : activeTrack.subtitle}
          </span>
        </div>
        <button
          type="button"
          onClick={togglePlayback}
          aria-label={isPlayingPreview ? 'Pause preview' : 'Play preview'}
          className="w-9 h-9 rounded-full ios-glass-pill inline-flex items-center justify-center text-light-on-surface dark:text-dark-on-surface shrink-0 cursor-pointer ios-pressable"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            {isPlayingPreview ? 'pause' : 'play_arrow'}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setLinkModal(activeTrack)}
          className="px-3.5 min-h-[34px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-sm shrink-0 cursor-pointer whitespace-nowrap ios-pressable"
        >
          {t.openLink}
        </button>
      </div>

      {/* Read-Only Stream Details Sheet for Visitors */}
      <AnimatePresence>
        {linkModal && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={linkModal.title}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={fade}
            onClick={() => setLinkModal(null)}
            className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.93, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={spring}
              onClick={(e) => e.stopPropagation()}
              className="rounded-[26px] ios-glass-modal p-5 w-full max-w-sm flex flex-col gap-4 text-light-on-surface dark:text-dark-on-surface"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <ArchiveImage
                    src={linkModal.imageUrl}
                    alt={linkModal.title}
                    className="w-12 h-12 rounded-[12px] object-cover shrink-0 border border-white/30"
                  />
                  <div className="flex flex-col min-w-0">
                    <h3 className="text-title-md truncate">{linkModal.title}</h3>
                    <span className="text-label-sm archive-secondary text-light-on-surface-variant dark:text-dark-outline truncate">
                      {linkModal.subtitle}
                    </span>
                  </div>
                </div>
                <IosNavIconButton onClick={() => setLinkModal(null)} ariaLabel="Close">
                  <span className="material-symbols-outlined text-[20px] opacity-80" aria-hidden="true">
                    close
                  </span>
                </IosNavIconButton>
              </div>
              <p className="text-body-md archive-secondary text-light-on-surface-variant dark:text-dark-on-surface-variant break-all">
                {linkModal.externalUrl
                  ? `External stream destination: ${linkModal.externalUrl}`
                  : linkModal.audioUrl
                  ? `Direct audio stream connected: ${linkModal.audioUrl}`
                  : 'No external stream link has been attached to this entry yet.'}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setLinkModal(null)}
                  className="flex-1 py-2.5 rounded-full ios-glass-pill text-label-md text-light-on-surface dark:text-dark-on-surface cursor-pointer ios-pressable"
                >
                  Close
                </button>
                {linkModal.externalUrl && (
                  <a
                    href={linkModal.externalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 py-2.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md text-center ios-pressable"
                  >
                    Open URL
                  </a>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
