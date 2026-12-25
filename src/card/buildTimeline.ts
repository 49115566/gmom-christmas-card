import gsap from 'gsap';
import { TIMING } from './timeline';

export interface CardTimelineElements {
  overture: HTMLElement;
  eveLabel: HTMLElement;
  quote1: HTMLElement;
  quote2: HTMLElement;
  quoteSrc: HTMLElement;
  morningLabel: HTMLElement;
  morningCaption: HTMLElement;
  noteScrim: HTMLElement;
  finaleScrim: HTMLElement;
  salutation: HTMLElement;
  blocks: HTMLElement[];
  finale: HTMLElement;
  finaleEyebrow: HTMLElement;
  merry: HTMLElement;
  gmom: HTMLElement;
  finaleRule: HTMLElement;
  sign: HTMLElement;
  finaleStars: HTMLElement;
  fallbackA: HTMLImageElement;
  fallbackB: HTMLImageElement;
  fallbackFlash: HTMLElement;
}

interface BuildOptions {
  reduced: boolean;
  fallback: boolean;
}

/**
 * The DOM half of the card: every title, caption, the note and the finale are
 * tweened on a paused GSAP timeline whose playhead is driven by the audio clock.
 */
export function buildTimeline(els: CardTimelineElements, opts: BuildOptions): gsap.core.Timeline {
  const { reduced, fallback } = opts;
  const tl = gsap.timeline({ paused: true, defaults: { overwrite: 'auto' } });

  const appear = (
    el: HTMLElement,
    at: number,
    duration: number,
    y = 16,
    extra: gsap.TweenVars = {},
    ease = 'power2.out',
  ) => {
    if (reduced) {
      gsap.set(el, { opacity: 0 });
      tl.to(el, { opacity: 1, duration, ease: 'sine.out' }, at);
    } else {
      gsap.set(el, { opacity: 0, y });
      tl.to(el, { opacity: 1, y: 0, duration, ease, ...extra }, at);
    }
  };
  const leave = (el: HTMLElement, at: number, duration = 0.7, y = -10) => {
    if (reduced) {
      tl.to(el, { opacity: 0, duration, ease: 'sine.inOut' }, at);
    } else {
      tl.to(el, { opacity: 0, y, duration, ease: 'power1.in' }, at);
    }
  };

  // ------------------------------------------------------------ backdrop images (fallback / reduced motion)
  if (!reduced) {
    gsap.set(els.fallbackA, { opacity: 0, scale: 1.06, transformOrigin: '50% 50%' });
    gsap.set(els.fallbackB, { opacity: 0, scale: 1.16, transformOrigin: '50% 50%' });
    gsap.set(els.fallbackFlash, { opacity: 0 });
  }
  if (fallback) {
    if (reduced) {
      gsap.set(els.fallbackA, { opacity: 0 });
      gsap.set(els.fallbackB, { opacity: 0 });
      tl.to(els.fallbackA, { opacity: 1, duration: 1.2, ease: 'sine.out' }, 0.3);
      // Fade through the dark backdrop rather than double-exposing two photos.
      tl.to(els.fallbackA, { opacity: 0, duration: 1.2, ease: 'sine.inOut' }, 35.2);
      tl.to(els.fallbackB, { opacity: 1, duration: 1.5, ease: 'sine.inOut' }, 36.4);
    } else {
      tl.to(els.fallbackA, { opacity: 1, duration: 1.4, ease: 'sine.out' }, 0.25);
      tl.to(els.fallbackA, { scale: 1.17, duration: 36.5, ease: 'power1.in' }, 0.25);
      tl.to(els.fallbackA, { opacity: 0, duration: 1.8, ease: 'sine.inOut' }, 35.5);
      tl.to(els.fallbackB, { opacity: 1, duration: 2.4, ease: 'sine.inOut' }, 35.3);
      tl.to(els.fallbackB, { scale: 1.06, duration: 7.6, ease: 'power2.out' }, 35.7);
      tl.to(els.fallbackB, { scale: 1.125, duration: 70, ease: 'sine.inOut' }, 43.3);
      tl.to(els.fallbackFlash, { opacity: 0.97, duration: 2.7, ease: 'sine.in' }, 33.2);
      tl.to(els.fallbackFlash, { opacity: 0, duration: 3.0, ease: 'sine.out' }, 35.9);
    }
  }

  // ------------------------------------------------------------ overture
  appear(els.overture, TIMING.overture.in, 1.8, 26, { scale: 1 }, 'power2.out');
  leave(els.overture, TIMING.overture.out, 1.05, -16);

  // ------------------------------------------------------------ Christmas Eve captions
  appear(els.eveLabel, TIMING.eve.labelIn, 0.9, -10);
  leave(els.eveLabel, TIMING.eve.labelOut, 0.7, -8);

  appear(els.quote1, TIMING.eve.quote1In, 0.9, 16);
  leave(els.quote1, TIMING.eve.quote1Out, 0.65, -10);

  appear(els.quote2, TIMING.eve.quote2In, 0.9, 16);
  leave(els.quote2, TIMING.eve.quote2Out, 0.65, -10);

  appear(els.quoteSrc, TIMING.eve.sourceIn, 0.8, 8);
  leave(els.quoteSrc, TIMING.eve.sourceOut, 0.6, -6);

  // ------------------------------------------------------------ Christmas Morning label + caption
  appear(els.morningLabel, TIMING.morning.labelIn, 0.9, -10);
  leave(els.morningLabel, TIMING.morning.labelOut, 0.8, -8);
  appear(els.morningCaption, TIMING.morning.captionIn, 0.95, 16);
  leave(els.morningCaption, TIMING.morning.captionOut, 0.7, -10);

  // ------------------------------------------------------------ the note
  gsap.set(els.noteScrim, { opacity: 0 });
  tl.to(els.noteScrim, { opacity: 1, duration: TIMING.note.scrimFull - TIMING.note.scrimIn, ease: 'sine.inOut' }, TIMING.note.scrimIn);
  tl.to(els.noteScrim, { opacity: 0, duration: TIMING.note.scrimOutEnd - TIMING.note.outStart, ease: 'sine.inOut' }, TIMING.note.outStart);

  appear(els.salutation, TIMING.note.salutationIn, 0.95, 16, {}, 'power2.out');
  leave(els.salutation, 93.8, 0.7, -8);

  els.blocks.forEach((block, i) => {
    const timing = TIMING.note.blocks[i];
    appear(block, timing.in, 0.95, 14);
    leave(block, timing.out, 0.7, -8);
  });

  // ------------------------------------------------------------ finale scrim
  gsap.set(els.finaleScrim, { opacity: 0 });
  tl.to(els.finaleScrim, { opacity: 1, duration: 1.9, ease: 'sine.inOut' }, 96.2);

  // ------------------------------------------------------------ finale
  appear(els.finaleEyebrow, TIMING.finale.eyebrowIn, 0.9, 10);

  if (reduced) {
    gsap.set(els.merry, { opacity: 0 });
    tl.to(els.merry, { opacity: 1, duration: 2.0, ease: 'sine.out' }, TIMING.finale.titleIn);
    gsap.set(els.gmom, { opacity: 0 });
    tl.to(els.gmom, { opacity: 1, duration: 1.4, ease: 'sine.out' }, TIMING.finale.gmomIn);
  } else {
    gsap.set(els.merry, { opacity: 0, y: 34, scale: 0.9, transformOrigin: '50% 50%' });
    tl.to(els.merry, { opacity: 1, y: 0, scale: 1, duration: 2.1, ease: 'power3.out' }, TIMING.finale.titleIn);
    tl.to(els.merry, { scale: 1.032, duration: 16.5, ease: 'sine.inOut' }, TIMING.finale.titleIn + 2.6);

    gsap.set(els.gmom, { opacity: 0, y: 20, scale: 0.94, transformOrigin: '50% 50%' });
    tl.to(els.gmom, { opacity: 1, y: 0, scale: 1, duration: 1.4, ease: 'power2.out' }, TIMING.finale.gmomIn);
    tl.to(els.gmom, { scale: 1.025, duration: 14.5, ease: 'sine.inOut' }, TIMING.finale.gmomIn + 1.6);
  }

  gsap.set(els.finaleStars, { opacity: 0 });
  tl.to(els.finaleStars, { opacity: 1, duration: 1.8, ease: 'sine.out' }, TIMING.finale.gmomIn + 0.4);

  gsap.set(els.finaleRule, { opacity: 0, scaleX: reduced ? 1 : 0, transformOrigin: '50% 50%' });
  tl.to(
    els.finaleRule,
    { opacity: 1, scaleX: 1, duration: 1.1, ease: 'power2.out' },
    TIMING.finale.ruleIn,
  );

  appear(els.sign, TIMING.finale.signIn, 1.3, 14, {}, 'power2.out');

  // A tiny, long breath on the whole finale composition keeps it from feeling frozen.
  if (!reduced) {
    tl.to(els.finale, { y: -7, duration: 12, ease: 'sine.inOut' }, TIMING.finale.signIn + 1.0);
  }

  return tl;
}
