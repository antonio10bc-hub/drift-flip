// Drift Flip · ?piezas: miniaturas de cada pieza en cada clase.
import { bodySet, CLASES } from '../car/classes.js';
import { LIVE } from '../game/state.js';

export function showPiecesGrid({ start, snapCar, closeSel }) {
  if (/[?&]piezas/.test(location.search)) {
    closeSel(); LIVE.selFirst = false; start.hidden = true;
    const pv = document.createElement('div'); pv.id = 'piezas'; document.body.append(pv);
    let job = 0;
    const show = cl => {
      const P = CLASES[cl].p, my = ++job, todo = [];
      pv.innerHTML = '<div class="hd"><h2>PIEZAS</h2>' + Object.keys(CLASES).map(c => `<button data-c="${c}"${c === cl ? ' class="on"' : ''}>${CLASES[c].label}</button>`).join('') + '</div>'
        + Object.entries(P).filter(([, l]) => l && l.length > 1).map(([k, l]) => `<h3>${k}</h3><div class="g">` + l.map(v => { todo.push({ clase: cl, ...CLASES[cl].base, ...(k === 'cuerpo' ? bodySet(cl, v) : {}), [k]: v }); return `<figure><img alt="" data-i="${todo.length - 1}"><figcaption>${v}</figcaption></figure>`; }).join('') + '</div>').join('');
      const imgs = pv.querySelectorAll('img[data-i]'); let i = 0;
      const step = () => { if (my !== job) return; for (const t = performance.now(); i < todo.length && performance.now() - t < 12; i++) imgs[i].src = snapCar(todo[i]); if (i < todo.length) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    };
    pv.addEventListener('click', e => { const c = e.target.closest('[data-c]'); if (c) show(c.dataset.c); });
    show(new URLSearchParams(location.search).get('piezas') || 'deportivo');
  }
}
