import type { RefObject } from 'react';
import Snowfall from './Snowfall';

interface HeroProps {
  onOpen: () => void;
  primaryButtonRef: RefObject<HTMLButtonElement | null>;
}

export default function Hero({ onOpen, primaryButtonRef }: HeroProps) {
  return (
    <section id="top" className="hero">
      <Snowfall className="hero__snow" density={84} seed={1225} maxSize={2.6} opacity={0.7} />
      <div className="hero__glow hero__glow--one" aria-hidden="true" />
      <div className="hero__glow hero__glow--two" aria-hidden="true" />

      <div className="container hero__inner">
        <div className="hero__copy">
          <p className="eyebrow hero__eyebrow">Christmas 2026 · From the Truitts</p>
          <h1 className="hero__title">
            <span className="hero__merry">Merry Christmas,</span>
            <span className="hero__name script-gold">G'mom</span>
          </h1>
          <p className="hero__lede">
            Five people, one very hopeful dog, and a whole lot of love—all of it headed your way this Christmas.
          </p>
          <div className="hero__actions">
            <button
              ref={primaryButtonRef}
              type="button"
              className="btn btn--gold btn--large"
              onClick={onOpen}
              data-open-card
            >
              <span>Open your card</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M8 5.5v13l11-6.5-11-6.5Z" />
              </svg>
            </button>
            <a className="btn btn--ghost" href="#letter">
              Read your letter
            </a>
          </div>
          <p className="hero__hint">
            Best with sound on <span aria-hidden="true">·</span> about two minutes
            <br className="hero__hint-break" /> from Joy, Walter, James, Craig, Bryce &amp; Newt
          </p>
        </div>

        <div className="hero__art">
          <button type="button" className="envelope" onClick={onOpen} aria-label="Open your Christmas card for G'mom">
            <span className="envelope__halo" aria-hidden="true" />
            <svg className="envelope__svg" viewBox="0 0 420 300" role="img" aria-hidden="true">
              <defs>
                <linearGradient id="env-flap" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#f7ecd8" />
                  <stop offset="1" stopColor="#dec9a5" />
                </linearGradient>
                <linearGradient id="env-body" x1="0" y1="0" x2="0.25" y2="1">
                  <stop offset="0" stopColor="#fff8ec" />
                  <stop offset="0.55" stopColor="#f3e6d0" />
                  <stop offset="1" stopColor="#e0cba8" />
                </linearGradient>
                <linearGradient id="env-letter" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#fffdf8" />
                  <stop offset="1" stopColor="#f6eddd" />
                </linearGradient>
                <linearGradient id="env-gold" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#fff0c4" />
                  <stop offset="0.4" stopColor="#e2b25b" />
                  <stop offset="0.75" stopColor="#c18d38" />
                  <stop offset="1" stopColor="#8d5d1b" />
                </linearGradient>
                <radialGradient id="env-seal" cx="35%" cy="30%" r="80%">
                  <stop offset="0" stopColor="#ffe8ad" />
                  <stop offset="0.45" stopColor="#d8a244" />
                  <stop offset="1" stopColor="#7c4d14" />
                </radialGradient>
                <filter id="env-shadow" x="-20%" y="-20%" width="140%" height="150%">
                  <feDropShadow dx="0" dy="18" stdDeviation="16" floodColor="#020806" floodOpacity="0.55" />
                </filter>
                <filter id="env-paper" x="-10%" y="-10%" width="120%" height="130%">
                  <feDropShadow dx="0" dy="5" stdDeviation="5" floodColor="#3b2a12" floodOpacity="0.22" />
                </filter>
              </defs>

              <g filter="url(#env-shadow)">
                <path d="M30 96 L210 6 L390 96 Z" fill="url(#env-flap)" />
                <path d="M30 96 L210 6 L390 96" fill="none" stroke="#b99662" strokeOpacity="0.55" strokeWidth="1.5" />
              </g>

              <g filter="url(#env-paper)" transform="rotate(-2.4 210 130)">
                <rect x="62" y="26" width="296" height="176" rx="6" fill="url(#env-letter)" stroke="#d8c49f" strokeWidth="1.4" />
                <rect x="73" y="38" width="274" height="152" rx="3" fill="none" stroke="#d8b878" strokeOpacity="0.65" strokeWidth="1" />
                <text x="210" y="72" textAnchor="middle" fontFamily="'Cormorant Garamond', Georgia, serif" fontSize="18" letterSpacing="3.5" fill="#8a6a3e">
                  MERRY CHRISTMAS
                </text>
                <text x="210" y="122" textAnchor="middle" fontFamily="'Great Vibes', cursive" fontSize="52" fill="#8f2433">
                  G'mom
                </text>
                <text x="210" y="149" textAnchor="middle" fontFamily="'Cormorant Garamond', Georgia, serif" fontStyle="italic" fontSize="16" fill="#705a3c">
                  with all our love
                </text>
                <text x="98" y="57" fontFamily="Georgia, serif" fontSize="13" fill="#c79a4d">✦</text>
                <text x="310" y="57" fontFamily="Georgia, serif" fontSize="13" fill="#c79a4d">✦</text>
              </g>

              <path
                d="M30 96 L210 190 L390 96 L390 262 Q390 276 376 276 L44 276 Q30 276 30 262 Z"
                fill="url(#env-body)"
              />
              <path d="M30 96 L210 190 L390 96" fill="none" stroke="#c2a473" strokeOpacity="0.7" strokeWidth="1.6" />
              <path d="M31 274 L178 172 M389 274 L242 172" fill="none" stroke="#c9ac7c" strokeOpacity="0.5" strokeWidth="1.2" />
              <rect x="31" y="97" width="358" height="178" rx="10" fill="none" stroke="#d3b685" strokeOpacity="0.6" strokeWidth="1" />

              <g>
                <circle cx="210" cy="190" r="28" fill="url(#env-seal)" />
                <circle cx="210" cy="190" r="22.5" fill="none" stroke="#6e4412" strokeOpacity="0.5" strokeWidth="1.2" />
                <circle cx="210" cy="190" r="27" fill="none" stroke="#fff0c4" strokeOpacity="0.5" strokeWidth="1" />
                <text
                  x="210"
                  y="201"
                  textAnchor="middle"
                  fontFamily="'Great Vibes', cursive"
                  fontSize="35"
                  fill="#4a2c0b"
                >
                  G
                </text>
              </g>
            </svg>
          </button>
          <p className="hero__art-caption">
            <span className="hero__art-spark" aria-hidden="true">✦</span> Tap the envelope to open your card{' '}
            <span className="hero__art-spark" aria-hidden="true">✦</span>
          </p>
        </div>
      </div>

      <a className="hero__scroll" href="#letter" aria-label="Scroll down to your letter">
        <span>There's more below</span>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </a>
    </section>
  );
}
