// Sección RETO DEL DÍA del menú del TAB: el recorrido sobre la foto aérea, tu marca contra la del fantasma, la racha y cuándo cambia (src/rivals/reto.js).
import { drawGhost, ghostSvg, dayDate } from '../rivals/reto.js';
const sec = t => t == null ? '—' : t.toFixed(1).replace('.', ',') + ' S';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export function retoSection({ box, reto, nav, photo, fmt, share, calm }) {
  let url = {}, said = '', tm = 0;   // enlaces ya hechos: compartir tiene que salir en el mismo toque
  const label = (k, txt) => said === k ? '¡ENLACE COPIADO!' : txt;
  function draw(cv, I, still) {   // el norte arriba, como el mapa en vertical; encuadre ajustado al recorrido
    const { B, c } = photo(), x = cv.getContext('2d'), T = I.T, end = I.ss.at(-1), pts = [];
    for (let k = 0, laps = Math.ceil(end / T.L); k < laps; k++) for (let i = 0; i < T.P.length; i++) { const s = T.s[i] + k * T.L; if (s >= I.s0 && s <= end) pts.push(T.P[i]); }
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[2]); z1 = Math.max(z1, p[2]); }
    const W = cv.width = 900, H = cv.height = 640, k = Math.min(W / (x1 - x0 + 130), H / (z1 - z0 + 130)), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, P = (X, Z) => [W / 2 - (X - mx) * k, H / 2 - (Z - mz) * k];
    const col = nav.color(I.zone), UP = 14, foto = dy => { const [ox, oy] = P(B.x0, B.z0); x.save(); x.setTransform(-k / c.ppmX, 0, 0, -k / c.ppmZ, ox, oy - dy); x.drawImage(c, 0, 0); x.restore(); };
    x.fillStyle = '#18181b'; x.fillRect(0, 0, W, H); foto(0);
    x.globalCompositeOperation = 'saturation'; x.fillStyle = '#808080'; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over'; x.fillStyle = 'rgba(17,17,22,.66)'; x.fillRect(0, 0, W, H);   // la ciudad, apagada y en gris
    const C = nav.cell, on = new Set(I.gates.map(g => g.cell.join())); for (const p of pts) { const i = Math.round(p[0] / C), j = Math.round(p[2] / C); if (Math.abs(p[0] - i * C) < 22 && Math.abs(p[2] - j * C) < 22) on.add(i + ',' + j); }
    const cells = [...on].map(s => s.split(',').map(Number)).sort((a, b) => b[1] - a[1]), r = 34 * k;   // los bloques por los que pasas: encendidos y levantados
    for (const [i, j] of cells) {
      const [a, b] = P(i * C, j * C); x.fillStyle = '#111'; x.fillRect(a - r - 5, b - r - UP - 5, r * 2 + 10, r * 2 + UP + 10); x.fillStyle = col; x.fillRect(a - r, b + r - UP, r * 2, UP); x.fillStyle = 'rgba(17,17,17,.4)'; x.fillRect(a - r, b + r - UP, r * 2, UP);
      x.save(); x.beginPath(); x.rect(a - r, b - r - UP, r * 2, r * 2); x.clip(); foto(UP); x.fillStyle = 'rgba(255,255,255,.1)'; x.fillRect(0, 0, W, H); x.restore(); x.strokeStyle = col; x.lineWidth = 4; x.strokeRect(a - r + 2, b - r - UP + 2, r * 2 - 4, r * 2 - 4);
    }
    const Q = (X, Z) => { const [a, b] = P(X, Z); return [a, b - UP]; }, L = pts.map(p => Q(p[0], p[2])), G = I.gates.map(g => Q(g.cx, g.cz)); x.lineCap = x.lineJoin = 'round';
    for (const [w, c2] of [[28, '#111'], [18, col]]) { x.strokeStyle = c2; x.lineWidth = w; x.beginPath(); L.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...p)); x.stroke(); }
    x.strokeStyle = '#fff'; x.lineWidth = 4; let run = 0; const [sx, sy] = Q(I.x, I.z);   // galones en el sentido de la marcha
    for (let i = 1; i < L.length; i++) {
      const [a, b] = L[i], dx = a - L[i - 1][0], dy = b - L[i - 1][1], d = Math.hypot(dx, dy); run += d; if (run < 26 || !d) continue;
      if ([...G, [sx, sy]].some((g, n) => Math.hypot(g[0] - a, g[1] - b) < (n === G.length ? 48 : 30))) continue; run = 0;
      const m = L[Math.max(0, i - 4)], h = Math.atan2(b - m[1], a - m[0]); x.save(); x.translate(a, b); x.rotate(h); x.beginPath(); x.moveTo(-4, -5); x.lineTo(2, 0); x.lineTo(-4, 5); x.stroke(); x.restore();
    }
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = "19px 'Dela Gothic One', sans-serif";
    G.forEach(([a, b], i) => { if (i === G.length - 1) return; x.beginPath(); x.arc(a, b, 18, 0, 7); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 5; x.strokeStyle = '#111'; x.stroke(); x.fillStyle = '#111'; x.fillText(i + 1, a, b + 1); });
    const [a, b] = G.at(-1), q = 13; x.fillStyle = '#111'; x.fillRect(a - q * 2 - 5, b - q * 2 - 5, q * 4 + 10, q * 4 + 10);   // bandera de meta
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#111' : '#fff'; x.fillRect(a - q * 2 + i * q, b - q * 2 + j * q, q, q); }
    if (still) drawGhost(x, sx, sy, 78, I.n, I.done);
    const D = [0]; for (let i = 1; i < L.length; i++) D.push(D[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); return { L, D };
  }
  // el fantasma recorre el plano en bucle, con su estela: por dónde se va y hacia dónde. Va en un lienzo encima, a 30 por segundo
  function ride(cv, { L, D }, I) {
    const x = cv.getContext('2d'), W = cv.width = 900, H = cv.height = 640, len = D.at(-1), GO = Math.max(4, Math.min(9, len / 260)), WAIT = .9, END = .7, t0 = performance.now(); let last = 0;
    const at = d => { d = Math.max(0, Math.min(len, d)); let a = 0, b = D.length - 1; while (b - a > 1) { const m = a + b >> 1; if (D[m] <= d) a = m; else b = m; } const k = (d - D[a]) / (D[b] - D[a] || 1); return [L[a][0] + (L[b][0] - L[a][0]) * k, L[a][1] + (L[b][1] - L[a][1]) * k]; };
    const tick = now => {
      if (!cv.isConnected || !cv.offsetParent) return; requestAnimationFrame(tick); if (now - last < 30) return; last = now;
      const t = (now - t0) / 1000 % (WAIT + GO + END), d = Math.max(0, Math.min(1, (t - WAIT) / GO)) * len; x.clearRect(0, 0, W, H);
      x.lineCap = 'round'; for (let k = 11; k > 0; k--) { const a = d - k * 15, b = a + 15; if (b <= 0) continue; x.globalAlpha = (1 - k / 12) * .85; x.strokeStyle = '#fff'; x.lineWidth = 22 - k * 1.3; x.beginPath(); x.moveTo(...at(a)); x.lineTo(...at(b)); x.stroke(); }
      x.globalAlpha = Math.min(1, t / .25, (WAIT + GO + END - t) / .25); const [a, b] = at(d), run = d > 0 && d < len; drawGhost(x, a, b - (run ? 5 + Math.sin(now / 90) * 4 : 0), 78, I.n, I.done); x.globalAlpha = 1;
    };
    tick(t0);
  }
  const S = {
    render() {
      const I = reto.info(), now = new Date(), left = Math.ceil((new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now) / 6e4), had = new Set(I.hist);
      const week = [...Array(7)].map((_, i) => { const d = I.day - 6 + i; return `<li class="${had.has(d) ? 'y' : ''}${d === I.day ? ' t' : ''}">${ghostSvg(dayDate(d), had.has(d))}</li>`; }).join('');
      const A = reto.friend, sh = reto.share(false), back = A && reto.share(true), fr = A ? `<div class="fr${A.won ? ' g' : ''}">${ghostSvg('!', A.won)}<p><small>TE HA RETADO</small><b>${esc(A.name || 'UN AMIGO')}</b><small>${nav.name(A.zone)}</small></p><dl><div><dt>SU TIEMPO</dt><dd>${sec(A.t)}</dd></div><div><dt>TU MARCA</dt><dd>${sec(A.my?.t)}</dd></div></dl><span><button class="mnk red" data-fr="1">CORRER</button>${back ? `<button class="mnk" data-sh="a">${label('a', 'DEVOLVER EL RETO')}</button>` : ''}<button class="mnk" data-no="1" aria-label="QUITAR">✕</button></span></div>` : '';
      url = {}; for (const [k, r] of [['d', sh], ['a', back]]) if (r) share.run(r).then(u => { url[k] = u; }).catch(() => {});
      box.innerHTML = fr + `<div class="rtd"><div class="rtp"><canvas></canvas><canvas class="go"></canvas></div><div class="ri2"><h3 style="--c:${nav.color(I.zone)}"><span>${nav.name(I.zone)}</span><small>${fmt(I.len)} M</small></h3>`
        + `<dl><div><dt>FANTASMA</dt><dd>${sec(I.goal)}</dd></div><div class="${I.done ? 'g' : ''}"><dt>TU MARCA</dt><dd>${sec(I.best)}</dd></div></dl>`
        + `<button class="mnk red" data-run="1">${I.done ? 'MEJORAR MI MARCA' : 'CORRER AHORA'}</button>${sh ? `<button class="mnk" data-sh="d">${label('d', 'RETAR A UN AMIGO')}</button>` : ''}`
        + `<div class="ra"><b>${I.racha}</b><span>${I.racha === 1 ? 'DÍA SEGUIDO' : 'DÍAS SEGUIDOS'}<small>MEJOR RACHA: ${I.max}</small></span></div><ol>${week}</ol>`
        + `<p class="mnh">${I.done ? 'HECHO. AHORA EL FANTASMA ERES TÚ' : 'GANA AL FANTASMA HASTA LA BANDERA. TAMBIÉN TE ESPERA EN LA SALIDA: ATRAVIÉSALO'}</p>${sh ? '' : '<p class="mnh">SI LE GANAS, PODRÁS RETAR A UN AMIGO CON UN ENLACE</p>'}<p class="mnh">RETO NUEVO EN ${Math.floor(left / 60)} H ${left % 60} MIN</p></div></div>`;
      const [cv, go] = box.querySelectorAll('.rtp canvas'), still = calm(), way = draw(cv, I, still); if (!still) ride(go, way, I); document.fonts?.load("25px 'Dela Gothic One'").then(() => { if (cv.isConnected) draw(cv, I, still); }).catch(() => {});
    },
    click(d) {
      if (d.run) reto.go(); else if (d.fr) reto.go(true); else if (d.no) { reto.forget(); S.render(); }
      else if (d.sh && url[d.sh]) share.send(url[d.sh]).then(r => { if (r !== 'copied') return; said = d.sh; const b = box.querySelector(`[data-sh="${said}"]`); if (b) b.textContent = '¡ENLACE COPIADO!'; clearTimeout(tm); tm = setTimeout(() => { said = ''; const q = box.querySelector(`[data-sh="${d.sh}"]`); if (q) q.textContent = d.sh === 'a' ? 'DEVOLVER EL RETO' : 'RETAR A UN AMIGO'; }, 1800); });
    },
    key(e) { if (e.code !== 'Enter' || document.activeElement?.tagName === 'BUTTON') return false; reto.go(); return true; },
  };
  return S;
}
