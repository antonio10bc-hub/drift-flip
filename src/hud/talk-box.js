// Drift Flip · el cuadro de diálogo (DISENO.md §25.12): el coche de quien habla en 3D, su nombre, la onda de voz y la frase, que se escribe letra a letra.
// Lo usan la guía de CHISPA (src/start/chispa-tour.js) y los jefes (src/rivals/boss-talk.js). Aquí solo se dibuja: quién sigue, cuándo y qué para es de quien lo crea.
import { voice } from './voice.js';
import { t } from '../i18n.js';

const CPS = 24;   // ms por letra

// front(cfg): imagen del coche mientras llega el 3D (src/car/live-car.js)
export function createTalkBox({ id, AU, LCARS, front }) {
  const el = document.createElement('div'); el.id = id; el.hidden = true;
  el.innerHTML = `<div class="bx" role="dialog" aria-live="polite"><figure><img alt=""></figure><b></b><div>${voice()}<p></p></div><button class="nx"></button><button class="sk" data-sk="1">SALTAR</button></div>`; document.body.append(el);
  const img = el.querySelector('img'), name = el.querySelector('b'), txt = el.querySelector('p'), nx = el.querySelector('.nx'), cl = document.body.classList;
  let typed = 0, len = 0, blip = 0, who = null;   // typed: ms que lleva escribiendo
  const busy = () => !el.hidden && typed < len * CPS;
  const car = LCARS.slot(() => busy()); img.after(car.cv);
  const mode = () => cl.contains('pad') ? 'pad' : cl.contains('touch') ? 'touch' : 'key';
  return {
    el, nx, busy, mode,
    face(def, color) {   // def: { name, cfg } · null: lo suelta
      if (who === def) return; who = def; car.set(def && def.cfg); if (!def) return; name.textContent = def.name; if (color) el.firstChild.style.setProperty('--c', color);
      try { img.src = front(def.cfg); } catch { img.removeAttribute('src'); }
    },
    // s: la frase, o { key, pad, touch } según con qué se juega · *así* se resalta · {b}: el botón del mando · next: lo que pone el botón de seguir
    say(s, next, b = '') {
      s = (typeof s === 'string' ? t(s) : t(s[mode()])).replace('{b}', b); len = s.length; typed = 0; let n = 0, open = false;
      txt.innerHTML = s.split(' ').map(w => { const m = w.split('*').length - 1, h = open || m > 0; if (m % 2) open = !open; const c = w.replace(/\*/g, ''), k = n; n += c.length + 1; return `<span class="${h ? 'hi' : ''}">${(c.includes('<') ? [c] : [...c]).map((l, i) => `<i style="--d:${(k + i) * CPS}ms">${l}</i>`).join('')}</span>`; }).join(' ');   // cada letra sale entera: descubrir la palabra con un recorte las dejaba cortadas, porque no miden todas lo mismo
      nx.innerHTML = next; el.classList.remove('all'); el.hidden = false; cl.add('dlg');
    },
    all() { typed = 1e9; el.classList.add('all'); },
    nope() { if (el.hidden) return; nx.classList.remove('no'); void nx.offsetWidth; nx.classList.add('no'); AU.sfx('ui', 'no'); },
    shut() { el.hidden = true; el.className = ''; cl.remove('dlg'); },
    step(dt) { if (!busy()) return; typed += dt * 1000; if ((blip -= dt) <= 0) { blip = .07; AU.sfx('tick', 'move', 1); } if (!busy()) this.all(); },
  };
}
