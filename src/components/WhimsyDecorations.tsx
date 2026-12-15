import React from 'react';
import { AVATAR_PRESETS } from '../types/publika';

export const PUBLIKA_LOGO_PATH = '/assets/aistudio/logo_04a18e7f.png';

export function DottedSwirlCorner({
  color = '#34C2C1',
  flip = false,
  className = '',
}: {
  color?: string;
  flip?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 120 90"
      fill="none"
      className={`pointer-events-none select-none ${flip ? '-scale-x-100' : ''} ${className}`}
      aria-hidden="true"
    >
      <g stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeDasharray="1 5.5">
        <path d="M8 82 C 12 45, 58 68, 52 34 C 48 16, 26 22, 32 38" />
        <path d="M22 72 C 42 58, 76 58, 86 30 C 92 14, 72 8, 66 24" />
        <path d="M54 68 C 72 68, 98 62, 108 42" />
        <circle cx="96" cy="18" r="7" />
        <circle cx="16" cy="24" r="5" />
      </g>
    </svg>
  );
}

export function DottedFlowerOrnament({
  color = '#D1E86F',
  className = '',
}: {
  color?: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 96 76"
      fill="none"
      className={`pointer-events-none select-none ${className}`}
      aria-hidden="true"
    >
      <g stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeDasharray="1 4.5">
        <path d="M18 52 C 32 38, 48 64, 62 34 C 68 20, 84 26, 78 44" />
        <path d="M38 22 C 32 10, 44 6, 48 18 C 52 6, 64 10, 58 22 C 70 22, 68 34, 56 32 C 60 44, 48 46, 48 34 C 44 46, 32 44, 38 32 C 26 34, 24 22, 38 22 Z" />
        <circle cx="22" cy="18" r="6" />
        <circle cx="76" cy="58" r="5" />
      </g>
    </svg>
  );
}

export function WroughtIronBorder({ color = '#B5175E' }: { color?: string }) {
  return (
    <svg
      viewBox="0 0 420 120"
      preserveAspectRatio="none"
      className="w-full h-24 sm:h-28 pointer-events-none select-none"
      aria-hidden="true"
    >
      <g stroke={color} strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {[0, 140, 280].map((x) => (
          <g key={x} transform={`translate(${x}, 0)`}>
            <path d="M0 118 L0 26 C0 10, 22 6, 30 22 C36 34, 22 44, 16 32" />
            <path d="M70 118 L70 12 L62 28 L78 28 Z" fill={color} fillOpacity="0.22" />
            <path d="M140 118 L140 26 C140 10, 118 6, 110 22 C104 34, 118 44, 124 32" />
            <path d="M0 54 C24 34, 46 34, 70 54 C94 34, 116 34, 140 54" />
            <path d="M0 94 L140 94" />
            <path d="M35 54 L35 118 M105 54 L105 118" />
            <path d="M35 84 L29 94 L41 94 Z" fill={color} />
            <path d="M105 84 L99 94 L111 94 Z" fill={color} />
            <circle cx="20" cy="110" r="8" />
            <circle cx="52" cy="110" r="8" />
            <circle cx="88" cy="110" r="8" />
            <circle cx="120" cy="110" r="8" />
          </g>
        ))}
      </g>
    </svg>
  );
}

export function StarSparkles({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 90" fill="none" className={className} aria-hidden="true">
      <path d="M26 14 L29 28 L42 30 L29 33 L26 48 L23 33 L10 30 L23 28 Z" fill="#D9B63E" />
      <path d="M46 48 L48 56 L56 58 L48 60 L46 68 L44 60 L36 58 L44 56 Z" fill="#E4C452" />
      <path d="M16 64 L18 72 L26 74 L18 76 L16 84 L14 76 L6 74 L14 72 Z" fill="#D9B63E" />
      <circle cx="48" cy="16" r="3" stroke="#D9B63E" strokeWidth="1.5" />
      <circle cx="10" cy="46" r="2.5" stroke="#D9B63E" strokeWidth="1.5" />
    </svg>
  );
}

export function CalendarGarland() {
  return (
    <svg viewBox="0 0 260 28" className="w-56 h-7 mx-auto -mb-2 pointer-events-none" fill="none" aria-hidden="true">
      <path d="M12 18 Q 70 4, 130 16 Q 190 4, 248 18" stroke="#D8C2EC" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M130 4 L133 11 L140 12 L134 16 L136 23 L130 19 L124 23 L126 16 L120 12 L127 11 Z" fill="#E84C98" />
      <circle cx="38" cy="14" r="3" fill="#B5175E" />
      <circle cx="222" cy="14" r="3" fill="#B5175E" />
      <circle cx="78" cy="11" r="2.2" fill="#34C2C1" />
      <circle cx="182" cy="11" r="2.2" fill="#34C2C1" />
    </svg>
  );
}

