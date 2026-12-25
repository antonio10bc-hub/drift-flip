// Drift Flip · la medalla se enseña a lo grande (DISENO.md §18.12): aparece como holograma, se vuelve maciza de un destello, luce con su nombre y vuela hasta su hueco.
// La usan la meta (src/race/race-hud.js, a la tarjeta de resultado) y el globo al volver (src/menu/world-select.js, al icono del gran premio o de la copa).
import * as THREE from 'three';
import { TAU, clamp, rnd } from '../core/math.js';

const N = 24, FW = 260, FH = 340, SOLID = 1.15, HOLD = 3, FLY = .65, END = .9, QUICK = 2.2;   // fotogramas por vuelta y su tamaño · segundos: maciza, echa a volar, vuelo y chispas del final · cuántas veces más rápido va la de una medalla repetida
const COL = [null,
  { kana: '金メダル', name: 'MEDALLA DE ORO', css: '#f2c230', hi: '#fff0a8', c: 0xf2c230, l: 0xffe680, d: 0xc8901a },
  { kana: '銀メダル', name: 'MEDALLA DE PLATA', css: '#c8ccd8', hi: '#ffffff', c: 0xc8ccd8, l: 0xf4f6ff, d: 0x8a90a4 },
  { kana: '銅メダル', name: 'MEDALLA DE BRONCE', css: '#e0904c', hi: '#ffd0a0', c: 0xd08a4a, l: 0xf0b078, d: 0x95572a }];
const STAR = ['....#....', '....#....', '...###...', '#########', '.#######.', '..#####..', '..#####..', '.###.###.', '.#.....#.'];
const out3 = k => 1 - (1 - k) ** 3, INK = '#111';

