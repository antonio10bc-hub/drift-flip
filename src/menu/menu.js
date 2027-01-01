// Menú del TAB: el sitio con toda la información del juego (reto, mapa, garaje, trofeos, álbum y piloto; en carrera, su pausa); a las carreras se va desde MUNDO.
// Cada sección es un objeto { id, name, kana, icon, when?, render(el), key?(e), click?(d, el), hover?(d), back?() }: para añadir una, basta otra entrada en la lista.
// En apaisado, los iconos van a la izquierda; en vertical (móvil), abajo, al alcance del pulgar.
import { albumSection } from './menu-album.js';
import { retoSection } from './menu-reto.js';
import { garageSection } from './menu-garage.js';
import { raceSection } from './menu-race.js';
import { createHelp } from './menu-help.js';
import { drawGhost } from '../rivals/reto.js';
import { createShadows, createZoneCard, drawLetter, HAND } from './map-card.js';
import { createGlow } from './map-glow.js';
import { premiere, shake, conquer } from './map-reveal.js';
import { icon, drawIcon } from '../hud/icons.js';
import { RIVAL, CERO, emblemSvg, drawEmblem } from '../rivals/rivals-data.js';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const IC = { mapa: 'map', reto: 'challenge', album: 'album', garaje: 'car', trofeos: 'trophies', piloto: 'driver', mundo: 'world', carrera: 'circuits', cerrar: 'close' };   // sección → icono
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function createMenu(D) {
  // D: { el, sfx, fmt, fmtT, inRace, canOpen, onOpen, nav: { zones, first, color, name, rec, keys, at(x, z), go(z), pieces(), own(i, j), seen(z), count() }, photo(), car(), words(), missing(),
  //      circuits: { list, rec }, classes, medals, garage, album, snap(cfg), stats, best, world(), settings() }
  const el = D.el, { sfx, fmt, fmtT } = D;
  el.innerHTML = `<div class="mn"><nav class="mnr"></nav><section class="mnb"><header><h2></h2><i lang="ja"></i><span class="kb"><kbd>W</kbd><kbd>S</kbd><em>SECCIÓN</em><kbd>ESC</kbd><em>CERRAR</em></span><button class="mnx" data-set="1" aria-label="AJUSTES">${icon('settings')}</button><button class="mnx" data-x="1" aria-label="CERRAR">${icon(IC.cerrar)}</button></header><div class="mnc"></div></section></div>`;
  const rail = el.querySelector('.mnr'), box = el.querySelector('.mnc'), title = el.querySelector('h2'), kana = el.querySelector('header i');
  const help = createHelp();
  let cur = 'mapa', job = 0, raced = false;   // raced: la última vez se abrió en carrera (al volver a la ciudad, se abre por el mapa)

  let held = null;   // { z, done }: barrio recién ganado que se pinta aún sin ganar, hasta que el mapa lo enseñe caer (src/start/chispa-tour.js)
  const mineZ = z => D.riv().beaten(z) && held?.z !== z, zCol = z => mineZ(z) ? D.riv().mine : D.nav.color(z);   // territorio ganado: en tu color
  // ---------- MAPA: la foto aérea con cada territorio en su color ----------
  const MAP = (() => {
    const COLS = 7, ROWS = 19.6, TOP = 15.1, CS = 100, IN = .46;   // celdas del mapa jugable (alrededor se ve lo que quepa), píxeles por celda y frontera un poco hacia dentro (así dos zonas vecinas no se tapan la suya)
    let cv, wide = true, VW = ROWS, VH = COLS, px = 1, hot = null, borders = null, bn = 0;
    let veil = null, late = null, shk = null;   // veil: barrios que se pintan aún tapados (para su estreno) · late: los que se están estrenando, que aún no enseñan nombre ni jefe · shk: el oculto que está dando la sacudida
    const vis = z => D.nav.seen(z) && !veil?.has(z), shW = () => Math.max(130, 60 * px), dash = () => [Math.max(14, 7 * px), Math.max(11, 5.5 * px)], mid = z => { const m = cells()[z].mid; return P(m[0] * D.nav.cell, m[1] * D.nav.cell); };
    const SH = createShadows({ pic: z => D.nav.pic(z), ready: () => { if (cur === 'mapa' && !el.hidden && cv?.isConnected) draw(); } });
    const CARD = createZoneCard({ box, guide: D.guide, nav: D.nav, riv: D.riv, fmtT, letters: z => D.letters().filter(L => D.nav.own(Math.round(L.x / D.nav.cell), Math.round(L.z / D.nav.cell)) === z) });
    const side = z => { const [a, b] = P(cells()[z].mid[0] * D.nav.cell, cells()[z].mid[1] * D.nav.cell); return (a < cv.width / 2 ? 'der' : 'izq') + (b < cv.height / 2 ? ' aba' : ' arr'); };   // la ficha, en el rincón contrario al barrio
    const P = (X, Z) => { const u = 3.5 - X / D.nav.cell, v = TOP - Z / D.nav.cell, a = wide ? ROWS - v : u, b = wide ? u : v; return [(a + (VW - (wide ? ROWS : COLS)) / 2) * CS, (b + (VH - (wide ? COLS : ROWS)) / 2) * CS]; };   // apaisado: el norte, a la derecha
    // el lienzo llena el hueco entero: VW × VH celdas, y px píxeles del lienzo por cada uno de pantalla
    const fit = () => { const w = box.clientWidth, h = box.clientHeight, W = wide ? ROWS : COLS, H = wide ? COLS : ROWS, c = Math.min(w / W, h / H) || 1; VW = w / c || W; VH = h / c || H; px = CS / c; cv.width = Math.round(VW * CS); cv.height = Math.round(VH * CS); };
    const cells = () => {   // casillas de cada zona y sus bordes (los lados que no dan a otra casilla suya)
      const ps = D.nav.pieces(); if (borders && bn === ps.length) return borders;
      bn = ps.length; borders = {};
      for (const z of D.nav.zones()) {
        const own = ps.filter(p => p.zone === z).map(p => p.cell), has = new Set(own.map(c => c.join())), e = [];
        for (const [i, j] of own) for (const [a, b, s] of [[1, 0, [IN, -.5, IN, .5]], [-1, 0, [-IN, -.5, -IN, .5]], [0, 1, [-.5, IN, .5, IN]], [0, -1, [-.5, -IN, .5, -IN]]]) if (!has.has((i + a) + ',' + (j + b))) e.push([i + s[0], j + s[1], i + s[2], j + s[3]]);
        const mx = own.reduce((s, c) => s + c[0], 0) / own.length, mz = own.reduce((s, c) => s + c[1], 0) / own.length;
        const mid = has.has(Math.round(mx) + ',' + Math.round(mz)) ? [mx, mz] : own.reduce((a, c) => Math.hypot(c[0] - mx, c[1] - mz) < Math.hypot(a[0] - mx, a[1] - mz) ? c : a, own[0]);
        borders[z] = { own, e, mid };
      }
      return borders;
    };
    function draw() {
      const x = cv.getContext('2d'), C = D.nav.cell, { B, c } = D.photo(), k = CS / C, zs = D.nav.zones().filter(vis), T = cells(), me = D.car(), here = D.nav.at(me.x, me.z);
      fit();
      x.fillStyle = '#18181b'; x.fillRect(0, 0, cv.width, cv.height);
      const [ox, oy] = P(B.x0, B.z0);
      x.save(); if (wide) x.setTransform(0, -k / c.ppmX, k / c.ppmZ, 0, ox, oy); else x.setTransform(-k / c.ppmX, 0, 0, -k / c.ppmZ, ox, oy); x.drawImage(c, 0, 0); x.restore();
      x.fillStyle = 'rgba(17,17,17,.1)'; x.fillRect(0, 0, cv.width, cv.height);
      const w0 = (wide ? ROWS : COLS) * CS, h0 = (wide ? COLS : ROWS) * CS, seen = L => vis(D.nav.own(Math.round(L.x / C), Math.round(L.z / C)));
      if (zs.length < D.nav.zones().length) {   // barrios sin descubrir (src/city/barrios.js): tapados, con su cuadrícula apenas insinuada
        const p = document.createElement('canvas'), q = 20; p.width = p.height = q; const y = p.getContext('2d'); y.fillStyle = '#15151b'; y.fillRect(0, 0, q, q); y.strokeStyle = '#22222c'; y.lineWidth = 5; for (const o of [-q, 0, q]) { y.beginPath(); y.moveTo(o - 4, q + 4); y.lineTo(o + q + 4, -4); y.stroke(); } const fog = x.createPattern(p, 'repeat');
        x.save(); x.beginPath(); x.rect((cv.width - w0) / 2 - 10, (cv.height - h0) / 2 - 10, w0 + 20, h0 + 20); x.clip();
        const dark = (i, j) => !vis(D.nav.own(i, j)), E = [];
        for (let j = -6; j <= 17; j++) for (let i = -5; i <= 5; i++) { if (!dark(i, j)) continue; const [a, b] = P((i - .5) * C, (j - .5) * C), [d, e] = P((i + .5) * C, (j + .5) * C); x.fillStyle = fog; x.fillRect(Math.min(a, d) - .5, Math.min(b, e) - .5, Math.abs(d - a) + 1, Math.abs(e - b) + 1); for (const [u, v, s] of [[1, 0, [.5, -.5, .5, .5]], [-1, 0, [-.5, -.5, -.5, .5]], [0, 1, [-.5, .5, .5, .5]], [0, -1, [-.5, -.5, .5, -.5]]]) if (!dark(i + u, j + v)) E.push([i + s[0], j + s[1], i + s[2], j + s[3]]); }
        x.strokeStyle = '#111'; x.lineWidth = 10; x.beginPath(); for (const [a, b, d, e] of E) { x.moveTo(...P(a * C, b * C)); x.lineTo(...P(d * C, e * C)); } x.stroke();
        const hid = D.nav.zones().filter(z => !D.nav.seen(z)); x.strokeStyle = '#5c5c70'; x.lineWidth = Math.max(4, 1.8 * px); x.lineCap = 'butt'; x.setLineDash(dash()); x.beginPath();   // su frontera, a trazos
        for (const z of hid) for (const [a, b, d, e] of T[z].e) { x.moveTo(...P(a * C, b * C)); x.lineTo(...P(d * C, e * C)); } x.stroke(); x.restore();
        for (const z of hid) if (z !== shk) SH.draw(x, z, ...mid(z), shW());
      }
      {   // lo de fuera del mapa jugable (descampado, campo, mar abierto) no interesa: un mismo fondo de tinta con trama para todo
        const w = (wide ? ROWS : COLS) * CS, h = (wide ? COLS : ROWS) * CS, m = 10, a = (cv.width - w) / 2 - m, b = (cv.height - h) / 2 - m, W = w + m * 2, H = h + m * 2, q = 16, t = document.createElement('canvas'); t.width = t.height = q;
        const y = t.getContext('2d'); y.fillStyle = '#212128'; y.fillRect(0, 0, q, q); y.fillStyle = '#2d2d36'; y.beginPath(); y.arc(q / 2, q / 2, 3.4, 0, 7); y.fill();
        x.fillStyle = x.createPattern(t, 'repeat'); x.beginPath(); x.rect(0, 0, cv.width, cv.height); x.rect(a, b, W, H); x.fill('evenodd'); x.strokeStyle = '#111'; x.lineWidth = 8; x.strokeRect(a, b, W, H);
      }
      x.lineCap = 'square';
      for (const z of zs) {
        x.globalAlpha = (CARD.pin || hot) === z ? .42 : mineZ(z) ? .24 : .15;   // un tinte: la foto manda
        x.fillStyle = zCol(z);
        for (const [i, j] of T[z].own) { const [a, b] = P((i - .5) * C, (j - .5) * C), [d, e] = P((i + .5) * C, (j + .5) * C); x.fillRect(Math.min(a, d), Math.min(b, e), Math.abs(d - a), Math.abs(e - b)); }
        x.globalAlpha = 1;
      }
      for (const [w, col] of [[11, () => '#111'], [5, zCol]]) for (const z of zs) {
        x.strokeStyle = col(z); x.lineWidth = w; x.beginPath();
        for (const [a, b, d, e] of T[z].e) { x.moveTo(...P(a * C, b * C)); x.lineTo(...P(d * C, e * C)); }
        x.stroke();
      }
      for (const L of D.missing()) { if (!seen(L)) continue; const [a0, b0] = P(L.x, L.z), hw = (wide ? ROWS : COLS) * CS / 2 - 12, hh = (wide ? COLS : ROWS) * CS / 2 - 12, a = Math.max(cv.width / 2 - hw, Math.min(cv.width / 2 + hw, a0)), b = Math.max(cv.height / 2 - hh, Math.min(cv.height / 2 + hh, b0)); drawLetter(x, L.ch, L.css, a, b, Math.max(30, 13 * px)); }   // letras que faltan
      x.textAlign = 'center'; x.textBaseline = 'middle';
      const fs = Math.max(24, 9.5 * px), F = fs + "px 'Dela Gothic One', sans-serif", er = Math.max(27, 12 * px), W = D.riv(), inn = (v, m, q) => Math.max(q, Math.min(m - q, v)), put = [];
      for (const z of zs) if (!late?.has(z)) {   // nombre, en el centro de su territorio
        const [a, b] = P(T[z].mid[0] * C, T[z].mid[1] * C); x.font = F; const w = x.measureText(D.t(D.nav.name(z))).width + fs * .9, h = fs * 1.36, lx = inn(a, cv.width, w / 2 + 6);
        let y = b; for (let k = 0; k < 8 && put.some(q => Math.abs(q[0] - lx) < (q[2] + w) / 2 && Math.abs(q[1] - y) < h + 4); k++) y += h * .5; put.push([lx, y, w]);
        x.fillStyle = z === (CARD.pin || hot) || z === here ? '#ff1f3d' : 'rgba(17,17,17,.86)'; x.fillRect(lx - w / 2, y - h / 2, w, h); x.fillStyle = '#fff'; x.fillText(D.nav.name(z), lx, y + 1);
      }
      for (const z of zs) if (!late?.has(z) && !(held?.z === z && held.run)) {   // su rival, donde está ahora mismo (en tu rojo y tachado si lo has vencido)
        const w = W.where(z); if (!seen({ x: w.x, z: w.z_ })) continue; const [a, b] = P(w.x, w.z_), y = b - er * 1.5; x.fillStyle = '#111'; x.beginPath(); x.moveTo(a, b + 4); x.lineTo(a - er * .62, y + er * .6); x.lineTo(a + er * .62, y + er * .6); x.closePath(); x.fill(); drawEmblem(x, RIVAL[z].id, a, y, er, zCol(z), +mineZ(z));
      }
      const rt = D.reto.mark(); if (rt) { const [a, b] = P(rt.x, rt.z), q = Math.max(62, 26 * px); drawGhost(x, inn(a, cv.width, q * .6), inn(b, cv.height, q * .6), q, rt.n, rt.done); }   // salida del reto del día
    }
    function open(snap, zs) {   // recién descubiertos: se destapan delante de ti, una sola vez
      D.bell(); premiere({ cv, snap, zs, SH, mid, color: zCol, w: shW(), dash: dash(), line: Math.max(5, 2.2 * px), end: () => { late = null; draw(); fall(); }, area, edge });
    }
    const area = (x, z) => { const C = D.nav.cell; for (const [i, j] of cells()[z].own) { const [a, b] = P((i - .5) * C, (j - .5) * C), [d, e] = P((i + .5) * C, (j + .5) * C); x.rect(Math.min(a, d) - 1, Math.min(b, e) - 1, Math.abs(d - a) + 2, Math.abs(e - b) + 2); } };
    const edge = (x, z) => { const C = D.nav.cell; for (const [a, b, d, e] of cells()[z].e) { x.moveTo(...P(a * C, b * C)); x.lineTo(...P(d * C, e * C)); } };
    function fall() {   // el barrio que acabas de ganar pasa a ser tuyo delante de ti
      if (!held || held.run) return; const h = held, z = h.z, w = D.riv().where(z), er = Math.max(27, 12 * px), [a, b] = P(w.x, w.z_), C = D.nav.cell; h.run = true; draw();
      const at = [a, b - er * 1.5], reach = Math.max(...cells()[z].own.map(([i, j]) => { const [p, q] = P(i * C, j * C); return Math.hypot(p - at[0], q - at[1]); })) + CS;
      conquer({ cv, z, area, edge, at, r: er, reach, from: D.nav.color(z), to: D.riv().mine, line: Math.max(5, 2.2 * px), coin: (x, p, q, r, col, k) => drawEmblem(x, RIVAL[z].id, p, q, r, col, k), hit: n => D.fall(n), end: () => { held = null; draw(); h.done(); } });
    }
    function arrow() {   // tu coche: late con una onda alrededor, para verlo de un vistazo. Va encima del lienzo: así se mueve sin volver a pintar el mapa
      const me = D.car(), [a, b] = P(me.x, me.z), s = 84 * Math.max(1, .42 * px) / px, m = document.createElement('div'), v = document.createElement('canvas'); v.width = v.height = 168;
      m.className = 'me'; m.style.cssText = `left:${a / cv.width * 100}%;top:${b / cv.height * 100}%;width:${s}px;height:${s}px`; v.style.rotate = (wide ? Math.PI / 2 - me.yaw : -me.yaw) + 'rad'; drawIcon(v.getContext('2d'), 'player', 84, 84, 168); m.append(document.createElement('i'), document.createElement('i'), v); box.append(m);
    }
    const zoneOf = e => {
      const r = cv.getBoundingClientRect(), a = (e.clientX - r.left) / r.width * cv.width / CS, b = (e.clientY - r.top) / r.height * cv.height / CS;
      const p = a - (VW - (wide ? ROWS : COLS)) / 2, q = b - (VH - (wide ? COLS : ROWS)) / 2, u = wide ? q : p, v = wide ? ROWS - p : q, i = Math.round(3.5 - u), j = Math.round(TOP - v);
      return D.nav.pieces().find(p => p.cell[0] === i && p.cell[1] === j)?.zone;
    };
    const GLOW = createGlow({ box, cv: () => cv, zones: () => D.nav.zones(), mid, area, edge, busca: () => D.nav.zones().filter(z => !D.riv().beaten(z)), boss: (x, z, a, b, k, col) => {
      const w = shW() * k; if (!D.nav.seen(z)) { SH.draw(x, z, a, b, w); x.fillStyle = '#ffd21f'; x.strokeStyle = '#111'; x.lineWidth = w * .06; x.lineJoin = 'round'; x.font = w * .3 + "px 'Dela Gothic One', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeText('?', a, b); x.fillText('?', a, b); return; }
      const q = D.riv().where(z), er = Math.max(27, 12 * px), [c, d] = P(q.x, q.z_); drawEmblem(x, RIVAL[z].id, c, d - er * 1.5, er * k, zCol(z)); x.strokeStyle = col; x.lineWidth = 6; x.beginPath(); x.arc(c, d - er * 1.5, er * k * 1.35, 0, 7); x.stroke();
    } });
    function hand() {   // la manita que enseña a viajar: sobre un barrio en el que no estés, mejor uno con jefe por vencer. Devuelve si cae en la mitad de abajo
      const me = D.car(), here = D.nav.at(me.x, me.z), L = D.nav.zones().filter(z => D.nav.seen(z) && z !== here), z = L.find(q => !D.riv().beaten(q)) || L[0]; if (!z) return false;
      const [a, b] = mid(z), m = document.createElement('div'); m.className = 'mano'; m.innerHTML = HAND; m.style.cssText = `left:${a / cv.width * 100}%;top:${b / cv.height * 100}%`; box.append(m); return b > cv.height / 2;
    }
    let nope = 0; const locked = () => { const h = box.querySelector('.mh'); sfx('no'); if (!h) return; h.classList.remove('no'); void h.offsetWidth; h.classList.add('no'); clearTimeout(nope); nope = setTimeout(() => h.classList.remove('no'), 800); };   // sin descubrir: no se viaja
    const hover = z => { if (z && !D.nav.seen(z)) z = null; if (z === hot) return; hot = z; if (cv) { draw(); cv.style.cursor = z ? 'pointer' : ''; CARD.hover(z, z && side(z)); } };
    const shut = () => { if (!CARD.close()) return false; sfx('back'); draw(); return true; };
    const travel = z => { CARD.done(); CARD.close(); D.nav.go(z); };
    const go = z => { if (!D.nav.seen(z)) { shut(); locked(); if (shk) return; shk = z; draw(); return shake({ cv, SH, z, at: mid(z), w: shW(), end: () => { shk = null; draw(); } }); } if (CARD.pick(z, side(z))) return travel(z); if (CARD.pin === z) { sfx('click'); draw(); } };   // viajar se confirma: el primer toque abre la ficha; el segundo, o VIAJAR, viaja
    return {
      light: k => GLOW.set(k),
      focus(z) { const c = cv; SH.load([z]); setTimeout(() => { if (cur === 'mapa' && !el.hidden && c === cv && c.isConnected && !CARD.pin) go(z); }, 380); },   // desde el ÁLBUM: primero se ve el mapa y luego responde ese barrio
      cells, id: 'mapa', name: 'MAPA', kana: '縄張り', icon: IC.mapa, when: () => !D.inRace(),
      render() {
        hot = shk = late = null; wide = innerWidth > innerHeight; CARD.close();
        box.innerHTML = '<canvas></canvas><div class="zs"></div>';   // encima, un botón invisible por territorio: para el mando, el teclado y los lectores de pantalla
        cv = box.querySelector('canvas'); const fresh = [...D.nav.fresh()]; if (held) { held.run = false; if (!fresh.includes(held.z)) fresh.push(held.z); } if (fresh.length) { veil = new Set(fresh); draw(); const v = document.createElement('canvas'); v.width = cv.width; v.height = cv.height; v.getContext('2d').drawImage(cv, 0, 0); late = veil; veil = null; draw(); open(v, fresh); } else draw(); arrow();
        const C = D.nav.cell, at = (X, Z) => { const [a, b] = P(X, Z); return `left:${(a / cv.width * 100).toFixed(1)}%;top:${(b / cv.height * 100).toFixed(1)}%`; }, T = cells(), rt = D.reto.mark();
        box.querySelector('.zs').innerHTML = D.nav.zones().map(z => `<button data-z="${z}" aria-label="${D.nav.seen(z) ? D.nav.name(z) : 'BARRIO SIN DESCUBRIR'}" style="${at(T[z].mid[0] * C, T[z].mid[1] * C)}"></button>`).join('') + (rt ? `<button class="rt" data-s="reto" aria-label="RETO DEL DÍA" style="${at(rt.x, rt.z)}"></button>` : '');
        const nz = D.nav.zones().length; if (D.nav.count() < nz) box.insertAdjacentHTML('beforeend', `<p class="mh"><b>${D.nav.count()}/${nz}</b><span>ENTRA CONDUCIENDO EN UN BARRIO PARA DESBLOQUEARLO</span></p>`);
        SH.load([...fresh, ...D.nav.zones().filter(z => !D.nav.seen(z))]); GLOW.again();
        if (CARD.teach && !document.body.classList.contains('mcta')) CARD.tip(hand());   // nunca a la vez que la llamada de MUNDO
        document.fonts?.load("25px 'Dela Gothic One'").then(() => { if (cv.isConnected) draw(); }).catch(() => {});
        cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') hover(zoneOf(e) || null); }); cv.addEventListener('pointerleave', () => hover(null));
        cv.addEventListener('click', e => {
          const z = zoneOf(e); if (z) go(z); else shut(); });
      },
      hover: d => hover(d.z || null),
      click: d => { if (d.viaja) travel(CARD.pin); else if (d.queda) shut(); else if (d.z) go(d.z); }, back: shut, get teach() { return CARD.teach; }, hush: () => CARD.hush(),
      key(e) { if (e.code === 'Enter' && CARD.pin && document.activeElement?.tagName !== 'BUTTON') { travel(CARD.pin); return true; } const m = /^(?:Digit(\d)|Key([HM]))$/.exec(e.code), z = m && D.nav.zones()[D.nav.keys.indexOf(m[1] || m[2])]; if (z) go(z); return !!z; },
    };
  })();

  const coin = (m, big) => m ? icon('medal-' + m, `coin${big ? ' big' : ''} m${m}`) : `<i class="coin${big ? ' big' : ''} m0"></i>`;

  // ---------- RETO DEL DÍA (src/menu/menu-reto.js) ----------
  const RET = { id: 'reto', name: 'RETO DEL DÍA', tab: 'RETO', kana: '挑戦', icon: IC.reto, when: () => !D.inRace(), dot: () => { const m = D.reto.mark(); return !!m && !m.done; }, ...retoSection({ box, reto: D.reto, nav: D.nav, photo: D.photo, fmt, share: D.share, calm }) };

  // ---------- ÁLBUM: la caza y tus fotos (src/menu/menu-album.js) ----------
  const ALB = { id: 'album', name: 'ÁLBUM', kana: '写真', icon: IC.album, ...albumSection({ box, album: D.album, alive: () => cur === 'album' && !el.hidden, sfx, place: z => { if (D.inRace() || !D.nav.zones().includes(z)) return null; return () => { go('mapa'); MAP.focus(z); }; } }) };

  // ---------- GARAJE: el que llevas y tus coches guardados (src/menu/menu-garage.js) ----------
  const GAR = { id: 'garaje', name: 'GARAJE', kana: '車庫', icon: IC.garaje, when: () => !D.inRace(), ...garageSection({ box, garage: D.garage, classes: D.classes, share: D.share, alive: () => cur === 'garaje' && !el.hidden, calm, sfx }) };

  // ---------- CARRERA: la pausa, solo corriendo (src/menu/menu-race.js) ----------
  const CAR = { id: 'carrera', name: 'CARRERA', kana: '一時停止', icon: IC.carrera, when: () => D.inRace(), ...raceSection({ box, race: { ...D.race, resume: () => toggle(false), again: () => { toggle(false); D.race.again(); }, world: () => D.world(), city: () => { toggle(false); D.race.city(); } }, fmtT, medals: D.medals, medalC: D.medalC }) };

  // ---------- TROFEOS: medallas, palabras y récords ----------
  const chaos = c => !c ? '' : `<h3>RÉCORD DE CAOS ${c.pts ? '<button data-caos="1">COMPARTIR</button>' : ''}</h3><div class="zr ca" style="--c:#ffe070">${[['PUNTOS', c.pts], ['OLEADAS', c.olas], ['GIGANTES', c.gig]].map(([n, v]) => `<div class="${v ? 'g' : ''}"><span>${n}</span><b>${fmt(v)}</b></div>`).join('')}</div>`;   // c: null si aún no tienes el dron
  const TRO = {
    id: 'trofeos', name: 'TROFEOS', kana: '栄光', icon: IC.trofeos,
    async click(d) { if (!d.caos || busy) return; busy = true; try { await D.chaosCard(); } catch {} finally { busy = false; } },
    render() {
      const cl = Object.keys(D.classes), n = [0, 0, 0, 0], M = D.circuits.list.map(c => ['', ...cl].map(k => { const m = D.circuits.rec(k ? c.id + '|' + k : c.id).medal || 0; n[m]++; return m; }));
      const total = M.length * (cl.length + 1), zs = D.nav.zones(), zr = zs.filter(z => D.nav.rec(z) != null).length;
      const known = z => D.nav.seen(z) || mineZ(z) || D.nav.rec(z) != null;   // lo que el mapa aún esconde, aquí tampoco se cuenta
      box.innerHTML = '<div class="tr"><div><div class="md">' + [1, 2, 3].map(m => `<div>${coin(m, true)}<b>${n[m]}</b><small>${D.medals[m]}</small></div>`).join('') + `<p>${total - n[0]}/${total}<small>MEDALLAS</small></p></div>`
        + '<div class="tb"><table><thead><tr><th></th><th>LIBRE</th>' + cl.map(k => `<th>${D.classes[k].label}</th>`).join('') + '</tr></thead><tbody>'
        + D.circuits.list.map((c, i) => `<tr><th>${c.name}</th>${M[i].map(m => `<td>${coin(m)}</td>`).join('')}</tr>`).join('') + '</tbody></table></div></div>'
        + '<div>' + `<h3>RIVALES VENCIDOS <small>${D.riv().count()}/${D.riv().total}</small></h3><div class="rvs">` + [...zs, 'cero'].map(z => { const r = z === 'cero' ? CERO : RIVAL[z], w = z === 'cero' ? D.riv().ceroDone : mineZ(z), hid = z === 'cero' ? !D.riv().open : !known(z); return `<div class="${w ? 'g' : ''}" style="--c:${z === 'cero' ? '#fff' : D.nav.color(z)}">${hid ? icon('rival-hidden', 'em') + '<b>???</b>' : emblemSvg(r.id) + '<b>' + r.name + '</b>'}</div>`; }).join('') + '</div>' + chaos(D.chaos()) + D.words().map(w => `<h3>${w.title} <small>${w.got.size}/${w.w.length}</small></h3><div class="wd" style="--c:${w.css}">${[...w.w].map((ch, i) => `<i class="${w.got.has(i) ? 'g' : ''}">${ch}</i>`).join('')}</div>`).join('')
        + `<h3>TERRITORIOS CON RÉCORD <small>${zr}/${zs.length}</small></h3><div class="zr">` + zs.map(z => `<div class="${D.nav.rec(z) != null ? 'g' : ''}" style="--c:${D.nav.color(z)}"><span>${known(z) ? D.nav.name(z) : '???'}</span><b>${fmtT(D.nav.rec(z))}</b></div>`).join('') + '</div></div></div>';
    },
  };

  // ---------- PILOTO: tu carné ----------
  let bk = null, busy = false;   // copia elegida, a la espera del sí
  const PIL = {
    id: 'piloto', name: 'PILOTO', kana: '免許証', icon: IC.piloto,
    render() {
      const S = D.stats, h = Math.floor(S.get('seg') / 3600), mi = Math.floor(S.get('seg') / 60) % 60, pts = S.get('pts'), my = ++job;
      const row = [['MEJOR COMBO', fmt(D.best.combo)], ['MEJOR PARTIDA', fmt(D.best.score)], ['MULTIPLICADOR MÁXIMO', '×' + (S.get('mult') || 0)], ['COMBOS COBRADOS', fmt(S.get('combos'))], ['DAÑOS CAUSADOS', fmt(S.get('eur')) + ' €'], ['DISTANCIA', fmt(S.get('m') / 1000) + ' KM'],
        ['VELOCIDAD MÁXIMA', S.get('kmh') + ' KM/H'], ['TIEMPO AL VOLANTE', (h ? h + ' H ' : '') + mi + ' MIN'], ['CARRERAS', fmt(S.get('carreras'))], ['VICTORIAS', fmt(S.get('victorias'))], ['DUELOS GANADOS', fmt(S.get('duelos'))], ['RETOS GANADOS', fmt(S.get('retos'))]];
      box.innerHTML = `<div class="pl2"><div class="id"><div class="ph"><img alt=""></div><label>NOMBRE<input maxlength="12" placeholder="TU NOMBRE" autocomplete="off" spellcheck="false" value="${esc(S.name)}"></label><button class="mnk red" data-card="1">COMPARTIR MI CARNÉ</button><h3>TU PARTIDA</h3><div class="cop"></div></div>`
        + `<div class="tp"><small>PUNTOS HISTÓRICOS</small><em></em><b style="--n:${Math.max(6, fmt(pts).length)}">${fmt(pts)}</b></div><dl>${row.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl><div class="rkg"></div></div>`;
      PIL.rank(D.rank.load());
      box.querySelector('.ph img').src = D.snap(); bk = null; PIL.copy();
      box.querySelector('input').addEventListener('change', e => { e.target.value = S.name = e.target.value.trim().toUpperCase(); sfx('save'); if (D.rank.on) { D.rank.named(); PIL.rank(D.rank.load()); } });
      const b = box.querySelector('.tp b'), t0 = performance.now(); if (calm() || !pts) return;
      const roll = now => { if (my !== job || el.hidden) return; const k = Math.min(1, Math.max(0, (now - t0) / 700)); b.textContent = fmt(pts * (1 - (1 - k) ** 4)); if (k < 1) requestAnimationFrame(roll); };   // el número sube rodando
      requestAnimationFrame(roll);
    },
    async rank(ask, msg = '') {   // ranking mundial de puntos históricos (src/share/ranking.js)
      const my = job, q = PIL.ask = {}, b = box.querySelector('.rkg'), head = '<h3>RANKING MUNDIAL</h3>'; if (!b.innerHTML) b.innerHTML = head + '<p class="mnh">CARGANDO…</p>';
      let R; try { R = await ask; } catch (e) {
        if (my !== job || PIL.ask !== q) return; if (e.name === 'nombre') return PIL.rank(D.rank.peek(), 'ESE NOMBRE NO VALE. PRUEBA CON OTRO.');
        b.innerHTML = head + '<p class="mnh">AHORA NO SE PUEDE VER EL RANKING. TUS PUNTOS SIGUEN GUARDADOS.</p>'; return;
      }
      if (my !== job || PIL.ask !== q) return;   // ya se está en otra sección, o hay una petición más nueva
      const li = r => `<li class="${r.yo ? 'yo' : ''}"><i>${r.n}</i><span translate="no">${esc(r.nombre)}</span><b>${fmt(r.pts)}</b></li>`, out = R.yo && !R.top.some(r => r.yo);
      b.innerHTML = `<h3>RANKING MUNDIAL <small>${fmt(R.total)}</small></h3>` + (R.top.length ? `<ol>${R.top.map(li).join('')}${out ? li({ ...R.yo, yo: true, nombre: R.yo.nombre || D.stats.name }) : ''}</ol>` : '<p class="mnh">TODAVÍA NO HAY NADIE. EL PRIMER PUESTO ESTÁ LIBRE.</p>')
        + (msg ? `<p class="mnh al">${msg}</p>` : '') + (D.rank.on ? (D.rank.anon ? '<button class="mnk red" data-rk="yo">USAR MI NOMBRE</button>' : '') + '<button class="mnk" data-rk="out">SALIR DEL RANKING</button>' : '<button class="mnk red" data-rk="in">ENTRAR EN EL RANKING</button>') + '<p class="mnh">TU NOMBRE Y TUS PUNTOS LOS VE TODO EL MUNDO. PUEDES SALIR CUANDO QUIERAS.</p>';
      const inp = box.querySelector('input'); if (inp && inp !== document.activeElement) inp.value = D.stats.name;   // el que le acaba de poner el servidor, o el de antes si el nuevo no vale
      const p = box.querySelector('.tp em'); if (p) p.textContent = R.yo ? 'Nº ' + fmt(R.yo.n) + ' DEL MUNDO' : '';
    },
    copy(msg) {   // guardar y cargar la partida (src/share/backup.js)
      const b = box.querySelector('.cop'); if (!b) return;
      b.innerHTML = bk ? `<p class="mnh"><b>COPIA DEL ${new Date(bk.at).toLocaleDateString('es-ES')}</b><br>${fmt(bk.pts)} PUNTOS · ${bk.cars} ${bk.cars === 1 ? 'COCHE' : 'COCHES'} · ${bk.fotos.length} ${bk.fotos.length === 1 ? 'FOTO' : 'FOTOS'}<br>SUSTITUYE LA PARTIDA DE ESTE NAVEGADOR. TUS FOTOS DE AQUÍ SE QUEDAN.</p><button class="mnk red" data-bk="yes">SUSTITUIR</button><button class="mnk" data-bk="no">CANCELAR</button>`
        : `<button class="mnk" data-bk="save">GUARDAR COPIA</button><button class="mnk" data-bk="load">CARGAR COPIA</button><p class="mnh">${msg || 'TODO VIVE EN ESTE NAVEGADOR: SI BORRAS SUS DATOS, SE PIERDE. LA COPIA LO LLEVA TODO, FOTOS INCLUIDAS.'}</p>`;
    },
    async click(d) {
      if (busy) return; busy = true;
      try {
        if (d.rk === 'yo') { D.rank.named(); await PIL.rank(D.rank.load()); }
        else if (d.rk) { D.stats.save(); await PIL.rank(d.rk === 'in' ? D.rank.join() : D.rank.leave()); }
        else if (d.card) await D.album.send(await D.carne());
        else if (d.bk === 'save') { D.stats.save(); await D.album.send(await D.backup.make()); PIL.copy('COPIA GUARDADA. TENLA FUERA DE ESTE DISPOSITIVO.'); }
        else if (d.bk === 'load') { const i = document.createElement('input'); i.type = 'file'; i.onchange = async () => { try { bk = await D.backup.read(i.files[0]); PIL.copy(); } catch { PIL.copy('ESE ARCHIVO NO ES UNA COPIA DE DRIFT FLIP, O ESTÁ DAÑADO.'); } }; i.click(); }
        else if (d.bk === 'yes' && bk) await D.backup.apply(bk);
        else if (d.bk === 'no') { bk = null; PIL.copy(); }
      } catch { bk = null; PIL.copy('NO SE HA PODIDO. TU PARTIDA SIGUE COMO ESTABA.'); } finally { busy = false; }
    },
  };

  const ALL = [CAR, RET, MAP, GAR, TRO, ALB, PIL], list = () => ALL.filter(s => !s.when || s.when()), sec = () => ALL.find(s => s.id === cur);
  // dir: hacia qué lado está la sección nueva (1 más abajo, -1 más arriba, 0 al abrir): entra desde ahí
  function show(id, dir = 0) {
    const L = list(), s = L.find(q => q.id === id) || L[0]; cur = s.id; job++; MAP.hush();
    rail.innerHTML = L.map(q => `<button data-s="${q.id}" class="${q === s ? 'on' : ''}"${q === s ? ' aria-current="page"' : ''}>${icon(q.icon)}${q.dot?.() ? '<i class="dot"></i>' : ''}<span>${q.tab || q.name}</span></button>`).join('') + `<button class="wd2" data-world="1"><span class="ho ci" aria-hidden="true"><i></i><em>ELIGE CIRCUITO</em></span>${icon(IC.mundo)}<span>MUNDO</span></button>`;
    title.textContent = s.name; kana.textContent = s.kana; box.className = 'mnc s-' + s.id; box.scrollTop = 0; help(s.id, box); s.enter?.(); s.render();
    for (const e of [box, title.parentNode]) { e.classList.remove('va', 'vb'); if (dir) { void e.offsetWidth; e.classList.add(dir > 0 ? 'va' : 'vb'); } }
  }
  const go = id => { const L = list(), at = q => L.findIndex(s => s.id === q), d = Math.sign(at(id) - at(cur)); if (!d) return; show(id, d); D.tick('tab', d); };
  function toggle(on = el.hidden, id) {
    if (on === !el.hidden && !id) return;
    el.hidden = !on; D.onOpen(on); if (on) { D.stats.save(); const r = D.inRace(); show(id || (r ? 'carrera' : raced ? 'mapa' : cur)); raced = r; } else { job++; MAP.light(null); document.activeElement?.blur?.(); }
    sfx(on ? 'open' : 'close');
  }
  el.addEventListener('click', e => {
    if (e.target === el) { toggle(false); return; }   // clic fuera del panel
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.x) toggle(false); else if (d.set) D.settings(); else if (d.world) D.world(); else if (d.s) go(d.s); else sec().click?.(d, b);
  });
  el.addEventListener('pointerover', e => { if (e.pointerType === 'mouse' && e.target !== el.querySelector('canvas')) sec().hover?.(e.target.closest('button')?.dataset || {}); });
  // con el menú abierto las teclas son suyas (salvo escribir en un campo): nada llega al coche ni a los otros paneles
  addEventListener('keydown', e => {
    if (el.hidden) { if (e.code === 'Tab') { e.preventDefault(); if (!e.repeat && D.canOpen()) toggle(true); } return; }   // abrir y cerrar, en el mismo sitio: las teclas simuladas (botones, táctil) no pasan por dos escuchas
    const inp = e.target.tagName === 'INPUT';
    if (e.code !== 'KeyM' || cur === 'mapa' || inp) e.stopImmediatePropagation();   // M: sonido, fuera del mapa
    if (e.code === 'Tab' || e.code === 'Escape') { e.preventDefault(); if (inp) e.target.blur(); if (e.code === 'Escape' && sec().back?.()) return; toggle(false); return; }
    if (inp) { if (e.key === 'Enter') e.target.blur(); return; }
    if (e.repeat && !/^Arrow/.test(e.code)) return;
    if (sec().key?.(e)) return;
    if (e.code === 'KeyZ') { if (D.inRace()) D.world(); else if (cur === 'mapa') toggle(false); else go('mapa'); return; }   // la misma tecla lo abre y lo cierra; en carrera, al globo
    if (e.code === 'KeyC') { D.settings(); return; }
    if (e.code === 'KeyG' && !D.inRace()) { D.garage.open(); return; }
    const k = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[e.code];
    if (k) { e.preventDefault(); const L = list(), n = L.length; show(L[(L.findIndex(q => q.id === cur) + k + n) % n].id, k); D.tick('tab', k); }
  }, true);
  let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (!el.hidden && cur === 'mapa') MAP.render(); }, 150); });
  return { toggle, show, light: MAP.light, conquer(z, done) { held = { z, done, run: false }; toggle(true, 'mapa'); }, get teach() { return MAP.teach; }, territories: MAP.cells, get section() { return cur; } };
}
