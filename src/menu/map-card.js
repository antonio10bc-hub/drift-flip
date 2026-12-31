// Drift Flip · lo que el MAPA del TAB dibuja y cuenta de cada barrio (DISENO.md §17.7): la silueta del jefe en los que faltan por descubrir, las letras
// por coger, la ficha de un barrio (que es también la confirmación para viajar) y el aviso que enseña a viajar. Lo monta src/menu/menu.js.
import { voice } from '../hud/voice.js';
import { t } from '../i18n.js';
import { RIVAL } from '../rivals/rivals-data.js';

const KEY = 'driftflip.viajar', F = "'Dela Gothic One', sans-serif", TWICE = 350;   // TWICE: ms para que un doble clic sin querer no cuente como confirmar

// el coche del jefe a contraluz: cuerpo negro con un filo gris. pic(z): su imagen; ready(): ya están todas. De una en una, para no dar tirones al abrir
export function createShadows({ pic, ready }) {
  const got = new Map(); let job = 0;
  const flat = (im, c) => { const v = document.createElement('canvas'); v.width = im.width; v.height = im.height; const x = v.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = c; x.fillRect(0, 0, v.width, v.height); return v; };
  return {
    load(zs) {
      const my = ++job, L = zs.filter(z => !got.has(z)); if (!L.length) return;
      const next = async () => { if (my !== job) return; const z = L.shift(); if (!z) return ready(); const u = pic(z); if (u) { const im = new Image(); im.src = u; try { await im.decode(); got.set(z, [flat(im, '#6a6a7e'), flat(im, '#08080c'), im]); } catch {} } requestAnimationFrame(next); };
      requestAnimationFrame(next);
    },
    has: z => got.has(z),
    draw(x, z, a, b, w, c = 0) {   // silueta con el interrogante encima; mientras no está, solo el interrogante. c: 0 a contraluz · 1 a todo color
      const p = got.get(z); if (p) { const h = w * p[0].height / p[0].width, e = w * .016; for (const [u, v] of [[-e, 0], [e, 0], [0, -e], [0, e]]) x.drawImage(p[0], a - w / 2 + u, b - h / 2 + v, w, h); x.drawImage(p[1], a - w / 2, b - h / 2, w, h); if (c) { const g = x.globalAlpha; x.globalAlpha = g * c; x.drawImage(p[2], a - w / 2, b - h / 2, w, h); x.globalAlpha = g; } }
      if (c > .5) return;
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = w * (p ? .24 : .36) + 'px ' + F; x.fillStyle = p ? '#8a8a9e' : '#4a4a58'; x.fillText('?', a, b);
    },
  };
}

export function drawLetter(x, ch, css, a, b, s) {   // la letra por coger, con su color y filo de tinta
  x.save(); x.font = s + 'px ' + F; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.strokeStyle = '#111'; x.lineWidth = s * .42; x.strokeText(ch, a, b); x.strokeStyle = '#fff'; x.lineWidth = s * .2; x.strokeText(ch, a, b); x.fillStyle = css; x.fillText(ch, a, b); x.restore();
}

// la manita que dice dónde pulsar: la punta del dedo queda en la esquina de arriba a la izquierda
export const HAND = '<i></i><svg viewBox="0 0 64 72" aria-hidden="true"><path d="M9 5c4-3 9-2 12 3l9 17c2-3 7-3 9 1 3-2 7-1 8 3 4-1 7 1 8 5l3 12c2 8-1 15-8 19l-9 5c-6 3-12 2-17-2L8 52c-3-3-3-7 0-9 3-2 6-1 9 1l4 3L6 16C4 12 5 8 9 5z" fill="#fff" stroke="#111" stroke-width="5" stroke-linejoin="round"/><path d="M31 26l5 10M40 27l5 9M48 30l4 8" stroke="#111" stroke-width="4" stroke-linecap="round"/></svg>';

// D: { box, nav, riv(), fmtT, letters(z): [{ ch, css, got }], guide(): CHISPA }
export function createZoneCard(D) {
  let el = null, pin = null, at = 0; const get = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  let used = get() === 'hecho' && !/[?&]viajar/.test(location.search);
  const off = () => { el?.remove(); el = null; if (car) { car.set(null); } }; let car = null, t0 = 0;   // car: el del jefe, en 3D, con la ficha abierta (al pasar por encima basta la imagen)
  function show(z, side, ask) {   // side: clases del rincón, para no tapar el barrio
    off(); const r = RIVAL[z], won = D.riv().beaten(z), duel = r && !won, L = D.letters(z), pic = r && D.nav.front(z), n = t(D.nav.name(z));
    el = document.createElement('div'); el.className = 'zc ' + side + (ask ? ' ask' : ''); el.style.setProperty('--c', D.nav.color(z)); el.style.setProperty('--n', Math.max(6, n.length));
    el.innerHTML = `<div class="hd${pic ? '' : ' no'}"><h3>${n}</h3>${pic ? '<img alt="">' : ''}</div>` + (r ? `<div class="j"><b>${r.name}</b><em class="${won ? 'ok' : ''}">${won ? 'VENCIDO' : 'SIN VENCER'}</em>${voice(14)}</div>` : '')
      + `<dl><div><dt>RÉCORD</dt><dd>${D.fmtT(D.nav.rec(z))}</dd></div>` + (L.length ? `<div><dt>LETRAS</dt><dd class="l">${L.map(l => `<i class="${l.got ? 'ok' : ''}" style="--l:${l.css}">${l.ch}</i>`).join('')}</dd></div>` : '') + '</dl>'
      + (ask ? `<div class="q${duel ? ' du' : ''}"><button class="mnk red" data-viaja="1">${duel ? 'VIAJAR Y RETAR A ' + r.name : 'VIAJAR'}</button><button class="mnk" data-queda="1">CANCELAR</button></div>` : '');
    if (pic) { const i = el.querySelector('img'); i.src = pic; if (ask) { car ??= D.nav.cars.slot(() => performance.now() - t0 < 2200); t0 = performance.now(); i.after(car.cv); car.set(r.cfg); } } if (ask && !used) { const m = document.createElement('div'); m.className = 'mano'; m.innerHTML = HAND; el.querySelector('[data-viaja]').append(m); } D.box.append(el);
  }
  return {
    get pin() { return pin; }, get teach() { return !used && D.nav.count() > 1 && !D.guide().busy; },   // teach: con dos barrios descubiertos y sin haber viajado nunca, y no en plena guía de CHISPA
    hover(z, side) { if (pin) return; if (z) show(z, side, false); else off(); },
    pick(z, side) {   // primer toque: pregunta. true: el segundo sobre el mismo barrio, o sea, que sí
      if (pin === z) return performance.now() - at > TWICE; pin = z; at = performance.now(); show(z, side, true); return false;
    },
    close() { const v = !!pin; pin = null; off(); return v; },
    done() { if (used) return; used = true; D.box.querySelectorAll('.mano').forEach(m => m.remove()); try { localStorage.setItem(KEY, 'hecho'); } catch {} D.guide().calla(); },
    tip(low) { D.guide().viaja(() => this.done(), low); },   // lo cuenta CHISPA (src/start/chispa-tour.js)
    hush() { D.guide().calla(); },
  };
}
