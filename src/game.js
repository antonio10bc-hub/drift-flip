// Drift Flip: conducción arcade voxel en una ciudad-skatepark (derrapes, trucos aéreos, half pipes y grind en barras).
import * as THREE from 'three';
import { makeCar, makeGarage, carSetup, smokeColor, sparkColor, flamePal } from './car.js';
import { makeAudio } from './audio.js';
import { buildRace, makeRivals, medalTimes, HW as RHW } from './race.js';
import { CIRCUITS as WORLD_CIRCUITS, CIRCUIT_BY_ID, TRACK } from './circuits.js';
import { buildCity, makeTraffic, onRoad, districtOf, DISTRICT_NAME, SOUTH_LIMIT, ringPath, pathAt, CELL, IN, CIRCUITS } from './city.js';
import { makeSelector, ISLANDS } from './selector.js';
import { bake } from './bake.js';
import { makeLocuras2 } from './locuras2.js';
import { Grid, Ring, boxAABB, surfAABB, railAABB, brkAABB } from './grid.js';
import { SEEDS, FIX } from './fixed.js';
THREE.ColorManagement.enabled = false;
// el mundo se genera siempre igual: mientras se construye (ciudad, enlaces, relleno, carteles, letras, circuito) Math.random usa una semilla fija
const RAND = Math.random, seeded = seed => { let a = seed | 0; const f = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.st = () => a; return f; };
Math.random = seeded(20261206);
// cada trozo del mundo (pieza, enlace, tramo de calle, bloque de decorado) arranca con su semilla guardada en src/fixed.js: así cambiar uno no mueve los demás
// (una clave nueva que aún no está en la tabla saca su semilla de su propio nombre)
const seedAt = key => { let h = SEEDS[key]; if (h === undefined) { h = 2166136261; for (const ch of key) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); } Math.random = seeded(h); };
const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
const angDiff = (a, b) => ((a - b + Math.PI) % TAU + TAU) % TAU - Math.PI;   // a - b en (-π, π]
const INK = 0x0f0f1b, RAIL = 0xf2c230;

// ---------- render retro (como Imperium: objetivo de baja resolución + post) ----------
const canvas = document.getElementById('c');
const gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
gl.setPixelRatio(1); gl.outputColorSpace = THREE.LinearSRGBColorSpace;
const target = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true });
target.depthTexture = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType);
const graded = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
// post a baja resolución (los efectos caen en la rejilla de píxel): contorno tinta por profundidad, brillo de neón, gradación,
// y, según el estilo (hora del día o tiempo), asfalto mojado con reflejos y lluvia
const V3 = (x, y, z) => ({ value: new THREE.Vector3(x, y, z) }), F = v => ({ value: v });
const post = new THREE.ShaderMaterial({
  uniforms: { tDiffuse: F(target.texture), tDepth: F(target.depthTexture), uTex: F(new THREE.Vector2(1, 1)), uNear: F(.3), uFar: F(2000), uInk: F(new THREE.Color(INK)),
    uSat: F(1.06), uVig: F(.28), uVig2: F(0), uCon: F(.18), uLift: F(0), uBloom: F(.07), uInkA: F(.85), uInkW: F(1),
    uTime: F(0), uWet: F(0), uRain: F(0), uInkFar: F(1), uSh: V3(.9, .92, 1.06), uHi: V3(1.03, 1.01, .98) },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse, tDepth; uniform vec2 uTex; uniform float uNear, uFar, uSat, uVig, uVig2; uniform vec3 uInk; varying vec2 vUv;
  uniform float uCon, uLift, uBloom, uInkA, uInkW, uTime, uWet, uRain, uInkFar; uniform vec3 uSh, uHi;
  float iz(vec2 o){ float z = texture2D(tDepth, vUv + o * uTex).r * 2. - 1.; return ((uFar + uNear) - z * (uFar - uNear)) / (2. * uFar * uNear); }   // 1/distancia: lineal en pantalla sobre planos
  vec3 hot(vec2 o){ vec3 c = texture2D(tDiffuse, vUv + o * uTex).rgb; float mx = max(c.r, max(c.g, c.b)), ch = mx - min(c.r, min(c.g, c.b));
    if (mx <= .55 || ch <= .25) return vec3(0.);
    float z = iz(o);
    return c * smoothstep(.55, .95, mx) * smoothstep(.25, .6, ch) * step(.0025, z) * (.4 + .6 * smoothstep(1. / 260., 1. / 90., z)); }   // el cielo (sin profundidad) no brilla; lo lejano brilla menos (si no, una barra fina se vuelve una franja)
  float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
  void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; vec2 P = gl_FragCoord.xy;
    // contorno: laplaciano de 1/z (cero en superficies planas, salta en siluetas y pliegues); solo en el lado cercano, se apaga con la distancia
    float w = iz(vec2(0.)), k = uInkW, lap = iz(vec2(k,0.)) + iz(vec2(-k,0.)) + iz(vec2(0.,k)) + iz(vec2(0.,-k)) - 4. * w;
    float e = smoothstep(.08, .18, -lap / w) * (1. - smoothstep(60. * uInkFar, 260. * uInkFar, 1. / w));
    if (uWet > 0.) {   // asfalto mojado: las luces de arriba se reflejan alargadas hacia abajo, solo en superficies horizontales
      float gy = iz(vec2(0., 1.)) - iz(vec2(0., -1.)), fl = smoothstep(.004, .012, -gy / w) * step(.0025, w) * (1. - smoothstep(.2, .5, dot(c, vec3(.299,.587,.114))));
      if (fl > .001) {
        vec3 r = vec3(0.); for (int i = 1; i <= 12; i++) { vec3 s = texture2D(tDiffuse, vUv + vec2((h(vec2(float(i), P.y)) - .5) * 1.5, float(i) * 2.5) * uTex).rgb;
          r += s * smoothstep(.5, .9, max(s.r, max(s.g, s.b))) * (1. - float(i) / 13.); }
        c += r * .16 * uWet * fl + vec3(.02, .03, .05) * uWet * fl; } }
    // brillo solo en colores vivos y luminosos (barras, neones, turbo); el blanco y el gris no brillan.
    // Halo pegado a la luz y sin huecos (muestras a 1 y 2 píxeles, nada suelto más lejos: eso hacía copias fantasma, como ver con miopía);
    // no se suma encima de la propia luz, que conserva su forma y su color en vez de quemarse a blanco
    vec3 s0 = hot(vec2(0.)); float self = smoothstep(0., .35, max(s0.r, max(s0.g, s0.b)));
    if (uBloom > .001) {
      vec3 b = (hot(vec2(1.,0.)) + hot(vec2(-1.,0.)) + hot(vec2(0.,1.)) + hot(vec2(0.,-1.))) * .5 + (hot(vec2(1.,1.)) + hot(vec2(-1.,1.)) + hot(vec2(1.,-1.)) + hot(vec2(-1.,-1.))) * .3
        + (hot(vec2(2.,0.)) + hot(vec2(-2.,0.)) + hot(vec2(0.,2.)) + hot(vec2(0.,-2.))) * .2;
      if (uBloom > .1) b += (hot(vec2(2.,1.)) + hot(vec2(-2.,1.)) + hot(vec2(2.,-1.)) + hot(vec2(-2.,-1.)) + hot(vec2(1.,2.)) + hot(vec2(-1.,2.)) + hot(vec2(1.,-2.)) + hot(vec2(-1.,-2.))) * .12;
      c = c + b * uBloom * (1. - .8 * self);
    }
    float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, max(uSat, self));   // las luces de color no se apagan con estilos desaturados (niebla, lluvia)
    c = clamp(c, 0., 1.); c = mix(c, c * c * (3. - 2. * c), uCon);
    c *= mix(uSh, uHi, smoothstep(.15, .8, l));   // sombras frías, luces cálidas
    c = uLift + c * (1. - uLift);
    c = mix(c, uInk, e * uInkA);
    if (uRain > 0.) { float col = floor((P.x + P.y * .22) / 3.), s = h(vec2(col, floor((P.y + uTime * 520. + h(vec2(col, 7.)) * 900.) / 16.)));   // lluvia: trazos finos inclinados
      c = mix(c, vec3(.72, .8, .92), step(.988, s) * .35 * uRain); }
    vec2 d = vUv - .5; c *= 1. - (uVig + uVig2) * smoothstep(.28, .75, dot(d, d) * 2.2); gl_FragColor = vec4(clamp(c, 0., 1.), 1.); }`,
  depthTest: false, depthWrite: false });
const blit = new THREE.MeshBasicMaterial({ map: graded.texture, depthTest: false, depthWrite: false });
const postScene = new THREE.Scene(), postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post); quad.frustumCulled = false; postScene.add(quad);
function present() {
  skFlush(); post.uniforms.uTime.value = performance.now() / 1000;
  gl.setRenderTarget(target); gl.render(scene, camera);
  quad.material = post; gl.setRenderTarget(graded); gl.render(postScene, postCam);
  quad.material = blit; gl.setRenderTarget(null); gl.render(postScene, postCam);
}
const IS_TOUCH = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
let LINES = IS_TOUCH ? 480 : 720;
const SUN_DIR = new THREE.Vector3(-.45, .38, .8).normalize();
const HORIZON = new THREE.Color(0xbfe6f4);
const scene = new THREE.Scene(); scene.fog = new THREE.Fog(HORIZON, 150, 700);
const camera = new THREE.PerspectiveCamera(62, 1, .3, 2000);
function resize() {
  const w = innerWidth, h = innerHeight; gl.setSize(w, h, false);
  const th = Math.min(LINES, h), tw = Math.round(th * w / h); target.setSize(tw, th); graded.setSize(tw, th); post.uniforms.uTex.value.set(1 / tw, 1 / th);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
const sun = new THREE.DirectionalLight(0xfff6e8, 2.2); sun.position.set(-60, 120, 80);
const rim = new THREE.DirectionalLight(0x9ab8ff, .45); rim.position.set(70, 40, -90);   // contraluz frío: separa coche y edificios del fondo
const hemi = new THREE.HemisphereLight(0xe6eeff, 0x5a4aa8, 1.25);
scene.add(sun, rim, hemi);

// ---------- materiales ----------
const grad = new THREE.DataTexture(new Uint8Array([120, 195, 255]), 3, 1, THREE.RedFormat);
grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;
const BOX = new THREE.BoxGeometry(1, 1, 1);
const HULL = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
const mats = new Map();
const mat = (c, fog = true) => { const k = c + '|' + fog; let m = mats.get(k); if (!m) mats.set(k, m = new THREE.MeshToonMaterial({ color: c, gradientMap: grad, fog })); return m; };
const RAILM = new THREE.MeshToonMaterial({ color: RAIL, gradientMap: grad, fog: false });   // barras sin niebla: se distinguen de lejos (brillo sutil)
const glowCache = new Map(); const glow = c => { let m = glowCache.get(c); if (!m) glowCache.set(c, m = new THREE.MeshBasicMaterial({ color: c })); return m; };
function part(g, w, h, d, c, x, y, z, hull = true, m) {
  const o = new THREE.Mesh(BOX, m || mat(c)); o.scale.set(w, h, d); o.position.set(x, y, z); g.add(o);
  if (hull) { const e = new THREE.Mesh(BOX, HULL); e.scale.set(w + .09, h + .09, d + .09); e.position.copy(o.position); g.add(e); }
  return o;
}

// ---------- cielo: degradado por bandas, sol y nubes voxel ----------
const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uSun: { value: SUN_DIR.clone() }, uHor: V3(.75, .9, .96), uMid: V3(.35, .72, .94), uTop: V3(.11, .31, .77), uDisc: V3(1, .96, .8), uGlow: V3(1, .85, .5) },
  vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
  fragmentShader: `uniform vec3 uSun, uHor, uMid, uTop, uDisc, uGlow; varying vec3 vD;
  void main(){ float t = clamp(vD.y, 0., 1.); t = floor(pow(t, .55) * 9.) / 9.;
    vec3 c = t < .5 ? mix(uHor, uMid, t * 2.) : mix(uMid, uTop, (t - .5) * 2.);
    float s = dot(normalize(vD), uSun);
    c = mix(c, uDisc, step(.9975, s)) + uGlow * floor(smoothstep(.95, .998, s) * 4.) / 4. * .25;
    if (vD.y < 0.) c = uHor; gl_FragColor = vec4(c, 1.); }` }));
scene.add(sky);

// ---------- estilo: horas del día y tiempo atmosférico; pastel de mañana por defecto. Se elige en el taller (fila ESTILO) y como filtro en foto/repetición (T o botón) ----------
const LOOK0 = { sat: 1.06, vig2: 0, con: .18, lift: 0, bloom: .07, inkA: .85, inkW: 1, sh: [.9, .92, 1.06], hi: [1.03, 1.01, .98], wet: 0, rain: 0, inkFar: 1, win: 0,
  sun: [0xfff6e8, 2.2, -60, 120, 80], rim: [0x9ab8ff, .45], hemi: [0xe6eeff, 0x5a4aa8, 1.25], fog: [0xbfe6f4, 150, 700], grad: [120, 195, 255],
  sky: [[.75, .9, .96], [.35, .72, .94], [.11, .31, .77], [1, .96, .8], [1, .85, .5]], sunDir: [-.45, .38, .8],
  head: [0xfff0d0, 0], lamp: 0 };   // head: faros del coche [color, intensidad del haz] (0 = apagados, de día) · lamp: farolas 0 apagadas … 1 encendidas con charco de luz
const skyOf = (h, m, t, s) => [h, m, t, s, s];
const LOOKS = [
  ['ACTUAL', {}],   // referencia: día despejado
  ['PASTEL DE MAÑANA', { grad: [160, 210, 255], hemi: [0xfff0f6, 0x9a8ad0, 1.6], sun: [0xfff0e0, 1.8, -60, 120, 80], lift: .08, sat: .85, con: 0, sh: [.98, .96, 1.06], hi: [1.04, 1, 1], inkA: .55,
    fog: [0xf4e2ec, 90, 520], sky: skyOf([.96, .88, .92], [.72, .8, .96], [.5, .62, .92], [1, .95, .85]) }],
  ['MEDIODÍA DURO', { grad: [95, 95, 255], sun: [0xfffaf0, 2.6, 10, 220, 25], sunDir: [-.1, .95, .25], sh: [.74, .84, 1.26], hi: [1.04, 1.02, .97], hemi: [0xdde8ff, 0x2a3a90, .9], rim: [0x9ab8ff, .2],
    inkW: 2, inkA: 1, con: .28, sat: 1.1, sky: skyOf([.8, .92, 1], [.4, .7, 1], [.12, .35, .9], [1, 1, .95]) }],
  ['CALIMA', { sun: [0xfffaf0, 3.0, -20, 200, 30], sunDir: [-.15, .85, .3], hemi: [0xfff0dc, 0xc08a50, 1.1], rim: [0xffd8a0, .3], fog: [0xd8b888, 110, 560], sat: .95, con: .15, lift: .04,
    sh: [1.02, .95, .88], hi: [1.06, 1.02, .94], bloom: .08, grad: [150, 215, 255], sky: skyOf([.9, .8, .62], [.86, .84, .76], [.6, .68, .78], [1, 1, .96]) }],
  ['NIEBLA ESPESA', { fog: [0xb8bcc0, 14, 175], head: [0xfff2c0, 1.6], lamp: .8, sat: .62, con: .08, lift: .06, bloom: .2, inkA: .4, inkFar: .3, rim: [0xffffff, .1], sun: [0xf0f0f0, 1.0, -60, 120, 80], hemi: [0xdde0e4, 0x8a8c90, 1.6],
    sh: [1, 1, 1.02], hi: [1, 1, 1], sky: skyOf([.72, .74, .75], [.72, .74, .75], [.66, .68, .7], [.78, .79, .8]) }],
  ['GOLDEN HOUR', { sun: [0xffb070, 2.6, -140, 35, 40], rim: [0x8a70ff, .9], hemi: [0xffd8b0, 0x7a4a98, 1.15], fog: [0xf0b890, 120, 600], head: [0xffeccc, .7], lamp: .45, sh: [.88, .84, 1.08], hi: [1.08, 1.0, .9], sat: 1.12, bloom: .12,
    sky: skyOf([.98, .72, .52], [.82, .62, .72], [.32, .3, .62], [1, .78, .45]), sunDir: [-.85, .12, .5] }],
  ['HORA AZUL', { sun: [0x7080e0, 1.1, -140, 30, 40], rim: [0xff7050, .65], hemi: [0x7080d8, 0x2a2468, 1.55], fog: [0x2a3270, 100, 560], sat: 1.12, con: .28, lift: .03, bloom: .35, win: 1, sh: [.82, .88, 1.2], hi: [1.08, 1, .95],
    head: [0xf4f2ff, 2.2], lamp: 1,
    sky: skyOf([.38, .36, .7], [.16, .18, .5], [.04, .05, .22], [.9, .8, .9]), sunDir: [-.85, .04, .5] }],
  ['NOCHE NEÓN', { sun: [0x8a80d0, .8, 60, 120, -40], rim: [0xff40c0, .8], hemi: [0x6a6aa8, 0x2c2448, 1.6], fog: [0x1c1a34, 80, 520], head: [0xe8eeff, 2.5], lamp: 1, lift: .02, sat: 1.25, bloom: .45, con: .2, sh: [.86, .85, 1.1], hi: [1.08, 1, .96], vig2: .17, win: 1,
    sky: skyOf([.16, .13, .26], [.06, .05, .15], [.01, .01, .05], [.9, .92, 1]), sunDir: [.3, .5, -.8] }],   // menos azul: ventanas encendidas y luces cálidas
  ['NOCTURNO LLUVIA', { sun: [0x8090c0, .7, 60, 120, -40], rim: [0xffb060, .7], hemi: [0x5a6c90, 0x242838, 1.55], fog: [0x2a3646, 70, 440], head: [0xffe8c0, 2.5], lamp: 1, lift: .02, sat: .95, con: .22, bloom: .4, wet: 1, rain: 1, win: 1,
    sh: [.8, .88, 1.12], hi: [1.1, 1, .88], vig2: .12, sky: skyOf([.22, .28, .36], [.12, .16, .22], [.04, .05, .08], [.5, .55, .6]), sunDir: [.3, .5, -.8] }],
].map(([n, o]) => [n, { ...LOOK0, ...o }]);
const NLOOK = LOOKS.length;   // los que se eligen en ajustes y como filtro; los circuitos usan estos mismos con su ajuste (def.tune), añadido al final
const DEF_LOOK = LOOKS.findIndex(l => l[0] === 'PASTEL DE MAÑANA');   // estilo de juego por defecto
// estilo de juego elegido en el taller (se guarda por nombre; un estilo que ya no existe vuelve al de por defecto); FILT: filtro de foto/repetición
const OLD_NAMES = { PASTEL: 'PASTEL DE MAÑANA', 'CLÁSICO': 'ACTUAL' }, OLD_IDX = ['PASTEL', 'CLÁSICO', 'GOUACHE', 'GOLDEN HOUR', 'SYNTHWAVE', 'NOCHE NEÓN', 'MANGA', 'RISO'];
let LOOK = DEF_LOOK, BASE = DEF_LOOK, WIN = null, LIGHTS = null;   // LIGHTS: aplica faros/pilotos/farolas del estilo (se asigna al crear el coche)   // WIN: ventanas encendidas de la ciudad (se asigna al construirla)
try { let n = localStorage.getItem('driftflip.lookName'); if (!n && localStorage.getItem('driftflip.look') !== null) n = OLD_IDX[+localStorage.getItem('driftflip.look')];
  n = OLD_NAMES[n] || n; const i = LOOKS.findIndex(l => l[0] === n); if (i >= 0 && i < NLOOK) BASE = i; } catch {}
let FILT = -1;   // -1: la luz de casa (la del circuito en carrera, tu estilo en la ciudad); 0…NLOOK-1: un estilo como filtro
// estilo de un circuito: el de la ciudad que nombra (look) con su ajuste (tune) encima; se añade una vez al final de LOOKS (fuera del ciclo de filtros)
const raceLook = def => { const b = LOOKS.findIndex(l => l[0] === def.look); if (b < 0) return BASE; if (!def.tune) return b;
  if (def._li == null) { def._li = LOOKS.length; LOOKS.push([def.look, { ...LOOKS[b][1], ...def.tune }]); } return def._li; };
function setLook(i) {
  LOOK = i; const c = LOOKS[i][1], u = post.uniforms, k = sky.material.uniforms;
  for (const [n, v] of [['Sat', c.sat], ['Vig2', c.vig2], ['Con', c.con], ['Lift', c.lift], ['Bloom', c.bloom], ['InkA', c.inkA], ['InkW', c.inkW],
    ['Wet', c.wet], ['Rain', c.rain], ['InkFar', c.inkFar]]) u['u' + n].value = v;
  u.uSh.value.set(...c.sh); u.uHi.value.set(...c.hi);
  sun.color.setHex(c.sun[0]); sun.intensity = c.sun[1]; sun.position.set(c.sun[2], c.sun[3], c.sun[4]); rim.color.setHex(c.rim[0]); rim.intensity = c.rim[1];
  hemi.color.setHex(c.hemi[0]); hemi.groundColor.setHex(c.hemi[1]); hemi.intensity = c.hemi[2];
  scene.fog.color.setHex(c.fog[0]); scene.fog.near = c.fog[1]; scene.fog.far = c.fog[2];
  grad.image.data.set(c.grad); grad.needsUpdate = true;
  ['uHor', 'uMid', 'uTop', 'uDisc', 'uGlow'].forEach((n, j) => k[n].value.set(...c.sky[j])); k.uSun.value.set(...c.sunDir).normalize();
  if (WIN) WIN.visible = !!c.win;
  if (LIGHTS) LIGHTS(c);
  for (const el of document.querySelectorAll('[data-filt]')) el.textContent = 'FILTRO · ' + (FILT < 0 ? 'NATURAL' : LOOKS[i][0]);
}
// luz de casa: en carrera la del circuito (con su clima: lluvia, niebla, neón…), fuera tu estilo. Foto y repetición empiezan siempre con ella; T pasa filtros y vuelve a NATURAL
const homeLook = () => RACE.on ? raceLook(RACE.def) : BASE, filtLook = () => FILT < 0 ? homeLook() : FILT;
const nextFilt = () => { FILT = FILT + 1 >= NLOOK ? -1 : FILT + 1; setLook(filtLook()); AU.sfx('ui', 'click'); };
setLook(BASE);
const lookCtl = { get name() { return LOOKS[BASE][0]; }, step(d) { BASE = (BASE + d + NLOOK) % NLOOK; try { localStorage.setItem('driftflip.lookName', LOOKS[BASE][0]); } catch {} setLook(homeLook()); } };

// ---------- suelo ----------
const TN = 32, td = new Uint8Array(TN * TN * 4);
for (let y = 0; y < TN; y++) for (let x = 0; x < TN; x++) {
  const tile = ((x >> 3) * 7 + (y >> 3) * 13) % 5, seam = (x & 7) === 0 || (y & 7) === 0;
  let v = 138 + tile * 4 + (Math.random() * 6 | 0); if (seam) v -= 18;
  const i = (y * TN + x) * 4; td[i] = v; td[i + 1] = v; td[i + 2] = v + 8; td[i + 3] = 255;
}
const gtex = new THREE.DataTexture(td, TN, TN); gtex.wrapS = gtex.wrapT = THREE.RepeatWrapping;
gtex.magFilter = THREE.NearestFilter; gtex.minFilter = THREE.NearestMipmapNearestFilter; gtex.generateMipmaps = true; gtex.repeat.set(70, 70); gtex.needsUpdate = true;
const ground = new THREE.Mesh(new THREE.PlaneGeometry(2240, 2240), new THREE.MeshToonMaterial({ map: gtex, gradientMap: grad }));
ground.rotation.x = -Math.PI / 2; scene.add(ground);
let world = new THREE.Group(); scene.add(world);
const cityWorld = world;

// ---------- piezas del parque: todo se reduce a altura del suelo + muros + barras ----------
const boxes = [], surfs = [], rails = [];
// rejillas espaciales sobre esas listas (src/grid.js): se indexan al terminar de construir y al cambiar de escena
const GB = new Grid(boxes, boxAABB), GS = new Grid(surfs, surfAABB), GR_ = new Grid(rails, railAABB);
const reindex = () => { GB.reindex(); GS.reindex(); GR_.reindex(); }, unindex = () => { GB.invalidate(); GS.invalidate(); GR_.invalidate(); };
const qB = [], qS = [], qR = [], qB2 = [], qS2 = [], qR2 = [], qB3 = [];   // resultados reutilizados (uno por sitio de consulta: no se pisan)
// floor: se puede subir encima (plataformas); si no, solo cuenta como suelo si es bajo (bordillos)
function block(x, z, w, d, h, c = 0x9a9aa4, hull = true, floor = false) { boxes.push({ x, z, hw: w / 2, hd: d / 2, h, floor }); return part(world, w, h, d, c, x, h / 2, z, hull); }
function platform(x, z, w, d, h) {
  block(x, z, w, d, h, 0x9c9ca8, true, true);
  part(world, w - .4, .06, d - .4, 0xbcbcc6, x, h + .03, z, false);
  part(world, w + .1, .3, d + .1, RAIL, x, h - .15, z, false);   // borde pintado
}
function surfGroup(s) { const g = new THREE.Group(); g.position.set(s.x, 0, s.z); g.rotation.y = s.yaw; world.add(g); return g; }
// rampa: sube linealmente a lo largo de u desde la altura base b (sirve de salto o para subir de nivel)
function kicker(x, z, yaw, w, L, H, b = 0, lip = true) {
  const s = { k: 'k', x, z, yaw, w, L, H, b, end: L, s: Math.sin(yaw), c: Math.cos(yaw) }; surfs.push(s);
  const g = surfGroup(s), n = Math.max(10, Math.round(L / 1.2));
  for (let i = 0; i < n; i++) { const h = b + (i + .6) / n * H; part(g, w, h, L / n, i % 2 ? 0xa8a8b2 : 0xb4b4be, 0, h / 2, (i + .5) * L / n); }
  if (lip) part(g, w + .2, .22, .3, RAIL, 0, b + H, L - .15, false, RAILM);
}
const slope = (x, z, yaw, w, L, H, b = 0) => kicker(x, z, yaw, w, L, H, b, false);
// tiñe la última pieza añadida al mundo (rampa, cuarto de tubo) con el color del circuito; los labios amarillos se quedan
function tint(c) { const g = world.children.at(-1); if (!g) return; const c2 = new THREE.Color(c).multiplyScalar(.92).getHex(); let k = 0; g.traverse(o => { if (o.isMesh && o.material !== RAILM && o.material !== HULL && o.material.isMeshToonMaterial) o.material = mat(k++ % 2 ? c : c2); }); }
// cuarto de tubo: curva circular de radio R casi hasta la vertical, con plataforma detrás
const qpH = (R, u) => R - Math.sqrt(R * R - u * u);
function qp(x, z, yaw, w, R) {
  const dm = R * .96, Hc = qpH(R, dm), s = { k: 'q', x, z, yaw, w, R, dm, Hc, end: dm + 3, s: Math.sin(yaw), c: Math.cos(yaw) }; surfs.push(s);
  const g = surfGroup(s), n = 16;
  for (let i = 0; i < n; i++) { const u0 = i * dm / n, u1 = (i + 1) * dm / n, h = qpH(R, (u0 + u1) / 2) + .05; part(g, w, h, u1 - u0, i % 2 ? 0xa4a4b0 : 0xb0b0bc, 0, h / 2, (u0 + u1) / 2); }
  part(g, w, Hc, 3, 0x8e8e9a, 0, Hc / 2, dm + 1.5);
  part(g, w + .1, .32, .32, 0xd8dce6, 0, Hc + .1, dm + .1);
}
const halfpipe = (x, z, alongX, w, flat, R) => alongX ? (qp(x + flat / 2, z, Math.PI / 2, w, R), qp(x - flat / 2, z, -Math.PI / 2, w, R)) : (qp(x, z + flat / 2, 0, w, R), qp(x, z - flat / 2, Math.PI, w, R));
// barras de grind: polilíneas [x, z, h] (rectas, curvas, en pendiente o cerradas en aro)
function railPath(pts, closed = false, np = false) { rails.push(railGeo(pts, closed, np)); }   // np: cable sin postes
function railGeo(pts, closed = false, np = false) {
  if (closed) pts = [...pts, pts[0]];
  const segs = []; let s0 = 0, minx = 1e9, maxx = -1e9, minz = 1e9, maxz = -1e9;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az, ah] = pts[i], [bx, bz, bh] = pts[i + 1], len = Math.hypot(bx - ax, bz - az); if (len < .01) continue;
    segs.push({ ax, az, ah, dx: (bx - ax) / len, dz: (bz - az) / len, dh: (bh - ah) / len, len, s0 }); s0 += len;
    minx = Math.min(minx, ax, bx); maxx = Math.max(maxx, ax, bx); minz = Math.min(minz, az, bz); maxz = Math.max(maxz, az, bz);
  }
  return { segs, len: s0, closed, np, minx: minx - 3.5, maxx: maxx + 3.5, minz: minz - 3.5, maxz: maxz + 3.5 };
}
// entradas y salidas a ras del suelo: si un extremo queda entre 0,2 y 2,2 m por encima de lo que hay debajo (suelo, cubierta de barco,
// tejado...), baja hasta casi tocarlo en los últimos 3,5 m; así llegar de frente nunca es chocar con la punta de la barra
function taperRail(r) {
  if (r.own || r.closed || r.moving || r.sky) return;
  const pts = r.segs.map(g => [g.ax, g.az, g.ah]), e = r.segs.at(-1); pts.push([e.ax + e.dx * e.len, e.az + e.dz * e.len, e.ah + e.dh * e.len]);
  let changed = false;
  for (const end of [0, 1]) {
    const P = end ? pts : pts.slice().reverse(), [x, z, h] = P[P.length - 1], gh = groundH(x, z, h);
    if (h - gh <= .2 || h - gh > 2.2) continue;
    const [px, pz] = P[P.length - 2], d = Math.hypot(x - px, z - pz);
    if (d > 4.5) { const k = 3.5 / d; P.splice(P.length - 1, 0, [x + (px - x) * k, z + (pz - z) * k, h]); }
    P[P.length - 1] = [x, z, gh + .12]; changed = true;
    if (end) pts.splice(0, pts.length, ...P); else pts.splice(0, pts.length, ...P.reverse());
  }
  if (changed) Object.assign(r, railGeo(pts, false, r.np));
}
const rail = (ax, az, bx, bz, h = 1, h2 = h) => railPath([[ax, az, h], [bx, bz, h2]]);
const arcPts = (cx, cz, r, a0, a1, h0, h1 = h0, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = a0 + (a1 - a0) * t; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r, h0 + (h1 - h0) * t]; });
function railAt(r, s) {   // punto, tangente horizontal y pendiente en la longitud s
  if (r.closed) s = ((s % r.len) + r.len) % r.len;
  let g = r.segs[0]; for (const q of r.segs) { if (s >= q.s0) g = q; else break; }
  const t = clamp(s - g.s0, 0, g.len); return { x: g.ax + g.dx * t, z: g.az + g.dz * t, h: g.ah + g.dh * t, dx: g.dx, dz: g.dz, dh: g.dh };
}
function railNear(r, x, z) {
  if (x < r.minx || x > r.maxx || z < r.minz || z > r.maxz) return null;
  let best = null;
  for (const g of r.segs) {
    const t = clamp((x - g.ax) * g.dx + (z - g.az) * g.dz, 0, g.len), px = g.ax + g.dx * t, pz = g.az + g.dz * t, d = Math.hypot(x - px, z - pz);
    if (!best || d < best.d) best = { d, s: g.s0 + t, x: px, z: pz, h: g.ah + g.dh * t };
  }
  return best;
}
function buildRails() {   // se construyen al final para que los postes bajen hasta el suelo real
  for (const r of rails) {
    taperRail(r);
    if (r.own) continue;   // la barra infinita y las del jefe se dibujan aparte
    for (const g of r.segs) {
      const o = new THREE.Group(); o.position.set(g.ax + g.dx * g.len / 2, g.ah + g.dh * g.len / 2, g.az + g.dz * g.len / 2);
      o.rotation.order = 'YXZ'; o.rotation.set(-Math.atan(g.dh), Math.atan2(g.dx, g.dz), 0); world.add(o);
      part(o, .26, .26, g.len * Math.sqrt(1 + g.dh * g.dh) + .12, RAIL, 0, 0, 0, true, RAILM);
    }
    for (let s = .3; s < r.len; s += 4) {
      const p = railAt(r, s), gh = groundH(p.x, p.z, p.h), ph = p.h - gh;
      const hd = r.hub ? Math.hypot(p.x - r.hub.x, p.z - r.hub.z) : 1e9;
      if (hd < r.hub?.r) {   // barra pegada a una torre: ménsula horizontal hasta la fachada (los postes al suelo harían una jaula que tapa la barra)
        const L = hd - r.hub.hw, br = new THREE.Group(); br.position.set(p.x, p.h - .25, p.z); br.rotation.y = Math.atan2(r.hub.x - p.x, r.hub.z - p.z); world.add(br);
        part(br, .2, .2, L, 0x4a4a56, 0, 0, L / 2);
      } else if (ph > .15 && !r.np && !(r.hub && (Math.round((s - .3) / 4) % 3 || hd < r.hub.r + 6)) && !(world === cityWorld && onRoad(p.x, p.z))) part(world, .16, ph, .16, 0x4a4a56, p.x, gh + ph / 2, p.z);
      const st = new THREE.Group(); st.position.set(p.x, p.h + .01, p.z); st.rotation.order = 'YXZ'; st.rotation.set(-Math.atan(p.dh), Math.atan2(p.dx, p.dz), 0); world.add(st);
      part(st, .28, .27, .5, 0x2a2a36, 0, 0, 2, false);   // franjas negras de aviso
    }
  }
}
function surfLocal(s, x, z) { const dx = x - s.x, dz = z - s.z; return [dx * s.s + dz * s.c, dx * s.c - dz * s.s]; }
const surfIn = (s, u, v) => u >= 0 && u <= s.end && Math.abs(v) <= s.w / 2;
const surfH = (s, u) => s.k === 'k' ? s.b + s.H * u / s.L : u <= s.dm ? qpH(s.R, u) : s.Hc;
// y: altura de quien pregunta. Las losas (cajas con .y0: alas, fuselajes, calzada elevada, tejados) solo son suelo si estás a su altura o encima; por debajo se pasa
function groundH(x, z, y = Infinity) {
  let h = 0;
  for (const b of GB.near(x, z, qB)) if ((b.floor || b.top || b.h < 3) && Math.abs(x - b.x) <= b.hw && Math.abs(z - b.z) <= b.hd && b.h > h && !(b.y0 && y < b.h - 1.2)) h = b.h;
  for (const s of GS.near(x, z, qS)) { const dx = x - s.x, dz = z - s.z, u = dx * s.s + dz * s.c, v = dx * s.c - dz * s.s; if (surfIn(s, u, v)) { const k = surfH(s, u); if (k > h && !(s.hang && y < k - 1.2)) h = k; } }
  return h;
}
function gradH(x, z, y) { const e = .35; return [(groundH(x + e, z, y) - groundH(x - e, z, y)) / (2 * e), (groundH(x, z + e, y) - groundH(x, z - e, y)) / (2 * e)]; }

// ---------- el mapa: cuadrícula de 7×7 celdas de 80 m (piezas y circuitos en src/city.js) ----------
const WORLD = 272;
// barra infinita: anillo amarillo en el cielo sobre la calle exterior, siempre visible (sin niebla); se sube por las barras-ascensor
const RING = (() => {
  const h = 200, R = 24, pts = [];
  for (const [cx, cz, a0] of [[h - R, h - R, 0], [-(h - R), h - R, Math.PI / 2], [-(h - R), -(h - R), Math.PI], [h - R, -(h - R), Math.PI * 1.5]])
    for (let k = 0; k <= 8; k++) { const a = a0 + k / 8 * Math.PI / 2; pts.push([cx + Math.cos(a) * R, cz + Math.sin(a) * R]); }
  let L = 0; const ls = pts.map((p, i) => (i && (L += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1])), L)); L += Math.hypot(pts[0][0] - pts.at(-1)[0], pts[0][1] - pts.at(-1)[1]);
  railPath(pts.map((p, i) => [p[0], p[1], 34 + 2.5 * Math.sin(ls[i] / L * TAU * 6)]), true, true);
  const r = rails.at(-1); r.own = r.sky = true; return r;
})();
// muros del límite: invisibles salvo cerca del coche, donde aparece una rejilla holográfica de vóxeles (cian, rosa al chocar)
let HOLO_M = null;   // material de la valla holográfica (también la de los circuitos)
const BWALL = (() => {
  const u = { uCar: { value: new THREE.Vector3() }, uT: { value: 0 }, uHit: { value: 0 } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uCar; uniform float uT, uHit; varying vec3 vW;
      float hs(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){
        float d = distance(vW, uCar), a = 1. - smoothstep(5., 34. + uHit * 20., d); if (a <= 0.) discard;
        vec2 uv = vec2(vW.x + vW.z, vW.y) / 2.; vec2 c = floor(uv), f = fract(uv);
        float e = step(.88, max(f.x, f.y)), fill = step(hs(c + floor(uT * 5.)), a * .7) * .3, scan = step(.92, fract(vW.y * .08 - uT * .6)) * .35;
        float k = smoothstep(14., 4., d), al = a * (e * .85 + fill + scan) + uHit * a * .4;
        gl_FragColor = vec4(mix(vec3(.54, .85, .94), vec3(.85, .23, .29), max(k * .6, uHit)), clamp(al, 0., .9)); }` });
  const g = new THREE.Group(), H = 260, z0 = -470, zL = WORLD - z0;
  for (const [w, x, z, ry] of [[zL, WORLD, (WORLD + z0) / 2, Math.PI / 2], [zL, -WORLD, (WORLD + z0) / 2, Math.PI / 2], [WORLD * 2, 0, WORLD, 0], [WORLD * 2, 0, z0, 0]]) {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, H), m); o.position.set(x, H / 2 - 2, z); o.rotation.y = ry; o.renderOrder = 10; o.frustumCulled = false; g.add(o); }
  scene.add(g); HOLO_M = m; return u;
})();
const CITY = buildCity({ world, scene, boxes, surfs, rails, grad, railPath, arcPts, ring: RING, railNear, seedAt }); seedAt('g:city'); WIN = CITY.win;
// rayas de calle discontinuas (pintura en el suelo de las calles)
const dashes = []; for (const c of [-200, -120, -40, 40, 120, 200]) for (let t = -268; t < 268; t += 7) { dashes.push([c, t, 0]); dashes.push([t, c, 1]); }
const dashM = new THREE.InstancedMesh(BOX, mat(0xe8dca0), dashes.length);
{ const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
  dashes.forEach(([a, b, k], i) => { p.set(a, .02, b); q.setFromEuler(new THREE.Euler(0, k ? Math.PI / 2 : 0, 0)); s.set(.35, .04, 3); dashM.setMatrixAt(i, m.compose(p, q, s)); }); }
