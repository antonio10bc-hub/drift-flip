// Drift Flip · espectáculo de drones sobre el barrio Hongyadong (la esquina negra y roja, más allá del muro noroeste).
// Una sola figura enorme en el cielo que cambia cada HOLD + MORPH segundos: dragón y gato (los paneles pixel-art
// de src/led-panels/ inflados en 3D: más gruesos en el centro que en el borde) alternando con los coches de las cinco
// clases del taller (la superficie del modelo 3D real en vóxeles, el de la clase que tengas guardado en el taller).
// Todo es un único THREE.Points: el paso de una figura a otra, el vuelo en arco, el giro de los coches y la ondulación
// del dragón los calcula el shader, así que por frame solo cambian unos uniformes (una llamada de dibujo, sin CPU).
import * as THREE from 'three';
import { panelGrid } from './city-led-grids.js';

const N = 5000;                                  // drones
const CX = -245, CY = 255, CZ = 245;             // centro de la figura: sobre la esquina del barrio Hongyadong (celda [-3,3])
const FIG_H = 180, CAR_L = 195, CAR_COLS = 48;   // alto de los animales, largo de los coches (m) y vóxeles a lo largo de un coche
const HOLD = 9, MORPH = 3.5;                     // segundos quieta y segundos de vuelo entre figuras
const ANIMALS = [{ id: 1, wave: 7 }, { id: 2, skip: 'D', wave: 0 }];   // dragón (ondula) y gato de la suerte (sin el marco)

const rngOf = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rgb = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
function lift([r, g, b], min = .55) {   // los drones son luces: ningún color oscuro (un coche negro se vería como un hueco)
  const m = Math.max(r, g, b);
  if (m < 1e-3) return [min, min, min];
  const k = Math.max(1, min / m); return [Math.min(1, r * k), Math.min(1, g * k), Math.min(1, b * k)];
}

// ---------- figuras: { P: [x,y,z]…, C: [r,g,b]…, spin, osc, wave } en el marco de la figura (x derecha, y arriba, z hacia ti) ----------
function animalShape({ id, skip = '', wave }) {
  const p = panelGrid(id); if (!p) return null;
  const cells = [];
  for (let r = 0; r < p.grid.length; r += 2) for (let c = 0; c < 48; c += 2) {   // los paneles dibujan cada píxel 2×2: uno por dron
    const ch = p.grid[r][c]; if (ch === '.' || skip.includes(ch) || p.pal[ch] == null) continue;
    cells.push([c / 2, r / 2, lift(rgb(p.pal[ch]))]);
  }
  if (!cells.length) return null;
  let r0 = 1e9, r1 = -1e9, c0 = 1e9, c1 = -1e9;
  for (const [c, r] of cells) { r0 = Math.min(r0, r); r1 = Math.max(r1, r); c0 = Math.min(c0, c); c1 = Math.max(c1, c); }
  // inflado: cada píxel toma un grosor según su distancia al borde de la silueta (como un globo), y solo se
  // ponen drones en la piel (delante, detrás y los costados); el interior queda hueco
  const S = FIG_H / (r1 - r0 + 1), key = (c, r) => r * 64 + c, col = new Map(), dist = new Map(), q = [];
  for (const [c, r, k] of cells) col.set(key(c, r), k);
  for (const [c, r] of cells) if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dc, dr]) => !col.has(key(c + dc, r + dr)))) { dist.set(key(c, r), 1); q.push([c, r]); }
  for (let i = 0; i < q.length; i++) {
    const [c, r] = q[i], d = dist.get(key(c, r));
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = key(c + dc, r + dr); if (col.has(n) && !dist.has(n)) { dist.set(n, d + 1); q.push([c + dc, r + dr]); } }
  }
  const h = (c, r) => col.has(key(c, r)) ? Math.round(1.3 * Math.sqrt(dist.get(key(c, r)))) : -1, rnd = rngOf(id * 977);
  const P = [], C = [];
  for (const [c, r, k] of cells) {
    const hh = h(c, r);
    for (let z = -hh; z <= hh; z++) {
      if (Math.abs(z) < hh && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dc, dr]) => h(c + dc, r + dr) >= Math.abs(z))) continue;   // por dentro: no se ve
      P.push([(c - (c0 + c1) / 2) * S + (rnd() - .5) * .6, ((r0 + r1) / 2 - r) * S + (rnd() - .5) * .6, z * S + (rnd() - .5) * .6]);
      C.push(k);
    }
  }
  return { P, C, spin: 0, spd: 0, osc: .75, wave };   // se balancea de lado a lado para que se vea el volumen
}

