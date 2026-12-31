// Drift Flip · la guía de CHISPA (DISENO.md §25.12): al ganarle la primera vez, se acaba el cartel y te enseña el juego hablando, como en un diálogo de videojuego.
// cartel (sin mandos) → mapa (cae el parque, él queda tachado, ciudad libre, jefes y MUNDO) → TAB lo cierra → taller (G) → las clases → ALEATORIO → fin.
// Solo sale si estabas encerrado en el parque. No guarda nada: si se corta a medias quedan las llamadas de siempre (garage-call, globe-call, garage-intro).
import { LOCK } from '../input/keys.js';
import { JOY } from '../input/mobile.js';
import { K, pressed, S, LIVE, GR } from '../game/state.js';
import { RIVAL } from '../rivals/rivals-data.js';
import { voice } from '../hud/voice.js';
import { t } from '../i18n.js';

const SHOW = 3.5, MAX = 7, CPS = 24;   // s de cartel · como mucho, si aún vas por el aire o en una barra · ms por letra
const ME = RIVAL.parque;
// *así* se resalta. Cada frase según con qué se juega: teclado, mando ({b}: el botón) o dedo
const SAY = {
  mapa: ['EL MURO HA CAÍDO: EL *PARQUE* ES TUYO. Y A MÍ, YA VES, ME HAN *TACHADO*.', 'AHORA PUEDES CONDUCIR *LIBRE* POR TODA LA CIUDAD.', 'CADA BARRIO TIENE SU *JEFE*. BÚSCALO, CHOCA CON ÉL Y QUÍTALE EL TERRITORIO.', '¿TE SABE A POCO? EN *MUNDO*, EL ICONO DEL GLOBO, HAY *CARRERAS* POR TODO EL PLANETA.'],
  cierra: { key: 'PULSA *TAB* PARA CERRAR EL MENÚ. ME QUEDA UNA COSA POR ENSEÑARTE.', pad: 'PULSA *{b}* PARA CERRAR EL MENÚ. ME QUEDA UNA COSA POR ENSEÑARTE.', touch: 'TOCA PARA CERRAR EL MENÚ. ME QUEDA UNA COSA POR ENSEÑARTE.' },
  taller: { key: 'ESE COCHE PIDE UN CAMBIO. PULSA *G* Y ABRE EL *TALLER*.', pad: 'ESE COCHE PIDE UN CAMBIO. PULSA *{b}* Y ABRE EL *TALLER*.', touch: 'ESE COCHE PIDE UN CAMBIO. TOCA EL BOTÓN DEL *TALLER*.' },
  azar: ['NO TE COMPLIQUES: DALE A *ALEATORIO* Y A VER QUÉ SALE.'],
  viaja: { key: 'YA CONOCES OTRO BARRIO. HAZ CLIC EN UNO DEL MAPA Y *VIAJAS* HASTA ALLÍ.', pad: 'YA CONOCES OTRO BARRIO. ELIGE UNO DEL MAPA CON *{b}* Y *VIAJAS* HASTA ALLÍ.', touch: 'YA CONOCES OTRO BARRIO. TOCA UNO DEL MAPA Y *VIAJAS* HASTA ALLÍ.' },
  fin: ['¡ESO SÍ TIENE CHISPA! REPITE LO QUE QUIERAS. ¡NOS VEMOS EN LA CALLE!'],
};
const VIEW = 8, A = 0;   // botones del mando (src/input/pad.js)

