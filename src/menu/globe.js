// Drift Flip · las cuentas del globo del menú (la Tierra de src/menu/earth.js en vóxeles), sin Three.js: solo arrays.
// Las hace src/menu/globe-worker.js en otro hilo mientras el principal monta la ciudad (src/boot.js lo arranca); src/menu/selector.js hace las mallas.
import { isLand, coast, relief, biome } from './earth.js';
import { city, volcano, river, field, hash } from './earth-detail.js';
const GR = 58, VS = .5;   // radio y vóxel. Medio vóxel: la máscara de tierra es de medio grado, justo un vóxel
const D2R = Math.PI / 180;
const vec = () => ({ x: 0, y: 0, z: 0 }), dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const norm = v => { const k = 1 / (Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z) || 1); v.x *= k; v.y *= k; v.z *= k; return v; };
const noise = v => .5 * Math.sin(2.1 * v.x + 1.3 * v.z + .5) + .38 * Math.sin(3.7 * v.y - 2.2 * v.x + 1.1) + .27 * Math.sin(5.3 * v.z + 4.1 * v.y - .7) + .16 * Math.sin(9.1 * v.x - 7.3 * v.z + 2.3) + .1 * Math.sin(13 * v.y + 11 * v.x);
const fine = v => Math.sin(31 * v.x + 17 * v.y) * Math.sin(23 * v.z - 29 * v.y) + .5 * Math.sin(57 * v.x - 41 * v.z);
const BIO = {   // [suelo, copa], y cuánto se levanta
  grass: [0x6ab85a, 0x5aa84a, 1], taiga: [0x4a8a4a, 0x2f6f3f, 2], tundra: [0x9aa88a, 0xb0b8a0, 1], desert: [0xe8c87a, 0xd8b068, 1],
  savanna: [0xb8b85a, 0xa8a848, 1], jungle: [0x3f9a3a, 0x2a7a2a, 2], ice: [0xf4f8fc, 0xffffff, 1],
};
const LEAF = { jungle: [0x2a7a2a, 0x3f9a3a, 0x1f6a34, 0x58ac3c], taiga: [0x2f6f3f, 0x3a7c48, 0x27603a, 0x44884a], grass: [0x3f8f3a, 0x4a9c40, 0x35803a, 0x5aa84a] };   // copas de los árboles
const TOWER = [0xd8dce4, 0x9aa4b4, 0xc4b8a8, 0x6f7c90, 0xf2e2b0];
const SEA = [0x2a62a0, 0x285c98, 0x2e69a8];
const RING = [.041, .052], CORE = .012;   // anillo pintado de cada sitio

