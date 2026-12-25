// Drift Flip · enlaces compartidos: la invitación (un reto o un coche), encima del menú de inicio.
import { ghostSvg, COURSES } from '../rivals/reto.js';
import { readLink } from './share.js';
import { showInvite, runHtml, carHtml, badHtml } from './invite.js';
import { LIVE } from '../game/state.js';

export function openSharedLink({ start, snapCar, garageEl, AU, ZNAME, METER, goReto, engineStart, selPick }) {
  // ---------- enlaces compartidos: la invitación, encima del menú de inicio ----------
  addEventListener('hashchange', () => { if (/^#[rc]=/.test(location.hash)) location.reload(); });   // pegado con el juego ya abierto: se empieza de cero, que lo jugado se guarda al salir
  if (!/[?&](autotest|piezas)/.test(location.search)) readLink().then(L => {
    if (!L) return; const sfx = n => { AU.init(); AU.sfx('ui', n); }, city = () => { LIVE.FIRST = false; selPick('ciudad'); start.hidden = true; LIVE.running = true; engineStart(); };
    if (L.run) { const r = L.run; LIVE.RETO.setFriend(r); METER.track('invite_opened', { que: 'reto' }); showInvite({ html: runHtml(r, ZNAME[COURSES[r.i][0]], ghostSvg('!', false)), sfx, acts: [['ACEPTAR EL RETO', () => { METER.track('invite_accepted', { que: 'reto' }); city(); goReto(true); }], ['LUEGO', null]] }); }
    else if (L.car) { const c = L.car, G = garageEl.cars, keep = () => G.add(c.name, c.cfg);
      METER.track('invite_opened', { que: 'coche' }); showInvite({ html: carHtml(c, snapCar(c.cfg, { clear: true })), sfx, acts: [['GUARDAR Y CONDUCIRLO', () => { METER.track('invite_accepted', { que: 'coche' }); if (![...G.list(), ...G.factory].some(p => G.worn(p.cfg)) && !G.worn(c.cfg)) G.save(); keep(); G.wear(c.cfg); city(); }], ['SOLO GUARDAR', keep], ['AHORA NO', null]] }); }   // el que llevabas, si no estaba guardado, también se guarda
    else showInvite({ html: badHtml(), sfx, acts: [['JUGAR', null]] });
  });
}
