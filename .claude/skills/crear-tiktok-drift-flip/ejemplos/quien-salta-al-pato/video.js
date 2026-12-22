// Ejemplo real (22-dic-2026): seis vehículos intentan saltar a un pato de goma gigante. El pato y la rampa existen solo aquí.
import G, * as J from '/motor/juego.js';
import * as O from '/motor/rotulos.js';
const { THREE, TAU, PI, V, clamp, lerp, sm, out3, mix3, rnd, P, at, cfg, actor, hide, pose, load, fly, HERO, FX, shake, view, caja, una: once } = J;
const { camera, spawn } = G, B = 60 / 128;   // un tiempo de compás de «costa»
const SD = 104, K = 5.5, SL = SD - 34, RH = 3.8;   // pato, escala, labio de la rampa y su altura
// ---- pato gigante: muelles para aplastarse y cabecear, pupilas, cejas y pico que abre ----
const D = { q: 0, qv: 0, p: 0, pv: 0, z: 0, hop: 0, jaw: 0, brow: 0, gx: 0, gy: 0, s: SD, off: 0, yaw: PI, roll: 0, blink: 0 };
let DA, face, ramp, wheel, heartG;
function mkDuck() {
  DA = actor('mama', cfg('HORA DEL BAÑO')); DA.big = K * 1.15; const f = { pu: [], br: [], lid: [] };
  for (const s of [-1, 1]) { const w = caja(.3, .34, .03, 0xffffff, s * .42, 2.17, 1.9), u = caja(.15, .19, .03, 0x111116, s * .42, 2.17, 1.925), b = caja(.42, .1, .08, 0x5a3208, s * .42, 2.42, 1.93), l = caja(.34, .36, .03, 0xe8b820, s * .42, 2.17, 1.945); DA.body.add(w, u, b, l); f.pu.push(u); f.br.push(b); f.lid.push(l); }
  f.mouth = caja(.78, 1, .3, 0x5a0f18, 0, 1.6, 1.98); f.jaw = caja(.86, .12, .5, 0xe8661a, 0, 1.7, 2.02); f.tong = caja(.5, .06, .36, 0xff6a80, 0, 1.7, 2.0); DA.body.add(f.mouth, f.jaw, f.tong); face = f;
}
function duck(dt, t) {   // integra los muelles y coloca la cara
  D.qv += (-260 * D.q - 11 * D.qv) * dt; D.q += D.qv * dt; D.pv += (-150 * D.p - 9 * D.pv) * dt; D.p += D.pv * dt;
  const p = P(D.s, D.off), idle = Math.sin(t * 4) * .008; pose(DA, { ...p, y: p.y + D.hop, gy: p.y, yaw: p.h + D.yaw, pitch: D.p + (D.lean || 0), roll: D.roll, v: D.v || 0, dt });
  const q = clamp(D.q + idle, -.35, .42); DA.car.scale.set(K * (1 + q * .55), K * (1 - q), K * (1 + q * .55) * (1 - D.z));
  const F = face; F.pu.forEach((u, i) => { u.position.x = (i ? 1 : -1) * .42 + D.gx * .075; u.position.y = 2.17 + D.gy * .075; });
  F.br.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * D.brow * .45; b.position.y = 2.43 - Math.abs(Math.min(0, -D.brow)) * .03; });
  F.lid.forEach(l => { l.visible = D.blink > .02; l.scale.y = Math.max(.02, D.blink); l.position.y = 2.17 + .18 * (1 - D.blink); });
  const j = clamp(D.jaw, 0, 1.2); F.jaw.position.y = 1.7 - j * .5; F.tong.position.y = 1.78 - j * .5; F.mouth.scale.y = .02 + j * .5; F.mouth.position.y = 1.72 - j * .25; F.mouth.visible = F.tong.visible = j > .05;
}
const hit = (k, p = 0) => { D.qv += k; D.pv += p; };
const blinkAt = (t, l) => { D.blink = Math.max(0, ...l.map(x => 1 - Math.abs(t - x) / .09)); };
const hearts = []; function heart(p, k = 1) { const h = heartG.clone(); h.position.copy(p); h.userData = { t: 0, k, vx: rnd(-1.2, 1.2), ph: rnd(0, 6) }; h.scale.setScalar(.01); G.scene.add(h); hearts.push(h); }
function updHearts(dt) { for (let i = hearts.length; i--;) { const h = hearts[i], u = h.userData; u.t += dt; h.position.y += 4.2 * dt; h.position.x += (u.vx + Math.sin(u.t * 5 + u.ph)) * dt; h.scale.setScalar(u.k * Math.min(1, u.t * 6) * clamp((1.7 - u.t) / .3)); h.lookAt(camera.position); if (u.t > 1.7) { G.scene.remove(h); hearts.splice(i, 1); } } }
function mkProps() {
  ramp = new THREE.Group(); ramp.userData.dyn = true; const L = 14, an = Math.atan2(RH, L), len = Math.hypot(L, RH), g = new THREE.Group(); g.rotation.x = -an; ramp.add(g);
  const pt = (w, h, d, c, x, y, z, hull = false) => G.part(g, w, h, d, c, x, y, z, hull);
  pt(8.4, .4, len, 0xff2f5a, 0, -.2, len / 2); for (let i = 0; i < 7; i++) pt(6.6, .05, .85, i % 2 ? 0xffffff : 0xffd21a, 0, .03, 1.4 + i * 2); for (const s of [-1, 1]) pt(.35, .5, len, 0xffd21a, s * 4.2, .05, len / 2);
  for (const s of [-1, 1]) for (const z of [6, 10, 13.6]) G.part(ramp, .4, RH * z / L, .4, 0x22222c, s * 3.6, RH * z / L / 2 - .2, z, false); G.scene.add(ramp);
  const p = P(SL - L); ramp.position.set(p.x, p.y, p.z); ramp.rotation.y = p.h;
  wheel = new THREE.Group(); wheel.userData.dyn = true; G.part(wheel, .5, 1, 1, 0x1c1c24, 0, 0, 0, false); G.part(wheel, .54, .5, .5, 0xe8e8f0, 0, 0, 0, false); G.scene.add(wheel); wheel.visible = false;
  heartG = new THREE.Group(); heartG.userData.dyn = true; const m = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000']; m.forEach((r, y) => [...r].forEach((c, x) => c === '1' && heartG.add(caja(.2, .2, .1, y < 2 && x === 1 ? 0xffc0d0 : 0xff2f5a, (x - 3) * .2, (3 - y) * .2, 0))));
}
const rampY = s => { const u = (s - (SL - 14)) / 14; return u <= 0 || u > 1.0001 ? 0 : u * RH; };
const reset = () => { ramp.visible = true; wheel.visible = false; for (const h of hearts) G.scene.remove(h); hearts.length = 0; Object.assign(D, { q: 0, qv: 0, p: 0, pv: 0, z: 0, hop: 0, jaw: 0, brow: .8, gx: 0, gy: 0, s: SD, off: 0, yaw: PI, roll: 0, blink: 0, lean: 0, v: 0 }); };
const planos = {}, st = { star: -1 }; const shot = (name, beats, o) => { planos[name] = { beats, ...o }; };