world.add(dashM);
// carreteras asfaltadas por donde va el tráfico (negras, con líneas blancas): anillo exterior de doble sentido y anillo interior de un sentido
for (const [hc, R, W, two] of [[203, 13, 14, true], [113, 9, 8, false]]) {
  const strip = (h, r, w, y, c, dash) => { const P = ringPath(h, 1, r); if (!dash) for (const g of P.segs) part(world, w, .02, g.len + .3, c, g.ax + g.dx * g.len / 2, y, g.az + g.dz * g.len / 2, false).rotation.y = Math.atan2(g.dx, g.dz);
    else for (let s0 = 0; s0 < P.len; s0 += 6) { const q = pathAt(P, s0); part(world, w, .02, 3, c, q.x, y, q.z, false).rotation.y = q.yaw; } };
  strip(hc, R, W, .05, 0x2a2c33);                                                            // asfalto (tapa las rayas amarillas de la calle)
  for (const k of [-1, 1]) strip(hc + k * (W / 2 - .5), R + k * (W / 2 - .5), .25, .065, 0xf4f4f0);   // bordes
  if (two) strip(hc, R, .25, .065, 0xf4f4f0, true);                                            // línea central discontinua
}
buildRails();
// silueta lejana
for (let i = 0; i < 90; i++) {
  const a = i / 90 * TAU + rnd(-.03, .03), r = rnd(420, 540); if (Math.sin(a) < -.45) continue;   // al sur está el mar del puerto
  const w = rnd(18, 40), h = rnd(40, 130), v = rnd(.68, .8);
  const b = part(world, w, h, rnd(18, 40), new THREE.Color(v, v + .02, v + .07).getHex(), Math.cos(a) * r, h / 2, Math.sin(a) * r); b.rotation.y = -a;
}
// conos
const cones = [];
function cone(x, z) {
  const g = new THREE.Group(); part(g, .7, .12, .7, 0xe86a20, 0, .06, 0); part(g, .44, .3, .44, 0xf07a1c, 0, .27, 0); part(g, .34, .14, .34, 0xf4f4e8, 0, .49, 0); part(g, .24, .22, .24, 0xf07a1c, 0, .67, 0);
  g.position.set(x, groundH(x, z, 1), z); g.userData.dyn = true; world.add(g); cones.push({ g, home: g.position.clone(), v: new THREE.Vector3(), w: new THREE.Vector3(), fly: false });
}
for (const [x, z] of CITY.cones) cone(x, z);

seedAt('g:traffic'); const TRAFFIC = makeTraffic({ world, boxes, surfs, rails, M: CITY.M, blip: (x, z) => AU.sfx('honk', x, 1.2, z) }); TRAFFIC.update(0, null);   // coches lentos: obstáculo, y la grúa hace de rampa

// ================= LOCURAS: barra infinita, edificio que se dobla, grúa imán y el jefe =================
const smooth = t => t * t * (3 - 2 * t);
function drawPoly(parent, pts, Mt, th = .3) {   // barra dibujada a partir de puntos [x, z, h] (en coordenadas del padre)
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az, ah] = pts[i], [bx, bz, bh] = pts[i + 1], len = Math.hypot(bx - ax, bz - az); if (len < .01) continue;
    const o = new THREE.Group(); o.position.set((ax + bx) / 2, (ah + bh) / 2, (az + bz) / 2); o.rotation.order = 'YXZ'; o.rotation.set(-Math.atan((bh - ah) / len), Math.atan2(bx - ax, bz - az), 0); parent.add(o);
    const L = Math.hypot(len, bh - ah) + .1, add = (m, w, l) => { const e = new THREE.Mesh(BOX, m); e.scale.set(w, w, l); o.add(e); return e; };
    add(Mt.r, th, L); add(Mt.i, th + .09, L + .09); if (Mt.g) add(Mt.g, th * 4, L);
    for (let s = 1.5; s < L - 1; s += 4) add(Mt.s, th + .02, .5).position.z = s - L / 2;
  }
}
// ---- barra infinita (siempre visible: sin niebla y con halo) ----
{ const Mt = { r: new THREE.MeshBasicMaterial({ color: 0xffd23a, fog: false }), i: new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide, fog: false }), s: new THREE.MeshBasicMaterial({ color: 0x2a2a36, fog: false }),
    g: new THREE.MeshBasicMaterial({ color: 0xfff0a0, fog: false, transparent: true, opacity: .25, depthWrite: false }) };
  const pts = RING.segs.map(g => [g.ax, g.az, g.ah]); pts.push(pts[0]); drawPoly(world, pts, Mt, .55); }

// ---- edificio que se dobla: dos torres que, al acercarte, curvan su base en un half pipe gigante ----
const BENDS = CITY.anchors.filter(a => a.type === 'bend').map(a => {
  const R = 12, dm = R * .96, Hc = qpH(R, dm), Wl = 42, Hb = 58, back = 25, N = 12, g = new THREE.Group(); g.position.set(a.cx, 0, a.cz); g.rotation.y = a.rho; g.userData.dyn = true; world.add(g);
  const sides = [1, -1].map((sd, si) => {
    const Y = a.rho + sd * Math.PI / 2, col = si ? 0xa8a49c : 0x9aa0ac;
    const surf = { k: 'q', x: a.cx, z: a.cz, yaw: Y, w: Wl, R, dm, Hc, end: dm + 3, s: Math.sin(Y), c: Math.cos(Y) };
    const box = { h: Hb, floor: false, dyn: true }; boxes.push(box);
    const face = f => { const lx = sd * (f + back) / 2; box.x = a.cx + lx * a.c; box.z = a.cz - lx * a.s; box.hw = (a.odd ? Wl : back - f) / 2; box.hd = (a.odd ? back - f : Wl) / 2; };
    face(dm);   // doblado, la pared retrocede 3 m: el coche llega al labio del tubo sin chocar
    const up = new THREE.Group(); up.position.set(sd * dm, Hc, 0); g.add(up);
    part(up, back - dm, Hb - Hc, Wl, col, sd * (back - dm) / 2, (Hb - Hc) / 2, 0);
    for (let y = 4; y < Hb - Hc - 3; y += 4.5) part(up, back - dm + .12, 1.4, Wl + .12, 0x3a4a6a, sd * (back - dm) / 2, y, 0, false);
    part(up, (back - dm) * .5, 2.4, Wl * .4, 0x7e828e, sd * (back - dm) * .5, Hb - Hc + 1.2, 0);
    part(up, .5, .4, Wl + .1, RAIL, sd * .25, .2, 0, false);
    const slabs = [];
    for (let k = 0; k < N; k++) {
      const y0 = k * Hc / N, y1 = (k + 1) * Hc / N, ym = (y0 + y1) / 2;
      const m = part(g, 1, y1 - y0, Wl, k % 3 === 1 ? 0x3a4a6a : col, 0, (y0 + y1) / 2, 0), hl = g.children.at(-1);
      slabs.push({ m, hl, uB: Math.sqrt(Math.max(0, R * R - (R - ym) ** 2)) });
    }
    surf.off = true; surfs.push(surf);   // el tubo solo existe con el edificio doblado (se enciende/apaga con .off)
    return { sd, surf, up, slabs, face };
  });
  const B = { a, sides, dm, back, e: 0, tgt: 0, on: false };
  B.set = e => { for (const S of sides) { for (const sl of S.slabs) { const f = dm + (sl.uB - dm) * e, d = back - f, x = S.sd * (f + back) / 2; sl.m.scale.x = d; sl.m.position.x = x; sl.hl.scale.x = d + .09; sl.hl.position.x = x; } S.up.rotation.z = S.sd * .09 * e; } };
  B.set(0); return B;
});
function bendStep(dt, live) {
  for (const B of BENDS) {
    const tgt = live && Math.hypot(S.x - B.a.cx, S.z - B.a.cz) < 72 ? 1 : 0;
    if (tgt && !B.tgt) { pop('¡EL EDIFICIO SE DOBLA!', '#ff1f3d'); AU.sfx('bend', B.a.cx, 12, B.a.cz); S.trauma = Math.min(1, S.trauma + .35); }
    B.tgt = tgt; const e0 = B.e; B.e = clamp(B.e + (tgt ? 1 : -1) * dt / 1.3, 0, 1);
    if (B.e !== e0) { B.set(smooth(B.e)); if (tgt && Math.random() < .5) S.trauma = Math.min(1, S.trauma + dt * .6); }
    const on = B.e > .97;
    if (on !== B.on) { B.on = on; for (const sd of B.sides) { sd.surf.off = !on; sd.face(on ? B.dm + 3 : B.dm); } }
  }
}

// ---- grúa imán (polígono): te atrapa en el aire, gira y te lanza como catapulta a otro barrio ----
seedAt('g:crane'); const CRANE = (() => {
  const a = CITY.anchors.find(a => a.type === 'crane'); if (!a) return null;
  const top = 34, magY = 11, arm = Math.hypot(a.gx - a.mx, a.gz - a.mz), idle = Math.atan2(a.gx - a.mx, a.gz - a.mz);
  const head = new THREE.Group(); head.position.set(a.mx, top, a.mz); head.rotation.y = idle; head.userData.dyn = true; world.add(head);
  part(head, 2.4, 2.4, arm + 4, 0xe8b02e, 0, 1.2, (arm + 4) / 2 - 2);
  for (let z = 2; z < arm; z += 4) part(head, 2.5, .5, .5, 0xc83a2e, 0, 2.2, z, false);
  part(head, 2, 1.6, 10, 0xe8b02e, 0, 1, -6); part(head, 3.4, 3, 3.4, 0x5a5e66, 0, .2, -10); part(head, 3, 2.6, 3, 0xf4f4e8, 0, -1.4, 2.2); part(head, .8, 7, .8, 0xe8b02e, 0, 4.5, 0);
  part(head, 2.6, .8, 2.6, 0x3a3a46, 0, -.4, arm); part(head, .16, top - magY - 1, .16, 0x1a1a24, 0, -(top - magY) / 2, arm, false);
  const mag = new THREE.Group(); mag.position.set(0, magY - top, arm); head.add(mag);
  part(mag, 5, 1.4, 5, 0x2a2a36, 0, 0, 0); part(mag, 5.1, .4, 5.1, 0xc83a2e, 0, .3, 0, false);
  const gm = new THREE.MeshBasicMaterial({ color: 0x8ad8f0 }); part(mag, 4.4, .2, 4.4, 0, 0, -.8, 0, false, gm).userData.dyn = true;   // cambia de color: no se fusiona
  const roof = CITY.anchors.find(a => a.type === 'roof');
  const cat = [{ n: 'BARRA INFINITA', x: 200, z: 40, ring: true }, { n: 'PARQUE', x: 0, z: 0, h: 0, apex: 105 }];
  if (roof) cat.push({ n: 'PUERTO', x: roof.x, z: roof.z, h: roof.h, apex: 115 });
  return { a, magY, arm, idle, th: idle, cd: 0, n: 0, head, gm, cat };
})();
const magPos = th => [CRANE.a.mx + Math.sin(th) * CRANE.arm, CRANE.magY - 1.9, CRANE.a.mz + Math.cos(th) * CRANE.arm];
const FIXED_DT = 1 / 60, DT = FIXED_DT;
function magStep(dt) {
  const m = S.mag, C = CRANE, P = .45, SW = 1.25; m.t += dt;
  if (m.t < P) { const k = smooth(m.t / P), [x, y, z] = magPos(C.th); S.x = m.x0 + (x - m.x0) * k; S.y = m.y0 + (y - m.y0) * k; S.z = m.z0 + (z - m.z0) * k; S.yaw += dt * 4; }
  else { const k = smooth(Math.min(1, (m.t - P) / SW)); C.th = m.th0 + angDiff(m.th1, m.th0) * k; [S.x, S.y, S.z] = magPos(C.th); S.yaw += dt * 6 * (1 - k); }
  C.head.rotation.y = C.th; S.vx = S.vy = S.vz = 0; S.w = 0; S.grounded = false; S.airT = 0; S.trick = null; S.vflip = null;
  if (m.t < P + SW) return;
  const tg = m.tg; let ty = tg.h, apex = tg.apex;
  if (tg.ring) { ty = railNear(RING, tg.x, tg.z).h - .25; apex = ty + 14; }
  const vy0 = Math.sqrt(2 * G * Math.max(1, apex - S.y)), T = (vy0 + Math.sqrt(Math.max(0, vy0 * vy0 - 2 * G * (ty - S.y)))) / G;
  S.vx = (tg.x - S.x) / T; S.vz = (tg.z - S.z) / T; S.vy = vy0 + .5 * G * DT;   // corrige el integrador (Euler semi-implícito)
  S.yaw = Math.atan2(S.vx, S.vz); S.mag = null; S.cat = true; S.railCd = .5; S.trauma = Math.min(1, S.trauma + .6); C.cd = 3.5;
  showTrick('CATAPULTA', addCombo('IMÁN', 300)); pop('→ ' + tg.n, '#fff'); AU.sfx('catapult', S.x, S.y, S.z);
}
// punto del vuelo de la catapulta hacia tg a 0,55 s de soltarte (mismo cálculo que magStep): ahí flota la letra
function catSpot(tg, tq = .55) {
  const C = CRANE, [x0, y0, z0] = magPos(Math.atan2(tg.x - C.a.mx, tg.z - C.a.mz)); let ty = tg.h, apex = tg.apex;
  if (tg.ring) { ty = railNear(RING, tg.x, tg.z).h - .25; apex = ty + 14; }
  const vy0 = Math.sqrt(2 * G * Math.max(1, apex - y0)), T = (vy0 + Math.sqrt(Math.max(0, vy0 * vy0 - 2 * G * (ty - y0)))) / G;
  return { x: x0 + (tg.x - x0) * tq / T, y: y0 + vy0 * tq - G * tq * tq / 2 + .6, z: z0 + (tg.z - z0) * tq / T };
}
function craneStep(dt, live) {
  const C = CRANE; if (!C) return;
  C.cd -= dt; if (!(live && S.mag)) { C.th += angDiff(C.idle, C.th) * Math.min(1, dt * 1.2); C.head.rotation.y = C.th; }
  const ready = C.cd <= 0 && Math.abs(angDiff(C.idle, C.th)) < .05; C.gm.color.setHex(ready ? 0x8ad8f0 : 0x3a4a5a);
  if (!live || !ready || S.mag || S.grounded || S.grind || S.wall || S.lip) return;
  const [x, y, z] = magPos(C.th);
  if (Math.hypot(S.x - x, S.z - z) < 7 && S.y > 1.5 && S.y < y + 4) {
    const tg = C.cat[C.n++ % C.cat.length];
    S.mag = { t: 0, x0: S.x, y0: S.y, z0: S.z, th0: C.th, th1: Math.atan2(tg.x - C.a.mx, tg.z - C.a.mz), tg }; S.cat = false;
    if (S.drifting) endDrift(true); pop('¡IMÁN!', '#fff'); AU.sfx('magGrab', S.x, S.y, S.z);
  }
}

// ---- el jefe: EL GRAN BICHO, criatura gigante que da vueltas por las calles del parque; no se le derrota, se le grinda ----
seedAt('g:boss'); const BOSS = (() => {
  const P = ringPath(40, 1, 14), g = new THREE.Group(); g.userData.dyn = true; world.add(g);
  const PU = 0x7a3aa8, DP = 0x4a2a6a, BE = 0xe8c870, eye = glow(0xff3030);
  part(g, 11, 7, 26, PU, 0, 13.5, 0); for (const z of [-9, -3, 3, 9]) part(g, 11.2, 1, 1.2, DP, 0, 13.5, z, false);
  part(g, 9, 2, 22, BE, 0, 10.4, 0);
  part(g, 9, 7, 8, PU, 0, 14, 17); part(g, 8, 2.2, 7, DP, 0, 9.6, 17.6);
  for (const x of [-2.4, 2.4]) { part(g, 2.2, 1.4, .3, 0, x, 15.6, 21.1, false, eye); part(g, 1.2, 4, 1.2, 0xf4f4e8, x * 1.5, 19, 15.5); }
  for (let x = -3; x <= 3; x += 1.5) part(g, .6, .9, .4, 0xf4f4e8, x, 10.9, 21.2, false);
  for (let z = -10; z <= 10; z += 5) for (const x of [-3, 3]) part(g, .8, 1.6, 2, DP, x, 17.8, z);
  const legs = [[-5.5, 8, 0], [5.5, 8, Math.PI], [-5.5, -8, Math.PI], [5.5, -8, 0]].map(([x, z, off]) => {
    const lg = new THREE.Group(); lg.position.set(x, 10.5, z); lg.userData.dyn = true; g.add(lg);
    part(lg, 3, 10.5, 3.2, DP, 0, -5.25, 0); part(lg, 4, 1.2, 5, 0x2a1a3a, 0, -10, .8); for (const k of [-1.3, 0, 1.3]) part(lg, .7, .7, 1.2, 0xf4f4e8, k, -10.2, 3.6, false);
    return { lg, x, z, off };
  });
  const spine = [[0, -33, 1.3], [0, -27, 5.5], [0, -20, 11.5], [0, -13, 17.6], [0, 12, 17.6]];
  for (let k = 0; k < 7; k++) { const t = k / 6, z = -13 - t * 19, sz = 5 - t * 3.2, h = 17.6 - (17.6 - 1.3) * Math.pow(t, 1.1); part(g, sz, sz, 3.4, k % 2 ? DP : PU, 0, Math.max(sz / 2, h - .4 - sz / 2), z); }
  const Mt = { r: mat(RAIL), i: HULL, s: mat(0x2a2a36) };
  const rl = [spine, [[-5.9, -10, 17.2], [-5.9, 10, 17.2]], [[5.9, -10, 17.2], [5.9, 10, 17.2]]].map((pts, i) => {
    railPath(pts, false, true); const r = rails.at(-1); r.own = r.boss = r.moving = r.dyn = true; if (!i) r.lift = 22; drawPoly(g, pts, Mt); return { r, pts };
  });
  const box = { x: 0, z: 0, hw: 1, hd: 1, h: 17, floor: true, dyn: true, off: true }; boxes.push(box);   // el lomo: solo existe cuando estás por encima (por debajo se pasa entre las patas)
  for (const L of legs) { L.box = { x: 0, z: 0, hw: 1.8, hd: 1.8, h: 10.5, floor: false, dyn: true }; boxes.push(L.box); }
  return { P, g, legs, rl, box, s: 30, yaw: 0, ph: 0, seen: false, x: 0, z: 0 };
})();
function bossStep(dt, live) {
  const B = BOSS; B.s = (B.s + 4 * dt) % B.P.len;
  const q = pathAt(B.P, B.s), p2 = pathAt(B.P, B.s + 8), ty = Math.atan2(p2.x - q.x, p2.z - q.z);
  B.yaw += angDiff(ty, B.yaw) * Math.min(1, dt * 1.5);
  const dx = q.x - B.x, dz = q.z - B.z; B.x = q.x; B.z = q.z; B.g.position.set(q.x, 0, q.z); B.g.rotation.y = B.yaw;
  const c = Math.cos(B.yaw), s = Math.sin(B.yaw), toW = (x, z) => [q.x + x * c + z * s, q.z - x * s + z * c];
  for (const { r, pts } of B.rl) {
    let mnx = 1e9, mxx = -1e9, mnz = 1e9, mxz = -1e9;
    r.segs.forEach((g, i) => { const [ax, az] = toW(pts[i][0], pts[i][1]), [bx, bz] = toW(pts[i + 1][0], pts[i + 1][1]); g.ax = ax; g.az = az; g.dx = (bx - ax) / g.len; g.dz = (bz - az) / g.len;
      mnx = Math.min(mnx, ax, bx); mxx = Math.max(mxx, ax, bx); mnz = Math.min(mnz, az, bz); mxz = Math.max(mxz, az, bz); });
    r.minx = mnx - 3.5; r.maxx = mxx + 3.5; r.minz = mnz - 3.5; r.maxz = mxz + 3.5;
  }
  [B.box.x, B.box.z] = toW(0, 4); B.box.hw = Math.abs(c) * 5.5 + Math.abs(s) * 17; B.box.hd = Math.abs(s) * 5.5 + Math.abs(c) * 17;
  B.box.off = !(live && S.y > 11.5);
  for (const L of B.legs) [L.box.x, L.box.z] = toW(L.x, L.z);
  // patas: paso pesado que hace temblar el suelo y patea los conos
  const ph0 = B.ph; B.ph += dt * 2.4;
  for (const L of B.legs) {
    L.lg.rotation.x = Math.sin(B.ph + L.off) * .4;
    if (Math.sin(ph0 + L.off) > 0 && Math.sin(B.ph + L.off) <= 0) {
      const [fx, fz] = toW(L.x, L.z + 1); dustRing(fx, 0, fz, 10, 6, .8);
      for (const cn of cones) if (!cn.fly && Math.hypot(cn.g.position.x - fx, cn.g.position.z - fz) < 5) { cn.fly = true; cn.v.set(rnd(-8, 8), 14, rnd(-8, 8)); cn.w.set(rnd(-12, 12), rnd(-12, 12), rnd(-12, 12)); }
      if (live) { const d = Math.hypot(S.x - fx, S.z - fz); if (d < 90) S.trauma = Math.min(1, S.trauma + .22 * (1 - d / 90)); if (d < 220) AU.sfx('bossStep', fx, 0, fz); }
    }
  }
  if (!live) return;
  const wx = S.x - q.x, wz = S.z - q.z, lx = wx * c - wz * s, lz = wx * s + wz * c, inside = Math.abs(lx) < 6.2 && lz > -14 && lz < 22;
  const d = Math.hypot(wx, wz); if (d < 75 && !B.seen) { B.seen = true; pop('¡EL GRAN BICHO!', '#ff1f3d'); AU.sfx('roar', q.x, 16, q.z); } else if (d > 130) B.seen = false;
  if (S.grind || S.mag) return;
  if (inside && S.grounded && Math.abs(S.y - 17) < .5) { S.x += dx; S.z += dz; }   // de pie en su lomo: te lleva
  else if (S.y < 11) for (const L of B.legs) {   // por debajo se pasa entre las patas; si una pata te pisa, te aparta de un manotazo
    const ox = lx - L.x, oz = lz - L.z, dd = Math.hypot(ox, oz); if (dd > 2.6) continue;
    const ux = dd > .01 ? ox / dd : Math.sign(L.x) || 1, uz = dd > .01 ? oz / dd : 0, [nx, nz] = toW(L.x + ux * 3.4, L.z + uz * 3.4);
    S.x = nx; S.z = nz; const wx2 = ux * c + uz * s, wz2 = -ux * s + uz * c; S.vx += wx2 * 14; S.vz += wz2 * 14; S.vy = 9; S.grounded = false;
    S.trauma = Math.min(1, S.trauma + .7); pop('¡EL JEFE TE APARTA!', '#ff1f3d'); AU.sfx('shove', q.x, 14, q.z); if (S.drifting) endDrift(true); break;
  }
}
function loco(dt, live) { bendStep(dt, live); craneStep(dt, live); bossStep(dt, live); LOC.update(dt, live); }

// ---------- coche deportivo voxel modular (tipo Supra; piezas en src/car.js, taller con G) ----------
carSetup({ grad });   // lunas transparentes con el mismo sombreado toon
const CAR = makeCar(part), { car, tilt, inner, body, wheels, tailM, headM, tipL, tipR, exL, exR } = CAR; scene.add(car);
// ---- luces según la hora del día: haz de los faros, pilotos y farolas con charco de luz en el suelo ----
// el foco existe siempre (intensidad 0 de día): así no cambia el número de luces y no se recompilan los shaders al cambiar de estilo
const headL = new THREE.SpotLight(0xfff0d0, 0, 48, .5, .3, 0); headL.position.set(0, 1.05, 2.1); headL.target.position.set(0, -.4, 16); body.add(headL, headL.target);   // va con la carrocería: alumbra hacia donde mira el coche, también en el aire
let TAIL_REST = 0x9a1a28; const TAIL_BRK = 0xff3040;   // piloto trasero en reposo (más vivo de noche) y al frenar
const tailSet = brk => tailM.color.setHex(brk ? TAIL_BRK : TAIL_REST);
const LAMPS = CITY.brk.list.filter(o => o.lamp);
const poolTex = (() => { const N = 32, d = new Uint8Array(N * N * 4);   // charco por anillos (como el sombreado toon): centro, medio y borde
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const r = Math.hypot(x + .5 - N / 2, y + .5 - N / 2) / (N / 2), i = (y * N + x) * 4;
    d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = r < .42 ? 255 : r < .7 ? 150 : r < .95 ? 70 : 0; }
  const t = new THREE.DataTexture(d, N, N); t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const poolM = new THREE.MeshBasicMaterial({ map: poolTex, color: 0xffd890, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
const pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(11, 11).rotateX(-Math.PI / 2), poolM, Math.max(1, LAMPS.length)); pools.count = LAMPS.length;
pools.userData.dyn = true; pools.frustumCulled = false; pools.visible = false; cityWorld.add(pools);
const poolSync = () => { const m = new THREE.Matrix4(); LAMPS.forEach((o, i) => { m.makeTranslation(o.x, .08, o.z); if (o.broken) m.makeScale(0, 0, 0); pools.setMatrixAt(i, m); o._pb = o.broken; }); pools.instanceMatrix.needsUpdate = true; };
poolSync();
const poolStep = () => { if (pools.visible && LAMPS.some(o => o._pb !== o.broken)) poolSync(); };   // farola rota = sin charco
let LIGHT_C = null, POP_ON = false; const _tint = new THREE.Color();   // último estilo de luces (para repintar al cambiar los faros en el taller)
LIGHTS = c => {
  const h = c.head[1]; LIGHT_C = c; POP_ON = h > 0; _tint.setHex(CAR.headTint);   // faros escamoteables: arriba cuando lucen
  headL.color.setHex(c.head[0]).multiply(_tint); headL.intensity = h;
  headM.color.setHex(h >= 1.5 ? 0xffeca0 : h > 0 ? 0xfff2b8 : 0xd4d0c2).multiply(_tint);   // de día los faros se ven apagados (crema mate); de noche lucen y brillan
  TAIL_REST = h > 0 ? 0xc81e30 : 0x9a1a28; if (tailM.color.getHex() !== TAIL_BRK) tailM.color.setHex(TAIL_REST);
  CITY.M.lamp.color.setScalar(.72 + .28 * c.lamp);   // bombilla apagada = amarillo mate
  poolM.opacity = .42 * c.lamp; pools.visible = c.lamp > 0; if (pools.visible) poolSync();
};
setLook(LOOK);
// ---- neón de bajos (charco de luz bajo el coche), color del neón según su modo, discos al rojo y faros escamoteables ----
const ugTex = (() => { const N = 32, d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const r = Math.hypot(x + .5 - N / 2, y + .5 - N / 2) / (N / 2), i = (y * N + x) * 4;
    d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = r < .45 ? 230 : r < .72 ? 130 : r < .95 ? 50 : 0; }
  const t = new THREE.DataTexture(d, N, N); t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const ugM = new THREE.MeshBasicMaterial({ map: ugTex, color: 0x40e0ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
const UG = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 6).rotateX(-Math.PI / 2), ugM); UG.visible = false; UG.renderOrder = 2; scene.add(UG);
const FXC = { heat: 0, pop: 0 }, _nc = new THREE.Color(), _hot = new THREE.Color(0xff5a10), _cold = new THREE.Color(0x3a3a44);
function carFx(dt) {
  const c = CAR.cfg, t = performance.now() / 1000, gar = !garageEl.hidden || GR.on;
  _nc.setHex(CAR.neonHex); let k = 1;
  if (c.neonModo === 'respira') k = .4 + .6 * (.5 + .5 * Math.sin(t * 2.6));
  else if (c.neonModo === 'motor') k = .35 + .65 * clamp(gar ? GR.spin / 60 : Math.hypot(S.vx, S.vz) / VMAX * .7 + (K.KeyW ? .3 : 0), 0, 1);
  else if (c.neonModo === 'arcoiris') _nc.setHSL((t * .15) % 1, 1, .6);
  else if (c.neonModo === 'combo') { const m = S.combo ? S.combo.mult : 0; if (m) _nc.setHSL((.55 + m * .08) % 1, 1, .6); else k = .55; }   // cada multiplicador, otro color
  else if (c.neonModo === 'trucos') { if ((S.trick && !S.trick.done) || GR.trick || S.grind) _nc.setHex(0xffffff); else k = .7; }
  CAR.neonM.color.copy(_nc).multiplyScalar(k);
  const on = c.neon !== 'ninguno' && running && !SEL.on && car.visible; UG.visible = on;
  if (on) {   // el charco se apaga con la altura: en el taller (flotando) luce poco y al aterrizar se enciende
    const gh = groundH(car.position.x, car.position.z, car.position.y + 1), h = car.position.y - gh;
    UG.position.set(car.position.x, gh + .06, car.position.z); UG.rotation.y = car.rotation.y; ugM.color.copy(CAR.neonM.color); ugM.opacity = .9 * clamp(1 - h / 6, 0, 1);
  }
  const brake = gar ? (K.KeyS || K.Space) && Math.abs(GR.spin) > 4 : (K.KeyS || K.Space) && S.grounded && Math.hypot(S.vx, S.vz) > 6;
  FXC.heat = clamp(FXC.heat + (brake ? dt * 1.6 : -dt * .5), 0, 1); CAR.discM.color.copy(_cold).lerp(_hot, FXC.heat);
  FXC.pop += ((POP_ON ? 1 : 0) - FXC.pop) * Math.min(1, dt * 5); CAR.setPop(FXC.pop);
}
function carChanged() { AU.setCar(CAR.cfg); if (LIGHT_C) LIGHTS(LIGHT_C); }   // voz del motor y color de faros del coche recién montado
// paracaídas: cuelga del coche (solo gira con el rumbo, no con los trucos); se abre a media caída en los saltos muy altos
const CHUTE_MIN = 24, CHUTE_VY = -5.5;   // caída mínima (m) desde el punto más alto para que se abra; velocidad de bajada con él abierto
const CHUTE = new THREE.Group(), canopy = new THREE.Group(); CHUTE.add(canopy); car.add(CHUTE); CHUTE.visible = false;
{
  const R = 4.6, TOP = 7.6, cols = [0xd83a4a, 0xf4f4ec, 0xf2c230, 0xf4f4ec, 0xf2c230, 0xf4f4ec, 0xd83a4a], ends = [];
  for (let i = -3; i <= 3; i++) {
    const a = i * .28, p = new THREE.Group(); p.position.set(Math.sin(a) * R, TOP + (Math.cos(a) - 1) * R, 0); p.rotation.z = -a; canopy.add(p);
    part(p, 1.34, .18, 3.9, cols[i + 3], 0, 0, 0); part(p, 1.36, .06, .2, 0x34343e, 0, -.1, 0, false);   // tela + costura central
    if (Math.abs(i) === 3 || Math.abs(i) === 1) for (const z of [-1.8, 1.8]) ends.push([new THREE.Vector3(Math.sign(i) * (Math.abs(i) === 3 ? .64 : 0), -.1, z).applyEuler(p.rotation).add(p.position), Math.sign(i), Math.sign(z)]);
  }
  const Z = new THREE.Vector3(0, 0, 1);
  for (const [e, sx, sz] of ends) {   // cuerdas hasta las cuatro esquinas del techo
    const s = new THREE.Vector3(sx * .7, 1.25, sz * 1.0), d = e.clone().sub(s), m = new THREE.Mesh(BOX, mat(0x34343e));
    m.scale.set(.07, .07, d.length()); m.position.copy(s).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(Z, d.normalize()); CHUTE.add(m);
  }
}
function chuteVis(k, t = 0) {   // k: 0 plegado … 1 abierto (el muelle lo pasa un poco al abrirse)
  CHUTE.visible = k > .02; if (!CHUTE.visible) return;
  const kk = Math.max(.02, k); CHUTE.scale.set(kk, Math.min(1.1, kk), kk);
  canopy.scale.set(1, clamp(1.6 - kk * .6, .9, 1.6), 1);   // al abrirse la tela llega alargada y se infla
  CHUTE.rotation.set(Math.sin(t * 1.7) * .05, 0, Math.sin(t * 2.3) * .07);   // balanceo suave
}
// miniaturas de MIS COCHES: se monta un coche aparte y se renderiza a una textura pequeña
const TW = 240, TH = 150, thumbRT = new THREE.WebGLRenderTarget(TW, TH), thumbScene = new THREE.Scene(), thumbCam = new THREE.PerspectiveCamera(23, TW / TH, .1, 60);
thumbScene.background = new THREE.Color(0x2a2a40); { const l = new THREE.DirectionalLight(0xfff6e8, 2.2); l.position.set(-60, 120, 80); thumbScene.add(l, new THREE.HemisphereLight(0xe6eeff, 0x5a4aa8, 1.25)); }
thumbCam.position.set(6.2, 3.3, 7.2); thumbCam.lookAt(0, .65, 0);
const thumbCv = document.createElement('canvas'); thumbCv.width = TW; thumbCv.height = TH;
function snapCar(cfg) {
  const c = makeCar(part, { cfg, persist: false }); thumbScene.add(c.car);
  const px = new Uint8Array(TW * TH * 4), prev = gl.getRenderTarget();
  gl.setRenderTarget(thumbRT); gl.render(thumbScene, thumbCam); gl.readRenderTargetPixels(thumbRT, 0, 0, TW, TH, px); gl.setRenderTarget(prev);
  thumbScene.remove(c.car); c.dispose();
  const cx = thumbCv.getContext('2d'), img = cx.createImageData(TW, TH);
  for (let y = 0; y < TH; y++) img.data.set(px.subarray((TH - 1 - y) * TW * 4, (TH - y) * TW * 4), y * TW * 4);   // WebGL lee de abajo arriba
  cx.putImageData(img, 0, 0); return thumbCv.toDataURL();
}
const garageEl = makeGarage(CAR, snapCar, { sfx: n => AU.sfx('ui', n), change: carChanged });
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 4.7), new THREE.MeshBasicMaterial({ color: INK, transparent: true, opacity: .32, depthWrite: false }));
shadow.rotation.x = -Math.PI / 2; scene.add(shadow);

// ---------- partículas: dos mallas instanciadas (con luz / brillo sin sombreado) = 2 llamadas de dibujo para hasta 900 cajas ----------
const PMAX = 900, parts = [], ppool = [];
const pmesh = [new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }), new THREE.MeshBasicMaterial({ color: 0xffffff })].map(m => {
  const o = new THREE.InstancedMesh(BOX, m, PMAX); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.setColorAt(0, new THREE.Color()); o.instanceColor.setUsage(THREE.DynamicDrawUsage);
  o.count = 0; o.frustumCulled = false; scene.add(o); return o;
});
const REC = new Ring(), FXL = new Ring(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0); let simT = 0, RP = null;   // FXL: efectos grabados (partículas, marcas, roturas)
const _pe = new THREE.Euler(), _pc = new THREE.Color(), _pm = new THREE.Matrix4(), _ps = new THREE.Vector3();
function spawn(color, pos, v, life, size, o = {}) {
  if (parts.length >= PMAX) return;
  const p = ppool.pop() || { pos: new THREE.Vector3(), q: new THREE.Quaternion() };
  p.pos.copy(pos); p.q.setFromEuler(o.yaw !== undefined ? _pe.set(0, o.yaw, 0) : _pe.set(rnd(0, 3), rnd(0, 3), rnd(0, 3)));
  p.color = color; p.k = o.basic ? 1 : 0; p.v = v; p.life = life; p.t = life; p.s = size; p.g = o.g ?? 0; p.drag = o.drag ?? 0; p.grow = o.grow; p.stretch = o.stretch;
  parts.push(p);
  if (!RP && !o.stretch) FXL.push([simT, 'p', color, pos.clone(), v.clone(), life, size, o]);   // se graba para la repetición (las rayas de velocidad van pegadas a la cámara: no)
}
function clearParts() { for (const p of parts) ppool.push(p); parts.length = 0; pmesh[0].count = pmesh[1].count = 0; }
function updParts(dt) {
  const n = [0, 0];
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.t -= dt;
    if (p.t <= 0) { ppool.push(p); parts[i] = parts[parts.length - 1]; parts.pop(); continue; }   // quitar sin desplazar el array
    p.v.y -= p.g * dt; if (p.drag) p.v.multiplyScalar(Math.exp(-p.drag * dt)); p.pos.addScaledVector(p.v, dt);
    if (p.pos.y < .05 && p.g > 0) { p.pos.y = .05; p.v.y *= -.4; p.v.x *= .7; p.v.z *= .7; }
    const a = 1 - p.t / p.life;
    if (p.stretch) _ps.set(p.s, p.s, p.stretch * (1 - a));
    else { const k = p.grow ? (.5 + a * 1.3) * (a > .6 ? (1 - a) / .4 : 1) : (1 - a); _ps.setScalar(p.s * k); }
    const m = pmesh[p.k], j = n[p.k]++;
    m.setMatrixAt(j, _pm.compose(p.pos, p.q, _ps)); m.setColorAt(j, _pc.setHex(p.color));
  }
  for (let k = 0; k < 2; k++) { const m = pmesh[k]; m.count = n[k]; if (n[k]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
}
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const smokeCols = [0xffffff, 0xf4f6fa, 0xe8ecf2];
function dustRing(x, y, z, n, sp, size = .75) { for (let i = 0; i < n; i++) { const a = i / n * TAU; spawn(smokeCols[i % 3], V(x + Math.cos(a) * 1.6, y + .25, z + Math.sin(a) * 1.6), V(Math.cos(a) * sp, rnd(.5, 2.5), Math.sin(a) * sp), .6, size, { drag: 4, grow: true }); } }
// marcas de neumático
const SKN = 3000, skid = new THREE.InstancedMesh(BOX, new THREE.MeshBasicMaterial({ color: 0x24242e, transparent: true, opacity: .55, depthWrite: false }), SKN);
skid.frustumCulled = false; scene.add(skid);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _e = new THREE.Euler();
_m.makeScale(0, 0, 0); for (let i = 0; i < SKN; i++) skid.setMatrixAt(i, _m);
let skI = 0; const skLast = [null, null];
// subida parcial a la GPU: solo el tramo de marcas que ha cambiado en este frame (antes se subían las 3.000 cada vez)
let skLo = Infinity, skHi = -1;
const skSet = (i, m) => { skid.setMatrixAt(i, m); if (i < skLo) skLo = i; if (i > skHi) skHi = i; };
function skFlush() {
  if (skHi < 0) return; const a = skid.instanceMatrix;
  a.clearUpdateRanges(); if (skHi - skLo < SKN - 1) a.addUpdateRange(skLo * 16, (skHi - skLo + 1) * 16); a.needsUpdate = true; skLo = Infinity; skHi = -1;
}
function skidSeg(k, p) {
  const l = skLast[k]; skLast[k] = p.clone(); if (!l) return;
  const dx = p.x - l.x, dz = p.z - l.z, len = Math.hypot(dx, dz); if (len < .01 || len > 3 || Math.abs(p.y - l.y) > .3) return;
  _p.set((p.x + l.x) / 2, Math.max(p.y, l.y) + .04, (p.z + l.z) / 2); _q.setFromEuler(_e.set(0, Math.atan2(dx, dz), 0)); _s.set(.3, .02, len + .05);
  skSet(skI, _m.compose(_p, _q, _s)); FXL.push([simT, 's', skI, _m.clone()]); skI = (skI + 1) % SKN;
}

// ---------- entrada ----------
const K = {}, pressed = {}, pressT = {};
addEventListener('keydown', e => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (!K[e.code]) { pressed[e.code] = true; pressT[e.code] = performance.now(); } K[e.code] = true;
});
addEventListener('keyup', e => { K[e.code] = false; });
addEventListener('blur', () => { for (const k in K) K[k] = false; });