export function AvatarDisplay({
  photoUrl,
  name,
  size = 44,
  className = '',
}: {
  photoUrl?: string;
  name?: string;
  size?: number;
  className?: string;
}) {
  const isImage = photoUrl && (photoUrl.startsWith('data:') || photoUrl.startsWith('http'));
  const preset = AVATAR_PRESETS.find((p) => p.id === photoUrl) || AVATAR_PRESETS[0];

  if (isImage) {
    return (
      <img
        src={photoUrl}
        alt={name || 'Foto Profil'}
        referrerPolicy="no-referrer"
        style={{ width: size, height: size }}
        className={`rounded-full object-cover border-2 border-white shadow-sm shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      style={{ width: size, height: size, backgroundColor: preset.bg }}
      className={`rounded-full flex items-center justify-center border-2 border-white shadow-sm shrink-0 select-none ${className}`}
      aria-label={name || 'Avatar'}
    >
      <span style={{ fontSize: Math.max(16, Math.round(size * 0.52)) }}>{preset.emoji}</span>
    </div>
  );
}

export function TeamIconDisplay({
  iconType,
  iconValue,
  iconBg,
  name,
  size = 48,
  className = '',
}: {
  iconType?: 'preset' | 'image' | 'emoji';
  iconValue?: string;
  iconBg?: string;
  name?: string;
  size?: number;
  className?: string;
}) {
  const isImage =
    iconType === 'image' &&
    iconValue &&
    (iconValue.startsWith('data:') || iconValue.startsWith('http'));

  if (isImage) {
    return (
      <img
        src={iconValue}
        alt={name || 'Ikon Tim'}
        referrerPolicy="no-referrer"
        style={{ width: size, height: size }}
        className={`rounded-full object-cover border-2 border-white shadow-sm shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      style={{ width: size, height: size, backgroundColor: iconBg || '#34C2C1' }}
      className={`rounded-full flex items-center justify-center border-2 border-white shadow-sm shrink-0 select-none ${className}`}
    >
      <span style={{ fontSize: Math.max(18, Math.round(size * 0.5)) }}>
        {iconValue || '✨'}
      </span>
    </div>
  );
}

export function ContentThumbnail({
  thumbnailKey,
  platform,
  title,
  className = 'w-20 h-20',
}: {
  thumbnailKey?: string;
  platform: string;
  title: string;
  className?: string;
}) {
  const isUploaded =
    thumbnailKey && (thumbnailKey.startsWith('data:') || thumbnailKey.startsWith('http'));

  if (isUploaded) {
    return (
      <img
        src={thumbnailKey}
        alt={title}
        referrerPolicy="no-referrer"
        className={`rounded-2xl object-cover border-2 border-white/70 shadow-sm shrink-0 ${className}`}
      />
    );
  }

  const visualMap: Record<string, { bg: string; badge: string; sub: string }> = {
    'thumb:reels-phone': {
      bg: 'from-[#23202A] via-[#3A2D42] to-[#B5175E]',
      badge: '📱',
      sub: 'REELS',
    },
    'thumb:new-year': {
      bg: 'from-[#5A3921] via-[#7A4E2D] to-[#3B2313]',
      badge: '🎉',
      sub: 'SEASON',
    },
    'thumb:work-life': {
      bg: 'from-[#E8ECEF] via-[#D8E2DC] to-[#B5B991]',
      badge: '💻',
      sub: 'DESK',
    },
    'thumb:tiktok-studio': {
      bg: 'from-[#18181B] via-[#2B192E] to-[#34C2C1]',
      badge: '🎵',
      sub: 'TIKTOK',
    },
    'thumb:x-thread': {
      bg: 'from-[#1E293B] via-[#334155] to-[#0F172A]',
      badge: '✍️',
      sub: 'THREAD',
    },
    'thumb:youtube-play': {
      bg: 'from-[#991B1B] via-[#B5175E] to-[#E84C98]',
      badge: '▶️',
      sub: 'VIDEO',
    },
  };

  const theme = visualMap[thumbnailKey || ''] || visualMap['thumb:reels-phone'];

  return (
    <div
      className={`rounded-2xl bg-gradient-to-br ${theme.bg} flex flex-col items-center justify-center text-white border-2 border-white/70 shadow-sm shrink-0 select-none overflow-hidden ${className}`}
      aria-label={`${platform} ${title}`}
    >
      <span className="text-2xl leading-none mb-1">{theme.badge}</span>
      <span className="text-[10px] font-bold tracking-wider opacity-90">{theme.sub}</span>
    </div>
  );
}
