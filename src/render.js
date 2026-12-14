// Drift Flip · Render retro (objetivo de baja resolución + post-proceso), cielo, materiales y estilos de luz (LOOKS).
import * as THREE from 'three';

export const INK = 0x0f0f1b;
export const RAIL = 0xf2c230;

const V3 = (x, y, z) => ({ value: new THREE.Vector3(x, y, z) });
const F = v => ({ value: v });

const LOOK0 = {
  sat: 1.06, vig2: 0, con: .18, lift: 0, bloom: .07, inkA: .85, inkW: 1, sh: [.9, .92, 1.06], hi: [1.03, 1.01, .98], wet: 0, rain: 0, inkFar: 1, win: 0,
  sun: [0xfff6e8, 2.2, -60, 120, 80], rim: [0x9ab8ff, .45], hemi: [0xe6eeff, 0x5a4aa8, 1.25], fog: [0xbfe6f4, 150, 700], grad: [120, 195, 255],
  sky: [[.75, .9, .96], [.35, .72, .94], [.11, .31, .77], [1, .96, .8], [1, .85, .5]], sunDir: [-.45, .38, .8],
  head: [0xfff0d0, 0], lamp: 0,
};
const skyOf = (h, m, t, s) => [h, m, t, s, s];

export const LOOKS = [
  ['ACTUAL', {}],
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
    sky: skyOf([.16, .13, .26], [.06, .05, .15], [.01, .01, .05], [.9, .92, 1]), sunDir: [.3, .5, -.8] }],
  ['NOCTURNO LLUVIA', { sun: [0x8090c0, .7, 60, 120, -40], rim: [0xffb060, .7], hemi: [0x5a6c90, 0x242838, 1.55], fog: [0x2a3646, 70, 440], head: [0xffe8c0, 2.5], lamp: 1, lift: .02, sat: .95, con: .22, bloom: .4, wet: 1, rain: 1, win: 1,
    sh: [.8, .88, 1.12], hi: [1.1, 1, .88], vig2: .12, sky: skyOf([.22, .28, .36], [.12, .16, .22], [.04, .05, .08], [.5, .55, .6]), sunDir: [.3, .5, -.8] }],
].map(([n, o]) => [n, { ...LOOK0, ...o }]);

export const NLOOK = LOOKS.length;
export const DEF_LOOK = LOOKS.findIndex(l => l[0] === 'PASTEL DE MAÑANA');
const OLD_NAMES = { PASTEL: 'PASTEL DE MAÑANA', 'CLÁSICO': 'ACTUAL' };
const OLD_IDX = ['PASTEL', 'CLÁSICO', 'GOUACHE', 'GOLDEN HOUR', 'SYNTHWAVE', 'NOCHE NEÓN', 'MANGA', 'RISO'];

