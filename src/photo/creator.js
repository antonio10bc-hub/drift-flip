// Drift Flip · Modo creador (J): grabar vídeos para TikTok, Reels o YouTube mientras juegas (y desde la repetición).
// - El lienzo del juego mide lo que el vídeo, 1080×1920 (vertical) o 1920×1080 (horizontal), y la ventana enseña ese marco con
//   bandas. Cada píxel del juego son 2×2 del vídeo (render de 540×960 o 960×540), para que no salgan píxeles de dos anchos.
// - Lo que se graba es un segundo lienzo (#crc): el juego, la marca driftflip.fun y, si se quiere, un HUD de vídeo dibujado
//   aquí (el HUD de siempre es HTML y no sale en el vídeo). Lo de alrededor (estado, avisos y panel) es HTML: no se graba.
// - Teclas: INTRO grabar · R / Mayús+R coche · Y / Mayús+Y clima · U color del efecto · Mayús+U qué efecto · I / Mayús+I cantidad
//   · H HUD en el vídeo · J panel. Los coches de la R salen de las listas que marques en el panel.
// - Al salir todo vuelve como estaba: tu coche, la luz de casa y la cantidad normal de efectos.
import { startRec } from './rec.js';
import { FACTORY, CLASES, norm, partName } from '../car/classes.js';
import { clamp } from '../core/math.js';

const FMT = {
  v: { w: 1080, h: 1920, lines: 960, tag: 'vertical', name: 'VERTICAL 9:16' },
  h: { w: 1920, h: 1080, lines: 540, tag: 'horizontal', name: 'HORIZONTAL 16:9' },
};
const STAR = ['berlinetta', 'biturbo', 'gtazul'];   // los tres deportivos de verdad (estrella en el taller)
const CATS = [['mine', 'MIS COCHES'], ['fab', 'DE FÁBRICA'], ...Object.keys(CLASES).map(cl => ['c:' + cl, CLASES[cl].label]), ['star', 'ESTRELLAS'], ['rnd', 'ALEATORIOS']];
const FXS = [['humo', 'HUMO'], ['chispas', 'CHISPAS'], ['llama', 'LLAMAS'], ['estela', 'ESTELA']];
const AMT = [[0, 'NADA'], [.4, 'POCO'], [1, 'NORMAL'], [2, 'MÁS'], [3.5, 'MUCHO']];
const INK = '#111', RED = '#ff1f3d', FONT = "'Dela Gothic One', sans-serif";
const KEYS = [['INTRO', 'GRABAR / PARAR'], ['R', 'SIGUIENTE COCHE'], ['MAYÚS+R', 'COCHE ANTERIOR'], ['Y', 'CLIMA'], ['U', 'COLOR DEL EFECTO'], ['MAYÚS+U', 'ELEGIR EFECTO'],
  ['I', 'MÁS EFECTO'], ['MAYÚS+I', 'MENOS EFECTO'], ['H', 'HUD EN EL VÍDEO'], ['L', 'REPETICIÓN (V: VÍDEO)'], ['J', 'ESTE PANEL']];