// ---------- sonido (src/audio.js): todo sintetizado, posicional, con firma propia para cada acción ----------
const AU = makeAudio();
const railMat = r => r.sky ? 2 : r.np && !r.boss && !r.metal ? 1 : r.moving && !r.boss ? 3 : 0;   // 0 metal · 1 cable · 2 barra infinita · 3 camión
const trickAxis = T => T.roll && T.yaw ? 'cork' : T.roll ? 'roll' : T.pitch ? 'pitch' : 'yaw';
const glassT = { s: -9, t: -9, n: 0, r: 0 };   // jarrones: último sonido, racha y última reposición
const brkKind = o => o.glass ? 'glass' : o.cols[1] === 0xfff2c0 ? 'lamp' : o.cols[2] === 0xe8c870 ? 'crate' : o.cols[1] === 0x2a2a36 ? 'drum' : o.h > 3 ? 'tree' : 'bush';

// ---------- trucos ----------
// giros en vueltas completas sobre cada eje del coche: roll (eje largo), pitch (morro abajo +) y yaw (plano)
const TR = {
  barrelL: { name: 'BARREL ROLL ←', roll: -1, dur: .66, pts: 300, lat: -1 },
  barrelR: { name: 'BARREL ROLL →', roll: 1, dur: .66, pts: 300, lat: 1 },
  front: { name: 'FRONT FLIP', pitch: 1, dur: .72, pts: 400 },
  back: { name: 'BACK FLIP', pitch: -1, dur: .72, pts: 400 },
  heliL: { name: 'HELICÓPTERO ←', yaw: 1, dur: .62, pts: 350 },
  heliR: { name: 'HELICÓPTERO →', yaw: -1, dur: .62, pts: 350 },
  corkL: { name: 'SACACORCHOS ←', roll: -1, yaw: -1, dur: .82, pts: 550 },
  corkR: { name: 'SACACORCHOS →', roll: 1, yaw: 1, dur: .82, pts: 550 },
};
function pickTrick(q) {   // A/D se leen mantenidas; W solo si se tocó junto a la tecla (W suele ir pulsada para acelerar)
  const now = performance.now(), left = K.KeyA || K.ArrowLeft, right = K.KeyD || K.ArrowRight;
  const w = now - (pressT.KeyW || -1e9) < 350 || now - (pressT.ArrowUp || -1e9) < 350;
  if (q) return left ? 'heliL' : right ? 'corkL' : w ? 'front' : 'barrelL';
  return right ? 'heliR' : left ? 'corkR' : w ? 'back' : 'barrelR';
}

// ---------- estado ----------
const VMAX = 44, ACC = 24, G = 34;
const TB_LO = 1.1, TB_HI = 2.6, TB_MAX = 3.2, TB_CD = 3.5;   // turbo de derrape: azul desde TB_LO, naranja desde TB_HI; cooldown tras lanzarlo
let S, teleported = false;
var AIR = { on: false, A: null, J: null, signs: [], mod: null, loading: null };   // aeropuerto (src/airport.js): escena aparte que se carga bajo demanda la primera vez que se elige
function reset() {
  const sp0 = AIR.on ? AIR.A.spawn : CITY.spawn;
  S = { x: sp0.x, z: sp0.z, y: 0, yaw: sp0.yaw, vx: 0, vz: 0, vy: 0, w: 0, grounded: true, grip: 13, sSm: 0, drifting: false, driftT: 0, driftScore: 0, noDrift: 0,
    boost: 0, trick: null, gvy: 0, trauma: 0, comp: 0, compV: 0, pitch: 0, pitchV: 0, lean: 0, leanV: 0, prevVf: 0, launch: 0, airT: 0,
    surfP: 0, surfR: 0, camRef: 0, camOcc: 0, vflip: null, grind: null, railCd: 0, combo: null, manual: null, manK: 0, wall: null, wallRoll: 0, multBump: 0, lip: null, airYaw: 0, spinK: 0, sinceDone: 9, slip: 0, chute: null, chK: 0, chV: 0, apex: null };
  skLast[0] = skLast[1] = null; teleported = true;
  for (const c of cones) { c.fly = false; c.g.position.copy(c.home); c.g.rotation.set(0, 0, 0); }
  extrasReset();
  if (AIR.A) AIR.A.brk.restore();
  if (typeof CITY !== 'undefined') { CITY.brk.restore(); FXL.filter(e => !'bcC'.includes(e[1])); }
}
reset();
let score = 0, popT = 0, trickT = 0, hitstop = 0;
const camPos = V(S.x - Math.sin(S.yaw) * 8, 4, S.z - Math.cos(S.yaw) * 8), camLook = V(), camYaw = { v: S.yaw };
const $ = id => document.getElementById(id);
const elTrick = $('trick'), elMult = $('mult'), elBal = $('bal'), elBalN = $('balN');
const elSpd = $('spd'), elPts = $('ptsv'), elDrift = $('drift'), elPop = $('pop'), elCombo = $('combo'), elComboL = $('comboL'), elComboN = $('comboN');
const elZn = $('zn'); let znT = 0;
function zoneMsg(text) { elZn.textContent = text; elZn.classList.add('on'); clearTimeout(znT); znT = setTimeout(() => elZn.classList.remove('on'), 2500); }   // barrio/lugar: debajo del minimapa, sin tapar
function pop(text, color = '#fff') { elPop.textContent = text; elPop.style.color = color; popT = 1.4; }
const toWorld = (lx, ly, lz) => { const c = Math.cos(S.yaw), s = Math.sin(S.yaw); return V(S.x + lx * c + lz * s, S.y + ly, S.z - lx * s + lz * c); };
const FOOT = [[.9, 2.1], [-.9, 2.1], [.9, -2.1], [-.9, -2.1], [0, 2.25], [0, -2.25], [.9, 0], [-.9, 0]];
const NF = new Intl.NumberFormat('es-ES'), fmt = n => NF.format(Math.round(n));   // un formateador cacheado (toLocaleString crea uno por llamada)
// HUD: solo se toca el DOM si el valor cambia (cada escritura de texto/estilo puede forzar recálculo de estilos)
const setTxt = (el, t) => { if (el._t !== t) { el._t = t; el.textContent = t; } }, setSty = (el, k, v) => { const c = el._s || (el._s = {}); if (c[k] !== v) { c[k] = v; el.style[k] = v; } };
// récords guardados en el navegador: mejor puntuación de sesión y mejor combo
// ---------- ajustes (C): volumen por canal, sensibilidad y cámara; guardados en localStorage ----------
const SET_DEF = { gen: 100, eng: 100, sfx: 100, amb: 100, mus: 100, sens: 100, camD: 100, camH: 100, fov: 0, shake: 100 };
const SET = (() => { try { return Object.assign({}, SET_DEF, JSON.parse(localStorage.getItem('driftflip.ajustes'))); } catch (e) { return Object.assign({}, SET_DEF); } })();
function applySet() { AU.setVol({ gen: SET.gen / 100, eng: SET.eng / 100, sfx: SET.sfx / 100, amb: SET.amb / 100, mus: SET.mus / 100 }); try { localStorage.setItem('driftflip.ajustes', JSON.stringify(SET)); } catch (e) {} }
applySet();
const BEST = (() => { try { return Object.assign({ score: 0, combo: 0 }, JSON.parse(localStorage.getItem('driftflip.best'))); } catch (e) { return { score: 0, combo: 0 }; } })();
const elBest = $('best');
let bestDirty = false, bestSaveT = 0;
function showBest() { setTxt(elBest, 'RÉCORD ' + fmt(BEST.score) + ' · COMBO ' + fmt(BEST.combo)); }
function saveBest() { bestDirty = false; bestSaveT = performance.now(); try { localStorage.setItem('driftflip.best', JSON.stringify(BEST)); } catch (e) {} showBest(); }
saveBest(); addEventListener('pagehide', saveBest);
// trucos repetidos dentro del combo valen menos (100 %, 50 %, 25 %, 10 %) y desde la 3.ª vez no suben el multiplicador
const REP = [1, .5, .25, .1], BANK_GRACE = .45;   // s en suelo plano antes de cobrar el combo
function addCombo(name, pts) {
  if (!S.combo) S.combo = { items: [], pts: 0, mult: 0 };
  const n = S.combo.items.filter(i => i === name).length; pts = Math.round(pts * REP[Math.min(n, 3)]);
  S.combo.items.push(name); S.combo.pts += pts; if (n < 2) { S.combo.mult++; S.multBump = 1; }
  return pts;
}
// nombre del truco grande en pantalla (con sus puntos)
function showTrick(name, pts) { elTrick.textContent = name; elTrick._t = undefined; const sm = document.createElement('small'); sm.textContent = '+' + fmt(pts); elTrick.append(sm); trickT = 1.3; }
// equilibrio (grind y manual): tiende a irse a un lado; A/D lo corrigen. Devuelve true si se cae
function balStep(m, dt, sIn, k) {
  m.balV += (m.bal * k * 2.2 + rnd(-1, 1) * 2.6 * k - sIn * 5.5) * dt;
  m.balV *= Math.exp(-1.2 * dt); m.bal += m.balV * dt;
  return Math.abs(m.bal) >= 1;
}
function bankCombo() {
  const c = S.combo; S.combo = null; if (!c) return;
  const total = Math.round(c.pts * c.mult); score += total;
  const hs = total >= 3000 ? .15 : total >= 1000 ? .1 : total >= 400 ? .06 : 0;   // hitstop: congela un instante al cobrar trucos grandes
  if (hs) { hitstop = hs; camera.fov -= hs * 40; S.trauma = Math.min(1, S.trauma + hs * 3); }
  const rec = total > BEST.combo && total >= 500; if (total > BEST.combo) BEST.combo = total; saveBest();
  pop((rec ? '¡RÉCORD! ' : '') + (c.mult > 1 ? 'COMBO x' + c.mult + '  ' : '') + '+' + fmt(total) + (RACE.on && total >= 120 ? ' · TURBO' : ''), rec ? '#ff1f3d' : '#fff'); AU.sfx('bank', total, rec);
  if (RACE.on && total >= 120) raceTurbo(total);
}
// circuitos: el combo cobrado se convierte en velocidad (más combo, más empujón y más turbo)
function raceTurbo(total) {
  const fx = Math.sin(S.yaw), fz = Math.cos(S.yaw);
  if (total >= 600) { const lv = total >= 2500 ? 2 : 1; S.boostL = lv; S.boost = Math.max(S.boost, clamp(.6 + total / 2500, .6, 2.2)); turboKick(lv); AU.sfx('turbo', lv); S.trauma = Math.min(1, S.trauma + .3); return; }
  const k = clamp(total / 120, 1.5, 5); S.vx += fx * k; S.vz += fz * k; S.boost = Math.max(S.boost, .3 + total / 1500);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; spawn(i % 2 ? 0xffffff : 0xffe070, V(S.x, S.y + .5, S.z), V(Math.cos(a) * 9 - fx * 5, rnd(1, 3), Math.sin(a) * 9 - fz * 5), .25, .3, { basic: true }); }
}
function loseCombo() { if (S.combo) { pop('¡COMBO PERDIDO!', '#ff1f3d'); AU.sfx('lose'); } S.combo = null; }

// muro: cajas altas, barras y los laterales/traseras de rampas (por delante sí se puede subir)
function blocked(nx, nz) {
  const c = Math.cos(S.yaw), s = Math.sin(S.yaw);
  for (const [lx, lz] of FOOT) {
    const px = nx + lx * c + lz * s, pz = nz - lx * s + lz * c, ox = S.x + lx * c + lz * s, oz = S.z - lx * s + lz * c;
    // solo bloquea al entrar: si el coche ya está solapado (p. ej. cayó encima), puede salir
    let fh = null;   // altura del suelo bajo este punto del coche (en una rampa el morro va más alto que el centro)
    for (const b of GB.near(px, pz, qB2)) if (b.h - S.y > (b.floor ? 1.3 : .6) && !(b.y0 && S.y + 1.5 < b.y0) && Math.abs(px - b.x) <= b.hw && Math.abs(pz - b.z) <= b.hd && !(Math.abs(ox - b.x) <= b.hw && Math.abs(oz - b.z) <= b.hd)) {
      if (b.floor && S.grounded) { if (fh === null) fh = groundH(ox, oz, S.y + .6); if (b.h - fh <= 1.3) continue; }   // final de rampa que sube a una plataforma: se continúa
      return true;
    }
    if (!S.grind) for (const r of GR_.near(px, pz, qR2)) { const n = railNear(r, px, pz); if (n && n.d < .45 && n.h - S.y > .25 && n.h - S.y < 1.6) { const o = railNear(r, ox, oz); if (!(o && o.d < .45)) return true; } }
    for (const sf of GS.near(px, pz, qS2)) {
      const [u, v] = surfLocal(sf, px, pz); if (!surfIn(sf, u, v)) continue;
      const [uo, vo] = surfLocal(sf, ox, oz); if (surfIn(sf, uo, vo)) continue;
      if (uo < 0 && Math.abs(vo) <= sf.w / 2 + .5) continue;   // entra por delante
      if (surfH(sf, u) - S.y > .6 && !(sf.hang && S.y + 1.5 < surfH(sf, u) - .7)) return true;   // rampa colgada (.hang): por debajo se pasa
    }
  }
  return false;
}

function startTrick(id) {
  const T = TR[id], fx = Math.sin(S.yaw), fz = Math.cos(S.yaw), rx = -fz, rz = fx;
  if (S.grounded || S.grind) {
    const fromRail = !!S.grind;
    // desde la barra conserva la inercia de la barra (también la vertical: en una cuesta arriba sigue subiendo con ella)
    S.vy = Math.max(11.5, G * T.dur * .56) + (fromRail ? S.vy : 0); S.grounded = false; S.compV -= 3.5; S.trauma = Math.min(1, S.trauma + .2);
    if (fromRail) {   // con A/D (o un barrel roll) el salto sale de lado: así se cambia a la barra paralela
      const sl = ((K.KeyA || K.ArrowLeft) ? 1 : 0) - ((K.KeyD || K.ArrowRight) ? 1 : 0), f = sl ? -sl : (T.lat || 0);
      if (f) { const sp = Math.hypot(S.vx, S.vz) || 1, rx2 = -S.vz / sp, rz2 = S.vx / sp; S.vx += rx2 * f * 6.5; S.vz += rz2 * f * 6.5; }   // lateral respecto a la marcha por la barra (no al morro: en slides va de lado)
      S.vx += S.grind.r.vx || 0; S.vz += S.grind.r.vz || 0; S.lastRail = S.grind.r; S.grind = null; S.railCd = .2; S.railTrick = true;
    }
    else { S.railTrick = false; if (S.drifting && S.driftT > 1.1 && !S.combo) addCombo('DRIFT', Math.round(S.driftScore)); if (T.lat) { S.vx += rx * T.lat * 7.5; S.vz += rz * T.lat * 7.5; } dustRing(S.x, S.y, S.z, 16, 7); if (S.drifting) endDrift(true); }
    AU.sfx('jump'); AU.sfx('trick', trickAxis(T));
  } else AU.sfx('trick', trickAxis(T));
  S.trick = { T, t: 0, done: false };
}
function snapRail(dt) {
  if (S.railCd > 0) return false;
  for (const r of GR_.near(S.x, S.z, qR)) {
    if (r === S.skipRail) continue;
    const n = railNear(r, S.x, S.z); if (!n) continue;
    let t = r.closed ? n.s : clamp(n.s, .3, r.len - .3), q = railAt(r, t);
    const Fx = Math.sin(S.yaw), Fz = Math.cos(S.yaw), Rx = -Fz, Rz = Fx, wx = S.x - q.x, wz = S.z - q.z;
    const cr = q.dx * Fz - q.dz * Fx;   // seno del ángulo entre barra y coche
    let off, lat;
    if (Math.abs(cr) < .35) {   // casi paralela: imán lateral hacia la barra
      lat = -(wx * Rx + wz * Rz); off = 0;
      if (Math.abs(lat) < 3.6 && S.y > q.h - .55 && S.y < q.h + 5) { const k = Math.min(1, dt * 7); S.x += Rx * lat * k; S.z += Rz * lat * k; }
    } else {   // cruzada: dónde corta la barra al eje del coche
      const tc = (wx * Fz - wz * Fx) / cr; off = (wx * q.dz - wz * q.dx) / cr; lat = 0;
      if (Math.abs(tc) > 3) continue; t = r.closed ? t + tc : clamp(t + tc, .3, r.len - .3); q = railAt(r, t);
    }
    if (Math.abs(lat) > 2.8 || Math.abs(off) > 2.4) continue;
    const yb = q.h - .25, vR = (S.vx * q.dx + S.vz * q.dz) * q.dh;   // la barra sube/baja bajo el coche: se compara en relativo
    if (S.vy - vR > 1 || !(S.prevY - vR * dt >= yb - .6 && S.y <= yb + .7)) continue;
    // eje de apoyo: delantero, centro o trasero según dónde cae la barra (en paralelo: cayendo en picado = morro, a medio truco = cola)
    let axle = Math.abs(cr) < .35 ? (S.trick && !S.trick.done ? -1.4 : S.vy < -8 ? 1.4 : 0) : off > .7 ? 1.4 : off < -.7 ? -1.4 : 0;
    if (S.trick && !S.trick.done) { if (S.trick.t / S.trick.T.dur < .5) continue; finishTrick(); }
    grabRail(r, t, q, axle, yb); return true;
  }
  return false;
}
// auto-enganche: yendo rápido y alineado hacia una barra (p. ej. saliendo de una rampa), se sube sola en vez de chocar
function autoRail() {
  if (S.railCd > 0 || S.grind || S.wall || S.lip || S.mag) return false;
  const sp = Math.hypot(S.vx, S.vz); if (sp < 9) return false;
  if (S.trick && !S.trick.done && S.trick.t / S.trick.T.dur < .5) return false;
  const vx = S.vx / sp, vz = S.vz / sp;
  for (const ahead of [0, 1.2, 2.4]) {   // centro y morro: en barras empinadas el morro tropieza antes de que el centro llegue
    const px = S.x + vx * ahead, pz = S.z + vz * ahead;
    for (const r of GR_.near(px, pz, qR)) {
      if (r === S.skipRail || r.sky) continue;
      const n = railNear(r, px, pz); if (!n || n.d > (r.grab && n.s < 14 ? r.grab : 1.4)) continue;   // la entrada de un atajo engancha con más margen
      const q = railAt(r, n.s), cr = q.dx * vz - q.dz * vx; if (Math.abs(cr) > .5) continue;
      const vd = S.vx * q.dx + S.vz * q.dz, dir = Math.sign(vd);
      if (!r.closed && (dir > 0 ? r.len - n.s : n.s) < 2) continue;   // queda barra por delante
      const t = r.closed ? n.s - dir * ahead : clamp(n.s - dir * ahead, .3, r.len - .3), q0 = railAt(r, t), yb = q0.h - .25;
      const rel = q.h - S.y; if (rel < -1.2 || rel > 2.4 || yb - S.y > 1.6) continue;   // a la altura del coche: ni muy alta ni ya por debajo
      if (S.trick && !S.trick.done) finishTrick();
      grabRail(r, t, q0, 0, yb); return true;
    }
  }
  return false;
}
function grabRail(r, t, q, axle, yb) {
  const Fx = Math.sin(S.yaw), Fz = Math.cos(S.yaw);
  {
    const vd = (S.vx - (r.vx || 0)) * q.dx + (S.vz - (r.vz || 0)) * q.dz; let dir = Math.sign(vd);   // en barras que se mueven (tren, ballena...) cuenta la velocidad relativa
    if (Math.abs(vd) < 3) dir = Math.sign(Math.sin(S.yaw) * q.dx + Math.cos(S.yaw) * q.dz) || 1;
    const railYaw = Math.atan2(q.dx * dir, q.dz * dir), a = angDiff(S.yaw, railYaw), slide = Math.abs(a) > .75 && Math.abs(a) < 2.4;
    let spd = Math.max(Math.abs(vd), 11);
    if (S.trick) {   // truco cayendo en barra = acelerón (más fuerte si saltaste desde la propia barra)
      spd = Math.min(75, spd + (S.railTrick ? 11 : 6)); S.boost = .7; pop('¡ACELERÓN!', '#ff1f3d'); AU.sfx('railBoost');
    }
    if (S.lastRail && S.lastRail !== r) { const p = addCombo('TRANSFER', 300); showTrick('¡TRANSFER!', p); S.trauma = Math.min(1, S.trauma + .15); }   // de una barra a otra sin tocar el suelo
    S.lastRail = null; S.railTrick = false; S.skipRail = null; awardSpin();
    S.grind = { r, dir, t, spd, slide, side: Math.sign(a) || 1, back: Math.abs(a) >= 2.4, axle, bal: rnd(-.2, .2), balV: rnd(-.6, .6), time: 0 };
    S.trick = null; S.vflip = null; S.grounded = false; S.vy = 0; S.x = q.x - Fx * axle; S.z = q.z - Fz * axle; S.y = yb; S.drifting = false;
    const GN = axle > 0 ? (slide ? 'NOSESLIDE' : 'NOSEGRIND') : axle < 0 ? (slide ? 'TAILSLIDE' : '5-0 GRIND') : (slide ? 'BOARDSLIDE' : 'GRIND');
    addCombo(GN, axle ? 200 : 150); S.cat = false;
    if (r.boss) { pop('¡ENCIMA DEL JEFE!', '#ff1f3d'); addCombo('JEFE', 400); } else if (r.sky) { pop('BARRA INFINITA', '#fff'); AU.sfx('sky'); } else if (r.label) { pop(r.label, '#fff'); addCombo(r.comboName, r.comboPts); }
    S.compV += 2; S.trauma = Math.min(1, S.trauma + .15);
    AU.sfx('grindOn', railMat(r), axle);
  }
}
function finishTrick() { const T = S.trick.T; S.trick.done = true; const p = addCombo(T.name, T.pts); showTrick(T.name + (p < T.pts ? ' ↓' : ''), p); S.sinceDone = 0; AU.sfx('trickDone', S.combo.mult); }
// ---- manual: S+W en el suelo, el coche va a dos ruedas y mantiene vivo el combo ----
function manualStart() { S.manual = { t: 0, bal: rnd(-.15, .15), balV: rnd(-.5, .5) }; showTrick('MANUAL', addCombo('MANUAL', 120)); AU.sfx('manual'); }
function manualStep(dt, thr, brk, hb, vf, sIn) {
  const want = thr && brk && !hb && vf > 6 && !S.drifting;
  if (!S.manual) { if (!want) return false; manualStart(); }
  if (!want) { endManual(true); return false; }
  const m = S.manual; m.t += dt; if (S.combo) S.combo.pts += 90 * dt;
  if (balStep(m, dt, sIn, .9 + m.t * .12)) { endManual(false); return false; }
  return true;
}
function endManual(ok) {
  S.manual = null;
  if (ok) bankCombo(); else { S.trauma = 1; S.compV += 3; loseCombo(); pop('¡TE CAÍSTE DEL MANUAL!', '#ff1f3d'); AU.sfx('manualFall'); }
}
// ---- wallride: tocar la pared de un edificio en el aire con velocidad la recorre unos metros ----
const turnWallNear = (x, z) => GB.near(x, z, qB3).some(b => b.turn);
function tryWall(nx, nz) {
  if (S.railCd > 0 || S.y < .3) return false;
  for (const b of GB.near(nx, nz, qB3)) {
    if (b.floor || b.h < 6 || b.hw < 2 || b.hd < 2 || S.y > b.h - 1.5 || (b.y0 && S.y + 1 < b.y0) || (S.grounded && !b.turn)) continue;
    const ex = Math.abs(nx - b.x) - b.hw, ez = Math.abs(nz - b.z) - b.hd;
    if (Math.max(ex, ez) > 3.5 || Math.max(ex, ez) < -.5 || Math.min(ex, ez) > -1) continue;
    const alongX = ez > ex, n = alongX ? [0, Math.sign(nz - b.z)] : [Math.sign(nx - b.x), 0];
    // dirección a lo largo de la pared: la de la velocidad, o la del morro si vas casi de frente
    const sp = Math.hypot(S.vx, S.vz); let vt = alongX ? S.vx : S.vz;
    if (b.turn) {   // pared de giro: siempre te lleva hacia su lado (aunque llegues de frente o rodando), con un saltito
      const td = alongX ? b.turn[0] : b.turn[1]; if (!td || sp < 5) return false;
      if (S.trick && !S.trick.done) finishTrick();
      const spd = Math.max(14, sp * .95);
      S.grounded = false; S.drifting && endDrift(true); S.manual = null;
      S.airYaw = 0; S.wall = { b, n, alongX, tx: alongX ? td : 0, tz: alongX ? 0 : td, spd, t: 0, face: alongX ? b.z + n[1] * b.hd : b.x + n[0] * b.hw };
      S.vy = clamp(Math.max(S.vy, 0) * .4 + 3.5, 3.5, 6); S.trick = null; S.vflip = null; S.trauma = Math.min(1, S.trauma + .2);
      showTrick('GIRO EN PARED', addCombo('WALLRIDE', 250)); AU.sfx('wallOn');
      return true;
    }
    if (Math.abs(vt) < 6) { const ft = alongX ? Math.sin(S.yaw) : Math.cos(S.yaw); if (sp < 8 || Math.abs(ft) < .2) return false; vt = Math.sign(ft) * sp; }
    // un barrel roll hacia la pared siempre engancha (cuenta como hecho); otros trucos, a partir de la mitad
    if (S.trick && !S.trick.done) { if (!S.trick.T.lat && S.trick.t / S.trick.T.dur < .5) return false; finishTrick(); }
    const d = Math.sign(vt), spd = Math.max(Math.abs(vt), sp * .85);
    S.airYaw = 0; S.wall = { b, n, alongX, tx: alongX ? d : 0, tz: alongX ? 0 : d, spd, t: 0, face: alongX ? b.z + n[1] * b.hd : b.x + n[0] * b.hw };
    S.vy = clamp(Math.max(S.vy, 0) + 5 + spd * .15, 7, 13);   // sube por la pared
    S.trick = null; S.vflip = null; S.trauma = Math.min(1, S.trauma + .2);
    showTrick('WALLRIDE', addCombo('WALLRIDE', 250)); AU.sfx('wallOn');
    return true;
  }
  return false;
}
function wallStep(dt) {
  if (S.wall.trk) { trackWallStep(dt); return; }
  const w = S.wall; w.t += dt; w.spd = Math.max(8, w.spd - 4 * dt);
  S.vy -= G * .26 * dt; S.y += S.vy * dt;
  S.x += w.tx * w.spd * dt; S.z += w.tz * w.spd * dt;
  if (w.alongX) S.z = w.face + w.n[1] * .8; else S.x = w.face + w.n[0] * .8;
  S.vx = w.tx * w.spd; S.vz = w.tz * w.spd; S.w = 0;
  S.yaw += angDiff(Math.atan2(w.tx, w.tz), S.yaw) * Math.min(1, dt * 12);
  if (S.combo) S.combo.pts += (100 + w.spd * 2) * dt;
  const wp = V(w.alongX ? S.x : w.face, S.y + .7, w.alongX ? w.face : S.z);
  for (let i = 0; i < 2; i++) spawn(sparkColor(CAR.cfg, i, CAR.neonHex), wp, V(-S.vx * .2 + w.n[0] * 3 + rnd(-2, 2), rnd(-2, 3), -S.vz * .2 + w.n[1] * 3 + rnd(-2, 2)), .3, .13, { g: 18, basic: true });
  const along = w.alongX ? Math.abs(S.x - w.b.x) - w.b.hw : Math.abs(S.z - w.b.z) - w.b.hd;
  if (pressed.Space) exitWall(true);
  else if (along > -.5 || w.t > 2 || S.y > w.b.h - .8 || (w.t > .3 && S.y < groundH(S.x, S.z, S.y + .6) + .4)) exitWall(false);
}
// ---- lianas (atajo de Yucatán): al final de una, salto en arco hasta el principio de la siguiente (se ve el vuelo; antes era un salto instantáneo) ----
const LEAF = [0x5ad06a, 0x3a9a4a, 0x9dff7a, 0x2a7a3a];
function leafBurst(x, y, z, n, vx = 0, vz = 0) { for (let i = 0; i < n; i++) spawn(LEAF[i % 4], V(x + rnd(-1, 1), y + rnd(-.5, 1.5), z + rnd(-1, 1)), V(vx * .3 + rnd(-5, 5), rnd(-1, 6), vz * .3 + rnd(-5, 5)), rnd(.7, 1.3), rnd(.18, .34), { g: 5 }); }
function hopStart(g, L) {
  const t1 = Math.min(2.5, L.len * .2), q = railAt(L, t1), dx = q.x - S.x, dz = q.z - S.z, d = Math.hypot(dx, dz), sp = Math.max(g.spd, 18);
  S.hop = { g, L, t1, t: 0, T: clamp(d / sp, .3, 1.1), x0: S.x, y0: S.y, z0: S.z, x1: q.x, y1: q.h - .25, z1: q.z, top: clamp(d * .16, 1.4, 4) };
  const r = g.r; S.grind = null; S.grounded = false; S.trauma = Math.min(1, S.trauma + .15);
  leafBurst(S.x, S.y + .6, S.z, 26, S.vx, S.vz); AU.sfx('liana');
  showTrick(r.linkName || '¡LIANA!', addCombo(r.linkCombo || 'LIANA', 300));
}
function hopStep(dt) {
  const h = S.hop; h.t += dt; const f = Math.min(1, h.t / h.T), px = S.x, py = S.y, pz = S.z;
  S.x = h.x0 + (h.x1 - h.x0) * f; S.z = h.z0 + (h.z1 - h.z0) * f; S.y = h.y0 + (h.y1 - h.y0) * f + h.top * 4 * f * (1 - f);
  if (dt > 0) { S.vx = (S.x - px) / dt; S.vy = (S.y - py) / dt; S.vz = (S.z - pz) / dt; }
  S.yaw += angDiff(Math.atan2(h.x1 - h.x0, h.z1 - h.z0), S.yaw) * Math.min(1, dt * 10); S.w = 0;
  if (Math.random() < .6) spawn(LEAF[Math.random() * 4 | 0], V(S.x, S.y + .9, S.z), V(rnd(-2, 2), rnd(0, 2), rnd(-2, 2)), .9, .2, { g: 4 });
  if (f < 1) return;
  const g = h.g; S.hop = null; S.grind = g; g.r = h.L; g.t = h.t1; g.dir = 1; g.spd = Math.max(g.spd, 18); g.time = 0;
  leafBurst(S.x, S.y + .6, S.z, 18, S.vx, S.vz); AU.sfx('grindOn', railMat(h.L), g.axle);
}
function exitWall(jump) {
  const w = S.wall; S.wall = null; S.railCd = .25;
  const k = jump ? 9 : 4; S.vx += w.n[0] * k; S.vz += w.n[1] * k;
  if (jump) { S.vy = Math.max(S.vy, 0) + 10; AU.sfx('wallJump'); }
  if (w.trk) {   // salto de pared (paredes de wallride de los circuitos y del borde de la ciudad): empujón hacia delante y truco propio
    if (jump && w.t > .15) { const sp = Math.hypot(S.vx, S.vz) || 1; S.vx += S.vx / sp * 7; S.vz += S.vz / sp * 7; S.boost = Math.max(S.boost, .7); turboKick(1, 'wall'); AU.sfx('wallKick');
      const wp = V(S.x - w.n[0] * 1.1, S.y + .6, S.z - w.n[1] * 1.1); for (let k = 0; k < 30; k++) spawn(k % 3 ? 0xf2c230 : 0xffffff, wp, V(w.n[0] * rnd(4, 12) + rnd(-3, 3), rnd(-2, 7), w.n[1] * rnd(4, 12) + rnd(-3, 3)), rnd(.3, .6), rnd(.12, .26), { g: 20, basic: true });   // chispas y polvo contra la pared
      showTrick('¡SALTO DE PARED!', addCombo('SALTO DE PARED', 300)); if (AUTO.on) AUTO.st.wallJ++; }
    return;
  }
  if (w.alongX) S.z = w.face + w.n[1] * 1.05; else S.x = w.face + w.n[0] * 1.05;
}
// ---- paredes de wallride que siguen un trazado (fuera de las curvas de los circuitos y el borde de la ciudad): entras rodando junto a ellas ----
// src: { cl (puntos a 1 m con x, z, dx, dz, y), closed, off (desplazamiento lateral del coche respecto a cl), wsd (lado de la pared respecto al coche, ±1 en la izquierda (-dz, dx)), ok(i) (hay pared), y(i) (suelo) }
const raceWallSrc = sd => { const R = RACE.R; return { cl: R.cl, closed: true, off: sd * (R.HWS - .85), wsd: sd, ok: i => R.edge[R.si(sd)][i] === 2, y: i => R.cl[i].y }; };
function trackWallStart(i, sd, tan, src = raceWallSrc(sd)) {
  const p = src.cl[i], [lx, lz] = [-p.dz, p.dx], so = src.wsd, dir = Math.sign(tan) || 1, sp = Math.hypot(S.vx, S.vz);
  if (S.trick && !S.trick.done) finishTrick();
  S.grounded = false; if (S.drifting) endDrift(true); S.manual = null; S.airYaw = 0; S.trick = null; S.vflip = null;
  S.wall = { trk: true, src, s: i, dir, n: [-lx * so, -lz * so], spd: Math.max(16, sp * .95), t: 0 };
  S.vy = clamp(Math.max(S.vy, 0) * .5 + 6, 6, 11); S.trauma = Math.min(1, S.trauma + .2);
  showTrick('WALLRIDE', addCombo('WALLRIDE', 250)); AU.sfx('wallOn');
  if (AUTO.on && RACE.on) AUTO.st.walls++;
}
function trackWallStep(dt) {
  const w = S.wall, src = w.src, CL = src.cl, N = CL.length; w.t += dt; w.spd = src.long ? Math.max(22, w.spd - 1.5 * dt) : Math.max(10, w.spd - 3 * dt);
  if (src.long) { const gy0 = src.y(clamp(Math.round(w.s), 0, N - 1)); S.vy += ((gy0 + 1.5 - S.y) * 4 - S.vy) * Math.min(1, dt * 5); }   // muro largo de un atajo: se va entero a media altura
  else S.vy -= G * .26 * dt;
  S.y += S.vy * dt;
  w.s += w.dir * w.spd * dt; if (src.closed) w.s = (w.s + N) % N; else if (w.s < 0 || w.s > N - 1) { exitWall(false); return; }
  const i = Math.round(w.s) % N, p = CL[i], lx = -p.dz, lz = p.dx, o = src.off, so = src.wsd, gy = src.y(i);
  S.x = p.x + lx * o; S.z = p.z + lz * o; w.n[0] = -lx * so; w.n[1] = -lz * so;
  const tx = p.dx * w.dir, tz = p.dz * w.dir; S.vx = tx * w.spd; S.vz = tz * w.spd; S.w = 0;
  S.yaw += angDiff(Math.atan2(tx, tz), S.yaw) * Math.min(1, dt * 12);
  if (S.combo) S.combo.pts += (100 + w.spd * 2) * dt;
  const wp = V(S.x - w.n[0] * .9, S.y + .7, S.z - w.n[1] * .9);
  for (let k = 0; k < 2; k++) spawn(sparkColor(CAR.cfg, k, CAR.neonHex), wp, V(-S.vx * .2 + w.n[0] * 3 + rnd(-2, 2), rnd(-2, 3), -S.vz * .2 + w.n[1] * 3 + rnd(-2, 2)), .3, .13, { g: 18, basic: true });
  if (pressed.Space) exitWall(true);
  else if (!src.ok(i) || (!src.long && (w.t > 2.2 || S.y > gy + 4.4 || (w.t > .3 && S.y < gy + .35)))) exitWall(false);
}
// ---- ciudad: el borde norte, este y oeste es una pared de wallride continua (roja y blanca, esquinas redondeadas); el sur es el muelle ----
const CWALL = (() => {
  const W = 270.5, Rc = 14, zS = -252, cl = [], c = W - Rc;
  const seg = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L)); for (let k = 0; k < n; k++) { const t = k / n; cl.push({ x: ax + (bx - ax) * t, z: az + (bz - az) * t }); } };
  const arc = (cx, cz, a0, a1) => { const n = Math.round(Math.abs(a1 - a0) * Rc); for (let k = 0; k < n; k++) { const a = a0 + (a1 - a0) * k / n; cl.push({ x: cx + Math.cos(a) * Rc, z: cz + Math.sin(a) * Rc }); } };
  seg(-W, zS, -W, c); arc(-c, c, Math.PI, Math.PI / 2); seg(-c, W, c, W); arc(c, c, Math.PI / 2, 0); seg(W, c, W, zS); cl.push({ x: W, z: zS });
  for (let i = 0; i < cl.length; i++) { const a = cl[Math.max(0, i - 1)], b = cl[Math.min(cl.length - 1, i + 1)], d = Math.hypot(b.x - a.x, b.z - a.z) || 1; cl[i].dx = (b.x - a.x) / d; cl[i].dz = (b.z - a.z) / d; cl[i].y = 0; }
  // en sentido horario visto desde arriba (oeste → norte → este) la izquierda (-dz, dx) mira hacia fuera: el coche va a la derecha (off < 0)
  for (let i = 0; i < cl.length; i += 2) {
    const p = cl[i], yaw = Math.atan2(p.dx, p.dz), x = p.x - p.dz * .1, z = p.z + p.dx * .1;
    const o = part(world, .8, 5, 2.3, (i >> 2) % 2 ? 0xd83a4a : 0xf4f4e8, x, 2.5, z, false); o.rotation.y = yaw;
    const h = part(world, .89, 5.09, 2.39, 0, x, 2.5, z, false, HULL); h.rotation.y = yaw;
    const g = part(world, .9, .16, 2.3, 0, x, 4.98, z, false, glow(0xf2c230)); g.rotation.y = yaw;
  }
  const src = { cl, closed: false, off: -1.3, wsd: 1, ok: i => i > 1 && i < cl.length - 2, y: () => 0 };
  return { cl, src, W };
})();
// choque y entrada: el coche no pasa la pared; si llega rodando junto a ella con velocidad, sube solo (como en las curvas de los circuitos)
function cityWallEdge() {
  if (RACE.on || AIR.on || S.wall || S.grind || S.y > 4.6) return;
  if (Math.abs(S.x) < 262 && S.z < 262) return;
  const cl = CWALL.cl; let bi = -1, bd = 1e9;
  for (let i = 0; i < cl.length; i += 2) { const d = (S.x - cl[i].x) ** 2 + (S.z - cl[i].z) ** 2; if (d < bd) { bd = d; bi = i; } }
  if (bd > 36) return;
  for (const j of [bi - 1, bi + 1]) if (cl[j]) { const d = (S.x - cl[j].x) ** 2 + (S.z - cl[j].z) ** 2; if (d < bd) { bd = d; bi = j; } }
  const p = cl[bi], lx = -p.dz, lz = p.dx, off = (S.x - p.x) * lx + (S.z - p.z) * lz;   // off < 0: dentro de la ciudad
  if (off < -1.3 || bi < 2 || bi > cl.length - 3) return;
  const vn = S.vx * lx + S.vz * lz, tan = S.vx * p.dx + S.vz * p.dz;
  if (Math.abs(tan) > 12 && vn > .5 && S.railCd <= 0) { trackWallStart(bi, -1, tan, CWALL.src); return; }   // al salir, un respiro antes de volver a engancharse
  S.x += lx * (-1.3 - off); S.z += lz * (-1.3 - off);
  if (vn > 0) { S.vx -= lx * vn * 1.2; S.vz -= lz * vn * 1.2; if (vn > 5) { S.trauma = Math.min(1, S.trauma + vn / 40); AU.sfx('crash', clamp(vn / 25, .2, .7)); } }
}