// 1 · GANCHO: ya en el aire; rebota en la cara del pato y viene hacia la cámara
shot('gt', 6, { init() { load(cfg('GT AMARILLO')); D.brow = .4; }, step(t, dt, F) { const h = 2 * B, w = t - h; D.gy = t < h ? -.3 : -.7; blinkAt(t, [h + .03, h + 1.35]);
  if (w < 0) { const u = t / h, s = lerp(SL + 1, SD - 13.5, u), y = lerp(4.2, 8.6, u) + 2.6 * 4 * u * (1 - u) * .6; fly(s, 0, y, { pitch: lerp(-.34, .05, u), v: 30, boost: 1 }); FX.flame(3); FX.streaks(P(s).h, 4); view(s - 10, 2.3 - u * .6, y + 1.9 - u, SD - 8, .5 - .5 * u, lerp(11.6, 11.4, u), 72); }
  else { once(F, 'h', 1, () => { hit(7, 1.5); shake(1); FX.bits(at(SD - 13, 0, 9.5), 70, 17); FX.ring(at(SD - 14, 0, 9.5), [0xffffff, 0xffe23a, 0xff2f5a], 44, 19); D.brow = 1; }); const td = 1.12, k = Math.min(1, w / td), sl = Math.max(0, w - td), s = SD - 13.5 - 38 * k - 4 * (1 - Math.exp(-sl * 3)), y = w < td ? 8.6 + 9.6 * w - 15.4 * w * w * 1 : 0, yy = Math.max(0, y);
    fly(s, 1.5 * k, yy, { pitch: -k * 5 * PI, yw: sl * 1.5 * Math.exp(-sl), v: 0 }); once(F, 'l', w > td, () => { shake(.8); FX.dust(at(s, 1.5, .3), 40, 11); FX.sparks(at(s, 1.5, .4), 40, 0, 0); }); if (w > td) FX.sparks(at(s, 1.5, .2), 2, 0, 0); if (w > td + .1) FX.fire(at(s, 1.5, 1), 1);
    const z = out3(w / .75); view(lerp(SD - 25, SD - 68, z), lerp(1.7, 3.2, z), lerp(9, 4.6, z), lerp(SD - 8, SD - 26, z), .4, lerp(11, 6.4, z), lerp(70, 58, z)); } duck(dt, t); } });

