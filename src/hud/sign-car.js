// Drift Flip · el coche de los carteles grandes (DISENO.md §20.13): el mismo coche en 3D y vivo del diálogo de CHISPA (src/car/live-car.js), en el que presenta un duelo
// (src/rivals/duel-film.js), en el de fin de carrera (src/hud/result.js) y en el de barrio descubierto (src/city/barrios.js). Solo hay uno a la vez, así que comparten el hueco y el coche ya montado.
const TALK = 2200;   // ms que «habla» al salir: brinco, motor y faros

// snap(cfg): el coche casi de frente, en una imagen sin fondo: se ve mientras llega el 3D, o si el navegador no puede
export function createSignCar({ LCARS, snap }) {
  let t0 = -1e9, now = ''; const pics = new Map(), car = LCARS.slot(() => performance.now() - t0 < TALK);
  const same = (id, cfg) => id + JSON.stringify(cfg);
  function ready(id, cfg, mine) {   // se monta antes de que haga falta, para que el cartel salga sin tirón; si aún se ve otro cartel, su coche no se toca
    const k = same(id, cfg); if (!pics.has(k)) { if (pics.size > 24) pics.delete(pics.keys().next().value); pics.set(k, snap(cfg)); }
    if (now !== k && (mine || !car.cv.offsetWidth)) { now = k; car.set({ ...cfg }); } return pics.get(k);
  }
  return {
    ready: (id, cfg) => { ready(id, cfg); },
    put(fig, id, cfg) { const i = new Image(); i.alt = ''; i.src = ready(id, cfg, true); fig.replaceChildren(i, car.cv); t0 = performance.now(); },   // fig: la <figure> del cartel
  };
}
