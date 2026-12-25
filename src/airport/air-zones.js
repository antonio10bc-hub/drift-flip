// Drift Flip · LOS EDIFICIOS DEL AEROPUERTO (DISENO.md §12.1): cada zona con su arquitectura, sus colores y su gente. Se construye al final, en coordenadas de la
// pieza (entrada en z = -32), sobre los huecos que dejan los recorridos: `casa` no levanta nada encima de una rampa, una barra u otra caja.
//   Terminal: blanco y cristal, tiendas y salas. Llegadas: amarillo taxi, hotel y aparcamiento. Hangares: óxido y verde. Carga: naranja y azul. Plataforma: una aerolínea por puerta.
import { AIR_DZ } from '../city/city-grid.js';
import { makeArch } from './air-arch.js';
import { PEOPLE } from './air-barrio.js';

const HP = Math.PI / 2, WHITE = 0xf4f0e8, INK = 0x1a1c28, STEEL = 0x5a6070, YEL = 0xf2c230, RED = 0xd83a4a, GREEN = 0x4a9a6a, RUST = 0xb0603a, ORANGE = 0xe8803a, BLUE = 0x3a6ab8, AQUA = 0x3ae0e0, PINK = 0xff5aa0, GOLD = 0xffd060;
// las aerolíneas: nombre, color de la cola, color del detalle
const LINES = [['NIMBO', 0x3a8ae8, WHITE], ['FENIX', 0xe8503a, GOLD], ['KOALA', 0x3aa06a, WHITE], ['LUNA AIR', 0x7a4ac8, 0xffd8f0], ['SOLAR', 0xf0a030, INK], ['MAREA', 0x20a0a8, WHITE]];
const ZC = 640 + AIR_DZ, ROOF = { x: 126, z0: ZC - 114, z1: ZC + 112, y: 14.8 };

