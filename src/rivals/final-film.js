// Drift Flip · EL DUELO FINAL (DISENO.md §20.8): las películas de CERO. Presentación, primer acelerón, huida al aeropuerto y victoria, hechas de planos sueltos.
// Las reglas se enseñan viéndolas: CERO salta, cae en la barra y sale disparado. Mientras dura, la simulación espera y aquí se mueve a los dos coches.
import * as THREE from 'three';
import { clamp, TAU } from '../core/math.js';
import { createFilmLine } from './film-line.js';
import { LINES } from './boss-lines.js';

const ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k, rnd = (a, b) => a + Math.random() * (b - a);
const FLAT = matchMedia('(prefers-reduced-motion: reduce)').matches, BEAT = .55;
const DRIVE = /^(Key[WASDM]|Arrow(Up|Down|Left|Right))$/, SKIP = /^(Space|Enter|Escape)$/;

// H: { scene, camera, sky, S(), pressed, near(v), sfx, duck, railAt, spawn, V, touch, horn, talk(frases), talking(), hush(): su diálogo, cast(o, dt): mueve a CERO, hold(yaw): cámara del juego detrás del coche }
export function createFinalFilm(H) {
  const { camera, sfx, V } = H, G = new THREE.Group(); G.visible = false; G.userData.dyn = G.userData.noMini = true; H.scene.add(G);
  const LINE = createFilmLine(G, 0xffffff);
  const el = document.createElement('div'); el.id = 'fin'; el.hidden = true; el.innerHTML = '<i></i><div class="tt"><small></small><b></b><em></em></div><p></p><strong></strong><u></u>'; document.body.append(el);
  const [flash, tt, chips, num, hint] = el.children, [top, big, say] = tt.children;
  const tip = document.createElement('div'); tip.id = 'ctip'; tip.className = 'hud'; tip.hidden = true; document.body.append(tip);

  // ---------- rótulos ----------
  const again = (e, c) => { e.className = ''; void e.offsetWidth; e.className = c; };
  const title = (a, b, c = '') => { top.textContent = a; big.textContent = b; say.textContent = c; again(tt, 'tt on'); }, noTitle = () => { tt.className = 'tt'; };
  const KEYS = H.touch ? '' : '<kbd>Q</kbd><kbd>E</kbd>';
  const chip = (html, red) => { const s = document.createElement('span'); s.innerHTML = html; if (red) s.className = 'r'; chips.append(s); }, wipe = () => { chips.innerHTML = ''; };
  const white = () => again(flash, 'on');

  // ---------- los dos coches ----------
  const C = { r: null, t: 0, dir: 1, v: 0, up: 0, tilt: 0, roll: 0, spin: 0, free: null, hide: false }, W = { x: 0, y: 0, z: 0, h: 0 };
  function cero(dt) {   // por la barra, o suelto (free: posición y rumbo)
    C.t += C.dir * C.v * dt; const q = H.railAt(C.r, C.t), F = C.free;
    Object.assign(W, F || { x: q.x, y: q.h - .25 + C.up, z: q.z, h: Math.atan2(q.dx * C.dir, q.dz * C.dir) });
    H.cast({ ...W, yaw: W.h + C.spin, pitch: F ? F.pitch || 0 : C.tilt - Math.atan(q.dh * C.dir), roll: C.roll, v: C.v, t: C.t, hide: C.hide }, dt);
    if (!C.hide && !F && C.up < .1 && C.v > 8) sparks(W, W.h, 2);
  }
  const sparks = (p, h, n) => { const s = Math.sin(h), c = Math.cos(h); while (n--) H.spawn(Math.random() < .5 ? 0xffe070 : 0xffffff, V(p.x, p.y + .35, p.z), V(-s * 9 + rnd(-4, 4), rnd(1, 6), -c * 9 + rnd(-4, 4)), .4, .15, { g: 22, basic: true }); };
  const burst = (p, n, cs, k = 1) => { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), e = rnd(-.3, 1.2), v = rnd(6, 20) * k; H.spawn(cs[i % cs.length], V(p.x, p.y + 1, p.z), V(Math.cos(a) * Math.cos(e) * v, Math.sin(e) * v, Math.sin(a) * Math.cos(e) * v), rnd(.7, 1.5), rnd(.2, .55), { g: 12, basic: true }); } };
  let drop = 0;   // el jugador cae sobre la barra al entrar en la segunda fase
  function me(dt) {
    const S = H.S(), g = S.grind; if (!g) return; g.t += g.dir * g.spd * dt; if (g.r.closed) g.t = ((g.t % g.r.len) + g.r.len) % g.r.len;
    const q = H.railAt(g.r, g.t), h = Math.atan2(q.dx * g.dir, q.dz * g.dir); g.bal = g.balV = 0; S.yaw = h; S.x = q.x; S.z = q.z; S.y = q.h - .25 + drop; S.vx = Math.sin(h) * g.spd; S.vz = Math.cos(h) * g.spd; S.vy = 0;
    H.hold(h); if (dt && !drop) sparks(S, h, 2);
  }

  // ---------- cámara ----------
  const p0 = new THREE.Vector3(), l0 = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(); let shake = 0, fov = 62;
  function look(p, l, fv) { camera.position.copy(p); if (shake > .01 && !FLAT) camera.position.add(a.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(shake)); camera.lookAt(l); camera.fov = camera.aspect < 1 ? Math.min(95, fv * 1.45) : fv; camera.updateProjectionMatrix(); H.near(.3); }
  // colocada respecto a un coche: f, r, u = metros por delante, a la derecha y por encima
  const by = (o, h, f, r, u, out) => out.set(o.x + Math.sin(h) * f - Math.cos(h) * r, o.y + u, o.z + Math.cos(h) * f + Math.sin(h) * r);
  const P = new THREE.Vector3(), L = new THREE.Vector3();
  const rail = (R, t, r, u, out) => { const q = H.railAt(R, t); return out.set(q.x + q.dz * r, q.h + u, q.z - q.dx * r); };

  // ---------- planos: { d: dura, on(): al entrar, go(u, dt): mueve, cam(u, t) } ----------
  const mark = { x: 0, y: 0, z: 0, h: 0 };
  const ringShot = (R, d, lines) => ({ d,   // desde el cielo: la barra entera se dibuja
    on() { noTitle(); wipe(); G.visible = true; const g = H.S().grind, n = Math.floor(R.len / 3), A = []; for (let i = 0; i <= n; i++) { const q = H.railAt(R, g.t + g.dir * i * 3); A.push([q.x, q.h, q.z]); } LINE.build(A, 4.6);
      const xs = A.map(p => p[0]), zs = A.map(p => p[2]); mark.x = (Math.min(...xs) + Math.max(...xs)) / 2; mark.z = (Math.min(...zs) + Math.max(...zs)) / 2; mark.h = g.t; this.D = Math.max(...zs) - Math.min(...zs); this.wide = Math.max(...xs) - Math.min(...xs); lines.forEach(l => chip(...l)); sfx('ceroMapa'); },
    go(u, dt) { cero(dt); LINE.u.uT.value += dt; LINE.u.uK.value = ease(u * 1.35) * (R.len + 4); if (u > .9) LINE.u.uA.value = (1 - u) * 10; else LINE.u.uA.value = 1; },
    cam(u) { const k = FLAT ? .5 : u, tall = this.D > this.wide * 1.3 && camera.aspect > 1, az = (tall ? Math.PI / 2 : Math.PI) + (k - .5) * .5, D = (tall ? this.D * .95 : this.D * 1.28) * mix(1.12, 1, ease(k)) * (camera.aspect < 1 ? 1.1 : 1), ph = 1.05; P.set(mark.x + Math.sin(az) * Math.cos(ph) * D, 34 + Math.sin(ph) * D, mark.z + Math.cos(az) * Math.cos(ph) * D); look(P, L.set(mark.x - Math.sin(az) * -.09 * D, 34, mark.z + Math.cos(az) * .09 * D), 52); H.near(8); },
    off() { G.visible = false; H.near(.3); } });
  const count = { d: BEAT * 3, count: true,
    on() { noTitle(); wipe(); const g = H.S().grind; C.free = null; C.hide = false; C.up = C.roll = C.spin = 0; C.r = g.r; C.dir = g.dir; C.t = g.t + g.dir * f.gap; C.v = g.spd; me(0); cero(0); this.n = 4; this.h0 = drop; },
    go(u, dt) { if (drop) { drop = Math.max(0, this.h0 * (1 - (u / .32) ** 2)); if (!drop) { burst(H.S(), 26, [0xffffff, 0xffe070, 0xff1f3d], .6); shake = .5; sfx('grindOn', 2, 0); } } me(dt); cero(dt); },
    cam(u, t) { const n = 3 - Math.floor(t / BEAT); if (n < this.n && n > 0) { this.n = n; num.textContent = n; again(num, 'on'); sfx('ceroCuenta', n); }
      const S = H.S(), k = FLAT ? 1 : ease(u); p0.copy(camera.position); camera.getWorldDirection(l0).multiplyScalar(14).add(p0); by(S, S.yaw, mix(3, -6, k), mix(6, 0, k), mix(1.2, 3, k), P); P.lerp(p0, k); L.set(S.x, S.y + 1, S.z).lerp(l0, k); look(P, L, mix(48, fov, k)); } };
  const hit = (a, b, c) => ({ d: 1.9,   // el toque, a cámara lenta y dando la vuelta a los dos
    on() { wipe(); white(); shake = .9; title(a, b, c); sfx('ceroPillado'); const S = H.S(), g = S.grind; C.free = null; C.hide = false; C.up = C.roll = C.spin = 0; if (g) { g.spd = 9; C.r = g.r; C.dir = g.dir; C.t = g.t + g.dir * 4.6; } C.v = 9; me(0); cero(0); burst(W, 60, [0xffffff, 0xff1f3d, 0xffe070]); },
    go(u, dt) { me(dt); cero(dt); if (H.S().grind) sparks(H.S(), H.S().yaw, 3); },
    cam(u) { const S = H.S(), m = { x: (S.x + W.x) / 2, y: (S.y + W.y) / 2, z: (S.z + W.z) / 2 }, z = FLAT ? .4 : u; by(m, W.h, mix(7, -1, z), mix(6, 9.5, z), mix(1, 2.4, z), P); look(P, L.set(m.x, m.y - .3, m.z), mix(52, 42, u)); } });

  // CERO te habla (src/rivals/boss-talk.js): parado en la barra, con la cámara dándole la vuelta despacio. Dura lo que dure la conversación
  const talk = lines => ({ d: 1, talk: true,
    on() { noTitle(); wipe(); C.v = 0; C.up = C.roll = C.spin = C.tilt = 0; C.free = null; cero(0); H.talk(lines); },
    go(u, dt) { cero(dt); },
    cam(u, t) { const a = FLAT ? .5 : .5 + Math.sin(t * .22) * .55, D = camera.aspect < 1 ? 9 : 6.6; by(W, W.h, Math.cos(a) * D, Math.sin(a) * D, 1.5, P); by(W, W.h, 0, 0, camera.aspect < 1 ? .4 : -.1, L); look(P, L, 44); },
    off() { H.hush(); } });

  const INTRO = () => [
    { d: 2.7,   // viene de frente por la barra y te pasa por encima
      on() { const g = H.S().grind; C.r = g.r; C.dir = g.dir; C.t = g.t + g.dir * f.gap; C.v = 34; C.free = null; C.hide = false; C.up = C.roll = C.spin = 0; this.at = C.t + C.dir * 74; cero(0); white(); H.horn(); sfx('ceroLlega'); setTitle = false; },
      go(u, dt) { cero(dt); if (u > .17 && !setTitle) { setTitle = true; title('JEFE FINAL', 'CERO', ''); sfx('ceroTitulo'); shake = .35; } },
      cam(u) { rail(C.r, this.at, 3.1 * C.dir, .9, P); look(P, L.set(W.x, W.y + 1.3, W.z), mix(24, 46, ease(u))); } },
    talk(f.fase ? LINES.cero.dos.slice(1) : LINES.cero.uno),
    { d: 3.4,   // la lección: salta girando, cae en la barra y sale disparado
      on() { noTitle(); C.v = 24; this.t0 = C.t; this.x = 0; this.land = false; chip((KEYS || '') + '<b>SALTA Y VUELVE A CAER EN LA BARRA</b>'); },
      go(u, dt) { const k = clamp((u - .2) / .3, 0, 1); if (k > 0 && !this.jump) { this.jump = true; sfx('ceroSalta'); burst(W, 12, [0xffffff], .5); } C.up = Math.sin(k * Math.PI) * 4.4; C.roll = ease(k) * TAU * (k < 1 ? 1 : 0);
        if (k >= 1 && !this.land) { this.land = true; sfx('ceroCae'); shake = .4; burst(W, 40, [0xffffff, 0xffe070, 0xff1f3d]); chip('<b>¡ACELERÓN!</b>', true); } C.v = this.land ? Math.min(78, C.v + 90 * dt) : 24; this.x += (this.land ? 30 : 24) * dt; cero(dt); },
      cam(u) { const t = this.t0 + C.dir * (this.x + 3); rail(C.r, t, -8.5 * C.dir, mix(1.4, 2.4, u), P); look(P, L.set(W.x, W.y + 1.1 - C.up * .35, W.z), mix(46, 38, u)); } },
    ringShot(f.ring, 3.2, [['<b>ALCÁNZALO ANTES DE ' + f.T + ' S</b>'], ['<b>SI TE CAES, SE ESCAPA</b>', true]]), count];

  const ESCAPE = () => [hit('FASE 1', '¡PILLADO!', ''), talk(LINES.cero.dos),
    { d: 2.1,   // se ríe, salta de la barra y sale volando hacia el norte
      on() { noTitle(); this.up = false; C.v = 16; C.up = 0; sfx('ceroRisa'); },
      go(u, dt) { me(dt * .5); const k = clamp((u - .2) / .8, 0, 1); if (k > 0 && !this.up) { this.up = true; this.p = { ...W }; sfx('ceroDespega'); shake = .8; white(); burst(W, 70, [0xffffff, 0x15151c, 0xff1f3d]); }
        if (this.up) { const e = k * k, h = mix(W.h, 0, Math.min(1, k * .2)); C.free = { x: mix(this.p.x, 0, e * .35), y: this.p.y + 26 * k + 120 * e, z: this.p.z + 30 * k + 190 * e, h, pitch: -.9 * ease(k * 3) }; C.roll = k * TAU * 2; sparks(W, W.h, 5); } cero(dt); },
      cam(u) { const S = H.S(); if (!this.up) { by(W, W.h, 9, 5, 1.6, P); by(W, W.h, 0, -1.6, -.5, L); look(P, L, 44); this.c = P.clone(); } else { by(S, S.yaw, -7, 3.2, 1.6, P); look(P, L.set(W.x, W.y, W.z), mix(60, 13, ease((u - .2) / .68))); } } },
    { d: 3.1,   // cae del cielo sobre La Gran Vuelta
      on() { white(); sfx('ceroPortal'); f.mount(); drop = 16; const g = H.S().grind; C.r = g.r; C.dir = g.dir; C.t = g.t + g.dir * f.gap; C.v = 0; C.up = 0; C.roll = 0; C.free = null; this.at = C.t; this.land = false; const q = H.railAt(C.r, C.t); this.q = { x: q.x, y: q.h - .25, z: q.z, h: Math.atan2(q.dx * C.dir, q.dz * C.dir) }; me(0); this.go(0, 0); },
      go(u, dt) { const q = this.q, k = clamp(u / .4, 0, 1); if (k < 1) { const e = 1 - k * k; C.free = { x: q.x - Math.sin(q.h) * 55 * (1 - k), y: q.y + 75 * e, z: q.z - Math.cos(q.h) * 55 * (1 - k), h: q.h, pitch: .7 * (1 - k) }; C.roll = (1 - k) * TAU * 2; }
        else if (!this.land) { this.land = true; C.free = null; C.roll = 0; C.v = 14; shake = 1.1; white(); sfx('ceroAterriza'); burst(q, 90, [0xffffff, 0xffe070, 0xff1f3d, 0x15151c], 1.2); title('FASE 2', 'LA GRAN VUELTA', ''); }
        if (this.land && u > .68) C.v = Math.min(70, C.v + 60 * dt); cero(dt); },
      cam(u) { rail(C.r, this.at + C.dir * 17, 5.5 * C.dir, .8, P); look(P, L.set(W.x, W.y + 1.2, W.z), mix(56, 42, ease(u * 1.6))); } },
    ringShot(f.ring, 2.8, [['<b>MÁS LARGA Y MÁS RÁPIDA</b>'], ['<b>ALCÁNZALO ANTES DE ' + f.T + ' S</b>', true]]), count];

  // el primer acelerón, contado: le tienes, se encabrita y traga luz, estalla y se va. Los demás salen en marcha
  const ahead = m => { const g = H.S().grind, n = g.r.len; C.t += C.dir * (m - ((((C.t - g.t) * C.dir) % n) + n) % n); };
  const TURBO = () => [
    { d: 1.9,
      on() { const g = H.S().grind; C.r = g.r; C.dir = g.dir; C.t = f.t0; C.free = null; C.hide = false; C.up = C.roll = C.spin = C.tilt = 0; ahead(13); C.v = 11; this.v0 = g.spd; f.v0 = g.spd; g.spd = 12; me(0); cero(0); title('CERO', '¿YA ME TIENES?', ''); sfx('ceroRisa'); },
      go(u, dt) { const k = clamp((u - .4) / .6, 0, 1); if (k > 0 && !this.up) { this.up = true; noTitle(); sfx('ceroCarga', this.d * .6); } C.tilt = -.5 * ease(k * 1.6); C.v = mix(11, 7, k); shake = Math.max(shake, k * .12); me(dt * mix(1, .5, k)); cero(dt); if (k > 0) f.charge(k, W, C.v); },
      cam(u) { const z = FLAT ? .5 : u; by(W, W.h, mix(9.5, 7, z), mix(5.5, 4, z), mix(2.4, 1.1, z), P); by(W, W.h, -2.5 * (1 - z), 0, mix(-.7, 1.2, z), L); look(P, L, mix(52, 42, z)); } },
    { d: 1.9,   // visto desde delante: estalla casi parado, te pasa al lado y se pierde en su túnel de aros
      on() { C.tilt = -.25; this.at = C.t; f.fire(C.t, W); f.fired = true; white(); shake = 1.1; title('CERO', '¡TURBO!', ''); cero(0); },
      go(u, dt) { const k = clamp((u - .2) / .16, 0, 1); C.tilt = -.25 * (1 - k); C.v = mix(9, 135, ease(k)); C.roll = ease((u - .2) / .35) * TAU; me(dt * .5); cero(dt); },
      cam(u) { rail(C.r, this.at + C.dir * 24, 7.5 * C.dir, 2.6, P); look(P, L.set(W.x, W.y + 1.2, W.z), mix(58, 34, ease((u - .35) * 1.8))); } },
    { d: 1,   // y vuelta a tu coche, con él ya lejos
      on() { noTitle(); if (!f.fired) f.fire(C.t, W); else sfx('ceroLejos'); const g = H.S().grind; g.spd = f.v0; C.tilt = C.roll = 0; ahead(f.away); C.v = f.v0 + 12; me(0); cero(0); },
      go(u, dt) { me(dt); cero(dt); },
      cam(u) { const S = H.S(), k = ease(u); p0.copy(camera.position); camera.getWorldDirection(l0).multiplyScalar(14).add(p0); by(S, S.yaw, -13, 3, 6, P).lerp(p0, k); L.set(S.x, S.y + 1, S.z).lerp(l0, k); look(P, L, mix(50, fov, k)); } }];

  const WIN = () => [hit('FASE 2', '¡PILLADO!', ''),
    { d: 3.4,   // pierde el equilibrio, se le rompe el cero y cae
      on() { noTitle(); this.p = { ...W }; this.boom = false; title('CERO', 'UNO.', 'AHORA ERES TÚ EL UNO'); sfx('ceroTiembla'); },
      go(u, dt) { me(dt * .3); const k = clamp((u - .3) / .5, 0, 1), s = Math.cos(this.p.h), c = -Math.sin(this.p.h); C.v = 0; const w = Math.sin(u * 40) * .16 * (1 - k) * Math.min(1, u * 5); C.roll = w + k * 2.6; C.spin = k * 3.4; C.free = { x: this.p.x + s * 9 * k, y: this.p.y + Math.sin(k * 2.4) * 3.6 - 9 * k * k, z: this.p.z + c * 9 * k, h: this.p.h, pitch: k * .8 };
        if (k >= 1 && !this.boom) { this.boom = true; C.hide = true; noTitle(); white(); shake = 1; burst(W, 150, [0xffffff, 0x15151c, 0xffffff, 0xff1f3d], 1.5); sfx('ceroRevienta'); } cero(dt); },
      cam(u) { by(this.p, this.p.h, 6.5, -4.6 + u, mix(1, 3, u), P); look(P, L.set(mix(this.p.x, W.x, .6), mix(this.p.y, W.y, .6) + 1, mix(this.p.z, W.z, .6)), mix(44, 52, u)); } },
    { d: 5.2,   // el héroe: tú, por la barra, con la ciudad celebrándolo
      on() { this.k = 0; this.s = 0; const g = H.S().grind; if (g) g.spd = 24; title('HAS VENCIDO A TODOS', 'LA CIUDAD ES TUYA', ''); el.classList.add('gold'); sfx('ceroVictoria'); me(0); },
      go(u, dt) { me(dt); cero(dt); if ((this.k -= dt) <= 0 && u < .9) { this.k = .24; const S = H.S(), a = S.yaw + rnd(-1.1, 1.1) + (this.s++ % 2 ? Math.PI : 0), d = rnd(26, 60); burst({ x: S.x + Math.sin(a) * d, y: S.y + rnd(8, 26), z: S.z + Math.cos(a) * d }, 34, [[0xffd21f, 0xffffff], [0xff1f3d, 0xffffff], [0x38e8ff, 0xffffff], [0xff5aa0, 0xffd21f]][this.s % 4]); if (this.s % 3 === 0) sfx('smash', 'boom', S.x, S.y + 20, S.z, .4); } },
      cam(u) { const S = H.S(), k = FLAT ? .4 : ease(u); by(S, S.yaw, mix(6, 12, k), mix(-3.4, 1.5, k), mix(.7, 5, k), P); by(S, S.yaw, 0, mix(2, 3.4, k), mix(-.4, -1.6, k), L); look(P, L, mix(50, 46, k)); } },   // siempre por delante y sobre la barra: a los lados hay edificios
    { d: .9, on() { noTitle(); this.p = camera.position.clone(); }, go(u, dt) { me(dt); cero(dt); },
      cam(u) { const S = H.S(), k = ease(u); p0.copy(camera.position); camera.getWorldDirection(l0).multiplyScalar(14).add(p0); const g = S.grind?.spd || 0; this.p.x += Math.sin(S.yaw) * g / 60; this.p.z += Math.cos(S.yaw) * g / 60; P.copy(this.p).lerp(p0, k); L.set(S.x, S.y + 1, S.z).lerp(l0, k); look(P, L, mix(56, fov, k)); } }];
  let setTitle = false;

  // ---------- la película ----------
  let f = null, ya = 0;
  // o: { kind: 'sale' | 'huye' | 'gana' | 'turbo', full, ring, gap, T, mount(), done() }; en 'turbo', también t0 (dónde está él), away (a cuánto queda), charge(k, W, v) y fire(t, W)
  function start(o) {
    stop(); f = { ...o, i: 0, t: 0 }; fov = camera.fov; shake = 0; drop = 0;
    f.shots = o.kind === 'huye' ? ESCAPE() : o.kind === 'gana' ? WIN() : o.kind === 'turbo' ? TURBO() : o.full ? INTRO() : [count];
    clearTimeout(ya); el.hidden = false; void el.offsetWidth; el.className = f.shots.length > 1 ? 'in' : ''; num.className = ''; hint.textContent = H.touch ? 'TOCA PARA SALTAR' : 'ESPACIO: SALTAR'; document.body.classList.add('dinc'); tip.hidden = true;
    H.duck(.55, f.shots.reduce((a, s) => a + s.d, 0)); f.shots[0].on();
  }
  function stop() { if (!f) return; f.shots[f.i]?.off?.(); f = null; drop = C.tilt = 0; C.free = null; C.hide = false; G.visible = false; el.hidden = true; el.className = ''; noTitle(); wipe(); document.body.classList.remove('dinc'); H.near(.3); camera.fov = fov; camera.updateProjectionMatrix(); }
  function skip() {   // a la cuenta atrás; en la victoria, al juego. Lo que cambia el mundo (mount) se hace igual
    if (!f || f.shots[f.i].talk || f.shots.length < 2 || f.shots[f.i].count || f.i === f.shots.length - 1 || f.i === 0 && f.t < .3) return;
    f.shots[f.i].off?.(); if (f.kind === 'huye' && f.i < 3) f.mount(); if (f.kind === 'gana') C.hide = true; f.i = f.shots.length - 1; f.t = 0; f.shots[f.i].on();
  }
  addEventListener('pointerdown', skip);
  function step(dt) {   // la cámara mira lo que ya está dibujado; luego se mueve todo para el fotograma siguiente
    if (!f) return; for (const k in H.pressed) H.pressed[k] = false;
    const s = f.shots[f.i]; s.cam(clamp(f.t / s.d, 0, 1), f.t); H.sky.position.copy(camera.position); shake *= Math.exp(-5 * dt); f.t += dt; el.classList.toggle('cnt', !!s.count); el.classList.toggle('habla', !!s.talk);
    if (f.t < s.d || s.talk && H.talking()) { s.go(Math.min(1, f.t / s.d), dt); return; }
    s.off?.(); if (++f.i < f.shots.length) { f.t = 0; f.shots[f.i].on(); return; }
    const o = f, last = s.count; stop(); o.done();
    if (last) { sfx('ceroCuenta', 0); el.hidden = false; el.className = 'ya'; num.textContent = '¡YA!'; again(num, 'on'); ya = setTimeout(() => { if (!f) { el.hidden = true; el.className = ''; } }, 700); }
  }
  let tipK = '';
  return {
    start, step, stop, skip, get on() { return !!f; }, get t() { return f ? f.t : null; }, get shot() { return f ? f.i : -1; },
    tip(k) {   // en marcha: qué hacer. k: '' · 'salta' · 'vuelve'
      if (k === tipK) return; tipK = k; tip.hidden = !k; if (k) { tip.innerHTML = k === 'salta' ? KEYS + '<b>SALTA Y VUELVE A CAER EN LA BARRA</b>' : '<b>¡VUELVE A LA BARRA!</b>'; tip.className = 'hud' + (k === 'vuelve' ? ' r' : ''); }
    },
    key(e) { if (!f || f.shots[f.i].talk || e.type !== 'keydown' || DRIVE.test(e.code) || e.metaKey || e.ctrlKey) return; e.stopImmediatePropagation(); e.preventDefault(); if (SKIP.test(e.code) && !e.repeat) skip(); },
  };
}
