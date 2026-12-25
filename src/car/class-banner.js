// Drift Flip · escaparate al elegir clase en el taller.
import { CLASES, CLS_TAG } from './classes.js';
import { GR } from '../game/state.js';

export function createClassBanner({ LATE }) {
  // escaparate al elegir clase: cartel, vuelta completa sobre la plataforma, acelerón y su claxon
  const clsBan = document.createElement('div'); clsBan.id = 'clsban'; clsBan.hidden = true; document.body.append(clsBan);
  function showClass(cl) {
    clsBan.innerHTML = `<b>${CLASES[cl].label}</b><span>${CLS_TAG[cl]}</span>`; clsBan.dataset.cls = cl; clsBan.hidden = false;
    clsBan.classList.remove('go'); void clsBan.offsetWidth; clsBan.classList.add('go'); clearTimeout(showClass.t); showClass.t = setTimeout(() => { clsBan.hidden = true; }, 1900);
    GR.show = 0; GR.spin = 58; setTimeout(() => LATE.AU.sfx('claxon', 'auto'), 450);
  }

  return { showClass };
}