// el globo en sectores, cada uno con sus vértices, su eje (dir) y su apertura (ang) para saltarse los que quedan detrás. slotS/slotV[q]: sector y primer vértice
// del cuadrado q, para teñir los anillos. (Vértices propios y de 4 en 4 bytes: compartir uno solo grande, o 3 bytes sueltos, atasca el primer dibujo)
function globeSectors(pos, nor, col, nq) {
  const N = 3, B = Array.from({ length: 6 * N * N }, () => ({ ids: [], dir: vec() })), v = vec(), cell = t => Math.min(N - 1, Math.floor((t * .5 + .5) * N)), slotS = new Uint8Array(nq), slotV = new Uint32Array(nq);
  const at = q => { const o = q * 12; v.x = pos[o] + pos[o + 6]; v.y = pos[o + 1] + pos[o + 7]; v.z = pos[o + 2] + pos[o + 8]; return norm(v); };   // centro del cuadrado: media de dos esquinas opuestas
  for (let q = 0; q < nq; q++) {
    at(q); const ax = Math.abs(v.x), ay = Math.abs(v.y), az = Math.abs(v.z), m = Math.max(ax, ay, az), f = m === ax ? 0 : m === ay ? 1 : 2;
    const [a, b, c] = f === 0 ? [v.x, v.y, v.z] : f === 1 ? [v.y, v.x, v.z] : [v.z, v.x, v.y], s = B[(f * 2 + (a > 0 ? 1 : 0)) * N * N + cell(b / m) * N + cell(c / m)];
    s.ids.push(q); s.dir.x += v.x; s.dir.y += v.y; s.dir.z += v.z;
  }
  const sectors = B.filter(s => s.ids.length).map((s, si) => {
    norm(s.dir); let min = 1; const n = s.ids.length, P = new Int16Array(n * 16), D = new Int8Array(n * 16), C = new Uint8Array(n * 16).fill(255), ix = new Uint32Array(n * 6);
    s.ids.forEach((q, i) => {
      min = Math.min(min, dot(at(q), s.dir)); slotS[q] = si; slotV[q] = i * 4;
      for (let k = 0; k < 4; k++) for (let a = 0; a < 3; a++) { const o = (q * 4 + k) * 3 + a, t = (i * 4 + k) * 4 + a; P[t] = pos[o]; D[t] = nor[o]; C[t] = col[o]; }
      const v0 = i * 4; ix.set([v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3], i * 6);
    });
    return { P, D, C, ix, dir: s.dir, ang: Math.acos(min) };
  });
  return { sectors, slotS, slotV };
}