// 2 · AUTOBÚS: no despega; se clava de morros, duda… y cae
shot('bus', 7, { init() { load(cfg('RUTA ESCOLAR')); D.brow = .3; }, step(t, dt, F) { const tl = .8, h = 3 * B, v = 20, Hb = 3.9; let s, y, pi; blinkAt(t, [2.2 * B, 4.05 * B]); D.gy = t < h ? 0 : -1; D.brow = t < h ? .3 : -.5;
  if (t < tl) { s = SL - v * (tl - t); y = rampY(s); pi = y > 0 ? -.265 : 0; } else if (t < h) { const u = (t - tl) / (h - tl); s = lerp(SL, SD - 18.4, u); y = lerp(RH, Hb, u) + 2.2 * 4 * u * (1 - u) * .5; pi = lerp(-.26, PI / 2, sm(u)); } else { const w = t - h, tp = 1.6 * B, k = clamp((w - tp) / (.75 * B)); s = SD - 18.4 - 0 * k; y = Hb * Math.cos(k * k * PI / 2) + 0; pi = PI / 2 + Math.sin(w * 11) * .07 * Math.exp(-w * 1.6) - k * k * PI / 2 * -1; s += -k * k * 3.6 * -1 * .0 - k * k * 3.2; }
  const p = P(s, 0), up = Math.sin(pi); pose(HERO, { ...p, y: p.y + Math.max(0, y) + (pi > PI / 2 ? 2.7 * (1 - Math.sin(pi)) : 0), gy: p.y, yaw: p.h, pitch: pi, v: t < h ? v : 0, dt, air: t > tl });
  once(F, 'h', t >= h, () => { shake(.7); FX.dust(at(SD - 17, 0, .4), 36, 9); FX.sparks(at(SD - 17, 0, .5), 30, 0, 0); hit(1.2); }); once(F, 'b', t >= h + 2.35 * B, () => { shake(.9); FX.dust(at(SD - 21, 0, .3), 50, 13); hit(1.8); });
  if (t < tl - .06) view(s - 13, 2.4, y + 4.2, s + 14, .4, y + 5, 74); else view(SD - 34, -10.2, 3.2, SD - 19.5, 0, 6.2, 84); duck(dt, t); } });

// 3 · PERRITO CALIENTE: vuelo perfecto… a la boca
shot('perrito', 7, { init() { load(cfg('MOSTAZA')); D.brow = -.2; }, step(t, dt, F) { const tl = .5, h = 3 * B; D.gx = t < h ? 0 : Math.sin(t * 9) * .5; D.jaw = t < h ? sm((t - .9 * B) / (1.3 * B)) * 1.15 : t < 5 * B ? Math.max(0, Math.sin((t - h) / B * TAU)) * .28 : t < 5.55 * B ? .8 * Math.sin((t - 5 * B) / (.55 * B) * PI) : 0; D.gy = t < h ? -.6 : t < 5 * B ? .1 : .5;
  if (t < h) { let s, y, pi; if (t < tl) { s = SL - 24 * (tl - t); y = rampY(s); pi = y > 0 ? -.265 : 0; } else { const u = (t - tl) / (h - tl); s = lerp(SL, SD - 11.6, u); y = lerp(RH, 8.1, u) + 9 * u * (1 - u); pi = lerp(-.3, .16, u); } fly(s, 0, y, { pitch: pi, roll: t > tl ? sm((t - tl) / (h - tl)) * TAU : 0, v: 26 }); if (t > tl) for (let i = 0; i < 2; i++) spawn(rnd() < .5 ? 0xf2c230 : 0xe03a2a, HERO.car.position.clone().add(V(0, 1, 0)), V(rnd(-1, 1), rnd(0, 2), rnd(-1, 1)), .6, rnd(.15, .3), { basic: true, g: 6 }); }
  else { hide(HERO); once(F, 'h', 1, () => { hit(3.4, 1); shake(.55); for (let i = 0; i < 46; i++) spawn([0xf2c230, 0xe03a2a, 0xd89a4a][i % 3], at(SD - 13.5, 0, 9.4), V(rnd(-9, 9), rnd(-2, 8), rnd(-9, 9)), rnd(.5, 1), rnd(.2, .5), { basic: true, g: 14 }); }); for (const k of [3.5, 4, 4.5]) once(F, 'm' + k, t >= k * B, () => hit(1.5));
    once(F, 'r', t >= 5 * B, () => { hit(-2.2, -1.2); shake(.3); wheel.visible = true; }); if (wheel.visible) { const w = t - 5 * B, p = at(SD - 13.5 - 16 * w, -1 - 7 * w, Math.max(.6, 9 + 5 * w - 16 * w * w)); wheel.position.copy(p); wheel.rotation.set(w * 14, w * 5, w * 9); if (w < .12) FX.dust(at(SD - 14, 0, 9.4), 3, 4); } }
  const k = sm(t / h); if (t < tl + .08) { const c = SL - 24 * (tl - t); view(c - 9, 2.2, rampY(Math.min(c, SL)) + 3.6, c + 14, .4, rampY(Math.min(c, SL)) + 5, 72); } else view(lerp(SD - 34, SD - 29, k), lerp(-9.6, -7.2, k), lerp(4, 7.4, k), lerp(SD - 18, SD - 9.5, k), 0, lerp(7, 9.2, k), lerp(86, 66, k)); duck(dt, t); } });

