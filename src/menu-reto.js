// Sección RETO DEL DÍA del menú del TAB: el recorrido sobre la foto aérea, tu marca contra la del fantasma, la racha y cuándo cambia (src/reto.js).
import { drawGhost, ghostSvg, dayDate } from './reto.js';
const sec = t => t == null ? '—' : t.toFixed(1).replace('.', ',') + ' S';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export function retoSection({ box, reto, nav, photo, fmt, share }) {
  let url = {}, said = '', tm = 0;   // enlaces ya hechos: compartir tiene que salir en el mismo toque
  const label = (k, txt) => said === k ? '¡ENLACE COPIADO!' : txt;
  function draw(cv, I) {   // el norte arriba, como el mapa en vertical; encuadre ajustado al recorrido
    const { B, c } = photo(), x = cv.getContext('2d'), T = I.T, end = I.ss.at(-1), pts = [];
    for (let k = 0, laps = Math.ceil(end / T.L); k < laps; k++) for (let i = 0; i < T.P.length; i++) { const s = T.s[i] + k * T.L; if (s >= I.s0 && s <= end) pts.push(T.P[i]); }
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[2]); z1 = Math.max(z1, p[2]); }
    const W = cv.width = 900, H = cv.height = 640, k = Math.min(W / (x1 - x0 + 90), H / (z1 - z0 + 90)), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, P = (X, Z) => [W / 2 - (X - mx) * k, H / 2 - (Z - mz) * k];
    x.fillStyle = '#18181b'; x.fillRect(0, 0, W, H); const [ox, oy] = P(B.x0, B.z0); x.save(); x.setTransform(-k / c.ppmX, 0, 0, -k / c.ppmZ, ox, oy); x.drawImage(c, 0, 0); x.restore();
    x.fillStyle = 'rgba(17,17,17,.45)'; x.fillRect(0, 0, W, H); x.lineCap = x.lineJoin = 'round';
    for (const [w, col] of [[20, '#111'], [10, nav.color(I.zone)]]) { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); pts.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...P(p[0], p[2]))); x.stroke(); }
    I.gates.forEach((g, i) => { if (i === I.gates.length - 1) return; const [a, b] = P(g.cx, g.cz); x.beginPath(); x.arc(a, b, 11, 0, 7); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 5; x.strokeStyle = '#111'; x.stroke(); });
    const g = I.gates.at(-1), [a, b] = P(g.cx, g.cz), q = 13; x.fillStyle = '#111'; x.fillRect(a - q * 2 - 5, b - q * 2 - 5, q * 4 + 10, q * 4 + 10);   // bandera de meta
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#111' : '#fff'; x.fillRect(a - q * 2 + i * q, b - q * 2 + j * q, q, q); }
    drawGhost(x, ...P(I.x, I.z), 74, I.n, I.done);
  }
  const S = {
    render() {
      const I = reto.info(), now = new Date(), left = Math.ceil((new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now) / 6e4), had = new Set(I.hist);
      const week = [...Array(7)].map((_, i) => { const d = I.day - 6 + i; return `<li class="${had.has(d) ? 'y' : ''}${d === I.day ? ' t' : ''}">${ghostSvg(dayDate(d), had.has(d))}</li>`; }).join('');
      const A = reto.friend, sh = reto.share(false), back = A && reto.share(true), fr = A ? `<div class="fr${A.won ? ' g' : ''}">${ghostSvg('!', A.won)}<p><small>TE HA RETADO</small><b>${esc(A.name || 'UN AMIGO')}</b><small>${nav.name(A.zone)}</small></p><dl><div><dt>SU TIEMPO</dt><dd>${sec(A.t)}</dd></div><div><dt>TU MARCA</dt><dd>${sec(A.my?.t)}</dd></div></dl><span><button class="mnk red" data-fr="1">CORRER</button>${back ? `<button class="mnk" data-sh="a">${label('a', 'DEVOLVER EL RETO')}</button>` : ''}<button class="mnk" data-no="1" aria-label="QUITAR">✕</button></span></div>` : '';
      url = {}; for (const [k, r] of [['d', sh], ['a', back]]) if (r) share.run(r).then(u => { url[k] = u; }).catch(() => {});
      box.innerHTML = fr + `<div class="rtd"><canvas></canvas><div class="ri2"><h3 style="--c:${nav.color(I.zone)}"><span>${nav.name(I.zone)}</span><small>${fmt(I.len)} M</small></h3>`
        + `<dl><div><dt>FANTASMA</dt><dd>${sec(I.goal)}</dd></div><div class="${I.done ? 'g' : ''}"><dt>TU MARCA</dt><dd>${sec(I.best)}</dd></div></dl>`
        + `<button class="mnk red" data-run="1">${I.done ? 'MEJORAR MI MARCA' : 'CORRER AHORA'}</button>${sh ? `<button class="mnk" data-sh="d">${label('d', 'RETAR A UN AMIGO')}</button>` : ''}`
        + `<div class="ra"><b>${I.racha}</b><span>${I.racha === 1 ? 'DÍA SEGUIDO' : 'DÍAS SEGUIDOS'}<small>MEJOR RACHA: ${I.max}</small></span></div><ol>${week}</ol>`
        + `<p class="mnh">${I.done ? 'HECHO. AHORA EL FANTASMA ERES TÚ' : 'GANA AL FANTASMA HASTA LA BANDERA. TAMBIÉN TE ESPERA EN LA SALIDA: ATRAVIÉSALO'}</p>${sh ? '' : '<p class="mnh">SI LE GANAS, PODRÁS RETAR A UN AMIGO CON UN ENLACE</p>'}<p class="mnh">RETO NUEVO EN ${Math.floor(left / 60)} H ${left % 60} MIN</p></div></div>`;
      const cv = box.querySelector('canvas'); draw(cv, I); document.fonts?.load("25px 'Dela Gothic One'").then(() => { if (cv.isConnected) draw(cv, I); }).catch(() => {});
    },
    click(d) {
      if (d.run) reto.go(); else if (d.fr) reto.go(true); else if (d.no) { reto.forget(); S.render(); }
      else if (d.sh && url[d.sh]) share.send(url[d.sh]).then(r => { if (r !== 'copied') return; said = d.sh; const b = box.querySelector(`[data-sh="${said}"]`); if (b) b.textContent = '¡ENLACE COPIADO!'; clearTimeout(tm); tm = setTimeout(() => { said = ''; const q = box.querySelector(`[data-sh="${d.sh}"]`); if (q) q.textContent = d.sh === 'a' ? 'DEVOLVER EL RETO' : 'RETAR A UN AMIGO'; }, 1800); });
    },
    key(e) { if (e.code !== 'Enter' || document.activeElement?.tagName === 'BUTTON') return false; reto.go(); return true; },
  };
  return S;
}
