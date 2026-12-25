// Drift Flip · Lo que envuelve a cada jefe (DISENO.md §20): su firma alrededor del coche, una estela de su color y su luz en el suelo.
// Se reconoce de lejos y sin leer nada. Todo son cajas y una cinta: una malla instanciada, una tira y un disco por jefe, y solo si está cerca.
// Se mueve con la postura que recibe en cada fotograma, así que sale igual jugando que en la repetición.
import * as THREE from 'three';
import { TAU } from '../core/math.js';

const N = 24, SEG = 34, BOX = new THREE.BoxGeometry(1, 1, 1);
const sin = Math.sin, cos = Math.cos, fr = v => v - Math.floor(v), hash = (a, b = 0) => fr(sin(a * 127.1 + b * 311.7) * 43758.5453);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), _a = new THREE.Vector3(), _z = new THREE.Vector3(0, 0, 1);

// cada firma pinta sus cajas en el sistema del coche (x izquierda, y arriba, z delante; el coche mide unos 2 × 1,4 × 4,6)
// box(i, x, y, z, ancho, alto, largo, color, giroY, giroX, giroZ) · bar(i, de, a, grosor, color): una barra entre dos puntos
const ringY = (bar, i, y, w, l, t, c) => { const P = [[-w, y, -l], [w, y, -l], [w, y, l], [-w, y, l]]; for (let k = 0; k < 4; k++) bar(i + k, P[k], P[(k + 1) % 4], t, c); };
const zig = (bar, i, n, A, B, amp, seed, t, c) => { let a = A; for (let k = 1; k <= n; k++) { const u = k / n, b = k === n ? B : [0, 1, 2].map(j => A[j] + (B[j] - A[j]) * u + (hash(seed, k * 3 + j) - .5) * amp); bar(i + k - 1, a, b, t, c); a = b; } };
const SIGN = {
  // chispa: descargas que saltan de la carrocería y estrellas alrededor
  chispa: { c: 0xffd23a, trail: 1, f(t, v, box, bar) {
    for (let k = 0; k < 5; k++) { const q = Math.floor(t * 11 + k * .4), a = hash(q, k) * TAU; if (hash(q, k + 9) > .75) continue; zig(bar, k * 3, 3, [sin(a) * .9, .7, cos(a) * 2], [sin(a) * 2.600, .3 + hash(q, k + 3) * 2.200, cos(a) * 3.400], 1, q + k * 7, .11, k % 2 ? 0xffffff : 0xffe34d); }
    for (let k = 0; k < 4; k++) { const a = t * 2.600 + k / 4 * TAU, x = sin(a) * 2.300, z = cos(a) * 3, y = 1.700 + sin(t * 5 + k) * .3; box(15 + k * 2, x, y, z, .62, .16, .16, 0xffe34d, a); box(16 + k * 2, x, y, z, .16, .62, .16, 0xffe34d, a); }
  } },
  // neón: marcos de luz que recorren el coche de delante atrás
  neon: { c: 0xb05cff, trail: 2, f(t, v, box, bar) {
    for (let k = 0; k < 5; k++) { const u = fr(t * .8 + k / 5), z = 3.200 - u * 7, w = 1.500 + u * .5, h = 1.900 + u * .7, y = .12, c = k % 2 ? 0x35f0ff : 0xff4df0, g = .11 * Math.min(1, u * 8, (1 - u) * 5); bar(k * 4, [-w, y, z], [w, y, z], g, c); bar(k * 4 + 1, [w, y, z], [w, h, z], g, c); bar(k * 4 + 2, [w, h, z], [-w, h, z], g, c); bar(k * 4 + 3, [-w, h, z], [-w, y, z], g, c); }
  } },
  // brasa: llamas en los pasos de rueda y en la zaga
  brasa: { c: 0xff5a1f, trail: 3, f(t, v, box) {
    for (let k = 0; k < N; k++) { const u = fr(t * (1.500 + hash(k) * .8) + hash(k, 2)), sd = k % 2 ? 1 : -1, s = (1 - u) * .62 + .06, z = (k % 3 ? -1.700 : 1.300) - u * (1 + v * .07); box(k, sd * (1.150 + hash(k, 3) * .3 + sin(t * 9 + k) * .08), .35 + u * 2.300, z, s, s * 1.300, s, u < .22 ? 0xfff0a0 : u < .5 ? 0xffa51f : u < .78 ? 0xff4a1a : 0x4a2a2a, t * 2 + k, k); }
  } },
  // marea: dos olas que abre el morro
  marea: { c: 0x38c8ff, trail: 4, f(t, v, box) {
    const on = .45 + Math.min(1, v / 14) * .55; for (let k = 0; k < N; k++) { const sd = k % 2 ? 1 : -1, j = k >> 1, u = fr(j / 12 + t * .9), y = sin(u * Math.PI) * 1.900 * on, s = (.34 + sin(u * Math.PI) * .4) * on; box(k, sd * (1.050 + u * 2.100), y + .1, 2.500 - u * 5, s, s * 1.200, s * 1.300, u < .16 || u > .8 ? 0xffffff : j % 3 ? 0x38c8ff : 0x9be8ff, sd * u, 0, sd * u * 2); }
  } },
  // rayo: cada poco le cae uno del cielo
  rayo: { c: 0xffef5a, trail: 1, f(t, v, box, bar) {
    const n = Math.floor(t / 1.300), u = fr(t / 1.300) * 1.300; if (u < .3 && fr(u * 16) < .72) zig(bar, 0, 12, [(hash(n) - .5) * 9, 24, (hash(n, 1) - .5) * 9], [0, 1.500, 0], 3, n, .34 * (1 - u * 1.800), 0xffffff);
    for (let k = 0; k < 4; k++) { const q = Math.floor(t * 9 + k * .3), a = k / 4 * TAU + hash(q, k); zig(bar, 12 + k * 3, 3, [sin(a) * 1.500, 1.600, cos(a) * 2.400], [sin(a + 1) * 1.900, .2, cos(a + 1) * 2.900], .8, q + k, .1, k % 2 ? 0xffef5a : 0xbfeaff); }
  } },
  // píxel: se deshace en cuadrados que saltan a golpes, como un videojuego viejo
  pixel: { c: 0xff5ec8, trail: 5, f(t, v, box) {
    const g = .44; for (let k = 0; k < N; k++) { const u = fr(t * .75 + hash(k)), st = Math.floor(u * 7), x = Math.round((hash(k, 1) - .5) * 7) * g, y = Math.round(1 + hash(k, 2) * 3 + st * .8) * g, z = -Math.round(4 + st * 1.300 + hash(k, 3) * 3) * g; const s = u > .85 ? .22 : .42; box(k, x, y, z, s, s, s, [0xff5ec8, 0xffffff, 0x4de8ff, 0xffe34d][k % 4]); }
  } },
  // cobra: una serpiente enroscada que da vueltas al coche
  cobra: { c: 0x5ee05a, trail: 6, f(t, v, box) {
    for (let k = 0; k < 22; k++) { const a = t * 1.900 - k * .29, y = .45 + (1 - k / 22) * 1.900 + sin(t * 4 - k * .6) * .16, s = k ? .5 - k * .015 : .82, w = k ? 0 : .1; box(k, sin(a) * 2.150, y, cos(a) * 3.150, s, k ? s : .5, s + .22 + w, k && k % 4 < 2 ? 0x1c7a35 : 0x5ee05a, a + Math.PI / 2); }
    const a = t * 1.900, y = 2.550; for (const sd of [0, 1]) { const b = a + .06, r = sd ? .3 : -.3; box(22 + sd, sin(b) * (2.150 + r), y + sin(t * 4) * .16, cos(b) * (3.150 + r), .17, .17, .17, 0xfff04a, a); }
  } },
  // óxido: va soltando tuercas y chapas, y humo negro por la chimenea
  oxido: { c: 0xd9782d, trail: 3, f(t, v, box) {
    for (let k = 0; k < 13; k++) { const u = fr(t * .8 + k / 13), x = (hash(k, 1) - .5) * 3, y = Math.abs(sin(u * Math.PI * 2.500)) * (1 - u) * 1.900 + .15, s = .22 + hash(k, 2) * .3; box(k, x * (1 + u), y, -2.300 - u * (2 + v * .16), s * 1.500, s * .4, s, k % 3 ? 0xd9782d : 0x9aa0a8, t * 6 + k, t * 8 + k, k); }
    for (let k = 0; k < 11; k++) { const u = fr(t * .7 + k / 11), s = .3 + u * .95; box(13 + k, .8 + sin(k * 2 + t) * .2 * u, 2.300 + u * 3.200, -.7 - u * (1 + v * .12), s, s, s, u < .15 ? 0xff8a2a : k % 2 ? 0x2c2830 : 0x413a42, k + u, k); }
  } },
  // ciclón: un remolino que se abre hacia arriba
  ciclon: { c: 0xdff2ff, trail: 4, f(t, v, box) {
    for (let k = 0; k < N; k++) { const h = Math.floor(k / 4), a = t * (7.500 - h * .7) + k * TAU / 4 + h * .6, r = 2 + h * .38; box(k, sin(a) * r, .4 + h * .8, cos(a) * (r + .9 - h * .1), .14, .3 - h * .01, 1.700 + h * .3, k % 4 ? 0xffffff : 0xff3a4a, a + Math.PI / 2, 0, .12); }
  } },
  // titán: el suelo tiembla en ondas cuadradas y lleva dos faros giratorios
  titan: { c: 0xffa21f, trail: 5, f(t, v, box, bar) {
    for (let k = 0; k < 3; k++) { const u = fr(t * .75 + k / 3); ringY(bar, k * 4, .16, 1.500 + u * 3.600, 3 + u * 3.600, .3 * (1 - u), k % 2 ? 0xffffff : 0xffa21f); }
    for (let k = 0; k < 4; k++) { const a = t * 4 + k * TAU / 4; bar(12 + k, [sin(a) * .5, 3, cos(a) * .5], [sin(a) * 3.600, 3.250, cos(a) * 3.600], .26, k % 2 ? 0xffd070 : 0xff8a00); }
    for (let k = 0; k < 8; k++) { const u = fr(t * 1.200 + hash(k)), sd = k % 2 ? 1 : -1; box(16 + k, sd * (1.700 + u * 1.200), .2 + sin(u * Math.PI) * .9, (hash(k, 2) - .5) * 5, .4, .4, .4, 0x8a8a96, k, t * 5 + k); }
  } },
  // menta: hojas en espiral
  menta: { c: 0x4ff0a0, trail: 6, f(t, v, box) {
    for (let k = 0; k < N; k++) { const u = fr(t * .28 + k / N), a = t * 2 + k * 2.400, r = 1.900 + sin(u * Math.PI) * .9; box(k, sin(a) * r, .2 + u * 3.100, cos(a) * (r + 1), .5, .07, .26, k % 3 ? 0x4ff0a0 : 0xe8fff2, a, sin(t * 5 + k) * .8, cos(t * 4 + k) * .8); }
  } },
  // farol: farolillos que lo rodean, encendidos
  farol: { c: 0xff7a2a, trail: 3, f(t, v, box) {
    for (let k = 0; k < 8; k++) { const a = t * .9 + k / 8 * TAU, x = sin(a) * 2.500, z = cos(a) * 3.400, y = 1.900 + sin(t * 2 + k * 1.700) * .4; box(k * 3, x, y, z, .62, .56, .62, k % 2 ? 0xff4a2a : 0xffa02a, a); box(k * 3 + 1, x, y, z, .7, .2, .7, 0xffe89a, a); box(k * 3 + 2, x, y + .37, z, .34, .16, .34, 0x2a1a1a, a); }
  } },
  // turbina: un aro de álabes girando en la zaga y el chorro del reactor, más largo cuanto más corre
  turbina: { c: 0x4a8cff, trail: 2, f(t, v, box) {
    for (let k = 0; k < 12; k++) { const a = t * (5 + v * .25) + k / 12 * TAU; box(k, sin(a) * 1.350, 1.250 + cos(a) * 1.350, -2.700, .2, .95, .3, k % 3 ? 0xdfe8f4 : 0x4a8cff, 0, 0, -a); }
    for (let k = 0; k < 12; k++) { const u = fr(t * 2.600 + k / 12), s = (1 - u) * 1.050 + .08; box(12 + k, sin(k * 9) * .14, 1.250 + cos(k * 7) * .14, -3 - u * (1.600 + v * .13), s, s, .7, u < .2 ? 0xffffff : u < .5 ? 0x8fd4ff : u < .75 ? 0x4a8cff : 0xff8a2a, 0, 0, t * 4 + k); }
  } },
  // hélice: una de tres palas girando delante del morro y dos hilos de aire que se enroscan por detrás
  helice: { c: 0xd8f05a, trail: 1, f(t, v, box) {
    for (let k = 0; k < 3; k++) { const a = t * (7 + v * .3) + k / 3 * TAU; for (const [i, r, l, c] of [[0, .75, 1.100, 0xffffff], [1, 1.600, .7, 0xffffff], [2, 2.150, .45, 0xff3a4a]]) box(k * 3 + i, sin(a) * r, 1.100 + cos(a) * r * .85, 2.900, .36, l, .12, c, 0, 0, -a); }
    box(9, 0, 1.100, 2.950, .5, .5, .5, 0xf2c230, 0, 0, t * 6);
    for (let k = 0; k < 14; k++) { const u = (k >> 1) / 7, a = u * 5 - t * 7 + (k % 2) * Math.PI, r = 1.200 + u * .5, s = .3 * (1 - u) + .08; box(10 + k, sin(a) * r, 1.250 + cos(a) * r * .8, -2.400 - u * (3 + v * .07), s, s, .6, k % 2 ? 0xffffff : 0xd8f05a); }
  } },
  // imán: una herradura roja flotando encima y chatarra que cae hacia el coche desde todos los lados
  iman: { c: 0xa06aff, trail: 5, f(t, v, box) {
    const y = 3.100 + sin(t * 2.400) * .18, a = t * 1.400, cs = cos(a), sn = sin(a), U = (i, x, h, w, l, c) => box(i, x * cs, y + h, -x * sn, w, l, .5, c, a);
    U(0, 0, .75, 1.700, .5, 0xff1f3d); for (const s of [-1, 1]) { U(s < 0 ? 1 : 2, s * .6, .2, .5, .7, 0xff1f3d); U(s < 0 ? 3 : 4, s * .6, -.35, .52, .42, 0xffffff); }
    for (let k = 0; k < 19; k++) { const u = fr(t * (.55 + hash(k) * .3) + hash(k, 1)), b = hash(k, 2) * TAU + u * 1.600, r = 1.300 + (1 - u) * 3.200, s = (.2 + hash(k, 3) * .26) * Math.min(1, u * 6); box(5 + k, sin(b) * r, .4 + hash(k, 4) * 1.900, cos(b) * (r + .9), s * 1.700, s * .6, s, k % 3 ? 0xb8c0cc : 0xa06aff, t * 5 + k, t * 4 + k); }
  } },
  // cero: un cero enorme girando a su alrededor, blanco sobre negro
  cero: { c: 0xffffff, trail: 2, f(t, v, box, bar) {
    const n = 12, pt = (a, r) => { const x = sin(a) * 1.900 * r, y = 1.700 + cos(a) * 2.500 * r, w = t * 1.300; return [x * cos(w), y, x * sin(w) - .2]; };
    for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1.040) / n * TAU; bar(k, pt(a, 1), pt(b, 1), .34, 0xffffff); bar(n + k, pt(a, 1.180), pt(b, 1.180), .14, 0x15151c); }
  } },
};

