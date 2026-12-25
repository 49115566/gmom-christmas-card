import { useId } from 'react';

export type OrnamentColor = 'berry' | 'gold' | 'pine' | 'cream' | 'blue';
export type OrnamentPattern = 'stars' | 'stripes' | 'dots' | 'snow' | 'swirl';

const PALETTE: Record<OrnamentColor, { light: string; base: string; dark: string; ink: string }> = {
  berry: { light: '#d56572', base: '#93293a', dark: '#4d101c', ink: '#ffe0b5' },
  gold: { light: '#ffe6ab', base: '#dba847', dark: '#8a5a18', ink: '#5a3610' },
  pine: { light: '#58a385', base: '#1d644b', dark: '#0a2a20', ink: '#f1d692' },
  cream: { light: '#fffaf0', base: '#ecdfc6', dark: '#b09c7d', ink: '#8b2434' },
  blue: { light: '#82a6cb', base: '#345679', dark: '#13283e', ink: '#f5dca3' },
};

interface OrnamentIconProps {
  color?: OrnamentColor;
  pattern?: OrnamentPattern;
  className?: string;
  title?: string;
}

/** A hand-built glass bauble. Used on the mantelpiece and on the family notes. */
export default function OrnamentIcon({
  color = 'berry',
  pattern = 'stars',
  className = '',
  title,
}: OrnamentIconProps) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9]/g, '');
  const p = PALETTE[color];
  const stroke = p.ink;

  const star = (cx: number, cy: number, s: number) => (
    <path
      d={`M ${cx} ${cy - s} Q ${cx + s * 0.18} ${cy - s * 0.18} ${cx + s} ${cy} Q ${cx + s * 0.18} ${cy + s * 0.18} ${cx} ${cy + s} Q ${cx - s * 0.18} ${cy + s * 0.18} ${cx - s} ${cy} Q ${cx - s * 0.18} ${cy - s * 0.18} ${cx} ${cy - s} Z`}
      fill={stroke}
      opacity="0.82"
    />
  );

  return (
    <svg
      viewBox="0 0 80 96"
      className={`ornament-icon ${className}`}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        <radialGradient id={`${uid}-glass`} cx="34%" cy="28%" r="82%">
          <stop offset="0" stopColor={p.light} />
          <stop offset="0.48" stopColor={p.base} />
          <stop offset="1" stopColor={p.dark} />
        </radialGradient>
        <linearGradient id={`${uid}-gold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff1c8" />
          <stop offset="0.45" stopColor="#e2b25b" />
          <stop offset="1" stopColor="#8e5d1b" />
        </linearGradient>
        <radialGradient id={`${uid}-shine`} cx="32%" cy="24%" r="60%">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.55" />
          <stop offset="0.35" stopColor="#ffffff" stopOpacity="0.08" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${uid}-clip`}>
          <circle cx="40" cy="50" r="28" />
        </clipPath>
      </defs>

      <line x1="40" y1="0" x2="40" y2="12" stroke="#d9b467" strokeWidth="1.4" strokeLinecap="round" />
      <rect x="32.5" y="11" width="15" height="9.5" rx="2.2" fill={`url(#${uid}-gold)`} />
      <rect x="34.6" y="19.5" width="10.8" height="4.2" rx="1.4" fill="#a8782f" />

      <circle cx="40" cy="50" r="28" fill={`url(#${uid}-glass)`} />

      <g clipPath={`url(#${uid}-clip)`}>
        {pattern === 'stripes' && (
          <>
            <path d="M -4 42 L 48 16" stroke={stroke} strokeWidth="6" opacity="0.5" />
            <path d="M -4 60 L 66 20" stroke={stroke} strokeWidth="3" opacity="0.55" />
            <path d="M 20 90 L 90 44" stroke={stroke} strokeWidth="6" opacity="0.45" />
          </>
        )}
        {pattern === 'dots' && (
          <>
            {[0, 1, 2, 3].map((row) =>
              [0, 1, 2, 3, 4].map((col) => (
                <circle
                  key={`${row}-${col}`}
                  cx={18 + col * 13 + (row % 2 ? 6 : 0)}
                  cy={30 + row * 13}
                  r="2.3"
                  fill={stroke}
                  opacity="0.72"
                />
              )),
            )}
          </>
        )}
        {pattern === 'snow' && (
          <g stroke={stroke} strokeWidth="2" strokeLinecap="round" opacity="0.8">
            <path d="M40 33 V 67 M 25.3 41.5 L 54.7 58.5 M 54.7 41.5 L 25.3 58.5" />
            <path d="M40 39 L 35 34 M40 39 L 45 34 M40 61 L 35 66 M40 61 L 45 66" />
            <path d="M31 46 L 25 46 M31 54 L 26 59 M49 46 L 55 46 M49 54 L 54 59" />
          </g>
        )}
        {pattern === 'stars' && (
          <>
            {star(31, 40, 6)}
            {star(51, 58, 7.5)}
            {star(52, 37, 4)}
            {star(29, 60, 3.5)}
            {star(43, 48, 2.6)}
          </>
        )}
        {pattern === 'swirl' && (
          <g fill="none" stroke={stroke} strokeWidth="3.2" strokeLinecap="round" opacity="0.75">
            <path d="M 15 54 C 24 32, 48 28, 54 44 C 58 55, 44 62, 39 53 C 35 45, 47 40, 62 55" />
            <path d="M 20 66 C 34 76, 56 70, 66 54" opacity="0.6" />
          </g>
        )}
      </g>

      <circle cx="40" cy="50" r="28" fill={`url(#${uid}-shine)`} />
      <ellipse cx="29.5" cy="38" rx="6" ry="10" fill="#ffffff" opacity="0.22" transform="rotate(28 29.5 38)" />
      <circle cx="40" cy="50" r="28" fill="none" stroke={`url(#${uid}-gold)`} strokeWidth="1.3" opacity="0.9" />
    </svg>
  );
}