function carShape(C3) {   // C3: coche de makeCar ya montado; se muestrea su superficie, triángulo a triángulo según su área
  const g = C3.car; g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.updateMatrixWorld(true);
  const tris = [], A = new THREE.Vector3(), B = new THREE.Vector3(), Cc = new THREE.Vector3(), col = new THREE.Color();
  let tot = 0;
  g.traverseVisible(o => {
    if (!o.isMesh || o.isInstancedMesh || !o.geometry?.attributes.position || o.material.side === THREE.BackSide) return;   // sin la carcasa de tinta
    const pos = o.geometry.attributes.position, ca = o.material.vertexColors ? o.geometry.attributes.color : null, idx = o.geometry.index;
    const mc = o.material.color || col.setRGB(1, 1, 1), n = idx ? idx.count : pos.count;
    for (let i = 0; i < n; i += 3) {
      const a = idx ? idx.getX(i) : i, b = idx ? idx.getX(i + 1) : i + 1, c = idx ? idx.getX(i + 2) : i + 2;
      A.fromBufferAttribute(pos, a).applyMatrix4(o.matrixWorld); B.fromBufferAttribute(pos, b).applyMatrix4(o.matrixWorld); Cc.fromBufferAttribute(pos, c).applyMatrix4(o.matrixWorld);
      const ar = B.clone().sub(A).cross(Cc.clone().sub(A)).length() / 2; if (ar < 1e-5) continue;
      const k = ca ? [ca.getX(a) * mc.r, ca.getY(a) * mc.g, ca.getZ(a) * mc.b] : [mc.r, mc.g, mc.b];
      tot += ar; tris.push({ acc: tot, a: A.toArray(), b: B.toArray(), c: Cc.toArray(), k: Math.max(...k) < .16 ? [.82, .86, 1] : lift(k) });   // neumáticos y negros: plata
    }
  });
  if (!tris.length) return null;
  // muestreo denso de la superficie y vóxeles: un dron en cada cubo de la rejilla que toca la carrocería, con el
  // color de la muestra más cercana a su centro (así no se mezclan los colores de dos piezas vecinas)
  const rnd = rngOf(tris.length * 131), M = 60000, raw = [];
  for (let i = 0; i < M; i++) {
    const u = (i + rnd()) / M * tot; let lo = 0, hi = tris.length - 1;   // estratificado: cubre todo el coche sin huecos
    while (lo < hi) { const m = (lo + hi) >> 1; if (tris[m].acc < u) lo = m + 1; else hi = m; }
    const t = tris[lo]; let s = rnd(), q = rnd(); if (s + q > 1) { s = 1 - s; q = 1 - q; }
    raw.push({ p: [0, 1, 2].map(j => t.a[j] + (t.b[j] - t.a[j]) * s + (t.c[j] - t.a[j]) * q), k: t.k });
  }
  const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (const { p } of raw) for (let j = 0; j < 3; j++) { mn[j] = Math.min(mn[j], p[j]); mx[j] = Math.max(mx[j], p[j]); }
  const cell = (mx[2] - mn[2]) / CAR_COLS, vox = new Map();
  for (const r of raw) {
    const ix = [0, 1, 2].map(j => Math.floor((r.p[j] - mn[j]) / cell)), key = (ix[1] * 256 + ix[0]) * 256 + ix[2];
    const d = ix.reduce((a, v, j) => a + ((v + .5) * cell + mn[j] - r.p[j]) ** 2, 0), b = vox.get(key);
    if (!b || d < b.d) vox.set(key, { ix, d, k: r.k });
  }
  const S = CAR_L / (mx[2] - mn[2]), mid = [0, 1, 2].map(j => ((mx[j] - mn[j]) / cell - 1) / 2), P = [], C = [];
  for (const { ix, k } of vox.values()) {   // largo del coche a lo ancho de la figura (morro a la derecha), ancho hacia ti
    P.push([(ix[2] - mid[2]) * cell * S, (ix[1] - mid[1]) * cell * S * 1.15, -(ix[0] - mid[0]) * cell * S]);
    C.push(k);
  }
  return { P, C, spin: -.5, spd: .2, osc: 0, wave: 0, pitch: .62 };   // da vueltas despacio en una plataforma giratoria inclinada hacia ti (desde abajo solo se verían los bajos)
}

