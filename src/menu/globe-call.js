// Drift Flip · la llamada al menú y al globo (DISENO.md §17.7): cuando ya se ha presentado el taller, el botón TAB proyecta los circuitos en holograma. Al abrir
// el menú, salen uno a uno del icono de MUNDO, sin mandos unos segundos, y MUNDO se queda llamando hasta que se use. Lo que se abra antes no cuenta.
// 'driftflip.globo': 'nuevo' = aún no toca · 'pide' = llama TAB · 'globo' = llama MUNDO · 'hecho'. ?globo la fuerza. Lo que se ve es CSS (body.mcall, body.mcta, #mintro).
// Las maquetas de /icons/circuitos.webp son las del globo (src/menu/marks.js), en el orden de ISLANDS: un circuito nuevo pide rehacer la tira.
import { ISLANDS } from './selector.js';
import { createHoloBeam } from '../car/holo-beam.js';
import { LOCK } from '../input/keys.js';

const KEY = 'driftflip.globo', AFTER = 8, WAIT = .4, EACH = .55, END = .4;   // s conduciendo tras salir del taller · s hasta empezar · s por circuito · s al final
const LIST = ISLANDS.filter(I => I.circuit), TOT = EACH * LIST.length;

export function createGlobeCall({ mapEl, sfx, track, raced }) {
  const put = v => { st = v; try { localStorage.setItem(KEY, v); } catch {} };
  let st = null, left = AFTER, run = null; try { st = localStorage.getItem(KEY); } catch {}
  if (/[?&]globo/.test(location.search)) { st = 'pide'; } else if (!st && raced()) put('hecho');   // ya ha corrido circuitos: conoce el globo
  const el = document.createElement('div'); el.id = 'mintro'; el.hidden = true; el.innerHTML = '<i class="ci"></i><p><b></b><span></span></p>'; document.body.append(el);
  const beam = createHoloBeam(el), pic = el.querySelector('i'), box = el.querySelector('p'), name = box.firstChild, tag = box.lastChild;
  LOCK.push(() => !!run); mapEl.addEventListener('click', e => { if (run) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);   // el mando pulsa los botones con click()
  const cls = (c, v) => document.body.classList.toggle(c, v);
  function stop() { run = null; el.hidden = true; cls('mintro', false); beam.clear(); }
  function film(dt) {
    if (mapEl.hidden) return stop();
    run.t += dt; const t = run.t - WAIT; if (t < 0) return;
    if (t >= TOT) { if (run.i !== 99) { run.i = 99; el.classList.add('fin'); beam.clear(); sfx('letraFull'); } if (t >= TOT + END) { stop(); put('globo'); cls('mcta', true); } return; }
    const i = Math.floor(t / EACH), b = mapEl.querySelector('.wd2').getBoundingClientRect(), q = mapEl.querySelector('.mnc').getBoundingClientRect(), I = LIST[i];
    const w = Math.min(q.width * .4, q.height * .62, 330), h = w * .625, x = q.left + q.width / 2, y = q.top + q.height * .42;
    if (run.i !== i) {
      run.i = i; name.textContent = I.name; tag.textContent = I.kana; pic.style.setProperty('--k', i / (LIST.length - 1) * 100 + '%');
      for (const [o, c] of [[pic, 'ci go'], [box, 'go']]) { o.className = ''; void o.offsetWidth; o.className = c; }
      sfx('letraIn', (i + 1) / LIST.length);
    }
    pic.style.cssText = `--k: ${i / (LIST.length - 1) * 100}%; left: ${x - w}px; top: ${y - h}px; width: ${w * 2}px; height: ${h * 2}px`; box.style.top = y + h + 14 + 'px'; box.style.left = x + 'px';
    beam.draw(run.t, { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width / 2, h: b.height / 2 }, { x, y, w, h }, Math.min(1, t / .3));
  }
  return {
    step(dt, section, ready) {   // ready: ya se ha entrado en el taller después de CHISPA
      if (run) return film(dt); if (st === 'hecho') return;
      if (!ready && st !== 'globo' && st !== 'pide') { if (st !== 'nuevo') put('nuevo'); left = AFTER; return; }
      if (st === 'globo') return;
      const free = section === 'ciudad'; if (free && left > 0) left = st === 'pide' ? 0 : left - dt;
      if (free && left <= 0 && st !== 'pide') { put('pide'); sfx('pieza', 4); track('menu_call'); }
      cls('mcall', free && st === 'pide');
    },
    open(on, race) {   // se abre o se cierra el menú
      if (!on) return cls('mcta', false); if (race) return;
      if (st === 'globo') cls('mcta', true);
      if (st !== 'pide') return;
      track('menu_opened', { con_llamada: true }); cls('mcall', false); cls('mintro', true); run = { t: 0, i: -1 }; el.className = ''; pic.className = 'ci'; box.className = ''; el.hidden = false;
    },
    used() { if (st === 'globo') { put('hecho'); track('globe_opened'); } cls('mcta', false); },
    get on() { return !!run; }, get state() { return st; },
  };
}
