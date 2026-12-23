// Menú del TAB: el sitio con toda la información del juego (mapa, circuitos, álbum, garaje, trofeos y piloto).
// Cada sección es un objeto { id, name, kana, icon, when?, render(el), key?(e), click?(d, el), hover?(d), back?() }: para añadir una, basta otra entrada en la lista.
// En apaisado, los iconos van a la izquierda; en vertical (móvil), abajo, al alcance del pulgar.
import { albumSection } from './menu-album.js';
import { retoSection } from './menu-reto.js';
import { drawGhost } from './reto.js';
import { RIVAL, CERO, emblemSvg, drawEmblem } from './rivals-data.js';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const svg = d => `<svg class="ic" viewBox="0 0 16 16" aria-hidden="true">${d}</svg>`;
const IC = {
  mapa: '<path d="M1.5 3.5l4-1.5 5 2 4-1.5v10l-4 1.5-5-2-4 1.5z"/><path d="M5.5 2v10M10.5 4v10"/>',
  reto: '<path d="M2.500 14V7a5.500 5.500 0 0 1 11 0v7l-1.800-1.600-1.900 1.600L8 12.400 6.200 14l-1.900-1.600z"/><path d="M8 5v3l2 1.300"/>',
  circuitos: '<path d="M3 15V1.5"/><path d="M3 2h10.5v7H3z"/><path d="M3 2h3.5v3.5H3zM10 2h3.5v3.5H10zM6.5 5.5H10V9H6.5z" fill="currentColor"/>',
  album: '<path d="M1.5 4.5h3l1.500-2h4l1.500 2h3v9h-13z"/><circle cx="8" cy="8.700" r="2.700"/>',
  garaje: '<path d="M1 11V8l2-1 2-3h5l3 3 2 1v3z"/><circle cx="4.5" cy="11.5" r="1.6"/><circle cx="11.5" cy="11.5" r="1.6"/>',
  trofeos: '<path d="M4.5 2h7v4.5a3.5 3.5 0 0 1-7 0z"/><path d="M4.5 3H2v1.5A2.5 2.5 0 0 0 4.5 7M11.5 3H14v1.5A2.5 2.5 0 0 1 11.5 7M8 10v2.5M5 14h6"/>',
  piloto: '<path d="M1.5 3h13v10h-13z"/><circle cx="5" cy="7" r="1.6"/><path d="M2.8 11a2.3 2.3 0 0 1 4.4 0M9 6h4M9 8.5h4M9 11h2.5"/>',
  mundo: '<circle cx="8" cy="8" r="6.5"/><path d="M1.5 8h13M8 1.5c-4 4-4 9 0 13M8 1.5c4 4 4 9 0 13"/>',
  cerrar: '<path d="M3 3l10 10M13 3L3 13"/>',
};
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function createMenu(D) {
  // D: { el, sfx, fmt, fmtT, inRace, canOpen, onOpen, nav: { zones, first, color, name, rec, keys, at(x, z), go(z), pieces() }, photo(), car(), words(), missing(),
  //      circuits: { list, thumb, rec, gold, km, now, go(id), exit() }, classes, medals, garage, album, snap(cfg), stats, best, world() }
  const el = D.el, { sfx, fmt, fmtT } = D;
  el.innerHTML = `<div class="mn"><nav class="mnr"></nav><section class="mnb"><header><h2></h2><i lang="ja"></i><button class="mnx" data-x="1" aria-label="CERRAR">${svg(IC.cerrar)}</button></header><div class="mnc"></div></section></div>`;
  const rail = el.querySelector('.mnr'), box = el.querySelector('.mnc'), title = el.querySelector('h2'), kana = el.querySelector('header i');
  let cur = 'mapa', job = 0, raced = false;   // raced: la última vez se abrió en carrera (al volver a la ciudad, se abre por el mapa)

  const mineZ = z => D.riv().beaten(z), zCol = z => mineZ(z) ? D.riv().mine : D.nav.color(z);   // territorio ganado: en tu color
  // ---------- MAPA: la foto aérea con cada territorio en su color ----------
  const MAP = (() => {
    const COLS = 7, ROWS = 19.6, TOP = 15.1, CS = 100, IN = .46;   // celdas que se ven, píxeles por celda y frontera un poco hacia dentro (así dos zonas vecinas no se tapan la suya)
    let cv, wide = true, hot = null, borders = null, bn = 0;
    const P = (X, Z) => { const u = 3.5 - X / D.nav.cell, v = TOP - Z / D.nav.cell; return wide ? [(ROWS - v) * CS, u * CS] : [u * CS, v * CS]; };   // apaisado: el norte, a la derecha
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
      const x = cv.getContext('2d'), C = D.nav.cell, { B, c } = D.photo(), k = CS / C, zs = D.nav.zones(), T = cells(), me = D.car(), here = D.nav.at(me.x, me.z);
      cv.width = (wide ? ROWS : COLS) * CS; cv.height = (wide ? COLS : ROWS) * CS;
      x.fillStyle = '#18181b'; x.fillRect(0, 0, cv.width, cv.height);
      const [ox, oy] = P(B.x0, B.z0);
      x.save(); if (wide) x.setTransform(0, -k / c.ppmX, k / c.ppmZ, 0, ox, oy); else x.setTransform(-k / c.ppmX, 0, 0, -k / c.ppmZ, ox, oy); x.drawImage(c, 0, 0); x.restore();
      x.fillStyle = 'rgba(17,17,17,.42)'; x.fillRect(0, 0, cv.width, cv.height);   // la foto, apagada: mandan los territorios
      x.lineCap = 'square';
      for (const z of zs) {
        x.globalAlpha = hot === z ? .62 : mineZ(z) ? .5 : .36; x.fillStyle = zCol(z);
        for (const [i, j] of T[z].own) { const [a, b] = P((i - .5) * C, (j - .5) * C), [d, e] = P((i + .5) * C, (j + .5) * C); x.fillRect(Math.min(a, d), Math.min(b, e), Math.abs(d - a), Math.abs(e - b)); }
        x.globalAlpha = 1;
      }
      for (const [w, col] of [[13, () => '#111'], [6, zCol]]) for (const z of zs) {
        x.strokeStyle = col(z); x.lineWidth = w; x.beginPath();
        for (const [a, b, d, e] of T[z].e) { x.moveTo(...P(a * C, b * C)); x.lineTo(...P(d * C, e * C)); }
        x.stroke();
      }
      for (const L of D.missing()) { const [a, b] = P(L.x, L.z); x.fillStyle = '#fff'; x.fillRect(a - 9, b - 9, 18, 18); x.fillStyle = L.css; x.fillRect(a - 6, b - 6, 12, 12); }   // letras que faltan
      x.textAlign = 'center'; x.textBaseline = 'middle';
      for (const z of zs) {   // emblema de su rival (tachado si lo has vencido) y nombre
        const [a, b] = P(T[z].mid[0] * C, T[z].mid[1] * C), on = z === hot || z === here;
        x.font = "25px 'Dela Gothic One', sans-serif"; const w = x.measureText(D.t(D.nav.name(z))).width + 22;
        const s = 27, lx = Math.max(w / 2 + 6, Math.min(cv.width - w / 2 - 6, a));
        drawEmblem(x, RIVAL[z].id, a, b - 16, s + 3, zCol(z), mineZ(z));
        x.fillStyle = on ? '#ff1f3d' : '#111'; x.fillRect(lx - w / 2, b + 16, w, 34); x.fillStyle = '#fff'; x.font = "25px 'Dela Gothic One', sans-serif"; x.fillText(D.nav.name(z), lx, b + 34);
      }
      const rt = D.reto.mark(); if (rt) { const [a, b] = P(rt.x, rt.z), in1 = (v, m) => Math.max(38, Math.min(m - 38, v)); drawGhost(x, in1(a, cv.width), in1(b, cv.height), 62, rt.n, rt.done); }   // salida del reto del día
      const [a, b] = P(me.x, me.z); x.save(); x.translate(a, b); x.rotate(wide ? Math.PI / 2 - me.yaw : -me.yaw);
      x.beginPath(); x.moveTo(0, -30); x.lineTo(21, 22); x.lineTo(0, 10); x.lineTo(-21, 22); x.closePath(); x.lineJoin = 'round'; x.strokeStyle = '#111'; x.lineWidth = 12; x.stroke(); x.strokeStyle = '#fff'; x.lineWidth = 6; x.stroke(); x.fillStyle = '#ff1f3d'; x.fill(); x.restore();
    }
    const zoneOf = e => {
      const r = cv.getBoundingClientRect(), a = (e.clientX - r.left) / r.width * cv.width / CS, b = (e.clientY - r.top) / r.height * cv.height / CS;
      const u = wide ? b : a, v = wide ? ROWS - a : b, i = Math.round(3.5 - u), j = Math.round(TOP - v);
      return D.nav.pieces().find(p => p.cell[0] === i && p.cell[1] === j)?.zone;
    };
    const hover = z => { if (z === hot) return; hot = z; if (cv) { draw(); cv.style.cursor = z ? 'pointer' : ''; } box.querySelectorAll('[data-z]').forEach(b => b.classList.toggle('hot', b.dataset.z === z)); };
    return {
      cells, id: 'mapa', name: 'MAPA', kana: '縄張り', icon: IC.mapa, when: () => !D.inRace(),
      render() {
        const zs = D.nav.zones(), me = D.car(), here = D.nav.at(me.x, me.z); hot = null; wide = innerWidth > innerHeight;
        box.innerHTML = `<div class="mp ${wide ? 'w' : 'v'}"><canvas></canvas><div class="zs">` + zs.map((z, i) => `<button data-z="${z}" class="${z === here ? 'on' : ''}" style="--c:${zCol(z)}"><b>${D.nav.keys[i]}</b><span>${D.nav.name(z)}</span><small class="rv${mineZ(z) ? ' w' : ''}">${emblemSvg(RIVAL[z].id)}${RIVAL[z].name}</small></button>`).join('')
          + '</div></div><p class="mnh">ELIGE UN TERRITORIO PARA IR A SU ENTRADA · BUSCA A SU RIVAL Y DALE DE FRENTE PARA RETARLE</p>';
        cv = box.querySelector('canvas'); draw();
        document.fonts?.load("25px 'Dela Gothic One'").then(() => { if (cv.isConnected) draw(); }).catch(() => {});
        cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') hover(zoneOf(e) || null); }); cv.addEventListener('pointerleave', () => hover(null));
        cv.addEventListener('click', e => {
          const r = cv.getBoundingClientRect(), k = cv.width / r.width, rt = D.reto.mark(), g = rt && P(rt.x, rt.z); if (g && Math.hypot((e.clientX - r.left) * k - g[0], (e.clientY - r.top) * k - g[1]) < Math.max(36, 22 * k)) { show('reto'); sfx('click'); return; }   // el fantasma
          const z = zoneOf(e); if (z) D.nav.go(z); });
      },
      hover: d => hover(d.z || null),
      click: d => { if (d.z) D.nav.go(d.z); },
      key(e) { const m = /^(?:Digit(\d)|Key([HM]))$/.exec(e.code), z = m && D.nav.zones()[D.nav.keys.indexOf(m[1] || m[2])]; if (z) D.nav.go(z); return !!z; },
    };
  })();

  // ---------- CIRCUITOS ----------
  const coin = (m, big) => `<i class="coin${big ? ' big' : ''} m${m || 0}">${m ? ['', '1', '2', '3'][m] : ''}</i>`;
  const RACES = {
    id: 'circuitos', name: 'CIRCUITOS', kana: 'レース', icon: IC.circuitos,
    render() {
      const now = D.circuits.now();
      box.innerHTML = (D.inRace() ? '<button class="mnk red" data-exit="1">VOLVER A LA CIUDAD</button>' : '') + '<div class="rs">' + D.circuits.list.map(c => {
        const r = D.circuits.rec(c.id), s = r.total != null ? 'MEJOR ' + fmtT(r.total) + (r.place ? ' · ' + r.place + 'º' : '') : 'SIN CORRER';
        return `<button data-race="${c.id}" class="${c.id === now ? 'on' : ''}"><img alt="" src="${D.circuits.thumb(c.id)}"><span><b>${c.name}</b><small>${s}</small><small>ORO ${fmtT(D.circuits.gold(c.id))} · ${D.circuits.km(c.id)} KM</small></span>${coin(r.medal)}</button>`;
      }).join('') + '</div><p class="mnh">3 VUELTAS CONTRA 9 RIVALES, CON TU COCHE · LAS COPAS DE CLASE ESTÁN EN EL MAPA DEL MUNDO</p>';
    },
    click(d) { if (d.race) D.circuits.go(d.race); else if (d.exit) D.circuits.exit(); },
  };

  // ---------- RETO DEL DÍA (src/menu-reto.js) ----------
  const RET = { id: 'reto', name: 'RETO DEL DÍA', tab: 'RETO', kana: '挑戦', icon: IC.reto, when: () => !D.inRace(), dot: () => !D.reto.mark()?.done, ...retoSection({ box, reto: D.reto, nav: D.nav, photo: D.photo, fmt, share: D.share }) };

  // ---------- ÁLBUM: la caza y tus fotos (src/menu-album.js) ----------
  const ALB = { id: 'album', name: 'ÁLBUM', kana: '写真', icon: IC.album, ...albumSection({ box, album: D.album, alive: () => cur === 'album' && !el.hidden, sfx }) };

  // ---------- GARAJE: tus coches guardados, con los favoritos delante ----------
  const GAR = (() => {
    let copied = -1, ask = -1;
    const card = (p, k, on) => `<div class="cc${on ? ' on' : ''}"><button class="im" data-wear="${k}" aria-label="PONÉRTELO"><img alt=""></button><span>${esc(p.name)}</span>`
      + (k[0] === 'p' ? `<button class="fv${p.fav ? ' on' : ''}" data-fav="${k.slice(1)}" aria-label="FAVORITO" aria-pressed="${!!p.fav}">♥</button><button class="cp" data-code="${k.slice(1)}">${copied === +k.slice(1) ? '¡ENLACE COPIADO!' : 'COMPARTIR'}</button>` : '') + '</div>';
    const G = {
      id: 'garaje', name: 'GARAJE', kana: '車庫', icon: IC.garaje, when: () => !D.inRace(),
      render() {
        const my = D.garage.list(), all = my.map((p, i) => [p, 'p' + i]), fab = D.garage.factory.map((p, i) => [p, 'f' + i]), fav = all.filter(([p]) => p.fav), rest = all.filter(([p]) => !p.fav), saved = my.some(p => D.garage.worn(p.cfg));
        const grid = L => '<div class="cs">' + L.map(([p, k]) => card(p, k, D.garage.worn(p.cfg))).join('') + '</div>';
        box.innerHTML = `<div class="gb"><button class="mnk red" data-open="1">ABRIR EL TALLER</button>${saved ? '' : '<button class="mnk" data-save="1">GUARDAR EL QUE LLEVO</button>'}</div>`
          + '<h3>FAVORITOS</h3>' + (fav.length ? grid(fav) : `<p class="mnh">${my.length ? 'PULSA ♥ EN UN COCHE PARA TENERLO SIEMPRE AQUÍ' : 'GUARDA UN COCHE Y MÁRCALO CON ♥ PARA TENERLO AQUÍ'}</p>`)
          + (rest.length ? '<h3>MIS COCHES</h3>' + grid(rest) : '') + '<h3>DE FÁBRICA</h3>' + grid(fab);
        const L = [...fav, ...rest, ...fab], im = box.querySelectorAll('.cc img'), my2 = ++job; let i = 0;   // miniaturas: una por fotograma, para no dar tirones al abrir
        const pump = () => { if (my2 !== job || el.hidden || i >= L.length) return; im[i].src = D.garage.thumb(L[i][0].cfg); i++; requestAnimationFrame(pump); };
        pump();
      },
      click(d) {
        const top = box.scrollTop;
        if (d.open) { D.garage.open(); return; }
        if (d.wear) { D.garage.wear((d.wear[0] === 'p' ? D.garage.list() : D.garage.factory)[+d.wear.slice(1)].cfg); }
        else if (d.fav) { D.garage.fav(+d.fav); sfx('save'); }
        else if (d.save) { D.garage.save(); }
        else if (d.code) { const p = D.garage.list()[+d.code]; D.share.send(D.share.car(p.name, p.cfg)).then(r => { if (r !== 'copied') return; copied = +d.code; sfx('save'); if (cur === 'garaje' && !el.hidden) { const t = box.scrollTop; G.render(); box.scrollTop = t; } clearTimeout(ask); ask = setTimeout(() => { copied = -1; if (cur === 'garaje' && !el.hidden) { const t = box.scrollTop; G.render(); box.scrollTop = t; } }, 1400); }); return; }
        else return;
        G.render(); box.scrollTop = top;
      },
    };
    return G;
  })();

  // ---------- TROFEOS: medallas, palabras y récords ----------
  const TRO = {
    id: 'trofeos', name: 'TROFEOS', kana: '栄光', icon: IC.trofeos,
    render() {
      const cl = Object.keys(D.classes), n = [0, 0, 0, 0], M = D.circuits.list.map(c => ['', ...cl].map(k => { const m = D.circuits.rec(k ? c.id + '|' + k : c.id).medal || 0; n[m]++; return m; }));
      const total = M.length * (cl.length + 1), zs = D.nav.zones(), zr = zs.filter(z => D.nav.rec(z) != null).length;
      box.innerHTML = '<div class="tr"><div><div class="md">' + [1, 2, 3].map(m => `<div>${coin(m, true)}<b>${n[m]}</b><small>${D.medals[m]}</small></div>`).join('') + `<p>${total - n[0]}/${total}<small>MEDALLAS</small></p></div>`
        + '<table><thead><tr><th></th><th>LIBRE</th>' + cl.map(k => `<th>${D.classes[k].label}</th>`).join('') + '</tr></thead><tbody>'
        + D.circuits.list.map((c, i) => `<tr><th>${c.name}</th>${M[i].map(m => `<td>${coin(m)}</td>`).join('')}</tr>`).join('') + '</tbody></table></div>'
        + '<div>' + `<h3>RIVALES VENCIDOS <small>${D.riv().count()}/12</small></h3><div class="rvs">` + [...zs, 'cero'].map(z => { const r = z === 'cero' ? CERO : RIVAL[z], w = z === 'cero' ? D.riv().ceroDone : mineZ(z), hid = z === 'cero' && D.riv().count() < 12; return `<div class="${w ? 'g' : ''}" style="--c:${z === 'cero' ? '#fff' : D.nav.color(z)}">${hid ? '<svg class="em"></svg><b>???</b>' : emblemSvg(r.id) + '<b>' + r.name + '</b>'}</div>`; }).join('') + '</div>' + D.words().map(w => `<h3>${w.title} <small>${w.got.size}/${w.w.length}</small></h3><div class="wd" style="--c:${w.css}">${[...w.w].map((ch, i) => `<i class="${w.got.has(i) ? 'g' : ''}">${ch}</i>`).join('')}</div>`).join('')
        + `<h3>TERRITORIOS CON RÉCORD <small>${zr}/${zs.length}</small></h3><div class="zr">` + zs.map(z => `<div class="${D.nav.rec(z) != null ? 'g' : ''}" style="--c:${D.nav.color(z)}"><span>${D.nav.name(z)}</span><b>${fmtT(D.nav.rec(z))}</b></div>`).join('') + '</div></div></div>';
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
        + `<div class="tp"><small>PUNTOS HISTÓRICOS</small><b style="--n:${Math.max(6, fmt(pts).length)}">${fmt(pts)}</b></div><dl>${row.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></div>`;
      box.querySelector('.ph img').src = D.snap(); bk = null; PIL.copy();
      box.querySelector('input').addEventListener('change', e => { e.target.value = S.name = e.target.value.trim().toUpperCase(); sfx('save'); });
      const b = box.querySelector('.tp b'), t0 = performance.now(); if (calm() || !pts) return;
      const roll = now => { if (my !== job || el.hidden) return; const k = Math.min(1, Math.max(0, (now - t0) / 700)); b.textContent = fmt(pts * (1 - (1 - k) ** 4)); if (k < 1) requestAnimationFrame(roll); };   // el número sube rodando
      requestAnimationFrame(roll);
    },
    copy(msg) {   // guardar y cargar la partida (src/backup.js)
      const b = box.querySelector('.cop'); if (!b) return;
      b.innerHTML = bk ? `<p class="mnh"><b>COPIA DEL ${new Date(bk.at).toLocaleDateString('es-ES')}</b><br>${fmt(bk.pts)} PUNTOS · ${bk.cars} ${bk.cars === 1 ? 'COCHE' : 'COCHES'} · ${bk.fotos.length} ${bk.fotos.length === 1 ? 'FOTO' : 'FOTOS'}<br>SUSTITUYE LA PARTIDA DE ESTE NAVEGADOR. TUS FOTOS DE AQUÍ SE QUEDAN.</p><button class="mnk red" data-bk="yes">SUSTITUIR</button><button class="mnk" data-bk="no">CANCELAR</button>`
        : `<button class="mnk" data-bk="save">GUARDAR COPIA</button><button class="mnk" data-bk="load">CARGAR COPIA</button><p class="mnh">${msg || 'TODO VIVE EN ESTE NAVEGADOR: SI BORRAS SUS DATOS, SE PIERDE. LA COPIA LO LLEVA TODO, FOTOS INCLUIDAS.'}</p>`;
    },
    async click(d) {
      if (busy) return; busy = true;
      try {
        if (d.card) await D.album.send(await D.carne());
        else if (d.bk === 'save') { D.stats.save(); await D.album.send(await D.backup.make()); PIL.copy('COPIA GUARDADA. TENLA FUERA DE ESTE DISPOSITIVO.'); }
        else if (d.bk === 'load') { const i = document.createElement('input'); i.type = 'file'; i.onchange = async () => { try { bk = await D.backup.read(i.files[0]); PIL.copy(); } catch { PIL.copy('ESE ARCHIVO NO ES UNA COPIA DE DRIFT FLIP, O ESTÁ DAÑADO.'); } }; i.click(); }
        else if (d.bk === 'yes' && bk) await D.backup.apply(bk);
        else if (d.bk === 'no') { bk = null; PIL.copy(); }
      } catch { bk = null; PIL.copy('NO SE HA PODIDO. TU PARTIDA SIGUE COMO ESTABA.'); } finally { busy = false; }
    },
  };

  const ALL = [MAP, RET, RACES, ALB, GAR, TRO, PIL], list = () => ALL.filter(s => !s.when || s.when()), sec = () => ALL.find(s => s.id === cur);
  function show(id) {
    const L = list(), s = L.find(q => q.id === id) || L[0]; cur = s.id; job++;
    rail.innerHTML = L.map(q => `<button data-s="${q.id}" class="${q === s ? 'on' : ''}"${q === s ? ' aria-current="page"' : ''}>${svg(q.icon)}${q.dot?.() ? '<i class="dot"></i>' : ''}<span>${q.tab || q.name}</span></button>`).join('') + `<button class="wd2" data-world="1">${svg(IC.mundo)}<span>MUNDO</span></button>`;
    title.textContent = s.name; kana.textContent = s.kana; box.className = 'mnc s-' + s.id; box.scrollTop = 0; s.render();
  }
  function toggle(on = el.hidden, id) {
    if (on === !el.hidden && !id) return;
    el.hidden = !on; D.onOpen(on); if (on) { D.stats.save(); const r = D.inRace(); show(id || (r ? 'circuitos' : raced ? 'mapa' : cur)); raced = r; } else { job++; document.activeElement?.blur?.(); }
    sfx(on ? 'open' : 'close');
  }
  el.addEventListener('click', e => {
    if (e.target === el) { toggle(false); return; }   // clic fuera del panel
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.x) toggle(false); else if (d.world) D.world(); else if (d.s) { if (d.s !== cur) { show(d.s); sfx('click'); } } else sec().click?.(d, b);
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
    if (e.code === 'KeyZ') { D.world(); return; }
    if (e.code === 'KeyG' && !D.inRace()) { D.garage.open(); return; }
    const k = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[e.code];
    if (k) { e.preventDefault(); const L = list(), n = L.length; show(L[(L.findIndex(q => q.id === cur) + k + n) % n].id); sfx('click'); }
  }, true);
  let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (!el.hidden && cur === 'mapa') MAP.render(); }, 150); });
  return { toggle, show, territories: MAP.cells, get section() { return cur; } };
}
