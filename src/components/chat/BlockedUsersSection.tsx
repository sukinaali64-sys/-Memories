import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { COPY } from '../../data/i18n';
import { IMAGES } from '../../data/initialData';
import { ArchiveImage } from '../ArchiveImage';

export const BlockedUsersSection: React.FC = () => {
  const { language, blockedByMeUsers, unblockUser } = useApp();
  const t = COPY[language].messages;

  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const handleUnblock = async (uid: string) => {
    setBusyUid(uid);
    setFeedback(null);
    try {
      await unblockUser(uid);
      setFeedback({ kind: 'ok', text: t.unblockSuccessToast });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Unable to unblock user.',
      });
    } finally {
      setBusyUid(null);
    }
  };

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-col gap-0.5 px-1">
        <span className="text-[11px] tracking-[0.14em] uppercase archive-secondary opacity-70">
          {t.blockedUsersSection}
        </span>
        <h2 className="text-title-md">{t.blockedUsersTitle}</h2>
        <p className="text-body-md archive-secondary">{t.blockedUsersSubtitle}</p>
      </div>

      {feedback && (
        <div
          role="status"
          className={`rounded-[14px] px-3.5 py-2.5 text-label-md flex items-center gap-2 ${
            feedback.kind === 'ok'
              ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 border border-emerald-500/30'
              : 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container'
          }`}
        >
          <span className="material-symbols-outlined text-[17px] shrink-0" aria-hidden="true">
            {feedback.kind === 'ok' ? 'check_circle' : 'error_outline'}
          </span>
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="rounded-[24px] ios-glass-card overflow-hidden">
        {blockedByMeUsers.length === 0 ? (
          <div className="p-6 text-center text-body-md archive-secondary flex flex-col items-center gap-2">
            <span className="material-symbols-outlined text-[26px] opacity-55" aria-hidden="true">
              verified_user
            </span>
            <span>{t.blockedUsersEmpty}</span>
          </div>
        ) : (
          <div className="divide-y divide-white/25 dark:divide-white/10">
            {blockedByMeUsers.map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between gap-3 p-3.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full overflow-hidden border border-white/40 shrink-0">
                    <ArchiveImage
                      src={entry.blockedAvatarUrl || IMAGES.profilePortrait}
                      alt={entry.blockedName}
                    />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-title-md truncate">{entry.blockedName}</span>
                    {entry.blockedUsername && (
                      <span className="text-label-sm archive-secondary truncate">
                        {entry.blockedUsername}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busyUid === entry.blockedUid}
                  onClick={() => handleUnblock(entry.blockedUid)}
                  className="px-3.5 py-1.5 rounded-full ios-glass-pill text-label-md cursor-pointer ios-pressable shrink-0 disabled:opacity-55"
                >
                  {t.unblockActionBtn}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
