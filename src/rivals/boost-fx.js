// Drift Flip · EL ACELERÓN DE CERO (DISENO.md §20.8): cuando le vas a tocar, traga luz como un agujero negro y sale disparado.
// Tres piezas: un agujero negro que se abre donde arranca, un túnel de anillos de luz por los que pasas detrás y un chorro largo pegado a la barra. Más las líneas de velocidad en pantalla.
// Se mueve con el reloj del juego: en pausa y en el modo foto se queda quieto.
import * as THREE from 'three';
import { clamp } from '../core/math.js';

const RINGS = 11, GAP = 15, SEG = 30, LONG = 84;
const FLAT = matchMedia('(prefers-reduced-motion: reduce)').matches;
const HEAD = 'varying vec2 vU; uniform float uK, uT; float h(float n){ return fract(sin(n * 91.7) * 43758.5); }';
const FLAT_V = 'varying vec2 vU; void main(){ vU = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const FACE_V = 'uniform float uS; varying vec2 vU; void main(){ vU = uv * 2. - 1.; vec4 p = modelViewMatrix * vec4(0., 0., 0., 1.); p.xy += position.xy * uS; gl_Position = projectionMatrix * p; }';
const HOT = 'vec3 hot(float k){ return k < .4 ? mix(vec3(1.), vec3(.45, .9, 1.), k / .4) : mix(vec3(.45, .9, 1.), vec3(.42, .12, 1.), (k - .4) / .6); }';   // del blanco al violeta, como el disco del agujero
// anillo de fotones: una línea blanca fina, su disco girando por fuera y el borde negro
const RING_F = HEAD + HOT + `void main(){ float a = atan(vU.y, vU.x), d = length(vU), e = 1. - pow(1. - uK, 3.), r = .2 + .62 * e, w = .2 * (1. - uK) + .02, x = (d - r) / w; if (uK >= 1. || x < -.35 || x > 1.) discard;
  float s = .5 + .5 * sin(a * 3. + x * 7. - uK * 16. + uT * 5.); if (x > .3 && s < x * .75) discard; vec3 c = x < -.12 ? vec3(.0, .0, .03) : x < .16 ? vec3(1.) : hot(x) * (.7 + .5 * s); gl_FragColor = vec4(c, min(1., (1. - uK) * 2.5)); }`;
// estallido: se abre un agujero negro con sus brazos en espiral y se traga a sí mismo
const STAR_F = HEAD + HOT + `void main(){ float a = atan(vU.y, vU.x), d = length(vU), e = 1. - pow(1. - min(1., uK * 2.6), 3.), out_ = 1. - smoothstep(.5, 1., uK), R = .98 * e * out_, H = .34 * e * out_ + .001; if (d > R) discard;
  float u = (d - H) / max(R - H, .001), s = .5 + .5 * sin(a * 5. + log(d + .02) * 9. + uK * 26. + uT); if (u > .12 && s < .25 + u * .7) discard; vec3 c = u < 0. ? vec3(.0) : u < .12 ? vec3(1.) : hot(u) * (.75 + .5 * s); gl_FragColor = vec4(c, 1.); }`;
// la carga: un punto negro que crece y se traga la luz de alrededor en espiral
const BALL_F = HEAD + HOT + `void main(){ float a = atan(vU.y, vU.x), d = length(vU), H = .1 + .22 * uK, R = .98 - .25 * uK; if (d > R) discard; float u = (d - H) / (R - H), s = .5 + .5 * sin(a * 4. + log(d + .02) * 8. + uT * 20.); if (u > .1 && s < .5 + u * .45) discard;
  gl_FragColor = vec4(u < 0. ? vec3(0.) : u < .1 ? vec3(1.) : hot(u), 1.); }`;
// el chorro: un haz recto como el de un agujero negro, con nudos de luz que corren hacia atrás
const JET_F = HEAD + HOT + `void main(){ float x = vU.x, y = abs(vU.y), kn = .5 + .5 * sin(x * 46. - uT * 38.), w = (.34 + .5 * x + .12 * kn) * (1. - uK); if (y > w || w < .03) discard; float u = y / w, s = h(floor(vU.y * 9.) + floor(x * 14. - uT * 22.) * 3.); if (u > .45 && s < .35 + x * .4) discard;
  vec3 c = u < .2 ? vec3(1.) : hot(u) * (.75 + .45 * kn); gl_FragColor = vec4(c, min(1., (1. - x) * 5.)); }`;

// D: { group, railAt }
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
    parts: [star, ball, jet, ...rings.map(r => r.m)],
    charge(k) {   // k: 0–1. Traga luz de alrededor
      load = k;
    },
    fire(ring, dir, s, p) {
      load = 0; f = { ring, dir, s0: s, s, t0: t, n: 0, next: GAP }; star.position.set(p.x, p.y + 1, p.z_); star.visible = jet.visible = true; ringAt(s, 15); ringAt(s, 8);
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
