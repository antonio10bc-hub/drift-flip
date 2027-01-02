// Drift Flip · salidas corregidas a mano (DISENO.md §4.5): rampas y barras que, bien hechas, acababan en choque o en el agua.
// Se aplican con la ciudad ya colocada, para que ninguna otra pieza cambie de sitio: cada arreglo es el mínimo que pasa ?autotest=ciudad.
// Ojo: el mapa de `npm run dev` no es idéntico al publicado (el minificador quita llamadas a Math.random que no se usan), así que esto se ajusta
// y se comprueba siempre sobre el build (`vite preview`). Las piezas se buscan por su posición original; si alguna no aparece se avisa en la consola.
const RAMPS = [   // [x, z, giro en radianes, metros hacia delante (negativo: hacia atrás), metros de lado]
  [-63.111, 159.171, 0, -4],
  [-238.697, 65.852, 0, -4],
  [-245.765, 212, -.14, 0],
  [218, -90.356, .14, 0],
  [241.234, 220.83, 0, -4],
  [-160.407, 97.246, 0, -8],
  [-108, 234.769, .28, 0],
  [216, 194, .28, 0],
  [-188, 71.86, 0, -8],
];
const RAILS = [   // [x0, z0, x1, z1 (extremos), { cut: metros que se quitan al final }, { h: altura nueva del final } o { pts: trazado nuevo }]
  [163, -242, 167, -332, { pts: [[162.5, -242, 11.8], [170, -242, 19], [183, -250, 20.5], [188, -264, 20.8], [188, -292, 19.2], [187, -301, 17], [184, -307.5, 14.8], [179, -311, 13], [172, -312, 12], [166, -312, 11.4]] }],   // deja en el carril libre de cubierta
  [-44, -318, -122, -318, { cut: 3 }],
  [-140.4, 120.1, -140.4, 83.1, { h: 55.3 }],   // suelta por encima de la azotea: a menos de 2,2 m el final se afina hasta el suelo (taperRail) y daba en el canto
  [-157, -27, -158, -53, { pts: [[-156.7, -27.2, .12], [-157.6, -30.6, 1.2], [-157.9, -31.5, 1.4], [-158.3, -36, 1.7], [-158.3, -42, 1.7], [-158.8, -46, 1.5], [-160, -50, .8], [-161.2, -52.5, .12]] }],
  [-49, -279, -52, -248, { pts: [[-56.5, -273.6, .12], [-53, -273.2, 1], [-50, -271, 1], [-48.8, -267, 1], [-48.8, -257, 1], [-49.8, -253.5, 1], [-50.8, -251.2, 1], [-52.2, -248, .12]] }],   // gira por el muelle en vez de acabar en el mar
  [-76, 149, -85, 162, { pts: [[-76.24, 148.67, 2.52], [-78.86, 148.97, 3.5], [-81.56, 150.17, 3.5], [-83.51, 152.42, 3.5], [-83.77, 153.27, 3.33], [-84.77, 157.65, 1.73], [-85.2, 162.13, .12]] }],
];

// El aeropuerto (coordenadas del mapa, ya girado): mismo formato
export const AIR_RAMPS = [
  [-240, 662, 0, 5],   // contenedores: la bajada va pegada a la pila (el hueco de 5 m daba contra su canto)
  [-88, 665.5, 0, 0, 2], [-88, 649.5, 0, 0, 2], [-88, 633.5, 0, 0, 2],   // taxis del bordillo: se salta por un lado y se cae junto a la fila, no contra el siguiente
  [-19, 873, .14, 0],   // pasillos rodantes: el salto se aparta del ventanal de las puertas de embarque
  [-27, 545, .14, 0], [-18, 618, -.14, 0], [72.5, 640, .14, 0],   // taxis, coches de alquiler y techo del autobús
  [-213, 551, -.42, 0],
  [-88, 554, .45, 0],   // último salto del parking de llegadas: hacia la calle, no contra las casas del mercado
];
export const AIR_RAILS = [
  [78.4, 869, 56, 869, { cut: 4 }],
  [107, 565, 133, 565, { cut: 4 }],
  [55, 724.4, 67.5, 724.4, { pts: [[55, 724.4, .12], [61, 724.4, 3], [65, 725.2, 5], [68, 727.2, 6], [70, 730, 6.1]] }],   // con la cubierta más alta el salto llegaba a la pared del fondo: suelta hacia la rampa de bajada
  [-220, 544.4, -254, 544.4, { cut: 20 }],   // suelta sobre el andén, no contra su canto
];

const moved = [];   // rampas movidas, para llevar detrás lo que va con ellas

// batch: lote de la ciudad; cada rampa guarda en `parts` qué cajas del lote son suyas: [desde, hasta, desdeBrillo, hastaBrillo]
export function fixRamps(surfs, batch, list = RAMPS) {
  for (const [x, z, turn, ahead, side = 0] of list) {
    const s = surfs.find(s => s.parts && Math.hypot(s.x - x, s.z - z) < .1);
    if (!s) { console.warn('[flow-fixes] no está la rampa', x, z); continue; }
    const X = s.x, Z = s.z, c = Math.cos(turn), n = Math.sin(turn);
    s.x += s.s * ahead + s.c * side; s.z += s.c * ahead - s.s * side; s.yaw += turn; s.s = Math.sin(s.yaw); s.c = Math.cos(s.yaw);
    moved.push({ X, Z, turn, s, c, n });
    const move = e => { const dx = e[4] - X, dz = e[6] - Z; e[4] = s.x + dx * c + dz * n; e[6] = s.z + dz * c - dx * n; e[7] += turn; };
    const [b0, b1, g0, g1] = s.parts;
    for (const e of [...batch.b.slice(b0, b1), ...batch.g.slice(g0, g1)]) { move(e); if (e[8] >= 0) move(batch.h[e[8]]); }
  }
}

// los carteles congelados en src/fixed.js están delante de su rampa: si la rampa se ha movido, van con ella
export function followRamp(p) {
  for (const { X, Z, turn, s, c, n } of moved) {
    const dx = p.x - X, dz = p.z - Z, fx = Math.sin(s.yaw - turn), fz = Math.cos(s.yaw - turn), ahead = dx * fx + dz * fz;
    if (Math.cos(s.yaw - turn - p.yaw) > .99 && ahead > 0 && ahead < 20 && Math.abs(dx * fz - dz * fx) < .5) return { ...p, x: s.x + dx * c + dz * n, z: s.z + dz * c - dx * n, yaw: p.yaw + turn };
  }
  return p;
}

export function fixRails(rails, railGeo, list = RAILS) {
  for (const [x0, z0, x1, z1, fix] of list) {
    const r = rails.find(r => { const a = r.segs[0], e = r.segs.at(-1); return !r.moving && Math.hypot(a.ax - x0, a.az - z0) < 1 && Math.hypot(e.ax + e.dx * e.len - x1, e.az + e.dz * e.len - z1) < 1; });
    if (!r) { console.warn('[flow-fixes] no está la barra', x0, z0, x1, z1); continue; }
    let pts = fix.pts;
    if (!pts) {
      const e = r.segs.at(-1), l = e.len - (fix.cut || 0);
      pts = [...r.segs.map(g => [g.ax, g.az, g.ah]), [e.ax + e.dx * l, e.az + e.dz * l, fix.h ?? e.ah + e.dh * l]];
    }
    Object.assign(r, railGeo(pts, false, r.np));
  }
}