function step(dt) {
  const thr = K.KeyW || K.ArrowUp, brk = K.KeyS || K.ArrowDown, hb = K.Space;
  const sIn = ((K.KeyA || K.ArrowLeft) ? 1 : 0) - ((K.KeyD || K.ArrowRight) ? 1 : 0);
  S.sSm += (sIn - S.sSm) * Math.min(1, dt * (sIn ? 7 : 10));
  if (RACE.on && (pressed.KeyP || pressed.KeyO)) { const p = pressed.KeyP; pressed.KeyP = pressed.KeyO = false; raceRespawn(p); return; }
  if (pressed.KeyP) { pressed.KeyP = false; reset(); N.cur = N.run = N.guide = N.last = null; return; }
  if (pressed.KeyO) { pressed.KeyO = false; restartPiece(); return; }
  if (S.grounded || S.wall) S.skipRail = null;
  if (pressed.Space && S.grounded && !S.grind && !S.lip) AU.sfx('hand');
  S.prevY = S.y; S.railCd = Math.max(0, S.railCd - dt); S.sinceDone += dt;
  // trucos (suelo, barra o aire)
  for (const [code, q] of [['KeyQ', true], ['KeyE', false]]) if (pressed[code] && !S.lip && !S.mag && (!S.trick || S.trick.done)) { if (S.wall) exitWall(true); startTrick(pickTrick(q)); }
  pressed.KeyQ = pressed.KeyE = false;
  // 1 en el aire: abre el paracaídas a mano (u otra vez para soltarlo; entonces no se vuelve a abrir solo hasta tocar algo)
  // pulsado en una barra o pared (justo antes de saltar) se guarda medio segundo y se abre al despegar
  if (pressed.Digit1 || pressed.Numpad1) { pressed.Digit1 = pressed.Numpad1 = false;
    if (S.chute) { S.chute = null; S.chuteCut = true; S.chuteReq = 0; AU.sfx('grindOff'); }
    else S.chuteReq = S.grounded ? 0 : .6; }
  if (S.chuteReq > 0) { S.chuteReq -= dt; if (!S.chute && !S.grounded && !S.grind && !S.wall && !S.lip && !S.mag && !S.vflip && !S.cat && !S.slam) { S.chuteReq = 0; S.chuteCut = false; openChute(); } }
  let fx = Math.sin(S.yaw), fz = Math.cos(S.yaw), rx = -fz, rz = fx;
  let vf = S.vx * fx + S.vz * fz, vl = S.vx * rx + S.vz * rz;
  const spd0 = Math.hypot(vf, vl);
  let hitImp = 0;

  if (S.grind || S.wall || S.lip || S.mag) { S.chute = null; S.apex = null; S.chuteCut = false; }   // barra, pared, tubo o imán: se pliega y la caída se mide de nuevo desde ahí
  if (S.grind) {
    // ---- grind: avanza por la barra, sin perder la dirección ----
    const g = S.grind, r = g.r;
    let q = railAt(r, g.t);
    g.spd = clamp(g.spd + ((thr ? 5 : 0) - 1.2 - G * q.dh * g.dir * .5) * dt, 5, 75); if (r.lift) g.spd = Math.max(g.spd, r.lift); g.t += g.dir * g.spd * dt;   // cuesta abajo acelera
    if (r.closed) g.t = ((g.t % r.len) + r.len) % r.len;
    q = railAt(r, g.t);
    const base = Math.atan2(q.dx * g.dir, q.dz * g.dir) + (g.slide ? g.side * Math.PI / 2 : g.back ? Math.PI : 0);
    S.yaw += angDiff(base, S.yaw) * Math.min(1, dt * 14); S.w = 0;
    S.x = q.x - Math.sin(S.yaw) * g.axle; S.z = q.z - Math.cos(S.yaw) * g.axle; S.y = q.h - .25;
    S.vx = q.dx * g.dir * g.spd; S.vz = q.dz * g.dir * g.spd; S.vy = q.dh * g.dir * g.spd;
    S.combo.pts += (120 + g.spd * 3) * dt;
    g.time += dt;
    const cp = V(q.x, q.h + .1, q.z);
    for (let i = 0; i < 3; i++) spawn(sparkColor(CAR.cfg, i, CAR.neonHex), cp, V(-S.vx * .25 + rnd(-3, 3), rnd(1, 5), -S.vz * .25 + rnd(-3, 3)), .35, .13, { g: 22, basic: true });
    const ck = (r.np || r.cut) && !r.metal && !r.boss && !r.moving ? .5 : 1;   // los atajos, igual   // cables (largos, sin postes): el equilibrio se va al rojo la mitad de rápido
    if (balStep(g, dt, sIn, ck * (1 + g.time * .1 * ck + g.spd / 60))) {   // perdió el equilibrio: cae hacia ese lado
      const k = Math.sign(g.bal) * 6; S.vx += r.vx || 0; S.vz += r.vz || 0; S.grind = null; S.vy = 4; S.railCd = .5; S.vx += rx * k; S.vz += rz * k;
      S.trauma = .8; loseCombo(); pop('¡TE CAÍSTE!', '#ff1f3d'); AU.sfx('grindFall');
    } else if (pressed.Space) {   // bajarse de la barra
      const sp = Math.hypot(S.vx, S.vz) || 1, k = -sIn * 7; S.lastRail = r; S.grind = null; S.vy = 7; S.railCd = .3; const ux = -S.vz / sp, uz = S.vx / sp; S.vx += ux * k + (r.vx || 0); S.vz += uz * k + (r.vz || 0); AU.sfx('grindOff');
    } else if (r.link && r.swing && g.t >= r.len) {   // liana: salto en arco hasta la siguiente
      hopStart(g, r.link);
    } else if (r.link && g.t >= r.len) {   // la barra-ascensor desemboca en la barra infinita
      const L = r.link, n = railNear(L, S.x, S.z), q2 = railAt(L, n.s); g.r = L; g.t = n.s; g.dir = Math.sign(S.vx * q2.dx + S.vz * q2.dz) || 1;
      pop(r.linkName || 'BARRA INFINITA', '#fff'); addCombo(r.linkCombo || 'CIELO', 300); AU.sfx('sky');
    } else if (!r.closed && (g.t <= 0 || g.t >= r.len)) { S.vx += r.vx || 0; S.vz += r.vz || 0; S.lastRail = S.skipRail = r; S.grind = null; S.vy = 3.5 + Math.max(0, S.vy); S.railCd = .05; AU.sfx('grindOff'); }   // al acabarse: otra barra justo delante (otro vagón, otro tramo) se puede coger ya
  } else if (S.hop) {
    hopStep(dt);
  } else if (S.mag) {
    magStep(dt);
  } else if (S.wall) {
    wallStep(dt);
  } else if (S.lip) {
    lipStep(dt, sIn);
  } else {
    if (S.grounded) {
      if (!manualStep(dt, thr, brk, hb, vf, sIn)) {
      if (thr) { if (vf < 0) vf += 30 * dt; else vf += ACC * (1 - clamp(vf / VMAX, 0, 1) ** 2) * dt; }
      if (brk) { if (vf > .5) vf -= 34 * dt; else vf = Math.max(vf - 14 * dt, -12); }
      if (!thr && !brk) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 3.5 * dt);
      }
      vf -= vf * .1 * dt;
      if (S.boost > 0) vf += (S.boostL === 2 ? 58 : S.boostL === 1 ? 42 : 26) * dt;
      const spdK = clamp(Math.abs(vf) / 7, 0, 1), hiK = 1 - .38 * clamp(Math.abs(vf) / VMAX, 0, 1);
      let tw = S.sSm * 2.4 * (SET.sens / 100) * spdK * hiK * (vf < -.5 ? -1 : 1) * (S.manual ? .5 : 1);
      if (hb) tw *= 1.8; else if (S.drifting) tw *= 1.4;
      if (S.drifting && S.slip > .85) tw *= clamp((1.25 - S.slip) / .4, -.6, 1);   // contravolante automático: el derrape no se convierte en trompo
      S.w += (tw - S.w) * Math.min(1, dt * (S.drifting || hb ? 5 : 12));
      const gt = (hb ? .8 : S.drifting ? 2.3 * CAR.tune.drift : 13) * (RACE.on ? RACE.grip : 1);   // puesta a punto: más derrape = menos agarre al cruzar · nieve: menos agarre
      S.grip = gt < S.grip ? gt : S.grip + (gt - S.grip) * Math.min(1, dt * 2.5);
      const vl0 = vl; vl *= Math.exp(-S.grip * dt);
      if (vf > 2 && vf < VMAX * 1.05 && S.grip < 12.5) vf += Math.abs(vl0 - vl) * .6;   // al recuperar agarre, la velocidad lateral pasa a la marcha
      if (hb || S.drifting) { const m = spd0 * (1 - (hb ? .12 : .05) * dt); if (vf > 2) vf = Math.sqrt(Math.max(0, m * m - vl * vl)); }
    } else {
      S.spinK = sIn ? Math.min(1, S.spinK + dt * 2.5) : 0;
      if (!S.vflip) S.w += (S.sSm * (1.6 + S.spinK * 4) * (SET.sens / 100) * (S.chute ? .3 : 1) - S.w) * Math.min(1, dt * 5);   // con paracaídas solo se gira despacio
      if (!S.cat) vf -= vf * .05 * dt;
      if (S.chute) { const k = Math.exp(-.8 * dt); vf *= k; vl *= k; }   // el paracaídas frena también en horizontal   // la catapulta no pierde velocidad: cae justo en el destino
    }
    S.vx = fx * vf + rx * vl; S.vz = fz * vf + rz * vl;
    if (S.grounded) {   // la gravedad tira cuesta abajo en rampas y tubos
      const [hx, hz] = gradH(S.x, S.z, S.y + .6), g2 = hx * hx + hz * hz;
      if (g2 > .001 && g2 < 40) { S.vx -= G * hx / (1 + g2) * dt; S.vz -= G * hz / (1 + g2) * dt; }
    }
    if (S.vflip) { const v = S.vflip; v.t += dt; const p = clamp(v.t / v.dur, 0, 1); S.yaw = v.from + v.dir * Math.PI * (p * p * (3 - 2 * p)); }
    else { S.yaw += S.w * dt; if (!S.grounded) S.airYaw += S.w * dt; }

    // movimiento con colisiones por ejes
    const ox = S.x, oz = S.z, nx = S.x + S.vx * dt, nz = S.z + S.vz * dt;
    if (autoRail()) { /* se sube a la barra */ }
    else {
      const blk = blocked(nx, nz);
      if (blk && (!S.grounded || turnWallNear(nx, nz)) && tryWall(nx, nz)) { /* entra en wallride (en las paredes de giro, también rodando) */ }
      else if (!blk) { S.x = nx; S.z = nz; }
      else if (!blocked(nx, S.z)) { S.x = nx; hitImp = Math.abs(S.vz); S.vz *= -.3; }
      else if (!blocked(S.x, nz)) { S.z = nz; hitImp = Math.abs(S.vx); S.vx *= -.3; }
      else { hitImp = Math.hypot(S.vx, S.vz); S.vx *= -.3; S.vz *= -.3; }
    }
    if (Math.abs(S.x) > WORLD) { S.x = clamp(S.x, -WORLD, WORLD); if (Math.abs(S.vx) > 3) BWALL.uHit.value = 1; hitImp = Math.max(hitImp, Math.abs(S.vx)); S.vx *= -.4; }
    // el borde del muelle es un muro a ras de suelo; por el aire (saltos, barra del barco, cable de la grúa) se puede pasar sobre el agua
    const zMin = AIR.on ? -466 : RACE.on ? -WORLD : S.grounded && S.y < .5 ? -SOUTH_LIMIT : -470;
    if (S.z > WORLD || S.z < zMin) { S.z = clamp(S.z, zMin, WORLD); if ((S.z >= WORLD || S.z <= -470) && Math.abs(S.vz) > 3) BWALL.uHit.value = 1; hitImp = Math.max(hitImp, Math.abs(S.vz)); S.vz *= -.4; }
    cityWallEdge();

    // cuarto de tubo: al cruzar la zona casi vertical sale hacia arriba y vuelve a caer en la curva
    if (S.grounded) for (const sf of GS.near(S.x, S.z, qS)) {
      if (sf.k !== 'q') continue; const uL = sf.R * .9, [u0] = surfLocal(sf, ox, oz), [u1, v1] = surfLocal(sf, S.x, S.z);
      if (!(u0 < uL && u1 >= uL && Math.abs(v1) <= sf.w / 2)) continue;
      const vn = S.vx * sf.s + S.vz * sf.c; if (vn < 2) continue;
      const hL = qpH(sf.R, uL), vy = Math.min(44, vn * 1.05 - 2); if (vy < 5) continue;   // cuanto más rápido entras, más alto sales
      if (K.Space) { lipStart(sf, v1); break; }
      S.x -= sf.s * (u1 - uL); S.z -= sf.c * (u1 - uL); S.y = hL;
      S.vy = vy; S.vx -= sf.s * (vn + 1.2); S.vz -= sf.c * (vn + 1.2); S.grounded = false;
      S.vflip = { from: S.yaw, t: 0, dur: 2 * S.vy / G, dir: S.sSm < 0 ? -1 : 1 }; S.w = 0; if (S.drifting) endDrift(true);
      AU.sfx('qp'); break;
    }
    // vertical
    const h = groundH(S.x, S.z, S.y + .6);
    if (S.grounded) {
      if (h < S.y - .15 - Math.max(0, -S.gvy) * dt * 1.5) { S.grounded = false; S.vy = clamp(S.gvy, 0, 24); if (S.drifting) endDrift(true); }
      else { S.gvy = (h - S.y) / dt; S.y = h; }
    }
    if (!S.grounded) {
      S.airT += dt; if (S.apex == null || S.y > S.apex) S.apex = S.y;
      // salto muy alto: a mitad de la caída se abre el paracaídas (no en tubos, catapulta, caída del taller ni con un truco a medias)
      if (!S.chute && !S.chuteCut && S.vy < 0 && !S.vflip && !S.cat && !S.slam && (!S.trick || S.trick.done) && S.apex - h > CHUTE_MIN && S.y < h + (S.apex - h) * .5) openChute();
      if (S.chute) { S.chute.t += dt; S.vy += (CHUTE_VY - S.vy) * Math.min(1, dt * 3.2 * Math.min(1, S.chute.t / .25)); }   // tirón progresivo hasta la velocidad de bajada
      else S.vy -= G * dt;
      S.y += S.vy * dt;
      if (S.trick && !S.trick.done) { S.trick.t += dt * CAR.tune.spin; if (S.trick.t >= S.trick.T.dur) finishTrick(); }
      if (!snapRail(dt) && S.y <= h) { if (h < .5 && inWater(S.x, S.z)) { splash(); return; } land(h); }
    } else { S.airT = 0; S.apex = null; S.chute = null; S.chuteCut = false; }
    if (S.grounded && S.y < .5 && inWater(S.x, S.z)) { splash(); return; }
  }
  if (S.grind && S.trick) S.trick = null;
  if (S.manual && !S.grounded) S.manual = null;   // despegó a medio manual: el combo sigue en el aire
  pressed.Space = false;
  S.boost = Math.max(0, S.boost - dt); S.turboCd = Math.max(0, (S.turboCd || 0) - dt);   // cooldown tras lanzar turbo de derrape
  if (S.boost <= 0) S.boostL = 0;

  if (hitImp > 4) {
    S.trauma = Math.min(1, S.trauma + hitImp / 25); S.w += rnd(-1, 1) * hitImp * .08; S.compV += hitImp * .08;
    const p = toWorld(0, .6, 2.3); for (let i = 0; i < 14; i++) spawn(i % 2 ? 0xffe070 : 0xffffff, p, V(rnd(-6, 6), rnd(2, 8), rnd(-6, 6)), .4, .14, { g: 25, basic: true });
    AU.sfx(BWALL.uHit.value > .9 ? 'holoZap' : 'crash', ...(BWALL.uHit.value > .9 ? [S.x, S.y + 1, S.z] : [clamp(hitImp / 25, .2, 1)])); if (S.drifting) endDrift(false);
  }

  // derrape
  fx = Math.sin(S.yaw); fz = Math.cos(S.yaw); vf = S.vx * fx + S.vz * fz; vl = S.vx * -fz + S.vz * fx;
  const spd = Math.hypot(S.vx, S.vz), slip = Math.atan2(Math.abs(vl), vf + .01);   // marcha atrás da > 90°: no es derrape
  let gHC = null; const getGradH = () => gHC || (gHC = gradH(S.x, S.z, S.y + .6));
  if (!S.drifting && S.grounded && spd > 9 && vf > 4 && (slip > .22 || (hb && Math.abs(S.sSm) > .3 && slip > .1))) { S.drifting = true; S.driftT = 0; S.turboT = 0; S.driftScore = 0; S.noDrift = 0; AU.sfx('driftOn'); }
  if (S.drifting && !S.grounded) endDrift(true);   // en el aire, en barra o en un tubo no se acumula derrape
  if (S.drifting) {
    const [gx, gz] = getGradH();
    if (gx * gx + gz * gz > .1) endDrift(true);   // en rampas/tubos la gravedad empuja de lado: no es un derrape
  }
  if (S.drifting) {
    if (!thr && (S.turboT || 0) > TB_LO) { endDrift(true); }   // soltar W con turbo cargado: se dispara ya
  }
  if (S.drifting) {
    if ((S.driftT < 1.1 && S.driftT + dt >= 1.1) || (S.driftT < 2.6 && S.driftT + dt >= 2.6)) AU.sfx('turboReady', S.driftT < 1.1 ? 1 : 2);
    S.driftT += dt; if (!(S.turboCd > 0)) S.turboT = Math.min(TB_MAX, (S.turboT || 0) + dt * CAR.tune.turbo); S.driftScore += slip * spd * dt * 14; if (S.combo) S.combo.pts += slip * spd * dt * 6;
    if (slip < .1 || spd < 5 || vf < 1 || (slip > 1.35 && !hb)) { S.noDrift += dt; if (S.noDrift > .25) endDrift(true); } else S.noDrift = 0;
  }
  S.slip = S.drifting ? slip : 0;
  // tocar suelo plano cobra el combo, pero con un margen: da tiempo a enlazar con la barra, el salto o el manual siguiente
  if (S.combo && S.grounded && !S.drifting && !S.manual && !S.lip && !S.grind) { const [gx, gz] = getGradH(); if (gx * gx + gz * gz < .1) { S.bankT = (S.bankT || 0) + dt; if (S.bankT > BANK_GRACE) bankCombo(); } } else S.bankT = 0;
  const tT = S.turboT || 0, lvl = !S.drifting ? 0 : tT > TB_HI ? 2 : tT > TB_LO ? 1 : 0;

  // suspensión, inclinación con la superficie y squash
  const aF = (vf - S.prevVf) / Math.max(dt, 1e-3); S.prevVf = vf;
  let pT;
  if (S.vflip) { const p = clamp(S.vflip.t / S.vflip.dur, 0, 1); pT = -(1 - 2 * p) * 1.25; }
  else pT = S.lip ? .45 : S.manual ? -.3 : S.grounded ? clamp(-aF * .006, -.1, .1) : S.grind ? S.grind.axle * .09 : S.chute ? Math.sin(S.chute.t * 1.7 + 1) * .06 : clamp(-Math.atan2(S.vy, Math.max(spd, 5)) * .5, -.4, .4);
  const lT = S.grind ? S.grind.bal * .45 + Math.sin(performance.now() / 120) * .03 : S.manual ? S.manual.bal * .3 : S.lip ? S.lip.bal * .35 : S.grounded ? clamp(S.w * vf * .005 + (S.drifting ? -Math.sign(vl) * .06 : 0), -.14, .14) : S.chute ? Math.sin(S.chute.t * 2.3 + 1) * -.08 : 0;
  S.pitchV += (140 * (pT - S.pitch) - 11 * S.pitchV) * dt; S.pitch += S.pitchV * dt;
  S.leanV += (140 * (lT - S.lean) - 11 * S.leanV) * dt; S.lean += S.leanV * dt;
  S.compV += (-200 * S.comp - 12 * S.compV) * dt; S.comp += S.compV * dt; S.comp = clamp(S.comp, -.35, .4);
  S.trauma = Math.max(0, S.trauma - dt * 1.6);
  S.launch = thr && vf < 9 && S.grounded ? Math.min(1, S.launch + dt) : 0;
  {
    let tp = 0, tr = 0;
    if (S.grounded) { const [hx, hz] = getGradH(); tp = Math.atan(hx * fx + hz * fz); tr = Math.atan(hx * fz - hz * fx); }
    const k = Math.min(1, dt * (S.grounded ? 16 : 4)); S.surfP += (tp - S.surfP) * k; S.surfR += (tr - S.surfR) * k;
  }

  // ---- VFX ----
  const burn = S.launch > 0 && S.launch < .9 && vf < 9;
  const slide = S.grounded && ((S.drifting && slip > .1) || (hb && spd > 4) || (brk && vf > 14) || burn);
  for (let k = 0; k < 2; k++) {
    const wp = toWorld(k ? -.88 : .88, 0, -1.4);
    if (slide) {
      skidSeg(k, wp);
      if (Math.random() < .62 * (burn ? .9 : clamp(slip * 2.5 + (hb ? .4 : 0), .25, 1))) spawn(smokeColor(CAR.cfg, smokeCols), wp.clone().setY(wp.y + .3), V(S.vx * .15 + rnd(-1.5, 1.5), rnd(1, 2.4), S.vz * .15 + rnd(-1.5, 1.5)), rnd(.5, .85), rnd(.38, .7), { drag: 1.5, grow: true });
      if (lvl) for (let i = 0; i < 2; i++) spawn(lvl === 2 ? (i ? 0xffb030 : 0xff6a20) : (i ? 0x8ad8f0 : 0x3a8af0), wp.clone().setY(wp.y + .15), V(-fx * 6 + rnd(-3, 3), rnd(2, 6), -fz * 6 + rnd(-3, 3)), .3, .14, { g: 20, basic: true });
    } else skLast[k] = null;
  }
  if (S.boost > 0) for (const ex of [exL, exR]) { const p = ex.getWorldPosition(V()), pal = flamePal(CAR.cfg, S.boostL === 1 ? [0xffffff, 0x8ad8f0, 0x3a8af0] : [0xffffff, 0xffe070, 0xff8a20]); for (let i = 0; i < (S.boostL ? 5 : 2); i++) spawn(pal[Math.random() * 3 | 0], p, V(-fx * 10 + rnd(-1, 1), rnd(0, 1.5), -fz * 10 + rnd(-1, 1)), .18, rnd(.25, .45), { basic: true }); }
  if (CAR.cfg.estela !== 'no' && spd > 18 && (S.drifting || S.grind || !S.grounded)) for (const k of [1, -1]) spawn(CAR.cfg.estela === 'neon' ? CAR.neonM.color.getHex() : 0xff3040, toWorld(k * .62, .8, -2.25), V(), .28, .15, { basic: true });   // estelas de luz desde los pilotos
  if (!S.grounded && !S.grind && (S.trick || S.vflip)) for (const tp of [tipL, tipR]) spawn(S.trick ? 0xf4f4ff : 0x8ad8f0, tp.getWorldPosition(V()), V(), .35, .22, { basic: true });
  if (spd > 26) { const n = (spd - 26) * .12; for (let i = 0; i < n; i++) { const a = rnd(0, TAU), r = rnd(2.5, 6);
    const p = camera.position.clone().add(V(fx * rnd(6, 22) + Math.cos(a) * r * fz, Math.sin(a) * r * .6 + 1.5, fz * rnd(6, 22) - Math.cos(a) * r * fx));
    if (p.y > .3) spawn(0xffffff, p, V(), .2, .05, { basic: true, yaw: Math.atan2(S.vx, S.vz), stretch: 3 + spd * .06 }); } }

  // cartel al cambiar de distrito
  if (!RACE.on) { const dN = AIR.on ? AIR.mod.airDistrictOf(S.x, S.z) : districtOf(S.x, S.z); if (S.dist !== dN) { if (S.dist) zoneMsg(ZNAME[dN]); S.dist = dN; } }   // en carrera no hay barrios de la ciudad

  // decorado pequeño rompible (árboles, farolas, bidones, palés, bolardos): estalla en voxels sin frenar en seco
  const BK = AIR.on ? AIR.A.brk : CITY.brk;   // rompibles del mapa en el que estás (indexados en Grid)
  if (spd > 3 && !RACE.on) for (const o of bkGrid(BK).near(S.x, S.z, qBk)) {
    if (o.broken) continue; const dx = o.x - S.x, dz = o.z - S.z, rr = o.r + 1.5;
    if (dx * dx + dz * dz > rr * rr || S.y > o.h) continue;
    BK.smash(o); o.t = simT; FXL.push([simT, 'b', o]);
    if (o.glass) {   // jarrones: casi no frenan (se arrasa la nave entera) y cuentan aparte
      score += 40; S.vx *= .99; S.vz *= .99; S.trauma = Math.min(1, S.trauma + .06);
      if (simT - glassT.s > .06) { glassT.s = simT; AU.sfx('smash', 'glass', o.x, 1.5, o.z, 1.2); }
      if (simT - glassT.t > 2.5) glassT.n = 0; glassT.t = simT; glassT.n++;
      if (glassT.n % 10 === 0) { score += glassT.n * 20; pop('¡CRISTALERÍA ×' + glassT.n + '! +' + fmt(glassT.n * 20), '#8ad8f0'); }
    } else { score += 25; S.vx *= .94; S.vz *= .94; S.trauma = Math.min(1, S.trauma + .12); AU.sfx('smash', brkKind(o), o.x, o.h / 2, o.z, 1 + o.h / 6); }
    const n = 10 + Math.min(14, o.h * 2 | 0);
    for (let i = 0; i < n; i++) spawn(o.cols[i % o.cols.length], V(o.x + rnd(-o.r, o.r), rnd(.3, Math.max(.5, o.h)), o.z + rnd(-o.r, o.r)), V(S.vx * rnd(.3, .9) + rnd(-4, 4), rnd(3, 9), S.vz * rnd(.3, .9) + rnd(-4, 4)), rnd(.8, 1.4), rnd(.25, .5), { g: 26 });
  }

  // los jarrones rotos se reponen al rato, cuando ya no estás cerca
  if (!RACE.on && simT - glassT.r > .5) { glassT.r = simT; for (const o of bkGlass(BK)) if (o.broken && simT - o.t > 25 && Math.hypot(S.x - o.x, S.z - o.z) > 70) { BK.fix(o); FXL.push([simT, 'B', o]); } }

  // conos
  if (!RACE.on) for (const c of cones) {
    if (!c.g.parent || !c.g.parent.visible) continue;   // conos del otro mapa
    if (!c.fly) { const dx = c.g.position.x - S.x, dz = c.g.position.z - S.z; if (dx * dx + dz * dz < 4.4 && Math.abs(c.g.position.y - S.y) < 1.5 && spd > 2) {
      c.fly = true; c.v.set(S.vx * 1.15 + dx * 2, 5 + spd * .25, S.vz * 1.15 + dz * 2); c.w.set(rnd(-12, 12), rnd(-12, 12), rnd(-12, 12));
      score += 50; AU.sfx('smash', 'cone', c.g.position.x, .5, c.g.position.z, .5); for (let i = 0; i < 6; i++) spawn(0xf07a1c, c.g.position, V(rnd(-4, 4), rnd(2, 6), rnd(-4, 4)), .5, .2, { g: 20 }); } }
    else { c.v.y -= G * dt; c.g.position.addScaledVector(c.v, dt); c.g.rotation.x += c.w.x * dt; c.g.rotation.y += c.w.y * dt; c.g.rotation.z += c.w.z * dt;
      const h = groundH(c.g.position.x, c.g.position.z, c.g.position.y + .5); if (c.g.position.y < h) { c.g.position.y = h; c.v.y *= -.35; c.v.x *= .6; c.v.z *= .6; c.w.multiplyScalar(.6); } }
  }

  extrasStep(dt, spd);

  // ---- modelo ----
  S.manK += ((S.manual ? 1 : 0) - S.manK) * Math.min(1, dt * 10);
  let wr = 0; if (S.wall) wr = -Math.sign(Math.cos(S.yaw) * S.wall.n[0] - Math.sin(S.yaw) * S.wall.n[1]) * Math.PI / 2 * .92;   // ruedas contra la pared
  S.wallRoll += (wr - S.wallRoll) * Math.min(1, dt * 14);
  car.position.set(S.x, S.y + S.manK * .42, S.z); car.rotation.y = S.yaw;
  let tR = 0, tP = 0, tY = 0;
  if (S.trick) { const p = S.trick.done ? 1 : clamp(S.trick.t / S.trick.T.dur, 0, 1), e = (1 - (1 - p) ** 2.4) * TAU, T = S.trick.T; tR = (T.roll || 0) * e; tP = (T.pitch || 0) * e; tY = (T.yaw || 0) * e; }
  tilt.rotation.set(S.pitch - S.surfP + tP, tY, S.lean + S.surfR + tR + S.wallRoll);
  body.scale.set(1 + S.comp * .5, 1 - S.comp, 1 + S.comp * .25); body.position.y = -S.comp * .2;
  for (const w of wheels) { w.sp.rotation.x += (S.grind ? 0 : vf) * dt / .36; if (w.front) w.piv.rotation.y = S.sSm * .45; }
  tailSet(brk || hb);
  S.chV += (((S.chute ? 1 : 0) - S.chK) * (S.chute ? 160 : 90) - (S.chute ? 9 : 16) * S.chV) * dt; S.chK = Math.max(0, S.chK + S.chV * dt); chuteVis(S.chK, S.chute ? S.chute.t : 0);
  const sh = groundH(S.x, S.z, S.y + .6); shadow.position.set(S.x, sh + .05, S.z); shadow.rotation.z = S.yaw; const hk = clamp(1 - (S.y - sh) / 12, .3, 1); shadow.scale.setScalar(.7 + hk * .3); shadow.material.opacity = .32 * hk;

  // ---- cámara ----
  const velYaw = spd > 3 ? Math.atan2(S.vx, S.vz) : S.yaw;
  let dyaw = angDiff(velYaw, S.yaw); if (vf < -1 || S.grind) dyaw = 0;
  if (!S.vflip) camYaw.v += angDiff(S.yaw + dyaw * .55 + (S.grind && S.grind.slide ? -S.grind.side * Math.PI / 2 : 0), camYaw.v) * Math.min(1, dt * 5);
  // altura de referencia: la del último apoyo (suelo, barra, pared). En el aire no sube del todo para que el salto se note, pero nunca se queda más de 6 m por debajo
  const sup = S.grounded || S.grind || S.wall, refT = sup ? S.y : clamp(S.camRef, S.y - 6, S.y);
  S.camRef += (refT - S.camRef) * Math.min(1, dt * (sup || refT < S.camRef ? 5 : 8));
  const dist = (7 + spd * .06 + (S.vflip ? 4 : 0) + S.chK * 5) * SET.camD / 100, look = V(S.x, S.y + 1.1 + S.chK * 2.5, S.z);
  let camY = (S.vflip ? S.camRef + 6 + (S.y - S.camRef) * .45 : S.camRef + 3 * SET.camH / 100 + (S.y - S.camRef) * .6) + spd * .015;
  let camAt = a => V(S.x - Math.sin(camYaw.v + a) * dist, camY, S.z - Math.cos(camYaw.v + a) * dist);
  if (S.grind) {   // en barra: detrás según la barra; en curvas cerradas (espiral de la torre) se abre hacia fuera de la curva
    const g = S.grind, at = k => railAt(g.r, g.r.closed ? g.t - g.dir * dist * k : clamp(g.t - g.dir * dist * k, 0, g.r.len));
    // flecha de la curva medida sobre la propia barra (no sobre el coche, que en nose/5-0 va desplazado 1,4 m y fingía una curva) y sin componente a lo largo de ella
    const c0 = at(0), q = at(1), m = at(.5), tx = c0.dx * g.dir, tz = c0.dz * g.dir;
    let nx = m.x - (q.x + c0.x) / 2, nz = m.z - (q.z + c0.z) / 2; const al = nx * tx + nz * tz; nx -= al * tx; nz -= al * tz; const sg = Math.hypot(nx, nz);
    const b = clamp((sg - .2) * 1.2, 0, .95);   // ángulo de apertura según lo cerrada que sea la curva (hasta ~55°)
    if (sg > .01) { nx /= sg; nz /= sg; } camY += b * 3;   // y algo más alta, para ver por encima de las vueltas de la barra
    const bx = (-c0.dx * g.dir * Math.cos(b) + nx * Math.sin(b)) * dist, bz = (-c0.dz * g.dir * Math.cos(b) + nz * Math.sin(b)) * dist;
    camAt = a => V(S.x + bx * Math.cos(a) + bz * Math.sin(a), camY, S.z - bx * Math.sin(a) + bz * Math.cos(a));
  }
  // si detrás hay una torre o un edificio, gira la cámara hacia el lado libre más cercano (p. ej. por fuera de la espiral)
  camNear(S.x, S.z, dist + 4);
  let occT = 0;
  if (segHit(look, camAt(0)) < 1) {   // detrás está tapado: el ángulo libre más cercano al actual
    occT = S.camOcc;
    for (const a of [.4, -.4, .8, -.8, 1.2, -1.2, 1.6, -1.6, 2.1, -2.1].sort((p, q) => Math.abs(p - S.camOcc) - Math.abs(q - S.camOcc) + (Math.abs(p) - Math.abs(q)) * .3))
      if (segHit(look, camAt(a)) >= 1) { occT = a; break; }
  }
  S.camOcc += (occT - S.camOcc) * Math.min(1, dt * 4); if (Math.abs(S.camOcc) < .005) S.camOcc = 0;
  if (S.grind && S.camLast) camPos.add(V(S.x, S.y, S.z).sub(S.camLast));   // en barra suaviza el desfase respecto al coche (si no, en la espiral corta por dentro de la torre)
  S.camLast = V(S.x, S.y, S.z);
  camPos.lerp(camAt(S.camOcc), Math.min(1, dt * 7)); camPos.y = Math.max(camPos.y, groundH(camPos.x, camPos.z, camPos.y) + 1.2);
  pullIn(look, camPos);
  camLook.lerp(V(S.x + fx * 3, S.y + 1.1, S.z + fz * 3), Math.min(1, dt * 10));
  const tr = S.trauma * S.trauma * SET.shake / 100;
  camera.position.copy(camPos).add(V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(tr * .6));
  camera.lookAt(camLook); camera.rotateZ(rnd(-1, 1) * tr * .05 + (S.trick && S.trick.T.roll && !S.trick.done ? -S.trick.T.roll * Math.sin(Math.PI * clamp(S.trick.t / S.trick.T.dur, 0, 1)) * .08 : 0));
  const fov = 60 + SET.fov + spd * .32 + (S.boost > 0 ? (S.boostL === 2 ? 22 : S.boostL === 1 ? 16 : 10) : 0); camera.fov += (fov - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix();
  post.uniforms.uVig.value = .28 + (S.boost > 0 ? (S.boostL ? .4 : .25) : 0) + clamp((spd - 30) / 40, 0, .15);
  sky.position.copy(camera.position);

  // ---- HUD ----
  { const v = Math.round(spd * 3.6); if (elSpd._v !== v) { elSpd._v = v; elSpd.firstChild.nodeValue = v; } }
  setTxt(elPts, fmt(score)); if (score > BEST.score) { BEST.score = score; showBest(); bestDirty = true; }
  if (bestDirty && !S.combo && performance.now() - bestSaveT > 2000) saveBest();
  if (S.drifting && S.driftT > .3) { setSty(elDrift, 'color', lvl === 2 ? '#ff1f3d' : lvl === 1 ? '#ff8a9a' : '#fff'); setTxt(elDrift, 'DRIFT ' + fmt(S.driftScore)); setSty(elDrift, 'transform', lvl ? `translateX(-50%) scale(${(1 + Math.sin(performance.now() / 60) * .03 * lvl).toFixed(3)})` : 'translateX(-50%)'); }
  else setTxt(elDrift, '');
  turboHud(lvl);
  popT -= dt; if (popT > -.5) { setSty(elPop, 'opacity', String(clamp(popT * 2, 0, 1))); setSty(elPop, 'transform', `translateX(-50%) translateY(${(-(1.4 - Math.max(0, popT)) * 20).toFixed(1)}px) scale(${(1 + Math.max(0, popT - 1.1) * 1.5).toFixed(3)})`); }
  if (elCombo.hidden !== !S.combo) elCombo.hidden = !S.combo;
  if (S.combo) { setSty(elCombo, 'opacity', S.bankT > 0 && Math.sin(performance.now() / 45) > 0 ? '.55' : '1'); setTxt(elComboL, S.combo.items.slice(-4).join(' + ')); setTxt(elComboN, fmt(S.combo.pts)); setTxt(elMult, '×' + S.combo.mult); setSty(elMult, 'transform', `scale(${(1 + S.multBump * .7).toFixed(3)})`); }
  S.multBump = Math.max(0, S.multBump - dt * 4);
  trickT -= dt; if (trickT > -.5) { setSty(elTrick, 'opacity', String(clamp(trickT * 2.5, 0, 1))); setSty(elTrick, 'transform', `translateX(-50%) scale(${(1 + Math.max(0, trickT - 1) * 2.5).toFixed(3)})`); }
  const bm = S.grind || S.manual || S.lip; if (elBal.hidden !== !bm) elBal.hidden = !bm; if (bm) { setSty(elBalN, 'left', (50 + clamp(bm.bal, -1, 1) * 50).toFixed(1) + '%'); setSty(elBalN, 'background', Math.abs(bm.bal) > .7 ? '#d83a4a' : '#f4f4e8'); }

  S.skid = slide ? (S.drifting ? clamp(slip * 1.2 + .15, 0, 1) * clamp(spd / 20, .3, 1) : burn ? .8 : hb ? .6 * clamp(spd / 20, .3, 1) : .45) : 0; S.slipping = burn || (S.grounded && (S.drifting || (hb && spd > 4)));
}
function openChute() {
  S.chute = { t: 0 }; S.chV = 7; S.w *= .3; S.trauma = Math.min(1, S.trauma + .25); AU.sfx('chute');
  pop('¡PARACAÍDAS!', '#f2c230');
}
function land(h) {
  // la velocidad se proyecta sobre la superficie: caer en la curva de un tubo te devuelve hacia abajo con inercia
  if (S.cat) { S.cat = false; S.vx *= .45; S.vz *= .45; }
  const [hx, hz] = gradH(S.x, S.z, S.y + .6); let imp = -S.vy; S.gvy = 0;
  if (hx * hx + hz * hz > .09) {
    const n = V(-hx, 1, -hz).normalize(), v3 = V(S.vx, S.vy, S.vz), d = v3.dot(n);
    if (d < 0) { v3.addScaledVector(n, -d); S.vx = v3.x; S.vz = v3.z; S.gvy = Math.min(0, v3.y); imp = -d; }
  }
  if (S.vflip) S.yaw = S.vflip.from + S.vflip.dir * Math.PI;
  S.y = h; S.vy = 0; S.grounded = true; S.vflip = null; S.lastRail = null;
  if (S.slam) { S.slam = false; S.trauma = 1; S.compV += 2; dustRing(S.x, S.y, S.z, 24, 14, .5); AU.sfx('slam'); }
  // en una rampa o un tubo se toca suelo antes que en el llano: basta con llevar el truco casi a la mitad
  const slopeLand = hx * hx + hz * hz > .09, bad = S.trick && !S.trick.done && S.trick.t / S.trick.T.dur < (slopeLand ? .45 : .82);
  S.compV += clamp(imp, 0, 30) * .09; S.trauma = Math.min(1, S.trauma + clamp(imp / 30, .1, .6));
  dustRing(S.x, S.y, S.z, 16, clamp(imp, 4, 20) * .45, .5);
  if (!bad) AU.sfx('land', clamp(imp / 25, .1, 1));
  if (bad) { S.vx *= .4; S.vz *= .4; S.w += rnd(-3, 3); S.trauma = 1; loseCombo(); pop('¡MAL ATERRIZAJE!', '#ff1f3d'); AU.sfx('badLand'); }
  else if (S.trick && !S.trick.done) finishTrick();
  if (!bad) { awardSpin(); cleanLanding(); } else S.airYaw = 0;
  const sp = Math.hypot(S.vx, S.vz);
  if (!bad && S.combo) {
    if ((K.KeyW || K.ArrowUp) && (K.KeyS || K.ArrowDown) && sp > 6) manualStart();
    else if (K.Space && Math.abs(S.sSm) > .3 && sp > 8) driftLink();   // caer derrapando enlaza el combo con el derrape
    // si no, se cobra tras BANK_GRACE en suelo plano (en step)
  }
  else if (!bad && S.airT > .7) { const pts = Math.round(S.airT * 200); score += pts; pop('AIRE +' + pts, '#fff'); }
  S.trick = null; S.airT = 0;
}
// giros libres en el aire (A/D mantenidas): cada media vuelta completa puntúa al caer
function awardSpin() {
  const a = Math.abs(S.airYaw), n = Math.round(a / Math.PI); S.airYaw = 0;
  if (n < 1 || Math.abs(a - n * Math.PI) > .9) return;
  const deg = String(n * 180); showTrick(deg, addCombo(deg, 80 * n * (n + 1)));
}
// aterrizaje limpio: alineado con la marcha y con el truco acabado justo antes de tocar el suelo
function cleanLanding() {
  if (S.airT < .45 || S.sinceDone > .3 || Math.hypot(S.vx, S.vz) < 6) return;
  const a = Math.abs(angDiff(Math.atan2(S.vx, S.vz), S.yaw)); if (a > .3 && a < Math.PI - .3) return;
  showTrick('¡LIMPIO!', addCombo('LIMPIO', 200)); S.boost = Math.max(S.boost, .45); S.trauma = Math.min(1, S.trauma + .35); S.compV += 1.5;
  AU.sfx('clean');
}
function driftLink() {
  S.drifting = true; S.driftT = 0; S.turboT = 0; S.driftScore = 0; S.noDrift = -.4;
  showTrick('DRIFT', addCombo('DRIFT', 150)); AU.sfx('driftOn');
}
// ---- lip stall: espacio al llegar arriba de un cuarto de tubo te deja en el borde; soltarlo te deja caer dentro ----
const qpAt = (sf, u, v) => [sf.x + sf.s * u + sf.c * v, sf.z + sf.c * u - sf.s * v];
function lipStart(sf, v) {
  [S.x, S.z] = qpAt(sf, sf.dm + .4, v); S.y = sf.Hc; S.vx = S.vz = S.vy = 0; S.w = 0; S.grounded = false; S.airYaw = 0;
  S.yaw = Math.atan2(-sf.s, -sf.c); S.drifting = false; S.grounded = true;
  S.lip = { sf, v, t: 0, bal: rnd(-.15, .15), balV: rnd(-.5, .5) };
  showTrick('LIP STALL', addCombo('LIP STALL', 250)); S.compV += 2; S.trauma = Math.min(1, S.trauma + .2); AU.sfx('lip');
}
function lipStep(dt, sIn) {
  const L = S.lip; L.t += dt; S.vx = S.vz = S.vy = 0;
  if (S.combo) S.combo.pts += 110 * dt;
  if (balStep(L, dt, sIn, 1 + L.t * .25)) lipDrop(false); else if (!K.Space || L.t > 3) lipDrop(true);
}
function lipDrop(ok) {
  const L = S.lip, sf = L.sf, u = sf.dm - .25; S.lip = null;
  [S.x, S.z] = qpAt(sf, u, L.v); S.y = qpH(sf.R, u) + .1; S.vx = -sf.s * 4; S.vz = -sf.c * 4; S.vy = -2; S.railCd = .3; S.airT = 0; S.grounded = false;
  if (!ok) { loseCombo(); pop('¡TE CAÍSTE DEL BORDE!', '#ff1f3d'); S.trauma = .8; AU.sfx('lipFall'); }
}
// ---- cámara contra la geometría: segmento coche→cámara contra las cajas cercanas (edificios, torre, contenedores, barco) ----
const camBoxes = [];
function camNear(x, z, r) {
  camBoxes.length = 0;
  for (const b of GB.range(x - r, z - r, x + r, z + r, qB3)) if (b.h > 2.5 && Math.abs(b.x - x) < b.hw + r && Math.abs(b.z - z) < b.hd + r) camBoxes.push(b);
}
function segHit(a, b, pad = .4) {   // fracción del recorrido a→b libre hasta la primera caja (1 = sin choque)
  let best = 1; const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, ax = a.x, ay = a.y, az = a.z;
  for (let i = 0; i < camBoxes.length; i++) {
    const o = camBoxes[i], lox = o.x - o.hw - pad, hix = o.x + o.hw + pad, loy = o.y0 ? o.y0 - pad : -1, hiy = o.h + pad, loz = o.z - o.hd - pad, hiz = o.z + o.hd + pad;
    if (ax > lox && ax < hix && az > loz && az < hiz && ay < hiy && ay > loy) continue;   // el coche ya está dentro del margen
    if (hiy < ay + .3 && dy >= 0) continue;   // caja más baja que el coche y la cámara por encima: no puede taparlo
    let t0 = 0, t1 = best, u, v;
    if (Math.abs(dx) < 1e-6) { if (ax < lox || ax > hix) continue; } else { u = (lox - ax) / dx; v = (hix - ax) / dx; if (u > v) { const t = u; u = v; v = t; } if (u > t0) t0 = u; if (v < t1) t1 = v; if (t0 > t1) continue; }
    if (Math.abs(dy) < 1e-6) { if (ay < loy || ay > hiy) continue; } else { u = (loy - ay) / dy; v = (hiy - ay) / dy; if (u > v) { const t = u; u = v; v = t; } if (u > t0) t0 = u; if (v < t1) t1 = v; if (t0 > t1) continue; }
    if (Math.abs(dz) < 1e-6) { if (az < loz || az > hiz) continue; } else { u = (loz - az) / dz; v = (hiz - az) / dz; if (u > v) { const t = u; u = v; v = t; } if (u > t0) t0 = u; if (v < t1) t1 = v; if (t0 > t1) continue; }
    if (t0 < best) best = t0;
  }
  return best;
}
function pullIn(from, cam) {   // acerca la cámara al coche si algo se interpone (nunca a menos de 1,5 m)
  const h = segHit(from, cam); if (h >= 1) return;
  const d = from.distanceTo(cam); cam.sub(from).multiplyScalar(Math.max(h * .92, Math.min(1, 1.5 / Math.max(d, .01)))).add(from);
}
function splash() {   // caer al mar: chapuzón y vuelta al muelle (o a la orilla del canal)
  const p = V(S.x, .3, S.z), cr = LOC.canalResp(S.x, S.z, S.vx);
  for (let i = 0; i < 34; i++) spawn(i % 3 ? 0x8ad8f0 : 0xffffff, p, V(rnd(-5, 5), rnd(6, 15), rnd(-5, 5)), rnd(.6, 1.1), rnd(.25, .5), { g: 26 });
  AU.sfx('splash');
  if (RACE.on) { raceRescue('¡AL AGUA!'); return; }
  loseCombo(); pop('¡AL AGUA!', '#fff');
  if (cr) { placeAt(cr); S.trauma = .6; return; }
  const nx = N.last && N.last.next; if (nx && Math.hypot(nx.entry.x - S.x, nx.entry.z - S.z) < 260) { placeAt(nx.entry); S.trauma = .6; N.cur = null; N.guide = null; return; }
  S.x = clamp(S.x, -WORLD + 6, WORLD - 6); S.z = -SOUTH_LIMIT + 9; S.y = groundH(S.x, S.z); S.vx = S.vz = S.vy = S.w = 0; S.yaw = 0;
  S.grounded = true; S.trick = S.vflip = S.wall = S.manual = S.grind = S.lip = null; S.airYaw = 0; S.drifting = false; S.trauma = .6; S.camRef = S.y; S.camOcc = 0; S.chute = S.apex = null; S.chK = S.chV = 0;
  camYaw.v = 0; camPos.set(S.x, S.y + 4, S.z - 8); camLook.set(S.x, S.y + 1.1, S.z + 3); teleported = true;
}
const qBk = [];
const bkGrid = bk => bk._g || (bk._g = new Grid(bk.list, brkAABB, 16, 2), bk._g.reindex(), bk._g);
const bkGlass = bk => bk._gl || (bk._gl = bk.list.filter(o => o.glass));
const elTb = $('tb'), elTbf = $('tbf'), elTbl = $('tbl'), elFlash = $('tflash'), elLines = $('tlines');
function turboHud(lvl) {
  const cd = S.turboCd > 0, dk = RACE.on && RACE.draft > 0 && !cd && !S.drifting ? clamp(RACE.draft / 1.3, 0, 1) : 0;   // en la estela: la barra se llena de REBUFO
  const cls = 'hud ' + (cd ? 'cd' : lvl === 2 ? 'l2' : lvl === 1 ? 'l1' : dk ? 'df' : ''); if (elTb.className !== cls) elTb.className = cls;
  setSty(elTbf, 'height', ((cd ? S.turboCd / TB_CD : S.drifting ? (S.turboT || 0) / TB_MAX : dk) * 100).toFixed(1) + '%');
  setTxt(elTbl, cd ? 'ESPERA' : lvl ? '¡SUELTA!' : dk ? 'REBUFO' : 'TURBO');
  setSty(elLines, 'opacity', String(+Math.max(S.boost > 0 && S.boostL ? Math.min(1, S.boost * 1.5) * (S.boostL === 2 ? 1 : .7) : 0, dk * .6).toFixed(2)));
}
// sk: firma propia del golpe ('air' rebufo: blanco y estelas de aire; 'wall' salto de pared: amarillo)
const KICK_SK = { air: ['radial-gradient(circle,#ffffff00 35%,#e8f8ffcc)', [0xffffff, 0xe8f8ff, 0xa8e8ff]], wall: ['radial-gradient(circle,#f2c23000 30%,#ffd040bb)', [0xffffff, 0xf2c230, 0xff9a20]] };
function turboKick(lv, sk) {   // golpe de turbo: empujón inmediato + destello + anillo de chispas
  const fx = Math.sin(S.yaw), fz = Math.cos(S.yaw), k = lv === 2 ? 11 : 7;
  S.vx += fx * k; S.vz += fz * k;
  elFlash.style.background = KICK_SK[sk] ? KICK_SK[sk][0] : lv === 2 ? 'radial-gradient(circle,#ffb03000 30%,#ff6a20aa)' : 'radial-gradient(circle,#8ad8f000 30%,#3a8af0aa)';
  elFlash.style.transition = 'none'; elFlash.style.opacity = 1; void elFlash.offsetWidth; elFlash.style.transition = 'opacity .5s ease-out'; elFlash.style.opacity = 0;
  const c = KICK_SK[sk] ? KICK_SK[sk][1] : lv === 2 ? [0xffffff, 0xffb030, 0xff6a20] : [0xffffff, 0x8ad8f0, 0x3a8af0];
  if (sk === 'air') for (let i = 0; i < 36; i++) { const a = rnd(0, TAU), rr = rnd(.8, 2.2); spawn(c[i % 3], V(S.x + Math.cos(a) * rr, S.y + .7 + Math.sin(a) * rr * .6, S.z + Math.sin(a) * rr * .3), V(-fx * rnd(25, 45) + Math.cos(a) * 3, Math.sin(a) * 2, -fz * rnd(25, 45) + Math.sin(a) * 3), rnd(.3, .5), .14, { basic: true }); }   // estelas de aire hacia atrás
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; spawn(c[i % 3], V(S.x, S.y + .5, S.z), V(Math.cos(a) * 14 - fx * 6, rnd(1, 4), Math.sin(a) * 14 - fz * 6), .3, rnd(.3, .5), { basic: true }); }
}
function endDrift(ok) {
  const linked = !!S.combo;
  if (ok && (S.turboT || 0) > TB_LO) { const lv = S.turboT > TB_HI ? 2 : 1; S.turboCd = TB_CD; S.boost = lv === 2 ? 1.6 : 1; S.boostL = lv; turboKick(lv); S.trauma = Math.min(1, S.trauma + (lv === 2 ? .55 : .4)); AU.sfx('turbo', lv); pop((lv === 2 ? 'TURBO MÁXIMO ' : 'TURBO ') + '+' + fmt(S.driftScore), lv === 2 ? '#ff1f3d' : '#fff'); }
  if (!linked && ok && S.driftT > .5) score += Math.round(S.driftScore);
  S.drifting = false; S.driftT = 0; S.turboT = 0; S.driftScore = 0;
  if (linked && !ok) loseCombo();   // derrape enlazado: un choque lo pierde; si acaba bien, el combo se cobra en el suelo (o sigue si despega)
}

