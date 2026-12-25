// Drift Flip · EL ACELERÓN DE CERO (DISENO.md §20.8): cuando le vas a tocar, se encoge, traga luz y sale disparado.
// Tres piezas: un estallido de cómic donde arranca, un túnel de aros por los que pasas detrás y una llama larga pegada a la barra. Más las líneas de velocidad en pantalla.
// Se mueve con el reloj del juego: en pausa y en el modo foto se queda quieto.
import * as THREE from 'three';
import { clamp, TAU } from '../core/math.js';

const RINGS = 11, GAP = 15, SEG = 30, LONG = 84, rnd = (a, b) => a + Math.random() * (b - a);
const FLAT = matchMedia('(prefers-reduced-motion: reduce)').matches;
const HEAD = 'varying vec2 vU; uniform float uK, uT; float h(float n){ return fract(sin(n * 91.7) * 43758.5); }';
const FLAT_V = 'varying vec2 vU; void main(){ vU = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const FACE_V = 'uniform float uS; varying vec2 vU; void main(){ vU = uv * 2. - 1.; vec4 p = modelViewMatrix * vec4(0., 0., 0., 1.); p.xy += position.xy * uS; gl_Position = projectionMatrix * p; }';
// aro dentado que se abre y adelgaza, con su borde de tinta
const RING_F = HEAD + `void main(){ float a = atan(vU.y, vU.x), d = length(vU), e = 1. - pow(1. - uK, 3.), r = .2 + .7 * e, w = .17 * (1. - uK) + .012, j = (h(floor((a + uT) * 7.)) - .5) * .09 * (1. - uK), q = abs(d - r - j);
  if (q > w || uK >= 1.) discard; vec3 c = q > w * .74 ? vec3(.066) : d > r + j ? mix(vec3(1., .12, .24), vec3(1., .83, .12), step(.55, uK)) : vec3(1.); gl_FragColor = vec4(c, min(1., (1. - uK) * 2.5)); }`;
// estallido de cómic: tres estrellas, una dentro de otra
const STAR_F = HEAD + `float star(float a, float n, float s){ float k = a / 6.28318 * n, i = floor(k), f = abs(fract(k) - .5) * 2.; return mix(.42, .72 + h(i + s) * .28, f * f); }
  void main(){ float a = atan(vU.y, vU.x) + 3.14159, d = length(vU), e = 1. - pow(1. - min(1., uK * 2.6), 3.), hole = smoothstep(.45, 1., uK) * 1.05, s = star(a + uT * .15, 17., 3.) * e; if (d > s || d < hole) discard;
  float u = d / s; vec3 c = u > .93 ? vec3(.066) : u > .7 ? vec3(1., .12, .24) : u > .5 ? vec3(1., .83, .12) : vec3(1.); gl_FragColor = vec4(c, 1.); }`;
// bola de luz de la carga
const BALL_F = HEAD + `void main(){ float a = atan(vU.y, vU.x), d = length(vU), s = .34 + .12 * sin(a * 9. + uT * 22.) * uK + uK * .3; if (d > s) discard; gl_FragColor = vec4(d > s * .84 ? vec3(.066) : d > s * .62 ? vec3(1., .12, .24) : vec3(1.), 1.); }`;
// llama: lenguas que corren hacia atrás, blancas dentro y rojas fuera
const JET_F = HEAD + `void main(){ float x = vU.x, y = abs(vU.y), n = h(floor(x * 26. - uT * 30.) + floor(vU.y * 4.) * 7.), w = (1. - x * .6) * (.55 + .45 * n) * (1. - uK); if (y > w || w < .03) discard;
  float u = y / w; vec3 c = u > .88 ? vec3(.066) : u > .62 ? vec3(1., .12, .24) : u > .36 ? vec3(1., .83, .12) : vec3(1.); gl_FragColor = vec4(c, min(1., (1. - x) * 5.)); }`;

