// Drift Flip · LA CAZA DE FOTOS (DISENO.md §17.8): qué se puede cazar y si de verdad sale en la foto.
// Cada pieza: pts(G) da los puntos del bicho donde se dibuja ahora mismo (null = no está) y r su radio en metros. Cuenta si al menos la mitad
// de los puntos cae dentro del encuadre sin un edificio, tu coche ni otro bicho grande delante y se ve lo bastante grande (min: radio en pantalla / media altura).
import { Vector3, Matrix4 } from 'three';
const loc = (g, L) => L.map(([x, y, z]) => new Vector3(x, y, z).applyMatrix4(_m.compose(g.position, g.quaternion, g.scale)));
const _m = new Matrix4(), P = (...a) => new Vector3(...a);
const scene = (G, n) => G.AIR.A?.anchors.find(a => a.type === 'escena' && a.n === n);
// zone: el barrio donde buscarlo, para enseñarlo en el mapa desde el ÁLBUM
export const CAZA = [
  { id: 'bicho', name: 'EL GRAN BICHO', zone: 'parque', clue: 'PASEA POR LAS CALLES DEL PARQUE', r: 16, root: G => G.city, pts: G => loc(G.BOSS.g, [[0, 6, -26], [0, 11, -12], [0, 13, -3], [0, 9, 8], [0, 8, 18]]) },
  { id: 'ballena', name: 'LA BALLENA DEL CANAL', zone: 'puerto', clue: 'SALE A RESPIRAR JUNTO AL MUELLE', r: 9, root: G => G.city, pts: G => G.LOC.WHALE.y > -1.5 && loc(G.LOC.WHALE.g, [[0, 1.6, -6], [0, 2, 0], [0, 1.6, 6]]) },
  { id: 'delfines', name: 'LOS DELFINES', zone: 'puerto', clue: 'SALTAN EN FILA, MAR ADENTRO', r: 1.6, min: .016, need: 1, root: G => G.SEA.G, pts: G => G.SEA.pod.filter(p => p.m.visible && p.m.position.y > .2).map(p => p.m.position.clone()) },
  { id: 'lejos', name: 'LA BALLENA DE MAR ADENTRO', zone: 'puerto', clue: 'MIRA AL HORIZONTE DESDE EL PUERTO', r: 9, min: .07, root: G => G.SEA.G, pts: G => G.SEA.whale.visible && G.SEA.whale.position.y > -1.5 && loc(G.SEA.whale, [[0, 1.6, -5], [0, 2, 0], [0, 1.6, 6]]) },
  { id: 'dirigible', name: 'EL DIRIGIBLE', zone: 'centro', clue: 'DA VUELTAS SOBRE LA CIUDAD', r: 17, root: G => G.city, pts: G => loc(G.LOC.BLIMP.g, [[0, 3, -13], [0, 3, -5], [0, 3, 5], [0, 3, 13], [0, -10, 0]]) },
  { id: 'monorrail', name: 'EL MONORRAÍL', zone: 'centro', clue: 'RUEDA POR SU VIGA, SOBRE LAS CALLES', r: 14, root: G => G.city, pts: G => G.LOC.TRAIN?.cars.map(c => c.g.position.clone().setY(c.g.position.y + 1.6)) },
  { id: 'grua', name: 'LA GRÚA IMÁN', zone: 'poligono', clue: 'EN EL PATIO DE CHATARRA DEL POLÍGONO', r: 14, need: 3, root: G => G.city, pts: G => G.CRANE && loc(G.CRANE.head, [[0, 1, 0], [0, 1, G.CRANE.arm / 2], [0, 0, G.CRANE.arm], [0, G.CRANE.magY - 34, G.CRANE.arm]]) },
  { id: 'drones', name: 'LOS DRONES', zone: 'centro', clue: 'DE NOCHE, SOBRE LA PAGODA. PRUEBA EL OJO DE PEZ', r: 45, root: G => G.DRONES?.root, pts: G => G.DRONES.formed && [P(-245, 255, 245), P(-245, 235, 245), P(-245, 275, 245)] },
  { id: 'combo', name: 'LA CIUDAD CON ×10', clue: 'LLEGA A UN COMBO ×10 Y PARA EL TIEMPO', scene: G => G.party() },
  { id: 'zepelin', name: 'EL ZEPELÍN CORREO', zone: 'terminal', clue: 'VUELA SOBRE LA CUBIERTA DE LA TERMINAL', r: 18, root: G => G.air, pts: G => G.AIR.H && loc(G.AIR.H.Z.g, [[0, 3, -14], [0, 3, -5], [0, 3, 5], [0, 3, 14], [0, -9, 0]]) },
  { id: 'escuadrilla', name: 'LA ESCUADRILLA', zone: 'pistas', clue: 'CADA POCO PASA JUNTO A LA TORRE DE CONTROL', r: 14, min: .05, need: 3, root: G => G.air, pts: G => G.AIR.Q?.J.on && G.AIR.Q.planes.filter(p => !p.r.off).map(p => P(p.o.x, p.o.y - 2, p.o.z)) },
  { id: 'pinguinos', name: 'LOS PINGÜINOS FUGADOS', zone: 'carga', clue: 'SE ESCAPARON DE SU CAJÓN, EN CARGA', r: 5, root: G => G.air, pts: G => { const f = G.AIR.H?.fuga; return f && [[5, 0], [-3, 0], [1, 3.6], [1, -3.6]].map(([x, z]) => P(f[0] + x, .8, f[1] + z)); } },
  { id: 'pato', name: 'EL PATO REQUISADO', zone: 'carga', clue: 'LA ADUANA LO TIENE ENCIMA DE UNAS CAJAS', r: 2.4, root: G => G.air, pts: G => { const a = scene(G, 'requisado'); return a && [P(a.x - .3, 3.9, a.z + 1), P(a.x - .3, 5.1, a.z + 1.7)]; } },
  { id: 'platillo', name: 'EL PLATILLO', zone: 'hangares', clue: 'EN HANGARES: AQUÍ NO HAY NADA', r: 5, root: G => G.air, pts: G => { const a = scene(G, 'platillo'); return a && [P(a.x, 3.2, a.z), P(a.x + 3, 1.8, a.z), P(a.x + 1, 1.8, a.z + 3.4), P(a.x + 1, 1.8, a.z - 3.4)]; } },
  { id: 'gato', name: 'EL GATO DORMIDO', zone: 'hangares', clue: 'SE ECHA LA SIESTA SOBRE UN MOTOR, EN HANGARES', r: .9, min: .1, root: G => G.air, pts: G => { const a = scene(G, 'descanso'); return a && [P(a.x - 3.2, 2.4, a.z + 1.2)]; } },
  { id: 'apuros', name: 'EL AVIÓN EN APUROS', zone: 'pistas', clue: 'ATERRIZA ARDIENDO DE VEZ EN CUANDO, EN LA PISTA', r: 15, root: G => G.air, pts: G => { const x = G.AIR.X, j = x?.jets()[0]; return j && [[-11, 0], [0, 0], [12, 0], [0, 5], [0, -5]].map(([a, b]) => P(j.x + a, x.E.y + 4, j.z + b)); } },
];