// 4 · TANQUE: se hunde en la barriga de goma… y sale disparado hasta ser una estrella
shot('tanque', 6, { init() { load(cfg('RETIRADA')); D.brow = .7; }, step(t, dt, F) { const tl = .55, h = 2 * B, r = 3.75 * B; let s, y, pi = 0, sc = 1, yw = 0;
  if (t < tl) { s = SL - 26 * (tl - t); y = rampY(s); pi = y > 0 ? -.265 : 0; } else if (t < h) { const u = (t - tl) / (h - tl); s = lerp(SL, SD - 14, u); y = lerp(RH, 4.2, u) + 1.4 * u * (1 - u) * 4; pi = lerp(-.26, .02, u); } else if (t < r) { const w = (t - h) / (r - h), e = out3(w * 1.1); s = SD - 14 + 5.2 * e; y = 4.2; D.z = .36 * e + Math.sin(t * 70) * .006 * w; D.qv += -.0; yw = Math.sin(t * 60) * .02 * w; }
  else { const w = t - r; s = SD - 14 - 15 * w; y = 4.2 + 78 * w - 14 * w * w; pi = -w * 17; yw = w * 6; sc = 1; D.z = -.16 * Math.exp(-w * 5) * Math.cos(w * 22); }
  D.gy = t < r ? -.8 : 1; D.gx = t < r ? 0 : -.1; D.brow = t < r ? (t > h ? -.6 : .7) : .2; D.jaw = t > r ? .5 * Math.exp(-(t - r) * 2) : 0; blinkAt(t, [h + .05]);
  if (t < 5 * B) fly(s, 0, y, { pitch: pi, yw, v: t < h ? 26 : 0 }); else hide(HERO); once(F, 'h', t >= h, () => { shake(.8); FX.bits(at(SD - 12, 0, 5), 40, 13); }); once(F, 'r', t >= r, () => { shake(1); FX.bits(at(SD - 12, 0, 6), 70, 20); FX.ring(at(SD - 14, 0, 6), [0xffffff, 0xffe23a], 44, 22); hit(-2); });
  if (t > r && t < 5 * B) for (let i = 0; i < 3; i++) spawn(0xffffff, HERO.car.position.clone(), V(rnd(-1, 1), rnd(-3, 0), rnd(-1, 1)), .7, rnd(.5, 1.1), { drag: 1, grow: true });
  const k = sm((t - r) / (.8 * B)), z = sm((t - h + .3) / 1); if (t < tl - .04) view(s - 11, -2.2, y + 3.4, s + 14, -.4, y + 5, 74); else view(SD - 32, -9.6, lerp(4, 2.4, k), lerp(SD - 16, SD - 17, k), 0, lerp(lerp(6.4, 6.8, z), 17, k), lerp(lerp(84, 58, z), 96, k)); if (t >= 5 * B) { st.star = t - 5 * B; } else st.star = -1; duck(dt, t); } });