export function createRender({ canvas, onBeforeRender, getRace, onFiltSfx }) {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  gl.setPixelRatio(1);
  gl.outputColorSpace = THREE.LinearSRGBColorSpace;

  const target = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true });
  target.depthTexture = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType);
  const graded = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });

  const post = new THREE.ShaderMaterial({
    uniforms: {
      tDiffuse: F(target.texture), tDepth: F(target.depthTexture), uTex: F(new THREE.Vector2(1, 1)), uNear: F(.3), uFar: F(2000), uInk: F(new THREE.Color(INK)),
      uSat: F(1.06), uVig: F(.28), uVig2: F(0), uCon: F(.18), uLift: F(0), uBloom: F(.07), uInkA: F(.85), uInkW: F(1),
      uTime: F(0), uWet: F(0), uRain: F(0), uInkFar: F(1), uSh: V3(.9, .92, 1.06), uHi: V3(1.03, 1.01, .98),
      uFish: F(0), uFishA: F(1), uAsp: F(1), uDof: F(0), uFocus: F(.1),
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader: `uniform sampler2D tDiffuse, tDepth; uniform vec2 uTex; uniform float uNear, uFar, uSat, uVig, uVig2; uniform vec3 uInk; varying vec2 vUv;
    uniform float uCon, uLift, uBloom, uInkA, uInkW, uTime, uWet, uRain, uInkFar, uFish, uFishA, uAsp, uDof, uFocus; uniform vec3 uSh, uHi;
    vec2 U;   // coordenada de lectura (deformada por el ojo de pez)
    float iz(vec2 o){ float z = texture2D(tDepth, U + o * uTex).r * 2. - 1.; return ((uFar + uNear) - z * (uFar - uNear)) / (2. * uFar * uNear); }
    vec3 hot(vec2 o){ vec3 c = texture2D(tDiffuse, U + o * uTex).rgb; float mx = max(c.r, max(c.g, c.b)), ch = mx - min(c.r, min(c.g, c.b));
      if (mx <= .55 || ch <= .25) return vec3(0.);
      float z = iz(o);
      return c * smoothstep(.55, .95, mx) * smoothstep(.25, .6, ch) * step(.0025, z) * (.4 + .6 * smoothstep(1. / 260., 1. / 90., z)); }
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    void main(){ U = vUv; float fr = 0.;
      if (uFish > 0.) {   // ojo de pez equidistante: el radio de salida es el ángulo; se lee de la imagen recta en tan(ángulo)
        vec2 d = (vUv - .5) * vec2(uAsp, 1.); float R = length(vec2(uAsp, 1.)) * .5, r = length(d) / R; fr = r;
        float rs = tan(r * uFishA) / tan(uFishA); U = mix(vUv, .5 + d / vec2(uAsp, 1.) * (r > 0. ? rs / r : 1.), uFish); }
      vec3 c = texture2D(tDiffuse, U).rgb; vec2 P = gl_FragCoord.xy;
      float w = iz(vec2(0.)), k = uInkW, lap = iz(vec2(k,0.)) + iz(vec2(-k,0.)) + iz(vec2(0.,k)) + iz(vec2(0.,-k)) - 4. * w;
      float e = smoothstep(.08, .18, -lap / w) * (1. - smoothstep(60. * uInkFar, 260. * uInkFar, 1. / w));
      if (uDof > 0.) {   // profundidad de campo: desenfoque según lo lejos que esté cada punto del plano enfocado (el coche)
        float cc = clamp(abs(1. - w / uFocus) * 1.4, 0., 1.); e *= 1. - cc;
        if (cc > .02) { vec3 acc = c; float ws = 1.;
          for (int i = 0; i < 20; i++) { float a = float(i) * 2.39996, rr = sqrt((float(i) + .5) / 20.) * uDof * cc; vec2 o = vec2(cos(a), sin(a)) * rr, q = U + o * uTex;
            float zq = texture2D(tDepth, q).r * 2. - 1., wq = ((uFar + uNear) - zq * (uFar - uNear)) / (2. * uFar * uNear), cq = clamp(abs(1. - wq / uFocus) * 1.4, 0., 1.);
            float wt = clamp(cq * uDof - rr + 1., 0., 1.); acc += texture2D(tDiffuse, q).rgb * wt; ws += wt; }
          c = acc / ws; } }
      if (uWet > 0.) {
        float gy = iz(vec2(0., 1.)) - iz(vec2(0., -1.)), fl = smoothstep(.004, .012, -gy / w) * step(.0025, w) * (1. - smoothstep(.2, .5, dot(c, vec3(.299,.587,.114))));
        if (fl > .001) {
          vec3 r = vec3(0.); for (int i = 1; i <= 12; i++) { vec3 s = texture2D(tDiffuse, vUv + vec2((h(vec2(float(i), P.y)) - .5) * 1.5, float(i) * 2.5) * uTex).rgb;
            r += s * smoothstep(.5, .9, max(s.r, max(s.g, s.b))) * (1. - float(i) / 13.); }
          c += r * .16 * uWet * fl + vec3(.02, .03, .05) * uWet * fl; } }
      vec3 s0 = hot(vec2(0.)); float self = smoothstep(0., .35, max(s0.r, max(s0.g, s0.b)));
      if (uBloom > .001) {
        vec3 b = (hot(vec2(1.,0.)) + hot(vec2(-1.,0.)) + hot(vec2(0.,1.)) + hot(vec2(0.,-1.))) * .5 + (hot(vec2(1.,1.)) + hot(vec2(-1.,1.)) + hot(vec2(1.,-1.)) + hot(vec2(-1.,-1.))) * .3
          + (hot(vec2(2.,0.)) + hot(vec2(-2.,0.)) + hot(vec2(0.,2.)) + hot(vec2(0.,-2.))) * .2;
        if (uBloom > .1) b += (hot(vec2(2.,1.)) + hot(vec2(-2.,1.)) + hot(vec2(2.,-1.)) + hot(vec2(-2.,-1.)) + hot(vec2(1.,2.)) + hot(vec2(-1.,2.)) + hot(vec2(1.,-2.)) + hot(vec2(-1.,-2.))) * .12;
        c = c + b * uBloom * (1. - .8 * self);
      }
      float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, max(uSat, self));
      c = clamp(c, 0., 1.); c = mix(c, c * c * (3. - 2. * c), uCon);
      c *= mix(uSh, uHi, smoothstep(.15, .8, l));
      c = uLift + c * (1. - uLift);
      c = mix(c, uInk, e * uInkA);
      if (uRain > 0.) { float col = floor((P.x + P.y * .22) / 3.), s = h(vec2(col, floor((P.y + uTime * 520. + h(vec2(col, 7.)) * 900.) / 16.)));
        c = mix(c, vec3(.72, .8, .92), step(.988, s) * .35 * uRain); }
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
    onBeforeRender?.();
    const u = post.uniforms; u.uTime.value = performance.now() / 1000;
    if (u.uFish.value > 0) { u.uAsp.value = camera.aspect; u.uFishA.value = Math.min(1.45, Math.atan(Math.tan(camera.fov * Math.PI / 360) * Math.hypot(camera.aspect, 1))); }
    gl.setRenderTarget(target); gl.render(scene, camera);
    quad.material = post; gl.setRenderTarget(graded); gl.render(postScene, postCam);
    quad.material = blit; gl.setRenderTarget(null); gl.render(postScene, postCam);
  }
  function resize() {
    const w = innerWidth, h = innerHeight; gl.setSize(w, h, false);
    const th = Math.min(LINES, h), tw = Math.round(th * w / h);
    target.setSize(tw, th); graded.setSize(tw, th); post.uniforms.uTex.value.set(1 / tw, 1 / th);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  function toggleLines() { LINES = LINES === 360 ? 720 : 360; resize(); }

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

  // cielo
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uSun: { value: SUN_DIR.clone() }, uHor: V3(.75, .9, .96), uMid: V3(.35, .72, .94), uTop: V3(.11, .31, .77), uDisc: V3(1, .96, .8), uGlow: V3(1, .85, .5) },
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: `uniform vec3 uSun, uHor, uMid, uTop, uDisc, uGlow; varying vec3 vD;
    void main(){ float t = clamp(vD.y, 0., 1.); t = floor(pow(t, .55) * 9.) / 9.;
      vec3 c = t < .5 ? mix(uHor, uMid, t * 2.) : mix(uMid, uTop, (t - .5) * 2.);
      float s = dot(normalize(vD), uSun);
      c = mix(c, uDisc, step(.9975, s)) + uGlow * floor(smoothstep(.95, .998, s) * 4.) / 4. * .25;
      if (vD.y < 0.) c = uHor; gl_FragColor = vec4(c, 1.); }`,
  }));
  scene.add(sky);

  // estilos (LOOKS)
  let LOOK = DEF_LOOK, BASE = DEF_LOOK, WIN = null, LIGHTS = null, FILT = -1;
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
  function setLook(i) {
    LOOK = i; const c = LOOKS[i][1], u = post.uniforms, k = sky.material.uniforms;
    for (const [n, v] of [['Sat', c.sat], ['Vig2', c.vig2], ['Con', c.con], ['Lift', c.lift], ['Bloom', c.bloom], ['InkA', c.inkA], ['InkW', c.inkW],
      ['Wet', c.wet], ['Rain', c.rain], ['InkFar', c.inkFar]]) u['u' + n].value = v;
    u.uSh.value.set(...c.sh); u.uHi.value.set(...c.hi);
    sun.color.setHex(c.sun[0]); sun.intensity = c.sun[1]; sun.position.set(c.sun[2], c.sun[3], c.sun[4]);
    rim.color.setHex(c.rim[0]); rim.intensity = c.rim[1];
    hemi.color.setHex(c.hemi[0]); hemi.groundColor.setHex(c.hemi[1]); hemi.intensity = c.hemi[2];
    scene.fog.color.setHex(c.fog[0]); scene.fog.near = c.fog[1]; scene.fog.far = c.fog[2];
    grad.image.data.set(c.grad); grad.needsUpdate = true;
    ['uHor', 'uMid', 'uTop', 'uDisc', 'uGlow'].forEach((n, j) => k[n].value.set(...c.sky[j]));
    k.uSun.value.set(...c.sunDir).normalize();
    if (WIN) WIN.visible = !!c.win;
    if (LIGHTS) LIGHTS(c);
    for (const el of document.querySelectorAll('[data-filt]')) el.textContent = 'FILTRO · ' + (FILT < 0 ? 'NATURAL' : LOOKS[i][0]);
  }
  const homeLook = () => { const R = getRace?.(); return R && R.on ? raceLook(R.def) : BASE; };
  const filtLook = () => FILT < 0 ? homeLook() : FILT;
  const resetFilt = () => { FILT = -1; };
  const nextFilt = () => { FILT = FILT + 1 >= NLOOK ? -1 : FILT + 1; setLook(filtLook()); onFiltSfx?.(); };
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
    gl, scene, camera, post, present, resize, toggleLines, IS_TOUCH, SUN_DIR, HORIZON,
    grad, BOX, HULL, RAILM, mat, glow, part, sky, sun, rim, hemi,
    LOOKS, NLOOK, DEF_LOOK, setLook, lookCtl, raceLook, homeLook, filtLook, nextFilt, resetFilt,
    setWin: w => { WIN = w; },
    setLights: fn => { LIGHTS = fn; },
    getLook: () => LOOK,
    getBase: () => BASE,
  };
}