// ---------- navegación: piezas del circuito, minimapa, mapa (Tab), pórticos con récord, guía y reinicios (O / al agua) ----------
// cada mapa (ciudad, aeropuerto) tiene sus piezas, zonas y circuitos: la navegación usa los del mapa en el que estás (useNav)
let PIECES, ZONES, ZFIRST, PIECE_AT;
const ZCOL = { parque: '#5ad06a', centro: '#8ad8f0', poligono: '#ff8a30', puerto: '#e86a8a' }, ZNAME = { ...DISTRICT_NAME };
const sameCell = (a, b) => a[0] === b[0] && a[1] === b[1];
const pieceAt = (x, z) => PIECE_AT.get(Math.round(x / CELL) + ',' + Math.round(z / CELL)) || null;
function linkPieces(pieces, circ) {   // pieza siguiente del circuito (las sueltas apuntan a su vecina)
  for (const p of pieces) {
    let c; if (p.idx >= 0) { const C = circ[p.zone]; c = p.idx < p.n - 1 ? C.cells[p.idx + 1] : C.closed ? C.cells[0] : C.next; }
    else c = circ.spurs.to[circ.spurs.cells.findIndex(q => sameCell(q, p.cell))];
    p.next = c ? pieces.find(q => sameCell(q.cell, c)) : null;
  }
}
const firstOf = (pieces, zones) => Object.fromEntries(zones.map(z => [z, pieces.find(p => p.zone === z && p.idx === 0)]));
function useNav(n) { PIECES = n.pieces; ZONES = n.zones; ZFIRST = n.first; PIECE_AT = new Map(PIECES.map(p => [p.cell.join(','), p])); }
const NAV_CITY = { pieces: CITY.pieces, zones: ['parque', 'centro', 'poligono', 'puerto'] };
linkPieces(NAV_CITY.pieces, CIRCUITS); NAV_CITY.first = firstOf(NAV_CITY.pieces, NAV_CITY.zones); useNav(NAV_CITY);
const ZREC = (() => { try { return JSON.parse(localStorage.getItem('driftflip.zonas')) || {}; } catch (e) { return {}; } })();
const fmtT = t => t == null ? '—' : Math.floor(t / 60) + ':' + (t % 60).toFixed(1).padStart(4, '0');
const N = { cur: null, vis: false, last: null, run: null, guide: null };
// pórtico de salida en la primera pieza de cada zona: sin colisión (no estorba), con cartel del récord
const PORT = {};
function drawSign(z) {
  const { cv, tex } = PORT[z], x = cv.getContext('2d');
  x.fillStyle = '#0f0f1b'; x.fillRect(0, 0, 256, 96); x.strokeStyle = ZCOL[z]; x.lineWidth = 6; x.strokeRect(3, 3, 250, 90);
  x.textAlign = 'center'; x.fillStyle = ZCOL[z]; x.font = "30px 'Dela Gothic One', sans-serif"; x.fillText(ZNAME[z], 128, 40);
  x.fillStyle = '#e8c870'; x.font = "18px 'Dela Gothic One', sans-serif"; x.fillText('RÉCORD ' + fmtT(ZREC[z]), 128, 74); tex.needsUpdate = true;
}
function buildPorticos(zones, first, grp) { for (const z of zones) {
  const e = first[z].entry, g = new THREE.Group(), c = parseInt(ZCOL[z].slice(1), 16);
  const px = e.x + Math.sin(e.yaw) * 6, pz = e.z + Math.cos(e.yaw) * 6; g.position.set(px, groundH(px, pz, 1), pz); g.rotation.y = e.yaw; grp.add(g);   // 6 m por delante de la entrada: se cruza al salir
  for (const k of [-1, 1]) { part(g, .5, 5.6, .5, 0x2a2a36, k * 7, 2.8, 0); part(g, .56, .4, .56, c, k * 7, 1, 0, false); }
  part(g, 14.6, .6, .6, c, 0, 5.8, 0);
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; const tex = new THREE.CanvasTexture(cv); tex.magFilter = THREE.NearestFilter; tex.colorSpace = THREE.NoColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(8, 3), new THREE.MeshBasicMaterial({ map: tex })); sign.position.set(0, 7.6, 0); sign.rotation.y = Math.PI; g.add(sign);
  part(g, 8.3, 3.3, .15, INK, 0, 7.6, .12, false);
  PORT[z] = { cv, tex, g }; drawSign(z);
} }
buildPorticos(ZONES, ZFIRST, world);
document.fonts?.ready.then(() => Object.keys(PORT).forEach(drawSign));
// flecha guía (sutil): al completar una pieza apunta a la entrada de la siguiente; se apaga si te desvías
const guideM = new THREE.MeshBasicMaterial({ color: 0xf2c230, transparent: true, opacity: 0, depthWrite: false, fog: false });
const guide = new THREE.Group(); for (const k of [-1, 1]) { const b = new THREE.Mesh(BOX, guideM); b.scale.set(.36, .06, 2.4); b.position.set(k * .75, 0, -.65); b.rotation.y = -k * .62; guide.add(b); }
guide.visible = false; scene.add(guide);
function placeAt(e) {   // teletransporte limpio a una entrada (parado, mirando hacia la pieza)
  S.x = e.x; S.z = e.z; S.yaw = e.yaw; S.y = groundH(e.x, e.z, e.y ?? 1); S.vx = S.vz = S.vy = S.w = 0;
  S.grounded = true; S.trick = S.vflip = S.wall = S.manual = S.grind = S.lip = S.mag = S.skipRail = S.hop = null; S.cat = S.slam = false; S.chute = S.apex = null; S.chK = S.chV = 0;
  S.airYaw = S.airT = S.wallRoll = S.pitch = S.lean = 0; S.drifting = false; S.driftT = S.driftScore = 0; S.trauma = .3; S.camRef = S.y; S.camOcc = 0; S.railCd = .3;
  elBal.hidden = true; setTxt(elDrift, ''); skLast[0] = skLast[1] = null;
  camYaw.v = e.yaw; camPos.set(S.x - Math.sin(e.yaw) * 8, S.y + 4, S.z - Math.cos(e.yaw) * 8); camLook.set(S.x + Math.sin(e.yaw) * 3, S.y + 1.1, S.z + Math.cos(e.yaw) * 3); teleported = true;
}
function restartPiece() {   // O: vuelve a la entrada de la pieza en la que estás
  const p = pieceAt(S.x, S.z) || N.cur; loseCombo(); placeAt(p ? p.entry : AIR.on ? AIR.A.spawn : CITY.spawn); N.cur = null; N.guide = null;
  if (p) pop('PIEZA ' + (p.idx >= 0 ? (p.idx + 1) + '/' + p.n : ''), '#fff'); AU.sfx('ui', 'part');
}
function pieceDone(c) {
  N.last = c; const R = N.run;
  if (R && R.zone === c.zone && c.idx === R.k + 1) {
    R.k++;
    if (R.k === c.n - 1) {   // circuito completo
      const t = simT - R.t0, rec = ZREC[c.zone] == null || t < ZREC[c.zone];
      if (rec) { ZREC[c.zone] = t; try { localStorage.setItem('driftflip.zonas', JSON.stringify(ZREC)); } catch (e) {} drawSign(c.zone); }
      pop((rec ? '¡RÉCORD ' : 'CIRCUITO ') + ZNAME[c.zone] + (rec ? '! ' : ' ') + fmtT(t), rec ? '#ff1f3d' : ZCOL[c.zone]); AU.sfx('bank', 1000, rec); N.run = null;
    }
  } else if (c.idx >= 0) N.run = null;
  if (c.next) N.guide = { to: c.next, a: 0, off: 0, t: 0, dead: false };
}
function nav(dt) {
  const p = pieceAt(S.x, S.z);
  if (p && Math.hypot(S.x - p.cx, S.z - p.cz) < 18) {   // pasa por el centro de la pieza
    if (N.cur !== p) { N.cur = p; if (N.run && N.run.zone !== p.zone) N.run = null; if (p.idx === 0) N.run = { zone: p.zone, k: -1, t0: simT }; }
    N.vis = true;
  }
  const c = N.cur;
  if (c && N.vis) { const dx = S.x - c.cx, dz = S.z - c.cz, u = dx * c.dout[0] + dz * c.dout[1], v = dx * c.dout[1] - dz * c.dout[0];
    if (u > 22 && Math.abs(v) < 18) { N.vis = false; pieceDone(c); } }
  const G = N.guide; guide.visible = false;
  if (G) {
    const e = G.to.entry, dx = e.x - S.x, dz = e.z - S.z, d = Math.hypot(dx, dz), ang = Math.atan2(dx, dz), spd = Math.hypot(S.vx, S.vz);
    const head = spd > 3 ? Math.atan2(S.vx, S.vz) : S.yaw;
    G.off = Math.abs(angDiff(ang, head)) > 1.1 && !S.grind ? G.off + dt : 0; G.t += dt;
    if (G.off > .7 || d < 12 || N.cur === G.to || G.t > 15) G.dead = true;
    G.a += ((G.dead ? 0 : .6) - G.a) * Math.min(1, dt * (G.dead ? 5 : 2.5));
    if (G.dead && G.a < .02) N.guide = null;
    else { const k = 6.5 + Math.sin(simT * 5) * .4; guide.visible = true; guideM.opacity = G.a; const gx = S.x + dx / d * k, gz = S.z + dz / d * k; guide.position.set(gx, (S.grounded ? S.y : groundH(gx, gz, S.y)) + .15, gz); guide.rotation.y = ang; }
  }
}
// minimapa: arriba a la derecha, gira con el coche. Pieza actual, siguiente (contorno amarillo) y barras cercanas
const mmC = $('mmc'), mmX = mmC.getContext('2d'), mmT = $('mmt'), MMS = mmC.width, MMR = 95;
function drawMini() {
  const s = MMS / (2 * MMR), fx = Math.sin(S.yaw), fz = Math.cos(S.yaw), o = MMS / 2, x = mmX;
  const P = (X, Z) => { const dx = X - S.x, dz = Z - S.z; return [o + (-dx * fz + dz * fx) * s, o - (dx * fx + dz * fz) * s]; };
  const poly = pts => { x.beginPath(); pts.forEach(([X, Z], i) => { const [a, b] = P(X, Z); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.closePath(); };
  x.clearRect(0, 0, MMS, MMS); x.fillStyle = 'rgba(15,15,27,.78)'; x.fillRect(0, 0, MMS, MMS);
  if (AIR.on && S.z < AIR.mod.RUNWAY.z1 + 160) { const RW = AIR.mod.RUNWAY; poly([[RW.x0, RW.z1], [RW.x1, RW.z1], [RW.x1, RW.z0], [RW.x0, RW.z0]]); x.fillStyle = 'rgba(70,72,82,.85)'; x.fill(); }
  if (!AIR.on && S.z < -SOUTH_LIMIT + 160) { poly([[S.x - 300, -SOUTH_LIMIT], [S.x + 300, -SOUTH_LIMIT], [S.x + 300, -700], [S.x - 300, -700]]); x.fillStyle = 'rgba(47,120,168,.55)'; x.fill(); }
  const cur = pieceAt(S.x, S.z) || N.cur, nxt = N.guide && !N.guide.dead ? N.guide.to : cur && cur.next;
  for (const p of PIECES) {
    if (Math.abs(p.cx - S.x) > MMR + 40 || Math.abs(p.cz - S.z) > MMR + 40) continue;
    poly([[p.cx - IN, p.cz - IN], [p.cx + IN, p.cz - IN], [p.cx + IN, p.cz + IN], [p.cx - IN, p.cz + IN]]);
    x.globalAlpha = p === cur ? .4 : .17; x.fillStyle = ZCOL[p.zone]; x.fill(); x.globalAlpha = 1;
    if (p === nxt) { x.setLineDash([4, 3]); x.strokeStyle = '#f2c230'; x.lineWidth = 2; x.stroke(); x.setLineDash([]); }
    if (ZFIRST[p.zone] === p) { const [a, b] = P(p.entry.x, p.entry.z); x.fillStyle = ZCOL[p.zone]; x.fillRect(a - 4, b - 4, 8, 8); x.strokeStyle = '#0f0f1b'; x.lineWidth = 2; x.strokeRect(a - 4, b - 4, 8, 8); }
  }
  if (!AIR.on) for (const L of EX.letters) if (!EX.got.has(L.i)) { const [a, b] = P(L.x, L.z); if (a > -4 && a < MMS + 4 && b > -4 && b < MMS + 4) { x.fillStyle = '#d83a4a'; x.fillRect(a - 3, b - 3, 6, 6); x.strokeStyle = '#f2c230'; x.lineWidth = 1.5; x.strokeRect(a - 3, b - 3, 6, 6); } }
  for (const [X, Z, c] of (AIR.on ? [AIR.J.marker()] : LOC.markers())) { const [a, b] = P(X, Z); if (a > -6 && a < MMS + 6 && b > -6 && b < MMS + 6) { x.beginPath(); x.arc(a, b, 4, 0, TAU); x.fillStyle = c; x.fill(); x.strokeStyle = '#0f0f1b'; x.lineWidth = 2; x.stroke(); } }
  x.lineCap = 'round';
  rails.forEach((r, i) => {
    if (r.own && !r.sky) return; if (r.maxx < S.x - MMR * 1.5 || r.minx > S.x + MMR * 1.5 || r.maxz < S.z - MMR * 1.5 || r.minz > S.z + MMR * 1.5) return;
    const hot = nxt && i >= nxt.r0 && i < nxt.r1;
    x.strokeStyle = r.sky ? 'rgba(255,210,58,.35)' : hot ? '#ffe070' : 'rgba(242,194,48,.75)'; x.lineWidth = hot ? 2.6 : 1.4; x.beginPath();
    r.segs.forEach((g, k) => { const [a, b] = P(g.ax, g.az); k ? x.lineTo(a, b) : x.moveTo(a, b); const [c, d] = P(g.ax + g.dx * g.len, g.az + g.dz * g.len); x.lineTo(c, d); });
    x.stroke();
  });
  x.beginPath(); x.moveTo(o, o - 7); x.lineTo(o + 5, o + 5); x.lineTo(o - 5, o + 5); x.closePath(); x.fillStyle = '#f4f4e8'; x.fill(); x.strokeStyle = '#0f0f1b'; x.lineWidth = 2; x.stroke();
  const z = cur ? cur.zone : AIR.on ? AIR.mod.airDistrictOf(S.x, S.z) : districtOf(S.x, S.z), R = N.run;
  const txt = R ? ZNAME[R.zone] + ' ' + (R.k + 1) + '/' + ZFIRST[R.zone].n + ' · ' + fmtT(simT - R.t0) : ZNAME[z] + ' · RÉCORD ' + fmtT(ZREC[z]);
  if (mmT.textContent !== txt) mmT.textContent = txt;
}
// mapa completo (Tab): zonas, circuitos, pórticos y tu posición; 1-4 o clic para ir a la entrada de una zona
const mapEl = $('map'), mpC = $('mapc'), mpX = mpC.getContext('2d'), CS = mpC.width / 7;
const mpx = (X, Z) => [(3.5 - X / CELL) * CS, (3.5 - Z / CELL) * CS];
function drawMap() {
  const x = mpX; x.fillStyle = '#2a2a3a'; x.fillRect(0, 0, mpC.width, mpC.height);
  const sy = mpx(0, -SOUTH_LIMIT)[1]; x.fillStyle = AIR.on ? '#4a7a44' : '#2f78a8'; x.fillRect(0, sy, mpC.width, mpC.height - sy);
  if (AIR.on) { const RW = AIR.mod.RUNWAY, [a, b] = mpx(RW.x1, RW.z1), [c, d] = mpx(RW.x0, RW.z0); x.fillStyle = '#34363e'; x.fillRect(a, b, c - a, d - b); x.fillStyle = '#f4f4f0'; x.fillRect(a + 6, (b + d) / 2 - 1, c - a - 12, 2); }
  x.strokeStyle = 'rgba(232,220,160,.18)'; x.lineWidth = 1; for (let k = 0; k <= 8; k++) { x.beginPath(); x.moveTo(k * CS, 0); x.lineTo(k * CS, sy); x.stroke(); x.beginPath(); x.moveTo(0, k * CS); x.lineTo(mpC.width, k * CS); x.stroke(); }
  const R = N.run;
  for (const p of PIECES) {
    const [a, b] = mpx(p.cx, p.cz), h = CS * IN / CELL; x.globalAlpha = R && R.zone === p.zone && p.idx <= R.k ? .95 : .45; x.fillStyle = ZCOL[p.zone]; x.fillRect(a - h, b - h, h * 2, h * 2); x.globalAlpha = 1;
    if (p === N.last) { x.strokeStyle = '#f4f4e8'; x.lineWidth = 2; x.strokeRect(a - h, b - h, h * 2, h * 2); }
  }
  const arrowTo = (a, b, c, d) => { const an = Math.atan2(d - b, c - a), mx = (a + c) / 2, my = (b + d) / 2; x.beginPath(); x.moveTo(mx + Math.cos(an) * 5, my + Math.sin(an) * 5); x.lineTo(mx + Math.cos(an + 2.4) * 6, my + Math.sin(an + 2.4) * 6); x.lineTo(mx + Math.cos(an - 2.4) * 6, my + Math.sin(an - 2.4) * 6); x.closePath(); x.fill(); };
  for (const p of PIECES) if (p.next) {
    const [a, b] = mpx(p.cx, p.cz), [c, d] = mpx(p.next.cx, p.next.cz); x.strokeStyle = x.fillStyle = p.idx < 0 || p.next.zone !== p.zone ? 'rgba(244,244,232,.5)' : '#0f0f1b';
    x.lineWidth = 3; x.setLineDash(p.next.zone !== p.zone || p.idx < 0 ? [4, 4] : []); x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); x.setLineDash([]); arrowTo(a, b, c, d);
  }
  ZONES.forEach((z, i) => { const [a, b] = mpx(ZFIRST[z].entry.x, ZFIRST[z].entry.z); x.fillStyle = '#f4f4e8'; x.strokeStyle = '#0f0f1b'; x.lineWidth = 3; x.beginPath(); x.arc(a, b, 10, 0, TAU); x.fill(); x.stroke(); x.fillStyle = '#0f0f1b'; x.font = "13px 'Dela Gothic One', sans-serif"; x.textAlign = 'center'; x.fillText(i + 1, a, b + 5); });
  const [a, b] = mpx(S.x, S.z), an = S.yaw; x.save(); x.translate(a, b); x.rotate(-an + Math.PI); x.beginPath(); x.moveTo(0, -9); x.lineTo(7, 7); x.lineTo(-7, 7); x.closePath(); x.fillStyle = '#d83a4a'; x.fill(); x.strokeStyle = '#f4f4e8'; x.lineWidth = 2; x.stroke(); x.restore();
  $('mapl').innerHTML = ZONES.map((z, i) => `<div data-z="${z}"><span class="k sm" style="background:${ZCOL[z]}">${i + 1}</span><b style="color:${ZCOL[z]}">${ZNAME[z]}</b><small>${ZFIRST[z].n} PIEZAS · RÉCORD ${fmtT(ZREC[z])}</small></div>`).join('');
}
function goZone(z) { placeAt(ZFIRST[z].entry); S.combo = null; N.cur = N.run = N.guide = null; toggleMap(false); zoneMsg(ZNAME[z]); }
function toggleMap(on = mapEl.hidden) { mapEl.hidden = !on; showCirc(on); if (on) drawMap(); for (const k in pressed) pressed[k] = false; AU.sfx('ui', on ? 'open' : 'close'); }
addEventListener('keydown', e => {
  if (e.code === 'Tab') { e.preventDefault(); if (running && !PH && garageEl.hidden && !GR.on && !RP) { if (RACE.on) { showCirc(circEl.hidden); AU.sfx('ui', circEl.hidden ? 'close' : 'open'); } else toggleMap(); } return; }
  if (e.code === 'Escape' && RACE.on && !circEl.hidden) { showCirc(false); return; }
  if (mapEl.hidden) return;
  if (e.code === 'Escape') toggleMap(false);
  if (e.code === 'KeyZ') { toggleMap(false); openSel(true); return; }
  const d = /^Digit([1-5])$/.exec(e.code); if (d && ZONES[d[1] - 1]) goZone(ZONES[d[1] - 1]);
});
$('mapl').addEventListener('click', e => { const z = e.target.closest('[data-z]'); if (z) goZone(z.dataset.z); });
mpC.addEventListener('click', e => { const r = mpC.getBoundingClientRect(), X = (3.5 - (e.clientX - r.left) / r.width * 7) * CELL, Z = (3.5 - (e.clientY - r.top) / r.height * 8) * CELL, p = pieceAt(X, Z); if (p) goZone(p.idx < 0 ? 'centro' : p.zone); });

// ---------- CIRCUITOS DEL MUNDO (src/circuits.js + src/race.js): carrera de 3 vueltas contra 4 rivales, cada circuito en su escena ----------
const LAPS = 3;
const RACE = { on: false, id: null, def: null, T: null, R: null, riv: null, set: null, city: null, slow: 0, idx: -1, lap: null, lapN: 0, go: null, cd: 0, last: null, cps: 0, back: null, grip: 1, done: null, t: 0, hitCd: 0, rec: {} };
try { const o = JSON.parse(localStorage.getItem('driftflip.circuitos') || '{}'); for (const k in o) if (o[k] && typeof o[k] === 'object') RACE.rec[k] = o[k]; } catch (e) {}
const saveRec = () => { try { localStorage.setItem('driftflip.circuitos', JSON.stringify(RACE.rec)); } catch (e) {} };
const raceGroup = new THREE.Group(); raceGroup.visible = false; scene.add(raceGroup);
const WATER = CITY.water;
const elRace = $('race');
function swapSets(to, index = true) { const cur = { b: boxes.splice(0), s: surfs.splice(0), r: rails.splice(0) }; boxes.push(...to.b); surfs.push(...to.s); rails.push(...to.r); if (index) reindex(); else unindex(); return cur; }
function buildRaceOnce(id) {
  if (RACE.R && RACE.id === id) return;
  if (RACE.R) {   // otro circuito: fuera el anterior (geometrías fusionadas, materiales, texturas y rivales)
    RACE.riv.dispose(); RACE.R.dispose?.();
    raceGroup.traverse(o => { if (o.geometry && o.geometry !== BOX) o.geometry.dispose(); });
    raceGroup.clear(); RACE.R = null;
  }
  const def = CIRCUIT_BY_ID[id], T = TRACK[id];
  const city = swapSets({ b: [], s: [], r: [] }, false); world = raceGroup;
  seedAt('c:' + id);   // cada circuito con su semilla: siempre igual
  const R = buildRace(def, T, { group: raceGroup, part, kicker, slope, platform, qp, railPath, rails, surfs, M: CITY.M, grad, glow, tint, holo: HOLO_M, seed: seedAt });
  boxes.push(...R.solid); buildRails();
  RACE.riv = makeRivals(R, { group: raceGroup, makeCar, part, groundH, railAt, spawn, dust: (x, y, z) => dustRing(x, y, z, 12, 6, .5), sfx: (n, ...a) => { if (n === 'honk') AU.sfx('honk', ...a); } });
  Math.random = RAND;
  bake(raceGroup, { geo: BOX, chunk: 160 });   // los rivales y lo que se mueve van marcados como dinámicos
  Object.assign(RACE, { R, id, def, T, grip: def.grip ?? 1 });
  RACE.set = swapSets(city); world = cityWorld;
}
function clearSkids() { for (let i = 0; i < SKN; i++) skSet(i, ZERO); skLast[0] = skLast[1] = null; }
function enterRace(id) {
  if (RACE.on && RACE.id !== id) exitRace(true);
  buildRaceOnce(id);
  if (!RACE.on) {
    RACE.back = { x: S.x, z: S.z, yaw: S.yaw };
    RACE.city = swapSets(RACE.set); RACE.on = true;
    cityWorld.visible = false; airGroup.visible = false; if (WATER) WATER.visible = false; ground.visible = false; raceGroup.visible = true; guide.visible = false; N.cur = N.run = N.guide = null;
    elRace.hidden = false; const lets = $('lets'); if (lets) lets.hidden = true;
  }
  setLook(raceLook(RACE.def));   // cada circuito tiene su luz: un estilo de la ciudad con su ajuste
  clearSkids(); clearParts(); REC.clear(); FXL.clear();
  raceStart(); zoneMsg(RACE.def.name);
}
function exitRace(keep = false) {
  if (!RACE.on) return;
  RACE.set = swapSets(RACE.city); RACE.on = false; RACE.slow = 0; if (KP.m) KP.m.visible = false;
  cityWorld.visible = !AIR.on; airGroup.visible = AIR.on; if (WATER) WATER.visible = !AIR.on; ground.visible = true; raceGroup.visible = false; RHUD.hide();
  const lets = $('lets'); if (lets) lets.hidden = AIR.on;
  setLook(BASE); clearSkids(); clearParts(); REC.clear(); FXL.clear();
  if (keep) return;
  const b = RACE.back || (AIR.on ? AIR.A.spawn : CITY.spawn); placeAt({ x: b.x, z: b.z, yaw: b.yaw }); S.combo = null; elCombo.hidden = true;
}
function raceStart() {   // a la parrilla: semáforo, rivales en su sitio, vueltas a cero
  S.combo = null; elCombo.hidden = true;
  placeAt(RACE.R.spawn); RACE.riv.grid();
  Object.assign(RACE, { cd: 3.6, go: null, lap: null, lapN: 0, cps: 0, idx: -1, last: null, done: null, slow: 0, resc: null, best: null, padCd: 0, outT: 0, cutI: null, cutT: 0, draft: 0 });
  RHUD.reset(); RHUD.count(3); AU.sfx('ui', 'part');
}
function raceRespawn(start) {   // P: vuelve a empezar la carrera · O: a la pista, donde estabas
  if (start) { raceStart(); return; }
  S.combo = null; elCombo.hidden = true; RACE.resc = null;
  const CL = RACE.T.CL, n = CL.length; let i = RACE.T.near(S.x, S.z, RACE.idx); for (let k = 0; k < n && CL[i].gap; k++) i = (i + 1) % n;
  const p = CL[(i + 2) % n]; placeAt({ x: p.x, z: p.z, yaw: p.h, y: p.y + 1 }); RACE.idx = i; AU.sfx('ui', 'part');
}
// caer al agua, a un hueco o fuera de la pista (casi imposible con la barrera): se pierde el combo y el coche vuela de vuelta a la pista
function raceRescue(msg) {
  if (RACE.resc) return;
  if (S.combo) AU.sfx('lose'); S.combo = null; elCombo.hidden = true;
  // si te caes de un atajo, vuelves al punto de la pista que corresponde a lo que llevabas recorrido de él (ni más adelante ni más atrás)
  const CL = RACE.T.CL, n = CL.length; let i = RACE.cutI != null ? RACE.cutI : RACE.T.near(S.x, S.z, RACE.idx); RACE.cutI = null; for (let k = 0; k < n && CL[i].gap; k++) i = (i + 1) % n;
  if (AUTO.on) AUTO.log(msg); { const ch = cutHere(); AUTO.lastResc = msg + ' (' + S.x.toFixed(0) + ', ' + S.z.toFixed(0) + ', y ' + S.y.toFixed(1) + (ch ? ', atajo ' + Math.round(ch.f * 100) + '%' : '') + ')'; }
  for (let k = 0; k < 40 && CL[(i + 8) % n].gap; k++) i = (i + 1) % n;
  const q = CL[(i + 8) % n], T = 1.05;
  const c = sparkColor(CAR.cfg, 0, CAR.neonHex);
  for (let k = 0; k < 40; k++) spawn(k % 3 ? c : 0xffffff, V(S.x, S.y + .6, S.z), V(rnd(-7, 7), rnd(3, 12), rnd(-7, 7)), rnd(.5, .9), rnd(.2, .45), { g: 22, basic: k % 2 === 0 });
  S.y = Math.max(S.y, .4);
  const dx = q.x - S.x, dz = q.z - S.z, dy = q.y + .4 - S.y;
  S.grind = S.wall = S.lip = S.mag = S.manual = S.trick = S.vflip = S.chute = S.hop = null; S.drifting = false; S.driftT = S.turboT = S.driftScore = 0;
  S.grounded = false; S.cat = true; S.railCd = T + .4; S.apex = null; S.airYaw = 0; S.w = 0;
  S.vx = dx / T; S.vz = dz / T; S.vy = (dy + .5 * G * T * T) / T; S.yaw = q.h;
  RACE.resc = { t: 0, yaw: q.h, i: (i + 8) % n }; RACE.slow = .18; S.trauma = Math.min(1, S.trauma + .5);
  pop(msg, '#fff'); AU.sfx('ui', 'part'); RHUD.flash('#fff');
}
function rescueStep(dt) {
  const r = RACE.resc; r.t += dt; S.yaw = r.yaw; S.w = 0; S.trick = null; S.vflip = null; S.chute = null;
  for (let k = 0; k < 3; k++) spawn([0xffffff, 0xffe070, 0x8ad8f0][k], V(S.x + rnd(-.8, .8), S.y + .5 + rnd(-.4, .4), S.z + rnd(-.8, .8)), V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)), .45, rnd(.2, .35), { basic: true });
  if (S.grounded || S.grind || r.t > 2.4) {
    const q = RACE.T.CL[r.i], v = 24; RACE.resc = null; S.cat = false;
    if (!S.grounded && !S.grind) placeAt({ x: q.x, z: q.z, yaw: q.h, y: q.y + 1 });
    S.vx = q.dx * v; S.vz = q.dz * v; S.boost = Math.max(S.boost, .5);
    dustRing(S.x, S.y, S.z, 18, 9, .7);
    for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; spawn(k % 2 ? 0xffe070 : 0xffffff, V(S.x, S.y + .3, S.z), V(Math.cos(a) * 12, rnd(1, 4), Math.sin(a) * 12), .35, .35, { basic: true }); }
    pop('¡DE VUELTA!', '#fff'); AU.sfx('land');
  }
}
// barrera de la pista: empuja hacia dentro conservando la velocidad a lo largo (desvía, no frena); contra la pared de una curva, wallride
function raceEdge(dt) {
  const R = RACE.R, CL = R.cl;
  if (S.grind || S.wall || S.lip || S.mag || S.hop || RACE.resc) return;
  const i = RACE.T.near(S.x, S.z, RACE.idx), p = CL[i], lx = -p.dz, lz = p.dx, off = (S.x - p.x) * lx + (S.z - p.z) * lz, a = Math.abs(off), sd = Math.sign(off) || 1;
  const e = R.edge[R.si(sd)][i];
  if (a > R.HWS + 2.2) {   // fuera de la pista (solo por una abertura o al soltarse de un atajo): si toca el suelo de fuera, de vuelta a la pista
    const ch = cutHere();
    if (ch) {   // dentro del pasillo de un atajo: solo si te caes de su tablero (al suelo de debajo)
      if (S.grounded && S.y < ch.y - 2.5) { RACE.outT += dt; if (RACE.outT > .5) { RACE.outT = 0; raceRescue('¡FUERA DEL ATAJO!'); } } else RACE.outT = 0;
      return;
    }
    const ed = R.edge[R.si(sd)], N = CL.length; let nearOpen = false; for (let d = -45; d <= 45 && !nearOpen; d += 3) nearOpen = !ed[(i + d + N) % N];   // junto a una abertura se vuelve por ella
    if (!nearOpen && S.grounded && S.y < p.y + .8) { RACE.outT += dt; if (RACE.outT > .35) { RACE.outT = 0; raceRescue('¡FUERA DE PISTA!'); } } else RACE.outT = 0;
    return;
  }
  RACE.outT = 0;
  if (!e || a <= R.lim || S.y < p.y - 1.5 || S.y > p.y + 32) return;
  const vn = (S.vx * lx + S.vz * lz) * sd, tan = S.vx * p.dx + S.vz * p.dz;
  if (e === 2 && Math.abs(tan) > 14 && vn > 1.5 && S.y < p.y + 3.2) { trackWallStart(i, sd, tan); return; }
  S.x -= lx * sd * (a - R.lim); S.z -= lz * sd * (a - R.lim);
  if (vn <= 0) return;
  S.vx -= lx * sd * vn * 1.25; S.vz -= lz * sd * vn * 1.25;   // rebote suave: lo que iba hacia fuera se pierde, lo que va a lo largo se queda
  if (S.grounded) { const dir = Math.sign(tan) || 1; S.yaw += angDiff(Math.atan2(p.dx * dir, p.dz * dir), S.yaw) * clamp(vn * .05, 0, .5); }
  if (vn > 5) {   // roce fuerte: chispas a lo largo de la barrera, la valla holográfica se enciende
    const cp = V(S.x + lx * sd * 1.1, S.y + .6, S.z + lz * sd * 1.1);
    for (let k = 0; k < 16; k++) spawn(k % 3 ? 0xffe070 : 0xffffff, cp, V(p.dx * tan * .3 + rnd(-3, 3), rnd(1, 6), p.dz * tan * .3 + rnd(-3, 3)), .4, .14, { g: 25, basic: true });
    S.trauma = Math.min(1, S.trauma + vn / 40);
    if (AUTO.on) AUTO.st.hits++;
    if (R.holo[i]) { BWALL.uHit.value = 1; AU.sfx('holoZap', S.x, S.y + 1, S.z); } else AU.sfx('crash', clamp(vn / 25, .2, .7));
  }
}
// índice de la pista en el que estás: en un atajo, el que corresponde a lo recorrido de él (si no, el más cercano saltaría adelante y atrás
// y el puesto parpadearía); tras soltarte del atajo se conserva hasta que vuelves a tocar la pista; durante el rescate, el punto al que vuelas
function raceIdx(prev) {
  const CL = RACE.T.CL, n = CL.length;
  if (RACE.resc) return RACE.resc.i;
  const g = S.grind, ref = g && g.r.cutRef;
  if (ref) { const c = ref.c, f = clamp((ref.off + clamp(g.t, 0, g.r.len)) / c.len, 0, 1), d = ((c.s1 - c.s0) % n + n) % n; RACE.cutI = Math.round(c.s0 + d * f) % n; RACE.cutT = simT; return RACE.cutI; }
  const j = RACE.T.near(S.x, S.z, prev);
  {   // atajos con mecánica propia (tablero, muro, camino): fuera de la pista, lo recorrido de su línea
    const ch = cutHere(), p = CL[j];
    if (ch && Math.hypot(S.x - p.x, S.z - p.z) > RACE.R.HWS + .5) { const c = ch.c, d = ((c.s1 - c.s0) % n + n) % n; RACE.cutI = Math.round(c.s0 + d * ch.f) % n; RACE.cutT = simT; return RACE.cutI; }
  }
  if (RACE.cutI != null) {
    const p = CL[j], off = Math.hypot(S.x - p.x, S.z - p.z);
    if (off > RACE.R.HWS + 2 && simT - RACE.cutT < 6) return RACE.cutI;
    RACE.cutI = null;
  }
  return j;
}
// en qué atajo con mecánica propia estás (DISENO.md §18.5): el punto más cercano de su línea si estás dentro de su pasillo (una vez por paso)
function cutHere() {
  if (cutHere.t === simT && cutHere.x === S.x) return cutHere.v; cutHere.t = simT; cutHere.x = S.x;
  let best = null;
  for (const c of RACE.R.cuts) {
    const L = c.path; if (!L) continue; let bi = -1, bd = 1e18;
    for (let i = 0; i < L.length; i += 4) { const d = (L[i].x - S.x) ** 2 + (L[i].z - S.z) ** 2; if (d < bd) { bd = d; bi = i; } }
    if (bd > (c.hw + 12) ** 2) continue;
    for (let i = Math.max(0, bi - 4); i <= Math.min(L.length - 1, bi + 4); i++) { const d = (L[i].x - S.x) ** 2 + (L[i].z - S.z) ** 2; if (d < bd) { bd = d; bi = i; } }
    const d = Math.sqrt(bd), p = L[bi]; if (d > c.hw + 2.5 || (best && d > best.d)) continue;
    best = { c, i: bi, d, f: bi / (L.length - 1), y: p.y, off: (S.x - p.x) * -p.dz + (S.z - p.z) * p.dx };
  }
  return cutHere.v = best;
}
// muro del atajo del puerto (kind 'wall'): pegado a él con velocidad, wallride largo; no se atraviesa
function cutWallEdge() {
  if (S.wall || S.grind || S.hop || RACE.resc) return;
  const ch = cutHere(); if (!ch || !ch.c.wall) return;
  const src = ch.c.wall, L = src.cl, p = L[ch.i], tan = S.vx * p.dx + S.vz * p.dz;
  if (!src.ok(ch.i) || S.y > p.y + 3.5) return;
  if (ch.off < -.35 && tan > 8 && S.railCd <= 0) { trackWallStart(ch.i, -1, tan, src); return; }
  if (ch.off < -1.05) { const lx = -p.dz, lz = p.dx, vn = S.vx * lx + S.vz * lz; S.x += lx * (-1.05 - ch.off); S.z += lz * (-1.05 - ch.off); if (vn < 0) { S.vx -= lx * vn; S.vz -= lz * vn; } }
}
// rebufo: pegado detrás de un rival (3–22 m, en su estela) el aire empuja; al segundo y pico, ¡REBUFO! (turbo y combo)
function raceDraft(dt) {
  const sp = Math.hypot(S.vx, S.vz); let on = false;
  if (sp > 20 && S.grounded && RACE.go !== null && !RACE.resc) {
    const fx = S.vx / sp, fz = S.vz / sp;
    for (const r of RACE.riv.list) { const dx = r.x - S.x, dz = r.z - S.z, al = dx * fx + dz * fz, la = Math.abs(dx * fz - dz * fx); if (al > 3 && al < 22 && la < 2.4 && Math.abs(r.y - S.y) < 1.5) { on = true; break; } }
  }
  if (RACE.draft < 0) { RACE.draft = Math.min(0, RACE.draft + dt); return; }   // recién lanzado: un respiro
  if (!on) { RACE.draft = Math.max(0, RACE.draft - dt * 2); return; }
  RACE.draft += dt; S.vx += S.vx / sp * 5 * dt; S.vz += S.vz / sp * 5 * dt;
  // líneas de aire: de la cola del rival hacia el coche, más cuantas más cargado (y el viento silba: audio.js)
  const kq = clamp(RACE.draft / 1.3, 0, 1);
  for (let k = 0; k < 2 + kq * 3; k++) { const a = rnd(0, TAU), rr = rnd(1, 2.6) * (1.2 - kq * .4); spawn(k % 3 ? 0xffffff : 0xbfeaff, V(S.x + Math.cos(a) * rr + S.vx * .12, S.y + .7 + Math.sin(a) * rr * .6, S.z + Math.sin(a) * rr + S.vz * .12), V(-S.vx * .7, 0, -S.vz * .7), .28, .07 + kq * .06, { basic: true }); }
  if (RACE.draft > 1.3) {
    RACE.draft = -2.5; S.boostL = Math.max(S.boostL || 0, 1); S.boost = Math.max(S.boost, 1); turboKick(1, 'air'); AU.sfx('draftGo'); AU.sfx('turbo', 1);
    showTrick('¡REBUFO!', addCombo('REBUFO', 150)); if (AUTO.on) AUTO.st.draft++;
  }
}
function raceSlow(dt) { if (!RACE.on || RACE.slow <= 0) return dt; RACE.slow -= dt; return dt * (RACE.slow > .12 ? .25 : .6); }   // cámara lenta del choque
const ordinal = n => n + 'º';
const MEDAL = ['', 'ORO', 'PLATA', 'BRONCE'], MEDAL_C = ['', '#f2c230', '#c8ccd8', '#c8844a'];
function raceProg() {   // metros de pista recorridos desde la salida (para la clasificación)
  const n = RACE.T.N, i = RACE.idx < 0 ? RACE.T.near(S.x, S.z) : RACE.idx, f = ((i - RACE.R.startS) % n + n) % n;
  return RACE.lap === null ? (f > n / 2 ? f - n : f) : RACE.lapN * RACE.R.L + f;
}
function racePlace() { const me = raceProg(); return 1 + RACE.riv.list.filter(r => RACE.riv.prog(r) > me).length; }
const hexNum = c => typeof c === 'string' ? parseInt(c.slice(1), 16) : c;
// real: paso sin cámara lenta. El cronómetro de carrera (RACE.clk) cuenta tiempo real: la cámara lenta de un choque no regala décimas
// rampas que se leen (DISENO.md §18.11): el labio de la rampa a la que vas late con un halo que crece y se apaga
const KP = { m: null };
function kickPulse() {
  if (!KP.m) { KP.m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xfff6b0, transparent: true, opacity: .6, depthWrite: false, fog: false })); scene.add(KP.m); }
  const m = KP.m; let best = null, bd = 55 * 55;
  if (RACE.on && !RACE.resc && !S.grind && !S.hop) { const sp = Math.hypot(S.vx, S.vz) || 1, fx = S.vx / sp, fz = S.vz / sp, h = Math.atan2(fx, fz); for (const k of RACE.R.kicks) { const dx = k.x - S.x, dz = k.z - S.z, d = dx * dx + dz * dz; if (d < bd && dx * fx + dz * fz > 5 && Math.abs(k.y - S.y) < 6 && Math.abs(angDiff(k.yaw, h)) < .7) { bd = d; best = k; } } }
  m.visible = !!best; if (!best) return;
  const ph = (simT * 2.5) % 1, d = Math.sqrt(bd); m.position.set(best.x, best.y + .1, best.z); m.rotation.y = best.yaw; m.scale.set(best.w + .4 + ph * 1.4, .25 + ph * .6, .5 + ph * .5); m.material.opacity = (1 - ph) * .75 * clamp(1.5 - d / 55, 0, 1);
}
function raceStep(dt, real = dt) {
  kickPulse();
  RACE.clk = (RACE.clk || 0) + real;
  const R = RACE.R, CL = RACE.T.CL;
  if (RACE.cd > 0) {   // semáforo: 3, 2, 1, ¡YA! (el coche espera en la parrilla)
    const before = Math.ceil(RACE.cd - .6); RACE.cd -= dt; const now = Math.ceil(RACE.cd - .6);
    const sp = R.spawn; S.x = sp.x; S.z = sp.z; S.vx = S.vz = 0;
    if (now !== before && now >= 1) { RHUD.count(now); AU.sfx('ui', 'click'); }
    if (RACE.cd <= 0) { RACE.go = RACE.clk; RHUD.count(0); AU.sfx('turbo', 1); }
  }
  if (RACE.resc) rescueStep(dt); else { raceEdge(dt); cutWallEdge(); }
  {   // atajos con mecánica propia: su nombre al entrar; en el puente colgante (wind), ráfagas de lado que se anuncian con jirones de niebla
    const ch = RACE.resc ? null : cutHere(); RACE.gust = 0;
    if (ch && ch.c.name && ch.f > .02 && ch.f < .5 && RACE.cutIn !== ch.c) { RACE.cutIn = ch.c; pop('¡' + ch.c.name + '!', '#f2c230'); }
    if (!ch && simT - (RACE.cutOut || 0) > 3) RACE.cutIn = null; if (ch) RACE.cutOut = simT;
    if (ch && (ch.c.kind === 'deck' || ch.c.kind === 'trail') && !S.grounded && !S.grind && !S.wall && !S.hop && S.y > ch.y - 1.5) {   // en el aire sobre el atajo: en el aire no se gira, así que la línea te lleva (gira la velocidad hacia ella y te acerca al centro)
      const p = ch.c.path[ch.i], sp = Math.hypot(S.vx, S.vz) || 1, h = Math.atan2(S.vx, S.vz), dh = angDiff(Math.atan2(p.dx, p.dz), h);
      if (Math.abs(dh) < 1.2) { const a = clamp(dh, -1.6 * dt, 1.6 * dt), lx = -p.dz, lz = p.dx, pull = clamp(-ch.off * 1.5, -6, 6) * dt; S.vx = Math.sin(h + a) * sp + lx * pull; S.vz = Math.cos(h + a) * sp + lz * pull; S.yaw += a; }
    }
    if (ch && ch.c.wind && !S.grind) {
      const T = 4.2, k = Math.floor(simT / T), fr = (simT % T) / T, dir = k % 2 ? 1 : -1, g = fr < .45 ? Math.sin(Math.PI * fr / .45) ** 2 : 0, pre = fr > .8 ? (fr - .8) / .2 : 0;
      const p = ch.c.path[ch.i], lx = -p.dz, lz = p.dx; RACE.gust = Math.max(g, pre * .3);
      const wk = clamp((ch.f - .1) / .15, 0, 1) * clamp((.95 - ch.f) / .1, 0, 1);   // ni al entrar ni al salir: el viento sopla en mitad del puente
      S.vx += lx * dir * g * wk * ch.c.wind * dt; S.vz += lz * dir * g * wk * ch.c.wind * dt;
      const nd = (k + (fr > .8 ? 1 : 0)) % 2 ? 1 : -1;   // los jirones van del lado del que vendrá (o viene) la ráfaga
      for (let q = 0; q < RACE.gust * 4; q++) { const a = rnd(-12, 12), h = rnd(-.5, 3); spawn(q % 2 ? 0xf4f0e8 : 0xd8d0c4, V(S.x + p.dx * a - lx * nd * 9, S.y + h, S.z + p.dz * a - lz * nd * 9), V(lx * nd * rnd(14, 22) + S.vx * .8, rnd(-.5, .5), lz * nd * rnd(14, 22) + S.vz * .8), .7, rnd(.2, .4), { basic: true }); }
    }
  }
  for (const r of RACE.riv.list) if (r.warnNew) { r.warnNew = false; if (Math.hypot(r.x - S.x, r.z - S.z) < 14) pop('¡CUIDADO: ' + r.def.name + '!', r.def.col); }   // BRASA avisa antes de echarse encima
  RACE.hitCd = Math.max(0, RACE.hitCd - dt); RACE.padCd = Math.max(0, RACE.padCd - dt);
  const hit = RACE.riv.collide(S, !!(S.grind || S.wall || S.lip || S.mag || RACE.resc));
  if (hit) {   // choque con un rival: más suave (poca cámara lenta, empujón corto) y con mucho más efecto
    RACE.slow = .28; S.trauma = Math.min(1, S.trauma + hit.J / 28); S.w += rnd(-1, 1) * hit.J * .03; S.compV += hit.J * .05;
    const p = V(hit.x, hit.y, hit.z), rc = hexNum(hit.r.def.col), mine = sparkColor(CAR.cfg, 0, CAR.neonHex);
    for (let i = 0; i < 36; i++) spawn([0xffffff, 0xffe070, rc, mine][i % 4], p, V(rnd(-10, 10), rnd(2, 11), rnd(-10, 10)), .6, rnd(.12, .22), { g: 25, basic: true });
    for (let i = 0; i < 10; i++) spawn(i % 2 ? rc : 0xffffff, p, V(rnd(-6, 6), rnd(4, 10), rnd(-6, 6)), rnd(.7, 1.1), rnd(.25, .4), { g: 30 });   // lascas de pintura
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; spawn(i % 2 ? rc : 0xffffff, p, V(Math.cos(a) * 14, .5, Math.sin(a) * 14), .22, .3, { basic: true }); }   // onda del golpe
    dustRing(hit.x, hit.y - .6, hit.z, 10, 7, .55); RHUD.flash(hit.r.def.col);
    AU.sfx('crash', clamp(hit.J / 16, .35, 1)); pop('¡CHOQUE CON ' + hit.r.def.name + '!', hit.r.def.col); score += Math.round(hit.J * 10);
  }
  if (RACE.hitCd <= 0) for (const f of R.hits) {   // animales del circuito (ñus, hipopótamos): te lanzan por los aires, nunca te frenan
    const h = f(S); if (!h) continue;
    RACE.hitCd = .5; RACE.slow = .12; S.trauma = Math.min(1, S.trauma + .3);
    if (S.grounded || S.vy < 4) { S.grounded = false; S.manual = null; if (S.drifting) endDrift(true); S.vy = h.launch || 11; S.y += .15; S.apex = null; }
    const p = V(h.x, S.y + .6, h.z); for (let i = 0; i < 18; i++) spawn(i % 2 ? 0xd8b880 : 0xffffff, p, V(rnd(-6, 6), rnd(2, 8), rnd(-6, 6)), .6, .3, { g: 20, drag: 2 });
    AU.sfx('wallJump'); showTrick(h.name, addCombo(h.combo || h.name, h.pts || 200)); break;
  }
  if (RACE.padCd <= 0 && S.grounded) for (const pd of R.pads) {   // aceleradores: al menos a su velocidad, mirando hacia la pista
    const ux = S.x - pd.x, uz = S.z - pd.z, u = ux * pd.dx + uz * pd.dz, v = -ux * pd.dz + uz * pd.dx;
    if (Math.abs(u) > pd.L / 2 || Math.abs(v) > pd.w / 2 || Math.abs(S.y - pd.y) > 1.5) continue;
    const vf = S.vx * pd.dx + S.vz * pd.dz, vl = -S.vx * pd.dz + S.vz * pd.dx, nv = Math.max(vf, pd.v);
    S.vx = pd.dx * nv - pd.dz * vl * .3; S.vz = pd.dz * nv + pd.dx * vl * .3; S.yaw += angDiff(Math.atan2(pd.dx, pd.dz), S.yaw) * .6;
    RACE.padCd = .6; if (pd.soft) { const c = V(S.x, S.y + .4, S.z); for (let k = 0; k < 10; k++) spawn(k % 2 ? 0xf2c230 : 0xffffff, c, V(-pd.dx * rnd(8, 16) + rnd(-2, 2), rnd(0, 2), -pd.dz * rnd(8, 16) + rnd(-2, 2)), .3, .15, { basic: true }); AU.sfx('turboReady', 1); break; }
    S.boost = Math.max(S.boost, .6); turboKick(1); AU.sfx('turbo', 1); break;
  }
  // vueltas: cruzar la meta tras pasar por los 3 puntos de control (un atajo puede saltarse tramos largos)
  const n = CL.length, prev = RACE.idx, i = raceIdx(prev); RACE.idx = i;
  raceDraft(dt);
  if (prev >= 0 && RACE.go !== null) {
    const d = ((i - prev) % n + n) % n, st = R.startS, crossed = c => { const k = ((c - prev) % n + n) % n; return k > 0 && k <= d; };
    if (d > 0 && d < n * .4) {
      [.25, .5, .75].forEach((q, b) => { if (crossed((st + Math.round(n * q)) % n)) RACE.cps |= 1 << b; });
      if (crossed(st)) {
        if (RACE.lap !== null && RACE.cps === 7) {
          const t = RACE.clk - RACE.lap, rc = RACE.rec[RACE.id] || (RACE.rec[RACE.id] = {}), rec = rc.lap == null || t < rc.lap; RACE.last = t; RACE.lapN++; if (AUTO.on) AUTO.st.laps.push(+t.toFixed(1));
          if (RACE.best == null || t < RACE.best) RACE.best = t;
          if (rec) { rc.lap = t; saveRec(); }
          if (RACE.lapN === LAPS && !RACE.done) {   // meta: puesto y tiempo total
            const tot = RACE.clk - RACE.go, pl = racePlace(), best = rc.total == null || tot < rc.total; RACE.done = { place: pl, total: tot, rec: best, lapRec: rec };
            const MT = medalTimes(RACE.T), md = MT.findIndex(t => tot <= t) + 1; Object.assign(RACE.done, { medal: md, mt: MT, newMedal: md > 0 && (rc.medal == null || md < rc.medal) }); if (RACE.done.newMedal) rc.medal = md;
            if (md > 0) {   // medalla: confeti de su color y fanfarria (más larga cuanto mejor)
              const cc = [0, 0xf2c230, 0xd8dce6, 0xd08a4a][md]; AU.sfx('medal', md);
              for (let k = 0; k < (RACE.done.newMedal ? 90 : 40); k++) { const a = rnd(0, TAU), v = rnd(3, 9); spawn(k % 3 ? cc : 0xffffff, V(S.x, S.y + 2, S.z), V(Math.cos(a) * v + S.vx * .6, rnd(8, 18), Math.sin(a) * v + S.vz * .6), rnd(1.2, 2.2), rnd(.18, .32), { g: 9 }); }
            }
            if (AUTO.on) AUTO.finish();
            if (best) rc.total = tot; if (rc.place == null || pl < rc.place) rc.place = pl; saveRec();
            RHUD.end(RACE.done); AU.sfx('bank', 1000, pl === 1);
          } else { RHUD.lap(t, rec); AU.sfx('bank', 1000, rec); if (RACE.lapN === LAPS - 1 && !RACE.done) zoneMsg('ÚLTIMA VUELTA'); }
        }
        RACE.lap = RACE.clk; RACE.cps = 0;
      }
    }
  }
  // caer al vacío (por un hueco o una abertura): de vuelta a la pista
  const ty = CL[i].y;
  if (!RACE.resc && !S.grind && !S.hop && !cutHere() && (ty > 2.5 || CL[i].gap) && ((S.grounded && S.y < ty - 3) || S.y < ty - 5)) raceRescue('¡AL VACÍO!');
  RHUD.step(dt);
}
// ---- interfaz de carrera: puesto, vueltas y tiempo arriba; clasificación a la izquierda; semáforo y meta en el centro ----
// ---------- PILOTO AUTOMÁTICO (DISENO.md, lista de comprobación de circuitos) ----------
// F9 en carrera: el coche sigue la línea de NEÓN (todas las barras y todo lo obligatorio) con las mismas teclas que un jugador y cuenta rescates,
// golpes fuertes contra la barrera, wallrides, atascos y rebufos; al acabar, una línea [AUTO] en la consola.
// ?autotest en la dirección: recorre los nueve circuitos sin dibujar y a toda velocidad, prueba que cada atajo engancha desde su rampa
// y llega al final, y deja el informe en la consola y en window.__autotest
const AUTO = {
  on: false, k: -1, stuckT: 0, st: null, rows: [],
  start() { this.on = true; this.k = -1; this.stuckT = 0; this.st = { laps: [], resc: [], hits: 0, walls: 0, wallJ: 0, draft: 0, stuck: 0, t0: simT }; },
  stop() { this.on = false; for (const k of ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'Space']) K[k] = false; },
  log(msg) {
    if (!this.st) return; const i = RACE.idx >= 0 ? RACE.idx : RACE.T.near(S.x, S.z), p = RACE.T.CL[i], off = (S.x - p.x) * -p.dz + (S.z - p.z) * p.dx;
    this.st.resc.push(msg + ' ' + Math.round(p.s) + 'm' + (/[?&]autotest/.test(location.search) ? ` (lado ${off.toFixed(1)}, y ${S.y.toFixed(1)}/${p.y.toFixed(1)}${S.wall ? ' pared' : ''}${S.grounded ? '' : ' aire'})` : ''));
  },
  row(d) {
    const st = this.st, r = { circuito: RACE.def.name, puesto: d ? d.place : '—', total: d ? +d.total.toFixed(1) : 'SIN TERMINAR', oro: medalTimes(RACE.T)[0], medalla: d ? MEDAL[d.medal] || '—' : '—', vuelta: RACE.best ? +RACE.best.toFixed(1) : '—', vueltas: st.laps.join(' / '),
      margen: Math.round(raceProg() - Math.max(...RACE.riv.list.map(q => RACE.riv.prog(q)))), rescates: st.resc.length, golpes: st.hits, wallrides: st.walls, atascos: st.stuck, rebufos: st.draft, donde: st.resc.join(' | ') };
    this.rows.push(r); console.log('[AUTO]', JSON.stringify(r)); return r;
  },
  finish() { this.row(RACE.done); this.stop(); },
  drive(dt) {
    const rt = RACE.riv.list[1].route, n = rt.length, sp = Math.hypot(S.vx, S.vz);
    for (const k of ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'Space']) K[k] = false;
    if (RACE.cd > 0 || RACE.done || RACE.resc) return;
    if (S.grind) { const b = S.grind.bal; K.KeyW = true; if (b > .08) K.KeyA = true; else if (b < -.08) K.KeyD = true; return; }   // en la barra: equilibrio
    let best = -1, bd = 1e18; const scan = (a, b) => { for (let j = a; j <= b; j++) { const i = ((j % n) + n) % n, p = rt[i], d = (p.x - S.x) ** 2 + (p.z - S.z) ** 2; if (d < bd) { bd = d; best = i; } } };
    if (this.k >= 0) scan(this.k - 10, this.k + 60); if (this.k < 0 || bd > 400) scan(0, n - 1); this.k = best;
    let t = rt[(best + Math.round(6 + sp * .35)) % n]; const vt = rt.v[(best + Math.round(sp * .6)) % n];
    { const N = RACE.T.N, i = RACE.idx >= 0 ? RACE.idx : RACE.T.near(S.x, S.z); for (const c of RACE.R.cuts) { const d = ((c.s0 - i) % N + N) % N; if (d < 45 || d > N - 30) { t = RACE.T.pt(i + Math.round(6 + sp * .35), -Math.sign(c.off0) * 5); break; } } }   // los atajos tienen su propia prueba: en carrera, lejos de su rampa
    if (S.grounded) { const err = angDiff(Math.atan2(t.x - S.x, t.z - S.z), S.yaw); if (err > .03) K.KeyA = true; else if (err < -.03) K.KeyD = true; }
    if (sp > vt + 4) K.KeyS = true; else K.KeyW = true;
    if (RACE.go !== null && sp < 4 && !S.wall) { this.stuckT += dt; if (this.stuckT > 2.5) { this.stuckT = 0; this.st.stuck++; this.log('ATASCO'); raceRespawn(false); } } else this.stuckT = 0;
  },
};
// ?autotest: tareas en cola (cada circuito: la carrera y luego sus atajos), muchos pasos de 1/60 s por fotograma
const ATS = {
  run: false, q: [], cur: null, cuts: [],
  tick(drive) {   // un paso de simulación como en frame(), sin dibujar
    const dt = 1 / 60; hitstop = 0; if (drive) drive(dt);
    const sd = raceSlow(dt); step(sd); record(sd); raceStep(sd, dt);
    const rdt = RACE.slow > 0 ? dt * .3 : dt; RACE.t += rdt;
    if (RACE.cd <= 0) RACE.riv.update(rdt, { x: S.x, z: S.z, p: raceProg(), on: RACE.go !== null && !RACE.done });
    for (const f of RACE.R.anim) f(RACE.t, rdt, RACE.riv.list);
    updParts(dt);
  },
  race(id) {
    return { init() { enterRace(id); AUTO.start(); },
      step() {
        ATS.tick(dt => AUTO.drive(dt)); if (!AUTO.on) return true;
        const pr = raceProg(); if (pr > (this.best ?? -1e9) + 5) { this.best = pr; this.bt = simT; } else if (simT - (this.bt ?? simT) > 15) { AUTO.log('SIN AVANZAR'); this.bt = simT; raceRespawn(false); }   // sin progreso: se apunta y se le devuelve a la pista
        if (simT - AUTO.st.t0 > 420) { AUTO.row(null); AUTO.stop(); return true; } return false;
      } };
  },
  cut(id, ci, vk = 1) {   // desde la recta de delante (12 a 40 m antes), en su carril y a 34 m/s (vk: más rápido, como con turbo), con W: ¿engancha el atajo y llega al final?
    let c, t0, got = false, end = false, resc = false, fMax = 0, skip = false;   // skip: cestas que suben y bajan; a turbo se vuela por encima (a propósito)
    return { init() { enterRace(id); RACE.cd = 0; RACE.go = RACE.clk || 0; c = RACE.R.cuts[ci]; skip = vk > 1 && c.bob; let b = 12; while (b < 40 && Math.abs(RACE.T.at(c.s0 - b - 1).k) < .008) b++; const p = RACE.T.pt(c.s0 - b, c.path ? Math.sign(c.off0) * 6 : c.off0); placeAt({ x: p.x, z: p.z, yaw: p.h, y: p.y + .6 }); S.boost = 0; S.boostL = 0; RACE.draft = 0; S.vx = p.dx * 34 * vk; S.vz = p.dz * 34 * vk; t0 = simT; },
      step() {
        if (skip) { const r = { circuito: RACE.def.name, atajo: c.name || c.id, tipo: c.kind, entrada: Math.round(34 * vk), omitido: 'cestas que se mueven: a turbo se vuela por encima (a propósito)' }; ATS.cuts.push(r); console.log('[AUTO-ATAJO]', JSON.stringify(r)); return true; }
        ATS.tick(() => {
          for (const k of ['KeyW', 'KeyS', 'KeyA', 'KeyD']) K[k] = false; K.KeyW = true;
          if (S.grind) { const b = S.grind.bal; if (b > .08) K.KeyA = true; else if (b < -.08) K.KeyD = true; return; }
          if (!S.grounded || S.wall || S.hop) return;
          let q;
          if (c.path) {   // atajo con línea propia: la sigue (o.aim: algo a la derecha, pegado al muro)
            const L = c.path, ch = cutHere(), sp = Math.hypot(S.vx, S.vz), i = ch && ch.c === c ? ch.i : 0, p = L[Math.min(L.length - 1, i + Math.round(5 + sp * .3))];
            q = { x: p.x + p.dz * c.aim, z: p.z - p.dx * c.aim };
          } else if (!got) q = RACE.T.pt(c.s0 + 6, c.off0);
          if (q) { const err = angDiff(Math.atan2(q.x - S.x, q.z - S.z), S.yaw); if (err > .02) K.KeyA = true; else if (err < -.02) K.KeyD = true; }
        });
        if (c.path) {
          const ch = cutHere(); if (ch && ch.c === c && ch.f > .04) { got = true; fMax = Math.max(fMax, ch.f); }
          const tp = RACE.T.CL[RACE.T.near(S.x, S.z)]; if (got && fMax > .9 && Math.hypot(S.x - tp.x, S.z - tp.z) < RACE.R.HWS && S.grounded) end = true;
        } else { const ref = S.grind && S.grind.r.cutRef; if (ref && ref.c === c) { got = true; fMax = Math.max(fMax, (ref.off + S.grind.t) / c.len); const last = c.rails.at(-1).r; if (S.grind.r === last && S.grind.t > last.len - 4) end = true; } }
        if (RACE.resc) resc = true;
        if (end || resc || simT - t0 > 40) { const r = { circuito: RACE.def.name, atajo: c.name || c.id, tipo: c.kind, entrada: Math.round(34 * vk), largo: Math.round(c.len), engancha: got, llega: end, recorrido: Math.round(fMax * 100) + '%', rescate: resc, s: +(simT - t0).toFixed(1), donde: resc ? AUTO.lastResc || '' : '' }; ATS.cuts.push(r); console.log('[AUTO-ATAJO]', JSON.stringify(r)); return true; }
        return false;
      } };
  },
  begin() {
    const only = (location.search.match(/autotest=([\w,]+)/) || [])[1]?.split(',');   // ?autotest=yucatan,alpes: solo esos
    const cutsOnly = /[?&]atajos/.test(location.search);   // ?autotest&atajos: solo los atajos
    for (const c of WORLD_CIRCUITS) { if (only && !only.includes(c.id)) continue; if (!cutsOnly) this.q.push(this.race(c.id)); this.q.push(this.cut(c.id, 0)); this.q.push(this.cut(c.id, 0, 1.3)); }
    this.run = true;
  },
  frame() {
    const t0 = performance.now();
    while (performance.now() - t0 < 45) {
      if (!this.cur) { this.cur = this.q.shift(); if (!this.cur) { this.run = false; window.__autotest = { done: true, races: AUTO.rows, cuts: this.cuts }; console.table(AUTO.rows); console.table(this.cuts); return; } this.cur.init(); }
      if (this.cur.step()) this.cur = null;
    }
  },
};
const RHUD = (() => {
  const box = $('race'), cd = $('rcd'), lb = $('rlb'), end = $('rend'), fl = $('rfl');
  box.innerHTML = '<div class="rp"><b id="rPos">1</b><span><i id="rSuf">º</i><small>DE 5</small></span></div><div class="rm"><div class="rl">VUELTA <b id="rLap">1</b><small>/' + LAPS + '</small></div><div class="rt" id="rTime">0:00.0</div><div class="rx" id="rLast"></div></div>';
  cd.innerHTML = '<div class="lights"><i></i><i></i><i></i></div><b id="rcdN"></b>';
  const ePos = $('rPos'), eLap = $('rLap'), eTime = $('rTime'), eLast = $('rLast'), eN = $('rcdN'), lamps = [...cd.querySelectorAll('i')];
  let place = 0, tLb = 0, cdT = 0;
  const kick = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
  return {
    reset() { place = 0; end.hidden = true; cd.hidden = false; eN.textContent = ''; lamps.forEach(l => l.className = ''); cd.className = 'hud'; eLast.textContent = ''; eLast.className = 'rx'; lb.hidden = false; },
    count(k) {   // 3, 2, 1: se encienden las luces rojas · 0: ¡YA! (todas blancas)
      cdT = k ? 0 : 1.1;
      if (k) { lamps.forEach((l, j) => l.className = j < 4 - k ? 'on' : ''); eN.textContent = k; } else { lamps.forEach(l => l.className = 'go'); eN.textContent = '¡YA!'; }
      kick(eN, 'pop'); cd.classList.toggle('go', !k);
    },
    lap(t, rec) { eLast.textContent = (rec ? 'RÉCORD ' : 'VUELTA ') + fmtT(t); eLast.className = 'rx' + (rec ? ' rec' : ''); kick(eLast, 'pop'); pop((rec ? '¡MEJOR VUELTA! ' : 'VUELTA ') + fmtT(t), rec ? '#ff1f3d' : '#fff'); },
    end(d) {
      const win = d.place === 1;
      end.innerHTML = `<small>META · ゴール</small><b class="${win ? 'w' : ''}">${d.place}<i>º</i></b><p>${win ? '¡VICTORIA!' : d.place <= 3 ? 'PODIO' : 'PUESTO ' + d.place}</p>`
        + `<div class="md">${d.medal ? `<i style="background:${MEDAL_C[d.medal]}">${MEDAL[d.medal]}${d.newMedal ? ' · ¡NUEVA!' : ''}</i>` : '<i class="no">SIN MEDALLA</i>'}<small>ORO ${fmtT(d.mt[0])} · PLATA ${fmtT(d.mt[1])} · BRONCE ${fmtT(d.mt[2])}</small></div>`
        + `<div class="tt"><span>TOTAL <b>${fmtT(d.total)}</b>${d.rec ? '<em>RÉCORD</em>' : ''}</span><span>MEJOR VUELTA <b>${fmtT(RACE.best)}</b>${d.lapRec ? '<em>RÉCORD</em>' : ''}</span></div><p class="k">P REPETIR · TAB CIRCUITOS</p>`;
      end.hidden = false; kick(end, 'pop'); lb.hidden = true;
    },
    flash(c) { fl.style.background = `radial-gradient(circle,transparent 35%,${c}88)`; fl.style.transition = 'none'; fl.style.opacity = 1; void fl.offsetWidth; fl.style.transition = 'opacity .45s ease-out'; fl.style.opacity = 0; },
    step(dt) {
      if (cdT > 0) { cdT -= dt; if (cdT <= 0) cd.hidden = true; }
      if (RACE.cd > 0 || RACE.done) { setTxt(eTime, RACE.done ? fmtT(RACE.done.total) : '0:00.0'); }
      else setTxt(eTime, fmtT(RACE.clk - RACE.go));
      setTxt(eLap, String(Math.min(LAPS, RACE.lapN + 1)));
      const pl = RACE.done ? RACE.done.place : racePlace();
      if (pl !== place) { if (place) kick(box, pl < place ? 'up' : 'down'); place = pl; setTxt(ePos, String(pl)); box.classList.toggle('p1', pl === 1); }
      tLb -= dt; if (tLb <= 0 && !lb.hidden) {   // clasificación en directo: tú y los cuatro rivales, con la distancia al de delante
        tLb = .25; const me = raceProg(), rows = [{ me: true, p: me, name: 'TÚ', col: '#ff1f3d' }, ...RACE.riv.list.map(r => ({ p: RACE.riv.prog(r), name: r.def.name, col: r.def.col }))].sort((a, b) => b.p - a.p);
        lb.innerHTML = rows.map((r, j) => `<li class="${r.me ? 'me' : ''}"><i style="background:${r.col}"></i>${j + 1} ${r.name}${j ? `<small>+${Math.max(0, Math.round(rows[0].p - r.p))} M</small>` : ''}</li>`).join('');
      }
    },
    hide() { box.hidden = cd.hidden = lb.hidden = end.hidden = true; },
  };
})();
function drawRaceMini() {
  const CL = RACE.T.CL, RR = 170, sc = MMS / (2 * RR), fx = Math.sin(S.yaw), fz = Math.cos(S.yaw), o = MMS / 2, x = mmX;
  const P = (X, Z) => { const dx = X - S.x, dz = Z - S.z; return [o + (-dx * fz + dz * fx) * sc, o - (dx * fx + dz * fz) * sc]; };
  x.clearRect(0, 0, MMS, MMS); x.fillStyle = 'rgba(15,15,27,.78)'; x.fillRect(0, 0, MMS, MMS);
  x.lineJoin = x.lineCap = 'round'; x.beginPath(); for (let i = 0; i <= CL.length; i += 4) { const p = CL[i % CL.length], [a, b] = P(p.x, p.z); i ? x.lineTo(a, b) : x.moveTo(a, b); }
  x.closePath(); x.strokeStyle = '#5a5a6a'; x.lineWidth = RHW * 2 * sc + 2; x.stroke();
  x.strokeStyle = 'rgba(242,194,48,.85)'; x.lineWidth = 1.4;
  for (const r of rails) { x.beginPath(); r.segs.forEach((g, k) => { const [a, b] = P(g.ax, g.az); k ? x.lineTo(a, b) : x.moveTo(a, b); const [c, d] = P(g.ax + g.dx * g.len, g.az + g.dz * g.len); x.lineTo(c, d); }); x.stroke(); }
  { const p = CL[RACE.R.startS], [a, b] = P(p.x, p.z); x.fillStyle = '#f4f4e8'; x.fillRect(a - 3, b - 3, 6, 6); }
  for (const r of RACE.riv.list) { const [a, b] = P(r.x, r.z); x.beginPath(); x.arc(a, b, 4, 0, TAU); x.fillStyle = r.def.col; x.fill(); x.strokeStyle = '#0f0f1b'; x.lineWidth = 2; x.stroke(); }
  x.beginPath(); x.moveTo(o, o - 7); x.lineTo(o + 5, o + 5); x.lineTo(o - 5, o + 5); x.closePath(); x.fillStyle = '#f4f4e8'; x.fill(); x.strokeStyle = '#0f0f1b'; x.lineWidth = 2; x.stroke();
  const txt = RACE.def.name; if (mmT.textContent !== txt) mmT.textContent = txt;
}
// menú CIRCUITOS (TAB): los 9 circuitos con su trazado y récords; en el mapa de la ciudad va a la derecha del mapa
const circEl = document.createElement('div'); circEl.id = 'circ'; circEl.className = 'hud box'; circEl.hidden = true; document.body.append(circEl);
const circThumb = {};
function thumbOf(id) {
  if (circThumb[id]) return circThumb[id];
  const CL = TRACK[id].CL, cv = document.createElement('canvas'); cv.width = 108; cv.height = 72; const x = cv.getContext('2d'), k = 64 / 500, P = p => [54 - p.x * k, 36 - p.z * k * .95];
  x.fillStyle = '#1c1c2c'; x.fillRect(0, 0, 108, 72); x.lineJoin = 'round'; x.beginPath(); CL.forEach((p, i) => { const [a, b] = P(p); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.closePath();
  x.strokeStyle = '#0f0f1b'; x.lineWidth = 6; x.stroke(); x.strokeStyle = '#e8c870'; x.lineWidth = 2.5; x.stroke();
  const [a, b] = P(CL[TRACK[id].startS]); x.fillStyle = '#d83a4a'; x.fillRect(a - 3, b - 3, 6, 6); return circThumb[id] = cv.toDataURL();
}
function renderCirc() {
  circEl.innerHTML = "<h2>CIRCUITOS</h2>" + WORLD_CIRCUITS.map(c => {
    const r = RACE.rec[c.id] || {};
    return `<div class="cr${RACE.on && RACE.id === c.id ? ' on' : ''}" data-go="${c.id}"><img alt="" src="${thumbOf(c.id)}"><span><b>${c.name}</b><small>${r.total != null ? 'MEJOR ' + fmtT(r.total) + (r.place ? ' · ' + ordinal(r.place) : '') : (TRACK[c.id].L / 1000).toFixed(1).replace('.', ',') + ' KM · ' + LAPS + ' VUELTAS'}${r.medal ? ` · <em style="color:${MEDAL_C[r.medal]}">${MEDAL[r.medal]}</em>` : ' · ORO ' + fmtT(medalTimes(TRACK[c.id])[0])}</small></span></div>`;
  }).join('')
    + (RACE.on ? `<button class="ex" data-exit="1">VOLVER A LA CIUDAD</button>` : '')
    + `<p>P REPETIR CARRERA · O VOLVER A LA PISTA${RACE.on ? ' · TAB CERRAR' : ''}</p>`;
}
function closeGarage() { garageEl.close(); mapEl.hidden = true; circEl.hidden = true; for (const k in pressed) pressed[k] = false; }
function showCirc(on) { if (on) { (RACE.on ? document.body : mapEl.querySelector('.mg')).append(circEl); renderCirc(); } circEl.hidden = !on; }
circEl.addEventListener('click', e => {
  const g = e.target.closest('[data-go]'), b = e.target.closest('button');
  if (g) { closeGarage(); enterRace(g.dataset.go); MAP_ID = g.dataset.go; try { localStorage.setItem('driftflip.mundo', MAP_ID); } catch (e) {} }
  else if (b?.dataset.exit) { closeGarage(); exitRace(); MAP_ID = 'ciudad'; try { localStorage.setItem('driftflip.mundo', MAP_ID); } catch (e) {} zoneMsg('CIUDAD'); }
});

// ---------- bucle ----------
let last = performance.now(), running = false, keysT = 0;
const start = $('start'), elKeys = $('keys');
// ---------- menú de ajustes ----------
const setEl = $('set'), fmtSet = (k, v) => k === 'fov' ? (v > 0 ? '+' : '') + v + '°' : v + '%';
function syncSet() { $('setLook').textContent = lookCtl.name; for (const i of setEl.querySelectorAll('input')) { i.value = SET[i.dataset.k]; i.nextElementSibling.textContent = fmtSet(i.dataset.k, SET[i.dataset.k]); } }
function toggleSet(on = setEl.hidden) { setEl.hidden = !on; if (on) syncSet(); for (const k in pressed) pressed[k] = false; for (const k in K) K[k] = false; AU.sfx('ui', on ? 'open' : 'close'); }
setEl.addEventListener('input', e => { const k = e.target.dataset.k; if (!k) return; SET[k] = +e.target.value; e.target.nextElementSibling.textContent = fmtSet(k, SET[k]); applySet(); });
setEl.addEventListener('click', e => { e.stopPropagation(); const lb = e.target.closest('[data-look]'); if (lb) { lookCtl.step(+lb.dataset.look); $('setLook').textContent = lookCtl.name; AU.sfx('ui', 'click'); return; } if (e.target.id === 'setR') { Object.assign(SET, SET_DEF); syncSet(); applySet(); AU.sfx('ui', 'click'); } else if (e.target.id === 'setX' || e.target === setEl) toggleSet(false); });
start.querySelector('[data-set]').addEventListener('click', e => { e.stopPropagation(); toggleSet(true); });
start.addEventListener('click', () => { start.hidden = true; running = true; AU.init(); });
addEventListener('keydown', e => {
  if (PH) return;
  if (e.code === 'KeyC' && e.target.tagName !== 'INPUT' && garageEl.hidden && !GR.on && mapEl.hidden) { toggleSet(); return; }
  if (!setEl.hidden) { if (e.code === 'Escape') toggleSet(false); return; }
  if (e.code === 'KeyV' && RP) { recVideo(); return; }
  if (e.code === 'KeyT' && RP) { nextFilt(); return; }
  if (e.code === 'KeyG' && !running && !SEL.on) start.click();   // abrir el taller también arranca el juego
  if (e.code === 'KeyB' && running && !RP && e.target.tagName !== 'INPUT') AU.sfx('claxon', CAR.cfg.claxon);   // claxon elegido en el taller
  if (e.code === 'KeyM') { AU.init(); const muted = AU.toggle(); if (!muted && !AU.started) { AU.started = true; AU.sfx('start'); } const k = [...document.querySelectorAll('#keys span')].find(s => s.textContent.startsWith('M ')); if (k) k.lastChild.nodeValue = muted ? ' SONIDO (OFF)' : ' SONIDO (ON)'; }
  if (e.code === 'F9' && RACE.on && running) { e.preventDefault(); if (AUTO.on) AUTO.stop(); else AUTO.start(); pop(AUTO.on ? 'PILOTO AUTOMÁTICO' : 'PILOTO MANUAL', '#fff'); return; }
  if (e.code === 'KeyH') { keysT = $('keys').classList.contains('fade') ? 0 : 99; }
  if (e.code === 'KeyK') { LINES = LINES === 360 ? 720 : 360; resize(); }
  if ((e.code === 'KeyL' || (e.code === 'Escape' && RP)) && running && !FLY && garageEl.hidden && !GR.on) toggleReplay();
  if (!running && !SEL.on && !start.hidden && (e.code === 'KeyW' || e.code === 'Space')) start.click();
  if (e.code === 'KeyZ' && running && !PH && !FLY && !RP && garageEl.hidden && !GR.on && mapEl.hidden) openSel(true);
});
addEventListener('resize', resize); resize();
// voz del motor del coche montado (el taller la cambia con carChanged)
AU.setCar(CAR.cfg); AU.setClock(() => simT);
addEventListener('click', e => { if (e.target.closest && e.target.closest('#circ button')) AU.sfx('ui', 'click'); });   // el taller suena por su cuenta (hooks de makeGarage)
// ---------- taller: el coche flota quieto en el sitio, cámara orbital con el ratón y los controles siguen animándolo ----------
const GR = { lift: 0, yaw: 0, pitch: .12, dist: 10, spin: 0, trick: null, drag: null, on: false };
addEventListener('pointerdown', e => { if (!garageEl.hidden && !e.target.closest?.('#garage,#mycars,#circ,#tc')) GR.drag = [e.clientX, e.clientY]; });
addEventListener('pointermove', e => { if (!GR.drag) return; GR.yaw -= (e.clientX - GR.drag[0]) * .008; GR.pitch = clamp(GR.pitch + (e.clientY - GR.drag[1]) * .006, -.35, 1.3); GR.drag = [e.clientX, e.clientY]; });
addEventListener('pointerup', () => { GR.drag = null; });
addEventListener('wheel', e => { if (!garageEl.hidden && !e.target.closest?.('#garage,#mycars,#circ')) { GR.dist = clamp(GR.dist * (1 + Math.sign(e.deltaY) * .1), 4, 16); e.preventDefault(); } }, { passive: false });
function garageStep(dt) {
  const open = !garageEl.hidden;
  if (!GR.on) {   // entrar: parar el coche en el suelo y olvidar estados de movimiento
    AU.sfx('garageIn'); GR.on = true; GR.yaw = camYaw.v + Math.PI * .8; GR.pitch = .12; GR.trick = null; GR.spin = 0;
    S.grind = null; S.trick = null; S.vflip = null; S.drifting = false; S.combo = null; S.manual = null; S.wall = null; S.lip = null; S.airYaw = 0; S.wallRoll = 0; elBal.hidden = true; S.vx = S.vz = S.vy = S.w = 0; S.chute = S.apex = null; S.chK = S.chV = 0; chuteVis(0);
    S.y = groundH(S.x, S.z, S.y + .6); S.grounded = true; S.pitch = S.lean = 0; setTxt(elDrift, ''); elCombo.hidden = true;
  }
  const thr = K.KeyW, brk = K.KeyS, hb = K.Space;   // en el taller las flechas eligen pieza: se prueba con WASD
  const sIn = (K.KeyA ? 1 : 0) - (K.KeyD ? 1 : 0);
  S.sSm += (sIn - S.sSm) * Math.min(1, dt * (sIn ? 7 : 10));
  for (const [code, q] of [['KeyQ', true], ['KeyE', false]]) if (pressed[code] && open && !GR.trick) { GR.trick = { T: TR[pickTrick(q)], t: 0 }; AU.sfx('trick', trickAxis(GR.trick.T)); }
  pressed.KeyQ = pressed.KeyE = pressed.Space = pressed.KeyP = pressed.KeyO = false;
  GR.spin = hb ? GR.spin * Math.exp(-6 * dt) : clamp(GR.spin + ((thr ? 40 : 0) - (brk ? 30 : 0)) * dt - GR.spin * .6 * dt, -12, 60);   // velocidad virtual de las ruedas
  GR.lift += ((open ? 3.2 : 0) - GR.lift) * Math.min(1, dt * 4);
  if (!open) {   // salir: caída en picado desde donde flota y aterrizaje con golpe (lo resuelve la física normal)
    const h = groundH(S.x, S.z, S.y + .6); S.y = h + GR.lift; S.grounded = false; S.vy = -30; S.airT = 0; S.slam = true;
    GR.on = false; GR.lift = 0; GR.trick = null; camPos.copy(camera.position); return false;
  }
  let tR = 0, tP = 0, tY = 0;
  if (GR.trick) { const T = GR.trick.T; GR.trick.t += dt; const p = clamp(GR.trick.t / T.dur, 0, 1), e = (1 - (1 - p) ** 2.4) * TAU; tR = (T.roll || 0) * e; tP = (T.pitch || 0) * e; tY = (T.yaw || 0) * e; if (p >= 1) GR.trick = null; }
  const lT = S.sSm * -.08 * clamp(GR.spin / 20, 0, 1) + (hb ? S.sSm * .1 : 0), pT = thr ? -.05 : brk ? .06 : 0;
  S.leanV += (140 * (lT - S.lean) - 11 * S.leanV) * dt; S.lean += S.leanV * dt;
  S.pitchV += (140 * (pT - S.pitch) - 11 * S.pitchV) * dt; S.pitch += S.pitchV * dt;
  const t = performance.now() / 1000, bob = Math.sin(t * 1.6) * .08;
  car.position.set(S.x, S.y + GR.lift + bob, S.z); car.rotation.y = S.yaw + (hb ? S.sSm * .35 : 0);
  tilt.rotation.set(S.pitch + tP, tY, S.lean + tR); body.scale.set(1, 1, 1); body.position.y = 0;
  for (const w of wheels) { w.sp.rotation.x += GR.spin * dt / .36; if (w.front) w.piv.rotation.y = S.sSm * .45; }
  tailSet(brk || hb);
  const fx = Math.sin(car.rotation.y), fz = Math.cos(car.rotation.y);
  if (thr && GR.spin > 25) for (const ex of [exL, exR]) spawn(flamePal(CAR.cfg, [0xffffff, 0xffe070, 0xff8a20])[Math.random() * 3 | 0], ex.getWorldPosition(V()), V(-fx * 8 + rnd(-1, 1), rnd(0, 1.5), -fz * 8 + rnd(-1, 1)), .15, rnd(.2, .4), { basic: true });
  if (hb && GR.spin > 4) for (const k of [1, -1]) if (Math.random() < .5) spawn(smokeColor(CAR.cfg, smokeCols), toWorld(k * .88, -GR.lift - bob, -1.4).setY(S.y + GR.lift + bob + .1), V(rnd(-1, 1) - fx * 2, rnd(.5, 1.5), rnd(-1, 1) - fz * 2), rnd(.5, .8), rnd(.3, .55), { drag: 1.5, grow: true });
  if (GR.trick) for (const tp of [tipL, tipR]) spawn(0xf4f4ff, tp.getWorldPosition(V()), V(), .35, .22, { basic: true });
  const sh = groundH(S.x, S.z, S.y + .6); shadow.position.set(S.x, sh + .05, S.z); shadow.rotation.z = car.rotation.y; shadow.scale.setScalar(.9 + bob); shadow.material.opacity = .45;
  const c = V(S.x, S.y + GR.lift * .55 + .6, S.z), d = GR.dist * Math.cos(GR.pitch);
  const cp = c.clone().add(V(Math.sin(GR.yaw) * d, Math.sin(GR.pitch) * GR.dist, Math.cos(GR.yaw) * d));
  cp.y = Math.max(cp.y, groundH(cp.x, cp.z, cp.y) + .5);
  camNear(c.x, c.z, GR.dist + 3);
  for (let k = 1; k <= 4 && segHit(c, cp) < 1; k++) { const pa = Math.min(1.3, GR.pitch + k * .3), dd = GR.dist * Math.cos(pa); cp.set(c.x + Math.sin(GR.yaw) * dd, c.y + Math.sin(pa) * GR.dist, c.z + Math.cos(GR.yaw) * dd); }   // pared detrás: mira desde más arriba
  camera.position.lerp(cp, Math.min(1, dt * (open ? 8 : 3))); pullIn(c, camera.position); camera.lookAt(c);
  camera.fov += (55 - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix(); sky.position.copy(camera.position);
  post.uniforms.uVig.value = .28; elSpd._v = 0; elSpd.firstChild.nodeValue = 0;
  S.skid = hb && GR.spin > 4 ? .5 : 0;
  return true;
}
// ---------- repetición: últimos 10 s con cámaras de cine (L) ----------
function fxPlay(e, on = true) {
  if (e[1] === 'p') { if (on) spawn(e[2], e[3], e[4].clone(), e[5], e[6], e[7]); }
  else if (e[1] === 's') skSet(e[2], on ? e[3] : ZERO);
  else if (e[1] === 'c' || e[1] === 'C') { const b = (e[1] === 'c') === on; e[2].broken = b; e[2].g.visible = !b; }   // cartel roto (c) o repuesto (C)
  else { const BK = AIR.on ? AIR.A.brk : CITY.brk;   // rompibles del mapa en el que estás
    if (e[1] === 'B') { if (on) BK.fix(e[2]); else BK.smash(e[2]); }   // jarrón repuesto
    else if (on) BK.smash(e[2]); else BK.fix(e[2]); }
}
function fxRewind() { clearParts(); for (let i = FXL.length - 1; i >= 0; i--) fxPlay(FXL.at(i), false); RP.fi = 0; }   // deja el mundo como al principio de la repetición
function fxTo(t) { while (RP.fi < FXL.length && FXL.at(RP.fi)[0] <= t) fxPlay(FXL.at(RP.fi++)); }
function record(dt) {
  simT += dt; const fw = wheels.find(w => w.front);
  REC.push([simT, car.position.x, car.position.y, car.position.z, car.rotation.y, tilt.rotation.x, tilt.rotation.y, tilt.rotation.z, body.scale.x, body.scale.y, body.scale.z, body.position.y, wheels[0].sp.rotation.x, fw ? fw.piv.rotation.y : 0, tailM.color.getHex(), worldSnap(), S.chK, S.chute ? S.chute.t : 0]);
  REC.dropWhile(r => r[0] < simT - 10);
  const t0 = REC.first()[0]; FXL.dropWhile(e => e[0] < t0);
}
// lo que se mueve en el mundo también se graba (si no, en la repetición el jefe, el tráfico o los rivales se quedan quietos y el coche flota)
function worldSnap() {
  if (RACE.on) { const a = []; for (const r of RACE.riv.list) { const c = r.C.car, t = r.C.tilt; a.push(c.position.x, c.position.y, c.position.z, c.rotation.y, t.rotation.x, t.rotation.y, t.rotation.z, r.sh.position.x, r.sh.position.y, r.sh.position.z); } a.race = true; return a; }
  if (AIR.on) { const a = []; AIR.J.snap(a); a.air = true; return a; }
  const a = [BOSS.x, BOSS.z, BOSS.yaw, BOSS.ph, CRANE ? CRANE.th : 0];
  for (const B of BENDS) a.push(B.e); for (const p of EX.pops) a.push(p.k);
  for (const c of TRAFFIC.cars) a.push(c.g.position.x, c.g.position.z, c.g.rotation.y);
  LOC.snap(a);
  return a;
}
function applyWorld(w) {
  if (!w) return;
  if (w.race) { if (RACE.on) RACE.riv.list.forEach((r, i) => { const o = i * 10; r.C.car.position.set(w[o], w[o + 1], w[o + 2]); r.C.car.rotation.y = w[o + 3]; r.C.tilt.rotation.set(w[o + 4], w[o + 5], w[o + 6]); r.sh.position.set(w[o + 7], w[o + 8], w[o + 9]); }); return; }
  if (w.air) { if (AIR.on) AIR.J.show(w, 0); return; }
  if (RACE.on || AIR.on) return;
  BOSS.g.position.set(w[0], 0, w[1]); BOSS.g.rotation.y = w[2]; for (const L of BOSS.legs) L.lg.rotation.x = Math.sin(w[3] + L.off) * .4;
  if (CRANE) CRANE.head.rotation.y = w[4];
  let i = 5; for (const B of BENDS) B.set(smooth(w[i++])); for (const p of EX.pops) p.g.scale.y = w[i++];
  for (const c of TRAFFIC.cars) { c.g.position.set(w[i], 0, w[i + 1]); c.g.rotation.y = w[i + 2]; i += 3; }
  LOC.show(w, i);
}
function applyRec(f) {
  applyWorld(f[15]);
  car.position.set(f[1], f[2], f[3]); car.rotation.y = f[4]; tilt.rotation.set(f[5], f[6], f[7]); body.scale.set(f[8], f[9], f[10]); body.position.y = f[11];
  for (const w of wheels) { w.sp.rotation.x = f[12]; if (w.front) w.piv.rotation.y = f[13]; } tailSet(f[14] === TAIL_BRK); chuteVis(f[16] || 0, f[17] || 0);
  const sh = groundH(f[1], f[3], f[2] + .6); shadow.position.set(f[1], sh + .05, f[3]); shadow.rotation.z = f[4]; const hk = clamp(1 - (f[2] - sh) / 12, .3, 1); shadow.scale.setScalar(.7 + hk * .3); shadow.material.opacity = .32 * hk;
}
function anchorAt() {   // trípode: donde estará el coche dentro de 1,3 s, a un lado de la trayectoria
  let j = RP.i; while (j < REC.length - 1 && REC.at(j)[0] < RP.t + 1.3) j++;
  const f = REC.at(j), c = Math.cos(f[4]), s = Math.sin(f[4]);
  RP.anchor = V(f[1] - c * 7 * RP.side, f[2] + 1.6, f[3] + s * 7 * RP.side); RP.aimP = V(f[1], f[2] + .8, f[3]);
}
function shotCam(f) {
  const p = V(f[1], f[2] + .8, f[3]), fx = Math.sin(f[4]), fz = Math.cos(f[4]);
  let cp, fov = 55, k = 1;
  if (RP.shot === 0) { cp = RP.anchor.clone(); fov = 45; }   // trípode fijo junto a la trayectoria
  else if (RP.shot === 1) { const up = f[2] - groundH(f[1], f[3], f[2] + .6) > .6 ? 1 : 0; cp = p.clone().add(V(-fx * 5 - fz * 1.4 * RP.side, -.3 + up, -fz * 5 + fx * 1.4 * RP.side)); fov = 78; k = RP.dt * 6; }   // persecución a ras de suelo (en barra, a un lado para no meterse en ella)
  else if (RP.shot === 2) { const a = RP.a + RP.st * .7; cp = p.clone().add(V(Math.sin(a) * 8, 2.2, Math.cos(a) * 8)); }   // órbita
  else if (RP.shot === 3) { cp = p.clone().add(V(-fz * 3 * RP.side, 16, -fx * 3 - fz * 4)); fov = 50; k = RP.dt * 4; }   // cenital
  else { cp = p.clone().add(V(-fz * 6 * RP.side + fx * 2, .2, fx * 6 * RP.side + fz * 2)); fov = 60; k = RP.dt * 5; }   // travelling lateral
  return { p, cp, fov, k };
}
function newShot() {
  RP.shot = (RP.shot + 1 + (Math.random() < .3 ? 1 : 0)) % 5; RP.st = 0; RP.side = Math.random() < .5 ? -1 : 1; RP.a = rnd(0, TAU); RP.cut = true;
  anchorAt();
  // si el plano nace tapado (edificio, torre, barco...), prueba el otro lado y, si tampoco, el cenital
  for (let n = 0; n < 2; n++) {
    const { p, cp } = shotCam(REC.at(RP.i)); camNear(p.x, p.z, 26);
    if (segHit(p, cp) >= 1 && (RP.shot !== 0 || segHit(RP.aimP, RP.anchor) >= 1)) return;
    if (n === 0) { RP.side *= -1; RP.a += Math.PI; anchorAt(); } else RP.shot = 3;
  }
}
function replayStep(dt) {
  RP.t += dt; RP.st += dt; RP.dt = dt;
  if (VREC) { if (RP.t > VREC.end) stopVideo(false); else rpLabel(); }
  if (RP.t > REC.last()[0]) { RP.t = REC.first()[0]; RP.i = 0; fxRewind(); newShot(); }
  fxTo(RP.t);
  while (RP.i < REC.length - 1 && REC.at(RP.i + 1)[0] <= RP.t) RP.i++;
  if (RP.st > 2.6) newShot();
  const f = REC.at(RP.i); applyRec(f);
  let { p, cp, fov, k } = shotCam(f);
  if (RP.cut) { k = 1; RP.cut = false; }
  camera.position.lerp(cp, Math.min(1, k)); camera.position.y = Math.max(camera.position.y, groundH(camera.position.x, camera.position.z, camera.position.y) + .4);
  camNear(p.x, p.z, camera.position.distanceTo(p) + 2); pullIn(p, camera.position);   // nunca dentro de un edificio ni detrás de una pared
  camera.lookAt(p); camera.fov = fov; camera.updateProjectionMatrix(); sky.position.copy(camera.position); post.uniforms.uVig.value = .35;
}
// ---------- exportar la repetición a vídeo (V): lienzo + mezcla de audio → mp4/webm descargable ----------
let VREC = null;
function rpLabel() { $('rpl').textContent = VREC ? '● GRABANDO ' + Math.round(clamp((RP.t - REC.first()[0]) / (VREC.end - REC.first()[0]), 0, 1) * 100) + '%' : '● REPETICIÓN'; $('rpx').innerHTML = VREC ? 'L · CANCELAR' : 'T · FILTRO &nbsp; V · GUARDAR VÍDEO &nbsp; L · SALIR'; }
function recVideo() {
  if (!RP || VREC) return;
  if (!window.MediaRecorder || !canvas.captureStream) { $('rpl').textContent = '● TU NAVEGADOR NO PUEDE GRABAR'; return; }
  AU.init();
  const vs = canvas.captureStream(30), as = AU.recStream(), st = new MediaStream([...vs.getVideoTracks(), ...(as ? as.getAudioTracks() : [])]);
  const mt = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m));
  let mr; try { mr = new MediaRecorder(st, mt ? { mimeType: mt, videoBitsPerSecond: 8e6 } : {}); } catch (e) { $('rpl').textContent = '● NO SE PUDO GRABAR'; return; }
  const ch = [], rec = VREC = { mr, end: REC.last()[0], cancel: false };
  mr.ondataavailable = e => { if (e.data.size) ch.push(e.data); };
  mr.onstop = () => {
    vs.getTracks().forEach(t => t.stop());
    if (rec.cancel || !ch.length) return;
    const type = (mr.mimeType || mt || 'video/webm').split(';')[0], ext = type.includes('mp4') ? 'mp4' : 'webm', d = new Date(), p2 = n => String(n).padStart(2, '0');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(ch, { type })); a.download = `drift-flip-${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}.${ext}`;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  };
  RP.t = REC.first()[0]; RP.i = 0; RP.shot = -1; fxRewind(); newShot();   // graba la repetición entera desde el principio
  mr.start(250); AU.sfx('ui', 'save'); rpLabel();
}
function stopVideo(cancel) { if (!VREC) return; VREC.cancel = cancel; if (VREC.mr.state !== 'inactive') VREC.mr.stop(); VREC = null; if (RP) rpLabel(); }
function toggleReplay() {
  if (RP) { stopVideo(true); clearParts(); for (let i = RP.fi; i < FXL.length; i++) if (FXL.at(i)[1] !== 'p') fxPlay(FXL.at(i)); RP = null; FILT = -1; setLook(homeLook()); AU.sfx('replayOut'); document.body.classList.remove('replay'); $('rp').hidden = true; for (const k in pressed) pressed[k] = false; if (REC.length) applyRec(REC.last()); syncPrevPose(); return; }
  if (REC.length < 30) return;
  RP = { t: REC.first()[0], i: 0, shot: -1, st: 0, dt: 0, fi: 0 }; fxRewind(); newShot(); document.body.classList.add('replay'); $('rp').hidden = false; rpLabel(); FILT = -1; setLook(homeLook());
  AU.sfx('replayIn');
}
// estado para el sonido: coche (o la repetición) + oyente (cámara) + barrio y emisores del mundo
const _cd = new THREE.Vector3();
function audioFrame(dt) {
  const garage = !garageEl.hidden || GR.on, spd = Math.hypot(S.vx, S.vz), fx = Math.sin(S.yaw), fz = Math.cos(S.yaw);
  const tk = !S.grounded && !S.grind && S.trick && !S.trick.done ? Math.sin(Math.PI * clamp(S.trick.t / S.trick.T.dur, 0, 1)) : GR.trick ? .6 : 0;
  const bm = S.grind || S.manual || S.lip;
  const c = { spd: garage ? 0 : spd, vf: S.vx * fx + S.vz * fz, thr: !!(K.KeyW || K.ArrowUp), grounded: S.grounded, grind: !!S.grind, wall: !!S.wall, slipping: !!S.slipping, boost: S.boost, garage, spin: GR.spin,
    skid: S.skid || 0, gMat: S.grind ? railMat(S.grind.r) : 0, gSpd: S.grind ? S.grind.spd : 0, gSlide: S.grind && S.grind.slide, wallSpd: S.wall ? S.wall.spd : 0,
    rot: Math.min(1, tk + (S.grounded || S.grind || S.wall || garage ? 0 : Math.abs(S.w) / 6) + (S.vflip ? .3 : 0)), air: !S.grounded && !S.grind && !S.wall && !garage, balT: bm ? clamp((Math.abs(bm.bal) - .55) / .45, 0, 1) : 0, draft: RACE.on ? Math.max(RACE.draft > 0 ? clamp(RACE.draft / 1.3, 0, 1) : 0, RACE.gust || 0) : 0 };
  camera.getWorldDirection(_cd); const P = car.position, L = camera.position;
  const holo = [[WORLD - P.x, WORLD, P.z], [WORLD + P.x, -WORLD, P.z], [WORLD - P.z, P.x, WORLD], [P.z + 470, P.x, -470]].sort((p, q) => p[0] - q[0])[0];   // muro del límite más cercano
  let ringPos = null; const rn = !RACE.on && !AIR.on && railNear(RING, L.x, L.z); if (rn && rn.d < 140) ringPos = { x: rn.x, y: rn.h, z: rn.z };
  const env = { lx: L.x, ly: L.y, lz: L.z, lfx: _cd.x, lfz: _cd.z, cx: P.x, cy: P.y + .6, cz: P.z, replay: !!RP, frozen: garage || hitstop > 0, garage,
    dist: RACE.on || AIR.on ? 'centro' : districtOf(L.x, L.z), sea: RACE.on || AIR.on ? 0 : clamp((-SOUTH_LIMIT + 60 - L.z) / 60, 0, 1), ring: !!(S.grind && S.grind.r.sky), ringPos,
    holo: RACE.on ? null : { x: holo[1], y: P.y + 2, z: holo[2], d: holo[0] },
    traffic: RACE.on ? RACE.riv.list.map(r => ({ x: r.x, z: r.z, v: r.v, tow: false })) : AIR.on ? [] : TRAFFIC.cars.map(t => ({ x: t.g.position.x, z: t.g.position.z, v: t.v, tow: !!t.surf })),
    crane: !RACE.on && !AIR.on && CRANE && (() => { const [x, y, z] = magPos(CRANE.th); return { x, y, z, ready: CRANE.cd <= 0, swing: S.mag ? 1 : 0 }; })(),
    boss: RACE.on || AIR.on ? { x: 1e4, z: 1e4 } : { x: BOSS.x, z: BOSS.z }, music: true, mult: S.combo ? S.combo.mult : 0 };
  AU.update(dt, c, env, RP ? RP.t : simT);
}
// ================= EXTRAS: rampas hidráulicas, carteles rompibles, letras D-R-I-F-T-F-L-I-P y modo foto =================
// (var: reset() los consulta antes de que exista este bloque)
var EX = null, PH = null;
// cartel rompible en el aire (los de la ciudad y los del aeropuerto): p = { x, y, z, yaw, sc?, col?, ci? }
const SIGN_SC = [[0xd83a4a, 0xf4f4e8], [0x3a8ae8, 0xf2c230], [0x5ad06a, 0x0f0f1b], [0xe86a8a, 0xf4f4e8], [0xf2c230, 0x0f0f1b]];
function makeSign(p, i, grp) {
  const k = p.sc || 1, ci = p.col ?? p.ci ?? i % SIGN_SC.length, g = new THREE.Group(), [c1, c2] = SIGN_SC[ci], gh = groundH(p.x, p.z, p.y), ph = p.y - gh - 1.2 * k;
  part(g, 4.6 * k, 2.4 * k, .25 * k, c1, 0, 0, 0); part(g, 4.0 * k, .45 * k, .28 * k, c2, 0, .35 * k, 0, false); part(g, 2.6 * k, .3 * k, .28 * k, c2, 0, -.4 * k, 0, false);
  for (const x of [-1.9 * k, 1.9 * k]) part(g, .16 * k, ph, .16 * k, 0x6a6a78, x, -1.2 * k - ph / 2, 0);
  g.position.set(p.x, p.y, p.z); g.rotation.y = p.yaw; g.userData.dyn = true; grp.add(g);
  return { ...p, sc: k, ci, g, cols: [c1, c2], broken: false, t: 0 };
}
// ================= LOCURAS 2 (src/locuras2.js): puente levadizo, ballena, dirigible, monorraíl, torre giratoria y barrio pinball =================
seedAt('g:loc'); const LOC = makeLocuras2({ scene, world: cityWorld, part, mat, glow, HULL, BOX, RAIL, railPath, rails, boxes, surfs, kicker, drawPoly, anchors: CITY.anchors, addCombo, showTrick, pop,
  sfx: (...a) => AU.sfx(...a), spawn, V, SOUTH_LIMIT, grad, ringPath, pathAt, rnd, S: () => S });
