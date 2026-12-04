import React, { useEffect, useState } from 'react';

interface ArchiveImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackIcon?: string;
  priority?: boolean;
}

export const ArchiveImage: React.FC<ArchiveImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackIcon = 'photo',
  priority = false,
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-light-surface-container to-light-surface-container-high dark:from-dark-surface-container dark:to-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant p-2 text-center ${className}`}
      >
        <span className="material-symbols-outlined text-[24px] opacity-60" aria-hidden="true">
          {fallbackIcon}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={priority ? 'high' : 'auto'}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