// ---------- shader: un dron = un punto con su posición en la figura de salida (A) y en la de llegada (B) ----------
const VERT = `
attribute vec3 aA, aB; attribute vec4 aCA, aCB; attribute float aR;
uniform float uT, uTime, uWaveA, uWaveB, uSpinA, uSpinB, uSpdA, uSpdB, uOscA, uOscB, uPitchA, uPitchB, uYaw, uTilt, uVH, uSize;
uniform vec3 uCenter;
varying vec4 vC; varying float vTw;
vec3 pose(vec3 p, float wave, float spin, float spd, float osc, float pitch) {
  p.x += sin(p.y * .045 - uTime * 1.7) * wave;   // el dragón nada
  float a = spin + uTime * spd + sin(uTime * .32) * osc, c = cos(a), s = sin(a);
  p = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c);
  c = cos(pitch); s = sin(pitch); return vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c);   // inclinada hacia ti: se ve el techo
}
void main() {
  float d = aR * .45, e = clamp((uT - d) / .55, 0., 1.); e = e * e * (3. - 2. * e);
  vec3 p = mix(pose(aA, uWaveA, uSpinA, uSpdA, uOscA, uPitchA), pose(aB, uWaveB, uSpinB, uSpdB, uOscB, uPitchB), e);
  float dep = clamp(.68 + p.z / 110., .38, 1.);   // lo de detrás, más apagado: se lee el volumen
  float arc = sin(3.14159 * e);
  p += vec3((aR - .5) * 40., 18. + aR * 22., 30.) * arc;                     // vuelan en arco, no en línea recta
  p.y += sin(uTime * .8 + aR * 6.28) * .5 + sin(uTime * .45) * 2.5;          // flotan
  float ct = cos(uTilt), st = sin(uTilt); p = vec3(p.x, p.y * ct - p.z * st, p.y * st + p.z * ct);   // de cara a ti también en altura
  float cy = cos(uYaw), sy = sin(uYaw); p = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);
  vec4 mv = modelViewMatrix * vec4(p + uCenter, 1.);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(uSize * uVH * projectionMatrix[1][1] * .5 / -mv.z, 2.2, 48.);
  vC = mix(aCA, aCB, e); vC.rgb = mix(vC.rgb * dep, vec3(1.), arc * .35);           // en vuelo, más blancos
  vTw = .85 + .15 * sin(uTime * 7. + aR * 61.);
}`;
const FRAG = `
uniform float uNight;
varying vec4 vC; varying float vTw;
void main() {
  float d = length(gl_PointCoord - .5) * 2.;
  float core = smoothstep(.62, .3, d), halo = pow(max(0., 1. - d), 2.2) * .55 * uNight;
  float a = (core + halo) * vC.a;
  if (a < .02) discard;
  gl_FragColor = vec4(vC.rgb * vTw * (1. + core * .5 * uNight), min(1., a));
}`;