const VS = `attribute vec2 aB; uniform float uT; varying vec3 vB; void main(){ vB = vec3(aB, uT); vec4 p = modelViewMatrix * vec4(position, 1.); vU = uv; gl_Position = projectionMatrix * p; }`.replace('varying vec3 vB;', 'varying vec3 vB; varying vec2 vU;');
// la estela: 1 zigzag · 2 muro de luz · 3 fuego a trozos · 4 espuma · 5 cuadros · 6 escamas. aB: (cuándo pasó por ahí, metros recorridos)
const FS = `uniform vec3 uC; uniform float uK; varying vec3 vB; varying vec2 vU;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  void main(){ float g = 1. - (vB.z - vB.x) / 1.25; if (g <= 0.) discard; float y = vU.y, m = vB.y, a = .0; vec3 c = uC;
    if (uK < 1.5) { float z = abs(fract(m * .22) - .5) * 1.4 + .15; a = step(abs(y - z), .13 * g + .03); c = mix(uC, vec3(1.), step(abs(y - z), .05)); }
    else if (uK < 2.5) { a = .34 + .6 * step(.86, y) + .4 * step(y, .06) + .2 * step(.8, fract(m * .5)); c = mix(uC, vec3(1.), step(.9, y)); }
    else if (uK < 3.5) { float n = h(floor(vec2(m * 2., y * 7.))); a = step(1. - g * (1. - abs(y - .5) * 1.3), n * .9 + .12); c = mix(uC, vec3(1., .85, .4), step(.75, n) * step(.45, g)); }
    else if (uK < 4.5) { float e = abs(y - .5) * 2.; a = max(step(.72, e + .12 * sin(m * 3.)), .35 * step(.5, fract(m * .35 + e * .5))); c = mix(uC, vec3(1.), step(.8, e)); }
    else if (uK < 5.5) { vec2 q = floor(vec2(m * 1.4, y * 4.)); a = step(h(q), g * .85); c = mix(uC, vec3(1.), step(.72, h(q + 3.))); }
    else { float w = .5 + .22 * sin(m * .9); a = step(abs(y - w), .2 * g + .05); c = mix(uC * .45, uC, step(.5, fract(m * .7 + abs(y - w) * 2.))); }
    a *= min(1., g * 1.8); if (a < .03) discard; gl_FragColor = vec4(c, a * .9); }`;
