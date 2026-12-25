// Drift Flip · lo que hace que el globo del menú se parezca a la Tierra de cerca (DISENO.md §16.10): ríos, lagos, ciudades con sus torres, volcanes,
// árboles sueltos, campos de cultivo, arrecifes y hielo a la deriva. Solo datos y cuentas, sin Three.js: lo usa src/menu/globe.js en su hilo.
const D2R = Math.PI / 180;
const vec = (la, lo) => { const a = la * D2R, o = lo * D2R; return [Math.cos(a) * Math.sin(o), Math.sin(a), Math.cos(a) * Math.cos(o)]; };
const inB = (la, lo, b) => la >= b[0] && la <= b[1] && lo >= b[2] && lo <= b[3];

// ríos: [ancho en grados, [lat, lon]…] de la fuente a la boca
const RIVERS = [
  [.5, [-4.5, -73], [-3.3, -68], [-3, -62], [-2.2, -56], [-1.8, -52.5], [0, -50]], [.3, [-15, -60], [-9, -63], [-3.4, -59]], [.32, [-20, -51], [-27, -56], [-31, -60], [-34, -58.6]],   // Amazonas, Madeira y Paraná
  [.4, [1, 32], [5, 31.7], [9.5, 31], [15.6, 32.5], [19, 32.8], [22, 31.6], [26, 32.6], [30, 31.1], [31.4, 30.8]],   // Nilo
  [.42, [-10, 26], [-4, 26], [1, 24], [1.8, 20], [-3, 16.5], [-6, 12.6]], [.32, [10, -10], [14, -5], [16.8, -2], [13, 3], [8, 6.5], [4.6, 6]], [.32, [-14, 23], [-17.8, 26], [-16, 30], [-18.6, 36]],   // Congo, Níger y Zambeze
  [.4, [47, -94], [43, -91], [38.8, -90.4], [34, -91], [30, -90.3], [29.2, -89.4]], [.3, [47, -111], [47.5, -103], [43, -98], [39, -94.6], [38.8, -90.4]], [.3, [61, -117], [65, -127], [69, -135]],   // Misisipi, Misuri y Mackenzie
  [.3, [48, 9], [48.2, 16.4], [45, 19.6], [44, 26], [45.2, 29.4]], [.34, [57, 34], [56, 44], [53, 49], [48.6, 45], [46, 48]], [.36, [50, 87], [56, 84], [61, 69], [66, 67]], [.36, [52, 94], [60, 90], [66, 87], [71, 83]], [.36, [54, 108], [60, 118], [62, 130], [68, 124], [72, 127]],   // Danubio, Volga, Obi, Yeniséi y Lena
  [.36, [32, 98], [28, 103], [30, 107], [30, 112], [31, 117], [31.8, 121]], [.32, [35, 98], [38, 105], [40.6, 109], [35, 111], [37.6, 118.6]], [.32, [30, 79], [26, 83], [25, 87], [23, 90]], [.3, [32, 80], [34, 73], [29, 70.6], [24.4, 67.8]], [.3, [28, 98.6], [18, 103], [14, 106], [10, 106.4]], [.3, [-36, 147], [-34, 142], [-35.4, 139.2]],   // Yangtsé, Amarillo, Ganges, Indo, Mekong y Murray
];
// lagos: [lat, lon, medio alto, medio ancho, giro]
const LAKES = [[47.6, -88, .9, 3.2, 0], [44, -87, 2.4, .9, 0], [44.8, -82.4, 1.6, 1.2, 0], [42.2, -81, .5, 2, .3], [43.6, -77.8, .45, 1.6, .1], [52, -98, 2, .8, 0], [61.5, -114, .7, 2.6, 0], [66, -121, 1, 2.2, 0],
  [-1, 33, 1.5, 1.4, 0], [-6, 29.7, 2.6, .45, 0], [-12, 34.5, 2.2, .45, 0], [13, 14, .7, .7, 0], [53.6, 108, 2.8, .5, -.8], [61, 31.4, .9, .8, 0], [45, 60, .9, .8, 0], [46.4, 75, .5, 2.4, 0], [-15.8, -69.4, .6, .9, 0]];