export function createMedalShow({ snapObj, part, sfx }) {
  const still = matchMedia('(prefers-reduced-motion: reduce)'), made = {};
  const el = document.createElement('div'); el.className = 'mshow'; el.innerHTML = '<canvas></canvas><div class="tx"><small></small><b></b><p></p></div>';
  const cv = el.firstChild, x = cv.getContext('2d'), tx = el.lastChild, tmp = Object.assign(document.createElement('canvas'), { width: FW, height: FH }), tc = tmp.getContext('2d');
  let cur = null, raf = 0, dots = [];

  // la medalla en vóxeles, como el trofeo de la tarjeta: disco con canto, estrella en las dos caras y cinta roja y blanca
  function model(C) {
    const g = new THREE.Group(), spin = new THREE.Group(); g.add(spin); const S = .2, at = (r, y) => 2 * Math.sqrt(Math.max(0, r * r - y * y));
    for (let y = -1.5; y < 1.6; y += S) {
      part(spin, at(1.62, y), S, .44, C.d, 0, y, 0, false); part(spin, at(1.5, y), S, .56, C.c, 0, y, 0, false);
      if (Math.abs(y) < 1.15) part(spin, at(1.18, y), S, .6, C.d, 0, y, 0, false);
      if (Math.abs(y) < 1.0) part(spin, at(1.06, y), S, .64, C.c, 0, y, 0, false);
    }
    STAR.forEach((row, j) => [...row].forEach((c, i) => { if (c === '#') part(spin, S, S, .84, C.l, (i - 4) * S, (4 - j) * S, 0, false); }));
    part(spin, .9, .3, .4, C.d, 0, 1.78, 0, false); part(spin, .6, .3, .3, C.l, 0, 1.98, 0, false);
    for (const s of [1, -1]) for (const [w, z, c] of [[.78, .12, 0xd01830], [.3, .16, 0xf8f4f0]]) part(spin, w, 2.1, z, c, s * .56, 2.86, s * .09, false).rotation.z = -s * .5;
    return { g, spin };
  }
  function prep(m) { return made[m] ||= { ...model(COL[m]), at: [] }; }   // se dibuja a trozos (unos pocos fotogramas cada vez) para que no haya tirón en la meta
  function more(M, n = 2) {
    while (n-- > 0 && M.at.length < N) {
      const f = M.at.length, src = snapObj(M.g, { clear: true, raw: true, px: [FW, FH], dir: new THREE.Vector3(0, .1, 1).normalize(), k: .86, pose: () => { M.spin.rotation.y = f / N * TAU; } });
      M.spin.rotation.y = 0;   // el encuadre se mide siempre de frente
      const c = Object.assign(document.createElement('canvas'), { width: FW, height: FH }), k = c.getContext('2d');
      k.drawImage(src, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = INK; k.fillRect(0, 0, FW, FH);   // contorno de tinta: la silueta corrida en ocho direcciones
      const sil = Object.assign(document.createElement('canvas'), { width: FW, height: FH }); sil.getContext('2d').drawImage(c, 0, 0);
      k.globalCompositeOperation = 'source-over'; for (let a = 0; a < 8; a++) k.drawImage(sil, Math.cos(a / 8 * TAU) * 6, Math.sin(a / 8 * TAU) * 6);
      k.drawImage(src, 0, 0); M.at.push(c);
    }
    return M.at.length === N;
  }

  const spark = (px, py, vx, vy, life, s, c, g = 500) => { if (dots.length < 420) dots.push({ x: px, y: py, vx, vy, t: life, life, s, c, g }); };
  function burst(px, py, n, v, C) { for (let k = 0; k < n; k++) { const a = rnd(0, TAU), u = rnd(.25, 1) * v; spark(px, py, Math.cos(a) * u, Math.sin(a) * u - v * .25, rnd(.5, 1.1), rnd(5, 12), [C.css, C.hi, '#fff', '#ff1f3d'][k % 4]); } }
  function medal(M, C, f, t, h, rev) {   // un fotograma con su parte de holograma: h de 0 (maciza) a 1 (luz), rev hasta qué altura ha salido
    tc.globalCompositeOperation = 'source-over'; tc.globalAlpha = 1; tc.clearRect(0, 0, FW, FH); tc.drawImage(M.at[((Math.round(f) % N) + N) % N], 0, 0);
    tc.globalCompositeOperation = 'source-atop';
    if (h > 0) { tc.globalAlpha = h * .7; tc.fillStyle = C.css; tc.fillRect(0, 0, FW, FH); }
    tc.globalAlpha = .1 + h * .5; tc.fillStyle = h > 0 ? '#fff' : C.hi; for (let y = (t * 60) % 12 - 12; y < FH; y += 12) tc.fillRect(0, y, FW, 3);
    if (!h) { const k = ((t - SOLID) % 1.3) / .55; if (k < 1) { tc.globalAlpha = .55; tc.fillStyle = '#fff'; const X = -120 + k * (FW + 240); tc.beginPath(); tc.moveTo(X, 0); tc.lineTo(X + 44, 0); tc.lineTo(X - 56, FH); tc.lineTo(X - 100, FH); tc.fill(); } }   // brillo que la cruza
    tc.globalCompositeOperation = 'source-over'; tc.globalAlpha = 1;
    if (rev < 1) { const y = FH * (1 - rev); tc.clearRect(0, 0, FW, y); tc.globalCompositeOperation = 'source-atop'; tc.fillStyle = '#fff'; tc.fillRect(0, y, FW, 7); tc.globalCompositeOperation = 'source-over'; }
  }

  function frame(now) {
    raf = 0; const c = cur; if (!c) return; raf = requestAnimationFrame(frame);
    if (!more(c.M, 3)) return;
    const dt = Math.min(.05, c.last ? (now - c.last) / 1000 : 0), { C, M } = c; c.last = now; c.t += dt * c.sp; const t = c.t;
    const W = innerWidth, H = innerHeight; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const s = Math.min(H * .5, W * .84, 430), cx = W / 2, cy = H * (W < H ? .36 : .4), fly = clamp((t - HOLD) / FLY, 0, 1), base = cy + s * .5, on = clamp(t / .3, 0, 1) * (1 - clamp((t - HOLD) / .25, 0, 1));
    x.clearRect(0, 0, W, H); tx.style.top = base + 6 + 'px';
    if (c.dim && t < HOLD + FLY) { x.globalAlpha = c.dim * Math.min(1, t / .3) * (1 - fly * .7); x.fillStyle = INK; x.fillRect(0, 0, W, H); }
    if (on > 0) {
      const R = s * (.4 + .32 * out3(clamp((t - SOLID) / .35, 0, 1)));   // rayos de corte duro: se abren cuando la medalla se vuelve maciza
      if (t > SOLID) for (let k = 0; k < 14; k++) { const a = k / 14 * TAU + t * .35, L = R * (k % 2 ? 1 : .82), w = .11; x.globalAlpha = on * .8; x.fillStyle = k % 2 ? C.css : '#fff'; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a - w) * L, cy + Math.sin(a - w) * L); x.lineTo(cx + Math.cos(a + w) * L, cy + Math.sin(a + w) * L); x.fill(); }
      x.fillStyle = C.css; const top = cy - s * .5, k0 = 1 - out3(clamp(t / .8, 0, 1));   // el haz del proyector, en franjas, y su plato
      for (let y = base; y > top + (base - top) * k0; y -= 9) { const w = s * (.1 + .32 * (base - y) / s); x.globalAlpha = on * (t < SOLID ? .4 : .16) * (Math.sin(y * .3 + t * 20) > 0 ? 1 : .6); x.fillRect(cx - w, y, w * 2, 4); }
      for (let k = 0; k < 20; k++) { const a = k / 20 * TAU + t * (k % 2 ? 1.2 : -.9), r = s * (k % 2 ? .3 : .22); x.globalAlpha = on; x.fillStyle = k % 2 ? C.css : '#fff'; x.fillRect(Math.round(cx + Math.cos(a) * r) - 5, Math.round(base + Math.sin(a) * r * .2) - 3, 10, 6); }
    }
    if (t >= SOLID && !c.solid) { c.solid = true; burst(cx, cy, 90, s * 2, C); tx.classList.add('on'); sfx('medal', c.medal); }
    if (c.solid && t < HOLD) for (let k = 0; k < 2; k++) if (Math.random() < dt * 34) spark(rnd(0, W), -12, rnd(-40, 40), rnd(60, 200), 2.6, rnd(6, 12), [C.css, C.hi, '#fff'][Math.random() * 3 | 0], 130);   // confeti de su color
    if (t >= HOLD && !c.flown) { c.flown = true; tx.classList.remove('on'); tx.classList.add('off'); sfx('ui', 'go'); c.onFly?.(); }
    if (fly < 1) {
      const u = clamp(t / 1.9, 0, 1), h = t < SOLID - .12 ? 1 : 0, turn = 3 * N * (1 - (1 - u) ** 2.4);
      let px = cx, py = cy + Math.sin(t * 2.4) * 4, k = s / FH * (t < SOLID ? 1 : 1 + .16 * (1 - out3(clamp((t - SOLID) / .3, 0, 1)))), f = turn + (u === 1 ? Math.sin((t - 1.9) * 2.2) * 1.6 : 0);
      if (fly) {
        const r = c.to?.()?.getBoundingClientRect(), e = fly * fly * (3 - 2 * fly), tx1 = r?.width ? r.left + r.width / 2 : cx, ty1 = r?.width ? r.top + r.height / 2 : cy, k1 = (r?.height || 40) / FH;
        const qx = (cx + tx1) / 2, qy = Math.min(cy, ty1) - s * .3, i = 1 - e; px = i * i * cx + 2 * i * e * qx + e * e * tx1; py = i * i * cy + 2 * i * e * qy + e * e * ty1; k += (k1 - k) * e; f = e * N * 2; c.x = px; c.y = py;
        for (let j = 0; j < 3; j++) spark(px + rnd(-.3, .3) * FW * k, py + rnd(-.3, .3) * FH * k, rnd(-40, 40), rnd(-40, 40), rnd(.25, .5), rnd(4, 10), j ? C.css : '#fff', 120);
      }
      medal(M, C, f, t, h, clamp(t / .8, 0, 1)); const w = FW * k, hh = FH * k, g = h && Math.sin(t * 47) > .2 ? rnd(4, 14) : 0;
      if (h) { x.globalAlpha = .35; x.drawImage(tmp, px - w / 2 - 8 - g, py - hh / 2, w, hh); x.drawImage(tmp, px - w / 2 + 8 + g, py - hh / 2, w, hh); }   // la imagen tiembla hasta fijarse
      x.globalAlpha = h ? .72 + .28 * Math.sin(t * 60) : 1; x.drawImage(tmp, px - w / 2, py - hh / 2, w, hh);
      if (c.solid && t < SOLID + .12) { x.globalAlpha = .8 * (1 - (t - SOLID) / .12); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); }
    } else {
      if (!c.landed) { c.landed = true; burst(c.x, c.y, 46, 420, C); sfx('ui', 'part'); sfx('sitio', 7); c.onLand?.(); }
      const k = (t - HOLD - FLY) / .4; if (k < 1) { x.lineWidth = 8 * (1 - k); x.strokeStyle = C.css; x.globalAlpha = 1; for (const q of [1, .6]) { const r = 20 + 90 * out3(k) * q; x.strokeRect(c.x - r, c.y - r, r * 2, r * 2); } }
    }
    x.globalAlpha = 1; for (let i = dots.length - 1; i >= 0; i--) { const p = dots[i]; p.t -= dt; if (p.t <= 0) { dots[i] = dots[dots.length - 1]; dots.pop(); continue; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; const z = p.s * Math.min(1, p.t / p.life * 2); x.fillStyle = p.c; x.fillRect(Math.round(p.x - z / 2), Math.round(p.y - z / 2), z, z); }
    if (t > HOLD + FLY + END) stop();
  }
  function stop() { const c = cur; cur = null; if (raf) cancelAnimationFrame(raf); raf = 0; dots = []; el.remove(); if (c) c.onEnd?.(); }

  return {
    get on() { return !!cur; }, get still() { return still.matches; }, get t() { return cur ? cur.t : -1; },
    prep: m => { const M = prep(m); let k = 0; const go = () => { if (!more(M, 1) && ++k < 99) requestAnimationFrame(go); }; if (!still.matches) requestAnimationFrame(go); },
    // quick: la corta, para una medalla que ya tenías · name y kana: otro título (un logro del mundo) · host: dónde se cuelga · to(): el hueco (elemento) al que vuela · dim: cuánto oscurece lo de detrás · onFly: al echar a volar · onLand: al encajar · onEnd: al acabar o si se corta antes
    show({ medal: m, name, kana, quick, sub, host, to, dim = 0, onFly, onLand, onEnd }) {
      stop(); const C = COL[m]; cur = { medal: m, C, M: prep(m), t: 0, sp: quick ? QUICK : 1, last: 0, to, dim, onFly, onLand, onEnd };
      tx.className = 'tx'; tx.style.setProperty('--c', C.css); [kana || C.kana, name || C.name, sub].forEach((s, i) => { tx.children[i].textContent = s; }); x.clearRect(0, 0, cv.width, cv.height); host.append(el); sfx('sitio', 2); raf = requestAnimationFrame(frame);
    },
    skip() { if (cur && cur.t < HOLD) { if (cur.t < SOLID) cur.solid = true; cur.t = HOLD; } },   // directa a su hueco
    stop,
  };
}