// 5 · VOLCÁN: a fuego, sacacorchos a cámara lenta por encima… y cabezazo
shot('volcan', 10, { init() { load(cfg('VOLCÁN')); D.brow = .6; shake(.3); }, step(t, dt, F) { const tl = 1.5 * B, h = 6 * B, p0 = P(SD - 6); let s, y, pi = 0, ro = 0; st.star = -1;
  D.gy = t < tl ? -.5 : t < h ? lerp(-.4, 1, sm((t - tl) / (h - tl))) : -.2; D.hop = t > h - .16 && t < h + .55 ? 5.2 * Math.sin((t - h + .16) / .71 * PI) : 0; if (t > h - .5 && t < h - .16) D.q = .22 * sm((t - h + .5) / .3), D.qv = 0; D.brow = t > h - .7 ? 1 : .5; blinkAt(t, [2.6 * B, 9 * B]);
  if (t < tl) { s = SL - 44 * (tl - t); y = rampY(s); pi = y > 0 ? -.265 : 0; } else if (t < h) { const u = (t - tl) / (h - tl); s = lerp(SL, SD - 6, u); y = lerp(RH, 19.6, Math.sin(u * PI / 2)); pi = lerp(-.4, 0, u); ro = sm(u * 1.02) * TAU; }
  else { const w = t - h, td = 1.45, k = Math.min(1, w / td), sl = Math.max(0, w - td); s = SD - 6 - 47 * k - 3 * (1 - Math.exp(-sl * 3)); y = w < td ? Math.max(0, 19.6 + 13 * w - 18.3 * w * w) : 0; pi = -k * 5 * PI; }
  if (t < h) { fly(s, 0, y, { pitch: pi, roll: ro, v: 44, boost: 1 }); if (t < tl) { FX.trail(y > .2); FX.flame(5); FX.streaks(p0.h, 6); shake(.2); } else { HERO.car.updateWorldMatrix(true, true); FX.flame(2); FX.fire(HERO.car.position.clone().add(V(0, .6, 0)), 2); } }
  else { fly(s, -1.5 * Math.min(1, (t - h) / 1.4), y, { pitch: pi }); FX.fire(at(s, -1.5, Math.max(.8, y + .7)), 3); once(F, 'h', 1, () => { shake(1); hit(4); FX.bits(at(SD - 6, 0, 19), 80, 20); FX.ring(at(SD - 6, 0, 19), [0xffffff, 0xff8a20, 0xffe23a], 50, 22); }); once(F, 'd', t > h + .56, () => { hit(4.5); shake(.6); FX.dust(at(SD - 10, 0, .4), 40, 14); }); once(F, 'l', t > h + 1.45, () => { shake(.9); FX.dust(at(s, -1.5, .3), 44, 12); FX.sparks(at(s, -1.5, .4), 50, 0, 0); }); }
  if (t < tl) { const o = P(s); view(s - 9, 1.6, y + 3.4, s + 14, 0, y + 4.4, 78); } else if (t < h) { const u = sm((t - tl) / (h - tl)); const a = mix3([SL - 9, 1.6, 7], [SD - 27, -9, 15], u), b = mix3([SL + 14, 0, 8], [SD - 6, 0, 19.4], u); view(...a, ...b, lerp(78, 62, u), -.08 * Math.sin(u * PI)); }
  else { const z = sm((t - h - .1) / 1.2), a = mix3([SD - 27, -9, 15], [SD - 70, -1.2, 4.2], z), b = mix3([SD - 6, 0, 19.4], [SD - 27, -.4, 6.2], z); view(...a, ...b, lerp(66, 60, z)); } duck(dt, t); } });

// 6 · llega un patito, despacio, y el gigante lo mira
const chick = (s, off, y, o = {}) => { const p = P(s, off); pose(HERO, { ...p, y: p.y + y, gy: p.y, yaw: p.h + (o.yw || 0), v: o.v || 0, dt: 1 / 60, bob: Math.abs(Math.sin((o.t || 0) * 11)) * .05 * (o.v ? 1 : 0), roll: o.roll || 0, pitch: o.pitch || 0 }); const q = o.q || 0; HERO.car.scale.set(1 + q * .5, 1 - q, 1 + q * .5); };
shot('patito', 8, { init() { load(cfg('HORA DEL BAÑO')); ramp.visible = false; D.brow = .9; }, step(t, dt, F) { const u = clamp(t / (4.5 * B)), e = 1 - (1 - u) ** 2, s = lerp(SD - 44, SD - 21, e), v = 12 * (1 - u), w1 = t - 5 * B, w2 = t - 6.5 * B, qk = w => w > 0 && w < .3 ? .26 * Math.sin(w / .3 * PI) : 0;
  chick(s, 0, 0, { v, t, q: qk(w1) - qk(w1 - .1) * .5, pitch: -qk(w1) }); D.gy = -1; D.lean = 0; D.brow = t < 5.2 * B ? .9 : lerp(.9, -.9, sm((t - 5.3 * B) / .3)); D.jaw = w2 > 0 && w2 < .4 ? .7 * Math.sin(w2 / .4 * PI) : 0; once(F, 'q', w2 > 0, () => hit(1.4)); blinkAt(t, [2 * B, 5.8 * B, 6.1 * B]);
  view(s - lerp(9.5, 8.2, e), lerp(2.6, 2.2, e), 1.7, s + 9, -.4, lerp(4.6, 6.2, e), lerp(66, 76, e)); duck(dt, t); } });

