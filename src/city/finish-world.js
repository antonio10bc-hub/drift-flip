// Drift Flip · mapa terminado: el decorado quieto se fusiona en pocas mallas, lo que se mueve va con huesos, y se pone la textura de la ciudad.
import { skinAll } from '../render/floor.js';
import { seaLife, setShore, shoreTex } from '../render/sea.js';
import { bake, rebake } from '../core/bake.js';
import { rig } from '../core/rig.js';
import { splitMats } from '../render/still.js';
import { REAL_GLASS, createGlassEnv } from '../render/glass.js';
import { LIVE } from '../game/state.js';

export function finishWorld({ RAND, gl, scene, BOX, part, sky, sun, ground, cityWorld, boxes, CITY, cones, PARKED, TRAFFIC, CRANE, BOSS, car, STAND, WATER, airGroup }) {
  bake(cityWorld, { geo: BOX, chunk: 160 }); rebake(cityWorld);
  // lo que se mueve de una pieza (conos, carteles, rampas hidráulicas, jefe y sus patas, grúa) también se fusiona, pero dentro de su grupo
  Math.random = RAND;   // mundo terminado: a partir de aquí (chispas, sonidos, tráfico...) vuelve el azar normal
  for (const g of [...cones.map(c => c.g), ...LIVE.EX.signs.map(s => s.g), ...LIVE.EX.pops.map(p => p.g), ...(CRANE ? [CRANE.head] : [])]) bake(g, { geo: BOX });
  // y lo que son muchas piezas móviles, en unas pocas mallas con sus grupos como huesos (rig.js): el bicho, los coches aparcados (una por aparcamiento),
  // todo el tráfico y los postes de los carteles (el panel, con su textura, va aparte)
  rig([BOSS.g], { margin: 6 });
  for (const cls of new Set(PARKED.map(P => P.cls))) for (const m of rig(PARKED.filter(P => P.cls === cls).map(P => P.g), { parent: cityWorld, margin: 40, rigid: true })) m.userData.car = true;
  TRAFFIC.fuse(cityWorld);
  for (const s of LIVE.EX.signs) for (const o of s.g.children) if (o.material.map) o.userData.noRig = true;
  rig(LIVE.EX.signs.map(s => s.g), { parent: cityWorld, margin: Infinity, rigid: true });
  setShore(WATER.material, shoreTex([-304, -480, 304, -282], null, boxes.filter(b => b.z - b.hd < -283 && (b.y0 || 0) < 2 && !b.dyn)));   // espuma alrededor de cascos y muelles
  const SEALIFE = seaLife({ parent: cityWorld, toon: CITY.M.toon, part });
  const GLASS = REAL_GLASS ? createGlassEnv({ gl, scene, sky, sun, keep: [cityWorld, ground, WATER], stand: STAND }) : null;   // lo que reflejan los rascacielos
  skinAll(cityWorld, [airGroup, car]);   // textura de la ciudad en lo que no son coches (src/render/floor.js)
  splitMats(cityWorld);   // cada tipo de malla con su material: así Three.js no cambia de sombreador a mitad de fotograma (src/render/still.js)
  // lo quieto no recalcula su matriz en cada fotograma
  cityWorld.updateMatrixWorld(true); for (const o of cityWorld.children) if (!o.userData.dyn) o.traverse(q => { if (!q.userData.dyn) q.matrixAutoUpdate = false; });

  return { SEALIFE, GLASS };
}
