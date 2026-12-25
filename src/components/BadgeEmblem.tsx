import React from 'react';
import { DEVELOPER_RANK_BADGES, STUDENT_BADGES } from '../data/badgesAndExtras';

interface BadgeEmblemProps {
  badgeId: string;
  size?: number;
  locked?: boolean;
  className?: string;
}

export function BadgeEmblem({ badgeId, size = 56, locked = false, className = '' }: BadgeEmblemProps) {
  const def =
    STUDENT_BADGES.find((b) => b.id === badgeId) ||
    DEVELOPER_RANK_BADGES.find((b) => b.id === badgeId);

  const primary = locked ? '#64748b' : def?.color || '#2563eb';
  const accent = locked ? '#cbd5e1' : def?.accent || '#93c5fd';
  const isDev = def?.track === 'developer';
  const icon = def?.icon || 'bolt';
  const uid = badgeId.replace(/[^a-zA-Z0-9]/g, '');

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${locked ? 'grayscale opacity-55' : ''} ${className}`}
    >
      <defs>
        <linearGradient id={`bg-${uid}`} x1="12" y1="8" x2="68" y2="72" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={primary} />
          <stop offset="100%" stopColor={accent} />
        </linearGradient>
        <linearGradient id={`shine-${uid}`} x1="15" y1="10" x2="55" y2="55" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>

      {isDev ? (
        /* Developer Hexagonal Shield Crest */
        <g>
          <polygon
            points="40,5 70,21 70,55 40,75 10,55 10,21"
            fill="#0f172a"
            stroke={accent}
            strokeWidth="2.5"
          />
          <polygon
            points="40,10 65,24 65,52 40,69 15,52 15,24"
            fill={`url(#bg-${uid})`}
          />
          <polygon
            points="40,10 65,24 40,36 15,24"
            fill={`url(#shine-${uid})`}
          />
          {/* Subtle corner notches */}
          <circle cx="40" cy="14" r="2" fill="#ffffff" opacity="0.8" />
          <circle cx="40" cy="64" r="2" fill="#ffffff" opacity="0.8" />
        </g>
      ) : (
        /* Student Medallion Crest with Ribbon Accent */
        <g>
          <path d="M24 58L19 74L31 68L36 75L40 62" fill={primary} opacity="0.85" />
          <path d="M56 58L61 74L49 68L44 75L40 62" fill={primary} opacity="0.85" />
          <circle cx="40" cy="36" r="29" fill="#ffffff" stroke={primary} strokeWidth="2.5" />
          <circle cx="40" cy="36" r="25" fill={`url(#bg-${uid})`} />
          <path d="M20 26C25 14 48 11 58 22C46 21 30 25 20 35Z" fill={`url(#shine-${uid})`} />
          <circle cx="40" cy="36" r="22" stroke="#ffffff" strokeWidth="1.2" strokeDasharray="3 3" opacity="0.55" />
        </g>
      )}

      {/* Center Emblem Artwork */}
      <g transform={isDev ? 'translate(0, 2)' : 'translate(0, -3)'}>
        {icon === 'bolt' && (
          <path
            d="M44 20L28 41H39L35 58L53 36H42L44 20Z"
            fill="#ffffff"
            stroke="#111524"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        )}
        {icon === 'compass' && (
          <g>
            <circle cx="40" cy="39" r="14" stroke="#ffffff" strokeWidth="2.4" fill="none" />
            <polygon points="40,26 44,39 40,52 36,39" fill="#ffffff" />
            <circle cx="40" cy="39" r="3" fill={primary} />
          </g>
        )}
        {icon === 'book' && (
          <g>
            <path d="M25 30C31 28 36 30 40 33C44 30 49 28 55 30V49C49 47 44 48 40 52C36 48 31 47 25 49V30Z" fill="#ffffff" />
            <line x1="40" y1="33" x2="40" y2="51" stroke={primary} strokeWidth="2" />
          </g>
        )}
        {icon === 'cube' && (
          <g>
            <polygon points="40,24 54,32 40,40 26,32" fill="#ffffff" />
            <polygon points="26,32 40,40 40,55 26,47" fill="#e2e8f0" />
            <polygon points="54,32 40,40 40,55 54,47" fill="#cbd5e1" />
          </g>
        )}
        {icon === 'checklist' && (
          <g>
            <rect x="28" y="25" width="24" height="28" rx="4" fill="#ffffff" />
            <path d="M33 35L37 39L46 30" stroke={primary} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="33" y1="45" x2="47" y2="45" stroke={primary} strokeWidth="2.4" strokeLinecap="round" />
          </g>
        )}
        {icon === 'star' && (
          <polygon
            points="40,22 44.5,33 56,34 47,42 50,53 40,47 30,53 33,42 24,34 35.5,33"
            fill="#ffffff"
          />
        )}
        {icon === 'heart' && (
          <path
            d="M40 53C40 53 25 44 25 34C25 28.5 29.5 25 34 25C37 25 39 27 40 29C41 27 43 25 46 25C50.5 25 55 28.5 55 34C55 44 40 53 40 53Z"
            fill="#ffffff"
          />
        )}
        {icon === 'flask' && (
          <g>
            <path d="M36 24H44V33L52 48C53 50 51.5 52 49 52H31C28.5 52 27 50 28 48L36 33V24Z" fill="#ffffff" />
            <path d="M32 43H48L50 48C50.5 49 49.8 50 48.5 50H31.5C30.2 50 29.5 49 30 48L32 43Z" fill={primary} opacity="0.7" />
            <circle cx="40" cy="36" r="2" fill={primary} />
          </g>
        )}
        {icon === 'peak' && (
          <g>
            <polygon points="24,52 37,28 46,42 50,35 58,52" fill="#ffffff" />
            <polygon points="37,28 41,35 37,33 33,36" fill={primary} opacity="0.45" />
          </g>
        )}
        {icon === 'play' && (
          <g>
            <rect x="25" y="28" width="30" height="22" rx="5" fill="#ffffff" />
            <polygon points="37,33 48,39 37,45" fill={primary} />
          </g>
        )}

        {/* Developer Rank Chevrons / Crowns */}
        {icon === 'rank1' && (
          <path d="M29 43L40 31L51 43" stroke="#ffffff" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        )}
        {icon === 'rank2' && (
          <g stroke="#ffffff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M29 38L40 27L51 38" />
            <path d="M29 48L40 37L51 48" />
          </g>
        )}
        {icon === 'rank3' && (
          <g stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M30 33L40 24L50 33" />
            <path d="M30 42L40 33L50 42" />
            <path d="M30 51L40 42L50 51" />
          </g>
        )}
        {icon === 'rank4' && (
          <g>
            <polygon points="40,21 44,32 55,32 46,39 49,50 40,43 31,50 34,39 25,32 36,32" fill="#ffffff" />
            <circle cx="40" cy="36" r="4" fill={primary} />
          </g>
        )}
        {icon === 'rank5' && (
          <g>
            <path
              d="M25 47L28 29L35 37L40 24L45 37L52 29L55 47H25Z"
              fill="#ffffff"
              stroke="#111524"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            <rect x="26" y="49" width="28" height="4" rx="2" fill="#fde047" />
          </g>
        )}
      </g>
    </svg>
  );
}
