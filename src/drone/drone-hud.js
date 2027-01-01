// Drift Flip · lo que se ve del modo dron en pantalla: la chuleta al despegar y, en táctil, sus botones (DISENO.md §30).
import { MOB } from '../input/mobile.js';
import { icon } from '../hud/icons.js';

const key = (type, code) => dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true }));

export function createDroneHud({ pad }) {
  const cl = document.body.classList, tip = document.createElement('div'); tip.id = 'drt'; tip.className = 'hud'; tip.hidden = true; document.body.append(tip);
  const box = document.createElement('div'); box.id = 'drc'; box.className = 'hud'; box.innerHTML = [['u', 'Space', 'SUBIR', icon('arrow-left', 'ic', '', 'rotate:90deg')], ['d', 'ShiftLeft', 'BAJAR', icon('arrow-left', 'ic', '', 'rotate:-90deg')], ['m', 'KeyR', 'MISIL', 'MISIL'], ['q', 'KeyQ', 'TONEL', 'Q'], ['e', 'KeyE', 'TONEL', 'E'], ['w', 'DronTurbo', 'TURBO', 'TURBO']].map(([c, k, a, t]) => `<button class="${c}" data-key="${k}" aria-label="${a}">${t}</button>`).join(''); document.body.append(box);
  for (const b of box.children) {
    let on = false; const off = () => { if (on) { on = false; b.classList.remove('on'); key('keyup', b.dataset.key); } };
    b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); if (!on) { on = true; b.classList.add('on'); key('keydown', b.dataset.key); } });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, off);
  }
  const war = document.createElement('div'); war.id = 'drw'; war.className = 'hud'; war.hidden = true; document.body.append(war);
  let t = 0, was = '';
  return {
    own(on) { cl.toggle('hasdron', on); },   // ya es tuyo: aparece su botón
    set(on) {
      cl.toggle('dron', on); t = 0; tip.hidden = true;
    },
    tip() {   // la chuleta; en el primer vuelo, después de las teclas holográficas (fly-guide.js)
      t = 9; tip.hidden = cl.contains('touch'); if (tip.hidden) return;
      const P = cl.contains('pad') ? [[pad(0), 'SUBIR'], [pad(5), 'BAJAR'], [`${pad(7)} ${pad(7)}`, 'TURBO'], [`${pad(2)} ${pad(1)}`, 'TONEL'], [pad(4), 'MISIL · MANTENER: ENORME'], [pad(11), 'SOLTAR EL DRON']] : [['ESPACIO', 'SUBIR'], ['MAYÚS', 'BAJAR'], ['W W', 'TURBO'], ['Q E', 'TONEL'], ['R', 'MISIL · MANTENER: ENORME'], ['X', 'SOLTAR EL DRON']];
      tip.innerHTML = P.map(([k, s]) => `<span><b>${k}</b> <i>${s}</i></span>`).join('');
    },
    war(n, hp, of, close, lv = 0, boss = 0) {   // los drones de CERO que quedan, lo que aguantas, el aviso de misil, su enfado (seis rayas abajo) y la vida del gigante
      const s = n || lv ? [n, hp, !!close, lv, boss, cl.contains('pad'), cl.contains('touch')].join() : ''; if (s === was) return; was = s; war.hidden = !(n || lv); if (war.hidden) return; if (t > 0) { t = 0; tip.hidden = true; }
      war.classList.toggle('al', !!close); const K = cl.contains('touch') ? '' : cl.contains('pad') ? `<b>${pad(2)}</b><b>${pad(1)}</b>` : '<b>Q</b><b>E</b>';
      war.innerHTML = (close ? `<i>¡MISIL!</i>${K}<i>TONEL</i>` : !n ? '<i>ENFADO DE CERO</i>' : `<i>DRONES</i><em>${n}</em><i>ESCUDO</i><u>${Array.from({ length: of }, (_, i) => `<s class="${i < hp ? 'on' : ''}"></s>`).join('')}</u>`)
        + `<span class="lv">${[1, 2, 3, 4, 5, 6].map(i => `<s class="${i <= lv ? 'on' : ''}"></s>`).join('')}</span>` + (boss ? `<span class="bo"><i>GIGANTE</i><q><s style="width:${Math.ceil(boss * 100)}%"></s></q></span>` : '');
    },
    step(dt) { if (t > 0 && (t -= dt) <= 0) tip.hidden = true; }, mob: MOB,
  };
}
