import { asset } from '../lib/asset';

export const CARD_TEXTURE_PATHS = {
  eve: {
    photo: 'media/photo-eve.webp',
    depth: 'masks/eve-depth.png',
    fx: 'masks/eve-fx.png',
    fx2: 'masks/eve-fx2.png',
    people: 'masks/eve-people.png',
  },
  morning: {
    photo: 'media/photo-morning.webp',
    depth: 'masks/morning-depth.png',
    fx: 'masks/morning-fx.png',
    fx2: 'masks/morning-fx2.png',
    people: 'masks/morning-people.png',
  },
} as const;

const ALL_IMAGES: string[] = [
  CARD_TEXTURE_PATHS.eve.photo,
  CARD_TEXTURE_PATHS.eve.depth,
  CARD_TEXTURE_PATHS.eve.fx,
  CARD_TEXTURE_PATHS.eve.fx2,
  CARD_TEXTURE_PATHS.eve.people,
  CARD_TEXTURE_PATHS.morning.photo,
  CARD_TEXTURE_PATHS.morning.depth,
  CARD_TEXTURE_PATHS.morning.fx,
  CARD_TEXTURE_PATHS.morning.fx2,
  CARD_TEXTURE_PATHS.morning.people,
  'media/photo-eve.jpg',
  'media/photo-morning.jpg',
];

const cache = new Map<string, HTMLImageElement>();
let preloadPromise: Promise<void> | null = null;

function loadImage(path: string): Promise<HTMLImageElement> {
  const cached = cache.get(path);
  if (cached && cached.complete && cached.naturalWidth > 0) return Promise.resolve(cached);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      cache.set(path, img);
      resolve(img);
    };
    img.onerror = () => reject(new Error(`Could not load ${path}`));
    img.src = asset(path);
  });
}

export function getLoadedImage(path: string): HTMLImageElement | undefined {
  const img = cache.get(path);
  return img && img.complete && img.naturalWidth > 0 ? img : undefined;
}

async function loadFonts(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  try {
    await Promise.all([
      document.fonts.load('400 64px "Great Vibes"', "Merry Christmas G'mom"),
      document.fonts.load('500 32px "Cormorant Garamond"', 'G’mom Truitts'),
      document.fonts.load('italic 500 32px "Cormorant Garamond"', 'G’mom Truitts'),
      document.fonts.load('400 16px "Inter Variable"', 'Truitts'),
      document.fonts.load('600 16px "Inter Variable"', 'Truitts'),
    ]);
    await document.fonts.ready;
  } catch {
    // Fonts fall back gracefully; never block the card for this.
  }
}

export function preloadCardAssets(): Promise<void> {
  if (!preloadPromise) {
    preloadPromise = Promise.all([
      ...ALL_IMAGES.map((p) => loadImage(p).catch(() => undefined)),
      loadFonts(),
    ]).then(() => undefined);
  }
  return preloadPromise;
}

export async function loadImageForCard(path: string): Promise<HTMLImageElement> {
  return loadImage(path);
}