// ciudades: [lat, lon, tamaño 1…3]
const CITIES = [[40.7, -74, 3], [41.9, -87.7, 2], [34, -118, 2], [29.8, -95.4, 2], [43.7, -79.4, 1], [47.6, -122.3, 1], [25.8, -80.4, 1], [33.4, -112, 1], [39.7, -105, 1], [19.4, -99.1, 3], [4.7, -74, 1], [-12, -76.8, 1], [-34.6, -58.6, 2], [-33.4, -70.6, 1], [-15.8, -47.9, 1], [-3.7, -38.6, 1],
  [51.5, -.2, 3], [48.8, 2.3, 2], [40.4, -3.7, 2], [52.5, 13.4, 2], [59.3, 18, 1], [55.7, 37.6, 3], [50.4, 30.5, 1], [53.3, -6.4, 1], [30, 31.2, 2], [6.5, 3.4, 2], [-1.3, 36.8, 0], [-26.2, 28, 2], [-33.9, 18.6, 1], [33.6, -7.5, 1], [14.7, -17.3, 1], [9, 38.7, 1],
  [25.2, 55.3, 2], [24.7, 46.7, 1], [35.7, 51.4, 2], [19, 73, 2], [28.6, 77.2, 2], [13, 80, 1], [13.7, 100.5, 2], [3.1, 101.7, 2], [-6.2, 106.8, 2], [31.2, 121.4, 3], [22.6, 114, 2], [30.6, 104, 1], [37.5, 127, 2], [14.6, 121, 1], [55, 83, 1], [43, 132, 1], [-37.8, 145, 2], [-32, 116, 1], [-36.9, 174.8, 1]].map(([a, o, s]) => ({ v: vec(a, o), r: .012 + s * .0045, s }));
export const VOLCANOES = [[63.8, -19, 1], [19.4, -155.5, 1.2], [-8.3, 121, 1], [55.8, 160.6, 1.2], [-1.5, -78.4, .8], [-39.2, 175.6, .8], [15.2, -90.6, .8], [3.6, 98, .8], [-77, 167, 1.2]].map(([lat, lon, s]) => ({ lat, lon, v: vec(lat, lon), r: .03 * s, s }));
// comarcas de cultivo: el mosaico de campos que se ve desde el aire
const FARMS = [[36, 49, -102, -82], [44, 56, -2, 35], [30, 38, 108, 119], [22, 30, 74, 86], [-38, -30, -66, -57], [-36, -30, 141, 149]];

const near = (L, x, y, z) => { let b = null, bd = 9; for (const o of L) { const d = 1 - (o.v[0] * x + o.v[1] * y + o.v[2] * z); if (d < bd) { bd = d; b = o; } } return [b, Math.sqrt(2 * Math.max(0, bd))]; };
export const city = (x, y, z) => { const [c, a] = near(CITIES, x, y, z); return a < c.r ? [c, a / c.r] : null; };
export const volcano = (x, y, z) => { const [c, a] = near(VOLCANOES, x, y, z); return a < c.r ? [c, a / c.r] : null; };
const RB = RIVERS.map(([w, ...P]) => ({ w, P, b: [Math.min(...P.map(p => p[0])) - 1.5, Math.max(...P.map(p => p[0])) + 1.5, Math.min(...P.map(p => p[1])) - 2, Math.max(...P.map(p => p[1])) + 2] }));
// 0: nada · 1: orilla (verde aunque sea desierto) · 2: agua
export function river(la, lo) {
  let r = 0; const k = Math.cos(la * D2R), wob = Math.sin(la * 2.3 + lo * 1.7) * .25;   // un poco de meandro
  for (const { w, P, b } of RB) {
    if (!inB(la, lo, b)) continue;
    for (let i = 1; i < P.length; i++) {
      const a = P[i - 1], c = P[i], ax = (a[1] - lo) * k, ay = a[0] - la, dx = (c[1] - a[1]) * k, dy = c[0] - a[0], t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy))), d = Math.abs(Math.hypot(ax + dx * t, ay + dy * t) + wob * Math.sin(t * Math.PI));
      if (d < w) return 2; if (d < w + .7) r = 1;
    }
  }
  for (const [a, o, h, w, g] of LAKES) { const y = la - a, x = (lo - o) * k, u = x * Math.cos(g) + y * Math.sin(g), v = y * Math.cos(g) - x * Math.sin(g), d = (u / w) ** 2 + (v / h) ** 2; if (d < 1) return 2; if (d < 1.5) r = 1; }
  return r;
}
// color de una parcela, o 0 si ahí no se cultiva
const FIELD = [0xd8c050, 0x8cc850, 0xb89858, 0x5fa848, 0xe8d878, 0x78b848];
export function field(la, lo) {
  if (!FARMS.some(b => inB(la, lo, b))) return 0;
  const i = Math.floor(la / 1.7), j = Math.floor((lo + i * .8) / 2.3), h = hash(i, j, 7); return h < .45 ? FIELD[Math.floor(h * 100) % FIELD.length] : 0;
}
export const hash = (i, j, k) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 2147483647 ^ 5); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
