// Drift Flip · LA PRIMERA PARTIDA (DISENO.md §25): un yermo de cemento donde se aprende a conducir, y la ciudad que se genera delante de ti.
// Teclas holográficas alrededor del coche (WASD y luego Q y E) → una barra → más barras y rampas → dos paredes → ¿estás preparado? → la ciudad.
// Se carga solo la primera vez (src/start/primera.js). El yermo es un sitio aparte, lejos del mapa y sin una sola pieza suya: aquí nada de la ciudad se toca.
import * as THREE from 'three';
import { INK, RAIL } from '../render/looks.js';
import { genU, genMat, genAll, genView } from '../render/gen-fx.js';
import { markFirst } from './primera.js';
import { MOB, JOY } from '../input/mobile.js';
import { t as tr } from '../i18n.js';
import { clamp, TAU } from '../core/math.js';

const ease = t => t * t * (3 - 2 * t), mix = (a, b, k) => a + (b - a) * k;
const O = { x: 0, z: -3000 }, CY = 0x35d8ff, YE = 0xffd23a;
const FLAT = matchMedia('(prefers-reduced-motion: reduce)').matches;
const PASS = /^(Key[WASDQEMKB]|Arrow(Up|Down|Left|Right)|Space)$/;   // lo único que vale en el yermo: ni mapa, ni taller, ni foto…