// spots: [{ x, y, z, id }], la dirección de cada sitio. Los anillos salen como [primer cuadrado, cuántos, color, centro]
export function buildGlobe(spots) {
  const rings = spots.map(() => ({ cells: [], st: -1 }));
  const cellM = new Map(), v = vec(), BASE_A = .12, GR2 = GR * GR, RIN2 = (GR - VS * 1.05) ** 2, nSpots = spots.length;   // solo se recorre la cáscara esférica
  // celdas en la rejilla de VS (índices enteros) → color; lo que se apila encima también cae en la rejilla, así se pueden quitar las caras tapadas
  const KEY = (i, j, k) => ((i + 256) * 512 + (j + 256)) * 512 + (k + 256);
  const put = (x, y, z, c) => { const key = KEY(Math.round(x / VS), Math.round(y / VS), Math.round(z / VS)); cellM.set(key, c); return key; };
  const addCell = (x, y, z) => {
    const d = Math.hypot(x, y, z); if (d > GR || d <= GR - VS * 1.05) return;
    v.x = x / d; v.y = y / d; v.z = z / d;
    const lat = Math.asin(v.y) / D2R, lon = Math.atan2(v.x, v.z) / D2R;
    let near = -1, ni = 0; for (let i = 0; i < nSpots; i++) { const a = dot(spots[i], v); if (a > near) { near = a; ni = i; } }
    const ang = Math.acos(Math.min(1, near)), site = spots[ni].id;
    let land = isLand(lat, lon), c, up = 0, top = null, mid = null; const hs = hash(Math.round(x / VS), Math.round(y / VS), Math.round(z / VS)), far = ang > .075 && !(site === 'ciudad' && ang < BASE_A * 1.7);   // far: lejos de los sitios, que van despejados
    if (site === 'ciudad' && ang < BASE_A * 1.25) land = true;   // la isla de la ciudad
    if (!land) {
      const cd = coast(lat, lon), pole = Math.abs(lat) > 77;
      c = pole ? 0xe4eef6 : cd <= 1 ? 0x4a9ad0 : cd <= 3 ? 0x3a86c4 : SEA[noise(v) > .3 ? 2 : noise(v) < -.35 ? 1 : 0];   // corrientes: manchas anchas y suaves
      if (!pole && far) {
        const warm = Math.abs(lat) < 27;
        if (cd <= 2 && warm) c = hs > .93 ? 0xf08a7a : cd <= 1 ? 0x58c8d0 : 0x46aed0;   // arrecifes
        else if (cd === 0 && hs > .72) c = 0xe8f4fa;   // espuma
        else if (Math.abs(lat) > 63 && fine(v) > .9 - (Math.abs(lat) - 63) * .05) c = 0xf0f8fc, up = hs > .7 ? 1 : 0, top = 0xffffff;   // hielo a la deriva
      }
      if (site === 'ciudad' && ang < BASE_A * 1.7) c = 0x5ab0d8;   // laguna clara alrededor de la isla
      if (pole && fine(v) > .3) up = 1, top = 0xffffff;
    } else {
      const b = biome(lat, lon), [g0, g1, u] = BIO[b], h = relief(lat, lon), n = fine(v), cd = coast(lat, lon);
      c = g0; up = u; top = n > .4 ? g1 : g0;
      const wet = far && !h && b !== 'ice' ? river(lat, lon) : 0, plot = far && !h && b === 'grass' ? field(lat, lon) : 0, leaf = LEAF[b];
      if (b === 'desert' && n > .6) up = 2, top = 0xd8a858;   // dunas
      if (b === 'grass' && noise(v) > .35) up = 2, top = 0x3f8f3a;   // bosques
      if (far && !h) {   // árboles sueltos: un vóxel más que sus vecinos, cada uno de su verde
        if (plot) up = 1, top = plot;
        else if (leaf && (b !== 'grass' || up === 2)) { top = leaf[hs * 97 % 4 | 0]; mid = leaf[2]; if (hs > .74) up++; if (b === 'taiga' && lat > 61 && hs > .5) top = 0xe8f0f4; }
        else if (b === 'savanna' && hs > .955) up = 3, top = 0x6f8f34, mid = 0x7a5a38;   // acacias
        else if (b === 'desert' && hs > .985) up = 2, top = 0xb87a48;   // peñas
        else if (b === 'tundra' && hs > .8) top = 0xe4ecec;
      }
      if (h) { up = 1 + h * 2; top = h >= 3 ? 0xf4f6fa : h === 2 ? (hs > .8 ? 0xe8ecf0 : n > 0 ? 0x8a8070 : 0x9a8c78) : 0x9a8460; if (h && far && hs > .8) up++; }
      if (cd === 0 && !h && b !== 'ice' && b !== 'tundra') { c = 0xe8d8a0; up = 0; top = null; }   // playa
      if (wet === 2) { c = 0x3f92d0; up = 0; top = null; } else if (wet === 1 && b !== 'tundra' && b !== 'taiga') { up = 1; top = hs > .7 ? 0x3f8f3a : 0x6ab85a; }   // ríos y lagos, con su vega
      const V = far && volcano(v.x, v.y, v.z), T = far && !V && city(v.x, v.y, v.z);
      if (V) { const k = 1 - V[1]; up = 1 + Math.round(k * 9 * V[0].s); top = k > .8 ? 0xff6a20 : k > .68 ? 0x3a2a2a : hs > .88 && k > .3 ? 0xff8a30 : hs > .5 ? 0x5a4a48 : 0x6a5650; if (k > .8) up -= 2; mid = 0x5a4a48; }   // cono con su cráter
      if (T) { const k = 1 - T[1]; c = 0x8a8e98; up = hs > .42 ? 1 + Math.round((k * 5 + 1) * (.35 + .65 * hs) * (.6 + T[0].s * .25)) : 0; top = up ? TOWER[hs * 991 % 5 | 0] : null; mid = hs * 57 % 1 > .5 ? 0xf2d27a : 0x7f8a9c; }   // torres y calles
      if (ang < .07 && up > 1) { up = 1; if (h) top = h >= 3 ? 0xf4f6fa : 0x9a8460; }   // bajo cada sitio el terreno se allana: las montañas no tapan el monumento ni su circuito
      if (site === 'ciudad' && ang > BASE_A * .9 && ang < BASE_A * 1.25) { c = 0xf0e0a8; up = 0; top = null; }   // playa de la isla
    }
    const rs = site === 'ciudad' ? 2 : 1, inRing = ang > RING[0] * rs && ang < RING[1] * rs, inCore = ang < CORE * rs;   // en la isla de la ciudad, el anillo también al doble
    if (inRing || inCore) { up = Math.min(up, land ? 1 : 0); if (up) top = c; }
    let kTop = put(x, y, z, c);
    for (let k = 1; k <= up; k++) kTop = put(x + v.x * VS * k, y + v.y * VS * k, z + v.z * VS * k, k === up ? top : mid ? mid : land ? 0x8a7a5a : 0xdde8f0);
    if (inRing || inCore) rings[ni].cells.push([kTop, up ? top : c, inCore]);
  };
  for (let x = -GR; x <= GR; x += VS) for (let y = -GR; y <= GR; y += VS) {
    const r2 = GR2 - x * x - y * y; if (r2 < 0) continue;
    const zMax = Math.floor(Math.sqrt(r2) / VS) * VS, ri2 = RIN2 - x * x - y * y, zMin = ri2 > 0 ? (Math.floor(Math.sqrt(ri2) / VS) + 1) * VS : 0;   // en la rejilla de VS
    for (let z = zMin; z <= zMax; z += VS) { addCell(x, y, z); if (z > 0) addCell(x, y, -z); }
  }
  // una sola malla con solo las caras que se ven (entre dos celdas vecinas no se dibuja nada): ~4 veces menos triángulos que cubos sueltos
  const FACES = [[1, 0, 0, 0, 1, 0, 0, 0, 1], [-1, 0, 0, 0, 0, 1, 0, 1, 0], [0, 1, 0, 0, 0, 1, 1, 0, 0], [0, -1, 0, 1, 0, 0, 0, 0, 1], [0, 0, 1, 1, 0, 0, 0, 1, 0], [0, 0, -1, 0, 1, 0, 1, 0, 0]];   // normal, u, v (u × v = normal)
  let nq = 0; for (const key of cellM.keys()) for (const F of FACES) if (!cellM.has(key + (F[0] * 512 + F[1]) * 512 + F[2])) nq++;
  const pos = new Int16Array(nq * 12), nor = new Int8Array(nq * 12), col = new Uint8Array(nq * 12), vr = new Map();
  let q = 0;
  for (const [key, c] of cellM) {
    const i = Math.floor(key / 262144) - 256, j = Math.floor(key / 512) % 512 - 256, k = key % 512 - 256, r = c >> 16 & 255, g = c >> 8 & 255, b = c & 255, q0 = q;
    for (const F of FACES) {
      if (cellM.has(key + (F[0] * 512 + F[1]) * 512 + F[2])) continue;
      for (let n = 0; n < 4; n++) {   // en cuartos de VS: centro·2 + normal ± u ± v
        const su = n === 1 || n === 2 ? 1 : -1, sv = n >= 2 ? 1 : -1, o = (q * 4 + n) * 3;
        pos[o] = i * 2 + F[0] + su * F[3] + sv * F[6]; pos[o + 1] = j * 2 + F[1] + su * F[4] + sv * F[7]; pos[o + 2] = k * 2 + F[2] + su * F[5] + sv * F[8];
        nor[o] = F[0] * 127; nor[o + 1] = F[1] * 127; nor[o + 2] = F[2] * 127; col[o] = r; col[o + 1] = g; col[o + 2] = b;
      }
      q++;
    }
    vr.set(key, [q0, q - q0]);
  }
  const { sectors, slotS, slotV } = globeSectors(pos, nor, col, nq);
  for (const r of rings) r.cells = r.cells.map(([key, c, core]) => { const [q0, n] = vr.get(key), sl = []; for (let q = q0; q < q0 + n; q++) sl.push([slotS[q], slotV[q]]); return [sl, c, core]; });
  return { sectors, rings, GR, VS };
}