const inWater = (x, z) => RACE.on ? RACE.T.water(x, z) : !AIR.on && LOC.water(x, z);   // mar y canal del puerto · agua de los circuitos
function extrasReset() { if (!EX) return; for (const s of [...EX.signs, ...AIR.signs]) if (s.broken) { s.broken = false; s.g.visible = true; } }
seedAt('g:ex'); EX = (() => {
  const busy = (x, z, r) => boxes.some(b => Math.abs(b.x - x) < b.hw + r && Math.abs(b.z - z) < b.hd + r)
    || surfs.some(s => Math.hypot(s.x - x, s.z - z) < r + 10) || rails.some(q => { const n = railNear(q, x, z); return n && n.d < r; }) || onRoad(x, z);
  const spread = (cands, n, seed = []) => {   // muestreo del punto más lejano: reparte por toda la ciudad
    const out = [...seed]; cands = cands.slice();
    while (out.length < n && cands.length) {
      let bi = 0, bd = -1;
      cands.forEach((c, i) => { const d = out.length ? Math.min(...out.map(o => Math.hypot(o.x - c.x, o.z - c.z))) : 1e9; if (d > bd) { bd = d; bi = i; } });
      out.push(cands.splice(bi, 1)[0]);
    }
    return out;
  };
  // ---- rampas hidráulicas: planas en la calle; se levantan cuando te acercas ----
  const cand = [];
  for (const c of [-120, -40, 40, 120]) for (let t = -168; t <= 168; t += 12) {
    if (Math.abs(Math.abs(t) - 40) < 18) continue;
    const dir = (t / 12 | 0) % 2 ? 1 : -1;
    if (!busy(c, t, 7)) cand.push({ x: c, z: t, yaw: dir > 0 ? 0 : Math.PI });
    if (!busy(t, c, 7)) cand.push({ x: t, z: c, yaw: dir > 0 ? Math.PI / 2 : -Math.PI / 2 });
  }
  const L = 8, H = 2.8;
  const pops = (FIX.pops?.map(([x, z, yaw]) => ({ x, z, yaw })) || spread(cand, 6)).map(p => {   // sitios congelados en src/fixed.js
    const sx = Math.sin(p.yaw), cz = Math.cos(p.yaw);
    kicker(p.x - sx * L / 2, p.z - cz * L / 2, p.yaw, 6, L, H);
    const s = surfs.at(-1), g = world.children.at(-1); s.pop = true; g.userData.dyn = true;
    // franjas de aviso amarillas y negras en el suelo, alrededor de la plataforma
    for (let i = -2; i <= 2; i++) part(world, 1, .04, .5, i % 2 ? INK : RAIL, p.x + Math.cos(p.yaw) * i * 1.2 - sx * (L / 2 + .6), .02, p.z - Math.sin(p.yaw) * i * 1.2 - cz * (L / 2 + .6), false);
    const o = { ...p, s, g, k: .05, up: false }; s.H = H * o.k; g.scale.y = o.k; return o;
  });
  // ---- carteles en el aire, al final de los saltos (rampas con hueco delante) ----
  const SC = [[0xd83a4a, 0xf4f4e8], [0x3a8ae8, 0xf2c230], [0x5ad06a, 0x0f0f1b], [0xe86a8a, 0xf4f4e8], [0xf2c230, 0x0f0f1b]];
  const sc = [];
  for (const s of surfs) {
    if (s.k !== 'k') continue; const top = s.b + (s.pop ? H : s.H); if (top - s.b < 1.8) continue;
    const ex = s.x + s.s * s.L, ez = s.z + s.c * s.L; if (groundH(ex + s.s * 2.5, ez + s.c * 2.5) > top - 1) continue;   // rampa que sube a otro nivel, no salto
    const d = 7 + (top - s.b) * .3, x = ex + s.s * d, z = ez + s.c * d, y = top + 1.3;   // donde pasa el coche a velocidad normal
    if (groundH(x, z) > y - 3.2 || boxes.some(b => b.h > y - 3 && Math.abs(b.x - x) < b.hw + 4 && Math.abs(b.z - z) < b.hd + 4)) continue;
    sc.push({ x, z, y, yaw: s.yaw });
  }
  // carteles gigantes que pide una pieza (sitio fijo); los normales no se ponen cerca
  const big = CITY.anchors.filter(a => a.type === 'bigsign').map(a => ({ x: a.x, z: a.z, y: a.y, yaw: a.yaw, sc: 2.6, col: a.col }));
  const magA = CITY.anchors.find(a => a.type === 'crane'), clear = c => !big.some(b => Math.hypot(b.x - c.x, b.z - c.z) < 20) && !(magA && Math.hypot(magA.gx - c.x, magA.gz - c.z) < 16);   // ni junto al gigante ni bajo el imán
  const free = FIX.signs?.map(([x, y, z, yaw, ci]) => ({ x, y, z, yaw, ci })) || spread(sc.filter(clear), 22).map((p, i) => ({ ...p, ci: (i + big.length) % SC.length }));   // congelados en src/fixed.js
  const signs = [...big, ...free].map((p, i) => makeSign(p, i, world));
  // ---- letras: D R I F T F L I P sobre barras repartidas por la ciudad (la primera, en la barra infinita) ----
  const WORD = 'DRIFTFLIP';
  let got = new Set(); try { got = new Set(JSON.parse(localStorage.getItem('driftflip.letras')) || []); } catch (e) {}
  const rc = rails.filter(r => !r.own && !r.moving && !r.boss && r.len > 6).map(r => { const m = railAt(r, r.len / 2); return { x: m.x, z: m.z, h: m.h }; });
  const sk = railAt(RING, RING.len * .37), spots = FIX.letters?.map(([x, z, h]) => ({ x, z, h })) || spread(rc, WORD.length, [{ x: sk.x, z: sk.z, h: sk.h }]);   // congeladas en src/fixed.js
  // una I va en el aire, en el vuelo de la catapulta de la grúa imán (la del polígono, si cayó allí; si no, la segunda)
  const catI = CRANE ? ([2, 7].find(i => districtOf(spots[i].x, spots[i].z) === 'poligono') ?? 7) : -1;
  const letters = spots.map((p, i) => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const tex = new THREE.CanvasTexture(cv); tex.magFilter = THREE.NearestFilter; tex.colorSpace = THREE.NoColorSpace;
    const draw = () => { const x = cv.getContext('2d'); x.clearRect(0, 0, 64, 64); x.fillStyle = '#0f0f1b'; x.fillRect(4, 4, 56, 56); x.fillStyle = '#d83a4a'; x.fillRect(8, 8, 48, 48);
      x.font = "40px 'Dela Gothic One', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#0f0f1b'; x.fillText(WORD[i], 33, 37); x.fillStyle = '#f2c230'; x.fillText(WORD[i], 32, 34); tex.needsUpdate = true; };
    draw(); document.fonts?.ready.then(draw);
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, fog: false, depthWrite: false })); m.scale.set(2.2, 2.2, 1);
    m.position.set(p.x, p.h + 1.9, p.z); m.visible = !got.has(i); world.add(m);
    return { ...p, i, m, y: p.h + 1.9, cat: i === catI, key: -1 };
  });
  // aviso para quien edita el mapa: carteles congelados sin su rampa debajo y letras sin su barra (pasa si se cambia una pieza)
  for (const s of free) if (!sc.some(c => Math.hypot(c.x - s.x, c.z - s.z) < 3)) console.warn('Drift Flip: cartel congelado sin su rampa en', s.x.toFixed(1), s.z.toFixed(1), '(src/fixed.js)');
  letters.forEach(L => { if (!L.cat && L.i && !rails.some(r => { const n = railNear(r, L.x, L.z); return n && n.d < 1.5 && Math.abs(n.h - L.h) < 1.5; })) console.warn('Drift Flip: letra', WORD[L.i], 'congelada sin su barra en', L.x.toFixed(1), L.z.toFixed(1), '(src/fixed.js)'); });
  const elL = document.createElement('small'); elL.id = 'lets'; $('pts').append(elL);
  const hudL = () => { elL.innerHTML = [...WORD].map((c, i) => `<i${got.has(i) ? ' class="g"' : ''}>${c}</i>`).join(''); };
  hudL();
  return { pops, signs, letters, got, hudL, WORD };
})();
// mapa terminado: rejillas de colisión y fusión del decorado estático en mallas por zona de 160 m (de ~3.300 mallas a unas decenas)
reindex();
bake(cityWorld, { geo: BOX, chunk: 160 });
// lo que se mueve de una pieza (conos, carteles, rampas hidráulicas, jefe y sus patas, grúa) también se fusiona, pero dentro de su grupo
Math.random = RAND;   // mundo terminado: a partir de aquí (chispas, sonidos, tráfico...) vuelve el azar normal
for (const g of [...cones.map(c => c.g), ...EX.signs.map(s => s.g), ...EX.pops.map(p => p.g), BOSS.g, ...BOSS.legs.map(L => L.lg), ...(CRANE ? [CRANE.head] : [])]) bake(g, { geo: BOX });