const seen = o => { for (; o; o = o.parent) if (!o.visible && !o.userData.bones) return false; return true; };   // bones: la caja de los huesos está siempre escondida (still.js)
// G: lo del juego (city, air, BOSS, LOC, SEA, CRANE, DRONES, AIR, party()) · clear(a, b, all): ¿nada entre a y b? (all: también lo que no choca, como los árboles)
export function createHunt({ camera, G, car, clear }) {
  const _v = new Vector3(), _a = new Vector3(), _b = new Vector3(), _i = new Matrix4();
  // tu coche delante: el segmento contra su caja, en sus propios ejes
  const byCar = p => {
    _a.copy(p).applyMatrix4(_i); _b.copy(camera.position).applyMatrix4(_i).sub(_a); let t0 = 0, t1 = 1;
    for (const [k, lo, hi] of [['x', -1, 1], ['y', .1, 1.35], ['z', -2.2, 2.2]]) { const d = _b[k] || 1e-9, u = (lo - _a[k]) / d, v = (hi - _a[k]) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); }
    return t0 < t1;
  };
  const near = (p, q) => { _a.copy(camera.position).sub(p); const t = _b.copy(q).sub(p).dot(_a) / _a.lengthSq(); return t > 0 && t < 1 ? _b.sub(_a.multiplyScalar(t)).length() : 1e9; };   // de q al segmento p → cámara
  // frame: ancho del recorte respecto al de la pantalla (foto vertical) · fish: ojo de pez, que se come los bordes
  return function scan({ frame = 1, fish = 0 } = {}) {
    const out = [], edge = fish ? .78 : .96, half = Math.tan(camera.fov * Math.PI / 360); camera.updateMatrixWorld(); car.updateMatrixWorld(); _i.copy(car.matrixWorld).invert();
    const here = CAZA.map(s => { const root = !s.scene && s.root(G), pts = root && seen(root) && s.pts(G); return pts && pts.length ? pts : null; }), big = CAZA.map((s, i) => here[i] && s.r >= 9 && s.r < 20 && !s.min ? here[i] : null);
    CAZA.forEach((s, si) => {
      if (s.scene) { if (s.scene(G)) out.push({ id: s.id, x: .5, y: .5, h: 1 }); return; }
      const pts = here[si]; if (!pts) return;
      let n = 0, x = 0, y = 0, d = 0;
      for (const p of pts) {
        _v.copy(p).applyMatrix4(camera.matrixWorldInverse); const z = -_v.z; if (z < .5) continue;
        _v.copy(p).project(camera); const px = _v.x / frame; if (Math.abs(px) > edge || Math.abs(_v.y) > edge || byCar(p) || !clear(p, camera.position, s.r >= 9 || !!s.min && s.r > 1) || big.some((L, k) => L && k !== si && L.some(q => near(p, q) < Math.min(6, CAZA[k].r * .35)))) continue;
        n++; x += px; y += _v.y; d += z;
      }
      if (n < (s.need || Math.ceil(pts.length / 2))) return;
      const h = s.r / (d / n) / half; if (h < (s.min || .13)) return;
      out.push({ id: s.id, x: (x / n + 1) / 2, y: (1 - y / n) / 2, h });
    });
    return out;
  };
}