const GLOW = `uniform vec3 uC; uniform float uT; varying vec2 vU; void main(){ vec2 q = (floor(vU * 26.) + .5) / 26. - .5; float d = length(q) * 2., a = smoothstep(1., .25, d) * .5 + step(abs(d - fract(uT * .8)), .05) * .45 * (1. - fract(uT * .8)); if (a < .03) discard; gl_FragColor = vec4(uC, a); }`;

export function createAura(group, id) {
  const D = SIGN[id], col = new THREE.Color(D.c), U = { uC: { value: col }, uT: { value: 0 }, uK: { value: D.trail } }, tag = o => { o.userData.dyn = o.userData.noMini = o.userData.noRig = true; o.frustumCulled = false; o.visible = false; group.add(o); return o; };
  const im = tag(new THREE.InstancedMesh(BOX, new THREE.MeshBasicMaterial({ color: 0xffffff }), N)); im.setColorAt(0, col); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.instanceColor.setUsage(THREE.DynamicDrawUsage);
  const mk = (frag, o) => new THREE.ShaderMaterial({ uniforms: U, vertexShader: o, fragmentShader: frag, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -16 });
  const glow = tag(new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mk(GLOW, 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }')));
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(SEG * 6), ab = new Float32Array(SEG * 4), uv = new Float32Array(SEG * 4), ix = [];
  for (let i = 0; i < SEG; i++) { uv[i * 4 + 3] = 1; if (i < SEG - 1) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('aB', new THREE.BufferAttribute(ab, 2).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(ix);
  const rib = tag(new THREE.Mesh(geo, mk(FS, VS))), wall = D.trail === 2, pts = []; let on = false, last = 0, t = hash(id.length, id.charCodeAt(0)) * 9, way = 0, lx = 0, lz = 0, V = 0;
  const box = (i, x, y, z, w, h, l, c, ry = 0, rx = 0, rz = 0) => { im.setMatrixAt(i, _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(w, h, l))); im.setColorAt(i, _c.setHex(c)); };
  const bar = (i, a, b, w, c) => { _a.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = _a.length() || .01; im.setMatrixAt(i, _m.compose(_p.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), _q.setFromUnitVectors(_z, _a.divideScalar(l)), _s.set(w, w, l + w * .6))); im.setColorAt(i, _c.setHex(c)); };
  const NONE = new THREE.Matrix4().makeScale(0, 0, 0);
  return {
    show(v) { if (v === on) return; on = v; im.visible = glow.visible = rib.visible = v; pts.length = 0; last = 0; },
    move(x, y, z, yaw, ground, now) {   // x, y, z: el coche ya dibujado · ground: el suelo debajo · now: el reloj del juego, para que en pausa y en el modo foto se quede quieto
      const dt = last ? Math.max(0, Math.min(.05, now - last)) : 0; last = now; t += dt; U.uT.value = t;
      const d = Math.hypot(x - lx, z - lz); if (d > 14) pts.length = 0; else if (dt) V += (Math.min(40, d / dt) - V) * Math.min(1, dt * 6); lx = x; lz = z;
      for (let i = 0; i < N; i++) im.setMatrixAt(i, NONE); D.f(t, V, box, bar); im.position.set(x, y, z); im.rotation.y = yaw; im.instanceMatrix.needsUpdate = im.instanceColor.needsUpdate = true;
      const k = Math.max(0, 1 - (y - ground) / 9); glow.visible = on && k > 0; glow.position.set(x, ground + .07, z); glow.scale.set(9 * k + .01, 1, 9 * k + .01);
      const p = pts[0]; if (!p || Math.hypot(x - p[0], y - p[1], z - p[2]) > .8) { if (p) way += Math.hypot(x - p[0], z - p[2]); pts.unshift([x, y, z, t, way]); if (pts.length > SEG - 1) pts.pop(); }
      // la cinta: a lo ancho por el suelo, o de pie si es un muro de luz. El primer tramo va pegado al coche
      const L = [[x, y, z, t, way + (pts[0] ? Math.hypot(x - pts[0][0], z - pts[0][2]) : 0)], ...pts]; let nx = cos(yaw), nz = -sin(yaw);
      for (let i = 0; i < SEG; i++) {
        const a = L[Math.min(i, L.length - 1)], b = L[Math.min(i + 1, L.length - 1)], dx = a[0] - b[0], dz = a[2] - b[2], l = Math.hypot(dx, dz); if (l > .2) { nx = dz / l; nz = -dx / l; }
        const w = wall ? 0 : 1.250, j = i * 6; pos[j] = a[0] - nx * w; pos[j + 1] = a[1] + (wall ? .1 : .14); pos[j + 2] = a[2] - nz * w; pos[j + 3] = a[0] + nx * w; pos[j + 4] = a[1] + (wall ? 1.150 : .14); pos[j + 5] = a[2] + nz * w; ab[i * 4] = ab[i * 4 + 2] = a[3]; ab[i * 4 + 1] = ab[i * 4 + 3] = a[4];
      }
      geo.attributes.position.needsUpdate = geo.attributes.aB.needsUpdate = true;
    },
  };
}
