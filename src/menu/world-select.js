// Drift Flip · mapa del mundo: tarjetas de cada sitio, modos de carrera y viaje al elegir (el globo está en src/menu/selector.js).
import { stage } from '../start/loading.js';
import * as THREE from 'three';
import { makeCar } from '../car/car.js';
import { CLASES, CLS_TAG } from '../car/classes.js';
import { medalTimes } from '../race/racers.js';
import { CIRCUIT_BY_ID, TRACK } from '../race/circuits.js';
import { makeSelector, ISLANDS } from './selector.js';
import { bake } from '../core/bake.js';
import { isFirst } from '../start/primera.js';
import { icon } from '../hud/icons.js';
import { $ } from '../core/dom.js';
import { K, pressed, RACE, LIVE } from '../game/state.js';

export async function createWorldSelect({
  mapEl, start, RAND, GLOBE_P, RND, scene, camera, grad, BOX, glow, part, sky, setLook, CAR, snapCar, snapObj, AU, zoneMsg, fmtT, MMA, CLSCAR, enterRace,
  ordinal, MEDAL, MEDAL_C, enterCity, fitStart, MSHOW, LATE,
}) {
  // ================= MAPA DEL MUNDO (src/menu/selector.js): al empezar y con Z, globo voxel con un diorama de cada mapa para elegir dónde conducir =================
  const selEl = $('sel'), selFl = $('selfl');
  await stage(.8, RAND);
  const SEL = makeSelector({ scene, camera, part, bake, BOX, glow, sky, grad, GLOBE: await GLOBE_P });
  try { const m = localStorage.getItem('driftflip.mundo'); if (CIRCUIT_BY_ID[m]) LIVE.MAP_ID = m; } catch (e) {}
  LIVE.FIRST = isFirst();
  const INI_MOD = LIVE.FIRST ? import('../start/inicio.js') : null;
  // coche de cada clase para su tarjeta: el que llevas si es de esa clase, si no el último que montaste de ella (el mismo que te pondrá la copa)
  const clsThumbs = {};
  function clsThumb(cl) { const cfg = CAR.cfg.clase === cl ? CAR.cfg : CLSCAR[cl] || { clase: cl, ...CLASES[cl].base }, k = JSON.stringify(cfg); return clsThumbs[k] ??= snapCar(cfg, { clear: true, dir: CUP_DIR, k: .66, frames: CUP_N, pose: cupPose }); }
  // tarjetas de copa: 10 fotogramas en marcha (vuelta entera de rueda, la carrocería cabecea y bota dos veces); quieto se ve el primero
  const CUP_N = 10;
  // trofeo del gran premio en vóxeles: tira de 16 fotogramas dando una vuelta entera (la tarjeta lo hace girar)
  const TRO_N = 16;
  let troUrl = null;
  function trophyThumb() {
    if (troUrl) return troUrl;
    const g = new THREE.Group(), spin = new THREE.Group(); g.add(spin);
    const GO = 0xf2c230, GD = 0xc8901a, GL = 0xffe680, WD = 0x3a2a24, ST = 0xe8e8f0;
    part(spin, 2.2, .5, 2.2, WD, 0, .25, 0); part(spin, 1.8, .5, 1.8, 0x5a3e30, 0, .75, 0); part(spin, 1.2, .14, .06, GL, 0, .62, 1.12, false);   // peana con placa
    part(spin, .9, .3, .9, GD, 0, 1.15, 0); part(spin, .4, .9, .4, GO, 0, 1.75, 0); part(spin, .8, .2, .8, GD, 0, 2.25, 0);   // pie
    part(spin, 1.3, .3, 1.3, GO, 0, 2.5, 0); part(spin, 1.8, .7, 1.8, GO, 0, 2.95, 0); part(spin, 2.2, .7, 2.2, GO, 0, 3.6, 0); part(spin, 2.4, .2, 2.4, GL, 0, 4.0, 0);   // copa
    part(spin, 1.9, .14, 1.9, GD, 0, 4.06, 0, false);   // hueco de la copa
    for (const sx of [1, -1]) { part(spin, .3, .25, .3, GO, sx * 1.3, 3.75, 0); part(spin, .3, .9, .3, GO, sx * 1.5, 3.35, 0); part(spin, .3, .25, .3, GO, sx * 1.3, 2.95, 0); }   // asas
    part(spin, .26, 1.0, .26, GL, -.6, 3.3, 1.12, false);   // brillo
    part(spin, .5, .5, .14, ST, 0, 3.3, 1.12, false); part(spin, .16, .16, .16, ST, 0, 4.6, 0);   // estrella del frente y chispa arriba
    troUrl = snapObj(g, { clear: true, dir: new THREE.Vector3(.15, .35, 1).normalize(), k: .62, frames: TRO_N, pose: (_, f, N) => { spin.rotation.y = f / N * Math.PI * 2; } });
    return troUrl;
  }
  function cupPose(c, f, N) { const a = f / N * Math.PI * 2; for (const w of c.wheels) w.sp.rotation.x = -a; c.body.position.y = Math.abs(Math.sin(a)) * .035; c.body.rotation.x = Math.sin(a * 2) * .012; c.tilt.rotation.z = .02; }
  const CUP_DIR = new THREE.Vector3(-7.5, 2.2, 5.2).normalize();   // tres cuartos delantero, casi de lado: el coche mira a la derecha, como saliendo de su casilla
  SEL.card = (I, i, nope) => {
    const c = selEl.querySelector('.card'); c.classList.toggle('lock', !I.play);
    c.querySelector('.kana').textContent = I.kana; c.querySelector('h2').textContent = I.name; c.querySelector('.desc').textContent = I.desc; c.querySelector('.stats').textContent = I.stats + (CIRCUIT_BY_ID[I.id] ? (RACE.rec[I.id]?.medal ? ' · MEDALLA DE ' + MEDAL[RACE.rec[I.id].medal] : ' · ORO EN ' + fmtT(medalTimes(TRACK[I.id])[0])) : '');
    {   // cartel del récord en el cielo del globo
      const r = RACE.rec[I.id] || {}, cups = Object.keys(CLASES).map(cl => RACE.rec[I.id + '|' + cl]?.medal).filter(Boolean);
      const cupTxt = cups.length ? ' · COPAS ' + cups.length + '/' + Object.keys(CLASES).length : '';   // medallas de las copas de clase
      const sg = !CIRCUIT_BY_ID[I.id] ? { top: 'PASEO LIBRE', big: 'BARRIOS ' + LATE.BARRIOS.count + '/' + LIVE.ZONES.length, sub: 'JEFES VENCIDOS ' + (LIVE.RIV?.count() ?? 0) + '/' + (LIVE.RIV?.total ?? 16), col: '#f2c230' }
        : r.medal ? { top: 'MEDALLA DE ' + MEDAL[r.medal], big: fmtT(r.total), sub: (r.place ? ordinal(r.place) + ' PUESTO' : '') + (r.lap != null ? ' · VUELTA ' + fmtT(r.lap) : ''), col: MEDAL_C[r.medal] }
        : r.total != null ? { top: 'SIN MEDALLA', big: fmtT(r.total), sub: 'ORO EN ' + fmtT(medalTimes(TRACK[I.id])[0]), col: '#8a8aa0' }
        : { top: 'SIN CORRER', big: 'A ESTRENAR', sub: 'ORO EN ' + fmtT(medalTimes(TRACK[I.id])[0]), col: '#0f0f1b' };
      if (CIRCUIT_BY_ID[I.id]) sg.sub += cupTxt; SEL.setSign(LIVE.FIRST ? null : sg);
    }
    optEl.hidden = true; selEl.classList.remove('opt', 'p4');   // cambiar de sitio cierra sus modos
    optHint.textContent = CIRCUIT_BY_ID[I.id] ? 'ENTRAR' : 'JUGAR'; keyHint.textContent = 'GIRAR';
    c.querySelector('[data-s=go]').textContent = !I.play ? 'PRÓXIMAMENTE' : CIRCUIT_BY_ID[I.id] ? 'ENTRAR' : !LIVE.selFirst && I.id === LIVE.MAP_ID ? 'SEGUIR AQUÍ' : 'JUGAR';
    fitSel();
    fillWorld();
    selEl.querySelector('.dots').className = 'dots'; selEl.querySelector('.dots').innerHTML = SELI.map((_, k) => `<i${k === i ? ' class="on"' : ''}></i>`).join('');
    if (nope) { c.classList.remove('nope'); void c.offsetWidth; c.classList.add('nope'); AU.sfx('ui', 'no'); } else { const n = SELI.length, d = (i - selPrev + n) % n; AU.sfx('tick', 'move', d && d <= n / 2 ? 1 : -1); }
    selPrev = i;
  };
  let selPrev = 0;   // sitio anterior del globo: la muesca suena más aguda hacia delante y más grave hacia atrás
  SEL.onHover = () => AU.sfx('tick', 'hover'); SEL.onGo = () => { AU.sfx('ui', 'go'); AU.sfx('dive'); };
  const SELI = ISLANDS.map((_, k) => k);
  // el nombre y la kana del póster se encogen hasta caber en una línea (el póster se estrecha con la ventana y los nombres largos no caben)
  // cuántos oros de gran premio llevas del mundo (arriba, bajo el título): es la meta de todo el globo
  const WORLD = ISLANDS.filter(I => CIRCUIT_BY_ID[I.id]), wpEl = selEl.querySelector('.wp'), MODOS = ['', ...Object.keys(CLASES)], recOf = (id, cls) => RACE.rec[cls ? id + '|' + cls : id] || {};
  const golds = () => WORLD.filter(I => recOf(I.id).medal === 1).length, isFull = id => MODOS.every(c => recOf(id, c).medal);
  function fillWorld(n = golds()) { wpEl.hidden = LIVE.FIRST; wpEl.classList.toggle('full', n === WORLD.length); wpEl.innerHTML = icon('medal-1') + `<b>ORO ${n}/${WORLD.length}</b><span>${WORLD.map((_, k) => `<i${k < n ? ' class="on"' : ''}></i>`).join('')}</span>`; }
  // el siguiente circuito al acabar uno: el primero que venga, hacia el este, sin oro en la misma modalidad (y si no queda ninguno, el de al lado)
  function nextCircuit() { const n = WORLD.length, i = WORLD.findIndex(I => I.id === RACE.id), L = WORLD.map((_, k) => WORLD[(i + 1 + k) % n]); return L.find(I => I.id !== RACE.id && recOf(I.id, RACE.cls).medal !== 1) || L[0]; }
  function goNext() { AU.sfx('ui', 'go'); selPick(nextCircuit().id, RACE.cls); }
  function fitSel() {
    if (selEl.hidden) return;
    for (const el of selEl.querySelectorAll('.card .kana, .card h2')) {
      el.style.fontSize = '';
      const cw = el.clientWidth, sw = el.scrollWidth;
      if (cw > 0 && sw > cw + 1) {
        let f = Math.max(14, Math.floor(parseFloat(getComputedStyle(el).fontSize) * (cw / sw)));
        el.style.fontSize = f + 'px';
        while (f > 14 && el.scrollWidth > el.clientWidth + 1) { f -= 2; el.style.fontSize = f + 'px'; }
      }
    }
  }
  addEventListener('resize', fitSel);
  // ---- ENTRAR en un circuito: un poco de zoom y de la isla salen 6 líneas, cada una a una tarjeta de modo:
  // el gran premio (tu coche) y la copa de cada clase. Tarjeta = coche renderizado que se sale de su casilla (idle; acelera al señalarla), nombre, récord e icono de medalla
  const optEl = $('selopt'), optBox = optEl.querySelector('.oc'), optHint = selEl.querySelector('.hint .ek'), keyHint = selEl.querySelector('.hint .tk2');
  let optSel = 0;
  const CLS_ACC = { deportivo: 0xff8a30, truck: 0xe0483a, clasico: 0xf2d27a, rarezas: 0xff4ac0 };   // color del holograma de cada islita
  function optCard(cls, name, sub, rec, img, tro) { const m = rec.medal; return `<button data-opt="${cls}"><s class="sp"></s><s class="fx"></s><u class="car${tro ? ' tro' : ''}"><img alt="" src="${img}"></u><span><b>${name}</b><small>${sub}</small></span>${m ? icon('medal-' + m, 'md') : '<i class="md no"></i>'}</button>`; }
  function openOpt(I) {
    const def = CIRCUIT_BY_ID[I.id]; if (!def) return false;
    const g = RACE.rec[I.id] || {}, best = r => r.total != null ? 'MEJOR ' + fmtT(r.total) : null;
    optBox.innerHTML = optCard('', 'GRAN PREMIO', best(g) || 'TU COCHE · ORO EN ' + fmtT(medalTimes(TRACK[I.id])[0]), g, trophyThumb(), true)
      + Object.keys(CLASES).map(cl => { const r = RACE.rec[I.id + '|' + cl] || {}; return optCard(cl, CLASES[cl].label, 'COPA · ' + (best(r) || CLS_TAG[cl]), r, clsThumb(cl)); }).join('');
    SEL.opt = true; SEL.setSign(null);
    SEL.setIslets(Object.keys(CLASES).map(cl => ({ obj: makeCar(part, { cfg: CAR.cfg.clase === cl ? CAR.cfg : CLSCAR[cl] || { clase: cl, ...CLASES[cl].base }, persist: false }).car, acc: CLS_ACC[cl] || 0xffffff })));
    optEl.classList.remove('in', 'out'); optEl.hidden = false; selEl.classList.add('opt', 'p4');
    selEl.querySelector('[data-s=go]').textContent = 'JUGAR'; optHint.textContent = 'JUGAR'; keyHint.textContent = 'ELEGIR'; optSel = 0; optHl(0); layoutOpt(); void optEl.offsetWidth; optEl.classList.add('in'); AU.sfx('ui', 'open');
    return true;
  }
  function closeOpt() { selEl.classList.remove('p4'); SEL.select(SEL.index); AU.sfx('ui', 'back'); }   // vuelve al póster del sitio (y su cartel); quita las islitas
  function optDots() {   // abajo, un icono por modo con su medalla: se ve de un vistazo qué copas faltan, y se pueden tocar
    const d = selEl.querySelector('.dots'); d.className = 'dots md5';
    d.innerHTML = [...optBox.children].map((b, k) => { const m = b.querySelector('.md'); return `<button data-o="${k}" class="${k === optSel ? 'on' : ''}" aria-label="${b.querySelector('b').textContent}">${m.classList.contains('no') ? '<i></i>' : m.outerHTML.replace(/class="[^"]*"/, 'class="ic"')}</button>`; }).join('');
  }
  function fitOpt() {   // el nombre del modo se encoge hasta caber entero
    const b = optBox.children[optSel]?.querySelector('b'); if (!b) return; b.style.fontSize = '';
    for (let f = parseFloat(getComputedStyle(b).fontSize); f > 11 && b.scrollWidth > b.clientWidth + 1; f--) b.style.fontSize = f + 'px';
  }
  function optHl(k) { if (k !== optSel) { const n = optBox.children.length; AU.sfx('tick', 'move', (k - optSel + n) % n <= n / 2 ? 1 : -1); } optSel = k; SEL.optHl = k; [...optBox.children].forEach((b, j) => b.classList.toggle('hl', j === k)); optDots(); optW = 0; }
  function optGo(k) { const b = optBox.children[k]; if (!b) return; optEl.classList.add('out'); selEl.classList.remove('p4'); SEL.confirm(b.dataset.opt || null); }
  let optW = 0;
  function layoutOpt() {   // ficha en el póster: solo la del modo señalado, grande, encima de los botones (◀ ▶ cambian de modo); las islitas del cielo señalan cuál
    const row = selEl.querySelector('.card .row').getBoundingClientRect(), f = n => n.toFixed(1);
    for (const b of optBox.children) b.style.cssText = `left:${f(row.left + 6)}px;top:${f(row.top - b.offsetHeight - 26)}px;width:${f(row.width - 10)}px;--dx:-40px`;
    if (optW !== row.width) { optW = row.width; optBox.classList.toggle('nar', row.width < 330); fitOpt(); }
  }
  optBox.addEventListener('pointerover', e => { const b = e.target.closest('[data-opt]'); if (b) optHl([...optBox.children].indexOf(b)); });
  optBox.addEventListener('click', e => { const b = e.target.closest('[data-opt]'); if (!b) return; e.stopPropagation(); b.blur(); optGo([...optBox.children].indexOf(b)); });
  SEL.onEnter = openOpt; SEL.onOptBack = closeOpt; SEL.onOptPick = k => { optHl(k); optGo(k); }; SEL.onOptHover = k => { if (k !== optSel) optHl(k); };
  SEL.onOptKey = e => {   // dentro del sitio: ←→ ↑↓ recorren gran premio e islitas, ENTER juega, ESC/RETROCESO vuelve
    const c = e.code, n = optBox.children.length;
    if (c === 'Escape' || c === 'Backspace') closeOpt();
    else if (c === 'ArrowUp' || c === 'KeyW' || c === 'ArrowLeft' || c === 'KeyA') optHl((optSel + n - 1) % n);
    else if (c === 'ArrowDown' || c === 'KeyS' || c === 'ArrowRight' || c === 'KeyD') optHl((optSel + 1) % n);
    else if (c === 'Enter' || c === 'Space') optGo(optSel);
    else return false;
    return true;
  };
  selEl.addEventListener('click', e => { const o = e.target.closest('[data-o]'); if (o) { e.stopPropagation(); o.blur(); optHl(+o.dataset.o); return; } const b = e.target.closest('[data-s]'); if (!b) return; e.stopPropagation(); const a = b.dataset.s;
    const n = SELI.length; if (SEL.opt && (a === 'prev' || a === 'next')) { const m = optBox.children.length; optHl((optSel + (a === 'prev' ? m - 1 : 1)) % m); } else if (a === 'prev') SEL.select((SEL.index + n - 1) % n); else if (a === 'next') SEL.select((SEL.index + 1) % n); else if (a === 'go') { b.blur(); if (SEL.opt) optGo(optSel); else SEL.enter(); } else if (a === 'back') SEL_BACK(); });
  function openSel(back = false) {
    if (LIVE.PHOTO?.ph) LIVE.PHOTO.togglePhoto(false); if (LIVE.PHOTO?.fly) LIVE.PHOTO.toggleFly(false); if (LIVE.REPLAY?.state) LIVE.REPLAY.toggleReplay(); if (LIVE.CREATOR?.on) LIVE.CREATOR.exit();   // nada de esto viaja contigo a otro sitio
    LIVE.RIV?.cancel(); LIVE.RETO?.cancel();
    LIVE.running = false; mapEl.hidden = true; for (const k in pressed) pressed[k] = false; for (const k in K) K[k] = false;
    selEl.hidden = false; requestAnimationFrame(fitSel); selEl.classList.toggle('back', back); selFl.classList.remove('go'); document.body.classList.add('sel'); start.hidden = true;
    scene.fog.near = 420; scene.fog.far = 1500; SEL.solo = LIVE.FIRST; selEl.classList.toggle('uno', LIVE.FIRST); SEL.open(LIVE.FIRST ? 'ciudad' : LIVE.MAP_ID, { back }); AU.sfx('ui', 'open'); worldFilm(); prize();
  }
  // vuelves de un circuito con medalla: se abren sus modos, la medalla se enseña a lo grande y vuela a su icono (gran premio o copa de clase). Cualquier toque o tecla la manda directa
  let prizeT = 0, prizeW = null;
  const seat = w => optBox.querySelector(`[data-opt="${w.cls || ''}"] .md`), setSeat = (w, m, cls = '') => { const e = seat(w); if (e) e.outerHTML = m ? icon('medal-' + m, 'md' + cls) : '<i class="md no"></i>'; if (SEL.opt) optDots(); };
  function prize() {
    const w = RACE.won, i = w ? ISLANDS.findIndex(I => I.id === w.id) : -1; if (i < 0 || SEL.film) return;   // con la película de los circuitos en marcha, para la próxima
    RACE.won = null; if (SEL.index !== i) SEL.select(i);
    prizeW = w; if (!MSHOW.still) MSHOW.prep(w.medal);
    prizeT = setTimeout(() => {
      if (!SEL.opt) SEL.enter(); optHl(Math.max(0, [...optBox.children].findIndex(b => b.dataset.opt === (w.cls || ''))));
      if (MSHOW.still) { prizeW = null; return; }
      setSeat(w, w.prev); const gold = !w.cls && w.medal === 1 && w.prev !== 1; if (gold) fillWorld(golds() - 1);   // el contador del mundo sube cuando la medalla llega
      MSHOW.show({ medal: w.medal, sub: ISLANDS[i].name + ' · ' + (w.cls ? 'COPA ' + CLASES[w.cls].label : 'GRAN PREMIO'), quick: w.prev === w.medal, host: document.body, to: () => seat(w), dim: .55,
        onLand: () => { setSeat(w, w.medal, ' stamp'); if (gold) { fillWorld(); wpEl.classList.remove('up'); void wpEl.offsetWidth; wpEl.classList.add('up'); } },
        onEnd: () => { if (prizeW !== w) return; setSeat(w, w.medal); fillWorld(); prizeW = null; if (SEL.on) feat(w.id); } });
    }, 750);
  }
  // logros del mundo, una vez cada uno: las cinco medallas de un circuito y los nueve oros de gran premio
  const FEATK = 'driftflip.logros'; let feats = []; try { feats = JSON.parse(localStorage.getItem(FEATK)) || []; } catch (e) {}
  function feat(id) {
    const f = golds() === WORLD.length && !feats.includes('mundo') ? { k: 'mundo', name: '¡CAMPEÓN DEL MUNDO!', kana: '世界制覇', sub: WORLD.length + ' DE ' + WORLD.length + ' OROS', to: () => wpEl.querySelector('.ic') }
      : isFull(id) && !feats.includes(id) ? { k: id, name: '¡CIRCUITO COMPLETO!', kana: '完全制覇', sub: ISLANDS.find(I => I.id === id).name + ' · ' + MODOS.length + '/' + MODOS.length + ' MEDALLAS', to: () => selEl.querySelector('.dots') } : null;
    if (!f) return;
    feats.push(f.k); try { localStorage.setItem(FEATK, JSON.stringify(feats)); } catch (e) {}
    prizeW = f; prizeT = setTimeout(() => MSHOW.show({ ...f, medal: 1, host: document.body, dim: .7, onLand: () => { const e = f.k === 'mundo' ? wpEl : selEl.querySelector('.dots'); e.classList.remove('up'); void e.offsetWidth; e.classList.add('up'); }, onEnd: () => { if (prizeW !== f) return; prizeW = null; if (SEL.on) feat(id); } }), 250);
  }
  function endPrize() { clearTimeout(prizeT); if (prizeW) { prizeW = null; MSHOW.stop(); } }
  const hush = e => {   // mientras se enseña, el globo no hace caso a nada más
    if (!prizeW || !SEL.on || e.target.closest?.('#set, #selM') || /^(Key[MC]|Shift|Control|Alt|Meta)/.test(e.code || '')) return false;
    e.stopImmediatePropagation(); e.preventDefault(); if (e.type !== 'click' && !e.repeat) MSHOW.skip(); return true;
  };
  for (const n of ['keydown', 'pointerdown', 'click']) addEventListener(n, hush, true);
  SEL.busy = hush;   // las teclas del mando y las táctiles van a window y ahí llegan antes al globo
  // la primera vez que el globo sale con los circuitos (la segunda que se va al mundo), se añaden uno a uno. ?mundo la repite
  const FILMK = 'driftflip.globo', filmQ = /[?&]mundo\b/.test(location.search), capEl = selEl.querySelector('.cap'); let filmSeen = false; try { filmSeen = localStorage.getItem(FILMK) === '1' && !filmQ; } catch (e) { filmSeen = true; }
  function worldFilm() {
    if (LIVE.FIRST || filmSeen || /^#[rc]=/.test(location.hash) || /[?&](autotest|piezas)/.test(location.search)) return;
    filmSeen = true; const done = () => { LIVE.globeSeen = true; try { localStorage.setItem(FILMK, '1'); } catch (e) {} };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { done(); return; }
    const back = SEL.index; selEl.classList.add('cine'); selEl.classList.remove('fin'); SEL.setSign(null); SEL.select(0); SEL.setSign(null);
    const cap = (a, b, c, col) => { capEl.innerHTML = '<small></small><b></b><p></p>'; [a, b, c].forEach((s, i) => { capEl.children[i].textContent = s; }); capEl.style.setProperty('--c', col); capEl.style.setProperty('--n', b.length); capEl.classList.remove('go'); void capEl.offsetWidth; capEl.classList.add('go'); };
    const dots = n => { capEl.nextElementSibling.innerHTML = SELI.slice(1).map((_, k) => `<i${k < n ? ' class="on"' : ''}></i>`).join(''); };
    dots(0); cap('世界', 'EL MUNDO SE ABRE', 'NUEVOS CIRCUITOS', '#f2c230');
    SEL.startFilm((ev, k, n) => {
      if (ev === 'fly') { capEl.classList.remove('go'); AU.sfx('tick', 'move', 1); }
      else if (ev === 'hit') { const I = ISLANDS[k]; cap(I.kana, I.name, 'CIRCUITO ' + k + '/' + (n - 1), '#' + SEL.acc(k).toString(16).padStart(6, '0')); dots(k); AU.sfx('sitio', k - 1); }
      else { selEl.classList.add('fin'); cap('準備完了', (n - 1) + ' CIRCUITOS', 'ELIGE DÓNDE CORRER', '#ff1f3d'); AU.sfx('medal', 1); }
    }, () => { done(); selEl.classList.remove('cine', 'fin'); capEl.classList.remove('go'); SEL.select(back); requestAnimationFrame(fitSel); });
  }
  function closeSel() { endPrize(); selEl.classList.remove('cine', 'fin'); optEl.hidden = true; for (const k in pressed) pressed[k] = false; for (const k in K) K[k] = false; SEL.close(); selEl.hidden = true; document.body.classList.remove('sel'); setLook(RND.getLook()); camera.fov = 62; camera.updateProjectionMatrix(); }
  function SEL_BACK() { closeSel(); LIVE.running = true; }
  SEL.onBack = SEL_BACK;
  const selPick = (id, cls = null) => {
    if (LIVE.FIRST && INI_MOD) { LIVE.FIRST = false; INI_MOD.then(m => LATE.startFirst(m)).catch(e => { console.error('primera partida', e); selPick('ciudad'); }); return; }
    const same = id === LIVE.MAP_ID && !LIVE.selFirst, circ = CIRCUIT_BY_ID[id]; closeSel();
    if (circ) { enterRace(id, cls); LIVE.MAP_ID = id; try { localStorage.setItem('driftflip.mundo', id); } catch (e) {} }   // circuito: carrera desde la parrilla, también si es el mismo (seguir la que llevas es VOLVER)
    else if (!same || LIVE.selFirst || RACE.on) enterCity();
    if (!circ) MMA.photo();   // la foto del minimapa, bajo el destello del viaje: si no, paraba el juego 0,1 s al dar la primera acelerada
    selFl.classList.remove('go'); void selFl.offsetWidth; selFl.classList.add('go');
    AU.init(); AU.sfx('travel'); zoneMsg(circ ? circ.name + (cls ? ' · COPA ' + CLASES[cls].label : '') : 'CIUDAD');
    if (LIVE.selFirst) { LIVE.selFirst = false; start.hidden = false; fitStart(); } else LIVE.running = true;
  };
  SEL.onPick = selPick;

  return { selFl, SEL, optEl, layoutOpt, openSel, closeSel, selPick, nextCircuit, goNext };
}