// 7 · ES SU MADRE
shot('madre', 8, { init() { load(cfg('HORA DEL BAÑO')); ramp.visible = false; D.brow = -.9; }, step(t, dt, F) { const b = t / B, n = Math.floor(b), ph = b - n, bounce = Math.abs(Math.sin(b * PI)), go = clamp((b - 4) / 4), ds = 13 * go * go; D.s = SD - ds; D.v = 5 * go; D.lean = 0; D.gx = lerp(.9, 0, sm(go * 3)); D.gy = lerp(-1, -.3, sm(go * 3)); D.hop = bounce * 1.1; D.roll = Math.sin(b * PI) * .05; D.brow = -.9; D.jaw = .22 + .12 * bounce; for (let i = 0; i < 8; i++) once(F, 'b' + i, b >= i, () => { hit(1.6); if (i < 7) for (let k = 0; k < 2; k++) heart(at(D.s - 15 + rnd(-2, 1), rnd(-6.5, 6.5), rnd(3, 12)), rnd(1.1, 2)); }); blinkAt(t, [2 * B, 5 * B]);
  chick(SD - 19 - ds, -5.2, Math.abs(Math.sin((b + .5) * PI)) * .9, { yw: PI - .25 * (1 - go), roll: -Math.sin(b * PI) * .1, v: 5 * go, q: .12 * Math.cos(b * TAU) });
  const z = out3(t / (2 * B)); view(lerp(SD - 31, SD - 37, z) - ds * .9, lerp(-5, -2.2, z), lerp(2.2, 3.2, z), SD - 12 - ds, lerp(-3, -1.1, z), lerp(3.4, 6, z), lerp(60, 66, z)); duck(dt, t); } });

// 8 · desfile final con los siniestros al fondo
shot('final', 7, { init() { load(cfg('HORA DEL BAÑO')); ramp.visible = false; }, step(t, dt, F) { const b = t / B, bounce = Math.abs(Math.sin(b * PI)), ds = 7 * t; D.s = SD - 8 - ds; D.off = 1.6; D.v = 7; D.hop = bounce * 1.2; D.roll = Math.sin(b * PI) * .06; D.brow = -.9; D.jaw = .25 + .15 * bounce; D.gx = 0; D.gy = -.35; for (let i = 0; i < 8; i++) once(F, 'b' + i, b >= i, () => { hit(1.7); for (let k = 0; k < 24; k++) spawn([0xff2f5a, 0xffe23a, 0x3a8aff, 0xffffff, 0x5ad06a][k % 5], at(D.s - 12 + rnd(-6, 3), (k % 2 ? 1 : -1) * rnd(5, 9), .5), V(rnd(-3, 3), rnd(14, 25), rnd(-3, 3)), rnd(1, 1.7), rnd(.25, .5), { basic: true, g: 15 }); }); blinkAt(t, [2.5 * B, 6 * B]);
  chick(SD - 27 - ds, -4.2, Math.abs(Math.sin((b + .5) * PI)) * .9, { yw: PI, roll: -Math.sin(b * PI) * .1, v: 7, q: .12 * Math.cos(b * TAU) });
  view(SD - 47 - ds, -1.6, 3, SD - 18 - ds, -.2, 5, 65); duck(dt, t); } });

