import { eveCamera, projectToScreen, STAR_UV } from './camera';
import { clamp, clamp01, smoothstep } from './timeline';

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface ParticleFrame {
  t: number;
  cardWidth: number;
  cardHeight: number;
  glAspect: number;
  canvasBox: Box; // CSS px relative to the card overlay
  finaleBox: Box | null; // CSS px relative to the card overlay
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Snowflake {
  x: number;
  y: number;
  r: number;
  speed: number;
  sway: number;
  phase: number;
  alpha: number;
  gold: boolean;
}

interface Mote {
  x: number;
  y: number;
  r: number;
  speed: number;
  sway: number;
  phase: number;
  twinkle: number;
}

interface BloomParticle {
  angle: number;
  dist: number;
  delay: number;
  life: number;
  size: number;
  swirl: number;
  warmth: number;
  sparkle: number;
}

interface Twinkle {
  x: number;
  y: number;
  size: number;
  phase: number;
  speed: number;
}

export class CardParticles {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private dpr = 1;
  private w = 1;
  private h = 1;
  private snow: Snowflake[] = [];
  private motes: Mote[] = [];
  private bursts: BloomParticle[] = [];
  private twinkles: Twinkle[] = [];
  private enabled = true;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      this.enabled = false;
      this.ctx = null as unknown as CanvasRenderingContext2D;
    } else {
      this.ctx = ctx;
    }
    this.seed();
  }

  private seed(): void {
    const rand = mulberry32(20261225);
    for (let i = 0; i < 105; i++) {
      this.snow.push({
        x: rand(),
        y: rand(),
        r: 0.9 + Math.pow(rand(), 1.8) * 2.6,
        speed: 0.016 + rand() * 0.034,
        sway: 0.006 + rand() * 0.02,
        phase: rand() * Math.PI * 2,
        alpha: 0.32 + rand() * 0.5,
        gold: rand() < 0.22,
      });
    }
    for (let i = 0; i < 18; i++) {
      this.motes.push({
        x: rand(),
        y: rand(),
        r: 0.6 + rand() * 1.1,
        speed: 0.012 + rand() * 0.02,
        sway: 0.01 + rand() * 0.025,
        phase: rand() * Math.PI * 2,
        twinkle: 0.8 + rand() * 1.9,
      });
    }
    for (let i = 0; i < 88; i++) {
      const big = i < 16;
      this.bursts.push({
        angle: rand() * Math.PI * 2,
        dist: big ? 0.16 + rand() * 0.3 : 0.1 + rand() * 0.62,
        delay: Math.pow(rand(), 1.25) * 4.6,
        life: big ? 2.8 + rand() * 2.0 : 1.6 + rand() * 2.4,
        size: big ? 10 + rand() * 24 : 1.6 + rand() * 4.2,
        swirl: (rand() - 0.5) * 1.4,
        warmth: rand(),
        sparkle: 0.7 + rand() * 0.6,
      });
    }
    for (let i = 0; i < 26; i++) {
      this.twinkles.push({
        x: rand(),
        y: rand(),
        size: 2.2 + rand() * 4.6,
        phase: rand() * Math.PI * 2,
        speed: 0.9 + rand() * 1.6,
      });
    }
  }

  resize(cssWidth: number, cssHeight: number): void {
    if (!this.enabled || cssWidth <= 0 || cssHeight <= 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(cssWidth * dpr);
    const h = Math.round(cssHeight * dpr);
    if (this.canvas.width === w && this.canvas.height === h) return;
    this.canvas.width = w;
    this.canvas.height = h;
    this.dpr = dpr;
    this.w = cssWidth;
    this.h = cssHeight;
  }

  /** Size of the backing canvas in CSS pixels (what draw calls are expressed in). */
  private get cssW(): number {
    return this.w;
  }

  private get cssH(): number {
    return this.h;
  }

  private projectStar(t: number, aspect: number, box: Box): { x: number; y: number } {
    const cam = eveCamera(clamp(t, 32, 36.6), aspect);
    const s = projectToScreen(STAR_UV.x, STAR_UV.y, cam);
    return {
      x: box.left + clamp01(s.x) * box.width,
      y: box.top + (1 - clamp01(s.y)) * box.height,
    };
  }

  private glowDot(x: number, y: number, r: number, rgb: string, alpha: number): void {
    if (alpha <= 0.003) return;
    const ctx = this.ctx;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.6);
    g.addColorStop(0, `rgba(${rgb},${alpha})`);
    g.addColorStop(0.45, `rgba(${rgb},${alpha * 0.55})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  render(frame: ParticleFrame): void {
    if (!this.enabled) return;
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.globalCompositeOperation = 'lighter';

    const { t, canvasBox: box, finaleBox } = frame;
    const W = this.cssW;
    const H = this.cssH;

    // ---------------------------------------------------------------- ambient motes in the photo
    const eveMotes = smoothstep(7.4, 10.0, t) * (1 - smoothstep(30.5, 33.0, t));
    const morningMotes = smoothstep(42.0, 45.0, t) * (1 - smoothstep(57.5, 60.6, t));
    const motesAlpha = Math.max(eveMotes, morningMotes) * 0.62;
    if (motesAlpha > 0.004) {
      for (const m of this.motes) {
        const life = ((m.y + t * m.speed) % 1.1 + 1.1) % 1.1;
        const x = box.left + (m.x + Math.sin(t * 0.24 + m.phase) * m.sway) * box.width;
        const y = box.top + (1 - life / 1.08) * box.height;
        const tw = 0.45 + 0.55 * Math.sin(t * m.twinkle + m.phase) * 0.5 + 0.3;
        const a = clamp01(tw) * motesAlpha * (0.3 + m.r * 0.22);
        this.glowDot(x, y, m.r * 1.25, '255,224,158', a);
      }
    }

    // ---------------------------------------------------------------- golden bloom burst
    const bloomEnv = smoothstep(31.9, 32.7, t) * (1 - smoothstep(39.6, 41.6, t));
    if (bloomEnv > 0.004) {
      const diag = Math.sqrt(W * W + H * H);
      for (const p of this.bursts) {
        const born = 32.0 + p.delay;
        const age = t - born;
        if (age <= 0 || age >= p.life) continue;
        const u = age / p.life;
        const travel = (1 - Math.pow(1 - u, 2.3)) * p.dist * diag * 0.52;
        const originT = clamp(born, 32.0, 36.6);
        const o = this.projectStar(originT, frame.glAspect, box);
        const wobble = Math.sin(age * 0.9 + p.angle * 3.0) * 10 * p.swirl + age * p.swirl * 14;
        const ang = p.angle + p.swirl * 0.25 * u;
        const x = o.x + Math.cos(ang) * travel + Math.cos(ang + Math.PI / 2) * wobble;
        const y = o.y + Math.sin(ang) * travel * 0.8 + Math.sin(ang + Math.PI / 2) * wobble - age * 5;
        const fadeIn = smoothstep(0, 0.06, u);
        const fadeOut = 1 - smoothstep(0.5, 1, u);
        const tw = 0.72 + 0.28 * Math.sin(age * 5.0 * p.sparkle + p.angle * 9.0);
        const alpha = clamp01(fadeIn * fadeOut * tw) * bloomEnv * (0.5 + p.warmth * 0.35);
        const rgb = p.warmth > 0.55 ? '255,226,160' : p.warmth > 0.25 ? '255,244,214' : '205,255,225';
        if (p.size > 7) {
          const r = p.size * (0.75 + u * 0.65);
          this.glowDot(x, y, r, rgb, alpha * 0.42);
          ctx.strokeStyle = `rgba(${rgb},${alpha * 0.34})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(x, y, r * 1.35, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          this.glowDot(x, y, p.size * 2.1, rgb, alpha * 0.85);
        }
      }
    }

    // ---------------------------------------------------------------- finale: snow + sparkling stars
    const finaleIn = smoothstep(96.2, 98.6, t);
    if (finaleIn > 0.004) {
      // snow across the whole card
      for (const f of this.snow) {
        const span = 1.12;
        const yFrac = ((f.y + t * f.speed) % span) - 0.06;
        const x = (f.x + Math.sin(t * 0.42 + f.phase) * f.sway) * W;
        const y = yFrac * H;
        const tw = 0.7 + 0.3 * Math.sin(t * 1.1 + f.phase);
        const alpha = f.alpha * tw * finaleIn;
        if (f.r > 2.2) {
          this.glowDot(x, y, f.r * 1.5, f.gold ? '255,226,160' : '244,248,255', alpha * 0.75);
        } else {
          ctx.fillStyle = f.gold
            ? `rgba(255,225,160,${alpha})`
            : `rgba(246,248,255,${alpha})`;
          ctx.beginPath();
          ctx.arc(x, y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // four-point sparkles around the title
      const boxF = finaleBox ?? {
        left: W * 0.1,
        top: H * 0.28,
        width: W * 0.8,
        height: H * 0.42,
      };
      const twinkleIn = smoothstep(98.0, 100.4, t);
      for (const s of this.twinkles) {
        const u = 0.5 + 0.5 * Math.sin(t * s.speed + s.phase);
        const visible = Math.pow(u, 5) * twinkleIn;
        if (visible < 0.02) continue;
        const x = boxF.left + (0.02 + s.x * 1.04) * boxF.width;
        const y = boxF.top + (0.04 + s.y * 1.02) * boxF.height;
        const size = s.size * (0.7 + u * 0.8);
        this.glowDot(x, y, size * 1.9, '255,224,150', visible * 0.55);
        ctx.save();
        ctx.translate(x, y);
        ctx.fillStyle = `rgba(255,244,210,${visible})`;
        ctx.beginPath();
        ctx.moveTo(0, -size);
        ctx.quadraticCurveTo(size * 0.14, -size * 0.14, size, 0);
        ctx.quadraticCurveTo(size * 0.14, size * 0.14, 0, size);
        ctx.quadraticCurveTo(-size * 0.14, size * 0.14, -size, 0);
        ctx.quadraticCurveTo(-size * 0.14, -size * 0.14, 0, -size);
        ctx.fill();
        ctx.restore();
      }
    }

    ctx.globalCompositeOperation = 'source-over';
  }

  destroy(): void {
    // Nothing persistent; the canvas is released with the component.
  }
}
