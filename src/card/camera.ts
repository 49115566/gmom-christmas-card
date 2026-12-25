import { clamp, lerp, smootherstep } from './timeline';

export const EVE_ASPECT = 2560 / 2051;
export const MORNING_ASPECT = 2560 / 1920;

/** Tree-star anchor, in GL texture coordinates (y up). Image y ≈ 0.115. */
export const STAR_UV = { x: 0.665, y: 0.885 };

export interface CameraState {
  centerX: number;
  centerY: number;
  zoom: number;
  halfX: number;
  halfY: number;
  driftX: number;
  driftY: number;
}

export function baseHalf(aspect: number, imageAspect: number): { halfX: number; halfY: number } {
  if (aspect >= imageAspect) {
    return { halfX: 0.5, halfY: 0.5 * (imageAspect / aspect) };
  }
  return { halfX: 0.5 * (aspect / imageAspect), halfY: 0.5 };
}

function clampCenter(cam: CameraState): CameraState {
  const minX = cam.halfX / cam.zoom;
  const minY = cam.halfY / cam.zoom;
  cam.centerX = clamp(cam.centerX, minX, 1 - minX);
  cam.centerY = clamp(cam.centerY, minY, 1 - minY);
  return cam;
}

interface Key {
  t: number;
  zoom: number;
  cx: number;
  cy: number;
}

function sampleKeys(t: number, keys: Key[]): { zoom: number; cx: number; cy: number } {
  if (t <= keys[0].t) return keys[0];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (t <= b.t) {
      const u = smootherstep(a.t, b.t, t);
      return {
        zoom: lerp(a.zoom, b.zoom, u),
        cx: lerp(a.cx, b.cx, u),
        cy: lerp(a.cy, b.cy, u),
      };
    }
  }
  return keys[keys.length - 1];
}

const EVE_KEYS: Key[] = [
  { t: 0, zoom: 1.06, cx: 0.5, cy: 0.5 },
  { t: 7, zoom: 1.075, cx: 0.5, cy: 0.5 },
  { t: 24, zoom: 1.115, cx: 0.515, cy: 0.5 },
  { t: 30, zoom: 1.24, cx: 0.57, cy: 0.6 },
  { t: 36.6, zoom: 1.62, cx: STAR_UV.x, cy: STAR_UV.y },
  { t: 41.4, zoom: 1.64, cx: STAR_UV.x, cy: STAR_UV.y },
];

const MORNING_KEYS: Key[] = [
  { t: 32, zoom: 1.34, cx: 0.55, cy: 0.49 },
  { t: 36.6, zoom: 1.27, cx: 0.545, cy: 0.49 },
  { t: 43.5, zoom: 1.085, cx: 0.505, cy: 0.5 },
  { t: 60, zoom: 1.105, cx: 0.518, cy: 0.494 },
  { t: 94, zoom: 1.12, cx: 0.522, cy: 0.494 },
  { t: 97.2, zoom: 1.11, cx: 0.512, cy: 0.5 },
  { t: 114, zoom: 1.155, cx: 0.522, cy: 0.495 },
];

export function eveCamera(t: number, aspect: number): CameraState {
  const half = baseHalf(aspect, EVE_ASPECT);
  const k = sampleKeys(t, EVE_KEYS);
  return clampCenter({
    centerX: k.cx,
    centerY: k.cy,
    zoom: k.zoom,
    halfX: half.halfX,
    halfY: half.halfY,
    driftX: 0.0075 * Math.sin(t * 0.13 + 0.4) + 0.0022 * Math.sin(t * 0.29 + 1.3),
    driftY: 0.0045 * Math.sin(t * 0.17 + 1.2) + 0.0018 * Math.sin(t * 0.33),
  });
}

export function morningCamera(t: number, aspect: number): CameraState {
  const half = baseHalf(aspect, MORNING_ASPECT);
  const k = sampleKeys(t, MORNING_KEYS);
  return clampCenter({
    centerX: k.cx,
    centerY: k.cy,
    zoom: k.zoom,
    halfX: half.halfX,
    halfY: half.halfY,
    driftX: 0.0065 * Math.sin(t * 0.12 + 1.9) + 0.002 * Math.sin(t * 0.27 + 0.4),
    driftY: 0.004 * Math.sin(t * 0.16 + 0.3) + 0.0015 * Math.sin(t * 0.31 + 2.0),
  });
}

/** Project a GL-space image coordinate to GL screen coords (0..1, y up). */
export function projectToScreen(uvX: number, uvY: number, cam: CameraState): { x: number; y: number } {
  return {
    x: 0.5 + ((uvX - cam.centerX) * cam.zoom) / (2 * cam.halfX),
    y: 0.5 + ((uvY - cam.centerY) * cam.zoom) / (2 * cam.halfY),
  };
}

/** Camera progress for the golden-bloom overlay (0 → 1 → 0). */
export function bloomAmount(t: number): number {
  const start = 32.0;
  const peak = 36.4;
  const end = 41.3;
  if (t <= start || t >= end) return 0;
  if (t <= peak) {
    const u = clamp((t - start) / (peak - start), 0, 1);
    return u * u * (3 - 2 * u);
  }
  const v = clamp((t - peak) / (end - peak), 0, 1);
  return 1 - v * v * (3 - 2 * v);
}
