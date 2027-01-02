// Drift Flip · MENÚ DE HISTORIA, solo en el servidor de desarrollo: una columna discreta pegada a la izquierda que lanza cada momento de la historia.
// Cada botón recarga el juego en ?escena=…, con la partida que se tendría en ese punto (story-box.js). F5 repite el momento. En la web publicada no existe.
import { icon } from '../hud/icons.js';
import { RIVAL } from '../rivals/rivals-data.js';
import { loading } from '../start/loading.js';
import { S, LIVE } from '../game/state.js';

const H = window.__historia, jefe = z => [z, 'rival-' + RIVAL[z].id, RIVAL[z].name];
const ESC = [   // [escena, icono, nombre al pasar el ratón, número]
  ['tuto', 'wheel', 'TUTORIAL'], ['intro', 'play', 'INTRO CIUDAD'], jefe('parque'), ['guia', 'swipe', 'GUÍA DE CHISPA'], ['barrio', 'map', 'BARRIO NUEVO'], ['mundo', 'world', 'EL MUNDO SE ABRE'],
  ...(H?.JEFES.slice(1).map(jefe) || []),
  ['cero', 'rival-cero', 'CERO · FASE 1', 1], ['cero2', 'rival-cero', 'CERO · FASE 2', 2], ['post', 'trophies', 'TRAS CERO'], ['dron', 'dron', 'PRIMER VUELO'], ['pelea', 'hunt-drones', 'DRONES DE CERO'], ['gigante', 'dron', 'DRON GIGANTE', '!'],
];
const espera = ms => new Promise(r => setTimeout(r, ms)), hasta = async f => { while (!f()) await espera(60); };

export function createStory({ start, selPick, arrive, placeAt, pieceAt }) {
  if (!H || /[?&](autotest|piezas)/.test(location.search)) return;
  const el = document.createElement('nav'), id = H.id, b = ([e, i, n, t]) => `<button data-e="${e}" tabindex="-1" class="${e === id ? 'on' : ''}">${icon(i, 'ic', t || '')}<span>${n}</span></button>`;
  el.id = 'hist'; el.innerHTML = ESC.map(b).join('') + (id ? b(['gana', 'check', 'GANAR / SALTAR']) + b(['', 'close', 'MI PARTIDA']) : ''); el.style.setProperty('--n', el.children.length); document.body.append(el);
  H.pulsa = x => { if (x) if (x.dataset.e === 'gana') gana(); else H.ir(x.dataset.e); };

  function gana() {   // lo que haya en marcha, superado: así se ve lo que viene después
    const R = LIVE.RIV, F = LIVE.DRONE?.FOES;
    if (LIVE.INI) LIVE.INI.skip(); else if (R.duel) R.prueba.gana(); else if (R.ring || LIVE.DFILM?.fin.on || S.grind && /^cero/.test(id)) { R.winCero(); placeAt(CLARO); }   // en un claro: bajo la barra está la salida de un reto
    else if (F?.n) { const L = [...F.ships]; for (const s of L.some(s => s.boss) ? L.filter(s => s.boss) : L) F.kill(s, 'DRON DERRIBADO', 99); }
    else LIVE.DFILM?.skip();
  }
  const CLARO = { x: -36, z: -80, yaw: 1.57 };
  const reta = z => { placeAt(LIVE.RIV.meet(z, LIVE.ZFIRST[z].entry)); LIVE.RIV.prueba.reta(z, S); };
  const vuela = calor => { LIVE.DRONE.toggle(true); if (!calor) return; placeAt(CLARO); Object.assign(S, { y: 45, grounded: false }); setTimeout(() => { LIVE.DRONE.FOES.stop(.2); LIVE.DRONE.FOES.heat = calor; }, 1800); };
  const HAZ = {
    parque() { arrive(); reta('parque'); }, async guia() { arrive(); await espera(300); reta('parque'); await espera(300); LIVE.RIV.prueba.gana(); },
    barrio() {   // ya dentro, en su recorrido y lejos del jefe: se revela solo
      const e = LIVE.ZFIRST.centro.entry; LIVE.RIV.meet('centro', e); const r = LIVE.RIV.where('centro'), P = r.T.P, i = P.findIndex((p, k) => k < P.length - 3 && r.T.flat(k) && pieceAt(p[0], p[2])?.zone === 'centro' && pieceAt(P[k + 2][0], P[k + 2][2])?.zone === 'centro' && Math.hypot(p[0] - r.x, p[2] - r.z_) > 25);
      placeAt({ x: P[i][0], y: P[i][1] + .3, z: P[i][2], yaw: Math.atan2(P[i + 2][0] - P[i][0], P[i + 2][2] - P[i][2]) });
    }, post: () => LIVE.RIV.winCero(), dron: () => vuela(0), pelea: () => vuela(3500), gigante: () => vuela(8300),
  };
  HAZ.cero = HAZ.cero2 = () => dispatchEvent(new KeyboardEvent('keydown', { code: 'Digit0', key: '0' }));   // src/test/cero-key.js
  (async () => {
    if (!id || id === 'mundo') return; await import('./cero-key.js'); await hasta(() => !loading); selPick('ciudad');
    if (id === 'tuto' || id === 'intro') { if (id === 'intro') { await hasta(() => LIVE.INI); await espera(500); LIVE.INI.skip(); } return; }
    start.click(); await espera(700); (HAZ[id] || (() => reta(id)))();
  })();
}
