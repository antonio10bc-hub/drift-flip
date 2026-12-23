// Drift Flip · LA CAZA DE FOTOS (DISENO.md §17.8): qué se puede cazar y si de verdad sale en la foto.
// Cada pieza: pts(G) da los puntos del bicho donde se dibuja ahora mismo (null = no está) y r su radio en metros. Cuenta si al menos la mitad
// de los puntos cae dentro del encuadre sin un edificio, tu coche ni otro bicho grande delante y se ve lo bastante grande (min: radio en pantalla / media altura).
import { Vector3, Matrix4 } from 'three';
const loc = (g, L) => L.map(([x, y, z]) => new Vector3(x, y, z).applyMatrix4(_m.compose(g.position, g.quaternion, g.scale)));
const _m = new Matrix4(), P = (...a) => new Vector3(...a);
const sil = d => `<svg viewBox="0 0 48 32" aria-hidden="true">${d}</svg>`;
const scene = (G, n) => G.AIR.A?.anchors.find(a => a.type === 'escena' && a.n === n);
export const CAZA = [
  { id: 'bicho', name: 'EL GRAN BICHO', clue: 'PASEA POR LAS CALLES DEL PARQUE', r: 16, root: G => G.city, pts: G => loc(G.BOSS.g, [[0, 6, -26], [0, 11, -12], [0, 13, -3], [0, 9, 8], [0, 8, 18]]),
    svg: sil('<path d="M2 21l9-7 4-5h1l-1-6 5 5 3-7 4 7 5-5-1 7 4 5 4 1 5 0 2 4-2 3h-7l-3 1v6h-5v-5H17v5h-5v-7l-5-1z"/>') },
  { id: 'ballena', name: 'LA BALLENA DEL CANAL', clue: 'SALE A RESPIRAR JUNTO AL MUELLE', r: 9, root: G => G.city, pts: G => G.LOC.WHALE.y > -1.5 && loc(G.LOC.WHALE.g, [[0, 1.6, -6], [0, 2, 0], [0, 1.6, 6]]),
    svg: sil('<path d="M3 5l6 2 5-2-1 5-3 3c2 5 5 6 9 4 5-4 10-6 16-5 7 1 11 5 11 9 0 5-6 8-15 8-13 0-21-5-24-16L3 10z"/><path d="M34 9V5c0-3-4-3-5-1M34 9V5c0-3 4-3 5-1" fill="none" stroke="currentColor" stroke-width="2"/>') },
  { id: 'delfines', name: 'LOS DELFINES', clue: 'SALTAN EN FILA, MAR ADENTRO', r: 1.6, min: .016, need: 1, root: G => G.SEA.G, pts: G => G.SEA.pod.filter(p => p.m.visible && p.m.position.y > .2).map(p => p.m.position.clone()),
    svg: sil('<path d="M5 25C7 13 16 6 26 8l3-5 3 7c5 2 8 6 9 10l5 3-6 1c-6-5-11-7-17-6l-1 6-4-5c-5 1-8 4-10 9l1 3-5-3-5 1z"/>') },
  { id: 'lejos', name: 'LA BALLENA DE MAR ADENTRO', clue: 'MIRA AL HORIZONTE DESDE EL PUERTO', r: 9, min: .07, root: G => G.SEA.G, pts: G => G.SEA.whale.visible && G.SEA.whale.position.y > -1.5 && loc(G.SEA.whale, [[0, 1.6, -5], [0, 2, 0], [0, 1.6, 6]]),
    svg: sil('<path d="M14 28C9 18 14 6 27 2c5-1 9 1 9 5 0 6-4 9-6 13 4 0 6 2 7 5-5 1-9-1-11-3-2 2-3 4-3 6z"/><path d="M2 28h44v2H2zM6 24l3 3M41 23l-3 4" stroke="currentColor" stroke-width="2"/>') },
  { id: 'dirigible', name: 'EL DIRIGIBLE', clue: 'DA VUELTAS SOBRE LA CIUDAD', r: 17, root: G => G.city, pts: G => loc(G.LOC.BLIMP.g, [[0, 3, -13], [0, 3, -5], [0, 3, 5], [0, 3, 13], [0, -10, 0]]),
    svg: sil('<path d="M2 5h6l3 3c4-3 9-4 15-4 11 0 20 4 20 9s-9 9-20 9c-6 0-11-1-15-4l-3 3H2l3-8z"/><path d="M19 24h14l-2 5H21z"/>') },
  { id: 'monorrail', name: 'EL MONORRAÍL', clue: 'RUEDA POR SU VIGA, SOBRE LAS CALLES', r: 14, root: G => G.city, pts: G => G.LOC.TRAIN?.cars.map(c => c.g.position.clone().setY(c.g.position.y + 1.6)),
    svg: sil('<path d="M2 8h12v11H2zM16 8h13v11H16zM31 8h9l6 7v4H31z"/><path d="M0 21h48v3H0zM8 24h4v8H8zM36 24h4v8h-4z"/>') },
  { id: 'grua', name: 'LA GRÚA IMÁN', clue: 'EN EL PATIO DE CHATARRA DEL POLÍGONO', r: 14, need: 3, root: G => G.city, pts: G => G.CRANE && loc(G.CRANE.head, [[0, 1, 0], [0, 1, G.CRANE.arm / 2], [0, 0, G.CRANE.arm], [0, G.CRANE.magY - 34, G.CRANE.arm]]),
    svg: sil('<path d="M8 5l4-4 4 4h30v4H16v23h-7V9H2V5z"/><path d="M40 9h2v8h-2zM35 17h12v5H35z"/>') },
  { id: 'drones', name: 'LOS DRONES', clue: 'DE NOCHE, SOBRE LA PAGODA. PRUEBA EL OJO DE PEZ', r: 45, root: G => G.DRONES?.root, pts: G => G.DRONES.formed && [P(-245, 255, 245), P(-245, 235, 245), P(-245, 275, 245)],
    svg: sil([[24, 3], [18, 7], [30, 7], [13, 12], [24, 12], [35, 12], [10, 18], [19, 18], [29, 18], [38, 18], [14, 24], [24, 24], [34, 24], [20, 29], [28, 29]].map(([x, y]) => `<rect x="${x - 1.7}" y="${y - 1.7}" width="3.4" height="3.4"/>`).join('')) },
  { id: 'combo', name: 'LA CIUDAD CON ×10', clue: 'LLEGA A UN COMBO ×10 Y PARA EL TIEMPO', scene: G => G.party(),
    svg: sil('<path d="M1 32V17h7V9h7v8h4V4h9v11h4v-5h7v9h8v13z"/><path d="M41 1l1.5 3.5L46 6l-3.500 1.500L41 11l-1.500-3.500L36 6l3.500-1.500z"/>') },
  { id: 'zepelin', name: 'EL ZEPELÍN CORREO', clue: 'VUELA SOBRE LA CUBIERTA DE LA TERMINAL', r: 18, root: G => G.air, pts: G => G.AIR.H && loc(G.AIR.H.Z.g, [[0, 3, -14], [0, 3, -5], [0, 3, 5], [0, 3, 14], [0, -9, 0]]),
    svg: sil('<path d="M2 2h6l4 5c4-2 9-3 14-3 9 0 15 3 20 9l-7 1 5 3c-5 4-11 5-18 5-5 0-10-1-14-3l-4 5H2l3-11z"/><path d="M17 23h16v4H17zM22 28h5v4h-5z"/>') },
  { id: 'escuadrilla', name: 'LA ESCUADRILLA', clue: 'CADA POCO PASA JUNTO A LA TORRE DE CONTROL', r: 14, min: .05, need: 3, root: G => G.air, pts: G => G.AIR.Q?.J.on && G.AIR.Q.planes.filter(p => !p.r.off).map(p => P(p.o.x, p.o.y - 2, p.o.z)),
    svg: sil([[2, 17], [16, 9], [30, 1]].map(([x, y]) => `<path transform="translate(${x} ${y})" d="M0 5l3 0 2 3h4L6 2h3l5 6h3l1 1.500-1 1.500h-3l-5 4H6l3-4H3z"/>`).join('')) },
  { id: 'pinguinos', name: 'LOS PINGÜINOS FUGADOS', clue: 'SE ESCAPARON DE SU CAJÓN, EN CARGA', r: 5, root: G => G.air, pts: G => { const f = G.AIR.H?.fuga; return f && [[5, 0], [-3, 0], [1, 3.6], [1, -3.6]].map(([x, z]) => P(f[0] + x, .8, f[1] + z)); },
    svg: sil([2, 17, 32].map((x, i) => `<path transform="translate(${x} ${i % 2 ? 1 : 5})" d="M7 0c4 0 5 3 5 6l3 0-3 2c2 5 2 11 0 15l2 2H0l2-2C0 18 0 11 2 7c0-4 1-7 5-7z"/>`).join('')) },
  { id: 'pato', name: 'EL PATO REQUISADO', clue: 'LA ADUANA LO TIENE ENCIMA DE UNAS CAJAS', r: 2.4, root: G => G.air, pts: G => { const a = scene(G, 'requisado'); return a && [P(a.x - .3, 3.9, a.z + 1), P(a.x - .3, 5.1, a.z + 1.7)]; },
    svg: sil('<path d="M30 1c5 0 8 3 8 7l7 2-1 3-7 1c0 2-1 3-2 5 3 7-3 12-12 12H14C7 31 3 26 3 18c4 3 9 3 15 1 4-1 6-3 5-6-3-6 1-12 7-12z"/>') },
  { id: 'platillo', name: 'EL PLATILLO', clue: 'EN HANGARES: AQUÍ NO HAY NADA', r: 5, root: G => G.air, pts: G => { const a = scene(G, 'platillo'); return a && [P(a.x, 3.2, a.z), P(a.x + 3, 1.8, a.z), P(a.x + 1, 1.8, a.z + 3.4), P(a.x + 1, 1.8, a.z - 3.4)]; },
    svg: sil('<path d="M24 3c6 0 10 4 10 9 8 1 13 3 13 6s-10 7-23 7S1 21 1 18s5-5 13-6c0-5 4-9 10-9z"/><path d="M12 26l-4 6h3l4-5zM36 26l4 6h-3l-4-5z"/>') },
  { id: 'gato', name: 'EL GATO DORMIDO', clue: 'SE ECHA LA SIESTA SOBRE UN MOTOR, EN HANGARES', r: .9, min: .1, root: G => G.air, pts: G => { const a = scene(G, 'descanso'); return a && [P(a.x - 3.2, 2.4, a.z + 1.2)]; },
    svg: sil('<path d="M4 21C4 12 13 8 24 9l4 2 2-6 4 4h5l4-4 1 9c1 6-2 9-7 10H14c4 2 9 2 14 2v4C14 31 4 29 4 21z"/>') },
  { id: 'apuros', name: 'EL AVIÓN EN APUROS', clue: 'ATERRIZA ARDIENDO DE VEZ EN CUANDO, EN LA PISTA', r: 15, root: G => G.air, pts: G => { const x = G.AIR.X, j = x?.jets()[0]; return j && [[-11, 0], [0, 0], [12, 0], [0, 5], [0, -5]].map(([a, b]) => P(j.x + a, x.E.y + 4, j.z + b)); },
    svg: sil('<path d="M2 12h5l4 6h9L13 5h5l12 13h9c4 0 7 2 7 4s-3 4-7 4H9z"/><path d="M20 28c-1-2 1-3 1-5 3 1 3 3 5 3 0-2 2-3 2-4 3 3 4 7 1 10h-7c-1-1-2-2-2-4z"/>') },
];

const seen = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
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
