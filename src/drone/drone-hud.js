// Drift Flip · lo que se ve del modo dron en pantalla: la chuleta al despegar y, en táctil, sus botones (DISENO.md §30).
import { MOB } from '../input/mobile.js';
import { icon } from '../hud/icons.js';

const key = (type, code) => dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true }));

// la cara de un dron de CERO, con el ceño fruncido
export const FACE = '<svg viewBox="0 0 48 34"><g class="w"><ellipse cx="9" cy="8" rx="8" ry="4"/><ellipse cx="39" cy="8" rx="8" ry="4"/><path d="M9 8L17 15M39 8L31 15" /></g><path class="h" d="M13 13L24 6L35 13L33 25L24 32L15 25Z"/><circle class="o" cx="24" cy="19" r="6.5"/><circle class="p" cx="24" cy="20" r="2.6"/><path class="c" d="M14 11.5L24 17L34 11.5L32.5 9.5L24 13.5L15.5 9.5Z"/></svg>';

export function createDroneHud({ pad }) {
  const cl = document.body.classList, tip = document.createElement('div'); tip.id = 'drt'; tip.className = 'hud'; tip.hidden = true; document.body.append(tip);
  const box = document.createElement('div'); box.id = 'drc'; box.className = 'hud'; box.innerHTML = [['u', 'Space', 'SUBIR', icon('arrow-left', 'ic', '', 'rotate:90deg')], ['d', 'ShiftLeft', 'BAJAR', icon('arrow-left', 'ic', '', 'rotate:-90deg')], ['m', 'KeyR', 'MISIL', 'MISIL'], ['q', 'KeyQ', 'TONEL', 'Q'], ['e', 'KeyE', 'TONEL', 'E'], ['w', 'DronTurbo', 'TURBO', 'TURBO']].map(([c, k, a, t]) => `<button class="${c}" data-key="${k}" aria-label="${a}">${t}</button>`).join(''); document.body.append(box);
  for (const b of box.children) {
    let on = false; const off = () => { if (on) { on = false; b.classList.remove('on'); key('keyup', b.dataset.key); } };
    b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); if (!on) { on = true; b.classList.add('on'); key('keydown', b.dataset.key); } });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, off);
  }
  const war = document.createElement('div'); war.id = 'drw'; war.className = 'hud'; war.hidden = true; document.body.append(war);
  war.innerHTML = '<div class="lv"></div><div class="ro"></div><div class="bo"><s></s><i>GIGANTE</i></div>'; const [lvl, row, bar] = war.children; let lv0 = 0, lv1 = -1;
  const red = document.createElement('div'); red.id = 'drh'; document.body.append(red);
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
    war(n, hp, of, close = '', lv = 0, boss = 0) {   // arriba, el enfado de CERO en seis drones que se encienden; debajo, los que quedan y lo que aguantas, o el aviso de misil. Con el gigante, su vida
      const s = n || lv ? [n, hp, close, lv, boss, cl.contains('pad'), cl.contains('touch')].join() : ''; if (s === was) return; was = s; war.hidden = !(n || lv); if (war.hidden) { lv0 = 0; return; } if (t > 0) { t = 0; tip.hidden = true; }
      war.classList.toggle('al', !!close); war.classList.toggle('max', lv > 5 || boss > 0); const K = cl.contains('touch') ? '' : cl.contains('pad') ? `<b>${pad(2)}</b><b>${pad(1)}</b>` : '<b>Q</b><b>E</b>', L = boss ? 6 : lv;
      if (L !== lv1) { lvl.innerHTML = [1, 2, 3, 4, 5, 6].map(i => `<span class="${i <= L ? 'on' : ''}${i <= L && i > lv0 ? ' new' : ''}${i > 5 ? ' gi' : ''}">${FACE}</span>`).join(''); lv1 = lv0 = L; }
      row.innerHTML = close ? `<i>${{ kami: '¡KAMIKAZE!', laser: '¡LÁSER!' }[close] || '¡MISIL!'}</i>${K}<i>TONEL</i>` : !n ? '<i>ENFADO DE CERO</i>' : `${boss ? '' : `<i>DRONES</i><em>${n}</em>`}<i>ESCUDO</i><u>${Array.from({ length: of }, (_, i) => `<s class="${i < hp ? 'on' : ''}"></s>`).join('')}</u>`;
      bar.hidden = !boss; bar.firstChild.style.width = Math.ceil(boss * 100) + '%';
    },
    hit() { red.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 650, easing: 'ease-out' }); war.animate([{ translate: '-10px 0' }, { translate: '9px 0' }, { translate: '-5px 0' }, { translate: '0 0' }], 260); },   // te han dado: bordes en rojo
    step(dt) { if (t > 0 && (t -= dt) <= 0) tip.hidden = true; }, mob: MOB,
  };
}
