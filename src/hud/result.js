// Drift Flip · el cartel de fin de carrera (DISENO.md §20.13): cualquier cosa que acabe una carrera por la ciudad (ganar, perder o anularla) lo dice en grande,
// con el coche del jefe y su emblema, lo que te dice y los datos. No quita los mandos, y su tiempo solo corre conduciendo. La meta de un circuito tiene su propia pantalla (#rend).
import { icon } from './icons.js';
import { emblemSvg } from '../rivals/rivals-data.js';

const T = 3.6, OUT = .3;   // s en pantalla · s que tarda en irse

// snap(cfg): el coche en una imagen sin fondo, como en el cartel de barrio descubierto
export function createResult({ snap }) {
  const el = document.createElement('div'); el.id = 'res'; el.className = 'hud'; el.hidden = true; el.setAttribute('role', 'status'); document.body.append(el);
  let left = 0; const pics = new Map(), pic = (id, cfg) => { if (!pics.has(id)) pics.set(id, snap(cfg)); return pics.get(id); };
  return {
    // kind: win, lose u off (anulada) · title · top: qué era · id: su emblema (o ic: otro icono) · name, color · say: su frase o el motivo · info: datos, cada uno en su ficha · cfg: el coche · ok: no hay a quién tachar
    show({ kind, title, top, id, ic, name, color, say, info = [], cfg, ok }) {
      el.className = `hud ${kind}${ok ? ' ok' : ''}`; el.style.setProperty('--c', color); left = T;
      el.innerHTML = `<figure>${cfg ? `<img alt="" src="${id ? pic(id, cfg) : snap(cfg)}">` : ''}</figure><div><small><i>${id ? emblemSvg(id) : icon(ic, 'em')}</i><span>${top}</span></small><b>${title}</b><p><u>${name}</u><span>${say}</span></p></div><ul>${info.map(t => `<li>${t}</li>`).join('')}</ul>`;
      el.hidden = true; void el.offsetWidth; el.hidden = false;
    },
    hide() { left = 0; el.hidden = true; },
    ready(id, cfg) { el.hidden = true; left = 0; if (id === 'reto') pics.delete(id); pic(id, cfg); },   // empieza una carrera: el coche se dibuja ya, para que el cartel salga sin tirón (el del reto cambia cada vez)
    step(dt) {   // conduciendo; con la palabra de las letras en pantalla espera, como todo el HUD
      if (left <= 0 || document.body.classList.contains('letra')) return; left -= dt; if (left <= 0) el.hidden = true; else if (left < OUT) el.classList.add('out');
    },
    get on() { return !el.hidden; },
  };
}