export function createTour({ AU, mapEl, garageEl, front, INTRO, GCALL, RESULT, rookie, LCARS, LATE }) {
  const el = document.createElement('div'); el.id = 'dlg'; el.hidden = true;
  el.innerHTML = `<div class="bx" role="dialog" aria-live="polite"><figure><img alt=""></figure><b>${ME.name}</b><div>${voice()}<p></p></div><button class="nx"></button><button class="sk" data-sk="1">SALTAR</button></div>`; document.body.append(el);
  const img = el.querySelector('img'), txt = el.querySelector('p'), nx = el.querySelector('.nx');
  const OFF = /[?&]autotest/.test(location.search), cl = document.body.classList;
  let phase = '', time = 0, line = 0, typed = 0, len = 0, was = false, blip = 0;   // typed: ms que lleva escribiendo · was: hace un momento aún estaba encerrado en el parque
  const mode = () => cl.contains('pad') ? 'pad' : cl.contains('touch') ? 'touch' : 'key';

  function say(s, key, b = '') {   // key: lo que pone el botón de seguir
    s = (typeof s === 'string' ? t(s) : t(s[mode()])).replace('{b}', b); len = s.length; typed = 0; let n = 0;
    txt.innerHTML = s.split(' ').map(w => { const h = w.includes('*'), c = w.replace(/\*/g, ''), d = n * CPS; n += c.length + 1; return `<span class="${h ? 'hi' : ''}" style="--d:${d}ms;--n:${c.length};--t:${c.length * CPS}ms">${c}</span>`; }).join(' ');
    nx.innerHTML = key; el.classList.remove('all'); el.hidden = false; cl.add('dlg'); if (!line) AU.sfx('jefe', ME.id);
  }
  const shut = () => { if (!phase && live) { live = false; car.set(null); } el.hidden = true; el.className = ''; cl.remove('dlg'); };
  const busy = () => !el.hidden && typed < len * CPS;
  const all = () => { typed = 1e9; el.classList.add('all'); };
  const KEY = { key: 'ESPACIO', touch: 'SIGUIENTE' }, go = () => KEY[mode()] || LATE.PAD.name(A), pad = i => LATE.PAD.name(i);
  const car = LCARS.slot(() => busy()); img.after(car.cv); let live = false;
  const face = () => { if (!live) { live = true; car.set(ME.cfg); } if (img.src) return; try { img.src = front(ME.cfg); } catch { img.remove(); } };
  let skip = null;   // viaja: qué hacer si se pulsa SALTAR
  const free = () => phase === 'fin' || phase === 'viaja';   // habla sin quitar los mandos
  function to(p) { phase = p; time = 0; line = 0; el.className = p; }
  function end(skip) {
    const p = phase; to(''); shut(); cl.remove('mcta'); LATE.MENU.light(null); if (p === 'cartel') RESULT.hide(); if (skip) { AU.sfx('ui', 'back'); if (!mapEl.hidden) LATE.MENU.toggle(false); }
  }
  // ---------- mapa ----------
  function talk() {   // la frase que toca
    const L = SAY.mapa; cl.toggle('mcta', line === L.length - 1 || line === L.length);   // MUNDO se enciende cuando lo señala
    LATE.MENU.light(['parque', 'todos', 'jefes'][line]);   // se enciende en el mapa lo que nombra
    if (line < L.length) say(L[line], go()); else say(SAY.cierra, { key: 'TAB', touch: 'CERRAR' }[mode()] || pad(VIEW), pad(VIEW));
  }
  const last = () => phase === 'mapa' && line === SAY.mapa.length;
  // cuando pide algo concreto, solo vale eso: con teclado, TAB y G (ni clics ni ESPACIO ni ESC); ALEATORIO, en su propio botón
  const asks = () => last() || phase === 'taller' || phase === 'azar';
  const nope = () => { if (el.hidden) return; nx.classList.remove('no'); void nx.offsetWidth; nx.classList.add('no'); AU.sfx('ui', 'no'); };
  // seguir: lo que hace el botón de cada momento
  function act() {
    if (el.hidden) return; if (busy()) return all();
    if (last()) return mode() === 'touch' ? LATE.MENU.toggle(false) : nope();
    if (phase === 'taller' && mode() === 'key' || phase === 'azar' && mode() !== 'pad') return nope();
    AU.sfx('ui', 'click');
    if (phase === 'mapa') { line++; talk(); }
    else if (phase === 'taller') dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyG', key: 'g' }));
    else if (phase === 'azar') garageEl.querySelector('[data-r]')?.click();
    else if (phase === 'fin') end();
  }

  // ---------- mandos: solo vale lo que está pidiendo ----------
  LOCK.push(e => {
    if (!phase || free() || e.code === 'KeyM' || e.metaKey || e.ctrlKey) return false;
    if (e.code === 'Tab' && last() || e.code === 'KeyG' && phase === 'taller') return false;
    if (INTRO.on || e.repeat) return true;
    if (e.code === 'Escape') { if (asks()) nope(); else if (phase !== 'cartel') end(true); return true; }
    if (/^(Space|Enter|NumpadEnter)$/.test(e.code)) act();
    return true;
  });
  addEventListener('click', e => {
    if (!phase || INTRO.on) return; const q = s => e.target.closest?.(s);
    if (phase === 'viaja') { if (q('#dlg')) { e.stopImmediatePropagation(); if (q('.sk')) { AU.sfx('ui', 'back'); skip(); } } return; }
    if (q('#dlg')) { e.stopImmediatePropagation(); if (q('.sk')) end(true); else act(); return; }
    if (phase === 'fin' || phase === 'taller' && mode() !== 'key' && q('#qk .gar') || phase === 'azar' && q('#garage [data-r]')) return;
    e.stopImmediatePropagation(); e.preventDefault(); if (phase === 'mapa') act(); else if (asks()) nope();   // el mando pulsa con click() lo que tenga enfocado
  }, true);

  return {
    won(z) {   // acabas de ganar un duelo (src/rivals/rivals.js)
      if (OFF || z !== 'parque' || !was || LIVE.RIV.count() !== 1) return; to('cartel');
      setTimeout(face, 900);
    },
    // en el MAPA, con dos barrios descubiertos: enseña a viajar (src/menu/map-card.js). El mapa sigue siendo tuyo; se calla al tocar un barrio o salir de ahí
    viaja(done, low) {   // low: el barrio de la manita cae abajo, así que la caja va arriba
      if (phase && phase !== 'viaja') return; skip = done; face(); if (el.hidden) { to('viaja'); say(SAY.viaja, '', pad(A)); } el.classList.toggle('sube', !!low); },
    calla() { if (phase === 'viaja') { to(''); shut(); } },
    used() { if (phase === 'azar') { to('fin'); say(SAY.fin[0], go()); } },   // ha pulsado ALEATORIO
    pre() {   // antes de cada paso de física: sin mandos, y el coche se para solo
      if (phase !== 'cartel' && phase !== 'taller') return;
      for (const c in K) K[c] = false; for (const c in pressed) pressed[c] = false; JOY.on = false; JOY.trick = null;
      if (S.grounded && S.vx * Math.sin(S.yaw) + S.vz * Math.cos(S.yaw) > 1.2) K.KeyS = true;
    },
    step(dt) {   // cada fotograma
      if (!phase) { was = rookie(); return; } time += dt;
      if (busy()) { typed += dt * 1000; if ((blip -= dt) <= 0) { blip = .07; AU.sfx('tick', 'move', 1); } if (!busy()) all(); }
      if (phase === 'viaja') { if (mapEl.hidden) this.calla(); return; }
      if (phase === 'cartel') { if (time > SHOW && (time > MAX || S.grounded && !S.grind && Math.hypot(S.vx, S.vz) < 3) && !cl.contains('letra')) { to('mapa'); RESULT.hide(); LATE.MENU.conquer('parque', () => { if (phase === 'mapa') talk(); }); } }
      else if (phase === 'mapa') { if (mapEl.hidden) { to('taller'); shut(); el.className = 'taller'; GCALL.now(); } }
      else if (phase === 'taller') {
        if (!garageEl.hidden) { to('entra'); shut(); }
        else if (time > .5 && el.hidden) say(SAY.taller, { key: 'G', touch: 'ABRIR' }[mode()] || pad(A), pad(A));
      } else if (phase === 'entra') { if (GR.on && !INTRO.on && time > .3) { to('azar'); face(); say(SAY.azar[0], mode() === 'pad' ? pad(A) : ''); } }
      else if (garageEl.hidden) end();   // ha salido del taller
    },
    get phase() { return phase; },
    get busy() { return !!phase && !free(); }, get wall() { return phase === 'cartel'; },   // busy: manda la guía, ni barrios nuevos ni otras lecciones · wall: acabas de ganar y el coche aún rueda, así que el parque sigue cerrado
  };
}