export function buildZones(K, lit, dz) {
  const { seedAt, setT, W, solid, deco, palm, suitcases, stanchions, cone, drums, pallets, cart, brk, BR, list, cones, boxes, surfs, rails, pieces } = K;
  const A = makeArch({ deco, solid, W, lit, dz }), { edif, sign, face, stall, lights, awning, pick, rnd } = A, FLIP = { e: 'o', o: 'e', n: 'n', s: 's' }; let m = 1, T0 = '';
  const flat = (w, d, c, x, z, y = .08) => deco(w, .02, d, c, m * x, y, z, 0, false), glow = (w, h, d, c, x, y, z) => deco(w, h, d, c, m * x, y, z, 0, false, true);
  const gente = (x, z, n = 1, y = 0, r = 1.8) => { for (let k = 0; k < n; k++) { const [X, Z] = W(m * x + rnd(-r, r) * (n > 1), z + rnd(-r, r) * (n > 1)); PEOPLE.push([X, Z, rnd(0, 6.28), y]); } };
  // ¿está libre el rectángulo? (en coordenadas de la celda) mira cajas, rampas con su frenada y barras; los trastos rompibles se quitan
  const libre = (x, z, w, d, pad = .6, h = 6, seco = false) => {   // seco: solo mira, sin avisar ni quitar trastos.   // lo que pasa a más de 5 m por encima (tren, cubierta, tirolinas) no estorba
    const [cx, cz] = W(m * x, z), [ax, az] = W(m * x + w / 2, z + d / 2), hw = Math.abs(ax - cx) + pad, hd = Math.abs(az - cz) + pad;
    if (boxes.some(b => !((b.y0 || 0) > h + 5) && Math.abs(b.x - cx) < b.hw + hw - .4 && Math.abs(b.z - cz) < b.hd + hd - .4 && (seco || why('caja', b.x, b.z, b.hw, b.hd, b.h, b.y0), true))) return false;
    for (const q of surfs) { if (Math.hypot(q.x - cx, q.z - cz) > 110 || q.b > 8) continue; for (let u = -2; u <= (q.end || q.L) + 1; u += 1) for (const v of [-q.w / 2, 0, q.w / 2]) if ((q.b || 0) + (q.H || 0) * Math.max(0, u) / q.L < h + 5 && Math.abs(q.x + q.s * u + q.c * v - cx) < hw && Math.abs(q.z + q.c * u - q.s * v - cz) < hd) return seco || why('rampa', q.x, q.z, q.b, q.H), false; }
    for (const r of rails) { if (r.maxx < cx - hw - 2 || r.minx > cx + hw + 2 || r.maxz < cz - hd - 2 || r.minz > cz + hd + 2) continue; for (const g of r.segs) for (let t = 0; t <= g.len; t += 1) if ((g.ah ?? 0) < h + 5 && Math.abs(g.ax + g.dx * t - cx) < hw + 1.2 && Math.abs(g.az + g.dz * t - cz) < hd + 1.2) return seco || why('barra', g.ax, g.az, g.ah), false; }
    if (seco) return true;
    for (let i = list.length - 1; i >= 0; i--) { const o = list[i]; if (Math.abs(o.x - cx) > hw + o.r || Math.abs(o.z - cz) > hd + o.r) continue; [BR.b, BR.h, BR.g].forEach((L, k) => { for (let j = o.st[k]; j < o.en[k]; j++) { L[j][0] = L[j][1] = L[j][2] = 0; } }); list.splice(i, 1); }
    for (let i = cones.length - 1; i >= 0; i--) if (Math.abs(cones[i][0] - cx) < hw + 1 && Math.abs(cones[i][1] - cz) < hd + 1) cones.splice(i, 1);
    return true;
  };
  const why = (...a) => console.warn('[ZONAS]', T0, ...a);   // algo estorba: el edificio no se levanta y el arranque lo avisa
  const NO = Object.assign(() => {}, { len: 1, lit() {} });
  const casa = (x, z, w, d, h, c, o = {}) => {
    if (!o.skin && !libre(x, z, w, d, .6, h)) { why('sin sitio', x, z, w, d); return { n: NO, s: NO, e: NO, o: NO }; }
    const sw = q => q && Object.fromEntries(Object.entries(q).map(([k, v]) => [m < 0 ? FLIP[k] : k, v]));
    const P = edif(m * x, z, w, d, h, c, { ...o, shops: o.shops && sw(o.shops), by: sw(o.by), sides: o.sides && [...o.sides].map(k => m < 0 ? FLIP[k] : k).join('') });
    return { n: P.n || NO, s: P.s || NO, e: (m < 0 ? P.o : P.e) || NO, o: (m < 0 ? P.e : P.o) || NO };
  };
  const cara = (x, z, w, d, s) => face(m * x, z, w, d, m < 0 ? FLIP[s] : s);
  // trasera de mostradores y cabinas: zócalo, franja y vallas publicitarias de viajes (nada de muros grises)
  A.STY.liso = (p, y0, h, c) => { p(p.len, .5, .12, 0x9aa8bc, 0, .25, .05); p(p.len, .25, .14, 0x3a8ae8, 0, h - .3, .05); if (p.len < 8 || y0 > 1) return; const n = Math.floor(p.len / 7.5); for (let k = 0; k < n; k++) { const u = (k + .5) * p.len / n - p.len / 2, q = pick(LINES), t = k % 3; p(5.6, 3, .14, q[1], u, 2.4, .05, true); p(5.2, .9, .1, t === 1 ? 0x2a7a9a : t ? 0xe8c070 : 0x3a8a5a, u, 1.4, .1, true); if (t === 0) { p(1.6, 1.4, .1, WHITE, u - 1, 2.3, .12, true); p(1, .8, .1, WHITE, u - 1, 3.2, .12, true); p(1.6, .7, .1, 0x2f6a4a, u + 1.4, 1.9, .12, true); } else if (t === 1) { p(1.2, 1.2, .1, GOLD, u + 1.5, 3.1, .1, true); p(2.2, .35, .1, WHITE, u - .8, 1.7, .13, true); p(.2, 1.3, .1, WHITE, u - .8, 2.4, .13, true); } else { p(.3, 1.6, .1, 0x7a5a3a, u - 1.2, 2.2, .12, true); p(1.6, .4, .1, 0x2f8a4a, u - 1.2, 3.1, .13, true); p(1, 1, .1, 0xffe0a0, u + 1.5, 3.1, .1, true); } p(5.8, .16, .3, WHITE, u, 4, .06); } };
  // tienda baja de interior: cuerpo claro y escaparates en un lado
  const tiendas = (x, z, w, d, c, lado, T, h = 5) => { const P = casa(x, z, w, d, h, c, { st: 'liso', y0: 4.2, sides: lado, roof: false, shops: { [lado]: T } }); if (P.n !== NO || P.s !== NO || P.e !== NO || P.o !== NO) for (const s of 'nseo') if (s !== lado) A.STY.liso(cara(x, z, w, d, s), 0, h, c); return P; };
  const bancada = (x, z, n, alX = false, c = 0x3a5a8a) => { for (let k = 0; k < n; k++) { const u = (k - (n - 1) / 2) * 1.1; deco(alX ? .95 : 1, .16, alX ? 1 : .95, c, m * (x + (alX ? u : 0)), .55, z + (alX ? 0 : u), 0, false); deco(alX ? .95 : .14, .8, alX ? .14 : .95, c, m * (x + (alX ? u : .5)), .95, z + (alX ? .5 : u), 0, false); } deco(alX ? n * 1.1 : .3, .4, alX ? .3 : n * 1.1, STEEL, m * x, .25, z, 0, false); };
  const mesa = (x, z, c) => brk(m * x, z, 1.1, 1.3, [c, WHITE], (B, X, Z) => { B.box(1.3, .1, 1.3, WHITE, X, .85, Z); B.box(.16, .85, .16, INK, X, .42, Z, 0, false); for (const a of [-1.1, 1.1]) B.box(.55, .5, .55, c, X + a, .25, Z); });
  const planta = (x, z) => brk(m * x, z, .7, 2.4, [0x4f9a4a, WHITE], (B, X, Z) => { B.box(1, .9, 1, WHITE, X, .45, Z); B.box(1.5, 1.4, 1.5, 0x4f9a4a, X, 1.6, Z); });
  // pantalla de vuelos: filas ámbar sobre negro
  const vuelos = (p, u, y, w = 5) => { p(w, 2.6, .2, 0x10121c, u, y, .1, false, true); for (let k = 0; k < 5; k++) { p(w * .3, .16, .06, 0xffc850, u - w * .3, y + .9 - k * .45, .24, true); p(w * .26, .16, .06, 0xffe8a8, u + w * .04, y + .9 - k * .45, .24, true); p(w * .16, .16, .06, k === 2 ? 0xff5a5a : 0x6aff8a, u + w * .34, y + .9 - k * .45, .24, true); } };
  // cartel colgado del techo de la terminal: letra de la sala y nombre, por las dos caras
  const cuelga = (x, z, L, str, c, y = 11.4) => { const w = Math.max(9, str.length * 1.55 + 5); deco(w, 2.5, .5, 0x1c2c4a, m * x, y, z); for (const e of [-.36, .36]) deco(.14, ROOF.y - y - 1, .14, STEEL, m * x + w * e, (ROOF.y + y + 1) / 2, z, 0, false); for (const s of ['n', 's']) { const p = face(m * x, z, w, .5, s); p(2, 2, .1, c, -w / 2 + 1.4, y, .04, true); sign(p, L, -w / 2 + 1.4, y, .3, INK, { o: .16 }); sign(p, str, 1.2, y, .34, WHITE, { o: .12 }); } };
  // aparcamiento en altura: plantas abiertas con coches asomando
  A.STY.parking = (p, y0, h, c) => { const fl = Math.max(1, Math.round((h - y0) / 3.2)); for (let f = 0; f < fl; f++) { const y = y0 + f * 3.2; p(p.len - .8, 1.5, .12, 0x20222c, 0, y + 2.2, .03); p(p.len, .16, .3, YEL, 0, y + 1.4, .08); for (let u = -p.len / 2 + 2; u < p.len / 2 - 1.6; u += 2.9) if (A.rnd(0, 1) < .7) { p(1.9, .55, .2, pick([RED, BLUE, 0xe8e8ee, 0x3a3c48, GREEN, YEL]), u, y + 1.7, .08); p(1.5, .4, .16, 0x7ab0c8, u, y + 2.15, .08); } p.lit(p.len - 1, .3, 0, y + 2.85, 0xe8f4ff, .14); for (let u = -p.len / 2; u <= p.len / 2 + .1; u += p.len / Math.max(1, Math.round(p.len / 7))) p(.6, 3.2, .3, 0xc8ccd4, Math.max(-p.len / 2 + .3, Math.min(p.len / 2 - .3, u)), y + 1.6, .06); } };
  // chapa ondulada con ventanas altas y puerta: naves grandes
  const chapa = (p, h, c, { hueco = 0, z0 = 0 } = {}) => { for (let u = -p.len / 2 + 2; u < p.len / 2; u += 4) { if (Math.abs(u) < hueco) continue; p(.5, h - 1, .3, c, u, h / 2 + z0, .1); if (Math.abs(u + 2) > hueco && u + 2 < p.len / 2 - 1) { p(2.6, 1.3, .12, 0x7ab8d8, u + 2, h - 2.6, .05); p.lit(2.4, 1.1, u + 2, h - 2.6, 0xffe0a0); } } };
  // avión de línea aparcado con los colores de la casa
  const avion = (x, z, [n, c, c2]) => {
    if (!libre(x, z, 18, 12, .2)) { why('avión sin sitio', x, z); return; }
    solid(18, 3.2, 3.4, WHITE, m * x, z, 1, true, true); deco(18.1, .5, 3.5, c, m * x, 2, z, 0, false); deco(2.6, 2.6, 2.8, WHITE, m * (x + 10.2), 2.5, z); deco(.3, .6, 2.2, 0x2a3a5a, m * (x + 11.4), 3.1, z, 0, false); deco(3.2, 4, .5, c, m * (x - 7.8), 6, z); deco(2, 2, .56, c2, m * (x - 7.8), 6.4, z, 0, false); deco(2.4, .3, 7, WHITE, m * (x - 8), 4.4, z);
    solid(4, .5, 14, 0xd8dce4, m * x, z, 1.1, true, true); for (const s of [-1, 1]) { deco(3, 1.4, 1.4, c, m * (x + 1), .95, z + s * 4.4); } for (const [a, b] of [[7, 0], [-1, 1.2], [-1, -1.2]]) deco(.7, 1, .5, INK, m * (x + a), .5, z + b, 0, false);
    for (const s of ['n', 's']) { const p = cara(x, z, 18, 3.4, s); for (let u = -6; u < 7; u += 1.2) { p(.5, .55, .06, 0x2a3a5a, u, 3.1, .02); } sign(p, n, 0, 3.85, .13, c, { glow: false, o: .06 }); }
  };
  const celda = (i, j, f) => { const p = pieces.find(q => q.cell[0] === i && q.cell[1] === j); if (!p) return; T0 = i + ':' + j; const d = ((p.yout - p.yin + Math.PI * 5) % (Math.PI * 2)) - Math.PI; m = Math.abs(d) > .5 && d < 0 ? -1 : 1; seedAt('a:z' + i + ',' + j); setT(p.cx, p.cz, p.yin, 1); f(); m = 1; };

  // ===================== TERMINAL =====================
  setT(0, 0, 0, 1); seedAt('a:z-techo');
  const TINT = { '0,9': 0xb8d0f0, '1,9': 0xf0d0b0, '1,10': 0xd8d8e4, '1,11': 0xc8c0e8, '0,11': 0xc0e4e8, '-1,11': 0xb8d8f8, '-1,10': 0xf0c8d8, '-1,9': 0xc4e4bc };
  for (const k in TINT) { const [i, j] = k.split(',').map(Number), x = i * 80, z = j * 80; deco(58, .1, 58, TINT[k], x, ROOF.y - .06, z, 0, false, true); for (let u = -24; u <= 24; u += 12) { deco(58, .5, .7, WHITE, x, ROOF.y - .35, z + u, 0, false); for (const v of [-19, 0, 19]) if (u < 24) deco(9, .12, 1.1, 0xfffbe8, x + v, ROOF.y - .2, z + u + 6, 0, false, true); } }
  for (const s of [-1, 1]) for (const [w, d, x, z] of [[4, 226, s * 40, ZC - 1], [4, 226, s * 120, ZC - 1], [252, 4, 0, ZC + s * 40]]) deco(w, .08, d, 0x8ec8dc, x, ROOF.y - .05, z, 0, false, true);
  // muro cortina: cristal colgado del borde de la cubierta. Por debajo de 9 m sigue abierto por los cuatro lados
  for (const s of ['n', 's', 'e', 'o']) {
    const p = face(0, (ROOF.z0 + ROOF.z1) / 2, 252, 226, s), H = 5.4, y = ROOF.y - H / 2, corta = s === 's' ? 111 : 999;   // al sur entran las rampas de salidas
    const L = corta < 900 ? 222 : p.len; p(L, H, .3, 0x8ecce4, 0, y, -.1, false, true); p(L, .5, .7, WHITE, 0, y - H / 2, .1, false, true); p(L, .18, .4, 0x3a8ae8, 0, y + .4, .06);
    for (let u = -L / 2 + 4; u < L / 2; u += 8) { p(.4, H, .5, WHITE, u, y, .1); p(7, 1.5, .1, (u / 8 | 0) % 3 ? 0x6ab0d0 : 0xb8e4f4, u + 4 > L / 2 ? u - 4 : u + 4, y + 1.6, .07); if (u + 4 < L / 2) p.lit(7, 4.4, u + 4, y, pick([0xffe8b8, 0xffd890, 0xd8f0ff]), .12); }
    if (s === 's') { sign(p, 'TERMINAL', 0, y + .1, .82, WHITE, { board: 0x1c3a6a, o: .5 }); for (const e of [-1, 1]) sign(p, 'SALIDAS', e * 78, y, .5, YEL, { board: INK, o: .5 }); }
    else if (s === 'n') LINES.forEach(([n, c, c2], k) => { const u = (k - 2.5) * 38; p(26, 4, .3, c, u, y, .3, false, true); sign(p, n, u + 3.5, y, .5, c2, { o: .56 }); p(4, 3, .1, WHITE, u - 10, y, .5); sign(p, 'A' + (k + 1), u - 10, y, .38, INK, { o: .6 }); });
    else for (const u of [-70, 70]) sign(p, u < 0 ? 'LLEGADAS' : 'PUERTAS', s === 'e' ? -u : u, y, .55, WHITE, { board: 0x1c3a6a, o: .5 });
  }
  celda(0, 9, () => {   // facturación: una aerolínea por mostrador, con su cinta y su cola
    cuelga(0, -25, 'A', 'CHECK-IN', YEL);
    for (const s of [-1, 1]) { const P = casa(s * 18.5, 0, 6, 34, 5.4, 0xe4ecf4, { st: 'liso', y0: 0, roof: false }), p = P[s < 0 ? 'e' : 'o'];
      for (let k = 0; k < 3; k++) { const [n, c, c2] = LINES[k + (s > 0 ? 3 : 0)], u = (k - 1) * 11; p(10.4, 3.2, .2, c, u, 3.4, .06); sign(p, n, u, 3.9, .24, c2, { o: .24 }); p(2.4, 1.3, .3, INK, u + 3, 1, .1); p(2.7, .24, .5, 0x9aa2ae, u + 3, .3, .2); p(3.4, 1.1, .2, 0x10121c, u - 2.4, 2.5, .2); p(3, .2, .1, 0xffc850, u - 2.4, 2.6, .34, true); }
      for (const z of [-11, 0, 11]) { gente(s * 14.2, z + 1.5, 1); gente(s * 5.6, z, 3, 0, 1.1); } }
    for (const z of [-22, 23]) for (const s of [-1, 1]) planta(s * 13, z);
  });
  celda(1, 9, () => {   // patio de comidas junto a las escaleras mecánicas
    cuelga(4, 13, 'B', 'FOOD', ORANGE);
    tiendas(-13, 21.6, 15, 7, 0xf4e4d0, 's', [[-3.7, 7, { sign: 'BURGER', c: RED, s: .2 }], [3.7, 7, { sign: 'TACOS', c: GREEN, s: .2 }]]);
    for (const [x, z] of [[-14, 13], [-9, 14], [-4, 14.5], [-14, 5], [-13.6, -3]]) { mesa(x, z, pick([RED, ORANGE, YEL])); gente(x, z + 1.4, 1); } gente(-12, 16.4, 4, 0, 2.6); planta(10, 23);
  });
  celda(1, 10, () => {   // seguridad: cabinas, escáneres y gente descalza
    cuelga(0, -25, 'C', 'CONTROL', AQUA);
    for (const s of [-1, 1]) { const P = casa(s * 20, 0, 6, 30, 5, 0xc8d4e0, { st: 'liso', y0: 0, roof: false }), p = P[s < 0 ? 'e' : 'o']; for (const u of [-10, 0, 10]) { p(7.6, 2.2, .14, 0x2a4a6a, u, 2.8, .04); p.lit(7.4, 2, u, 2.8, 0xbfe8ff); p(7.8, .3, .3, 0x5ad06a, u, 4.3, .1, true); p(.14, 2.2, .2, WHITE, u, 2.8, .06); }
      for (const z of [-12, 2]) { deco(2, 2.4, .5, 0xd8dce4, s * 13, 1.2, z); deco(1.5, 2, .52, 0x3a4a6a, s * 13, 1.2, z, 0, false); gente(s * 13, z + 2.6, 2, 0, 1); gente(s * 10, z - 2, 2, 0, 1); } bancada(s * 15.6, 11, 5); }
  });
  celda(1, 11, () => {   // sala VIP con vistas a la pista
    cuelga(6, 14, 'D', 'LOUNGE', 0xd8b0ff);
    const P = casa(12, 22.5, 19, 6, 5, 0x3a2a4a, { st: 'liso', y0: 0, roof: false }); for (const u of [-6, 0, 6]) { P.s(5.4, 3, .14, 0xc8a0e0, u, 2, .04); P.s.lit(6, 2.8, u, 2, 0xffc8f0); P.s(.14, 3, .2, GOLD, u, 2, .06); } sign(P.s, 'VIP', 0, 4.6, .26, GOLD, { o: .3 }); flat(20, 5, 0x6a3a7a, 14, 16.4);
    for (const x of [7, 12, 17, 22]) { deco(2, .8, 1.6, 0x8a4ab0, m * x, .5, 17); deco(2, 1.2, .4, 0x7a3aa0, m * x, .9, 17.8, 0, false); } gente(14, 14.6, 4, 0, 4);
  });
  celda(0, 11, () => {   // la calle comercial, con pasillos rodantes en medio
    cuelga(0, -25, 'E', 'PUERTAS A', 0x8ad8f0);
    tiendas(-20, 0, 7, 36, 0xe8f0f4, 'e', [[-13, 8, { sign: 'LIBROS', c: BLUE, s: .22 }], [-4.4, 8, { sign: 'CAFE', c: 0x8a5a3a }], [4.4, 8, { sign: 'JUGUETE', c: 0xe05a9a, s: .2 }], [13, 8, { sign: 'RELOJ', c: INK }]]);
    tiendas(20, 0, 7, 36, 0xe8f0f4, 'o', [[-13, 8, { sign: 'MOVIL', c: 0x20a0a8 }], [-4.4, 8, { sign: 'BAR', c: RED }], [4.4, 8, { sign: 'GAFAS', c: ORANGE }], [13, 8, { sign: 'MODA', c: 0x7a4ac8 }]]);
    for (const s of [-1, 1]) for (const z of [-13, -4, 5, 14]) gente(s * 14, z, 2, 0, 1.4); for (const z of [-6, 6]) { bancada(0, z, 4, true); gente(0, z + 1.8, 1); } planta(-13, 21); planta(13, -21);
  });
  celda(-1, 11, () => {   // puertas de embarque: mostrador, cola y bancos
    cuelga(6, 14, 'F', 'PUERTA A3', YEL);
    for (const [x, z, k] of [[-14, 0, 1], [-13, -14, 2]]) { const [n, c, c2] = LINES[k]; if (!libre(x, z, 2, 5)) continue; solid(2, 1.2, 5, c, m * x, z, 0, true); deco(.3, 3, 5, c, m * (x - 1.4), 3, z); const p = cara(x - 1.4, z, .3, 5, 'e'); sign(p, n, 0, 3.7, .15, c2, { o: .14 }); p(3.6, 1.1, .1, 0x10121c, 0, 2.4, .06); p(3, .2, .1, 0xffc850, 0, 2.5, .12, true); gente(x + 3, z, 4, 0, 1.5); }
    for (const z of [6, 11]) bancada(-8, z, 6, true, RED); gente(-6, 8.6, 3);
  });
  celda(-1, 10, () => {   // libre de impuestos: los escaparates caros
    cuelga(0, -25, 'G', 'DUTY FREE', PINK);
    tiendas(-22, 0, 6, 36, 0xf8ecf4, 'e', [[-12, 11, { sign: 'PERFUME', c: 0xd85a90 }], [0, 11, { sign: 'ORO', c: 0xc89a30, sc: WHITE }], [12, 11, { sign: 'CHOCO', c: 0x6a3a2a }]]);
    tiendas(22, 0, 6, 36, 0xf8ecf4, 'o', [[-12, 11, { sign: 'VINOS', c: 0x8a2a4a }], [0, 11, { sign: 'BOLSOS', c: 0x3a8a9a }], [12, 11, { sign: 'GOLF', c: GREEN }]]);
    for (const s of [-1, 1]) for (const z of [-12, 1, 12]) gente(s * 16.6, z, 2, 0, 1.2);
  });
  celda(-1, 9, () => {   // jardín: invernadero con cafetería y fuente
    cuelga(4, 14, 'H', 'JARDIN', 0x8aff7a);
    tiendas(-22, -9, 7, 22, 0xdce8d0, 'e', [[-5.4, 9, { sign: 'CAFE', c: GREEN }], [5.4, 9, { sign: 'FLORES', c: 0xe06a9a, s: .2 }]]); for (const [x, z] of [[-14.6, -15], [-14.6, -8], [-14.6, -1]]) { mesa(x, z, GREEN); gente(x, z + 1.4, 1); }
    if (libre(4, 20, 9, 9)) { solid(9, .9, 9, 0xd8d4c8, m * 4, 20, 0, true, true); flat(7.6, 7.6, 0x58c8e8, 4, 20, .92); deco(1.6, 2.6, 1.6, WHITE, m * 4, 1.6, 20); for (const [a, b] of [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]]) glow(.4, 1.8, .4, 0xc8f4ff, 4 + a, 1.9, 20 + b); } gente(12, 20, 3); gente(-4, 22, 2);
  });

  // ===================== LLEGADAS =====================
  celda(-1, 8, () => {   // el bordillo: el hotel del aeropuerto a un lado y la sala de llegadas al otro
    const P = casa(-21, 0, 10, 44, 22, 0xf0d8a0, { st: 'hotel', y0: 4.6, trim: WHITE, shops: { e: [[-13, 10, { sign: 'CAFE', c: 0xc88a20 }], [0, 10, { sign: 'LOBBY', c: 0x3a4a6a }], [13, 10, { sign: 'SPA', c: 0x3a9a9a }]] } });
    for (const s of ['n', 's']) sign(P[s], 'HOTEL', 0, 20, .44, YEL, { board: INK, o: .5 }); sign(P.e, 'AEROTEL', 0, 20, .7, YEL, { board: INK, o: .5 });
    tiendas(23, 0, 6, 40, 0xf4ecd4, 'o', [[-13, 12, { sign: 'LLEGADAS', c: YEL, sc: INK }], [0, 12, { sign: 'CAMBIO', c: GREEN }], [13, 12, { sign: 'PRENSA', c: RED }]], 6); gente(-13, -8, 3); gente(-13, 8, 3); gente(18.6, -4, 2); gente(18.6, 10, 2);
  });
  celda(-1, 7, () => {   // aparcamiento en altura con torre de la P
    const P = casa(-22, -8, 9, 32, 13.4, 0xc4c8d0, { st: 'parking', y0: 0, trim: YEL, roof: false }); void P; sign(cara(-22, -8, 9, 32, 'e'), 'PARKING', 0, 11.6, .56, YEL, { board: 0x2a4a9a, o: .5 }); for (const s of ['n', 's']) sign(cara(-22, -8, 9, 32, s), 'P', 0, 11, .7, WHITE, { board: 0x2a4a9a, o: .5 });
    for (const [x, z, w, d, h] of [[-2, -4, 22, 20, 4], [-2, 20, 22, 8, 8]]) for (const s of ['e', 'o']) A.STY.parking(cara(x, z, w, d, s), 0, h - .2, 0xc4c8d0);
    gente(-15, -14, 2);
  });
  celda(0, 7, () => {   // central de taxis
    const P = casa(-2.6, -1.8, 7, 7, 5.6, YEL, { st: 'liso', y0: 0, roof: true }); for (const s of ['n', 's', 'e', 'o']) { P[s](P[s].len - 1.6, 1.9, .14, 0x2a3a5a, 0, 2.2, .04); P[s].lit(P[s].len - 1.8, 1.7, 0, 2.2, 0xffe0a0); for (let u = -P[s].len / 2 + .5, k = 0; u < P[s].len / 2; u += 1, k++) P[s](.98, .5, .1, k & 1 ? INK : WHITE, u, 3.8, .05); sign(P[s], 'TAXI', 0, 4.9, .22, INK, { board: YEL, o: .4 }); } gente(-8, -6, 3);
  });
  celda(0, 8, () => {   // alquiler de coches: tres casas pegadas, cada una con su color
    casa(3, 23.5, 42, 6, 7.4, 0xf0e8d8, { st: 'nave', y0: 4.4, trim: ORANGE, sides: 'nseo', shops: { s: [[-14, 13, { sign: 'RENT', c: ORANGE }], [0, 13, { sign: 'AUTO GO', c: GREEN }], [14, 13, { sign: 'LUXE', c: INK, sc: GOLD }]] } }); for (const x of [-10, 4, 16]) gente(x, 18.6, 2);
    const P = cara(18, -20, 5, 5, 'n'); sign(P, 'KEYS', 0, 3.7, .2, WHITE, { board: ORANGE, o: .3 });
  });
  celda(1, 8, () => {   // estación de autobuses
    const P = casa(-20, 2, 11, 40, 8.6, 0xf4f0e0, { st: 'nave', y0: 4.6, trim: BLUE, shops: { e: [[-14, 11, { sign: 'BILLETES', c: BLUE, s: .2 }], [0, 11, { sign: 'TIENDA', c: RED, s: .2 }], [14, 11, { sign: 'BAR', c: GREEN }]] } }); sign(P.e, 'AUTOBUSES', 0, 9.6, .56, YEL, { board: 0x1c2c5a, o: .3 });
    for (const z of [-14, 0, 12]) { bancada(-11.6, z, 5); gente(-10.4, z, 2); } for (const z of [-20, 6]) { deco(.2, 3.4, .2, STEEL, -10, 1.7, z, 0, false); vuelos(face(-10, z, 5, .4, 's'), 0, 4, 4.4); }
  });
  celda(1, 7, () => {   // helipuerto: hotel con vistas, rosa y dorado
    const P = casa(12, 23, 28, 7, 17, 0xe8a890, { st: 'hotel', y0: 4.4, trim: 0xfff0e0, shops: { s: [[-7, 10, { sign: 'BUFFET', c: 0xc85a4a }], [6, 10, { sign: 'VIAJES', c: BLUE }]] } }); for (const s of ['n', 's']) sign(P[s], 'SKY HOTEL', 0, 18.6, .5, PINK, { board: 0x3a1a34, o: -.3 }); gente(4, 17.6, 3); suitcases(m * 18, 17.6);
  });

  // ===================== HANGARES =====================
  const N = { st: 'nave', y0: 0 }, bidones = (x, z) => drums(m * x, z), palets = (x, z, n) => pallets(m * x, z, n), motor = (x, z) => { if (!libre(x, z, 3, 5)) return; solid(2.6, 2.6, 4.4, 0xd8dce4, m * x, z, .5); deco(2, 2, .2, INK, m * x, 1.8, z + 2.2, 0, false); deco(.7, .7, .3, WHITE, m * x, 1.8, z + 2.3, 0, false); deco(2.66, .4, 4.46, RUST, m * x, 1.8, z, 0, false); };
  celda(2, 7, () => { const P = casa(15.5, 24.2, 19, 5.6, 9, RUST, { ...N, trim: GREEN }); sign(P.s, 'AERO WORKS', 0, 9.9, .4, 0xf4e4c0, { board: 0x2a4a3a, o: .1 }); bidones(-19, 17); motor(18, 17.6); gente(8, 19, 3); gente(-20.4, -8, 2); });
  celda(3, 7, () => { const P = cara(8, 11, 30, 3, 's'); void P; for (const [x, z] of [[-23.6, 23.4], [22, 24]]) { if (!libre(x, z, 3, 3)) continue; solid(1, 12, 1, STEEL, m * x, z); deco(2.2, 6, 2.2, 0xe8803a, m * x, 9, z); deco(2.3, 1.4, 2.3, WHITE, m * x, 9, z, 0, false); } });
  celda(3, 8, () => {   // aeroclub de las avionetas
    const P = casa(-22, 0, 8, 44, 6.4, 0x6a9a78, { ...N, trim: 0xf4e4c0 }); sign(P.e, 'AERO CLUB', 0, 7.4, .5, 0xf4e4c0, { board: RUST, o: .1 }); casa(22.5, -6, 7, 30, 5.6, 0xc87a4a, { ...N, trim: GREEN, odd: true }); stall(m * 20, 15, RUST); mesa(-15.4, 12, GREEN); mesa(-15.4, 6, GREEN); gente(-15.6, 9, 4); gente(16.4, -4, 2); bidones(-15.6, -20);
  });
  celda(3, 9, () => { for (const s of [-1, 1]) { const [X, Z] = W(s * 22, 4), b = boxes.find(q => Math.abs(q.x - X) < 1.5 && Math.abs(q.z - Z) < 1.5 && q.h > 5); if (!b) continue; const p = face(s * 22, 4, 4.4, 40, s < 0 ? 'o' : 'e'); A.STY.nave(p, 0, b.h - .2, RUST, { trim: GREEN }); sign(p, 'HANGAR 4', 0, b.h + 1.3, .44, 0xf4e4c0, { board: RUST, o: .1 }); } });
  celda(3, 10, () => { const P = casa(10, 22.4, 32, 8, 9.4, 0x8a5a44, { ...N, trim: YEL }); sign(P.s, 'MOTORES', 0, 10.3, .5, YEL, { board: 0x2a3a34, o: .1 }); for (const x of [2, 9, 16]) motor(x, 13); bidones(23, 14); gente(6, 16.6, 3); casa(-24.6, -6, 4.6, 30, 5.4, 0x7a9a7a, { ...N, trim: RUST }); });
  celda(2, 10, () => { const P = casa(21, 19, 10, 9, 7, 0xc83a3a, { ...N, trim: WHITE }); sign(P.s, 'BOMBEROS', 0, 7.9, .29, WHITE, { board: 0x7a1a24, o: .1 }); casa(-23, -4, 6, 26, 5.6, 0x7a9a7a, { ...N, trim: RUST, odd: true }); gente(20, 12.6, 3); bidones(-18, 18); });
  celda(2, 9, () => { for (const s of [-1, 1]) { const P = casa(s * 21.5, 0, 9, 40, s < 0 ? 7.4 : 5.8, s < 0 ? 0xb87850 : 0x7a9a7a, { ...N, trim: s < 0 ? GREEN : RUST, odd: s > 0 }); if (s < 0) sign(P.e, 'TEST LAB', 0, 8.3, .46, LIMA, { board: INK, o: .1 }); gente(s * 15.4, 6, 2); } motor(-14.6, -12); bidones(15, -14); });
  celda(2, 8, () => { const P = casa(23, 0, 6.4, 40, 6, 0xb87850, { ...N, trim: YEL }); sign(P.o, 'FUEL', 0, 7, .5, YEL, { board: RED, o: .1 }); casa(-24, 0, 5, 40, 4.6, 0x7a9a7a, { ...N, trim: RUST }); gente(17.4, 12, 2); });
  // la nave gigante: chapa de óxido y verde, ventanas altas y el número en la pared
  setT(0, 0, 0, 1); seedAt('a:z-nave');
  for (const s of ['e', 'o']) { const p = face(200, 788 + AIR_DZ, 116, 140, s); chapa(p, 18.6, RUST, { hueco: s === 'o' ? 21 : 0 }); for (const u of s === 'o' ? [-46, 46] : [-46, 0, 46]) { p(16, 9, .2, 0x3a6a4a, u, 7.4, .26); sign(p, 'H' + (u < 0 ? 1 : u ? 2 : 3), u, 7.6, 1.3, 0xf4e4c0, { o: .44 }); } }

  // ===================== CARGA =====================
  const C = { st: 'nave', y0: 0 }, contenedor = (x, z, c, n = 1) => { if (!libre(x, z, 3, 7)) return; for (let k = 0; k < n; k++) { const col = k ? pick([ORANGE, BLUE, GREEN]) : c; solid(2.8, 2.8, 6.6, col, m * x, z, k * 2.8, true, true); for (let v = -2.6; v <= 2.6; v += 1.3) deco(2.88, 2.3, .16, INK, m * x, k * 2.8 + 1.4, z + v, 0, false); } };
  celda(-2, 7, () => { const P = casa(3, 24, 44, 5.6, 11, ORANGE, { ...C, trim: BLUE }); sign(P.n, 'CARGO', 0, 9, .8, WHITE, { board: BLUE, o: .4 }); sign(P.s, 'CARGO CITY', 4, 9.2, .6, WHITE, { board: BLUE, o: .4 }); casa(-24.4, -9.5, 5, 33, 11, BLUE, { ...C, trim: ORANGE, odd: true }); gente(8, 18.6, 2); palets(20, 7); });
  celda(-3, 7, () => { const P = casa(7.5, 25.4, 31, 4, 9.6, 0x4a78b8, { ...C, trim: ORANGE }); sign(P.s, 'EXPRESS', 0, 10.4, .54, ORANGE, { board: INK, o: .1 }); casa(-25.2, -11, 4, 26, 9.6, ORANGE, { ...C, trim: BLUE }); });
  celda(-3, 8, () => { const P = casa(-24, 4, 6, 40, 8.8, 0xe8d8b8, { ...C, trim: BLUE }); sign(P.e, 'ADUANA', 0, 9.8, .6, WHITE, { board: 0x2a4a7a, o: .1 }); casa(22.6, -14, 8, 22, 7, 0x4a78b8, { ...C, trim: ORANGE, odd: true }); gente(-12, 12, 3); deco(.4, 1.2, .4, RED, -9.6, .6, 20); contenedor(12, 20, ORANGE, 2); });
  celda(-3, 9, () => { for (const s of [-1, 1]) { const p = face(s * 6, 0, 3, 40, s < 0 ? 'o' : 'e'); for (let u = -16; u <= 16; u += 3.2) if (Math.abs(u) > 9) p(1, .9, .06, 0x2a3a5a, u, 8.2, .04); sign(p, 'FENIX', 0, 8.3, .36, LINES[1][1], { glow: false, o: .1 }); } const P = casa(23, 15, 7, 20, 7.4, ORANGE, { ...C, trim: INK }); sign(P.o, 'BODEGA 7', 0, 8.3, .4, WHITE, { board: BLUE, o: .1 }); contenedor(23, -18, BLUE, 2); gente(16, 12, 2); });
  celda(-3, 10, () => { const P = casa(9, 23, 34, 7, 8.6, 0xf0c050, { ...C, trim: BLUE }); sign(P.s, 'CORREOS', 0, 9.5, .56, 0x1c3a7a, { board: YEL, o: .1, glow: false }); contenedor(-22, 0, ORANGE, 2); contenedor(-22, -9, BLUE, 1); contenedor(-22, -18, GREEN, 2); gente(6, 17.6, 3); palets(20, 16); });
  celda(-2, 10, () => { const P = casa(5, 16.5, 34, 8, 8, ORANGE, { ...C, trim: BLUE }); sign(P.s, 'ANIMALES VIVOS', 0, 8.9, .36, WHITE, { board: GREEN, o: .1 }); for (const x of [-6, 0, 6]) { if (!libre(x, 9.6, 2.6, 2.6)) continue; solid(2.4, 2, 2.4, WOOD, m * x, 9.6); for (let k = -1; k <= 1; k += .5) deco(.12, 1.8, 2.44, 0x5a3a24, m * (x + k), 1, 9.6, 0, false); } deco(.5, 1.4, .5, 0xe8c070, m * 6, 2.8, 9.6); deco(.7, .6, .8, 0xe8c070, m * 6, 3.6, 9.9); gente(12, 9.6, 2); });   // la jirafa asoma de su cajón
  celda(-2, 9, () => { for (const s of [-1, 1]) { const P = casa(s * 22.6, 2, 7, 38, s < 0 ? 9 : 7, s < 0 ? BLUE : ORANGE, { ...C, trim: s < 0 ? ORANGE : BLUE, odd: s > 0 }); if (s > 0) sign(P.o, 'PAQUETES', 0, 8, .46, WHITE, { board: INK, o: .1 }); gente(s * 16, 14, 2); } });
  celda(-2, 8, () => { const P = casa(-22.6, 0, 7, 44, 9.6, 0x4a78b8, { ...C, trim: ORANGE }); sign(P.e, 'FRIO', 0, 10.5, .6, 0xc8f4ff, { board: 0x1c3a6a, o: .1 }); casa(24.4, -8, 5, 34, 6.4, ORANGE, { ...C, trim: BLUE }); gente(-16.6, 4, 2); });
  setT(0, 0, 0, 1); for (const [s, u] of [['o', 0], ['s', 15], ['s', -15], ['n', 14]]) sign(face(-200, 785 + AIR_DZ, 48, 30, s), 'EXPRESS', u, 13.2, .4, WHITE, { board: BLUE, o: .1 });

  // ===================== PLATAFORMA: abierta para correr; cada puesto es de una aerolínea =====================
  [[1, 12, [[-14, 15]], [-24, -4]], [0, 12, [], [-23, 22]], [-1, 12, [], [-23, -20]], [-1, 13, [[-14, 5]], [-24, 24]], [0, 13, [], [-24, 24]], [1, 13, [[-14, 15]], [-24, -6]]].forEach(([i, j, V, M], k) => celda(i, j, () => {
    const [n, c, c2] = LINES[k]; for (const [x, z] of V) { avion(x, z, LINES[k]); gente(x + 4, z - 8.4, 2); cart(m * (x - 6), z - 8.6); }
    if (libre(M[0], M[1], 2.4, 2.4)) { solid(1, 13, 1, STEEL, m * M[0], M[1]); const H = n.length * 6 * .3 + 1; deco(2, H, .8, c, m * M[0], 12.4 - H / 2, M[1]); for (const s of ['n', 's']) sign(face(m * M[0], M[1], 2, .8, s), n, 0, 12.4 - H / 2, .3, c2, { vert: true, o: .08 }); glow(2.6, .4, 1.4, 0xfff6d8, M[0], 13.1, M[1]); }
    flat(9, 9, c, M[0] + 6, M[1] - 1, .082); flat(6, 6, c2, M[0] + 6, M[1] - 1, .084);
  }));
  setT(0, 0, 0, 1);
  return { libre, sign, face, pick, rnd };   // herramientas para las escenas (src/airport/air-stories.js)
}
const LIMA = 0x8aff7a, WOOD = 0x9a6a42;
