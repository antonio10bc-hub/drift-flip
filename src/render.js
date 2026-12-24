// Drift Flip · Render retro (objetivo de baja resolución + post-proceso), cielo, materiales y estilos de luz (LOOKS).
import * as THREE from 'three';
import { LOD } from './boxes.js';
import { createQuality } from './quality.js';
import { FLOOR, depthTex } from './floor.js';
import { PARTY } from './combo-city.js';
import { updateStill } from './still.js';

export const INK = 0x0f0f1b;
export const RAIL = 0xf2c230;

const V3 = (x, y, z) => ({ value: new THREE.Vector3(x, y, z) });
const F = v => ({ value: v });

const LOOK0 = {
  sat: 1.06, vig2: 0, con: .18, lift: 0, bloom: .07, inkA: .85, inkW: 1, sh: [.9, .92, 1.06], hi: [1.03, 1.01, .98], wet: 0, rain: 0, inkFar: 1, win: 0,
  sun: [0xfff6e8, 2.2, -60, 120, 80], rim: [0x9ab8ff, .45], hemi: [0xe6eeff, 0x5a4aa8, 1.25], fog: [0xbfe6f4, 150, 700], grad: [120, 195, 255],
  sky: [[.75, .9, .96], [.35, .72, .94], [.11, .31, .77], [1, .96, .8], [1, .85, .5]], sunDir: [-.45, .38, .8],
  head: [0xfff0d0, 0], lamp: 0,
  night: 0, cloud: .42, storm: 0, haze: .05, fogAmt: 0, cityGlow: [.6, .75, .9], moonDir: [.35, .52, -.78], flash: 0,
  gloss: 0, bow: 0,   // gloss: brillo del suelo sin estar mojado (no toca el agarre) · bow: arcoíris
  fl: [0, 0, 0, 0],   // huella del clima en el suelo (src/floor.js): rocío, calor, sol bajo, arena
};
const skyOf = (h, m, t, s) => [h, m, t, s, s];

export const LOOKS = [
  ['CICLO DINÁMICO', { dynamic: true }],
  ['ACTUAL', { night: 0, cloud: .42, storm: 0, haze: .05, fogAmt: 0, cityGlow: [.6, .75, .9] }],
  ['PASTEL DE MAÑANA', { grad: [160, 210, 255], hemi: [0xfff0f6, 0x9a8ad0, 1.6], sun: [0xfff0e0, 1.8, -60, 120, 80], lift: .08, sat: .85, con: 0, sh: [.98, .96, 1.06], hi: [1.04, 1, 1], inkA: .55,
    fog: [0xf4e2ec, 90, 520], sky: skyOf([.96, .88, .92], [.72, .8, .96], [.5, .62, .92], [1, .95, .85]),
    night: .05, cloud: .52, storm: 0, haze: .1, fogAmt: .08, cityGlow: [.98, .78, .86], gloss: .13, fl: [1, 0, 0, 0] }],
  ['MEDIODÍA DURO', { grad: [95, 95, 255], sun: [0xfffaf0, 2.6, 10, 220, 25], sunDir: [-.1, .95, .25], sh: [.74, .84, 1.26], hi: [1.04, 1.02, .97], hemi: [0xdde8ff, 0x2a3a90, .9], rim: [0x9ab8ff, .2],
    inkW: 2, inkA: 1, con: .28, sat: 1.1, sky: skyOf([.8, .92, 1], [.4, .7, 1], [.12, .35, .9], [1, 1, .95]),
    night: 0, cloud: .22, storm: 0, haze: .04, fogAmt: 0, cityGlow: [.7, .85, 1], fl: [0, 1, 0, 0] }],
  ['CALIMA', { sun: [0xfff0dc, 2.15, -20, 200, 30], sunDir: [-.15, .85, .3], hemi: [0xffe8cc, 0xb08050, .95], rim: [0xffd8a0, .3], fog: [0xd8b888, 110, 560], sat: .95, con: .15, lift: .04,
    sh: [1.02, .95, .88], hi: [1.06, 1.02, .94], bloom: .08, grad: [150, 215, 255], sky: skyOf([.9, .8, .62], [.86, .84, .76], [.6, .68, .78], [1, 1, .96]),
    night: 0, cloud: .35, storm: 0, haze: .85, fogAmt: .18, cityGlow: [.95, .78, .5], fl: [0, .5, 0, 1] }],
  ['NIEBLA ESPESA', { fog: [0xb8bcc0, 14, 175], head: [0xfff2c0, 1.6], lamp: .8, sat: .62, con: .08, lift: .06, bloom: .2, inkA: .4, inkFar: .3, rim: [0xffffff, .1], sun: [0xf0f0f0, 1.0, -60, 120, 80], hemi: [0xdde0e4, 0x8a8c90, 1.6],
    sh: [1, 1, 1.02], hi: [1, 1, 1], sky: skyOf([.72, .74, .75], [.72, .74, .75], [.66, .68, .7], [.78, .79, .8]),
    night: .18, cloud: .92, storm: .25, haze: .1, fogAmt: .92, cityGlow: [.72, .74, .76], gloss: .26 }],
  ['GOLDEN HOUR', { sun: [0xffb070, 2.6, -140, 35, 40], rim: [0x8a70ff, .9], hemi: [0xffd8b0, 0x7a4a98, 1.15], fog: [0xf0b890, 120, 600], head: [0xffeccc, .7], lamp: .45, sh: [.88, .84, 1.08], hi: [1.08, 1.0, .9], sat: 1.12, bloom: .12,
    sky: skyOf([.98, .72, .52], [.82, .62, .72], [.32, .3, .62], [1, .78, .45]), sunDir: [-.85, .12, .5],
    night: .18, cloud: .58, storm: 0, haze: .25, fogAmt: .05, cityGlow: [1, .58, .35], fl: [0, 0, 1, 0], moonDir: [.68, .22, -.68] }],
  ['HORA AZUL', { sun: [0x7080e0, 1.1, -140, 30, 40], rim: [0xff7050, .65], hemi: [0x7080d8, 0x2a2468, 1.55], fog: [0x2a3270, 100, 560], sat: 1.12, con: .28, lift: .03, bloom: .35, win: 1, sh: [.82, .88, 1.2], hi: [1.08, 1, .95],
    head: [0xf4f2ff, 2.2], lamp: 1,
    sky: skyOf([.38, .36, .7], [.16, .18, .5], [.04, .05, .22], [.9, .8, .9]), sunDir: [-.85, .04, .5],
    gloss: .26, night: .72, cloud: .48, storm: 0, haze: 0, fogAmt: .05, cityGlow: [.55, .36, .78], moonDir: [.45, .34, -.82] }],
  ['NOCHE NEÓN', { sun: [0x8a80d0, .8, 60, 120, -40], rim: [0xff40c0, .8], hemi: [0x6a6aa8, 0x2c2448, 1.6], fog: [0x1c1a34, 80, 520], head: [0xe8eeff, 2.5], lamp: 1, lift: .02, sat: 1.25, bloom: .45, con: .2, sh: [.86, .85, 1.1], hi: [1.08, 1, .96], vig2: .17, win: 1,
    sky: skyOf([.16, .13, .26], [.06, .05, .15], [.01, .01, .05], [.9, .92, 1]), sunDir: [.3, .5, -.8],
    night: 1.0, cloud: .32, storm: 0, haze: 0, fogAmt: .04, gloss: .42, cityGlow: [.62, .22, .68], moonDir: [.3, .5, -.8] }],
  ['NOCTURNO LLUVIA', { sun: [0x8090c0, .7, 60, 120, -40], rim: [0xffb060, .7], hemi: [0x5a6c90, 0x242838, 1.55], fog: [0x2a3646, 70, 440], head: [0xffe8c0, 2.5], lamp: 1, lift: .02, sat: .95, con: .22, bloom: .4, wet: 1, rain: 1, win: 1,
    sh: [.8, .88, 1.12], hi: [1.1, 1, .88], vig2: .12, sky: skyOf([.22, .28, .36], [.12, .16, .22], [.04, .05, .08], [.5, .55, .6]), sunDir: [.3, .5, -.8],
    night: 1.0, cloud: .95, storm: .95, haze: 0, fogAmt: .3, cityGlow: [.35, .42, .58], moonDir: [.3, .5, -.8] }],
].map(([n, o]) => [n, { ...LOOK0, ...o }]);

// lluvia de tarde: solo sale en el ciclo dinámico (no es un estilo de la lista)
const DAY_RAIN = { ...LOOK0, sun: [0xd8e4f0, 1.25, -60, 120, 80], rim: [0x9ab8e0, .35], hemi: [0xc8d6e6, 0x5a5a88, 1.45], fog: [0x9fb2c2, 70, 460], head: [0xfff0d0, 1.1], lamp: .5, sat: .98, con: .16, lift: .02, bloom: .22, wet: 1, rain: .85,
  sh: [.86, .92, 1.1], hi: [1.02, 1.02, 1], sky: skyOf([.66, .74, .8], [.48, .57, .66], [.34, .42, .53], [.86, .9, .94]), night: .1, cloud: .9, storm: .5, fogAmt: .22, cityGlow: [.6, .68, .76] };

// focos del estudio del modo foto (setStudio); la luz principal la coloca game.js según la cámara
const STUDIO_LOOK = { sun: [0xfff8f0, 2.3, -60, 120, 80], rim: [0xe4ecff, .9], hemi: [0xf4f6ff, 0x9698b4, 1.5], grad: [140, 205, 255], fog: [0xffffff, 1e5, 2e5], head: [0xfff0d0, 0],
  sat: 1.08, con: .14, lift: 0, bloom: .07, sh: [.96, .96, 1.03], hi: [1.02, 1.01, 1], inkA: .85, inkW: 1, inkFar: 1, vig2: 0, wet: 0, rain: 0, gloss: 0, storm: 0, fogAmt: 0, haze: 0, flash: 0, bow: 0, fl: [0, 0, 0, 0] };

