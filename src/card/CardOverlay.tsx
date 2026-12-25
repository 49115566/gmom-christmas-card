import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { cardNote, morningCaption, storyCaptions } from '../content';
import { asset } from '../lib/asset';
import { preloadCardAssets } from './assets';
import { buildTimeline, type CardTimelineElements } from './buildTimeline';
import { cardAudio } from './audio';
import { CardParticles } from './particles';
import { LivingCardRenderer } from './renderer';
import { clamp, NOTE_STARTS, noteIndexAt, TIMING } from './timeline';
import '../styles/card.css';

interface CardOverlayProps {
  onClose: () => void;
  reducedMotion: boolean;
}

interface LayoutInfo {
  cardWidth: number;
  cardHeight: number;
  glAspect: number;
  canvasBox: { left: number; top: number; width: number; height: number };
  finaleBox: { left: number; top: number; width: number; height: number } | null;
}

const FRAMED_QUERY = '(max-aspect-ratio: 21/20)';

function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function Icon({ children, size = 20 }: { children: ReactNode; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export default function CardOverlay({ onClose, reducedMotion }: CardOverlayProps) {
  const [framed, setFramed] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia(FRAMED_QUERY).matches;
  });
  const [ready, setReady] = useState(false);
  const [usingFallback, setUsingFallback] = useState(false);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [ended, setEnded] = useState(false);
  const [noteIdx, setNoteIdx] = useState(-1);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const particleCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const overtureRef = useRef<HTMLDivElement | null>(null);
  const eveLabelRef = useRef<HTMLDivElement | null>(null);
  const quote1Ref = useRef<HTMLQuoteElement | null>(null);
  const quote2Ref = useRef<HTMLQuoteElement | null>(null);
  const quoteSrcRef = useRef<HTMLParagraphElement | null>(null);
  const morningLabelRef = useRef<HTMLDivElement | null>(null);
  const morningCaptionRef = useRef<HTMLParagraphElement | null>(null);
  const noteScrimRef = useRef<HTMLDivElement | null>(null);
  const finaleScrimRef = useRef<HTMLDivElement | null>(null);
  const salutationRef = useRef<HTMLParagraphElement | null>(null);
  const blockRefs = useRef<(HTMLParagraphElement | null)[]>([]);
  const finaleRef = useRef<HTMLDivElement | null>(null);
  const finaleEyebrowRef = useRef<HTMLParagraphElement | null>(null);
  const merryRef = useRef<HTMLSpanElement | null>(null);
  const gmomRef = useRef<HTMLSpanElement | null>(null);
  const finaleRuleRef = useRef<HTMLDivElement | null>(null);
  const signRef = useRef<HTMLParagraphElement | null>(null);
  const finaleStarsRef = useRef<HTMLDivElement | null>(null);

  const fallbackARef = useRef<HTMLImageElement | null>(null);
  const fallbackBRef = useRef<HTMLImageElement | null>(null);
  const fallbackFlashRef = useRef<HTMLDivElement | null>(null);

  const progressFillRef = useRef<HTMLDivElement | null>(null);
  const timeLabelRef = useRef<HTMLSpanElement | null>(null);

  // Runtime refs (never trigger renders)
  const rendererRef = useRef<LivingCardRenderer | null>(null);
  const particlesRef = useRef<CardParticles | null>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const layoutRef = useRef<LayoutInfo | null>(null);
  const manualTRef = useRef(0);
  const playingRef = useRef(true);
  const pausedRef = useRef(false);
  const endedRef = useRef(false);
  const noteIdxRef = useRef(-1);
  const mutedRef = useRef(false);
  const lastDrawnTRef = useRef(-1);

  // ------------------------------------------------------------ layout mode (wide overlay vs framed photo + panel)
  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia(FRAMED_QUERY);
    const onChange = () => setFramed(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // ------------------------------------------------------------ lock the page + focus management
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const root = rootRef.current;
    root?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  // ------------------------------------------------------------ prepare renderer + particle layer
  useEffect(() => {
    let cancelled = false;
    setReady(false);
    (async () => {
      await preloadCardAssets();
      let renderer: LivingCardRenderer | null = null;
      if (!reducedMotion && glCanvasRef.current) {
        renderer = await LivingCardRenderer.create(glCanvasRef.current);
      }
      if (cancelled) {
        renderer?.destroy();
        return;
      }
      rendererRef.current = renderer;
      if (!reducedMotion && particleCanvasRef.current) {
        particlesRef.current = new CardParticles(particleCanvasRef.current);
      }
      setUsingFallback(renderer === null);
      setReady(true);
    })();
    return () => {
      cancelled = true;
      rendererRef.current?.destroy();
      rendererRef.current = null;
      particlesRef.current?.destroy();
      particlesRef.current = null;
    };
  }, [reducedMotion]);

  // ------------------------------------------------------------ DOM timeline
  useEffect(() => {
    if (!ready) return;
    const els: CardTimelineElements = {
      overture: overtureRef.current!,
      eveLabel: eveLabelRef.current!,
      quote1: quote1Ref.current!,
      quote2: quote2Ref.current!,
      quoteSrc: quoteSrcRef.current!,
      morningLabel: morningLabelRef.current!,
      morningCaption: morningCaptionRef.current!,
      noteScrim: noteScrimRef.current!,
      finaleScrim: finaleScrimRef.current!,
      salutation: salutationRef.current!,
      blocks: blockRefs.current as HTMLElement[],
      finale: finaleRef.current!,
      finaleEyebrow: finaleEyebrowRef.current!,
      merry: merryRef.current!,
      gmom: gmomRef.current!,
      finaleRule: finaleRuleRef.current!,
      sign: signRef.current!,
      finaleStars: finaleStarsRef.current!,
      fallbackA: fallbackARef.current!,
      fallbackB: fallbackBRef.current!,
      fallbackFlash: fallbackFlashRef.current!,
    };
    if (!els.overture || !els.finale || els.blocks.some((b) => !b)) return;
    const tl = buildTimeline(els, { reduced: reducedMotion, fallback: usingFallback });
    tl.time(0);
    tlRef.current = tl;
    return () => {
      tl.kill();
      if (tlRef.current === tl) tlRef.current = null;
    };
  }, [ready, reducedMotion, usingFallback]);

  // ------------------------------------------------------------ sizing + immediate re-render on resize
  useEffect(() => {
    if (!ready) return;
    const root = rootRef.current;
    const wrap = canvasWrapRef.current;
    if (!root || !wrap) return;

    const measure = () => {
      const renderer = rendererRef.current;
      const particles = particlesRef.current;
      if (renderer) renderer.resize(wrap.clientWidth, wrap.clientHeight);
      if (particles) particles.resize(root.clientWidth, root.clientHeight);

      const rootRect = root.getBoundingClientRect();
      const wrapRect = wrap.getBoundingClientRect();
      const finaleEl = finaleRef.current;
      const finaleRect = finaleEl ? finaleEl.getBoundingClientRect() : null;
      layoutRef.current = {
        cardWidth: root.clientWidth,
        cardHeight: root.clientHeight,
        glAspect: renderer ? renderer.pixelAspect : wrap.clientWidth / Math.max(1, wrap.clientHeight),
        canvasBox: {
          left: wrapRect.left - rootRect.left,
          top: wrapRect.top - rootRect.top,
          width: wrapRect.width,
          height: wrapRect.height,
        },
        finaleBox: finaleRect
          ? {
              left: finaleRect.left - rootRect.left,
              top: finaleRect.top - rootRect.top,
              width: finaleRect.width,
              height: finaleRect.height,
            }
          : null,
      };

      const t = manualTRef.current;
      tlRef.current?.time(t);
      renderer?.render(t, reducedMotion ? 0 : 1);
      if (particles && !reducedMotion) {
        const L = layoutRef.current;
        particles.render({
          t,
          cardWidth: L.cardWidth,
          cardHeight: L.cardHeight,
          glAspect: L.glAspect,
          canvasBox: L.canvasBox,
          finaleBox: L.finaleBox,
        });
      }
    };

    const ro = new ResizeObserver(measure);
    ro.observe(root);
    ro.observe(wrap);
    window.addEventListener('resize', measure);
    window.addEventListener('orientationchange', measure);
    measure();

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('orientationchange', measure);
    };
  }, [ready, framed, usingFallback, reducedMotion]);

  // ------------------------------------------------------------ playback helpers
  const drawFrameNow = useCallback((t: number) => {
    tlRef.current?.time(t);
    rendererRef.current?.render(t, reducedMotion ? 0 : 1);
    const particles = particlesRef.current;
    const L = layoutRef.current;
    if (particles && L && !reducedMotion) {
      particles.render({
        t,
        cardWidth: L.cardWidth,
        cardHeight: L.cardHeight,
        glAspect: L.glAspect,
        canvasBox: L.canvasBox,
        finaleBox: L.finaleBox,
      });
    }
    if (progressFillRef.current) {
      progressFillRef.current.style.transform = `scaleX(${clamp(t / TIMING.total, 0, 1)})`;
    }
    if (timeLabelRef.current) timeLabelRef.current.textContent = formatTime(t);
    const ni = noteIndexAt(t);
    if (ni !== noteIdxRef.current) {
      noteIdxRef.current = ni;
      setNoteIdx(ni);
    }
    lastDrawnTRef.current = t;
  }, [reducedMotion]);

  const seekTo = useCallback((value: number) => {
    const t = clamp(value, 0, TIMING.total - 0.08);
    manualTRef.current = t;
    try {
      cardAudio.currentTime = t;
      if (playingRef.current) {
        const p = cardAudio.play();
        if (p && typeof p.catch === 'function') p.catch(() => undefined);
      } else {
        cardAudio.pause();
      }
    } catch {
      // silent-clock fallback
    }
    if (endedRef.current) {
      endedRef.current = false;
      setEnded(false);
    }
    drawFrameNow(t);
  }, [drawFrameNow]);

  const replay = useCallback(() => {
    manualTRef.current = 0;
    endedRef.current = false;
    setEnded(false);
    playingRef.current = true;
    pausedRef.current = false;
    setPaused(false);
    try {
      cardAudio.muted = mutedRef.current;
      cardAudio.currentTime = 0;
      const p = cardAudio.play();
      if (p && typeof p.catch === 'function') p.catch(() => undefined);
    } catch {
      // silent-clock fallback
    }
    drawFrameNow(0);
  }, [drawFrameNow]);

  const togglePlay = useCallback(() => {
    if (playingRef.current) {
      const live = !cardAudio.paused && !cardAudio.ended;
      const t = live ? cardAudio.currentTime : manualTRef.current;
      manualTRef.current = t;
      playingRef.current = false;
      pausedRef.current = true;
      try {
        cardAudio.pause();
      } catch {
        // ignore
      }
      setPaused(true);
    } else {
      if (manualTRef.current >= TIMING.total - 0.1) {
        manualTRef.current = 0;
        try {
          cardAudio.currentTime = 0;
        } catch {
          // ignore
        }
      }
      endedRef.current = false;
      setEnded(false);
      playingRef.current = true;
      pausedRef.current = false;
      setPaused(false);
      try {
        cardAudio.muted = mutedRef.current;
        cardAudio.currentTime = manualTRef.current;
        const p = cardAudio.play();
        if (p && typeof p.catch === 'function') p.catch(() => undefined);
      } catch {
        // silent-clock fallback
      }
    }
  }, []);

  const toggleMute = useCallback(() => {
    const next = !mutedRef.current;
    mutedRef.current = next;
    setMuted(next);
    try {
      cardAudio.muted = next;
      if (!next && playingRef.current && cardAudio.paused) {
        cardAudio.currentTime = manualTRef.current;
        const p = cardAudio.play();
        if (p && typeof p.catch === 'function') p.catch(() => undefined);
      }
    } catch {
      // ignore
    }
  }, []);

  const goToNote = useCallback((index: number) => {
    const i = clamp(index, 0, NOTE_STARTS.length - 1);
    // While paused, land where the line is already readable. While playing, let it fade in.
    seekTo(NOTE_STARTS[i] + (playingRef.current ? 0.05 : 1.0));
  }, [seekTo]);

  const handleClose = useCallback(() => {
    playingRef.current = false;
    try {
      cardAudio.pause();
      cardAudio.currentTime = 0;
    } catch {
      // ignore
    }
    onClose();
  }, [onClose]);

  // ------------------------------------------------------------ master clock (audio clock when playing, manual otherwise)
  useEffect(() => {
    if (!ready) return;

    manualTRef.current = 0;
    lastDrawnTRef.current = -1;
    playingRef.current = true;
    pausedRef.current = false;
    endedRef.current = false;
    noteIdxRef.current = -1;
    setPaused(false);
    setEnded(false);
    setNoteIdx(-1);

    try {
      cardAudio.muted = mutedRef.current;
      if (!cardAudio.paused && !cardAudio.ended) {
        // The tap on "Open your card" already started the music; stay close to 0.
        if (cardAudio.currentTime > 2.2) cardAudio.currentTime = 0;
      } else {
        cardAudio.currentTime = 0;
        const p = cardAudio.play();
        if (p && typeof p.catch === 'function') p.catch(() => undefined);
      }
    } catch {
      // silent-clock fallback
    }

    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.12, Math.max(0, (now - last) / 1000));
      last = now;

      const audio = cardAudio;
      const audioLive = playingRef.current && !audio.paused && !audio.ended && audio.readyState >= 2;
      let t: number;
      if (audioLive) {
        t = audio.currentTime;
        manualTRef.current = t;
      } else {
        if (playingRef.current) manualTRef.current += dt;
        t = manualTRef.current;
      }

      if (t >= TIMING.total) {
        t = TIMING.total;
        manualTRef.current = t;
        if (playingRef.current) {
          playingRef.current = false;
          pausedRef.current = true;
          try {
            audio.pause();
          } catch {
            // ignore
          }
          setPaused(true);
        }
      }

      if (playingRef.current || t !== lastDrawnTRef.current) {
        drawFrameNow(t);
      }

      if (!endedRef.current && t >= TIMING.total - 0.35) {
        endedRef.current = true;
        setEnded(true);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      playingRef.current = false;
      try {
        cardAudio.pause();
        cardAudio.currentTime = 0;
      } catch {
        // ignore
      }
    };
  }, [ready, reducedMotion, drawFrameNow]);

  // Dev-only QA hook: lets the test harness jump to any cue while paused.
  useEffect(() => {
    if (!ready || !import.meta.env.DEV) return;
    const api = {
      seek: (time: number) => seekTo(time),
      pause: () => {
        if (playingRef.current) togglePlay();
      },
      isPaused: () => pausedRef.current,
    };
    (window as unknown as { __gmomCard?: typeof api }).__gmomCard = api;
    return () => {
      delete (window as unknown as { __gmomCard?: typeof api }).__gmomCard;
    };
  }, [ready, seekTo, togglePlay]);

  // ------------------------------------------------------------ keyboard controls + focus trap
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        handleClose();
        return;
      }
      const root = rootRef.current;
      if (!root) return;
      const target = event.target as HTMLElement | null;
      const interactive = target?.closest('button, a, input, textarea, select, [role="button"]');

      if (event.key === 'Tab') {
        const focusables = Array.from(
          root.querySelectorAll<HTMLElement>('button:not([disabled]):not([tabindex="-1"])'),
        ).filter((el) => el.offsetParent !== null && window.getComputedStyle(el).visibility !== 'hidden');
        if (focusables.length === 0) {
          event.preventDefault();
          root.focus();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;
        if (event.shiftKey && (active === first || active === root)) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && active === last) {
          event.preventDefault();
          first.focus();
        }
        return;
      }

      if (event.code === 'Space' && !interactive) {
        event.preventDefault();
        togglePlay();
        return;
      }
      if ((event.key === 'm' || event.key === 'M') && !interactive) {
        toggleMute();
        return;
      }
      if (noteIdxRef.current >= 0 && (event.key === 'ArrowRight' || event.key === 'ArrowLeft')) {
        event.preventDefault();
        const dir = event.key === 'ArrowRight' ? 1 : -1;
        goToNote(noteIdxRef.current + dir);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goToNote, handleClose, toggleMute, togglePlay]);

  const cardClasses = [
    'card',
    framed ? 'card--framed' : 'card--wide',
    usingFallback ? 'card--fallback' : 'card--gl',
    reducedMotion ? 'card--reduced' : '',
    paused ? 'is-paused' : '',
    ready ? 'is-ready' : 'is-loading',
  ]
    .filter(Boolean)
    .join(' ');

  const playLabel = paused ? (ended ? 'Replay card' : 'Play card') : 'Pause card';
  const noteNavVisible = noteIdx >= 0;

  return (
    <div
      ref={rootRef}
      className={cardClasses}
      role="dialog"
      aria-modal="true"
      aria-label="Animated Christmas card for G'mom"
      tabIndex={-1}
    >
      <div ref={canvasWrapRef} className="card__canvas-wrap">
        <canvas ref={glCanvasRef} className="card__gl" aria-hidden="true" />
        <div className="card__fallback" aria-hidden="true">
          <img
            ref={fallbackARef}
            className="card__fallback-img"
            src={asset('media/photo-eve.jpg')}
            alt=""
            draggable={false}
          />
          <img
            ref={fallbackBRef}
            className="card__fallback-img"
            src={asset('media/photo-morning.jpg')}
            alt=""
            draggable={false}
          />
          <div ref={fallbackFlashRef} className="card__fallback-flash" />
        </div>
      </div>

      <canvas ref={particleCanvasRef} className="card__particles" aria-hidden="true" />

      <div className="card__bottom-fade" aria-hidden="true" />

      <div ref={noteScrimRef} className="card__scrim card__scrim--note" aria-hidden="true" />
      <div ref={finaleScrimRef} className="card__scrim card__scrim--finale" aria-hidden="true" />

      <div className="card__overlay">
        <div className="layer layer--center">
          <div ref={overtureRef} className="overture">
            <p className="eyebrow">The Truitts</p>
            <h1 className="overture__title script-gold">For G'mom</h1>
            <div className="gold-rule">
              <span />
            </div>
            <p className="overture__sub">A little Christmas card, made with all our love.</p>
          </div>
        </div>

        <div className="layer layer--top">
          <div ref={eveLabelRef} className="scene-label">
            Christmas Eve <span aria-hidden="true">·</span> Story time
          </div>
        </div>

        <div className="layer layer--bottom">
          <div className="captions">
            <blockquote ref={quote1Ref} className="story-quote">
              {storyCaptions[0]}
            </blockquote>
            <blockquote ref={quote2Ref} className="story-quote">
              {storyCaptions[1]}
            </blockquote>
            <p ref={quoteSrcRef} className="quote-src">
              from “A Visit from St. Nicholas” · 1823
            </p>
          </div>
        </div>

        <div className="layer layer--top">
          <div ref={morningLabelRef} className="scene-label">
            Christmas Morning <span aria-hidden="true">·</span> Gifts from G'mom
          </div>
        </div>

        <div className="layer layer--bottom">
          <div className="captions captions--single">
            <p ref={morningCaptionRef} className="story-quote story-quote--single">
              {morningCaption}
            </p>
          </div>
        </div>

        <div className="layer layer--center">
          <div className="note">
            <p ref={salutationRef} className="note__salutation">
              {cardNote.salutation}
            </p>
            <div className="note__blocks">
              {cardNote.blocks.map((block, index) => (
                <p
                  key={block}
                  ref={(el) => {
                    blockRefs.current[index] = el;
                  }}
                  className="note__block"
                >
                  {block}
                </p>
              ))}
            </div>
          </div>
        </div>

        <div className="layer layer--center layer--finale">
          <div ref={finaleRef} className="finale">
            <p ref={finaleEyebrowRef} className="eyebrow finale__eyebrow">
              Christmas 2026
            </p>
            <h2 className="finale__title" aria-label="Merry Christmas, G'mom">
              <span ref={merryRef} className="finale__merry">
                <span className="finale__word">Merry</span> <span className="finale__word">Christmas</span>
              </span>
              <span ref={gmomRef} className="finale__gmom">
                G'mom
              </span>
            </h2>
            <div ref={finaleStarsRef} className="finale__stars" aria-hidden="true">
              <span className="sparkle sparkle--1">✦</span>
              <span className="sparkle sparkle--2">✦</span>
              <span className="sparkle sparkle--3">✦</span>
              <span className="sparkle sparkle--4">✦</span>
              <span className="sparkle sparkle--5">✦</span>
              <span className="sparkle sparkle--6">✦</span>
              <span className="sparkle sparkle--7">✦</span>
            </div>
            <div ref={finaleRuleRef} className="gold-rule finale__rule">
              <span />
            </div>
            <p ref={signRef} className="finale__sign">
              <span className="finale__sign-lead">With all our love,</span>
              <span className="finale__names">
                Joy <i>·</i> Walter <i>·</i> James <i>·</i> Craig <i>·</i> Bryce
              </span>
              <span className="finale__newt">— and Newt, with a wag of his tail</span>
            </p>
          </div>
        </div>
      </div>

      <div className="card__topbar">
        <span className="card__brand script-gold" aria-hidden="true">
          For G'mom
        </span>
        <div className="card__top-actions">
          <button
            type="button"
            className="icon-btn"
            onClick={toggleMute}
            aria-label={muted ? 'Turn music on' : 'Mute music'}
            aria-pressed={muted}
          >
            {muted ? (
              <Icon>
                <path d="M4 9.5v5h3.2l4.3 3.5V6L7.2 9.5H4Z" />
                <path d="m16 9.5 4.5 4.5M20.5 9.5 16 14" />
              </Icon>
            ) : (
              <Icon>
                <path d="M4 9.5v5h3.2l4.3 3.5V6L7.2 9.5H4Z" />
                <path d="M15 9a4.2 4.2 0 0 1 0 6M17.8 6.3a8 8 0 0 1 0 11.4" />
              </Icon>
            )}
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={handleClose}
            aria-label="Close card and return to the site"
          >
            <Icon>
              <path d="M6 6l12 12M18 6 6 18" />
            </Icon>
          </button>
        </div>
      </div>

      <div className="card__controls">
        <div className="card__transport">
          <button type="button" className="ctrl-btn ctrl-btn--icon" onClick={togglePlay} aria-label={playLabel}>
            {paused ? (
              <Icon size={18}>
                <path d="M8 5.5v13l11-6.5-11-6.5Z" fill="currentColor" stroke="none" />
              </Icon>
            ) : (
              <Icon size={18}>
                <path d="M8 5.5v13M16 5.5v13" strokeWidth="2.4" />
              </Icon>
            )}
          </button>
          <div className="card__progress" aria-hidden="true">
            <div ref={progressFillRef} className="card__progress-fill" />
          </div>
          <span ref={timeLabelRef} className="card__time" aria-hidden="true">
            0:00
          </span>
          <button type="button" className="ctrl-btn ctrl-btn--replay" onClick={replay} aria-label="Replay card from the beginning">
            <Icon size={17}>
              <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3" />
              <path d="M4 4.5v4h4" />
            </Icon>
            <span>Replay</span>
          </button>
        </div>

        <div className="card__note-nav" data-visible={noteNavVisible} aria-hidden={!noteNavVisible}>
          <button
            type="button"
            className="ctrl-btn"
            onClick={() => goToNote(noteIdx - 1)}
            disabled={noteIdx <= 0}
            aria-label="Previous line of the note"
          >
            ‹ Back
          </button>
          <span className="card__note-count">
            {noteNavVisible ? `Line ${noteIdx + 1} of ${cardNote.blocks.length}` : ''}
          </span>
          <button
            type="button"
            className="ctrl-btn"
            onClick={() => goToNote(noteIdx + 1)}
            disabled={noteIdx < 0 || noteIdx >= cardNote.blocks.length - 1}
            aria-label="Next line of the note"
          >
            Next ›
          </button>
        </div>
      </div>

      <div className={`card__loader ${ready ? 'is-hidden' : ''}`} aria-hidden={ready}>
        <div className="card__loader-inner">
          <div className="card__loader-star" aria-hidden="true">
            ✦
          </div>
          <p className="script-gold card__loader-brand">For G'mom</p>
          <p className="card__loader-text">Warming up the lights…</p>
        </div>
      </div>

      <div className="sr-only">
        <h2>Animated Christmas card for G'mom</h2>
        <p>
          The card opens on Christmas Eve. Five family members sit close on a burgundy couch in a living room lit by
          a Christmas tree, reading a story together while their dog, Newt, stands in front of them. The tree lights
          twinkle gently, snow falls outside the windows, Newt wags his tail and lifts his head toward the story, and
          a page flutters. Two lines from “A Visit from St. Nicholas” appear: “’Twas the night before Christmas, when
          all through the house…” and “Not a creature was stirring, not even a mouse.”
        </p>
        <p>
          The tree star swells into a warm golden glow, and the scene becomes Christmas morning: the same five family
          members smile from the couch in cozy blankets, holding up the Christmas gifts and cards they received from
          G'mom. Light sparkles on the presents.
        </p>
        <p>The note reads:</p>
        <p>G'mom,</p>
        {cardNote.blocks.map((block) => (
          <p key={block}>{block}</p>
        ))}
        <p>
          The card ends with gold script reading “Merry Christmas, G'mom,” signed “With all our love, Joy · Walter ·
          James · Craig · Bryce · and Newt, with a wag of his tail.”
        </p>
      </div>
    </div>
  );
}