export function createCreator({ glCanvas, setOut, AU, CAR, FXK, isRP, replay, filt, filtName, resetLook, loadCar, restoreCar, swapFx, clearKeys, hud }) {
  let ON = false, PANEL = false, fmt = 'v', hudOn = false, shuffle = false, rec = null, recT0 = 0, flash = 0, hiKey = '', hiT = 0, idleT = 0;
  let orig = null, list = [], idx = 0, fxSel = 0;
  const amt = { humo: 2, chispas: 2, llama: 2, estela: 2 };   // índice en AMT (2 = NORMAL)
  const over = {};   // efectos elegidos con U: se quedan al cambiar de coche
  const cats = new Set(['fab']);
  try { const o = JSON.parse(localStorage.getItem('driftflip.creador') || '{}'); if (FMT[o.fmt]) fmt = o.fmt; hudOn = !!o.hud; shuffle = !!o.mix; if (Array.isArray(o.cats) && o.cats.length) { cats.clear(); o.cats.forEach(c => CATS.some(k => k[0] === c) && cats.add(c)); } } catch {}
  const save = () => { try { localStorage.setItem('driftflip.creador', JSON.stringify({ fmt, hud: hudOn, mix: shuffle, cats: [...cats] })); } catch {} };

  // ---- lienzo que se graba (encima del del juego, que sigue dibujando debajo sin verse) ----
  const cv = document.createElement('canvas'); cv.id = 'crc'; cv.hidden = true; glCanvas.after(cv);
  const g = cv.getContext('2d', { alpha: false });
  // ---- estado a un lado (HTML: no sale en el vídeo) ----
  const st = document.createElement('div'); st.id = 'crs'; st.hidden = true; document.body.append(st);
  // ---- panel ----
  const pn = document.createElement('div'); pn.id = 'crp'; pn.hidden = true; document.body.append(pn);

  // ---- coches de la R ----
  const presets = () => { try { return JSON.parse(localStorage.getItem('driftflip.presets') || '[]').map(p => ({ name: String(p.name || '').toUpperCase(), cfg: norm(p.cfg) })); } catch { return []; } };
  function carsOf(c) {
    if (c === 'mine') return presets();
    if (c === 'fab') return FACTORY;
    if (c === 'star') return FACTORY.filter(p => STAR.includes(p.cfg.cuerpo));
    if (c === 'rnd') return Array.from({ length: 12 }, () => ({ name: 'ALEATORIO', rnd: true }));
    const cl = c.slice(2); return [...presets(), ...FACTORY].filter(p => p.cfg.clase === cl);
  }
  function buildList() {
    const seen = new Set([JSON.stringify(orig)]), out = [];
    for (const [c] of CATS) if (cats.has(c)) for (const p of carsOf(c)) {
      if (p.rnd) { out.push({ ...p }); continue; }
      const k = JSON.stringify(p.cfg); if (seen.has(k)) continue; seen.add(k); out.push(p);
    }
    if (shuffle) for (let i = out.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [out[i], out[j]] = [out[j], out[i]]; }
    const cur = list[idx];
    list = [{ name: 'TU COCHE', cfg: orig }, ...out]; idx = Math.max(0, list.indexOf(cur));   // al volver del panel sigue en el coche que llevas si aún está en la lista
  }
  function useCar(d) {
    if (list.length < 2) { note('car'); return; }
    idx = (idx + d + list.length) % list.length;
    const e = list[idx];
    if (e.rnd && !e.cfg) { loadCar(null, true); e.cfg = { ...CAR.cfg }; }   // aleatorio: se sortea la primera vez y se queda (Mayús+R lo vuelve a enseñar)
    loadCar({ ...e.cfg, ...over });
    flash = .55; swapFx(); note('car');
  }

  // ---- efectos del coche: el color se cambia en la config viva (se lee al sacar cada partícula: sin volver a montar el coche) ----
  function fxColor(d) {
    const k = FXS[fxSel][0], v = CAR.peek(k, d);
    CAR.cfg[k] = v; over[k] = v; note('fx');
  }
  function fxAmt(d) {
    const k = FXS[fxSel][0]; amt[k] = clamp(amt[k] + d, 0, AMT.length - 1); FXK[k] = AMT[amt[k]][0]; note('fx');
  }
  const fxLabel = () => { const [k, n] = FXS[fxSel]; return `${n} · ${partName(k, CAR.cfg[k])} · ${AMT[amt[k]][1]}`; };

  // ---- grabar ----
  function toggleRec() {
    if (rec) { rec.stop(false); rec = null; AU.sfx('ui', 'save'); note('rec'); return; }
    if (replay()?.recording) return;
    const r = startRec(cv, { fps: 60, bps: 16e6, AU, tag: FMT[fmt].tag });
    if (typeof r === 'string') { note('rec', r); return; }
    rec = r; recT0 = performance.now(); AU.sfx('ui', 'save'); note('rec');
  }

  // ---- estado ----
  let msg = '';
  function note(k, m = '') { hiKey = k; hiT = 1.6; idleT = 0; msg = m; status(); }
  const mmss = s => `${s / 60 | 0}:${String(s % 60 | 0).padStart(2, '0')}`;
  function status() {
    const e = list[idx], row = (k, a, b) => `<p class="${k === hiKey && hiT > 0 ? 'hi' : ''}"><i>${a}</i><span>${b}</span></p>`;
    st.innerHTML = `<p class="rc${rec ? ' on' : ''}">${rec ? '● REC ' + mmss((performance.now() - recT0) / 1000) : msg || '○ INTRO · GRABAR'}</p>`
      + row('fmt', FMT[fmt].name, hudOn ? 'CON HUD' : 'SIN HUD')
      + row('car', 'R · COCHE', `${e ? e.rnd && !e.cfg ? 'ALEATORIO' : e.name : '—'} <small>${idx + 1}/${list.length}</small>`)
      + row('look', 'Y · CLIMA', filtName())
      + row('fx', 'U · I · EFECTO', fxLabel())
      + row('hud', 'H · HUD', hudOn ? 'SÍ' : 'NO')
      + `<p class="kh">J · PANEL</p>`;
    st.classList.toggle('dim', idleT > 4 && !rec);
  }

  // ---- panel ----
  function renderPanel() {
    const n = (() => { const s = new Set(); let r = 0; for (const [c] of CATS) if (cats.has(c)) for (const p of carsOf(c)) { if (p.rnd) r++; else s.add(JSON.stringify(p.cfg)); } return s.size + r; })();
    pn.innerHTML = `<div><h2>MODO CREADOR</h2><p class="sub">GRABA LO QUE JUEGAS, YA EN FORMATO PARA REDES. LO QUE VES DENTRO DEL MARCO ES LO QUE SALE EN EL VÍDEO.</p>
      <h3>FORMATO</h3><div class="ch">${Object.entries(FMT).map(([k, f]) => `<button data-fmt="${k}" class="${fmt === k ? 'on' : ''}">${f.name}<small>${f.w}×${f.h}</small></button>`).join('')}</div>
      <h3>HUD EN EL VÍDEO</h3><div class="ch"><button data-hud="0" class="${hudOn ? '' : 'on'}">SIN HUD</button><button data-hud="1" class="${hudOn ? 'on' : ''}">CON HUD<small>VELOCIDAD, PUNTOS, COMBO Y TRUCOS</small></button></div>
      <h3>COCHES PARA LA R <small>${n} + TU COCHE</small></h3><div class="ch">${CATS.map(([c, l]) => `<button data-cat="${c}" class="${cats.has(c) ? 'on' : ''}">${l}</button>`).join('')}<button data-mix class="${shuffle ? 'on' : ''}">MEZCLAR</button></div>
      <h3>TECLAS MIENTRAS JUEGAS</h3><div class="ks">${KEYS.map(([k, l]) => `<span><b>${k}</b> ${l}</span>`).join('')}</div>
      <div class="sb"><button data-x>SALIR DEL MODO CREADOR</button><button data-go class="go"><b>J</b> JUGAR Y GRABAR</button></div></div>`;
  }
  pn.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) { if (e.target === pn) closePanel(); return; }
    const d = b.dataset; AU.sfx('ui', 'click');
    if (d.fmt) { fmt = d.fmt; applyFmt(); }
    else if (d.hud) hudOn = d.hud === '1';
    else if (d.cat) { if (cats.has(d.cat)) cats.delete(d.cat); else cats.add(d.cat); }
    else if ('mix' in d) shuffle = !shuffle;
    else if ('x' in d) { exit(); return; }
    else if ('go' in d) { closePanel(); return; }
    save(); renderPanel();
  });
  function openPanel() { PANEL = true; renderPanel(); pn.hidden = false; AU.sfx('ui', 'open'); }
  function closePanel() { PANEL = false; pn.hidden = true; clearKeys(); buildList(); status(); AU.sfx('ui', 'close'); }
  function applyFmt() { const f = FMT[fmt]; cv.width = f.w; cv.height = f.h; setOut(f); document.body.classList.toggle('crv', fmt === 'v'); }

  function enter() {
    ON = true; orig = { ...CAR.cfg }; fxSel = 0; list = []; idx = 0;
    applyFmt(); cv.hidden = false; st.hidden = false; document.body.classList.add('creator');
    buildList(); openPanel(); status();
  }
  function exit() {
    if (rec) { rec.stop(false); rec = null; }
    ON = false; PANEL = false; pn.hidden = true; st.hidden = true; cv.hidden = true; document.body.classList.remove('creator', 'crv');
    setOut(null);
    for (const k in FXK) FXK[k] = 1; for (const k in amt) amt[k] = 2; for (const k in over) delete over[k];
    if (orig) restoreCar(orig); orig = null;
    resetLook(); clearKeys(); AU.sfx('ui', 'close');
  }

  function key(e) {
    if (PANEL) { if (e.code === 'Escape' || e.code === 'KeyJ' || e.code === 'Enter') closePanel(); return true; }   // con el panel abierto no pasa nada más
    const c = e.code, sh = e.shiftKey;
    if (c === 'Enter' || c === 'NumpadEnter') { if (!e.repeat) toggleRec(); return true; }
    if (c === 'KeyR') { useCar(sh ? -1 : 1); return true; }
    if (c === 'KeyY') { filt(sh ? -1 : 1); note('look'); return true; }
    if (c === 'KeyU') { if (sh) { fxSel = (fxSel + 1) % FXS.length; note('fx'); } else fxColor(1); return true; }
    if (c === 'KeyI') { fxAmt(sh ? -1 : 1); return true; }
    if (c === 'KeyH' && !e.repeat) { hudOn = !hudOn; save(); note('hud'); return true; }
    return false;
  }
  function toggle() {
    if (!ON) { enter(); return; }
    if (rec) { note('rec', 'PARA LA GRABACIÓN PRIMERO (INTRO)'); return; }
    if (PANEL) closePanel(); else openPanel();
  }

  // ---- HUD de vídeo y marca, dibujados en el lienzo que se graba ----
  let U = 2;
  function txt(s, x, y, px, fill, al = 'center', o = {}) {
    if (!s) return 0;
    g.save(); g.translate(x, y); if (o.k && o.k !== 1) g.scale(o.k, o.k); if (o.skew) g.transform(1, 0, o.skew, 1, 0, 0);
    g.globalAlpha = o.a ?? 1; g.font = `${px * U}px ${FONT}`; g.textAlign = al; g.textBaseline = o.base || 'top'; g.lineJoin = 'round';
    if (o.sh) { g.fillStyle = o.sh; g.fillText(s, 3 * U, 3 * U); }
    g.lineWidth = (o.sw ?? 4) * U; g.strokeStyle = INK; g.strokeText(s, 0, 0);
    g.fillStyle = fill; g.fillText(s, 0, 0);
    const w = g.measureText(s).width; g.restore(); return w;
  }
  function tag(s, x, y, px) {   // texto blanco sobre una banda de tinta (combo, puntos del truco)
    g.font = `${px * U}px ${FONT}`; const w = g.measureText(s).width, p = 8 * U;
    g.fillStyle = INK; g.fillRect(x - w / 2 - p, y, w + p * 2, px * U + 7 * U);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText(s, x, y + 4 * U);
  }
  function drawHud(W, H, v) {
    const s = hud(), L = v
      ? { m: W * .06, top: H * .085, race: H * .145, drift: H * .21, trick: H * .26, pop: H * .33, cd: H * .42, combo: H * .69 }
      : { m: W * .025, top: H * .045, race: H * .045, drift: H * .14, trick: H * .19, pop: H * .26, cd: H * .4, combo: H * .77 };
    const ws = txt(String(s.spd), L.m, L.top, 34, '#fff', 'left');
    txt('KM/H', L.m + ws + 6 * U, L.top + 19 * U, 12, RED, 'left', { sw: 3 });
    txt('PUNTOS', W - L.m, L.top, 11, RED, 'right', { sw: 3 });
    txt(s.pts, W - L.m, L.top + 15 * U, 24, '#fff', 'right');
    if (s.race) txt(s.race, W / 2, L.race, v ? 16 : 18, '#fff');
    if (s.cd) txt(s.cd, W / 2, L.cd, 90, '#fff', 'center', { sw: 6, sh: RED });
    if (s.drift) txt(s.drift[0], W / 2, L.drift, 22, s.drift[1]);
    if (s.trick) {
      txt(s.trick.t, W / 2, L.trick, 28, s.trick.c, 'center', { a: s.trick.o, k: s.trick.k, skew: -.18, sh: s.trick.c === RED ? INK : RED });
      if (s.trick.s) { g.globalAlpha = s.trick.o; tag(s.trick.s, W / 2, L.trick + 40 * U, 12); g.globalAlpha = 1; }
    }
    if (s.pop) txt(s.pop.t, W / 2, L.pop + s.pop.dy * U, 24, s.pop.c, 'center', { a: s.pop.o, k: s.pop.k, sh: INK });
    if (s.combo) {
      if (s.combo.r) txt(s.combo.r, W / 2, L.combo - 24 * U, 18, '#f2c230', 'center', { skew: -.18 });
      if (s.combo.l) tag(s.combo.l, W / 2, L.combo, 12);
      g.font = `${26 * U}px ${FONT}`; const wn = g.measureText(s.combo.n).width, wm = g.measureText(s.combo.m).width, x0 = W / 2 - (wn + wm + 10 * U) / 2;
      txt(s.combo.n, x0, L.combo + 26 * U, 26, '#fff', 'left'); txt(s.combo.m, x0 + wn + 10 * U, L.combo + 26 * U, 26, RED, 'left');
    }
  }
  function mark(W, H, v) {
    if (v) txt('driftflip.fun', W * .06, H * .085 + (hudOn ? 48 * U : 0), 15, '#fff', 'left', { a: .9, sw: 4 });
    else txt('driftflip.fun', W * .975, H * .955, 15, '#fff', 'right', { a: .9, sw: 4, base: 'bottom' });
  }
  let stT = 0;
  function compose(dt) {
    if (!ON) return;
    const W = cv.width, H = cv.height, v = fmt === 'v'; U = Math.min(W, H) / 540;
    g.drawImage(glCanvas, 0, 0, W, H);
    if (hudOn && !isRP()) drawHud(W, H, v);
    mark(W, H, v);
    if (flash > 0) { g.fillStyle = `rgba(255,255,255,${Math.min(1, flash).toFixed(3)})`; g.fillRect(0, 0, W, H); flash -= dt * 4; }
    hiT -= dt; idleT += dt; stT -= dt;
    if (stT <= 0) { stT = .25; status(); }
  }

  return {
    get on() { return ON; }, get paused() { return ON && PANEL; }, get rec() { return !!rec; },
    get canvas() { return cv; }, get tag() { return FMT[fmt].tag; },
    toggle, key, compose, exit,
    mine() { if (!ON) return; orig = { ...CAR.cfg }; if (list[0]) { list[0].cfg = orig; idx = 0; } },
  };
}
