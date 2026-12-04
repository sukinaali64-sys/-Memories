import React from 'react';
import { ChapterLineSpacing, ChapterTextAlign } from '../types';

interface NovelBlockRendererProps {
  content: string;
  dir: 'ltr' | 'rtl';
  textAlign: ChapterTextAlign;
  lineSpacing: ChapterLineSpacing;
}

function tokenizeInline(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyCounter = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const raw = match[0];
    if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push(
        <strong key={`b-${keyCounter++}`} className="font-semibold archive-heading">
          {raw.slice(2, -2)}
        </strong>
      );
    } else if (raw.startsWith('*') && raw.endsWith('*')) {
      tokens.push(
        <em key={`i-${keyCounter++}`} className="italic">
          {raw.slice(1, -1)}
        </em>
      );
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }
  return tokens;
}

export const NovelBlockRenderer: React.FC<NovelBlockRendererProps> = ({
  content,
  dir,
  textAlign,
  lineSpacing,
}) => {
  const alignClass =
    textAlign === 'center'
      ? 'text-center'
      : textAlign === 'justify'
      ? 'text-justify'
      : dir === 'rtl'
      ? 'text-right'
      : 'text-start';

  const spacingClass =
    lineSpacing === 'compact'
      ? 'leading-[1.65] gap-3'
      : lineSpacing === 'airy'
      ? 'leading-[2.15] gap-6'
      : 'leading-[1.9] gap-4';

  const lines = (content || '').split(/\r?\n/);

  return (
    <div dir={dir} className={`flex flex-col ${spacingClass} ${alignClass}`}>
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={`sp-${idx}`} className="h-2" aria-hidden="true" />;
        }

        if (/^\*{3,}$/.test(trimmed)) {
          return (
            <div
              key={`div-${idx}`}
              className="my-3 flex items-center justify-center gap-3 opacity-60"
              aria-hidden="true"
            >
              <span className="w-10 h-px bg-current" />
              <span className="text-label-sm tracking-[0.35em]">✦</span>
              <span className="w-10 h-px bg-current" />
            </div>
          );
        }

        if (trimmed.startsWith('## ')) {
          return (
            <h3
              key={`h2-${idx}`}
              className="archive-heading text-title-lg text-light-on-surface dark:text-dark-on-surface pt-2"
            >
              {tokenizeInline(trimmed.slice(3))}
            </h3>
          );
        }

        if (trimmed.startsWith('# ')) {
          return (
            <h2
              key={`h1-${idx}`}
              className="archive-heading text-headline-sm text-light-on-surface dark:text-dark-on-surface pt-2"
            >
              {tokenizeInline(trimmed.slice(2))}
            </h2>
          );
        }

        return (
          <p
            key={`p-${idx}`}
            className="text-body-lg text-light-on-surface dark:text-dark-on-surface text-pretty"
          >
            {tokenizeInline(line)}
          </p>
        );
      })}
    </div>
  );
};
