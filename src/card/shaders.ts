export const FULLSCREEN_VERT = `#version 300 es
precision highp float;
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}
`;

export const SCENE_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uTex;
uniform sampler2D uDepth;
uniform sampler2D uFx;
uniform sampler2D uFx2;
uniform sampler2D uPeople;

uniform float uTime;
uniform vec2 uHalf;
uniform vec2 uCenter;
uniform vec2 uDrift;
uniform float uZoom;
uniform float uAspect;
uniform float uKind;        // 0 = Christmas Eve, 1 = Christmas morning
uniform vec4 uMotions;      // breathing, tail, head, page
uniform float uLightBoost;
uniform float uWarmBoost;
uniform float uSnow;
uniform float uGlint;
uniform vec2 uTailPivot;
uniform vec2 uHeadPivot;
uniform vec2 uPagePivot;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

mat2 rotate2d(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, -s, s, c);
}

void main() {
  vec2 baseUv = uCenter + (vUv - 0.5) * 2.0 * uHalf / uZoom;
  vec2 wuv = clamp(baseUv, 0.0005, 0.9995);

  vec4 fx = texture(uFx, wuv);
  vec4 fx2 = texture(uFx2, wuv);
  vec4 pp = texture(uPeople, wuv);
  float w5 = fx2.b;
  float t = uTime;

  // ---- gentle life: breathing, weight shifts (extremely small, feathered)
  float breath =
      pp.r * sin(t * 0.82 + 0.4) +
      pp.g * sin(t * 0.76 + 1.7) +
      pp.b * sin(t * 0.90 + 2.9) +
      pp.a * sin(t * 0.80 + 4.1) +
      w5   * sin(t * 0.86 + 5.2);
  float sway =
      pp.r * sin(t * 0.39 + 0.2) +
      pp.g * sin(t * 0.44 + 1.1) +
      pp.b * sin(t * 0.36 + 2.3) +
      pp.a * sin(t * 0.42 + 3.5) +
      w5   * sin(t * 0.40 + 4.6);

  vec2 uv = baseUv;
  uv.y -= breath * 0.0016 * uMotions.x;
  uv.x += sway * 0.00045 * uMotions.x;

  if (uKind < 0.5) {
    // Newt's head lifts and tilts a little toward the story
    float headW = fx2.r;
    float headA = (0.011 + 0.011 * sin(t * 0.92 + 0.6) + 0.004 * sin(t * 0.41 + 1.9)) * headW * uMotions.z;
    uv = uHeadPivot + rotate2d(headA) * (uv - uHeadPivot);

    // Newt's tail wags, softly
    float tailW = fx.a;
    float tailA = (0.074 * sin(t * 2.30) + 0.018 * sin(t * 1.07 + 0.8)) * tailW * uMotions.y;
    uv = uTailPivot + rotate2d(tailA) * (uv - uTailPivot);

    // the right-hand page flutters just a touch
    float pageW = fx2.g;
    float pageA = (0.018 * sin(t * 1.65) + 0.006 * sin(t * 2.8 + 0.7)) * pageW * uMotions.w;
    uv = uPagePivot + rotate2d(pageA) * (uv - uPagePivot);
  }

  // ---- depth parallax
  float depth = texture(uDepth, wuv).r;
  uv += uDrift * (depth - 0.52);
  uv = clamp(uv, 0.0003, 0.9997);

  vec3 col = texture(uTex, uv).rgb;

  // ---- twinkling tree lights
  float phase = fx.r * 3.0 + baseUv.x * 23.0 + baseUv.y * 17.0;
  float twG = 0.78 + 0.22 * sin(t * 1.9 + phase) * (0.62 + 0.38 * sin(t * 0.83 + phase * 1.9 + baseUv.y * 31.0));
  float twW = 0.78 + 0.22 * sin(t * 1.55 + phase * 1.4 + 1.7) * (0.62 + 0.38 * sin(t * 0.71 + phase * 2.3));
  col += col * vec3(0.60, 1.30, 0.80) * fx.r * (twG - 0.62) * 1.65 * uLightBoost;
  col += vec3(0.10, 0.34, 0.15) * fx.r * (twG - 0.56) * 0.65 * uLightBoost;
  col += col * vec3(1.40, 1.08, 0.62) * fx.g * (twW - 0.62) * 1.45 * uWarmBoost;
  col += vec3(0.30, 0.19, 0.06) * fx.g * (twW - 0.56) * 0.55 * uWarmBoost;

  // ---- twinkles on the cards and gifts in the morning photo
  if (uKind > 0.5) {
    float gm = fx.a;
    float g1 = max(0.0, sin(t * 2.6 + baseUv.x * 87.0 + baseUv.y * 61.0));
    float g2 = max(0.0, sin(t * 1.1 + baseUv.x * 33.0 - baseUv.y * 47.0 + 1.3));
    float gl = pow(g1, 7.0) * (0.4 + 0.6 * g2) + pow(max(0.0, sin(t * 4.1 + baseUv.y * 120.0 + baseUv.x * 41.0)), 10.0) * 0.6;
    col += vec3(1.0, 0.86, 0.55) * gm * gl * 1.15 * uGlint;
  }

  // ---- snow drifting past the windows in the Christmas Eve photo
  if (fx.b > 0.002 && uSnow > 0.001) {
    vec2 sp = vec2(baseUv.x * uAspect, baseUv.y);
    float snow = 0.0;
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      float sc = 36.0 + fi * 20.0;
      vec2 q = sp * sc;
      q.y += t * (0.10 + fi * 0.055) * sc * 0.16;
      q.x += sin(t * 0.35 + fi * 2.1) * 0.45;
      vec2 c = floor(q);
      vec2 f = fract(q) - 0.5;
      vec2 jit = vec2(hash12(c + fi * 7.3), hash12(c + 13.7 + fi * 3.1)) - 0.5;
      vec2 d2 = f - jit * 0.72;
      float flake = smoothstep(0.085, 0.012, length(d2));
      float tw = 0.55 + 0.45 * sin(t * (1.2 + fi * 0.35) + hash12(c + 3.1) * 6.2831);
      snow += flake * tw * (0.62 - fi * 0.11);
    }
    col = mix(col, col * vec3(0.86, 0.92, 1.03) + vec3(0.015, 0.025, 0.045), fx.b * 0.42);
    col += vec3(0.84, 0.91, 1.0) * snow * fx.b * uSnow * 0.85;
  }

  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export const FINAL_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uA;
