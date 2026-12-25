import { asset } from '../lib/asset';

/** One shared audio element so playback can start inside the "Open" tap. */
export const cardAudio: HTMLAudioElement = new Audio(asset('audio/silent-night.mp3'));

cardAudio.preload = 'auto';
cardAudio.volume = 0.86;
cardAudio.setAttribute('playsinline', '');

export function primeCardAudio(): void {
  try {
    cardAudio.pause();
    cardAudio.currentTime = 0;
    cardAudio.muted = false;
    cardAudio.volume = 0.86;
    const p = cardAudio.play();
    if (p && typeof p.catch === 'function') p.catch(() => undefined);
  } catch {
    // The card still plays silently with a manual clock if audio is unavailable.
  }
}

export function stopCardAudio(reset = true): void {
  try {
    cardAudio.pause();
    if (reset) cardAudio.currentTime = 0;
  } catch {
    // ignore
  }
}