// ---- rótulos ----
const NM = ['GT AMARILLO', 'RUTA ESCOLAR', 'MOSTAZA', 'RETIRADA', 'VOLCÁN', 'HORA DEL BAÑO'], LB = ['DEPORTIVO', 'AUTOBÚS ESCOLAR', 'PERRITO CALIENTE', 'TANQUE', 'COCHE DE LAVA', '¿UN PATITO?'], Q = '¿QUIÉN SALTA AL PATO?'; let IC = [];
const ORD = ['gt', 'bus', 'perrito', 'tanque', 'volcan', 'patito'], FAIL = { gt: 2 * B, bus: 5.35 * B, perrito: 3 * B, tanque: 3.75 * B, volcan: 6 * B }, Y = 1450;
const strip = (cur, t, win) => O.fila(IC.map((img, i) => win ? { img, estado: i === 5 ? 'gana' : 'caido', t: i === 5 ? t : 9 } : i < cur ? { img, estado: 'caido' } : i > cur ? { img, estado: 'espera' } : t >= (FAIL[ORD[i]] ?? 99) ? { img, estado: 'caido', foco: 1, t: t - FAIL[ORD[i]] } : { img, estado: 'activo' }), 372, Math.exp(-(t % B) * 9));
function rotulos(name, t) {
  const { W, H } = J, cur = ORD.indexOf(name), F = FAIL[name], ph = t % B;
  if (cur >= 0) { const big = name === 'gt' ? 1 - clamp((t - 1.72 * B) / .2) : 0; if (big > 0) O.titulo('¿QUIÉN SALTA', 'AL PATO?', big, (1 + .06 * Math.exp(-t * 9)) * (.5 + .5 * big)); if (big < 1) O.chip(W / 2, 196, Q, 46, O.ROJO, O.PAPEL, O.TINTA, { a: 1 - big }); strip(cur, t);
    if (name !== 'gt' && t < (name === 'volcan' ? 1.7 * B : name === 'patito' ? 6.4 * B : F) - .05) O.chip(W / 2, 470, LB[cur], 50, O.PAPEL, O.TINTA, O.ROJO, { k: O.back(t / .2) }); }
  if (name === 'gt') O.truco(t - F - .06, '¡BOING!', 'ES DE GOMA, LISTO', 3, Y, 1.12);
  if (name === 'bus') { O.truco(t - 3 * B - .05, '¡PLOF!', 'NI LO HA INTENTADO', 2, Y, 2.35 * B - .05); O.truco(t - 5.35 * B, '¡Y PUM!', 'FIN DE TRAYECTO', 3, Y, 2); }
  if (name === 'perrito') { O.truco(t - F - .04, '¡ÑAM!', 'MUY RICO TODO', 3, Y, 2 * B); O.truco(t - 5 * B, '¡BURP!', 'LAS RUEDAS NO', 2, Y, 2); }
  if (name === 'tanque') { if (t > 2 * B && t < F) { const k = (t - 2 * B) / (F - 2 * B); O.truco(t - 2 * B, 'UY' + '.'.repeat(1 + Math.floor(k * 2.99)), 'GOMA AL ' + Math.round(k * 100) + ' %', 2, Y, 9); } O.truco(t - F, '¡BOOOING!', 'BUEN VIAJE', 3, Y, 2); if (st.star >= 0) { const [x, y] = J.enPantalla(HERO.car.position), k = Math.sin(clamp(st.star / .42) * Math.PI); O.at(x, Math.max(560, y), () => { for (const [q, c] of [[1.25, O.TINTA], [1, O.PAPEL]]) { O.g.fillStyle = c; O.g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, r = (i % 2 ? 22 : 130) * q; O.g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } O.g.fill(); } }, { k, rot: st.star * 2 }); } }
  if (name === 'volcan') { O.truco(t - 2.6 * B, '¡LO TIENE!', 'SACACORCHOS A CÁMARA LENTA', 2, Y, 6 * B - 2.6 * B); O.truco(t - F, '¡PUES NO!', 'CABEZAZO DEL PATO', 4, Y, 1.45); }
  if (name === 'patito') { const [x, y] = J.enPantalla(at(D.s - 21, 0, 3.1)), a = t - 5 * B, b = t - 6.5 * B; if (a > 0 && b < 0) O.bocadillo(x + 60, y - 30, 'cuac', 66, a); if (b > 0) O.bocadillo(610, 1125, '¡¿CUAC?!', 88, b, 1); }
  if (name === 'madre') { strip(5, t, true); O.franja(1470, 'PLOT TWIST', '¡ES SU MADRE!', O.AMARILLO, t - .02, { bg: O.ROJO, sh: O.TINTA, chip: O.TINTA, st: '#000', h: 236, px: 150 }); }
  if (name === 'final') { strip(5, 9, true); O.tarjeta(t, '¿QUÉ LE LANZO AHORA?', 'DÍMELO EN COMENTARIOS'); }
}

