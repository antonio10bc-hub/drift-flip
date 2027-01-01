// Drift Flip · la partida de cada vuelo: puntos de caos, drones, oleadas y gigantes, con tu récord, y lo que te va diciendo CERO por radio mientras peleas (DISENO.md §30.10).
import { fmt } from '../core/dom.js';
import { t } from '../i18n.js';

const KEY = 'driftflip.caos', SHOW = 8, TALK = 3.6, MIN = 500;   // s que se ve el resumen y cada frase · puntos por debajo de los que no merece la pena enseñarlo
const SAYS = {
  gigante: ['ESTE LO GUARDABA PARA *MÍ*. TODO TUYO.', 'SE ACABARON LOS PEQUEÑOS. *SALUDA*.'],
  rabia: ['¿MEDIA VIDA? VALE. *AHORA VA EN SERIO*.', 'ESO ME HA DOLIDO. *LÁSER*. Y AMIGOS.'],
  cae: ['...ERA *CARO*. MUY CARO.', 'VALE. LA CIUDAD SIGUE SIENDO *TUYA*. DE MOMENTO.'],
  derribo: ['BAJA. RESPIRA. Y *VUELVE A SUBIR*.', 'DESDE ARRIBA SE TE VEÍA *VENIR*.'],
};

export function createRun({ AU, DX, face }) {
  const mk = id => { const e = document.createElement('div'); e.id = id; e.className = 'hud'; e.hidden = true; document.body.append(e); return e; };
  const card = mk('drr'), box = mk('drv'); let R = null, ct = 0, bt = 0, turn = 0, best = { pts: 0, olas: 0, gig: 0 };
  try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && o.pts >= 0) best = { ...best, ...o }; } catch {}
  return {
    get now() { return R; }, get best() { return best; },
    start() { R = { pts: 0, foes: 0, olas: 0, gig: 0, all: DX.all, dmg: DX.dmg }; card.hidden = true; ct = 0; },
    add(what, pts = 0) { if (!R) return; R.pts += pts; if (what) R[what]++; },
    end(show) {
      if (!R) return; const r = R, pts = Math.round(r.pts + DX.all - r.all), rec = pts > best.pts, old = best.pts; R = null; if (pts < MIN) return;
      best = { pts: Math.max(pts, best.pts), olas: Math.max(r.olas, best.olas), gig: Math.max(r.gig, best.gig) }; try { localStorage.setItem(KEY, JSON.stringify(best)); } catch {}
      if (!show) return; card.classList.toggle('rec', rec); ct = SHOW; card.hidden = false;
      card.innerHTML = `<h4>VUELO TERMINADO</h4><div class="p"><b>${fmt(pts)}</b><i>PUNTOS DE CAOS</i></div><ul>${[[r.foes, 'DRONES'], [r.olas, 'OLEADAS'], [r.gig, 'GIGANTES'], [fmt(Math.max(0, DX.dmg - r.dmg)) + ' €', 'DAÑOS']].map(([n, s]) => `<li><b>${n}</b><i>${s}</i></li>`).join('')}</ul><p>${rec ? old ? `<i>¡NUEVO RÉCORD!</i> <s>${fmt(old)}</s>` : '<i>¡PRIMER RÉCORD!</i>' : `<i>TU RÉCORD</i> <b>${fmt(best.pts)}</b>`}</p>`;
      AU.sfx('bank', pts, rec);
    },
    say(k) {   // CERO, por radio: no para el juego
      const L = SAYS[k]; if (!L) return; box.innerHTML = `<figure>${face}</figure><div><b>CERO</b><p>${t(L[turn++ % L.length]).replace(/\*([^*]+)\*/g, '<em>$1</em>')}</p></div>`; box.hidden = true; void box.offsetWidth; box.hidden = false; bt = TALK; AU.sfx('jefe', 'cero');
    },
    step(dt) { if (ct > 0 && (ct -= dt) <= 0) card.hidden = true; if (bt > 0 && (bt -= dt) <= 0) box.hidden = true; },
    clean() { card.hidden = box.hidden = true; ct = bt = 0; },
  };
}
