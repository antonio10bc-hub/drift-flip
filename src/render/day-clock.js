// Drift Flip · reloj del día, pegado al minimapa (clic para adelantar 2 h).
import { $, setTxt, setSty } from '../core/dom.js';
import { RACE, LIVE } from '../game/state.js';

export function createDayClock({ RND, LOOKS, setLook, lookCtl, AU, pop, LATE }) {
  // reloj del día, pegado al minimapa (clic para adelantar +2 h): icono del cielo, hora y una franja con los colores del día
  const elSkyC = $('skyc'), elSkyI = $('skyI'), elSkyD = $('skyD'), elSkyHr = $('skyHr'), elSkyPh = $('skyPh');
  const STATIC_T = { 'PASTEL DE MAÑANA': .11, 'NIEBLA ESPESA': .15, ACTUAL: .23, 'MEDIODÍA DURO': .38, CALIMA: .44, 'GOLDEN HOUR': .55, 'HORA AZUL': .66, 'NOCHE NEÓN': .88, 'NOCTURNO LLUVIA': .90 };
  let _skyClkKey = '';
  const dayNow = () => RND.cycle.active ? RND.cycle.time : STATIC_T[LOOKS[RND.getLook()]?.[0]];   // hora 0..1 para la música
  function updateSkyClock() {
    if (!elSkyC) return;
    const hide = LIVE._booted && (RACE.on || LATE.SEL.on);
    if (elSkyC.hidden !== hide) elSkyC.hidden = hide;
    if (hide) return;
    const cyc = RND.cycle, dyn = cyc.active, lk = LOOKS[RND.getLook()]?.[0] || 'ACTUAL';
    const t = dyn ? cyc.time : (STATIC_T[lk] ?? .23);
    const mins = Math.floor(((t - .88 + 1) % 1) * 1440);
    const hh = String(Math.floor(mins / 60) % 24).padStart(2, '0'), mm = String(Math.floor((mins % 60) / 5) * 5).padStart(2, '0');
    const ph = dyn ? cyc.phaseName : (lk === 'PASTEL DE MAÑANA' ? 'AMANECER' : lk === 'MEDIODÍA DURO' ? 'MEDIODÍA' : lk === 'NOCTURNO LLUVIA' ? 'TORMENTA' : lk === 'NIEBLA ESPESA' ? 'NIEBLA' : lk);
    const c = LIVE.LIGHT_C || {}, wx = c.rain > .18 ? 1 : c.fogAmt > .42 ? 2 : c.haze > .42 ? 3 : mins >= 300 && mins < 1110 ? 9 : 0;   // lluvia, niebla, calima, sol o luna
    const key = `${hh}:${mm}|${ph}|${wx}`;
    if (key === _skyClkKey) return;
    _skyClkKey = key;
    elSkyI.style.cssText = `--x:${wx};--y:${wx === 9 ? 5 : 6}`;
    setSty(elSkyD, 'left', (mins / 14.4).toFixed(1) + '%');
    setTxt(elSkyHr, `${hh}:${mm}`);
    setTxt(elSkyPh, ph);
  }
  const skyTimeLabel = () => {
    const cyc = RND.cycle, dyn = cyc.active, lk = LOOKS[RND.getLook()]?.[0] || 'ACTUAL';
    const t = dyn ? cyc.time : (STATIC_T[lk] ?? .23);
    const mins = Math.floor(((t - .88 + 1) % 1) * 1440);
    return `${String(Math.floor(mins / 60) % 24).padStart(2, '0')}:${String(Math.floor((mins % 60) / 5) * 5).padStart(2, '0')}`;
  };
  function stepSkyTime(delta = 1 / 12) {
    if (!RND.cycle.active) {
      const dynIdx = LOOKS.findIndex(l => l[1]?.dynamic);
      if (dynIdx >= 0) while (RND.getBase() !== dynIdx) lookCtl.step(1);
      setLook(RND.getBase());
    } else {
      RND.cycle.setTime(RND.cycle.time + delta);
    }
    updateSkyClock();
  }
  if (elSkyC) elSkyC.addEventListener('click', e => {
    e.stopPropagation(); elSkyC.blur();
    stepSkyTime(1 / 12);
    pop(RND.cycle.phaseName, '#fff');
    AU.sfx('ui', 'click');
  });

  return { dayNow, updateSkyClock, skyTimeLabel, stepSkyTime };
}