export default {
  mapa: 'sidney', musica: { pista: 'costa', bpm: 128, desde: 60, vol: .8, silencio: ['patito', 'madre'] },
  montar() { mkDuck(); mkProps(); }, reiniciar: reset, cadaFotograma: updHearts, planos,
  async prepararRotulos() { IC = O.retratos(NM); }, rotulos, latido: n => n === 'patito' ? 0 : .022, destello: n => n === 'gt' ? 0 : n === 'madre' ? .9 : .4,
  golpes: { gt: [2 * B, 2 * B + 1.12], bus: [3 * B, 5.35 * B], perrito: [3 * B], tanque: [3.75 * B], volcan: [6 * B, 6 * B + 1.45] },
  gas: (n, t) => !(t > (({ gt: 2, bus: 3, perrito: 3, tanque: 3.75, volcan: 6, patito: 3 })[n] ?? 99) * B),
  volumen: { gt: .85, bus: .85, perrito: .9, tanque: .85, volcan: .75, patito: 1, madre: .7, final: .7 },
  sonidos: {
    gt: [[0, 'turbo', 2], [.05, '@whoosh'], [2 * B, 'crash', 1], [2 * B, '@boing'], [2 * B + .02, 'slam'], [2 * B + .45, '@whoosh'], [2 * B + 1.12, 'crash', 1], [2 * B + 1.13, 'land', 1]],
    bus: [[.05, '@honk', 'truck'], [.62, 'jump'], [3 * B, 'crash', .9], [3 * B + .01, 'slam'], [4 * B, '@squeak'], [4.7 * B, '@squeak'], [5.35 * B, 'crash', 1], [5.36 * B, 'land', 1], [5.4 * B, 'lose']],
    perrito: [[.1, 'claxon', 'pato'], [.5, 'jump'], [.55, 'trick', 'roll'], [3 * B, '@cork'], [3.02 * B, 'land', .8], [3.5 * B, '@squeak'], [4 * B, '@squeak'], [4.5 * B, '@squeak'], [5 * B, '@cork'], [5.1 * B, 'pop', undefined, 1], [5.6 * B, '@bumper']],
    tanque: [[.02, '@honk', 'truck'], [.52, 'jump'], [2 * B, '@bossStep', 1], [2.1 * B, '@squeak'], [2.7 * B, '@squeak'], [3.2 * B, '@squeak'], [3.75 * B, '@catapult'], [3.76 * B, '@boing'], [3.8 * B, '@whoosh'], [5 * B, '@bell']],
    volcan: [[0, 'turbo', 2], [.3, 'driftOn'], [1.5 * B, 'jump'], [1.55 * B, 'railBoost'], [2.6 * B, 'trick', 'roll'], [3 * B, 'crowd', 1], [4 * B, 'trickDone', 6], [6 * B, 'crash', 1], [6 * B, '@boing'], [6.02 * B, 'slam'], [7.2 * B, '@bossStep', 1], [6 * B + 1.45, 'crash', 1], [6 * B + 1.46, '@fire'], [9.3 * B, 'lose']],
    patito: [[2 * B, '@squeak'], [5 * B, 'claxon', 'pato'], [6.5 * B, '@bossStep', .7]],
    madre: [[0, 'medal', 3], [.02, 'crowd', 1.2], [B * 2, 'claxon', 'pato'], [B * 4, 'claxon', 'pato'], [B * 6, 'claxon', 'pato']],
    final: [[0, 'claxon', 'pato'], [.05, '@cork'], [B * 3, 'claxon', 'pato'], [B * 4, 'crowd', 1], [B * 5.5, 'claxon', 'pato']],
  },
  mezcla({ en, barrido, muelle, cuac }) {
    muelle(en('gt', 2 * B), 150, .8, .32); muelle(en('tanque', 3.75 * B), 120, 1, .36); muelle(en('volcan', 6 * B), 170, .8, .3);
    barrido(en('bus', .8), 900, 260, 3 * B - .8, .13); barrido(en('tanque', 2 * B), 110, 420, 1.7 * B, .14, 'triangle'); barrido(en('tanque', 3.75 * B + .1), 500, 2600, 1.1 * B, .12); barrido(en('gt', 2 * B + .35), 1500, 380, .74, .1); barrido(en('volcan', 6 * B + .5), 1700, 300, .93, .12);
    for (const [t, f] of [[0, 2093], [.05, 3136], [.1, 4186]]) barrido(en('tanque', 5 * B + t), f, f * 1.001, .3, .12);
    cuac(en('patito', 5 * B), 330, .2, .5); cuac(en('patito', 6.5 * B), 125, .5, 1.1); for (const k of [1, 3, 5]) cuac(en('madre', k * B), 140, .26, .55); for (const k of [1, 2, 4.5]) cuac(en('final', k * B), 140, .26, .5);
  },
};