// D: { group, railAt, spawn, V }
export function createBoostFx(D) {
  const tag = o => { o.userData.dyn = o.userData.noMini = o.userData.noRig = true; o.frustumCulled = false; o.visible = false; o.renderOrder = 6; D.group.add(o); return o; };
  const mat = (vs, fs) => new THREE.ShaderMaterial({ uniforms: { uK: { value: 0 }, uT: { value: 0 }, uS: { value: 1 } }, vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }), Q = new THREE.PlaneGeometry(2, 2);
  const rings = Array.from({ length: RINGS }, () => { const m = tag(new THREE.Mesh(Q, mat(FLAT_V, RING_F))); m.rotation.order = 'YXZ'; return { m, t0: 0, on: false, s: 1 }; });
  const star = tag(new THREE.Mesh(Q, mat(FACE_V, STAR_F))), ball = tag(new THREE.Mesh(Q, mat(FACE_V, BALL_F)));
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(SEG * 12), uv = new Float32Array(SEG * 8), ix = [];   // dos tiras en cruz: se ve igual de lado que por detrás
  for (let i = 0; i < SEG; i++) for (let k = 0; k < 2; k++) { const v = i * 2 + k * SEG * 2, u = i / (SEG - 1); uv.set([(u + 1) / 1, 0, (u + 1) / 1, 1], v * 2); if (i < SEG - 1) ix.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(ix);
  const jet = tag(new THREE.Mesh(geo, mat('varying vec2 vU; void main(){ vU = vec2(uv.x - 1., uv.y * 2. - 1.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', JET_F)));
  const el = document.createElement('div'); el.id = 'zlines'; el.className = 'hud'; el.hidden = true; document.body.append(el); let elT = 0;
  let f = null, t = 0, last = 0, load = 0;   // f: { ring, dir, s0, t0, n } desde que sale

  function ringAt(s, size) { const r = rings[f.n++ % RINGS], p = D.railAt(f.ring, s), m = r.m; m.position.set(p.x, p.h + 1, p.z); m.rotation.y = Math.atan2(p.dx, p.dz); m.scale.setScalar(size); r.t0 = t; r.on = m.visible = true; }
  return {
    charge(k, p) {   // k: 0–1. Traga luz de alrededor
      load = k; if (k > .85) return; for (let i = 0; i < 3; i++) { const a = rnd(0, TAU), b = rnd(-.4, 1.2), R = rnd(5, 8), x = Math.cos(a) * Math.cos(b), y = Math.sin(b), z = Math.sin(a) * Math.cos(b), v = -R / .3; D.spawn([0xffffff, 0xff1f3d, 0xffd21f][i], D.V(p.x + x * R, p.y + 1 + y * R, p.z_ + z * R), D.V(x * v + p.mx, y * v, z * v + p.mz), .28, .26, { basic: true }); }
    },
    fire(ring, dir, s, p) {
      load = 0; f = { ring, dir, s0: s, s, t0: t, n: 0, next: GAP }; star.position.set(p.x, p.y + 1, p.z_); star.visible = jet.visible = true; ringAt(s, 15); ringAt(s, 8);
      for (let i = 0; i < 70; i++) { const a = rnd(0, TAU), b = rnd(-.5, 1.3), v = rnd(14, 38); D.spawn([0xffffff, 0xff1f3d, 0xffd21f, 0x15151c][i % 4], D.V(p.x, p.y + 1, p.z_), D.V(Math.cos(a) * Math.cos(b) * v, Math.sin(b) * v, Math.sin(a) * Math.cos(b) * v), rnd(.5, 1.1), rnd(.25, .65), { g: 14, basic: true }); }
      el.hidden = false; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); elT = t + 1.1;
    },
    move(now, s, x, y, z) {   // s: por dónde va él en la barra · x, y, z: su coche ya dibujado
      const dt = last ? clamp(now - last, 0, .05) : 0; last = now; t += dt; if (elT && t > elT) { elT = 0; el.hidden = true; }
      ball.visible = load > 0; if (load > 0) { ball.position.set(x, y + 1, z); ball.material.uniforms.uK.value = load; ball.material.uniforms.uT.value = FLAT ? 0 : t; ball.material.uniforms.uS.value = 5 - load * 2.2; }
      for (const r of rings) if (r.on) { const k = (t - r.t0) / 1.05; r.m.material.uniforms.uK.value = Math.min(1, k); r.m.material.uniforms.uT.value = r.t0; if (k >= 1) r.on = r.m.visible = false; }
      if (!f) return; const age = t - f.t0, run = Math.abs(s - f.s0);
      star.material.uniforms.uK.value = age / .6; star.material.uniforms.uT.value = f.t0 * 9; star.material.uniforms.uS.value = 12; if (age > .6) star.visible = false;
      while (run > f.next && f.n < RINGS + 1) { ringAt(f.s0 + f.dir * f.next, 9); f.next += GAP; }
      const U = jet.material.uniforms, L = Math.min(LONG, run); U.uT.value = FLAT ? 0 : t; U.uK.value = clamp((age - .9) / .9, 0, 1);
      for (let i = 0; i < SEG; i++) { const p = D.railAt(f.ring, s - f.dir * (1.6 + L * i / (SEG - 1))), a = i * 6, b = a + SEG * 6, w = 3; pos.set([p.x + p.dz * w, p.h + .5, p.z - p.dx * w, p.x - p.dz * w, p.h + .5, p.z + p.dx * w], a); pos.set([p.x, p.h - 1.1, p.z, p.x, p.h + 3.6, p.z], b); }
      geo.attributes.position.needsUpdate = true; if (age > 1.8) { f = null; jet.visible = star.visible = false; }
    },
    stop() { load = 0; f = null; elT = 0; el.hidden = true; for (const o of [star, ball, jet]) o.visible = false; for (const r of rings) r.on = r.m.visible = false; },
  };
}
