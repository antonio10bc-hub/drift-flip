// Drift Flip · La invitación: lo que se ve al abrir un enlace compartido (src/share/share.js), encima del menú de inicio.
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export function showInvite({ html, acts, sfx }) {   // acts: [[texto, función], …]; la primera es Intro y la última, Escape
  const el = document.createElement('div'); el.id = 'inv';
  el.innerHTML = `<div role="dialog" aria-modal="true">${html}<p class="ac">${acts.map(([n], i) => `<button data-i="${i}" class="${i ? '' : 'red'}">${n}</button>`).join('')}</p></div>`; document.body.append(el);
  const off = i => { removeEventListener('keydown', key, true); el.remove(); sfx(i === acts.length - 1 ? 'close' : 'open'); acts[i][1]?.(); };
  const key = e => { if (e.code === 'Tab') return; e.stopImmediatePropagation(); if (e.repeat) return; if (e.code === 'Escape') { e.preventDefault(); off(acts.length - 1); } else if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); off(+(el.contains(document.activeElement) && document.activeElement.dataset.i || 0)); } };
  addEventListener('keydown', key, true); for (const n of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'click', 'touchstart', 'touchmove']) el.addEventListener(n, e => e.stopPropagation(), { passive: true });
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (b) off(+b.dataset.i); }); el.querySelector('button').focus({ preventScroll: true });
}
export const runHtml = (r, zone, svg) => `<i class="gg">${svg}</i><small>TE HAN RETADO</small><h2>${esc(r.name || 'UN AMIGO')}</h2><dl><div><dt>RECORRIDO</dt><dd>${zone}</dd></div><div><dt>SU TIEMPO</dt><dd>${r.t.toFixed(1).replace('.', ',')} S</dd></div></dl><p class="kb"><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> CONDUCIR</span><span><kbd>ESPACIO</kbd> DERRAPE</span><span><kbd>Q</kbd><kbd>E</kbd> SALTO</span></p>`;
export const carHtml = (c, img) => `<small>TE HAN PASADO UN COCHE</small><h2>${esc(c.name)}</h2><img alt="" src="${img}">`;
export const badHtml = () => '<small>ENLACE NO VÁLIDO</small><p>ESTÁ CORTADO O ES DE OTRA VERSIÓN DEL JUEGO. PIDE QUE TE LO MANDEN OTRA VEZ.</p>';
