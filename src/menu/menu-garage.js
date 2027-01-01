// Sección GARAJE del menú del TAB: el coche que llevas, en grande y girando sobre una plataforma de holograma, y tus coches guardados con los favoritos delante.
import { icon } from '../hud/icons.js';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const FPS = 10, SLOTS = 4;   // SLOTS: huecos que se ven como mínimo, llenos o a trazos

// box: donde se pinta · garage: src/car/garage.js (el.cars) con cfg() y spin(cfg) · classes · share · alive(): sigue abierta esta sección · calm(): movimiento reducido · sfx
export function garageSection({ box, garage, classes, share, alive, calm, sfx }) {
  let copied = -1, ask = -1, del = -1, job = 0, key = '', turn = null;   // del: el coche que espera el segundo toque para borrarse · turn: la vuelta ya dibujada del último coche
  const card = (p, k, on) => `<div class="cc${on ? ' on' : ''}"><button class="im" data-wear="${k}" aria-label="PONÉRTELO"><img alt=""></button><span>${esc(p.name)}</span>`
    + `<button class="fv${p.fav ? ' on' : ''}" data-fav="${k}" aria-label="FAVORITO" aria-pressed="${!!p.fav}">${icon('favourite')}</button><button class="dl" data-del="${k}" aria-label="QUITAR">${icon('close')}</button>`
    + (del === k ? `<span class="as"><button class="ok" data-delok="${k}">¿BORRAR?</button><button data-delno="1">NO</button></span></div>` : `<button class="cp" data-code="${k}">${copied === k ? '¡ENLACE COPIADO!' : 'COMPARTIR'}</button></div>`);
  function show(cv, my) {   // un fotograma de la vuelta por cada uno de pantalla hasta tenerla entera; luego solo se copian, a 10 por segundo
    const cfg = garage.cfg(), k = JSON.stringify(cfg); if (k !== key) { turn?.stop(); turn = garage.spin(cfg, calm() ? 1 : 60); key = k; }
    const T = turn, x = cv.getContext('2d'), t0 = performance.now(); let last = -1; cv.width = T.w; cv.height = T.h; cv.parentNode.style.setProperty('--g', T.g); cv.parentNode.style.setProperty('--r', T.r);   // la plataforma, bajo sus ruedas y a su medida
   
    const tick = now => {
      if (my !== job || !cv.isConnected || !alive()) return; T.more(); const f = Math.max(0, Math.floor((now - t0) / 1000 * FPS)) % T.n;
      if (f !== last && T.at[f]) { last = f; x.clearRect(0, 0, T.w, T.h); x.drawImage(T.at[f], 0, 0); } if (T.n > 1 || last < 0) requestAnimationFrame(tick);
    };
    tick(t0);
  }
  const again = () => { if (!alive()) return; const t = box.scrollTop; G.render(); box.scrollTop = t; };
  const G = {
    enter() { del = -1; },
    render() {
      const my = garage.list(), all = my.map((p, i) => [p, i]), fav = all.filter(([p]) => p.fav), rest = all.filter(([p]) => !p.fav), on = my.find(p => garage.worn(p.cfg)), free = Math.max(on ? 0 : 1, SLOTS - my.length);
      const slot = i => !on && !i ? '<button class="ghu" data-save="1"><b>+</b><span>GUARDAR AQUÍ</span></button>' : '<div class="ghu"><span>HUECO LIBRE</span></div>';
      const grid = (L, n = 0) => '<div class="cs">' + L.map(([p, k]) => card(p, k, garage.worn(p.cfg))).join('') + [...Array(n)].map((_, i) => slot(i)).join('') + '</div>';
      box.innerHTML = `<div class="gcar"><div class="gpz"><i></i><canvas></canvas></div><div class="gin"><small>LLEVAS</small><h4>${on ? esc(on.name) : 'TU COCHE'}</h4><p><b>${classes[garage.cfg().clase]?.label || ''}</b>${on ? '' : '<em>SIN GUARDAR</em>'}</p><button class="mnk red" data-open="1">ABRIR EL TALLER</button>${on ? '' : '<button class="mnk" data-save="1">GUARDAR EL QUE LLEVO</button>'}</div></div>`
        + (fav.length ? '<h3>FAVORITOS</h3>' + grid(fav, rest.length ? 0 : free) : '') + (rest.length || !fav.length ? '<h3>MIS COCHES</h3>' + grid(rest, free) : '')
        + (my.length && !fav.length ? '<p class="mnh">PULSA ♥ EN UN COCHE PARA TENERLO SIEMPRE EL PRIMERO</p>' : '');
      const L = [...fav, ...rest], im = box.querySelectorAll('.cc img'), me = ++job; let i = 0; show(box.querySelector('.gpz canvas'), me);
      const pump = () => { if (me !== job || !alive() || i >= L.length) return; im[i].src = garage.thumb(L[i][0].cfg); i++; requestAnimationFrame(pump); };   // miniaturas: una por fotograma, para no dar tirones al abrir
      pump();
    },
    click(d) {
      const top = box.scrollTop, was = del; del = -1;
      if (d.open) { garage.open(); return; }
      if (d.wear) garage.wear(garage.list()[+d.wear].cfg);
      else if (d.fav) { garage.fav(+d.fav); sfx('save'); }
      else if (d.save) garage.save();
      else if (d.del) { if (was !== +d.del) del = +d.del; sfx('click'); }   // dos toques: no se puede deshacer
      else if (d.delok) garage.remove(+d.delok);
      else if (d.delno) sfx('click');
      else if (d.code) { const p = garage.list()[+d.code]; share.send(share.car(p.name, p.cfg)).then(r => { if (r !== 'copied') return; copied = +d.code; sfx('save'); again(); clearTimeout(ask); ask = setTimeout(() => { copied = -1; again(); }, 1400); }); return; }
      else return;
      G.render(); box.scrollTop = d.wear ? 0 : top;
    },
  };
  return G;
}