export const NLOOK = LOOKS.length;
export const DEF_LOOK = 0;
const OLD_NAMES = { PASTEL: 'PASTEL DE MAÑANA', 'CLÁSICO': 'ACTUAL' };
const OLD_IDX = ['PASTEL', 'CLÁSICO', 'GOUACHE', 'GOLDEN HOUR', 'SYNTHWAVE', 'NOCHE NEÓN', 'MANGA', 'RISO'];

export function createRender({ canvas, onBeforeRender, getRace, onFiltSfx }) {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  gl.setPixelRatio(1);
  gl.outputColorSpace = THREE.LinearSRGBColorSpace;

  const target = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, stencilBuffer: true });
  target.depthTexture = depthTex();
  const graded = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });

  const post = new THREE.ShaderMaterial({
    uniforms: {
      tDiffuse: F(target.texture), tDepth: F(target.depthTexture), uTex: F(new THREE.Vector2(1, 1)), uNear: F(.3), uFar: F(2000), uInk: F(new THREE.Color(INK)),
      uSat: F(1.06), uVig: F(.28), uVig2: F(0), uCon: F(.18), uLift: F(0), uBloom: F(.07), uInkA: F(.85), uInkW: F(1),
      uTime: F(0), uWet: F(0), uRain: F(0), uInkFar: F(1), uInkK: F(1), uSh: V3(.9, .92, 1.06), uHi: V3(1.03, 1.01, .98),
      uInv: F(new THREE.Matrix4()), uVP: F(new THREE.Matrix4()), uCam: V3(0, 0, 0), uSkyA: V3(.5, .6, .7), uSkyB: V3(.2, .3, .5), uSteps: F(16), uLite: F(0), uSea: F(-1e6),
      uFish: F(0), uFishA: F(1), uAsp: F(1), uDof: F(0), uFocus: F(.1), uHeat: F(0), uHD: F(0),
      // modo foto: el coche (su caja, en sus ejes) sale siempre nítido; uPan, lo que corre el fondo en el barrido; uFocP, el punto tocado para enfocar
      uMot: F(0), uPan: V3(0, 0, 0), uFocP: F(new THREE.Vector2(-1, -1)), // un barrio recién descubierto (src/barrios.js): casillas, origen, coche, color, radio del frente (0: apagado), ancho del holograma y fuerza
      tZone: F(null), uZm: F(new THREE.Vector4(0, 0, 1, 1)), uZo: V3(0, 0, 0), uZk: V3(0, 0, 0), uZc: F(new THREE.Color(1, 1, 1)), uZr: F(0), uZb: F(60), uZa: F(1), uZcell: F(80),
      uCarM: F(new THREE.Matrix4()), uCarI: F(new THREE.Matrix4()), uBxA: V3(0, 0, 0), uBxB: V3(0, 0, 0), uWh: F([0, 1, 2, 3].map(() => new THREE.Vector4())),
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader: `uniform sampler2D tDiffuse, tDepth; uniform vec2 uTex; uniform float uNear, uFar, uSat, uVig, uVig2; uniform vec3 uInk; varying vec2 vUv;
    uniform float uCon, uLift, uBloom, uInkA, uInkW, uTime, uWet, uRain, uInkFar, uInkK, uFish, uFishA, uAsp, uDof, uFocus, uHeat, uHD, uMot; uniform vec3 uSh, uHi, uPan, uBxA, uBxB; uniform vec2 uFocP; uniform mat4 uCarM, uCarI; uniform vec4 uWh[4];
    uniform mat4 uInv, uVP; uniform vec3 uCam, uSkyA, uSkyB; uniform float uSteps, uSea, uLite;
    uniform sampler2D tZone; uniform vec4 uZm; uniform vec3 uZo, uZk, uZc; uniform float uZr, uZb, uZa, uZcell;
    vec2 U, T;   // coordenada de lectura (deformada por el ojo de pez) y lo que mide un punto de tinta, brillo o desenfoque en ella
    float iz(vec2 o){ float z = texture2D(tDepth, U + o * T).r * 2. - 1.; return ((uFar + uNear) - z * (uFar - uNear)) / (2. * uFar * uNear); }
    vec3 hot(vec2 o){ vec3 c = texture2D(tDiffuse, U + o * T).rgb; float mx = max(c.r, max(c.g, c.b)), ch = mx - min(c.r, min(c.g, c.b));
      if (mx <= .55 || ch <= .25) return vec3(0.);
      float z = iz(o);
      return c * smoothstep(.55, .95, mx) * smoothstep(.25, .6, ch) * step(.0025, z) * (.4 + .6 * smoothstep(1. / 260., 1. / 90., z)); }
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    // suelo mojado: posición del mundo desde la profundidad
    vec3 wpos(vec2 uv){ vec4 q = uInv * vec4(vec3(uv, texture2D(tDepth, uv).r) * 2. - 1., 1.); return q.xyz / q.w; }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }
    vec3 wetGround(vec3 c, float w){
      vec3 p = wpos(U); bool sea = p.z < uSea && p.y < .4; if (!sea && uWet < .01) return c;
      vec3 dx1 = wpos(U + vec2(T.x, 0.)) - p, dx2 = p - wpos(U - vec2(T.x, 0.)), dy1 = wpos(U + vec2(0., T.y)) - p, dy2 = p - wpos(U - vec2(0., T.y));
      vec3 n = normalize(cross(dot(dx1, dx1) < dot(dx2, dx2) ? dx1 : dx2, dot(dy1, dy1) < dot(dy2, dy2) ? dy1 : dy2)); if (n.y < 0.) n = -n;
      float dist = 1. / w, fade = 1. - smoothstep(70., 150., dist), up = smoothstep(.93, .985, n.y) * fade; if (up < .01) return c;
      // charcos en bloques de 20 cm: crecen con la lluvia y se secan de fuera adentro
      vec2 b = floor(p.xz * 5.) / 5.; float nz = vn(b * .13 + 3.) * .62 + vn(b * .41) * .38, th = mix(.95, .53, uWet), pud = smoothstep(th, th + .03, nz);
      vec3 N = vec3(0., 1., 0.), V = normalize(p - uCam);
      if (uRain > .01 && dist < 45.) {   // ondas de las gotas en el charco
        vec2 g = p.xz * 1.25, id = floor(g), f = fract(g) - .5; float tt = uTime * 1.4 + h(id) * 9., k = fract(tt); vec2 o = (vec2(h(id + floor(tt)), h(id + floor(tt) + 5.)) - .5) * .4;
        float r = length(f - o), wv = sin((r - k * .5) * 60.) * smoothstep(.09, .0, abs(r - k * .5)) * (1. - k); N.xz += normalize(f - o + 1e-4) * wv * .13 * uRain; }
      N.xz += (vec2(vn(p.xz * 2.2 + uTime * .6), vn(p.xz * 2.2 - uTime * .5 + 9.)) - .5) * .022;
      if (sea) { vec2 sb = floor(p.xz * 2.) / 2.; pud = .7; N = vec3((vn(sb * .5 + uTime * .5) - .5) * .09, 1., (vn(sb * .5 - uTime * .4 + 9.) - .5) * .09); }   // el mar: reflejo roto en bloques de barcos, grúas y muelles
      vec3 R = reflect(V, normalize(N)); R.y = max(R.y, .015); R = normalize(R);
      vec3 rc = mix(uSkyA, uSkyB, smoothstep(0., .55, R.y)); float t = .35, hit = 0., pt = 0.; vec2 uvh = vec2(0.);
      float gr = uSteps > 12. ? 1.38 : 1.8;
      for (int i = 0; i < 16; i++) { if (float(i) >= uSteps) break;
        vec4 q = uVP * vec4(p + R * t, 1.); if (q.w <= 0.) break; vec2 s = q.xy / q.w * .5 + .5; if (s.x < 0. || s.x > 1. || s.y < 0. || s.y > 1.) break;
        float z = texture2D(tDepth, s).r * 2. - 1., sd = 2. * uFar * uNear / ((uFar + uNear) - z * (uFar - uNear)), df = q.w - sd;
        if (df > .02 && df < (t - pt) * 1.6 + .3 && sd > dist * .97) {   // lo que está delante del punto (tu coche) no se refleja ahí
          hit = 1.; uvh = s; break; }
        pt = t; t *= gr; }
      if (hit > .5) { float a = pt, d = t; for (int i = 0; i < 4; i++) { float m = (a + d) * .5; vec4 q = uVP * vec4(p + R * m, 1.); vec2 s = q.xy / q.w * .5 + .5;
          float z = texture2D(tDepth, s).r * 2. - 1.; if (q.w > 2. * uFar * uNear / ((uFar + uNear) - z * (uFar - uNear))) { d = m; uvh = s; } else a = m; }
        vec2 e = smoothstep(vec2(0.), vec2(.08), uvh) * smoothstep(vec2(0.), vec2(.08), 1. - uvh); vec3 hc = texture2D(tDiffuse, uvh).rgb;
        if (pud < .99) { vec3 bl = hc; for (int i = 1; i <= 4; i++) { float o = float(i * i) * 1.6 * T.y; bl += texture2D(tDiffuse, uvh + vec2(0., o)).rgb + texture2D(tDiffuse, uvh - vec2(0., o)).rgb; } hc = mix(bl / 9., hc, pud); }   // fuera del charco, reflejo corrido en vertical
        rc = mix(rc, hc, e.x * e.y); }
      if (sea && hit < .5) return c;   // el cielo ya lo refleja src/sea.js
      float fz = pow(1. - max(dot(-V, vec3(0., 1., 0.)), 0.), 3.), lum = max(rc.r, max(rc.g, rc.b));
      float kP = mix(.32, .88, fz), kD = mix(.05, .3, fz) + .5 * smoothstep(.2, .7, lum - min(rc.r, min(rc.g, rc.b)) * .6) * fz;
      if (sea) return mix(c, rc, mix(.16, .62, fz) * up);
      vec3 wetc = c * mix(1., .74, uWet);
      return mix(c, mix(wetc, rc * mix(vec3(1.), vec3(.86, .93, 1.), .6), mix(kD, kP, pud) * min(1., uWet * 1.25)), up); }
    // barrio descubierto: un frente de luz sale del coche; detrás, todo queda en holograma (rejilla y aristas de su color) y se rellena por bloques
    vec3 zoneHolo(vec3 c, float ink){
      if (texture2D(tDepth, U).r >= .99999) return c; vec3 p = wpos(U), n = abs(normalize(cross(dFdx(p), dFdy(p)))); vec2 g = p.xz / uZcell, id = floor(g + .5);
      if (texture2D(tZone, (id - uZm.xy + .5) / uZm.zw).r < .5) return c;
      float d = length(p.xz - uZo.xz) + max(0., p.y - uZo.y) * .7, a = uZr - d, cd = length(p - uCam); if (a < 0. || a > uZb) return c;   // a: metros detrás del frente; uZb: lo que abarca hasta la cola
      float q = cd < 60. ? 4. : cd < 160. ? 8. : 16., w = clamp(cd * .0012, .03, .1), hc = h(floor(p.xz / 5.) + floor(p.y / 5.) * 7.); vec3 f = abs(fract(p / q + .01) - .5);
      f = step(.5 - w, f) * step(n, vec3(.7)); float line = max(f.x, max(f.y, f.z)), l = dot(c, vec3(.3, .59, .11)), s = smoothstep(0., .18, (uZb - a) / 46. - hc * .8), fr = smoothstep(5., 0., a);
      float run = smoothstep(.9, 1., fract(d / 26. - uTime * 1.3)), k = s * uZa * smoothstep(4., 8., length(p - uZk));
      vec3 o = uZc * (.06 + .5 * l) + mix(uZc, vec3(1.), .25) * line * .8 + mix(uZc, vec3(1.), .6) * ink * .95 + uZc * run * .55 + vec3(1.) * fr;
      return mix(c, o, k * .95); }
    vec3 lpos(vec2 uv){ return (uCarI * vec4(wpos(uv), 1.)).xyz; }
    bool inCar(vec3 q){ return all(greaterThan(q, uBxA)) && all(lessThan(q, uBxB)); }
    vec2 lens(vec2 v){ vec2 d = (v - .5) * vec2(uAsp, 1.); float r = length(d) / (length(vec2(uAsp, 1.)) * .5); return mix(v, .5 + d / vec2(uAsp, 1.) * (r > 0. ? tan(r * uFishA) / tan(uFishA) / r : 1.), uFish); }
    vec2 proj(vec3 p){ vec4 q = uVP * vec4(p, 1.); return q.w > .1 ? q.xy / q.w * .5 + .5 : U; }
    vec3 pan(vec3 c, inout float ink, float coc){   // barrido: el mundo corre y el coche no; las ruedas giran
      vec3 p = wpos(U), q = lpos(U), acc = vec3(0.); float n = 0., j = h(gl_FragCoord.xy);
      if (inCar(q)) {
        for (int k = 0; k < 4; k++) { vec4 w = uWh[k]; vec3 d = q - w.xyz; if (abs(d.x) > w.w * .7 || length(d.yz) > w.w) continue;
          for (int i = 0; i < 14; i++) { float a = ((float(i) + j) / 14. - .5) * 1.5, s = sin(a), o = cos(a); vec2 v = proj((uCarM * vec4(w.xyz + vec3(d.x, d.y * o - d.z * s, d.y * s + d.z * o), 1.)).xyz);
            vec3 e = lpos(v) - w.xyz; if (abs(e.x) < w.w * .7 && length(e.yz) < w.w * 1.05) { acc += texture2D(tDiffuse, v).rgb; n++; } }
          if (n > 0.) { ink *= .35; return acc / n; } }
        return c; }
      vec2 d = proj(p + uPan * .5) - proj(p - uPan * .5); float l = length(d / T); if (l < .7) return c; d *= min(1., 130. / l); ink *= 1. - smoothstep(1., 5., l);
      for (int i = 0; i < 28; i++) { vec2 v = U + d * ((float(i) + j) / 28. - .5); if (v.x < 0. || v.x > 1. || v.y < 0. || v.y > 1. || inCar(lpos(v))) continue; acc += texture2D(tDiffuse, v).rgb; n++; }
      return n > 0. ? mix(c, acc / n, l / (l + coc * 6.)) : c; }   // con desenfoque a la vez manda el que más emborrona
    void main(){ U = vUv; T = uTex; float fr = 0., coc = 0.;
      if (uFish > 0.) {   // ojo de pez equidistante: el radio de salida es el ángulo; se lee de la imagen recta en tan(ángulo)
        vec2 d = (vUv - .5) * vec2(uAsp, 1.); float R = length(vec2(uAsp, 1.)) * .5, r = length(d) / R; fr = r;
        float rs = tan(r * uFishA) / tan(uFishA); U = mix(vUv, .5 + d / vec2(uAsp, 1.) * (r > 0. ? rs / r : 1.), uFish);
        if (uHD > .5) { float q = cos(r * uFishA), ce = uFishA / tan(uFishA); T *= sqrt(ce / (q * q) * (r > .001 ? rs / r : ce)); } }   // en HD el trazo mide lo mismo en toda la foto, no se engorda en el centro
      vec2 P = gl_FragCoord.xy;
      if (uHeat > .01 && uLite < 1.5) {   // calor: lo que está lejos y a ras de suelo tiembla un píxel
        float z = iz(vec2(0.)), a = smoothstep(1. / 50., 1. / 130., z) * step(1. / 900., z);
        if (a > 0. && wpos(U).y < 5.) { vec2 o = vec2((sin(P.y * .42 + uTime * 6.) + sin(P.y * .17 - uTime * 3.7)) * .8 * a * uHeat, 0.); if (iz(o) < 1. / 45.) U += o * T; } }
      vec3 c = texture2D(tDiffuse, U).rgb;
      float w = iz(vec2(0.)), k = uInkW, lap = iz(vec2(k,0.)) + iz(vec2(-k,0.)) + iz(vec2(0.,k)) + iz(vec2(0.,-k)) - 4. * w;
      float e = smoothstep(.08, .18, -lap / w) * (1. - smoothstep(60. * uInkFar * uInkK, 260. * uInkFar * uInkK, 1. / w));
      if (uDof > 0.) {   // profundidad de campo: desenfoque según lo lejos que esté cada punto del plano enfocado (el coche)
        vec2 fp = lens(uFocP); bool mine = uFocP.x < 0. || inCar(lpos(fp)); float fo = uFocus; if (!mine) { float zf = texture2D(tDepth, fp).r * 2. - 1.; fo = max(((uFar + uNear) - zf * (uFar - uNear)) / (2. * uFar * uNear), 1. / 400.); }
        float cc = clamp(abs(1. - w / fo) * 1.4, 0., 1.); if (mine && inCar(lpos(U))) cc = 0.; e *= 1. - cc; coc = uDof * cc;
        if (cc > .02) { vec3 acc = c; float ws = 1.;
          float nt = uHD > .5 ? 56. : 20.;
          for (int i = 0; i < 56; i++) { if (float(i) >= nt) break; float a = float(i) * 2.39996, rr = sqrt((float(i) + .5) / nt) * uDof * cc; vec2 o = vec2(cos(a), sin(a)) * rr, q = U + o * T;
            float zq = texture2D(tDepth, q).r * 2. - 1., wq = ((uFar + uNear) - zq * (uFar - uNear)) / (2. * uFar * uNear), cq = clamp(abs(1. - wq / fo) * 1.4, 0., 1.); if (mine && inCar(lpos(q))) continue;
            float wt = clamp(cq * uDof - rr + 1., 0., 1.); acc += texture2D(tDiffuse, q).rgb * wt; ws += wt; }
          c = acc / ws; } }
      if (uMot > .5) c = pan(c, e, coc);
      if ((uWet > .01 || (uSea > -1e5 && uLite < 1.5)) && w > 1. / 150.) c = wetGround(c, w);
      vec3 s0 = hot(vec2(0.)); float self = smoothstep(0., .35, max(s0.r, max(s0.g, s0.b)));
      if (uBloom > .001) {
        vec3 b = (hot(vec2(1.,0.)) + hot(vec2(-1.,0.)) + hot(vec2(0.,1.)) + hot(vec2(0.,-1.))) * .5 + (uLite > 1.5 ? vec3(0.) : (hot(vec2(1.,1.)) + hot(vec2(-1.,1.)) + hot(vec2(1.,-1.)) + hot(vec2(-1.,-1.))) * .3);
        if (uLite < .5) b += (hot(vec2(2.,0.)) + hot(vec2(-2.,0.)) + hot(vec2(0.,2.)) + hot(vec2(0.,-2.))) * .2;
        if (uBloom > .1 && uLite < .5) b += (hot(vec2(2.,1.)) + hot(vec2(-2.,1.)) + hot(vec2(2.,-1.)) + hot(vec2(-2.,-1.)) + hot(vec2(1.,2.)) + hot(vec2(-1.,2.)) + hot(vec2(1.,-2.)) + hot(vec2(-1.,-2.))) * .12;
        c = c + b * uBloom * (1. - .8 * self);
      }
      float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, max(uSat, self));
      c = clamp(c, 0., 1.); c = mix(c, c * c * (3. - 2. * c), uCon);
      c *= mix(uSh, uHi, smoothstep(.15, .8, l));
      c = uLift + c * (1. - uLift);
      c = mix(c, uInk, e * uInkA);
      if (uZr > 0.) c = zoneHolo(c, e);
      vec2 d = vUv - .5; c *= 1. - (uVig + uVig2) * smoothstep(.28, .75, dot(d, d) * 2.2); c *= 1. - uFish * .55 * smoothstep(.82, 1.02, fr); gl_FragColor = vec4(clamp(c, 0., 1.), 1.); }`,
    depthTest: false, depthWrite: false,
  });

  const blit = new THREE.MeshBasicMaterial({ map: graded.texture, depthTest: false, depthWrite: false });
  const postScene = new THREE.Scene(), postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post); quad.frustumCulled = false; postScene.add(quad);

  const IS_TOUCH = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  let LINES = IS_TOUCH ? 480 : 720;
  const SUN_DIR = new THREE.Vector3(-.45, .38, .8).normalize();
  const HORIZON = new THREE.Color(0xbfe6f4);
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(HORIZON, 150, 700);
  const camera = new THREE.PerspectiveCamera(62, 1, .3, 2000);

  function present() {
    onBeforeRender?.(); FLOOR.uFlLow.value = LOD.px > 1.5 ? 1 : 0;
    const u = post.uniforms, t = performance.now() / 1000;
    u.uTime.value = t;
    sky.material.uniforms.uTime.value = t;
    if (u.uFish.value > 0) { u.uAsp.value = camera.aspect; u.uFishA.value = Math.min(1.45, Math.atan(Math.tan(camera.fov * Math.PI / 360) * Math.hypot(camera.aspect, 1))); }
    for (const o of scene.children) o.matrixWorldAutoUpdate = o.visible;   // los mapas escondidos no recalculan matrices
    updateStill(scene); scene.matrixWorldAutoUpdate = false;   // lo quieto no rehace su matriz (src/still.js)
    gl.setRenderTarget(target); gl.render(scene, camera); scene.matrixWorldAutoUpdate = true;
    if (u.uMot.value || u.uDof.value || u.uWet.value > .01 || u.uHeat.value > .01 || u.uSea.value > -1e5 || u.uZr.value) {
      u.uVP.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); u.uInv.value.copy(u.uVP.value).invert(); u.uCam.value.setFromMatrixPosition(camera.matrixWorld);
      u.uSkyA.value.copy(sky.material.uniforms.uHor.value); u.uSkyB.value.copy(sky.material.uniforms.uMid.value);
    }
    quad.material = post; gl.setRenderTarget(graded); gl.render(postScene, postCam);
    quad.material = blit; gl.setRenderTarget(null); gl.render(postScene, postCam);
  }
  // salida fija (modo creador): el lienzo mide lo que el vídeo (1080×1920 o 1920×1080) y no la ventana; lines, las líneas del
  // render bajo, para que cada píxel del juego sean justo 2×2 del vídeo
  // HD (modo foto): sin el píxel gordo. El lienzo crece hasta HD.h líneas y el render bajo, lo bastante para que el ojo de pez, que
  // amplía el centro de la imagen recta, lea ahí un punto por píxel. HD: { h: líneas de salida, mp: tope de píxeles, fish }
  let OUT = null, HD = null, hdSave = null; const HD_INK = 900;   // el trazo mide 1/900 del alto, sea cual sea la salida
  function setHD(o) {
    if (!o && !HD) return;
    const u = post.uniforms;
    if (o && !HD) { hdSave = [LOD.px, u.uLite.value, u.uSteps.value]; LOD.px = .7; u.uLite.value = 0; u.uSteps.value = 16; }   // todo el detalle, aunque la calidad esté baja
    if (!o) [LOD.px, u.uLite.value, u.uSteps.value] = hdSave;
    HD = o; u.uHD.value = o ? 1 : 0; target.texture.minFilter = target.texture.magFilter = o ? THREE.LinearFilter : THREE.NearestFilter; target.dispose();
    resize();
  }
  function setOut(o) { OUT = o; resize(); }
  function resize() {
    if (HD) {
      const h = HD.h, w = Math.round(h * innerWidth / innerHeight), A = Math.min(1.45, Math.atan(Math.tan(camera.fov * Math.PI / 360) * Math.hypot(w / h, 1))), big = gl.capabilities.maxTextureSize;
      const th = Math.round(Math.min(h * (HD.fish ? Math.tan(A) / A : 1), Math.sqrt(HD.mp * 1e6 * h / w), big, big * h / w)), tw = Math.round(th * w / h);
      gl.setSize(w, h, false); LOD.lines = th; target.setSize(tw, th); graded.setSize(w, h); post.uniforms.uTex.value.set(h / w / HD_INK, 1 / HD_INK);
      camera.aspect = w / h; camera.updateProjectionMatrix(); return;
    }
    const w = OUT ? OUT.w : innerWidth, h = OUT ? OUT.h : innerHeight; gl.setSize(w, h, false);
    const th = Math.min(OUT ? OUT.lines : LINES, h), tw = Math.round(th * w / h); LOD.lines = th;
    target.setSize(tw, th); graded.setSize(tw, th); post.uniforms.uTex.value.set(1 / tw, 1 / th);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  // K: 360 o 720 líneas a mano; desde entonces la calidad automática no las toca
  let manual = false;
  function toggleLines() { manual = true; LINES = LINES === 360 ? 720 : 360; resize(); }
  const quality = createQuality({ touch: IS_TOUCH, post, setLines: l => { if (!manual && l !== LINES) { LINES = l; resize(); } } });

  const sun = new THREE.DirectionalLight(0xfff6e8, 2.2); sun.position.set(-60, 120, 80);
  const rim = new THREE.DirectionalLight(0x9ab8ff, .45); rim.position.set(70, 40, -90);
  const hemi = new THREE.HemisphereLight(0xe6eeff, 0x5a4aa8, 1.25);
  scene.add(sun, rim, hemi);

  // materiales compartidos
  const grad = new THREE.DataTexture(new Uint8Array([120, 195, 255]), 3, 1, THREE.RedFormat);
  grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;
  const BOX = new THREE.BoxGeometry(1, 1, 1);
  const HULL = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
  const mats = new Map();
  const mat = (c, fog = true) => { const k = c + '|' + fog; let m = mats.get(k); if (!m) mats.set(k, m = new THREE.MeshToonMaterial({ color: c, gradientMap: grad, fog })); return m; };
  const RAILM = new THREE.MeshToonMaterial({ color: RAIL, gradientMap: grad, fog: false });
  const glowCache = new Map();
  const glow = c => { let m = glowCache.get(c); if (!m) glowCache.set(c, m = new THREE.MeshBasicMaterial({ color: c })); return m; };
  function part(g, w, h, d, c, x, y, z, hull = true, m) {
    const o = new THREE.Mesh(BOX, m || mat(c)); o.scale.set(w, h, d); o.position.set(x, y, z); g.add(o);
    if (hull) { const e = new THREE.Mesh(BOX, HULL); e.scale.set(w + .09, h + .09, d + .09); e.position.copy(o.position); g.add(e); }
    return o;
  }

  // cielo atmosférico estilizado (sol, luna, estrellas, nubes animadas, neón urbano y clima)
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 40, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      uSun: { value: SUN_DIR.clone() },
      uMoon: { value: new THREE.Vector3(.35, .52, -.78).normalize() },
      uHor: V3(.75, .9, .96), uMid: V3(.35, .72, .94), uTop: V3(.11, .31, .77),
      uDisc: V3(1, .96, .8), uGlow: V3(1, .85, .5), uCityGlow: V3(.6, .75, .9),
      uTime: F(0), uNight: F(0), uCloud: F(.42), uStorm: F(0), uHaze: F(.05), uFogAmt: F(0), uFlash: F(0), uBow: F(0), uBolt: F(new THREE.Vector2()),
    },
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position.z = gl_Position.w * .999999; }`,
    fragmentShader: `uniform vec3 uSun, uMoon, uHor, uMid, uTop, uDisc, uGlow, uCityGlow;
    uniform float uTime, uNight, uCloud, uStorm, uHaze, uFogAmt, uFlash, uBow; uniform vec2 uBolt;
    varying vec3 vD;

    float hash2(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }
    float vnoise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x),
        mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), f.x),
        f.y
      );
    }
    float fbm3(vec2 p) {
      float v = 0.0, a = 0.55;
      mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
      for (int i = 0; i < 3; i++) { v += a * vnoise(p); p = rot * p * 2.07 + 13.1; a *= 0.48; }
      return v;
    }
    float fbm4(vec2 p) {
      float v = 0.0, a = 0.52;
      mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
      for (int i = 0; i < 4; i++) { v += a * vnoise(p); p = rot * p * 2.03 + 7.7; a *= 0.5; }
      return v;
    }
    vec3 starLayer(vec2 uv, float scale, float seed, float thresh, float t) {
      vec2 g = uv * scale + seed, id = floor(g), f = fract(g);
      float r = hash2(id);
      if (r < thresh) return vec3(0.0);
      float r2 = hash2(id + 31.7), r3 = hash2(id + 79.3);
      vec2 pos = vec2(0.18 + 0.64 * r2, 0.18 + 0.64 * r3);
      float rad = mix(0.07, 0.16, (r - thresh) / max(1.0 - thresh, 0.001));
      float core = smoothstep(rad, 0.0, length(f - pos));
      float twk = 0.62 + 0.38 * sin(t * (1.6 + r2 * 3.4) + r3 * 62.83);
      vec3 tint = mix(vec3(0.76, 0.86, 1.0), vec3(1.0, 0.90, 0.78), r3);
      return tint * core * twk;
    }

    void main() {
      vec3 d = normalize(vD);
      float y = clamp(d.y, 0.0, 1.0);

      // 1. Gradiente atmosférico suave con sutil bandeado gráfico (20%)
      float ts = pow(max(y, 0.0001), 0.56);
      float tg = mix(ts, floor(ts * 10.0) / 10.0, 0.20);
      vec3 c = tg < 0.5 ? mix(uHor, uMid, tg * 2.0) : mix(uMid, uTop, (tg - 0.5) * 2.0);

      // 2. Dispersión direccional Mie / Rayleigh + disco solar y halo
      float dayW = clamp(1.0 - uNight, 0.0, 1.0);
      float sunCos = dot(d, uSun);
      float sunEl = clamp(uSun.y, -0.15, 1.0);
      float lowSun = 1.0 - smoothstep(0.02, 0.48, max(sunEl, 0.0));
      float horBand = pow(max(1.0 - y, 0.0001), 3.0);
      float sunUp = smoothstep(-0.07, 0.04, uSun.y);
      float afterglow = smoothstep(-0.22, 0.06, uSun.y);
      float sunClear = (1.0 - uFogAmt * 0.88) * (1.0 - uStorm * 0.82);

      float mieFwd = pow(max(sunCos, 0.0001), 6.0);
      float mieAzi = pow(max(sunCos, 0.0001), 2.5);
      c += uGlow * (mieFwd * (0.20 + 0.36 * lowSun) + horBand * mieAzi * (0.28 + 0.52 * lowSun))
         * afterglow * (0.25 + 0.75 * dayW) * (1.0 - uStorm * 0.65);

      float sunVis = dayW * sunUp * sunClear;
      float haloPow = mix(42.0, 12.0, uHaze);
      float halo = pow(max(sunCos, 0.0001), haloPow) * mix(0.38, 0.68, uHaze)
                 + pow(max(sunCos, 0.0001), 200.0) * 0.52 * (1.0 - uHaze * 0.5);
      c += uGlow * halo * sunVis;
      float disc = smoothstep(0.9972 - uHaze * 0.003, 0.9986, sunCos);
      float ring = step(0.9955, sunCos) * 0.16 + step(0.9915, sunCos) * 0.10;   // dos aros planos alrededor del disco
      c += uGlow * ring * sunVis * (1.0 - uHaze);
      c = mix(c, uDisc, disc * sunVis * (1.0 - uHaze * 0.35));

      if (uBow > 0.01) {   // arcoíris de franjas planas, a 42 grados del punto opuesto al sol
        float bk = (degrees(acos(clamp(-sunCos, -1.0, 1.0))) - 37.0) / 6.5;
        if (bk > 0.0 && bk < 1.0) {
          float bi = floor(bk * 6.0);
          vec3 bc = bi < 1.0 ? vec3(0.62, 0.42, 0.95) : bi < 2.0 ? vec3(0.32, 0.62, 1.0) : bi < 3.0 ? vec3(0.38, 0.88, 0.62) : bi < 4.0 ? vec3(1.0, 0.92, 0.42) : bi < 5.0 ? vec3(1.0, 0.66, 0.34) : vec3(1.0, 0.42, 0.48);
          c = mix(c, bc, 0.46 * uBow * (1.0 - uNight) * smoothstep(0.0, 0.10, d.y));
        }
      }

      // 3. Cielo nocturno: nebulosa Vía Láctea, estrellas en cubo sin distorsión polar y luna
      float moonCos = dot(d, uMoon);
      if (uNight > 0.05) {
        float nVis = smoothstep(0.05, 0.72, uNight);
        float skyClear = (1.0 - uFogAmt * 0.92) * (1.0 - uStorm * 0.88);
        float starMask = nVis * skyClear * smoothstep(0.03, 0.24, y);

        vec3 galN = normalize(vec3(0.42, 0.36, 0.83));
        float galD = abs(dot(d, galN));
        float galBand = exp(-galD * galD * 14.0) * smoothstep(0.05, 0.30, y);
        if (galBand > 0.01 && starMask > 0.01) {
          vec3 galU = normalize(cross(vec3(0.0, 1.0, 0.0), galN));
          vec3 galV = cross(galN, galU);
          vec2 gUv = vec2(dot(d, galU), dot(d, galV)) * 2.8;
          float neb = fbm3(gUv), dust = fbm3(gUv * 2.1 + 4.3);
          vec3 nebCol = mix(vec3(0.14, 0.18, 0.38), vec3(0.32, 0.15, 0.44), neb);
          c += nebCol * galBand * smoothstep(0.28, 0.78, neb) * (0.45 + 0.55 * dust) * 0.38 * nVis * skyClear;
        }

        if (starMask > 0.01) {
          vec3 ad = abs(d);
          vec2 cUv; float fId;
          if (ad.x >= ad.y && ad.x >= ad.z) { cUv = d.yz / ad.x; fId = d.x > 0.0 ? 1.0 : 2.0; }
          else if (ad.y >= ad.x && ad.y >= ad.z) { cUv = d.xz / ad.y; fId = d.y > 0.0 ? 3.0 : 4.0; }
          else { cUv = d.xy / ad.z; fId = d.z > 0.0 ? 5.0 : 6.0; }
          vec3 st = starLayer(cUv, 58.0, fId * 17.3, 0.935, uTime) * 1.15
                  + starLayer(cUv, 118.0, fId * 37.9 + 5.1, 0.955, uTime) * 0.65;
          c += st * starMask * (1.0 - smoothstep(0.975, 0.99, moonCos));
        }

        float moonUp = smoothstep(-0.06, 0.06, uMoon.y);
        float mVis = nVis * moonUp * (1.0 - uFogAmt * 0.9);
        if (mVis > 0.01) {
          vec3 mRight = normalize(cross(abs(uMoon.y) < 0.98 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0), uMoon)), mOrtho = cross(uMoon, mRight);
          vec2 mp = vec2(dot(d, mRight), dot(d, mOrtho)) / 0.108;   // grande: unos 12 grados
          float front = step(0.0, moonCos), mr = length(mp);
          // halo: resplandor suave y tres aros planos que se apagan hacia fuera
          float mHalo = pow(max(moonCos, 0.0001), 10.0) * 0.16 + pow(max(moonCos, 0.0001), 60.0) * 0.26
                      + (step(mr, 1.32) * 0.10 + step(mr, 1.8) * 0.06 + step(mr, 2.5) * 0.035) * front;
          c += vec3(0.50, 0.66, 1.0) * mHalo * mVis * (1.0 - uStorm * 0.65);
          if (front > 0.5 && mr < 1.12) {   // disco de voxels: rejilla de 17, tonos planos, cráteres con borde y sombra en escalones
            vec2 cell = mp * 8.5, q = (floor(cell) + 0.5) / 8.5;
            if (dot(q, q) < 1.0) {
              float tone = 1.0;
              for (int i = 0; i < 6; i++) {
                vec3 cr = i == 0 ? vec3(-0.30, 0.34, 0.27) : i == 1 ? vec3(0.34, 0.06, 0.21) : i == 2 ? vec3(-0.06, -0.38, 0.24) : i == 3 ? vec3(0.42, 0.56, 0.13) : i == 4 ? vec3(-0.62, -0.12, 0.14) : vec3(0.42, -0.50, 0.13);
                float cd = length(q - cr.xy);
                if (cd < cr.z) tone = 0.80;
                else if (cd < cr.z + 0.12 && dot(q - cr.xy, vec2(0.7, -0.7)) > 0.0) tone = 1.07;
              }
              float sh = dot(q, normalize(vec2(-0.78, -0.62)));   // sombra por abajo a la izquierda
              tone *= sh > 0.78 ? 0.52 : sh > 0.56 ? 0.72 : sh > 0.32 ? 0.88 : 1.0;
              vec2 ed = abs(fract(cell) - 0.5); tone *= 1.0 - 0.07 * step(0.44, max(ed.x, ed.y));   // junta entre voxels
              vec3 mCol = mix(vec3(0.42, 0.48, 0.86), vec3(1.0, 0.98, 0.90), clamp((tone - 0.45) / 0.55, 0.0, 1.0)) * min(1.0, 0.72 + tone * 0.3);
              c = mix(c, mCol, mVis * (1.0 - uStorm));
            }
          }
        }
      }

      // 4. Resplandor urbano / neón abrazando el horizonte
      float cityH = smoothstep(0.24, 0.0, y) * smoothstep(-0.04, 0.01, d.y);
      float az = atan(d.z, d.x);
      float cityVar = 0.76 + 0.24 * sin(az * 3.0 + 0.7) * cos(az * 2.0 - 0.5);
      c += uCityGlow * cityH * cityVar * (0.08 + 0.44 * uNight) * (1.0 - uFogAmt * 0.55);

      // 5. Nubes animadas en 2 capas (cirros altos + capa media con luz dinámica y relámpagos)
      if ((uCloud > 0.02 || uStorm > 0.02) && d.y > 0.005) {
        float cHor = smoothstep(0.01, 0.16, y);
        vec2 cp = floor(d.xz / (y + 0.22) * 30.0) / 30.0;   // en bloques, como el resto del mundo

        vec2 uvCir = cp * vec2(0.42, 0.82) + vec2(uTime * 0.006, uTime * 0.002);
        float nCir = fbm3(uvCir + fbm3(uvCir * 0.7) * 0.55);
        float cirA = smoothstep(mix(0.78, 0.38, uCloud), mix(0.96, 0.70, uCloud), nCir) * 0.36 * cHor * (1.0 - uStorm * 0.65);
        vec3 cirCol = mix(mix(vec3(0.96, 0.98, 1.0), uDisc, 0.35 + 0.4 * lowSun), uMid * 1.15 + vec3(0.08, 0.10, 0.18), uNight);
        c = mix(c, cirCol, cirA);

        vec2 drift = vec2(uTime * (0.012 + uStorm * 0.018), uTime * (0.004 + uStorm * 0.006));
        vec2 uvMid = cp * 0.70 + drift;
        float nMid = fbm4(uvMid);
        float effCov = clamp(uCloud + uStorm * 0.25, 0.0, 1.0);
        float th = mix(0.78, 0.24, effCov);
        float dens = smoothstep(th, th + mix(0.20, 0.14, 1.0 - uStorm), nMid);
        dens = mix(dens, floor(dens * 3.0 + 0.5) / 3.0, 0.85 - 0.45 * uStorm);

        if (dens > 0.005) {
          float nLit = fbm3(uvMid + uSun.xz * 0.14);
          float lit = clamp((nMid - nLit) * 2.5 + 0.55, 0.0, 1.0); lit = mix(lit, floor(lit * 4.0 + 0.5) / 4.0, 0.7);

          vec3 dayTop = mix(vec3(0.98, 0.99, 1.0), uDisc, 0.28 + 0.52 * lowSun);
          vec3 dayBot = mix(uMid * 0.80 + vec3(0.08), uHor * 0.92, 0.45);
          vec3 ngtTop = uTop * 1.5 + vec3(0.06, 0.08, 0.16);
          vec3 ngtBot = uMid * 0.70 + uCityGlow * 0.28 * (1.0 - y * 0.65);
          vec3 stmTop = vec3(0.17, 0.21, 0.28);
          vec3 stmBot = vec3(0.07, 0.09, 0.14) + uCityGlow * 0.16 * (1.0 - y * 0.5);

          vec3 cTop = mix(mix(dayTop, ngtTop, uNight), stmTop, uStorm);
          vec3 cBot = mix(mix(dayBot, ngtBot, uNight), stmBot, uStorm);
          vec3 clCol = mix(cBot, cTop, lit);

          float sRim = pow(max(sunCos, 0.0001), 10.0) * (1.0 - dens * 0.5) * dayW * afterglow * (1.0 - uStorm * 0.75);
          float mRim = pow(max(moonCos, 0.0001), 14.0) * (1.0 - dens * 0.45) * uNight * (1.0 - uStorm * 0.55);
          clCol += uGlow * sRim * (0.45 + 0.45 * lowSun) + vec3(0.45, 0.62, 0.90) * mRim * 0.30;

          if (uFlash > 0.005) {
            float bolt = smoothstep(0.30, 0.78, nMid) * (0.55 + 0.45 * (0.5 + 0.5 * sin(d.x * 5.0 + d.z * 3.0 + uTime * 2.0)));
            clCol += vec3(0.78, 0.88, 1.0) * uFlash * (0.45 + 1.15 * bolt);
          }

          float alpha = clamp(dens * (0.86 + 0.12 * uStorm) * cHor, 0.0, 0.97);
          c = mix(c, clCol, alpha);
        }
      }

      // 6. Clima: calima polvorienta, niebla espesa envolvente y destello ambiental de tormenta
      if (uHaze > 0.01) {
        vec3 hCol = mix(uHor, vec3(0.95, 0.78, 0.50), 0.42);
        float hBand = pow(max(1.0 - y, 0.0001), 2.1) * uHaze;
        c = mix(c, hCol, clamp(hBand * 0.72, 0.0, 0.82));
        c += vec3(1.0, 0.86, 0.58) * pow(max(sunCos, 0.0001), 5.0) * 0.20 * uHaze * dayW * sunUp;
      }
      if (uFogAmt > 0.01) {
        float mist = smoothstep(0.78, -0.02, y) * uFogAmt;
        c = mix(c, uHor, clamp(mist * 0.94, 0.0, 0.96));
      }
      if (uFlash > 0.005) {
        c += vec3(0.30, 0.38, 0.54) * uFlash * 0.30 * smoothstep(0.0, 0.45, y);
      }

      if (uFlash > 0.25 && uStorm > 0.5 && d.y > 0.0 && d.y < 0.46) {   // rayo quebrado, en escalones
        float da = mod(atan(d.z, d.x) - uBolt.x + 9.42478, 6.28318) - 3.14159, yb = floor(d.y * 32.0) / 32.0;
        #define BX(v) ((vnoise(vec2((v) * 11.0, uBolt.y)) - 0.5) * 0.34 + (vnoise(vec2((v) * 30.0, uBolt.y + 7.0)) - 0.5) * 0.16)
        float p0 = BX(yb), p1 = BX(yb + 1.0 / 32.0), lo = min(p0, p1), hi = max(p0, p1), k0 = max(0.0, 0.28 - yb) * 0.8;
        float bw = max(lo - da, da - hi), br = yb > 0.27 || yb < 0.1 ? 1.0 : max(lo + k0 * 0.75 - da, da - hi - k0);   // tronco y una rama
        c += vec3(0.55, 0.65, 1.0) * uFlash * smoothstep(0.10, 0.0, bw) * 0.35;
        c = mix(c, vec3(1.0), max(step(bw, 0.005), step(br, 0.002)) * smoothstep(0.25, 0.5, uFlash));
      }

      if (d.y < 0.0) c = mix(c, uHor, smoothstep(0.0, -0.06, d.y));
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`,
  }));
  sky.renderOrder = 10;   // lo último de lo opaco y pegado al fondo: el sombreado de las nubes, lo más caro, solo se paga donde se ve cielo
  scene.add(sky);

  // ---------- ciclo día-noche dinámico + clima aleatorio + relámpagos ----------
  const DAY_DUR = 420;
  const byName = name => LOOKS.find(l => l[0] === name)[1];
  const K_NIGHT = byName('NOCHE NEÓN');
  const K_DAWN  = byName('PASTEL DE MAÑANA');
  const K_MORN  = byName('ACTUAL');
  const K_NOON  = byName('MEDIODÍA DURO');
  const K_GOLD  = byName('GOLDEN HOUR');
  const K_BLUE  = byName('HORA AZUL');
  const K_FOG   = byName('NIEBLA ESPESA');
  const K_CAL   = byName('CALIMA');
  const K_RAIN  = byName('NOCTURNO LLUVIA');

  const SCHEDULE = [
    [0.00, K_NIGHT],
    [0.10, K_DAWN],
    [0.22, K_MORN],
    [0.38, K_NOON],
    [0.54, K_GOLD],
    [0.66, K_BLUE],
    [0.78, K_NIGHT],
    [1.00, K_NIGHT],
  ];

  function cloneLook(src) {
    return {
      sat: src.sat, vig2: src.vig2, con: src.con, lift: src.lift, bloom: src.bloom,
      inkA: src.inkA, inkW: src.inkW, wet: src.wet, rain: src.rain, inkFar: src.inkFar,
      win: src.win, lamp: src.lamp, night: src.night, cloud: src.cloud, storm: src.storm,
      haze: src.haze, fogAmt: src.fogAmt, flash: 0, gloss: src.gloss, bow: src.bow,
      sh: [...src.sh], hi: [...src.hi],
      sun: [...src.sun], rim: [...src.rim], hemi: [...src.hemi], fog: [...src.fog],
      grad: [...src.grad],
      sky: src.sky.map(v => [...v]),
      sunDir: [...src.sunDir], moonDir: [...src.moonDir],
      head: [...src.head], cityGlow: [...src.cityGlow], fl: [...src.fl],
    };
  }
  function lerpHex(a, b, t) {
    const ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255;
    const br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
    const r = (ar + (br - ar) * t + .5) | 0;
    const g = (ag + (bg - ag) * t + .5) | 0;
    const bl = (ab + (bb - ab) * t + .5) | 0;
    return (r << 16) | (g << 8) | bl;
  }
  function lerp3(out, a, b, t) {
    out[0] = a[0] + (b[0] - a[0]) * t;
    out[1] = a[1] + (b[1] - a[1]) * t;
    out[2] = a[2] + (b[2] - a[2]) * t;
  }
  function lerpLook(out, a, b, t) {
    out.sat = a.sat + (b.sat - a.sat) * t;
    out.vig2 = a.vig2 + (b.vig2 - a.vig2) * t;
    out.con = a.con + (b.con - a.con) * t;
    out.lift = a.lift + (b.lift - a.lift) * t;
    out.bloom = a.bloom + (b.bloom - a.bloom) * t;
    out.inkA = a.inkA + (b.inkA - a.inkA) * t;
    out.inkW = a.inkW + (b.inkW - a.inkW) * t;
    out.wet = a.wet + (b.wet - a.wet) * t;
    out.rain = a.rain + (b.rain - a.rain) * t;
    out.inkFar = a.inkFar + (b.inkFar - a.inkFar) * t;
    out.win = a.win + (b.win - a.win) * t;
    out.lamp = a.lamp + (b.lamp - a.lamp) * t;
    out.night = a.night + (b.night - a.night) * t;
    out.cloud = a.cloud + (b.cloud - a.cloud) * t;
    out.storm = a.storm + (b.storm - a.storm) * t;
    out.haze = a.haze + (b.haze - a.haze) * t;
    out.fogAmt = a.fogAmt + (b.fogAmt - a.fogAmt) * t;
    out.gloss = a.gloss + (b.gloss - a.gloss) * t;
    out.bow = 0;
    for (let i = 0; i < 4; i++) out.fl[i] = a.fl[i] + (b.fl[i] - a.fl[i]) * t;

    lerp3(out.sh, a.sh, b.sh, t);
    lerp3(out.hi, a.hi, b.hi, t);
    lerp3(out.cityGlow, a.cityGlow, b.cityGlow, t);
    lerp3(out.sunDir, a.sunDir, b.sunDir, t);
    lerp3(out.moonDir, a.moonDir, b.moonDir, t);

    out.sun[0] = lerpHex(a.sun[0], b.sun[0], t);
    out.sun[1] = a.sun[1] + (b.sun[1] - a.sun[1]) * t;
    out.sun[2] = a.sun[2] + (b.sun[2] - a.sun[2]) * t;
    out.sun[3] = a.sun[3] + (b.sun[3] - a.sun[3]) * t;
    out.sun[4] = a.sun[4] + (b.sun[4] - a.sun[4]) * t;

    out.rim[0] = lerpHex(a.rim[0], b.rim[0], t);
    out.rim[1] = a.rim[1] + (b.rim[1] - a.rim[1]) * t;

    out.hemi[0] = lerpHex(a.hemi[0], b.hemi[0], t);
    out.hemi[1] = lerpHex(a.hemi[1], b.hemi[1], t);
    out.hemi[2] = a.hemi[2] + (b.hemi[2] - a.hemi[2]) * t;

    out.fog[0] = lerpHex(a.fog[0], b.fog[0], t);
    out.fog[1] = a.fog[1] + (b.fog[1] - a.fog[1]) * t;
    out.fog[2] = a.fog[2] + (b.fog[2] - a.fog[2]) * t;

    out.head[0] = lerpHex(a.head[0], b.head[0], t);
    out.head[1] = a.head[1] + (b.head[1] - a.head[1]) * t;

    out.grad[0] = (a.grad[0] + (b.grad[0] - a.grad[0]) * t + .5) | 0;
    out.grad[1] = (a.grad[1] + (b.grad[1] - a.grad[1]) * t + .5) | 0;
    out.grad[2] = (a.grad[2] + (b.grad[2] - a.grad[2]) * t + .5) | 0;

    for (let i = 0; i < 5; i++) lerp3(out.sky[i], a.sky[i], b.sky[i], t);
  }
  function envWin(t, a, b, c, d) {
    if (t <= a || t >= d) return 0;
    if (t < b) { const u = (t - a) / (b - a); return u * u * (3 - 2 * u); }
    if (t > c) { const u = (d - t) / (d - c); return u * u * (3 - 2 * u); }
    return 1;
  }

  const dynCur = cloneLook(K_MORN);
  let dayT = .20, daySpeed = 1;
  const wx = { dawnFog: false, midCalima: false, dayRain: false, nightRain: false };
  let wxForce = null, curFogW = 0, curCalW = 0, curRainW = 0, curDayW = 0;
  let flash = 0, flashTimer = 7 + Math.random() * 6, flashEcho = 0;
  let baseRimI = .45, baseHemiI = 1.25;

  function rollWeather(isFirstDay = false) {
    wx.dawnFog = isFirstDay ? false : Math.random() < .32;
    wx.dayRain = isFirstDay ? false : Math.random() < .3;
    wx.midCalima = !wx.dayRain && Math.random() < .28;
    wx.nightRain = Math.random() < .36;
  }
  rollWeather(true);

  function evalCycle(t) {
    let idx = 0;
    for (let i = 0; i < SCHEDULE.length - 1; i++) {
      if (t >= SCHEDULE[i][0] && t <= SCHEDULE[i + 1][0]) { idx = i; break; }
    }
    const [t0, a] = SCHEDULE[idx], [t1, b] = SCHEDULE[idx + 1];
    const u = t1 > t0 ? (t - t0) / (t1 - t0) : 0;
    const s = u * u * (3 - 2 * u);
    lerpLook(dynCur, a, b, s);

    curFogW = wxForce === 'fog' ? 1 : (wx.dawnFog ? envWin(t, .03, .08, .15, .21) : 0);
    curCalW = wxForce === 'calima' ? 1 : (wx.midCalima ? envWin(t, .30, .36, .45, .52) : 0);
    curRainW = wxForce === 'rain' ? 1 : (wx.nightRain ? envWin(t, .68, .75, .90, .98) : 0);

    if (curFogW > .001) lerpLook(dynCur, dynCur, K_FOG, curFogW);
    if (curCalW > .001) lerpLook(dynCur, dynCur, K_CAL, curCalW);
    curDayW = !wxForce && wx.dayRain ? envWin(t, .36, .42, .49, .56) : 0;
    if (curDayW > .001) lerpLook(dynCur, dynCur, DAY_RAIN, curDayW);
    if (curRainW > .001) lerpLook(dynCur, dynCur, K_RAIN, curRainW);
    if (!wxForce && wx.dayRain) {   // primero se nubla, luego llueve; al parar quedan los charcos y sale el arcoíris
      dynCur.cloud = Math.max(dynCur.cloud, envWin(t, .33, .39, .5, .58) * .9);
      dynCur.rain = Math.max(curRainW ? dynCur.rain : 0, DAY_RAIN.rain * envWin(t, .385, .43, .485, .53));
      dynCur.wet = Math.max(dynCur.wet, envWin(t, .39, .45, .54, .64));
      dynCur.bow = envWin(t, .5, .54, .58, .63);
    }

    if (wxForce !== 'rain' && wx.nightRain) {
      const cloudPre = envWin(t, .66, .73, .92, .99);
      const rainCore = envWin(t, .71, .76, .90, .96);
      const wetTail = envWin(t, .72, .78, .94, .995);
      if (cloudPre > 0) dynCur.cloud = Math.max(dynCur.cloud, cloudPre * .95);
      if (curRainW > 0) dynCur.rain = K_RAIN.rain * rainCore;
      if (wetTail > 0) dynCur.wet = Math.max(dynCur.wet, wetTail);
    }

    // Arco solar (Este -> cenit -> Oeste) y arco lunar opuesto durante la noche
    const ang = (t - .34) * Math.PI * 2;
    const sx = -Math.sin(ang) * .94, sy = Math.cos(ang) * .92, sz = .32 + .16 * Math.cos(ang);
    const sLen = Math.hypot(sx, sy, sz) || 1;
    dynCur.sunDir[0] = sx / sLen; dynCur.sunDir[1] = sy / sLen; dynCur.sunDir[2] = sz / sLen;

    const mx = -sx * .85 + .18, my = -sy * .82, mz = -.58 - .12 * Math.cos(ang);
    const mLen = Math.hypot(mx, my, mz) || 1;
    dynCur.moonDir[0] = mx / mLen; dynCur.moonDir[1] = my / mLen; dynCur.moonDir[2] = mz / mLen;

    const nMix = Math.max(0, Math.min(1, (dynCur.night - .35) / .40));
    const nS = nMix * nMix * (3 - 2 * nMix);
    const dSx = dynCur.sunDir[0] * 180, dSy = Math.max(26, dynCur.sunDir[1] * 220), dSz = dynCur.sunDir[2] * 180;
    const dMx = dynCur.moonDir[0] * 160, dMy = Math.max(45, dynCur.moonDir[1] * 180), dMz = dynCur.moonDir[2] * 160;
    dynCur.sun[2] = dSx + (dMx - dSx) * nS;
    dynCur.sun[3] = dSy + (dMy - dSy) * nS;
    dynCur.sun[4] = dSz + (dMz - dSz) * nS;
    dynCur.flash = flash;
  }

  function getPhaseName() {
    if (curRainW > .45) return 'TORMENTA';
    if (curDayW > .45) return 'LLUVIA';
    if (curFogW > .45) return 'NIEBLA';
    if (curCalW > .45) return 'CALIMA';
    if (dayT < .06 || dayT >= .76) return 'NOCHE NEÓN';
    if (dayT < .16) return 'AMANECER';
    if (dayT < .30) return 'MAÑANA';
    if (dayT < .47) return 'MEDIODÍA';
    if (dayT < .61) return 'GOLDEN HOUR';
    return 'HORA AZUL';
  }
  function getWeatherName() {
    if (Math.max(curRainW, curDayW) > .15) return 'LLUVIA';
    if (curFogW > .15) return 'NIEBLA';
    if (curCalW > .15) return 'CALIMA';
    return 'DESPEJADO';
  }

  // estilos (LOOKS)
  let LOOK = DEF_LOOK, BASE = DEF_LOOK, WIN = null, WINK = null, winV = 0, LIGHTS = null, FILT = -1;
  try {
    let n = localStorage.getItem('driftflip.lookName');
    if (!n && localStorage.getItem('driftflip.look') !== null) n = OLD_IDX[+localStorage.getItem('driftflip.look')];
    n = OLD_NAMES[n] || n;
    const i = LOOKS.findIndex(l => l[0] === n);
    if (i >= 0 && i < NLOOK) BASE = i;
  } catch {}

  const raceLook = def => {
    const b = LOOKS.findIndex(l => l[0] === def.look);
    if (b < 0) return BASE;
    if (!def.tune) return b;
    if (def._li == null) { def._li = LOOKS.length; LOOKS.push([def.look, { ...LOOKS[b][1], ...def.tune }]); }
    return def._li;
  };
  // capa del combo (src/combo-city.js) sobre la luz que toque. Con filtro de foto o fuera de la ciudad no se aplica
  let COMBO = null; const comboCur = cloneLook(K_MORN), partyCur = cloneLook(K_MORN);
  function withCombo(a) {
    if (!COMBO?.on || FILT >= 0 || getRace?.()?.on) return a;
    const o = comboCur, p = partyCur, lit = 1 - COMBO.dark, n = COMBO.neon * lit;
    Object.assign(p, a, PARTY, { sun: [...PARTY.sun, a.sun[2], a.sun[3], a.sun[4]], night: Math.max(a.night, PARTY.night) });
    lerpLook(o, a, p, COMBO.sky); o.bow = a.bow || 0; o.flash = a.flash || 0;   // el resto (lluvia, mojado, sol, suelo) sale de a: el agarre no cambia
    o.win = Math.max(a.win * lit, n); o.lamp = Math.max(a.lamp * lit, n * .9); o.neon = n; o.dark = COMBO.dark;
    o.bloom = Math.max(o.bloom, a.bloom + n * .12); o.sat = o.sat * (1 - .22 * COMBO.dark); o.lift *= lit;
    return o;
  }
  // estudio del modo foto: focos propios, los mismos a cualquier hora y con cualquier tiempo. Un filtro elegido a mano pone su color, no su oscuridad.
  // La noche, las farolas y el cielo siguen siendo los de src: el mundo escondido no se entera
  let STUDIO = false; const studioCur = {};
  function withStudio(a) {
    const g = FILT < 0 ? STUDIO_LOOK : a;
    return Object.assign(studioCur, a, STUDIO_LOOK, { sat: g.sat, con: g.con, lift: g.lift, bloom: Math.min(g.bloom, .1), sh: g.sh, hi: g.hi, inkA: g.inkA, inkW: g.inkW });
  }
  function setStudio(on) { if (STUDIO === on) return; STUDIO = on; flash = 0; flashEcho = 0; repaint(); }
  function applyLook(src) {
    const c = STUDIO ? withStudio(src) : withCombo(src);
    const u = post.uniforms, k = sky.material.uniforms;
    u.uSat.value = c.sat; u.uVig2.value = c.vig2; u.uCon.value = c.con; u.uLift.value = c.lift;
    u.uBloom.value = c.bloom; u.uInkA.value = c.inkA; u.uInkW.value = c.inkW;
    u.uWet.value = Math.max(c.wet, c.gloss || 0); u.uRain.value = c.rain; u.uHeat.value = c.fl[1];
    FLOOR.uFlW.value.fromArray(c.fl); FLOOR.uFlSun.value.fromArray(c.sunDir); u.uInkFar.value = c.inkFar;
    u.uSh.value.set(c.sh[0], c.sh[1], c.sh[2]); u.uHi.value.set(c.hi[0], c.hi[1], c.hi[2]);
    sun.color.setHex(c.sun[0]); sun.intensity = c.sun[1]; sun.position.set(c.sun[2], c.sun[3], c.sun[4]);
    rim.color.setHex(c.rim[0]); baseRimI = c.rim[1]; rim.intensity = baseRimI + flash * 1.15;
    hemi.color.setHex(c.hemi[0]); hemi.groundColor.setHex(c.hemi[1]); baseHemiI = c.hemi[2]; hemi.intensity = baseHemiI + flash * .55;
    scene.fog.color.setHex(c.fog[0]); scene.fog.near = c.fog[1]; scene.fog.far = c.fog[2];
    const gd = grad.image.data, g0 = c.grad[0] | 0, g1 = c.grad[1] | 0, g2 = c.grad[2] | 0;
    if (gd[0] !== g0 || gd[1] !== g1 || gd[2] !== g2) { gd[0] = g0; gd[1] = g1; gd[2] = g2; grad.needsUpdate = true; }
    k.uHor.value.set(c.sky[0][0], c.sky[0][1], c.sky[0][2]);
    k.uMid.value.set(c.sky[1][0], c.sky[1][1], c.sky[1][2]);
    k.uTop.value.set(c.sky[2][0], c.sky[2][1], c.sky[2][2]);
    k.uDisc.value.set(c.sky[3][0], c.sky[3][1], c.sky[3][2]);
    k.uGlow.value.set(c.sky[4][0], c.sky[4][1], c.sky[4][2]);
    k.uCityGlow.value.set(c.cityGlow[0], c.cityGlow[1], c.cityGlow[2]);
    k.uSun.value.set(c.sunDir[0], c.sunDir[1], c.sunDir[2]).normalize();
    k.uMoon.value.set(c.moonDir[0], c.moonDir[1], c.moonDir[2]).normalize();
    k.uNight.value = c.night;
    k.uCloud.value = c.cloud;
    k.uStorm.value = c.storm;
    k.uHaze.value = c.haze;
    k.uFogAmt.value = c.fogAmt;
    k.uFlash.value = flash; k.uBow.value = c.bow || 0;
    winV = c.win; if (WIN) WIN.visible = c.win > (WINK ? .03 : .35);
    WINK?.(Math.min(1, c.win * 1.15));   // las ventanas se encienden una a una
    if (LIGHTS) LIGHTS(c);
  }
  function setLook(i) {
    LOOK = i;
    flash = 0; flashEcho = 0;
    const entry = LOOKS[i][1];
    if (entry.dynamic) {
      evalCycle(dayT);
      applyLook(dynCur);
    } else {
      entry.flash = 0;
      applyLook(entry);
    }
    for (const el of document.querySelectorAll('[data-filt]')) el.textContent = 'FILTRO · ' + (FILT < 0 ? 'NATURAL' : LOOKS[i][0]);
  }
  const _bd = new THREE.Vector3();
  function tickSky(dt, now, allowCycle = true) {
    const tNow = Number.isFinite(now) ? now : performance.now() / 1000;
    const d = Number.isFinite(dt) ? Math.min(.1, Math.max(0, dt)) : 0;
    sky.material.uniforms.uTime.value = tNow;

    const isDyn = !!LOOKS[LOOK]?.[1]?.dynamic;
    let cycAdvanced = false;
    if (isDyn && allowCycle && daySpeed > 0 && d > 0) {
      dayT += (d * daySpeed) / DAY_DUR;
      if (dayT >= 1) {
        dayT %= 1;
        wxForce = null;
        rollWeather(false);
      }
      evalCycle(dayT);
      cycAdvanced = true;
    }

    const active = isDyn ? dynCur : LOOKS[LOOK][1];
    const stormOn = !STUDIO && active.storm > .55 && active.rain > .35;
    const prevFlash = flash;
    if (stormOn) {
      flashTimer -= d;
      if (flashTimer <= 0) {
        flash = .85 + Math.random() * .15;
        flashEcho = .11 + Math.random() * .09;
        flashTimer = 9 + Math.random() * 9;
        camera.getWorldDirection(_bd); sky.material.uniforms.uBolt.value.set(Math.atan2(_bd.z, _bd.x) + (Math.random() - .5) * 1.5, Math.random() * 90);   // el rayo cae a la vista
      }
      if (flashEcho > 0) {
        flashEcho -= d;
        if (flashEcho <= 0) flash = Math.max(flash, .55 + Math.random() * .35);
      }
    } else {
      flashEcho = 0;
      if (flashTimer < 3) flashTimer = 5 + Math.random() * 6;
    }
    if (flash > .001) flash = Math.max(0, flash - d * 2.85);
    else flash = 0;

    if (isDyn) {
      dynCur.flash = flash;
      if (cycAdvanced || flash !== prevFlash) applyLook(dynCur);
      else sky.material.uniforms.uFlash.value = flash;
    } else {
      sky.material.uniforms.uFlash.value = flash;
      rim.intensity = baseRimI + flash * 1.15;
      hemi.intensity = baseHemiI + flash * .55;
      if (flash !== prevFlash) {
        active.flash = flash;
        if (LIGHTS) LIGHTS(STUDIO ? withStudio(active) : withCombo(active));
      }
    }
  }
  const cycle = {
    get active() { return !!LOOKS[LOOK]?.[1]?.dynamic; },
    get time() { return dayT; },
    get phaseName() { return getPhaseName(); },
    get weather() { return getWeatherName(); },
    get flash() { return flash; },
    setTime(t) {
      if (!Number.isFinite(t)) return;
      dayT = ((t % 1) + 1) % 1;
      if (LOOKS[LOOK]?.[1]?.dynamic) { evalCycle(dayT); applyLook(dynCur); }
    },
    setWeather(w) {
      if (w == null || w === 'auto' || w === 'random') {
        wxForce = null; rollWeather(false);
      } else if (typeof w === 'object') {
        wxForce = null;
        if ('dawnFog' in w) wx.dawnFog = !!w.dawnFog;
        if ('midCalima' in w) wx.midCalima = !!w.midCalima;
        if ('dayRain' in w) wx.dayRain = !!w.dayRain;
        if ('nightRain' in w) wx.nightRain = !!w.nightRain;
      } else if (typeof w === 'string') {
        const s = w.toLowerCase().trim();
        if (s === 'clear' || s === 'despejado' || s === 'none') {
          wxForce = null; wx.dawnFog = wx.midCalima = wx.dayRain = wx.nightRain = false;
        } else if (s === 'fog' || s === 'niebla') {
          wxForce = 'fog'; wx.dawnFog = true;
        } else if (s === 'calima' || s === 'haze') {
          wxForce = 'calima'; wx.midCalima = true;
        } else if (s === 'rain' || s === 'lluvia' || s === 'storm' || s === 'tormenta') {
          wxForce = 'rain'; wx.nightRain = true;
        }
      }
      if (LOOKS[LOOK]?.[1]?.dynamic) { evalCycle(dayT); applyLook(dynCur); }
    },
    setSpeed(s) {
      if (Number.isFinite(s) && s >= 0) daySpeed = s;
    },
  };

  const repaint = () => applyLook(LOOKS[LOOK]?.[1]?.dynamic ? dynCur : LOOKS[LOOK][1]);
  const homeLook = () => { const R = getRace?.(); return R && R.on ? raceLook(R.def) : BASE; };
  const filtLook = () => FILT < 0 ? homeLook() : FILT;
  const resetFilt = () => { FILT = -1; };
  const nextFilt = (d = 1) => {   // d = -1: hacia atrás (modo creador, Mayús+Y)
    let n = FILT + d;
    if (n < -1) n = NLOOK - 1;
    while (n >= 0 && n < NLOOK && LOOKS[n][1].dynamic) n += d;
    FILT = n >= NLOOK || n < 0 ? -1 : n;
    setLook(filtLook());
    onFiltSfx?.();
  };
  const lookCtl = {
    get name() { return LOOKS[BASE][0]; },
    step(d) {
      BASE = (BASE + d + NLOOK) % NLOOK;
      try { localStorage.setItem('driftflip.lookName', LOOKS[BASE][0]); } catch {}
      setLook(homeLook());
    },
  };
  setLook(BASE);

  return {
    gl, scene, camera, post, target, quality, present, resize, toggleLines, IS_TOUCH, SUN_DIR, HORIZON,
    grad, BOX, HULL, RAILM, mat, glow, part, sky, sun, rim, hemi,
    LOOKS, NLOOK, DEF_LOOK, setLook, lookCtl, raceLook, homeLook, filtLook, nextFilt, resetFilt,
    filtName: () => FILT < 0 ? 'NATURAL' : LOOKS[FILT][0], setOut, setHD, setStudio,
    tickSky, cycle,
    setWin: (w, k = null) => { WIN = w; WINK = k; if (k) { k(Math.min(1, winV * 1.15)); w.visible = winV > .03; } },
    setCombo: c => { COMBO = c; }, repaint,
    setLights: fn => { LIGHTS = fn; },
    getLook: () => LOOK,
    getBase: () => BASE,
  };
}