function extrasStep(dt, spd) {
  if (RACE.on) return;
  // rampas hidráulicas
  if (!AIR.on) for (const p of EX.pops) {
    const d = Math.hypot(S.x - p.x, S.z - p.z), up = d < 48;
    const k = clamp(p.k + (up ? 2.2 : -1.2) * dt, .05, 1);
    if (up && !p.up && k > .1) { AU.sfx('magGrab', p.x, 1, p.z); p.up = true; } else if (!up && k < .1) p.up = false;
    if (k !== p.k) { p.k = k; p.s.H = 2.8 * k; p.g.scale.y = k; }
  }
  // carteles: se rompen al atravesarlos y suman al combo
  for (const s of (AIR.on ? AIR.signs : EX.signs)) {
    if (s.broken) { if (simT - s.t > 30 && Math.hypot(S.x - s.x, S.z - s.z) > 80) { s.broken = false; s.g.visible = true; FXL.push([simT, 'C', s]); } continue; }
    const dx = S.x - s.x, dz = S.z - s.z, a = dx * Math.sin(s.yaw) + dz * Math.cos(s.yaw), l = dx * Math.cos(s.yaw) - dz * Math.sin(s.yaw);
    if (Math.abs(a) > 1.6 || Math.abs(l) > 3.2 * s.sc || Math.abs(S.y + .7 - s.y) > 2.2 * s.sc || spd < 4) continue;
    s.broken = true; s.t = simT; s.g.visible = false; FXL.push([simT, 'c', s]);
    const p = addCombo('CARTEL', s.sc > 1 ? 600 : 250); showTrick(s.sc > 1 ? '¡CARTELAZO!' : '¡CARTEL ROTO!', p); S.trauma = Math.min(1, S.trauma + .3 * s.sc); hitstop = Math.max(hitstop, .05 * s.sc);
    AU.sfx('smash', 'crate', s.x, s.y, s.z, 1.6 * s.sc);
    for (let i = 0; i < 26 * s.sc; i++) spawn(s.cols[i % 2], V(s.x + rnd(-2.2, 2.2) * s.sc, s.y + rnd(-1.1, 1.1) * s.sc, s.z), V(S.vx * rnd(.3, .8) + rnd(-5, 5), rnd(2, 8), S.vz * rnd(.3, .8) + rnd(-5, 5)), rnd(.9, 1.5), rnd(.25, .55), { g: 26 });
  }
  // letras
  if (!AIR.on) for (const L of EX.letters) {
    if (EX.got.has(L.i)) continue;
    if (L.cat && !S.mag && !S.cat && L.key !== CRANE.n) { L.key = CRANE.n; const q = catSpot(CRANE.cat[CRANE.n % CRANE.cat.length]); L.x = q.x; L.y = q.y; L.z = q.z; L.m.position.set(q.x, q.y, q.z); }   // sigue al próximo destino de la grúa
    L.m.position.y = L.y + Math.sin(simT * 3 + L.i) * .25;
    if (Math.hypot(S.x - L.x, S.y + .6 - L.m.position.y, S.z - L.z) > 3) continue;
    EX.got.add(L.i); L.m.visible = false; EX.hudL(); try { localStorage.setItem('driftflip.letras', JSON.stringify([...EX.got])); } catch (e) {}
    for (let i = 0; i < 18; i++) spawn(i % 2 ? 0xf2c230 : 0xd83a4a, L.m.position, V(rnd(-5, 5), rnd(2, 7), rnd(-5, 5)), rnd(.6, 1.1), rnd(.2, .4), { g: 14 });
    if (EX.got.size === EX.WORD.length) { score += 10000; pop('¡DRIFTFLIP COMPLETO! +10.000', '#fff'); AU.sfx('sky'); }
    else { score += 500; pop('LETRA ' + EX.WORD[L.i] + ' · ' + EX.got.size + '/' + EX.WORD.length, '#fff'); AU.sfx('clean'); }
  }
}