uniform sampler2D uB;
uniform vec2 uResolution;
uniform vec2 uStar;
uniform float uBloom;
uniform float uMix;
uniform float uBlurB;
uniform float uTime;
uniform float uFade;
uniform float uGrain;
uniform float uVignette;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec3 grade(vec3 c, float warmth) {
  c = (c - 0.5) * 1.045 + 0.5;
  c = clamp(c, 0.0, 1.0);
  c += vec3(0.020, 0.009, -0.006) * warmth;
  return c;
}

vec3 sampleBlurred(sampler2D tex, vec2 uv, float radius) {
  vec2 aspect = vec2(uResolution.x / uResolution.y, 1.0);
  vec3 sum = texture(tex, uv).rgb * 0.22;
  float wsum = 0.22;
  for (int i = 0; i < 12; i++) {
    float fi = float(i);
    float a = fi * 2.39996323;
    float r = sqrt((fi + 0.5) / 12.0);
    vec2 off = vec2(cos(a), sin(a)) * r * radius / aspect;
    sum += texture(tex, clamp(uv + off, 0.001, 0.999)).rgb;
    wsum += 1.0;
  }
  return sum / wsum;
}

void main() {
  vec3 a = grade(texture(uA, vUv).rgb, 1.0);
  vec3 bRaw = texture(uB, vUv).rgb;
  vec3 b = grade(uBlurB > 0.001 ? sampleBlurred(uB, vUv, uBlurB * 0.031) : bRaw, 0.55);

  vec3 col = mix(a, b, uMix);

  // Golden bloom: the tree star swells into a warm glow that hands off to morning.
  if (uBloom > 0.001) {
    vec2 q = (vUv - uStar) * vec2(uResolution.x / uResolution.y, 1.0);
    float r = length(q);
    float core = exp(-r * r * 7.0);
    float mid = exp(-r * r * 2.2);
    vec3 glow = mix(vec3(0.93, 0.58, 0.20), vec3(1.0, 0.82, 0.46), smoothstep(0.0, 0.55, mid));
    glow = mix(glow, vec3(1.0, 0.97, 0.88), smoothstep(0.15, 0.95, core));
    float mask = smoothstep(0.0, 1.0, uBloom);
    col = mix(col, glow, mask * 0.985);

    float energy = sin(clamp(uBloom, 0.0, 1.0) * 3.14159265);
    for (int i = 0; i < 7; i++) {
      float fi = float(i);
      vec2 c = vec2(
        sin(fi * 2.3 + uTime * 0.25 + fi * fi),
        cos(fi * 1.7 + uTime * 0.21 + fi * 2.0)
      ) * (0.34 + 0.065 * fi);
      float rad = 0.035 + 0.018 * mod(fi * 1.7, 2.0);
      float d = length(q - c);
      float disc = smoothstep(rad, rad * 0.8, d);
      col += vec3(1.0, 0.85, 0.55) * disc * 0.11 * energy;
    }
  }

  // vignette + fine film grain
  vec2 vq = (vUv - 0.5) * vec2(1.05, 0.95);
  float vig = smoothstep(1.0, 0.32, length(vq));
  col *= mix(1.0 - uVignette, 1.0, vig);
  float n = hash12(gl_FragCoord.xy + vec2(uTime * 61.7, uTime * 37.3)) - 0.5;
  col += n * uGrain;
  col *= uFade;

  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;