// ---------- teclas ----------
const KEYS = [
  { id: 'w', on: K => K.KeyW || K.ArrowUp, txt: 'ACELERAR', at: [0, 1.35, -4.7] },
  { id: 'a', on: K => K.KeyA || K.ArrowLeft || (JOY.on && JOY.x < -.35), txt: 'GIRAR', at: [-3.7, .95, -.7] },
  { id: 's', on: K => K.KeyS || K.ArrowDown, txt: 'FRENAR', at: [0, .3, 2.95], sc: .5, tilt: .6 },
  { id: 'd', on: K => K.KeyD || K.ArrowRight || (JOY.on && JOY.x > .35), txt: 'GIRAR', at: [3.7, .95, -.7] },
  { id: 'q', txt: 'TRUCO', at: [-3.7, 1.75, -4.3] },
  { id: 'e', txt: 'TRUCO', at: [3.7, 1.75, -4.3] },
];
const GLYPH = {
  key: { w: 'W', a: 'A', s: 'S', d: 'D', q: 'Q', e: 'E' },
  touch: { w: 'hold', a: 'left', s: 'down', d: 'right', q: MOB ? 'ul' : 'Q', e: MOB ? 'ur' : 'E' },
  pad: { w: 'RT', a: 'left', s: 'LT', d: 'right', q: 'X', e: 'B' },
};
const ARROW = { up: 0, right: 1, down: 2, left: 3, ur: .5, ul: -.5 };
function paintKey(cv, g, cap) {   // rojo: la letra · verde: su borde
  const x = cv.getContext('2d'), n = cv.width; x.globalCompositeOperation = 'source-over'; x.fillStyle = '#000'; x.fillRect(0, 0, n, n); x.globalCompositeOperation = 'lighter'; x.lineJoin = 'round'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const draw = f => {
    if (ARROW[g] !== undefined) {
      x.save(); x.translate(n / 2, n * .42); x.rotate(ARROW[g] * Math.PI / 2); x.beginPath(); for (const [a, b] of [[0, -.27], [.27, .04], [.11, .04], [.11, .26], [-.11, .26], [-.11, .04], [-.27, .04]]) x.lineTo(a * n, b * n); x.closePath(); f(null); x.restore();
    } else if (g === 'hold') { x.beginPath(); x.arc(n / 2, n * .41, n * .12, 0, TAU); f(null); x.save(); x.lineWidth += n * .05; x.beginPath(); x.arc(n / 2, n * .41, n * .235, 0, TAU); if (x.strokeStyle === '#00ff00') x.lineWidth = n * .12; else { x.strokeStyle = '#f00'; x.lineWidth = n * .06; } x.stroke(); x.restore();
    } else { x.font = `${n * (g.length > 1 ? .42 : .62) | 0}px "Dela Gothic One", sans-serif`; f(g, n / 2, n * .43); }
    x.font = `${n * .16 | 0}px "Dela Gothic One", sans-serif`; x.font = `${n * .16 * Math.min(1, n * .8 / x.measureText(cap).width) | 0}px "Dela Gothic One", sans-serif`; f(cap, n / 2, n * .86);
  };
  x.strokeStyle = '#0f0'; x.lineWidth = n * .05; draw((s, a, b) => s ? x.strokeText(s, a, b) : x.stroke());
  x.strokeStyle = '#000'; x.fillStyle = '#f00'; draw((s, a, b) => s ? x.fillText(s, a, b) : x.fill());
}
const capGeo = (() => { const g = new THREE.BoxGeometry(2, .7, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * .84); p.setZ(i, p.getZ(i) * .84); } g.computeVertexNormals(); return g; })();
const VERT = `varying vec2 vU; varying vec3 vP; varying float vTop; void main(){ vU = uv; vP = position; vTop = step(.5, normal.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const holoM = (tex, col) => new THREE.ShaderMaterial({
  uniforms: { uTx: { value: tex }, uC: { value: new THREE.Color(col) }, uA: { value: 0 }, uF: { value: 0 }, uT: { value: 0 }, uRev: { value: 0 }, uHas: { value: tex ? 1 : 0 } },
  transparent: true, depthWrite: false, fog: false, vertexShader: VERT,
  fragmentShader: `uniform sampler2D uTx; uniform vec3 uC; uniform float uA, uF, uT, uRev, uHas; varying vec2 vU; varying vec3 vP; varying float vTop;
    void main(){
      float h = (vP.y + .35) / .7 * .35 + (1. - (vP.z + 1.) * .5) * .65, rv = uRev * 1.25; if (h > rv) discard;   // aparece de delante atrás
      vec2 e = abs(vU - .5); float ed = step(.455, max(e.x, e.y)), scan = step(.5, fract(vP.z * 5. + vP.y * 5. - uT * 1.1));
      vec3 c = uC * mix(mix(.38, .62, vTop), 1., 1. - uHas) * (.9 + .1 * scan); float a = mix(.7, .78, vTop);
      c = mix(c, uC * .6 + .4, ed); a = mix(a, 1., ed);
      if (vTop > .5 && uHas > .5) { vec2 m = texture2D(uTx, vU).rg; c = mix(c, vec3(.02, .07, .12), step(.4, m.g)); a = max(a, step(.4, m.g)); c = mix(c, vec3(1.), step(.5, m.r)); a = max(a, step(.5, m.r)); }
      c += (1. - smoothstep(0., .16, rv - h)) * step(rv, 1.2) + uF;
      a *= .93 + .07 * sin(uT * 31.) * sin(uT * 11.);
      gl_FragColor = vec4(c, clamp(a * uA + uF * .4 * uA, 0., 1.)); }` });
const coneGeo = new THREE.CylinderGeometry(1.25, .35, 1, 4, 1, true).rotateY(Math.PI / 4).translate(0, .5, 0);
const coneM = col => new THREE.ShaderMaterial({ uniforms: { uC: { value: new THREE.Color(col) }, uA: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
  vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `uniform vec3 uC; uniform float uA; varying vec2 vU; void main(){ gl_FragColor = vec4(uC, (1. - vU.y) * .42 * uA); }` });

// guía en el suelo: galones de luz que corren hacia la pieza, y columna de luz que cae donde aparece
const laneM = () => new THREE.ShaderMaterial({ uniforms: { uL: { value: 1 }, uA: { value: 0 }, uT: { value: 0 }, uC: { value: new THREE.Color(CY) } }, transparent: true, depthWrite: false, fog: false,
  polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `uniform float uL, uA, uT; uniform vec3 uC; varying vec2 vU;
    void main(){ float u = vU.y * uL, v = abs(vU.x - .5) * 2., ch = step(.62, fract(u / 3.2 + v * .34 - uT * 1.5)) * step(v, .8), ed = step(.93, v);
      float a = (ch * .75 + ed * .9 + .16) * smoothstep(0., .3, vU.y) * smoothstep(1., .94, vU.y) * uA; gl_FragColor = vec4(mix(uC, vec3(1.), ch * .35), a); }` });
const beamM = () => new THREE.ShaderMaterial({ uniforms: { uA: { value: 0 }, uC: { value: new THREE.Color(CY) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
  vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `uniform float uA; uniform vec3 uC; varying vec2 vU; void main(){ float s = step(.4, fract(vU.x * 14.)); gl_FragColor = vec4(mix(vec3(1.), uC, vU.y * .8 + .2), (1. - vU.y) * (.45 + .4 * s) * uA); }` });
const beamGeo = new THREE.CylinderGeometry(1, 1, 1, 18, 1, true).translate(0, .5, 0), laneGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).rotateY(Math.PI);

// ---------- montaje ----------
// H: lo que presta src/game.js (física, piezas, sonido y el paso a la ciudad)
export function createInicio(H) {
  const { scene, camera, part, ground, K, pressed, sfx } = H;
  const root = new THREE.Group(); scene.add(root);
  let phase = 'hola', wait = .9, clock = 0, drop = true, fit = false, lock = false, film = null, over = false;   // over: ya está en la ciudad; el mando vuelve (lock) al irse el cartel de despedida
  const S = () => H.S(), held = new Set();

  // ---- entrada: solo pasan las teclas de conducir; bloqueado, ninguna (se apunta cuáles se mantienen para devolverlas) ----
  const onKey = e => {
    if (over && !lock) return;
    const dn = e.type === 'keydown';
    if (dn && e.code === 'Escape') { skip(); e.stopImmediatePropagation(); return; }
    if (dn) held.add(e.code); else held.delete(e.code);
    if (dn && (e.code === 'KeyM' || PASS.test(e.code) && !lock)) return;
    if (dn && !e.metaKey && !e.ctrlKey) { e.stopImmediatePropagation(); if (/^(Arrow|Space|Tab)/.test(e.code)) e.preventDefault(); }
  };
  const onBlur = () => held.clear();
  addEventListener('blur', onBlur);

  // ---- las teclas flotan alrededor del coche, giradas con la cámara: siempre se leen del derecho ----
  const keyG = new THREE.Group(); root.add(keyG);
  let mode = '';
  const keys = KEYS.map((k, i) => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 4;
    const g = new THREE.Group(), m = holoM(tex, CY), cap = new THREE.Mesh(capGeo, m), cm = coneM(CY), cone = new THREE.Mesh(coneGeo, cm);
    g.position.set(k.at[0], 0, k.at[2]); cap.rotation.x = k.tilt || .82; cap.renderOrder = 12; cone.renderOrder = 11; g.add(cap, cone); g.visible = false; keyG.add(g);
    return { ...k, cv, tex, g, m, cap, cm, cone, i, show: false, t: 0, done: false, a: 0, push: 0, dn: false };
  });
  function glyphs() {
    const md = document.body.classList.contains('pad') ? 'pad' : H.touch ? 'touch' : 'key'; if (md === mode) return; mode = md;
    for (const k of keys) { paintKey(k.cv, GLYPH[md][k.id], tr(k.txt)); k.tex.needsUpdate = true; }
  }
  glyphs(); document.fonts?.load('20px "Dela Gothic One"').then(() => { mode = ''; glyphs(); }).catch(() => {});
  const showKeys = ids => { let n = 0; for (const k of keys) if (ids.includes(k.id)) { k.show = true; k.t = -.13 * n++; k.done = false; } };
  const hideKeys = () => { for (const k of keys) k.show = false; };
  function hitKey(k) {
    k.push = 1; if (!k.show || k.t < .2 || k.done) return;
    k.done = true; k.m.uniforms.uF.value = 1; sfx('turboReady', 1); k.g.getWorldPosition(_p); H.burst(_p.x, k.at[1], _p.z, CY, 10);
  }
  const allDone = ids => keys.every(k => !ids.includes(k.id) || k.done);
  const _p = new THREE.Vector3();
  function drawKeys(dt) {
    const s = H.pose(), y = H.camYaw(); keyG.position.set(s.x, Math.max(0, s.y * .7), s.z); keyG.rotation.y = y + Math.PI; const nar = camera.aspect < 1 ? clamp(.45 + camera.aspect * .55, .62, 1) : 1;   // en vertical se juntan para caber
    glyphs();
    for (const k of keys) {
      if (k.show) k.t += dt; k.push = Math.max(k.dn ? 1 : 0, k.push - dt * 6);
      const tg = !k.show || k.t < 0 ? 0 : k.done ? .1 : 1; k.a += (tg - k.a) * Math.min(1, dt * (tg ? 9 : 5)); const u = k.m.uniforms;
      k.g.position.x = k.at[0] * nar; k.g.visible = k.a > .01; if (!k.g.visible) { u.uRev.value = 0; continue; }
      u.uT.value = clock; u.uA.value = k.a; u.uRev.value = clamp(k.t / .55, 0, 1); u.uF.value = Math.max(0, u.uF.value - dt * 4.5); k.cm.uniforms.uA.value = k.a * u.uRev.value;
      const pop = k.t < .6 ? 1 + .18 * Math.sin(clamp(k.t / .6, 0, 1) * Math.PI) : 1; k.cap.scale.setScalar(pop * (k.sc || 1)); k.cap.scale.y *= 1 - .45 * k.push;
      k.cap.position.y = k.at[1] + Math.sin(clock * 2 + k.i) * .06 - k.push * .16; k.cone.scale.y = Math.max(.02, k.cap.position.y - .25);
    }
  }

  // ---- piezas: cada una con su propia onda de generación, que la recorre desde el lado por el que llegas ----
  const props = [], MARK = new THREE.ConeGeometry(.95, 1.6, 4).rotateX(Math.PI);
  const head = () => { const s = S(), v = Math.hypot(s.vx, s.vz); return v > 4 ? Math.atan2(s.vx, s.vz) : s.yaw; };
  function prop(kind, x, z, yaw, build, R, my, lane = 0) {   // lane: metros de guía en el suelo, empezando 16 m antes de la pieza
    const g = new THREE.Group(); root.add(g); const p = { kind, x, z, g, t: 0, R, hit: false, dead: 0, ...build(g) };
    p.U = genU({ band: [3, 0], y: 1.4, cell: .5 }); p.U.uGon.value = 1; p.U.uGo.value.set(x - Math.sin(yaw) * 2, 0, z - Math.cos(yaw) * 2); p.mats = genAll(g, p.U, true);
    const m = holoM(null, YE); p.mark = new THREE.Mesh(MARK, m); p.mark.renderOrder = 12; p.mark.position.set(...my); p.my = my[1]; root.add(p.mark);
    p.beam = new THREE.Mesh(beamGeo, beamM()); p.beam.position.set(x, 0, z); p.beam.renderOrder = 11; root.add(p.beam);
    if (lane) { const w = at(x, z, yaw)(lane / 2 - 16, 0); p.lane = new THREE.Mesh(laneGeo, laneM()); p.lane.scale.set(3.6, 1, lane); p.lane.position.set(w[0], .06, w[1]); p.lane.rotation.y = yaw; p.lane.material.uniforms.uL.value = lane; p.lane.renderOrder = 2; root.add(p.lane); }
    props.push(p); return p;
  }
  const poles = (g, pts, step = 6) => { for (let i = 0; i < pts.length - 1; i++) { const [ax, az, ah] = pts[i], [bx, bz, bh] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.round(L / step); for (let j = n > 1 ? 0 : 1; j <= n - (n > 1 ? 0 : 1); j++) { const k = j / Math.max(1, n), h = mix(ah, bh, k); if (h > .5) part(g, .2, h, .2, 0x5a5a68, mix(ax, bx, k), h / 2, mix(az, bz, k)); } } };
  const at = (x, z, yaw) => (u, v) => [x + Math.sin(yaw) * u - Math.cos(yaw) * v, z + Math.cos(yaw) * u + Math.sin(yaw) * v];   // u: hacia delante · v: a la derecha
  function addRail(x, z, yaw, L = 36, h = .95, bend = 0) {
    const W = at(x, z, yaw), pts = [[0, .12], [3.5, h]]; for (let k = 1; k <= 6; k++) pts.push([3.5 + (L - 7) * k / 6, h]); pts.push([L, .12]);
    const P = pts.map(([u, y]) => [...W(u, bend * (u / L) ** 2), y]), c = W(L * .3, bend * .09);
    return prop('rail', x, z, yaw, g => { const r = H.addRail(P); H.drawPoly(g, P, { r: new THREE.MeshToonMaterial({ color: RAIL, gradientMap: H.grad }), i: new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }), s: new THREE.MeshBasicMaterial({ color: 0x2a2a36 }) }, .42); poles(g, P); return { rail: r }; }, L + 14, [c[0], h + 2.6, c[1]], 20);
  }
  function addRamp(x, z, yaw) {
    const c = at(x, z, yaw)(5, 0);
    return prop('ramp', x, z, yaw, g => ({ surf: H.addRamp(g, x, z, yaw, 9, 11, 2.7) }), 26, [c[0], 5, c[1]], 18);
  }
  function addWall(x, z, ax, w, h) {   // ax: la pared corta el paso en ese eje (x o z), que las cajas del juego van siempre rectas
    const T = 1.3, sx = ax === 'x' ? T : w, sz = ax === 'x' ? w : T, yaw = Math.atan2(x - S().x, z - S().z), cols = [0xb8b4ac, 0xc6c2ba, 0xaca8a2], bricks = [];
    const p = prop('wall', x, z, yaw, g => {
      const nx = Math.round(w / 2.5), ny = Math.max(1, Math.round(h / 1.25)), bw = w / nx, bh = (h - .25) / ny;
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = -w / 2 + bw * (i + .5), b = { w: ax === 'x' ? T : bw, h: bh, d: ax === 'x' ? bw : T, c: cols[(i * 7 + j * 5) % 3], x: x + (ax === 'x' ? 0 : q), y: bh * (j + .5), z: z + (ax === 'x' ? q : 0), ry: 0 }; bricks.push(b); part(g, b.w - .06, b.h - .06, b.d - .06, b.c, b.x, b.y, b.z); }
      part(g, sx + .3, .25, sz + .3, RAIL, x, h - .12, z);
      const box = { x, z, hw: sx / 2, hd: sz / 2, h, floor: false, st: 1 }; H.addBox(box);
      box.smash = sp => { if (sp < 7) return false; H.smash(p, bricks); done(p); p.g.visible = false; box.off = true; H.cut(p); return true; };
      return { box, ax, w, side: 0 };
    }, w + 16, [x, h + 1.9, z]);
    return p;
  }
  function done(p) { if (p.hit) return; p.hit = true; sfx('turboReady', 2); }
  const kill = list => { for (const p of list) if (!p.dead) { p.dead = .001; H.cut(p); p.U.uGon.value = 1; } };
  function check() {   // ¿ha usado alguna?
    const s = S();
    for (const p of props) {
      if (p.dead || p.hit) continue;
      if (p.rail) { if (s.grind?.r === p.rail) done(p); }
      else if (p.surf) { const f = p.surf, dx = s.x - f.x, dz = s.z - f.z, u = dx * f.s + dz * f.c, v = dx * f.c - dz * f.s; if (s.grounded && u > f.L * .45 && u < f.L && Math.abs(v) < f.w / 2 && s.y > .8) done(p); }
      else if (p.box) {
        const b = p.box, d = p.ax === 'x' ? s.x - b.x : s.z - b.z, l = Math.abs(p.ax === 'x' ? s.z - b.z : s.x - b.x), sd = Math.sign(d);
        if (s.wall?.b === b) done(p);   // corre por ella
        if (l < p.w / 2 + .5 && (p.side && sd !== p.side && s.y > .5 || Math.abs(d) < .6 && s.y > b.h - .4)) done(p);   // por encima, o subido a ella
        p.side = sd;
      }
    }
  }
  function drawProps(dt) {
    const s = S();
    for (let i = props.length - 1; i >= 0; i--) {
      const p = props[i], u = p.mark.material.uniforms, U = p.U; p.t += dt;
      if (p.dead) { p.dead += dt; U.uGr.value = p.R * (1 - ease(clamp(p.dead / .75, 0, 1))); if (p.dead > .8) { root.remove(p.g, p.mark, p.beam); if (p.lane) root.remove(p.lane); for (const o of [p.mark, p.beam, p.lane]) o?.material.dispose(); p.g.traverse(o => { if (o.geometry && o.geometry !== H.BOX) o.geometry.dispose(); }); for (const m of p.mats.values()) m.dispose(); props.splice(i, 1); continue; } }
      else if (p.t < 1.7) U.uGr.value = p.R * clamp(p.t / 1.5, 0, 1) ** 1.35; else U.uGon.value = 0;
      const b = p.beam.material.uniforms, bk = clamp(p.t / 1.1, 0, 1); b.uA.value = p.dead ? 0 : bk < .15 ? bk / .15 : 1 - ease((bk - .15) / .85); p.beam.visible = b.uA.value > .01; p.beam.scale.set(.6 + bk * 3.4, 60, .6 + bk * 3.4);
      const on = !p.hit && !p.dead && p.t > .9; u.uRev.value = 1; u.uT.value = clock; u.uA.value += ((on ? 1 : 0) - u.uA.value) * Math.min(1, dt * 7);
      p.mark.visible = u.uA.value > .01; p.mark.position.y = p.my + Math.abs(Math.sin(clock * 3.2)) * .5; p.mark.rotation.y = clock * 1.8;
      if (p.lane) { const q = p.lane.material.uniforms; q.uT.value = clock; q.uA.value = u.uA.value * (.85 + .15 * Math.sin(clock * 5)); p.lane.visible = p.mark.visible; }
    }
  }
  const born = (list, gap = .28) => list.forEach((f, i) => queue.push([i * gap, f]));   // una tras otra
  const queue = [];
  let set = [], credit = 0;   // credit: lo ya usado antes de que el parque cambie de sitio · las piezas de esta fase: si se quedan lejos sin usar, salen otras delante
  const add = p => { set.push(p); sfx('holoZap', p.x, 1, p.z); H.ring(p.x, p.z); return p; };
  const lay = (x, z, yaw, L) => { const W = at(x, z, yaw); set = []; born(L.map(([k, u, v, ...a]) => () => add((k === 'rail' ? addRail : addRamp)(...W(u, v), yaw, ...a)))); };
  const ahead = (min, k) => { const s = S(), y = head(), d = Math.max(min, Math.hypot(s.vx, s.vz) * k + 18); return [s.x + Math.sin(y) * d, s.z + Math.cos(y) * d, y]; };
  const first = () => { lay(...ahead(24, 1.6), [['rail', 0, 0, 40, 1.1]]); };
  const park = (x, z, y) => lay(x, z, y, [['ramp', 0, 0], ['rail', 6, -12, 44, .95, -6], ['ramp', 14, 13], ['rail', 34, 0, 40, 1.3], ['rail', 50, 13, 36, .95, 5]]);
  function walls() {
    const s = S(), y = head(), ax = Math.abs(Math.sin(y)) > Math.abs(Math.cos(y)) ? 'x' : 'z', [x, z] = ahead(48, 2), c = ax === 'x' ? 'z' : 'x';
    set = [];
    born([[0, 1.35], [17.5, 5]].map(([o, h]) => () => add(addWall(c === 'x' ? x + o : x, c === 'z' ? z + o : z, ax, 15, h))), .35);
  }
  function lost(far = 75) {   // se han quedado atrás
    if (queue.length || !set.length || S().grind || S().wall) return false;
    const s = S(), y = head();
    return set.every(p => { if (p.dead) return true; const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz); return d > far * 2 || d > far && dx * Math.sin(y) + dz * Math.cos(y) < 0; });
  }

  // ---- carteles ----
  const el = document.createElement('div'); el.id = 'ini'; el.hidden = true; el.innerHTML = '<b></b>'; document.body.append(el);
  let elT = 0;
  function sign(txt, cls = '', secs = 0) { el.firstChild.textContent = txt; el.className = cls; el.hidden = false; void el.offsetWidth; el.classList.add('in'); elT = secs; }
  function signOff() { if (!el.hidden && !el.classList.contains('out')) { el.classList.add('out'); setTimeout(() => { if (el.classList.contains('out')) el.hidden = true; }, 420); } }

  // ---- la ciudad se genera ----
  const CU = genU({ band: [15, .11], y: .9, keep: 6.5, cell: 1 });
  let warmed = false;
  const wrap = () => { for (const o of H.cityRoots) genAll(o, CU); genMat(ground.material, CU, true); };
  function begin() { lock = true; phase = 'listo'; wait = 0; held.forEach(c => { K[c] = false; }); hideKeys(); kill(props); queue.length = 0; document.body.classList.add('inic'); sfx('replayIn'); H.music?.ready(); sign('¿ESTÁS PREPARADO?'); }
  const UP = FLAT ? 5.5 : 8.6, DOWN = FLAT ? 1.8 : 3, A1 = FLAT ? 0 : 3.7;
  function toCity() {
    const c = S(), rel = camera.position.clone().sub(_p.set(c.x, c.y, c.z)).applyAxisAngle(_Y, -c.yaw), ly = c.yaw, lk = camera.getWorldDirection(new THREE.Vector3()).applyAxisAngle(_Y, -ly);
    markFirst('hecho'); wrap(); CU.uGon.value = 1; CU.uGr.value = 0;
    H.toCity(); ground.position.set(0, 0, 0); root.visible = false;
    const s = S(); CU.uGo.value.set(s.x, s.y, s.z);
    film = { t: 0, rel: rel.applyAxisAngle(_Y, s.yaw), look: lk.applyAxisAngle(_Y, s.yaw), up: 0 }; phase = 'cine'; drop = false; sfx('sky'); H.photo();   // la foto del minimapa, ahora que el coche está parado: después sería un tirón al conducir
  }
  const _Y = new THREE.Vector3(0, 1, 0), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _l = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4();
  function cine(dt) {   // la cámara del juego ya está puesta: se parte de ella y se vuelve a ella
    const f = film, s = S(); f.t += dt; const t = f.t; if (!drop) drop = !!H.music?.drop(UP + DOWN - t); else if (!fit && t > .9 && t < UP) { fit = true; H.music?.drop(UP + DOWN - t); }   // el golpe del tema, al llegar al coche; se ajusta otra vez pasado el primer tirón
    _c.set(s.x, s.y + 1, s.z); _d.copy(camera.position).sub(_c); camera.getWorldDirection(_l);
    if (t < 1) { const k = ease(t); _d.lerpVectors(_m0.copy(f.rel).setY(f.rel.y - 1), _d.clone(), k); _l.lerpVectors(f.look, _l.clone(), k); }
    const D0 = _d.length(), p0 = Math.asin(clamp(_d.y / D0, -1, 1)), a0 = Math.atan2(_d.x, _d.z), lookD = 12; _l.multiplyScalar(lookD).add(camera.position.copy(_c).add(_d));
    const u = ease(clamp((t - .3) / (UP - .3), 0, 1)), v = clamp((t - UP) / DOWN, 0, 1), w = ease(v), DM = (FLAT ? 200 : 430) * (camera.aspect < 1 ? 1.35 : 1);
    const k = v > 0 ? 1 - w : u, up = clamp(t / UP, 0, 1), D = D0 * (DM / D0) ** (v > 0 ? 1 - ease(Math.min(1, v * 1.04)) : u ** .92), az = a0 + (v > 0 ? A1 + (A1 ? TAU - A1 : 0) * w : A1 * u);
    const ph = mix(p0, .95, k) + (v > 0 ? Math.sin(v * Math.PI) * .42 : 0);
    camera.position.set(_c.x + Math.sin(az) * Math.cos(ph) * D, _c.y + Math.sin(ph) * D, _c.z + Math.cos(az) * Math.cos(ph) * D);
    _l.lerp(_m0.set(mix(s.x, 0, .7), 0, mix(s.z, 60, .7)), k * k * .92);
    if (k > 0 && k < 1 && v > 0) _l.lerp(_c, Math.sin(v * Math.PI) * .8);   // al bajar, clavada en el coche
    camera.up.set(0, 1, 0); camera.lookAt(_l); camera.fov = 62 + (v > 0 ? Math.sin(v * Math.PI) * 14 : 0); H.near(clamp((D - 25) * .03, .3, 12));   // de lejos, el plano cercano se aleja: con 30 cm la profundidad no distingue a 400 m suelos separados por centímetros, y parpadean
    camera.updateProjectionMatrix(); H.sky.position.copy(camera.position);
    CU.uGr.value = v > 0 ? mix(f.r1, 3400, v) : (f.r1 = D * .72 * ease(clamp((t - .25) / 1.6, 0, 1)) + 1500 * clamp((up - .6) / .4, 0, 1) ** 2.2);   // el borde de la onda va siempre dentro del plano; al final, corre hasta el horizonte
    const st = CU.uGr.value > 900 ? 4 : CU.uGr.value > 330 ? 3 : CU.uGr.value > 90 ? 2 : CU.uGr.value > 4 ? 1 : 0; if (st > f.up) { f.up = st; sfx('cityUp', Math.min(3, st)); }
    if (t > .15) signOff();
    if (v > 0 && !f.dive) { f.dive = true; sfx('draftGo'); }
    if (v >= 1) finish();
  }
  const _m0 = new THREE.Vector3();
  function finish() {
    film = null; H.near(.3); camera.updateProjectionMatrix(); over = true; phase = 'fin'; CU.uGon.value = 0;
    document.body.classList.remove('ini', 'inic'); sfx('bank', 2500, true); sign('¡BUENA SUERTE!', 'go', 1.9); H.end();
    scene.remove(root); for (const k of keys) { k.tex.dispose(); k.m.dispose(); k.cm.dispose(); }
  }
  function release() {   // el cartel ya se ha ido: el coche es tuyo
    lock = false; removeEventListener('blur', onBlur);
    for (const c of held) if (PASS.test(c)) K[c] = true;   // lo que ya llevas pulsado vale
  }
  function skip() { if (film) { film.t = Math.max(film.t, UP); drop = false; fit = true; } else if (!lock) begin(); }   // ESC: a la ciudad; durante la animación, a su final

  document.body.classList.add('ini'); markFirst('en curso');
  wrap();
  {   // primero lo que se ve aquí (teclas, guía y columna de luz) y luego la ciudad, para que nada se compile con el coche en marcha
    const own = new THREE.Group(); own.add(new THREE.Mesh(laneGeo, laneM()), new THREE.Mesh(beamGeo, beamM())); root.add(own); H.compile(root); root.remove(own);
  }

  return {
    get film() { return !!film; }, get lock() { return lock; }, get over() { return over && !lock; }, get phase() { return phase; }, props, keys, skip, key: onKey,
    whole: on => { CU.uGon.value = !on && film ? 1 : 0; },   // la ciudad entera un momento, para la foto del mapa
    origin: { x: O.x, z: O.z, yaw: 0 },
    pre() {   // antes de cada paso de física
      const s = S();
      if (lock) {
        for (const c in K) K[c] = false; for (const c in pressed) pressed[c] = false; JOY.on = false; JOY.trick = null;
        if (!film && s.grounded && s.vx * Math.sin(s.yaw) + s.vz * Math.cos(s.yaw) > 1.2) K.KeyS = true;   // se para solo
        return;
      }
      for (const k of keys) {
        const tk = JOY.trick, dn = !!(k.on ? k.on(K) : k.id === 'q' ? pressed.KeyQ || K.KeyQ || tk && (tk === 'front' || tk.endsWith('L')) : pressed.KeyE || K.KeyE || tk && (tk === 'back' || tk.endsWith('R')));
        if (dn) hitKey(k); k.dn = dn;
      }
    },
    post(dt) {   // después de cada paso: qué toca ahora
      const s = S(); if (over || film) return;
      if (phase !== 'listo') { ground.position.x = Math.round(s.x / 40) * 40; ground.position.z = Math.round(s.z / 40) * 40; }   // el suelo no se acaba nunca
      for (let i = 0; i < queue.length; i++) { queue[i][0] -= dt; if (queue[i][0] <= 0) { queue.splice(i--, 1)[0][1](); } }
      check();
      if (phase === 'listo') { wait += dt; if (wait > .8 && !warmed) { warmed = true; wrap(); H.warm(); } if (wait > 2.6 && (s.grounded && Math.hypot(s.vx, s.vz) < 2 || wait > 5)) toCity(); return; }
      if (wait > 0) { wait -= dt; return; }
      const used = set.filter(p => p.hit).length;
      if (phase === 'hola') { showKeys('wasd'); sfx('holoZap', s.x, 1, s.z); phase = 'wasd'; }
      else if (phase === 'wasd') { if (allDone('wasd')) { phase = 'wasd2'; wait = .9; } }
      else if (phase === 'wasd2') { hideKeys(); phase = 'pre-qe'; wait = 1.8; }
      else if (phase === 'pre-qe') { showKeys('qe'); sfx('holoZap', s.x, 1, s.z); phase = 'qe'; }
      else if (phase === 'qe') { if (allDone('qe')) { phase = 'qe2'; wait = .9; } }
      else if (phase === 'qe2') { hideKeys(); phase = 'pre-barra'; wait = 2.2; }
      else if (phase === 'pre-barra') { if (!s.grounded) return; first(); phase = 'barra'; }
      else if (phase === 'barra') {
        if (used) { const g = s.grind, r = g?.r, e = r && H.railAt(r, g.dir > 0 ? r.len : 0), y = e ? Math.atan2(e.dx * g.dir, e.dz * g.dir) : head(), x = e ? e.x : s.x, z = e ? e.z : s.z; park(x + Math.sin(y) * 30, z + Math.cos(y) * 30, y); phase = 'parque'; }
        else if (lost()) { kill(set); first(); }
      }
      else if (phase === 'parque') { if (used + credit >= 2) { phase = 'pre-paredes'; wait = 1.4; } else if (lost(95)) { credit += used; kill(props); park(...ahead(40, 1.7)); } }
      else if (phase === 'pre-paredes') { if (!s.grounded) return; kill(props); walls(); phase = 'paredes'; }
      else if (phase === 'paredes') { if (used) { phase = 'pre-fin'; wait = 2.6; } else if (lost(60)) { kill(set); walls(); } }
      else if (phase === 'pre-fin') begin();
    },
    draw(dt) {   // cada fotograma, con el coche y la cámara ya puestos
      clock += dt; if (elT > 0 && (elT -= dt) <= 0) signOff();
      if (over) { if (lock && el.hidden) release(); return; }
      if (film) { cine(dt); return; }
      if (phase !== 'hola') H.prep(dt);
      drawKeys(dt); drawProps(dt);
    },
    view: () => genView(camera, H.target),
  };
}