// ---------- modo foto (F): todo se congela, cámara libre alrededor del coche y guardar PNG ----------
const phEl = $('ph');
function togglePhoto(on = !PH) {
  if (on) {
    if (!running || RP || FLY || !garageEl.hidden || GR.on || !mapEl.hidden || !setEl.hidden) return;
    const dx = camera.position.x - car.position.x, dz = camera.position.z - car.position.z;
    PH = { yaw: Math.atan2(dx, dz), pitch: .22, dist: clamp(Math.hypot(dx, dz), 4, 30), ptr: new Map(), pd: 0, snap: false };
  } else PH = null;
  if (!RP) FILT = -1; setLook(PH || RP ? filtLook() : homeLook());
  document.body.classList.toggle('photo', !!PH); phEl.hidden = !PH;
  for (const k in pressed) pressed[k] = false; for (const k in K) K[k] = false;
  AU.sfx('ui', on ? 'open' : 'close');
}
function photoCam(dt) {
  const r = dt * 1.6;
  if (K.ArrowLeft || K.KeyA) PH.yaw -= r; if (K.ArrowRight || K.KeyD) PH.yaw += r;
  if (K.ArrowUp || K.KeyW) PH.dist = Math.max(2.5, PH.dist - dt * 8); if (K.ArrowDown || K.KeyS) PH.dist = Math.min(40, PH.dist + dt * 8);
  if (K.KeyQ) PH.pitch = Math.min(1.45, PH.pitch + r * .6); if (K.KeyE) PH.pitch = Math.max(-.3, PH.pitch - r * .6);
  const t = car.position, cp = Math.cos(PH.pitch), cx = t.x + Math.sin(PH.yaw) * cp * PH.dist, cz = t.z + Math.cos(PH.yaw) * cp * PH.dist;
  camera.position.set(cx, Math.max(groundH(cx, cz, t.y + 1) + .3, t.y + .8 + Math.sin(PH.pitch) * PH.dist), cz); camera.lookAt(t.x, t.y + .8, t.z); sky.position.copy(camera.position);
}
canvas.style.touchAction = 'none';
canvas.addEventListener('pointerdown', e => { if (!PH) return; PH.ptr.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); PH.pd = 0; });
canvas.addEventListener('pointermove', e => {
  if (!PH || !PH.ptr.has(e.pointerId)) return; const [px, py] = PH.ptr.get(e.pointerId); PH.ptr.set(e.pointerId, [e.clientX, e.clientY]);
  if (PH.ptr.size === 1) { PH.yaw -= (e.clientX - px) * .008; PH.pitch = clamp(PH.pitch + (e.clientY - py) * .006, -.3, 1.45); return; }
  const [a, b] = [...PH.ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (PH.pd) PH.dist = clamp(PH.dist * PH.pd / d, 2.5, 40); PH.pd = d;   // pellizco: zoom
});
for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, e => { if (PH) { PH.ptr.delete(e.pointerId); PH.pd = 0; } });
canvas.addEventListener('wheel', e => { if (PH) PH.dist = clamp(PH.dist * (1 + Math.sign(e.deltaY) * .1), 2.5, 40); }, { passive: true });
phEl.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.a === 'snap') PH.snap = true; else if (b.dataset.a === 'filt') nextFilt(); else togglePhoto(false); });
$('rpf').addEventListener('click', e => { e.stopPropagation(); if (RP) nextFilt(); });
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if (PH && e.code === 'KeyT') nextFilt(); else if (e.code === 'KeyF') togglePhoto(); else if (PH && e.code === 'Escape') togglePhoto(false); else if (PH && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); PH.snap = true; }
});
function savePhoto() {   // se llama justo después de pintar el fotograma: copia el lienzo escalado sin suavizar (píxel nítido)
  const k = Math.max(1, Math.ceil(1080 / canvas.height)), c = document.createElement('canvas'); c.width = canvas.width * k; c.height = canvas.height * k;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(canvas, 0, 0, c.width, c.height);
  x.font = 16 * k + "px 'Dela Gothic One', sans-serif"; x.textAlign = 'right'; x.fillStyle = '#0f0f1b'; x.fillText('DRIFT FLIP', c.width - 12 * k, c.height - 10 * k); x.fillStyle = '#d83a4a'; x.fillText('DRIFT FLIP', c.width - 12 * k, c.height - 12 * k);
  phEl.classList.remove('fl'); void phEl.offsetWidth; phEl.classList.add('fl'); AU.sfx('ui', 'save');
  c.toBlob(b => {
    const name = 'driftflip-' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.png', f = new File([b], name, { type: 'image/png' });
    const dl = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
    if (document.body.classList.contains('touch') && navigator.canShare?.({ files: [f] })) navigator.share({ files: [f] }).catch(e => e.name !== 'AbortError' && dl()); else dl();
  }, 'image/png');
}

// ---------- modo volar (debug, N): cámara libre para ver el escenario; el coche se queda congelado ----------
// WASD mover · E/Espacio subir · Q/Ctrl bajar · Mayús turbo · flechas o ratón (clic = capturar) mirar · rueda = velocidad · N/Esc salir
let FLY = null;
function toggleFly(on = !FLY) {
  if (on) {
    if (!running || RP || PH || !garageEl.hidden || GR.on || !mapEl.hidden || !setEl.hidden) return;
    const d = camera.getWorldDirection(V(0, 0, 0));
    FLY = { yaw: Math.atan2(-d.x, -d.z), pitch: Math.asin(clamp(d.y, -1, 1)), speed: 40 };
    scene.fog.far = 4000; scene.fog.near = 1500; camera.far = 6000; camera.updateProjectionMatrix();
  } else {
    FLY = null; if (document.pointerLockElement) document.exitPointerLock();
    camera.far = 2000; camera.updateProjectionMatrix(); setLook(homeLook()); camPos.copy(camera.position);
  }
  for (const k in pressed) pressed[k] = false; for (const k in K) K[k] = false;
  pop(on ? 'MODO VOLAR · N para salir' : 'MODO VOLAR OFF', '#fff');
}
function flyCam(dt) {
  const r = dt * 1.8;
  if (K.ArrowLeft) FLY.yaw += r; if (K.ArrowRight) FLY.yaw -= r;
  if (K.ArrowUp) FLY.pitch += r * .7; if (K.ArrowDown) FLY.pitch -= r * .7;
  FLY.pitch = clamp(FLY.pitch, -1.55, 1.55);
  const v = FLY.speed * (K.ShiftLeft || K.ShiftRight ? 4 : 1) * dt, sy = Math.sin(FLY.yaw), cy = Math.cos(FLY.yaw);
  const f = (K.KeyW ? 1 : 0) - (K.KeyS ? 1 : 0), s = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0), u = (K.KeyE || K.Space ? 1 : 0) - (K.KeyQ || K.ControlLeft ? 1 : 0);
  const cp = Math.cos(FLY.pitch), P = camera.position;
  P.x += (-sy * cp * f + cy * s) * v; P.z += (-cy * cp * f - sy * s) * v; P.y += (Math.sin(FLY.pitch) * f + u) * v;
  P.y = Math.max(P.y, groundH(P.x, P.z, P.y) + .5);
  camera.rotation.set(FLY.pitch, FLY.yaw, 0, 'YXZ');
  if (camera.fov !== 62) { camera.fov = 62; camera.updateProjectionMatrix(); }
  sky.position.copy(P);
}
canvas.addEventListener('click', () => { if (FLY && !document.pointerLockElement) canvas.requestPointerLock?.(); });
addEventListener('mousemove', e => { if (!FLY || document.pointerLockElement !== canvas) return; FLY.yaw -= e.movementX * .0025; FLY.pitch = clamp(FLY.pitch - e.movementY * .0025, -1.55, 1.55); });
canvas.addEventListener('wheel', e => { if (FLY) FLY.speed = clamp(FLY.speed * (e.deltaY < 0 ? 1.2 : 1 / 1.2), 2, 600); }, { passive: true });
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if (e.code === 'KeyN') toggleFly(); else if (FLY && e.code === 'Escape' && !document.pointerLockElement) toggleFly(false);
});

// ================= AEROPUERTO (src/airport.js): segundo mapa, escena aparte (como CIRCUITOS) que se monta la primera vez que se elige =================
const airGroup = new THREE.Group(); airGroup.visible = false; scene.add(airGroup);
let NAV_AIR = null;
// carteles del aeropuerto: al final de cada salto (rampa con hueco delante), sin amontonarse; más los gigantes que piden las piezas
function airSigns(A) {
  const cand = [];
  for (const s of surfs) {
    if (s.k !== 'k' || s.dyn) continue; const top = s.b + s.H; if (top - s.b < 1.8) continue;
    const ex = s.x + s.s * s.L, ez = s.z + s.c * s.L; if (groundH(ex + s.s * 2.5, ez + s.c * 2.5, top) > top - 1) continue;
    const d = 7 + (top - s.b) * .3, x = ex + s.s * d, z = ez + s.c * d, y = top + 1.3;
    if (groundH(x, z, y) > y - 3.2 || boxes.some(b => b.h > y - 3 && !(b.y0 > y + 2) && Math.abs(b.x - x) < b.hw + 4 && Math.abs(b.z - z) < b.hd + 4)) continue;
    cand.push({ x, z, y, yaw: s.yaw });
  }
  const big = A.anchors.filter(a => a.type === 'bigsign').map(a => ({ x: a.x, z: a.z, y: a.y, yaw: a.yaw, sc: 2.6, col: a.col })), free = [];
  for (const c of cand) if (!big.some(b => Math.hypot(b.x - c.x, b.z - c.z) < 20) && !free.some(o => Math.hypot(o.x - c.x, o.z - c.z) < 34)) free.push({ ...c, ci: (free.length + big.length) % SIGN_SC.length });
  return [...big, ...free].map((p, i) => makeSign(p, i, airGroup));
}
async function buildAirOnce() {
  if (AIR.A) return;
  if (!AIR.mod) { AIR.mod = await (AIR.loading || (AIR.loading = import('./airport.js'))); Object.assign(ZCOL, AIR.mod.AIR_COL); Object.assign(ZNAME, AIR.mod.AIR_NAME); }
  if (AIR.A) return;
  const { buildAirport, makeJumbo, AIR_ZONES, AIR_CIRCUITS, RUNWAY } = AIR.mod;
  const city = swapSets({ b: [], s: [], r: [] }, false), was = world; world = airGroup;
  const A = buildAirport({ world: airGroup, boxes, surfs, rails, grad, railPath, arcPts, seedAt });
  for (const [x, z] of A.cones) cone(x, z);
  buildRails();
  NAV_AIR = { pieces: A.pieces, zones: AIR_ZONES }; linkPieces(A.pieces, AIR_CIRCUITS); NAV_AIR.first = firstOf(A.pieces, AIR_ZONES);
  buildPorticos(AIR_ZONES, NAV_AIR.first, airGroup);
  AIR.signs = airSigns(A);
  seedAt('a:jumbo'); AIR.J = makeJumbo({ world: airGroup, part, glow, BOX, bake, railPath, rails, boxes, surfs, drawPoly, mat, RAIL, HULL, addCombo, showTrick, pop, sfx: (...a) => AU.sfx(...a), spawn, V, zc: RUNWAY.zc, S: () => S });
  bake(airGroup, { geo: BOX, chunk: 160 });
  for (const g of [...cones.filter(c => c.g.parent === airGroup).map(c => c.g), ...AIR.signs.map(s => s.g)]) bake(g, { geo: BOX });
  Math.random = RAND;
  AIR.A = A; AIR.set = swapSets(city); world = was;
}
let MAP_ID = 'ciudad';
function enterMap(id) {   // cambia de mapa: intercambia cajas, rampas y barras, navegación y lo que se ve
  const air = id === 'aeropuerto';
  if (air && !AIR.A) return buildAirOnce().then(() => enterMap(id));
  if (RACE.on) exitRace();
  if (air !== AIR.on) {
    if (air) AIR.city = swapSets(AIR.set); else AIR.set = swapSets(AIR.city);
    AIR.on = air; cityWorld.visible = !air; airGroup.visible = air; if (WATER) WATER.visible = !air;
    useNav(air ? NAV_AIR : NAV_CITY);
  }
  clearSkids(); clearParts(); REC.clear(); FXL.clear(); guide.visible = false; N.cur = N.run = N.guide = N.last = null;
  placeAt(air ? AIR.A.spawn : CITY.spawn); S.combo = null; elCombo.hidden = true; S.dist = null;
  const lets = $('lets'); if (lets) lets.hidden = air;
  MAP_ID = id; try { localStorage.setItem('driftflip.mundo', id); } catch (e) {}
}
// ================= MAPA DEL MUNDO (src/selector.js): al empezar y con Z, globo voxel con un diorama de cada mapa para elegir dónde conducir =================
const selEl = $('sel'), selFl = $('selfl');
const SEL = makeSelector({ scene, camera, part, bake, BOX, glow, sky, grad });
try { const m = localStorage.getItem('driftflip.mundo'); if (CIRCUIT_BY_ID[m]) MAP_ID = m; } catch (e) {}
let selFirst = true;
SEL.card = (I, i, nope) => {
  const c = selEl.querySelector('.card'); c.classList.toggle('lock', !I.play);
  c.querySelector('.kana').textContent = I.kana; c.querySelector('h2').textContent = I.name; c.querySelector('.desc').textContent = I.desc; c.querySelector('.stats').textContent = I.stats + (CIRCUIT_BY_ID[I.id] ? (RACE.rec[I.id]?.medal ? ' · MEDALLA DE ' + MEDAL[RACE.rec[I.id].medal] : ' · ORO EN ' + fmtT(medalTimes(TRACK[I.id])[0])) : '');
  c.querySelector('[data-s=go]').textContent = I.play ? (!selFirst && I.id === MAP_ID ? 'SEGUIR AQUÍ' : 'JUGAR') : 'PRÓXIMAMENTE';
  fitSel();
  selEl.querySelector('.dots').innerHTML = SELI.map((_, k) => `<i${k === i ? ' class="on"' : ''}></i>`).join('');
  if (nope) { c.classList.remove('nope'); void c.offsetWidth; c.classList.add('nope'); AU.sfx('lose'); } else AU.sfx('ui', 'click');
};
const SELI = ISLANDS.map((_, k) => k);
// el nombre y la kana del póster se encogen hasta caber en una línea (el póster se estrecha con la ventana y los nombres largos no caben)
function fitSel() {
  if (selEl.hidden) return;
  for (const el of selEl.querySelectorAll('.card .kana, .card h2')) {
    el.style.fontSize = '';
    const cw = el.clientWidth, sw = el.scrollWidth;
    if (cw > 0 && sw > cw + 1) {
      let f = Math.max(14, Math.floor(parseFloat(getComputedStyle(el).fontSize) * (cw / sw)));
      el.style.fontSize = f + 'px';
      while (f > 14 && el.scrollWidth > el.clientWidth + 1) { f -= 2; el.style.fontSize = f + 'px'; }
    }
  }
}
addEventListener('resize', fitSel);
selEl.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; e.stopPropagation(); const a = b.dataset.s;
  const n = SELI.length; if (a === 'prev') SEL.select((SEL.index + n - 1) % n); else if (a === 'next') SEL.select((SEL.index + 1) % n); else if (a === 'go') SEL.confirm(); else if (a === 'back') SEL_BACK(); });
function openSel(back = false) {
  running = false; for (const k in pressed) pressed[k] = false; for (const k in K) K[k] = false;
  selEl.hidden = false; requestAnimationFrame(fitSel); selEl.classList.toggle('back', back); selFl.classList.remove('go'); document.body.classList.add('sel'); start.hidden = true;
  scene.fog.near = 420; scene.fog.far = 1500; SEL.open(MAP_ID, { back }); AU.sfx('ui', 'open');
}
function closeSel() { for (const k in pressed) pressed[k] = false; for (const k in K) K[k] = false; SEL.close(); selEl.hidden = true; document.body.classList.remove('sel'); setLook(LOOK); camera.fov = 62; camera.updateProjectionMatrix(); }
function SEL_BACK() { closeSel(); running = true; }
SEL.onBack = SEL_BACK;
const selPick = id => {
  const same = id === MAP_ID && !selFirst, circ = CIRCUIT_BY_ID[id]; closeSel();
  if (circ) { if (!same || !RACE.on) enterRace(id); MAP_ID = id; try { localStorage.setItem('driftflip.mundo', id); } catch (e) {} }   // circuito: carrera desde la parrilla
  else if (!same || selFirst || RACE.on) enterMap(id);
  selFl.classList.remove('go'); void selFl.offsetWidth; selFl.classList.add('go');
  AU.init(); zoneMsg(circ ? circ.name : 'CIUDAD');
  if (selFirst) { selFirst = false; start.hidden = false; fitStart(); } else running = true;
};
SEL.onPick = selPick;
function selStep(dt) { const p = SEL.step(dt); selFl.style.opacity = p > .55 ? ((p - .55) / .45).toFixed(3) : ''; }
// la ventana de instrucciones siempre cabe en pantalla: se escala si hace falta
function fitStart() {
  const b = start.firstElementChild; if (!b || start.hidden) return; b.style.zoom = '';
  const k = Math.min(1, innerHeight * .96 / b.offsetHeight, innerWidth * .97 / b.offsetWidth); b.style.zoom = k < 1 ? Math.max(.6, k).toFixed(3) : '';   // por debajo del 60 % no se lee: entonces se desplaza
}
addEventListener('resize', fitStart);
openSel(false);

let miniT = 0, physAcc = 0;
const prevP = { ok: false, x: 0, y: 0, z: 0, yaw: 0, cx: 0, cy: 0, cz: 0, lx: 0, ly: 0, lz: 0, rollZ: 0 };
const curP = { x: 0, y: 0, z: 0, yaw: 0, cx: 0, cy: 0, cz: 0, lx: 0, ly: 0, lz: 0, rollZ: 0 };
function syncPrevPose() {
  physAcc = 0; prevP.ok = true;
  prevP.x = curP.x = S.x; prevP.y = curP.y = S.y + S.manK * .42; prevP.z = curP.z = S.z; prevP.yaw = curP.yaw = S.yaw;
  prevP.cx = curP.cx = camPos.x; prevP.cy = curP.cy = camPos.y; prevP.cz = curP.cz = camPos.z;
  prevP.lx = curP.lx = camLook.x; prevP.ly = curP.ly = camLook.y; prevP.lz = curP.lz = camLook.z;
  prevP.rollZ = curP.rollZ = 0;
}
function savePrevPose() {
  if (!prevP.ok) { syncPrevPose(); return; }
  prevP.x = curP.x; prevP.y = curP.y; prevP.z = curP.z; prevP.yaw = curP.yaw;
  prevP.cx = curP.cx; prevP.cy = curP.cy; prevP.cz = curP.cz;
  prevP.lx = curP.lx; prevP.ly = curP.ly; prevP.lz = curP.lz;
  prevP.rollZ = curP.rollZ;
}
function snapCurPose() {
  curP.x = S.x; curP.y = S.y + S.manK * .42; curP.z = S.z; curP.yaw = S.yaw;
  curP.cx = camPos.x; curP.cy = camPos.y; curP.cz = camPos.z;
  curP.lx = camLook.x; curP.ly = camLook.y; curP.lz = camLook.z;
  curP.rollZ = S.trick && S.trick.T.roll && !S.trick.done ? -S.trick.T.roll * Math.sin(Math.PI * clamp(S.trick.t / S.trick.T.dur, 0, 1)) * .08 : 0;
}
function interpPose(a) {
  if (!prevP.ok) return;
  const x = prevP.x + (curP.x - prevP.x) * a, y = prevP.y + (curP.y - prevP.y) * a, z = prevP.z + (curP.z - prevP.z) * a;
  const yaw = prevP.yaw + angDiff(curP.yaw, prevP.yaw) * a;
  car.position.set(x, y, z); car.rotation.y = yaw;
  shadow.position.x = x; shadow.position.z = z; shadow.rotation.z = yaw;
  const cx = prevP.cx + (curP.cx - prevP.cx) * a, cy = prevP.cy + (curP.cy - prevP.cy) * a, cz = prevP.cz + (curP.cz - prevP.cz) * a;
  const lx = prevP.lx + (curP.lx - prevP.lx) * a, ly = prevP.ly + (curP.ly - prevP.ly) * a, lz = prevP.lz + (curP.lz - prevP.lz) * a;
  const tr = S.trauma * S.trauma * SET.shake / 100;
  camera.position.set(cx + rnd(-1, 1) * tr * .6, cy + rnd(-1, 1) * tr * .6, cz + rnd(-1, 1) * tr * .6);
  camera.lookAt(lx, ly, lz);
  camera.rotateZ(rnd(-1, 1) * tr * .05 + prevP.rollZ + (curP.rollZ - prevP.rollZ) * a);
  sky.position.copy(camera.position);
}
function frame(now) {
  if (ATS.run) { ATS.frame(); last = now; requestAnimationFrame(frame); return; }   // ?autotest: solo simulación, sin dibujar
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;   // el primer rAF puede llegar con un now anterior a last
  if (SEL.on) { physAcc = 0; prevP.ok = false; selStep(dt); }   // mapa del mundo: islas, cámara propia
  else if (running) {
    keysT += dt; const kf = keysT > 8; if (elKeys._f !== kf) { elKeys._f = kf; elKeys.classList.toggle('fade', kf); }
    if (RP) { physAcc = 0; prevP.ok = false; replayStep(dt); }
    else if (PH) { physAcc = 0; photoCam(dt); }   // modo foto: todo congelado
    else if (FLY) { physAcc = 0; flyCam(dt); }   // modo volar (debug): coche congelado, cámara libre
    else if (hitstop > 0 && garageEl.hidden && !GR.on) { physAcc = 0; hitstop -= dt; }   // hitstop: todo congelado un instante
    else if (!mapEl.hidden || !setEl.hidden) { physAcc = 0; /* mapa o ajustes abiertos: pausa */ }
    else if ((!garageEl.hidden || GR.on) && garageStep(dt)) { physAcc = 0; prevP.ok = false; }
    else {
      if (teleported) { teleported = false; syncPrevPose(); }
      physAcc = Math.min(physAcc + dt, FIXED_DT * 4);
      while (physAcc >= FIXED_DT) {
        savePrevPose();
        if (AUTO.on) AUTO.drive(FIXED_DT);
        const sd = raceSlow(FIXED_DT);
        step(sd); record(sd);
        if (RACE.on) raceStep(sd, FIXED_DT); else nav(sd);
        if (teleported) { teleported = false; syncPrevPose(); break; }
        snapCurPose();
        physAcc -= FIXED_DT;
        if (hitstop > 0) { physAcc = 0; break; }
      }
      interpPose(physAcc / FIXED_DT);
    }
    if (!RP && !IS_TOUCH) { miniT -= dt; if (miniT <= 0) { miniT = .033; RACE.on ? drawRaceMini() : drawMini(); } }
  }
  else { physAcc = 0; prevP.ok = false; camYaw.v += dt * .15; camera.position.set(S.x + Math.sin(camYaw.v) * 9, 3.2, S.z + Math.cos(camYaw.v) * 9); camera.lookAt(S.x, .8, S.z); car.position.set(S.x, 0, S.z); sky.position.copy(camera.position); }
  if (!RP && !PH && !(hitstop > 0) && !RACE.on && !SEL.on) { if (AIR.on) AIR.J.update(dt, running && garageEl.hidden && !GR.on); else { TRAFFIC.update(dt, running ? S : null); loco(dt, running && garageEl.hidden && !GR.on); } }
  if (RACE.on && !RP && !PH && !(hitstop > 0) && mapEl.hidden && setEl.hidden && running && garageEl.hidden && !GR.on) {
    const rdt = RACE.slow > 0 ? dt * .3 : dt; RACE.t += rdt;
    if (RACE.cd <= 0) RACE.riv.update(rdt, { x: S.x, z: S.z, p: raceProg(), on: RACE.go !== null && !RACE.done });
    for (const f of RACE.R.anim) f(RACE.t, rdt, RACE.riv.list);   // lo que se mueve en el circuito (hipopótamos, ñus, globos, tranvía…)
  }
  updParts(PH || (hitstop > 0 && !RP) ? 0 : RACE.slow > 0 ? dt * .3 : dt);
  carFx(dt);
  if (running) audioFrame(dt);
  poolStep();
  BWALL.uCar.value.set(S.x, S.y + .6, S.z); BWALL.uT.value = now / 1000; BWALL.uHit.value = Math.max(0, BWALL.uHit.value - dt * 1.5);
  present();
  if (PH && PH.snap) { PH.snap = false; savePhoto(); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__dbg = { ATS, AUTO, AIR, airGroup, enterMap, placeAt, get PIECES_() { return PIECES; }, get SEL() { return SEL; }, pick: id => selPick(id), LOC, gl, GB, GS, GRail: GR_, groundH, EX, get PH() { return PH; }, RACE, enterRace, exitRace, PORT, PIECES, N, guide, scene, rails, RING, BENDS, CRANE, BOSS, surfs, camNear, segHit, railAt, get S() { return S; }, get RP() { return RP; }, REC, FXL, boxes, tryWall, GR, CAR, car, camera, set: o => Object.assign(S, o), K, pressed, pressT, TRAFFIC, brk: CITY.brk, AU };
if (/[?&]autotest/.test(location.search)) { closeSel(); selFirst = false; running = true; start.hidden = true; ATS.begin(); }