export function createDrones({ world, mkCar, classes }) {
  const geo = new THREE.BufferGeometry();
  const aA = new Float32Array(N * 3), aB = new Float32Array(N * 3), aCA = new Float32Array(N * 4), aCB = new Float32Array(N * 4), aR = new Float32Array(N);
  const rnd = rngOf(4242);
  for (let i = 0; i < N; i++) aR[i] = rnd();
  function launch() {   // salida: rejilla plana bajo la figura, apagada (de aquí despegan al hacerse de noche)
    for (let i = 0; i < N; i++) {
      const c = i % 70, r = i / 70 | 0;
      aB[i * 3] = (c - 34.5) * 4; aB[i * 3 + 1] = -FIG_H * .55; aB[i * 3 + 2] = (r - 35.5) * 4;
      aCB.set([1, 1, 1, 0], i * 4);
    }
  }
  launch();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));   // sin uso: la posición sale de aA/aB
  for (const [k, a, n] of [['aA', aA, 3], ['aB', aB, 3], ['aCA', aCA, 4], ['aCB', aCB, 4], ['aR', aR, 1]]) geo.setAttribute(k, new THREE.BufferAttribute(a, n));
  const U = {
    uT: { value: 1 }, uTime: { value: 0 }, uWaveA: { value: 0 }, uWaveB: { value: 0 }, uSpinA: { value: 0 }, uSpinB: { value: 0 }, uSpdA: { value: 0 }, uSpdB: { value: 0 }, uPitchA: { value: 0 }, uPitchB: { value: 0 }, uOscA: { value: 0 }, uOscB: { value: 0 },
    uYaw: { value: 0 }, uTilt: { value: 0 }, uVH: { value: 720 }, uSize: { value: 3.1 }, uNight: { value: 0 }, uCenter: { value: new THREE.Vector3(CX, CY, CZ) },
  };
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, fog: false });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false; pts.renderOrder = 2;
  pts.onBeforeRender = r => { const t = r.getRenderTarget(); U.uVH.value = t ? t.height : r.domElement.height; };
  const root = new THREE.Group(); root.userData.dyn = true; root.userData.noMini = true; root.add(pts); world.add(root);

  // secuencia: un animal, un coche, el otro animal, el coche siguiente… (el dragón y el gato se alternan, los coches rotan)
  const seq = k => k % 2 ? 'car:' + classes[(k >> 1) % classes.length] : 'animal:' + ((k >> 1) % ANIMALS.length);
  const cache = new Map();
  function shape(key) {
    if (cache.has(key)) return cache.get(key);
    let s = null;
    if (key.startsWith('animal:')) s = animalShape(ANIMALS[+key.slice(7)]);
    else {
      const keep = Math.random, r = rngOf(key.length * 7919); Math.random = r;   // montar el coche no gasta el azar sembrado de la ciudad
      try { const C3 = mkCar(key.slice(4)); s = carShape(C3); C3.dispose?.(); } finally { Math.random = keep; }
    }
    cache.set(key, s); return s;
  }
  function setTarget(s) {   // la llegada actual pasa a ser la salida, y la figura nueva es la llegada
    aA.set(aB); aCA.set(aCB);
    U.uWaveA.value = U.uWaveB.value; U.uSpinA.value = U.uSpinB.value; U.uSpdA.value = U.uSpdB.value; U.uPitchA.value = U.uPitchB.value; U.uOscA.value = U.uOscB.value;
    const order = s.P.map((p, i) => i).sort((a, b) => s.P[b][1] - s.P[a][1] || s.P[a][0] - s.P[b][0]);   // de arriba abajo: cada dron vuela a la misma altura relativa
    const k = order.length;
    for (let i = 0; i < N; i++) {
      const j = order[Math.min(k - 1, Math.floor(i * k / N))], on = Math.floor(i * k / N) !== Math.floor((i - 1) * k / N) || i === 0, p = s.P[j], c = s.C[j];
      aB[i * 3] = p[0] + (on ? 0 : (aR[i] - .5) * 3); aB[i * 3 + 1] = p[1]; aB[i * 3 + 2] = p[2] + (on ? 0 : (aR[i] - .5) * 3);
      aCB[i * 4] = c[0]; aCB[i * 4 + 1] = c[1]; aCB[i * 4 + 2] = c[2]; aCB[i * 4 + 3] = on ? 1 : 0;   // los que sobran se apagan
    }
    U.uWaveB.value = s.wave; U.uSpinB.value = s.spin; U.uSpdB.value = s.spd; U.uPitchB.value = s.pitch || 0; U.uOscB.value = s.osc;
    for (const k of ['aA', 'aB', 'aCA', 'aCB']) geo.attributes[k].needsUpdate = true;
    U.uT.value = 0;
  }

  let k = -1, tNext = 1.5, clock = 0, yaw = null;
  function update(dt, cam) {
    if (!root.visible) return;   // de día no hay espectáculo: ni se dibuja ni se calcula
    clock += dt; U.uTime.value = clock;
    if (clock >= tNext) {
      let s = null; for (let n = 0; n < 4 && !s; n++) s = shape(seq(++k));   // una figura que no se pueda montar se salta
      if (s) setTarget(s);
      tNext = clock + HOLD + MORPH;
    }
    U.uT.value = Math.min(1, U.uT.value + dt / MORPH);
    const dx = cam.x - CX, dz = cam.z - CZ, want = Math.atan2(dx, dz);   // la figura mira hacia ti (como un cartel), sin saltos
    if (yaw === null) yaw = want;
    yaw += (((want - yaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI) * Math.min(1, dt * 1.5);
    U.uYaw.value = yaw;
    U.uTilt.value = Math.max(-1, Math.min(1, Math.atan2(CY - cam.y, Math.hypot(dx, dz)))) * .7;
  }
  function setNight(n) {   // solo de noche, con el mismo umbral que las pantallas LED (city-led.js)
    const on = n > .42;
    if (on && !root.visible) {   // al hacerse de noche despegan otra vez desde el suelo
      launch(); U.uWaveB.value = U.uSpinB.value = U.uSpdB.value = U.uOscB.value = U.uPitchB.value = 0; U.uT.value = 1;
      for (const a of ['aB', 'aCB']) geo.attributes[a].needsUpdate = true;
      tNext = clock + 1.5;
    }
    root.visible = on; U.uNight.value = Math.max(0, Math.min(1, (n - .42) / .58));
  }
  root.visible = false;
  return { update, setNight, root };
}
