import {
  bloomAmount,
  eveCamera,
  morningCamera,
  projectToScreen,
  STAR_UV,
  type CameraState,
} from './camera';
import { CARD_TEXTURE_PATHS, getLoadedImage, loadImageForCard } from './assets';
import { FULLSCREEN_VERT, FINAL_FRAG, SCENE_FRAG } from './shaders';
import { clamp, smoothstep } from './timeline';

type SceneKey = 'eve' | 'morning';

interface SceneTextures {
  photo: WebGLTexture;
  depth: WebGLTexture;
  fx: WebGLTexture;
  fx2: WebGLTexture;
  people: WebGLTexture;
}

interface Target {
  fbo: WebGLFramebuffer;
  tex: WebGLTexture;
  w: number;
  h: number;
}

const MAX_PIXELS = 2_700_000;
const DPR_CAP = 1.75;

function compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Unable to create shader');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(`Shader compile failed: ${log}`);
  }
  return shader;
}

function linkProgram(gl: WebGL2RenderingContext, vertSrc: string, fragSrc: string): WebGLProgram {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vertSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc);
  const program = gl.createProgram();
  if (!program) throw new Error('Unable to create program');
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(program);
    gl.deleteProgram(program);
    throw new Error(`Program link failed: ${log}`);
  }
  return program;
}

function uniformMap(gl: WebGL2RenderingContext, program: WebGLProgram, names: string[]) {
  const map: Record<string, WebGLUniformLocation | null> = {};
  for (const name of names) map[name] = gl.getUniformLocation(program, name);
  return map;
}

export class LivingCardRenderer {
  readonly gl: WebGL2RenderingContext;
  readonly canvas: HTMLCanvasElement;

  private sceneProgram: WebGLProgram;
  private finalProgram: WebGLProgram;
  private sceneU: Record<string, WebGLUniformLocation | null>;
  private finalU: Record<string, WebGLUniformLocation | null>;
  private textures: Record<SceneKey, SceneTextures>;
  private targetA: Target;
  private targetB: Target;
  private vao: WebGLVertexArrayObject;
  private destroyed = false;

  private constructor(canvas: HTMLCanvasElement, gl: WebGL2RenderingContext) {
    this.canvas = canvas;
    this.gl = gl;

    this.sceneProgram = linkProgram(gl, FULLSCREEN_VERT, SCENE_FRAG);
    this.finalProgram = linkProgram(gl, FULLSCREEN_VERT, FINAL_FRAG);

    this.sceneU = uniformMap(gl, this.sceneProgram, [
      'uTex', 'uDepth', 'uFx', 'uFx2', 'uPeople',
      'uTime', 'uHalf', 'uCenter', 'uDrift', 'uZoom', 'uAspect', 'uKind',
      'uMotions', 'uLightBoost', 'uWarmBoost', 'uSnow', 'uGlint',
      'uTailPivot', 'uHeadPivot', 'uPagePivot',
    ]);
    this.finalU = uniformMap(gl, this.finalProgram, [
      'uA', 'uB', 'uResolution', 'uStar', 'uBloom', 'uMix', 'uBlurB', 'uTime', 'uFade', 'uGrain', 'uVignette',
    ]);

    const vao = gl.createVertexArray();
    if (!vao) throw new Error('Unable to create VAO');
    this.vao = vao;

    // Placeholder until the first resize() replaces them.
    this.targetA = this.createTarget(2, 2);
    this.targetB = this.createTarget(2, 2);
    this.textures = {
      eve: this.createBlankScene(),
      morning: this.createBlankScene(),
    };

    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);
  }

  static async create(canvas: HTMLCanvasElement): Promise<LivingCardRenderer | null> {
    let gl: WebGL2RenderingContext | null = null;
    try {
      gl = canvas.getContext('webgl2', {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        premultipliedAlpha: false,
        preserveDrawingBuffer: false,
        powerPreference: 'high-performance',
      });
    } catch {
      gl = null;
    }
    if (!gl) return null;

    let renderer: LivingCardRenderer | null = null;
    try {
      renderer = new LivingCardRenderer(canvas, gl);
      await renderer.loadTextures();
      return renderer;
    } catch (err) {
      console.warn('Living-photo renderer unavailable, using the fallback card.', err);
      renderer?.destroy();
      return null;
    }
  }

  private createTexture(): WebGLTexture {
    const gl = this.gl;
    const tex = gl.createTexture();
    if (!tex) throw new Error('Unable to create texture');
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return tex;
  }

  private createBlankScene(): SceneTextures {
    const gl = this.gl;
    const blank = this.createTexture();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    return { photo: blank, depth: blank, fx: blank, fx2: blank, people: blank };
  }

  private uploadTexture(tex: WebGLTexture, img: HTMLImageElement): void {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  }

  private async loadTextures(): Promise<void> {
    const gl = this.gl;
    const scenes: SceneKey[] = ['eve', 'morning'];
    for (const key of scenes) {
      const paths = CARD_TEXTURE_PATHS[key];
      const alt = this.textures[key];
      // Reuse placeholder textures as the real ones.
      this.textures[key] = {
        photo: alt.photo,
        depth: this.createTexture(),
        fx: this.createTexture(),
        fx2: this.createTexture(),
        people: this.createTexture(),
      };
      const target = this.textures[key];
      const entries: [WebGLTexture, string][] = [
        [target.photo, paths.photo],
        [target.depth, paths.depth],
        [target.fx, paths.fx],
        [target.fx2, paths.fx2],
        [target.people, paths.people],
      ];
      for (const [tex, path] of entries) {
        const img = getLoadedImage(path) ?? (await loadImageForCard(path));
        this.uploadTexture(tex, img);
      }
    }
    gl.bindTexture(gl.TEXTURE_2D, null);
  }

  private createTarget(w: number, h: number): Target {
    const gl = this.gl;
    const tex = this.createTexture();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const fbo = gl.createFramebuffer();
    if (!fbo) throw new Error('Unable to create framebuffer');
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (status !== gl.FRAMEBUFFER_COMPLETE) throw new Error(`Framebuffer incomplete: ${status}`);
    return { fbo, tex, w, h };
  }

  private deleteTarget(target: Target): void {
    const gl = this.gl;
    gl.deleteFramebuffer(target.fbo);
    gl.deleteTexture(target.tex);
  }

  /** Resize drawing buffers from the CSS size. Returns the pixel aspect ratio. */
  resize(cssWidth: number, cssHeight: number): void {
    const gl = this.gl;
    if (cssWidth <= 0 || cssHeight <= 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
    let w = Math.max(2, Math.round(cssWidth * dpr));
    let h = Math.max(2, Math.round(cssHeight * dpr));
    const pixels = w * h;
    if (pixels > MAX_PIXELS) {
      const s = Math.sqrt(MAX_PIXELS / pixels);
      w = Math.max(2, Math.round(w * s));
      h = Math.max(2, Math.round(h * s));
    }
    if (this.canvas.width === w && this.canvas.height === h) return;
    this.canvas.width = w;
    this.canvas.height = h;
    this.deleteTarget(this.targetA);
    this.deleteTarget(this.targetB);
    this.targetA = this.createTarget(w, h);
    this.targetB = this.createTarget(w, h);
    gl.bindTexture(gl.TEXTURE_2D, null);
  }

  get pixelAspect(): number {
    return this.canvas.width / Math.max(1, this.canvas.height);
  }

  private bindSceneTextures(scene: SceneKey): void {
    const gl = this.gl;
    const tex = this.textures[scene];
    const units: [number, WebGLTexture, string][] = [
      [0, tex.photo, 'uTex'],
      [1, tex.depth, 'uDepth'],
      [2, tex.fx, 'uFx'],
      [3, tex.fx2, 'uFx2'],
      [4, tex.people, 'uPeople'],
    ];
    for (const [unit, texture, name] of units) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(this.sceneU[name] ?? null, unit);
    }
  }

  private drawScene(
    scene: SceneKey,
    target: Target,
    t: number,
    cam: CameraState,
    motion: number,
    aspect: number,
  ): void {
    const gl = this.gl;
    const u = this.sceneU;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
    gl.viewport(0, 0, target.w, target.h);
    gl.useProgram(this.sceneProgram);
    this.bindSceneTextures(scene);

    const isEve = scene === 'eve';
    gl.uniform1f(u.uTime ?? null, t);
    gl.uniform2f(u.uHalf ?? null, cam.halfX, cam.halfY);
    gl.uniform2f(u.uCenter ?? null, cam.centerX, cam.centerY);
    gl.uniform2f(u.uDrift ?? null, cam.driftX * motion, cam.driftY * motion);
    gl.uniform1f(u.uZoom ?? null, cam.zoom);
    gl.uniform1f(u.uAspect ?? null, aspect);
    gl.uniform1f(u.uKind ?? null, isEve ? 0 : 1);
    gl.uniform4f(u.uMotions ?? null, motion, motion, motion, motion);
    gl.uniform1f(u.uLightBoost ?? null, isEve ? 1.0 : 1.0);
    gl.uniform1f(u.uWarmBoost ?? null, isEve ? 1.0 : 0.95);
    gl.uniform1f(u.uSnow ?? null, isEve ? 1.0 : 0.0);
    gl.uniform1f(u.uGlint ?? null, isEve ? 0.0 : 1.0);
    // Pivots (GL coordinates, y up)
    gl.uniform2f(u.uTailPivot ?? null, 0.9, 0.23);
    gl.uniform2f(u.uHeadPivot ?? null, 0.498, 0.478);
    gl.uniform2f(u.uPagePivot ?? null, 0.5, 0.59);

    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  render(t: number, motion = 1): void {
    if (this.destroyed) return;
    const gl = this.gl;
    const w = this.targetA.w;
    const h = this.targetA.h;
    if (w <= 2 || h <= 2) return;
    const aspect = w / h;

    const camEve = eveCamera(t, aspect);
    const camMorning = morningCamera(t, aspect);

    gl.bindVertexArray(this.vao);
    // Scene A is only needed until the bloom finishes; scene B only once the bloom begins.
    const drawA = t < 41.6;
    const drawB = t > 31.2;
    if (drawA) this.drawScene('eve', this.targetA, t, camEve, motion, aspect);
    if (drawB) this.drawScene('morning', this.targetB, t, camMorning, motion, aspect);

    // ---- final composite to the canvas
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    gl.useProgram(this.finalProgram);
    const u = this.finalU;

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.targetA.tex);
    gl.uniform1i(u.uA ?? null, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.targetB.tex);
    gl.uniform1i(u.uB ?? null, 1);

    const bloom = bloomAmount(t);
    const blurB = t < 36.2 ? 1 : 1 - smoothstep(36.2, 41.2, t);
    const starScreen = projectToScreen(STAR_UV.x, STAR_UV.y, camEve);
    const fade = smoothstep(0, 1.15, t);

    gl.uniform2f(u.uResolution ?? null, w, h);
    gl.uniform2f(u.uStar ?? null, clamp(starScreen.x, 0.02, 0.98), clamp(starScreen.y, 0.02, 0.98));
    gl.uniform1f(u.uBloom ?? null, bloom);
    // A hands off to B while the bloom is at its brightest, then stays on B.
    gl.uniform1f(u.uMix ?? null, smoothstep(35.3, 36.4, t));
    gl.uniform1f(u.uBlurB ?? null, blurB);
    gl.uniform1f(u.uTime ?? null, t);
    gl.uniform1f(u.uFade ?? null, fade);
    gl.uniform1f(u.uGrain ?? null, 0.03);
    gl.uniform1f(u.uVignette ?? null, 0.3);

    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    const gl = this.gl;
    try {
      this.deleteTarget(this.targetA);
      this.deleteTarget(this.targetB);
      const seen = new Set<WebGLTexture>();
      (Object.keys(this.textures) as SceneKey[]).forEach((key) => {
        const t = this.textures[key];
        for (const tex of [t.photo, t.depth, t.fx, t.fx2, t.people]) {
          if (!seen.has(tex)) {
            seen.add(tex);
            gl.deleteTexture(tex);
          }
        }
      });
      gl.deleteProgram(this.sceneProgram);
      gl.deleteProgram(this.finalProgram);
      gl.deleteVertexArray(this.vao);
    } catch {
      // Context may already be gone.
    }
  }
}
