// Drift Flip · MUNDO: pantalla para elegir mapa. La Tierra de verdad en vóxeles (src/earth.js; en la propia escena del juego, muy lejos de la ciudad)
// con un diorama de cada mapa en su sitio real, sobre una peana de terreno deformada en seta toon: primero la CIUDAD y después los 9 circuitos del mundo (src/circuits.js),
// cada uno con su trazado en miniatura y lo que lo hace reconocible. El aeropuerto y las islas PRÓXIMAMENTE (feria, puerto de montaña,
// cantera, isla volcánica) guardan su diorama aquí, pero no salen en el menú.
// Al elegir, el globo gira hasta poner delante el diorama. Todo tiene vida: tráfico, ballena, globos, ferris, nubes que orbitan.
import * as THREE from 'three';
import { CIRCUITS, TRACK } from './circuits.js?v=5';
import { isLand, coast, relief, biome } from './earth.js?v=1';

const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = t => t * t * (3 - 2 * t);
// cada mapa en su sitio de verdad (aprox.): la ciudad en mitad del Atlántico y los circuitos en su país; las flechas van hacia el este
// dando la vuelta al mundo desde la ciudad
const east = I => ((I.lon + 40) % 360 + 360) % 360;
export const ISLANDS = [
  { id: 'ciudad', lat: 30, lon: -40, name: 'CIUDAD', kana: 'シティ', play: true, pos: [-40, 0, 0], w: 50, d: 44,
    desc: 'LA CIUDAD-SKATEPARK: PARQUE, CIUDAD, POLÍGONO Y PUERTO. BARRA INFINITA, GRÚA IMÁN, BALLENA Y EL GRAN BICHO.', stats: '49 PIEZAS · 4 ZONAS' },
  ...CIRCUITS.map(c => ({ id: c.id, lat: c.lat, lon: c.lon, name: c.name, kana: c.kana, play: true, w: 34, d: 34, circuit: true,
    desc: c.desc, stats: (TRACK[c.id].L / 1000).toFixed(1).replace('.', ',') + ' KM · 3 VUELTAS · 4 RIVALES' })).sort((a, b) => east(a) - east(b) || b.lat - a.lat),
];

export function makeSelector({ scene, camera, part, bake, BOX, glow, sky, grad }) {
  // encuadre: el diorama elegido a 38° (mirando a cámara), elegido algo más grande que el resto, y el globo desplazado en pantalla
  // hacia el hueco que deja el póster rojo de la izquierda (en vertical, hacia arriba, encima del póster de abajo)
  const V = { tlat: 52, cam: [0, 36, 108], look: [0, 36, 0], fov: 46, ds: .36, others: .75, selS: 1.6, sink: 0 };
  const tall = () => innerWidth < innerHeight, offNow = () => tall() ? [0, -.17] : [.2, 0], camK = () => tall() ? 2.05 : clamp(2.1 / (innerWidth / innerHeight), 1.08, 1.8);   // cuanto más estrecha la ventana, más lejos la cámara para que quepan globo y anillo
  const O = new THREE.Vector3(0, 0, 7000);   // lejos de todo: debajo solo hay cielo
  const root = new THREE.Group(); root.position.copy(O); root.visible = false; scene.add(root);
  let seed = 7; const R = () => { seed = seed * 16807 % 2147483647; return (seed - 1) / 2147483646; }, rr = (a, b) => a + R() * (b - a), pk = a => a[R() * a.length | 0];
  const bx = (g, w, h, d, c, x, y, z, ry = 0, hull = true, m) => { const o = part(g, w, h, d, c, x, y, z, hull, m); if (ry) { o.rotation.y = ry; if (hull) g.children[g.children.length - 1].rotation.y = ry; } return o; };
  const dyn = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.userData.dyn = true; p.add(g); return g; };
  const anim = [];   // funciones (t, dt) que animan cada isla

  // ---------- peana del diorama: un trozo de terreno arrancado del sitio, con sus capas (borde, tierra, roca) ----------
  // Se dibuja recta y el sombreador la deforma en seta toon: estrecha donde toca el planeta y ancha arriba (ver dfm más abajo).
  // PED: [borde de arriba, tierra, roca, colgajos] de cada sitio; colgajos: lianas, nieve o hierba que caen por el canto
  const PED = {
    ciudad: [0x6ab85a, 0x8a6a4a, 0x7a7470, 0x4f9a4a], costa: [0xe8d8a0, 0xc8a878, 0xb8a890, 0x8ab06a], tokio: [0x5a7a5a, 0x6a5a4a, 0x55555f, 0x4a8a4a],
    sabana: [0xc8b058, 0xb8643a, 0x9a5a3a, 0xb8a850], rio: [0x5aa84a, 0x9a5a3a, 0x7a7a80, 0x3f8f3a], capadocia: [0xe8c8a0, 0xe0b890, 0xd0a080, 0xc8a878],
    yucatan: [0x3f8f3a, 0x8a6a4a, 0xd8d0b8, 0x2a7a2a], sidney: [0x8ab06a, 0xc89060, 0xb87a50, 0x6a9a4a], alpes: [0xf4f8fc, 0x7a7a84, 0x6a6a74, 0xf4f8fc],
    muralla: [0x6a9a50, 0xb89a70, 0x9a8a78, 0x5a8a40],
  };
  const PED_H = 22;   // hondo de la peana (unidades del diorama, sin escalar)
  let PID = 'ciudad';
  function rock(g, w, d, top) {
    const [lip, soil, stone, drip] = PED[PID] || PED.ciudad;
    bx(g, w, 1.4, d, top, 0, -.7, 0);
    bx(g, w + 1.4, 1, d + 1.4, lip, 0, -1.6, 0);   // borde que sobresale, como la cobertura de una tarta
    for (let y = -2.1, k = 0; y > -PED_H; k++) {   // capas de tierra y roca, cada una un poco movida: el canto queda irregular
      const h = rr(1.3, 2.2), c = y > -5 ? soil : k % 2 ? stone : (stone & 0xfefefe) + 0x080808 * (k % 3);
      bx(g, w + rr(-1, 1), h, d + rr(-1, 1), c, rr(-.5, .5), y - h / 2, rr(-.5, .5)); y -= h;
    }
    for (let k = 0; k < 26; k++) {   // colgajos por el canto y rocas que asoman
      const side = k % 4, t = rr(-.45, .45), x = side < 2 ? (side ? 1 : -1) * (w / 2 + .5) : t * w, z = side < 2 ? t * d : (side === 2 ? 1 : -1) * (d / 2 + .5), L = rr(1.5, 5);
      if (k % 3) bx(g, side < 2 ? .7 : rr(1, 2.4), L, side < 2 ? rr(1, 2.4) : .7, drip, x, -1.6 - L / 2, z);
      else bx(g, side < 2 ? 1.4 : 2.6, 1.6, side < 2 ? 2.6 : 1.4, stone, x * 1.02, -rr(5, PED_H - 3), z * 1.02);
    }
  }
  // ---------- CIUDAD ----------
  function city(g) {
    rock(g, 50, 44, 0x9aa0a8, 0x5ab85a);
    bx(g, 13, .3, 13, 0x6ab85a, 0, .15, -2, 0, false);   // parque
    for (const sx of [-1, 1]) for (let k = 0; k < 5; k++) bx(g, 1, .4 + k * k * .12, 10, 0xb0b0bc, sx * (2.4 + k * .9), .3 + k * k * .06, -2);   // half pipe
    const BC = [0x9aa0ac, 0xa8a49c, 0x8e96a4, 0xb0aca6, 0x98a4a8, 0xd8a8b8, 0xe8d8b0];
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 2; j++) {
      if (Math.abs(i) <= 1 && j >= -1 && j <= 0) continue; if (j === 2 && i > 0) continue;
      const x = i * 6.6, z = j * 6.4 - 1, n = 1 + (R() * 3 | 0);
      for (let k = 0; k < n; k++) { const h = rr(2, i >= 2 && j <= -2 ? 5 : 10), w = rr(1.6, 2.6), dx = rr(-1.4, 1.4), dz = rr(-1.4, 1.4); bx(g, w, h, w, pk(BC), x + dx, h / 2, z + dz); if (h > 4) bx(g, w + .06, .35, w + .06, 0x3a4a6a, x + dx, h * .7, z + dz, 0, false); }
    }
    for (let i = 2; i <= 3; i++) bx(g, 5, 2.4, 5, 0xc8a060, i * 6.6, 1.2, -18);   // polígono: naves
    const crane = dyn(g, 23, 0, -14); bx(crane, .8, 12, .8, 0xe8b02e, 0, 6, 0); const boom = dyn(crane, 0, 12, 0); bx(boom, 9, .6, .6, 0xe8b02e, 3, 0, 0); bx(boom, 1.2, 1, 1.2, 0x3a3a46, 7.2, -1.6, 0); bake(crane, { geo: BOX }); bake(boom, { geo: BOX });
    anim.push(t => { boom.rotation.y = Math.sin(t * .4) * 1.2; });
    // puerto: agua delante con cascada por el borde, barcos y la ballena
    bx(g, 50, .4, 9, 0x2f78a8, 0, .05, 17.5, 0, false); bx(g, 50, .5, 1, 0xe8c870, 0, .25, 12.6, 0, false);
    const ships = [-14, 6].map((x, k) => { const s = dyn(g, x, .3, 18); bx(s, 9, 1.6, 3, 0x1f2f4a, 0, .8, 0); bx(s, 9.1, .5, 3.1, 0xb8342a, 0, .5, 0, 0, false); for (let n = 0; n < 3; n++) bx(s, 1.6, 1, 2.2, pk([0xc8402e, 0x2e6ac8, 0x2ea88a, 0xe8902e]), -2.5 + n * 1.8, 2.1, 0); bx(s, 1.4, 2.4, 2, 0xf0f0e8, 3.4, 2.6, 0); bake(s, { geo: BOX }); return { s, k }; });
    const whale = dyn(g, 0, 0, 19); bx(whale, 6, 1.4, 2.4, 0x3a5a8a, 0, 0, 0); bx(whale, 2, .8, 3.4, 0x3a5a8a, -3.6, .2, 0); bake(whale, { geo: BOX });
    anim.push(t => { for (const { s, k } of ships) { s.position.y = .3 + Math.sin(t * 1.6 + k) * .12; s.rotation.z = Math.sin(t * 1.2 + k) * .03; } const p = (t * .08) % 1; whale.position.x = -20 + p * 40; whale.position.y = Math.sin(p * Math.PI) * 1.2 - .6; whale.rotation.z = Math.cos(p * Math.PI) * .25; });
    // barra infinita: anillo amarillo alrededor de la isla
    const ring = dyn(g, 0, 15, -2); const RR = 21, n = 64;
    for (let k = 0; k < n; k++) { const a = k / n * TAU, a2 = (k + 1) / n * TAU, x = Math.cos(a) * RR, z = Math.sin(a) * RR * .85, x2 = Math.cos(a2) * RR, z2 = Math.sin(a2) * RR * .85; bx(ring, .5, .5, Math.hypot(x2 - x, z2 - z) + .1, 0xf2c230, (x + x2) / 2, Math.sin(a * 6) * .8, (z + z2) / 2, Math.atan2(x2 - x, z2 - z), false, glow(0xf2c230)); }
    bake(ring, {}); anim.push(t => { ring.rotation.y = t * .05; });
    // tráfico por la calle exterior y el Gran Bicho
    const cars = [0, 1, 2, 3, 4].map(k => { const c = dyn(g); bx(c, 1, .6, 1.8, pk([0xd83a4a, 0x3a8ae8, 0xf2c230, 0xf4f4e8]), 0, .5, 0); bake(c, { geo: BOX }); return c; });
    const CN = [[-22, -19], [22, -19], [22, 10], [-22, 10]], loop = s => { s = ((s % 4) + 4) % 4; const k = s | 0, e = s - k, a = CN[k], b = CN[(k + 1) % 4]; return [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e]; };
    anim.push(t => cars.forEach((c, k) => { const s = t * .07 + k * .8, [x, z] = loop(s), [x2, z2] = loop(s + .01); c.position.set(x, 0, z); c.rotation.y = Math.atan2(x2 - x, z2 - z); }));
    const boss = dyn(g); bx(boss, 3, 2.4, 5, 0x8a3ab0, 0, 3.2, 0); bx(boss, 2, 2, 2, 0x8a3ab0, 0, 4.2, 3.2); for (const sx of [-1, 1]) for (const sz of [-1.6, 1.6]) bx(boss, .7, 2.4, .7, 0x6a2a90, sx * 1.1, 1.2, sz); bx(boss, .5, .5, .3, 0xf2c230, .6, 4.6, 4.2, 0, false, glow(0xf2c230)); bake(boss, { geo: BOX });
    anim.push(t => { const a = t * .25; boss.position.set(Math.cos(a) * 9, Math.abs(Math.sin(t * 3)) * .3, -2 + Math.sin(a) * 9); boss.rotation.y = -a; });
    const blimp = dyn(g); bx(blimp, 3, 3, 10, 0xf4f4e8, 0, 0, 0); bx(blimp, 3.1, .8, 6, 0xd83a4a, 0, 0, 0, 0, false); bx(blimp, 1.2, 1, 2, 0x3a3a46, 0, -2, 0); bx(blimp, .3, 2, 2, 0xd83a4a, 0, 1, -5); bake(blimp, { geo: BOX });
    anim.push(t => { const a = -t * .12; blimp.position.set(Math.cos(a) * 16, 24 + Math.sin(t * .7), -2 + Math.sin(a) * 13); blimp.rotation.y = -a + Math.PI; });
  }
  // ---------- AEROPUERTO ----------
  function airport(g, I) {
    rock(g, 50, 44, 0x86b86a, 0x5ab85a);
    bx(g, 46, .3, 6, 0x34363e, 0, .15, 14, 0, false); for (let x = -20; x <= 20; x += 4) bx(g, 2, .05, .4, 0xf4f4f0, x, .32, 14, 0, false);
    for (const sx of [-1, 1]) for (let k = -2; k <= 2; k++) bx(g, 2, .05, .5, 0xf4f4f0, sx * 21.5, .32, 14 + k * 1.1, 0, false);
    bx(g, 4, .25, 12, 0x3c3e46, -8, .13, 6, 0, false); bx(g, 4, .25, 12, 0x3c3e46, 12, .13, 6, 0, false); bx(g, 40, .25, 10, 0xb8bcc4, 0, .13, -2, 0, false);
    // terminal de cristal con tejado en onda
    bx(g, 30, 4, 7, 0x8ec8dc, 0, 2, -12); for (let x = -14; x <= 14; x += 2) bx(g, .2, 4, 7.1, 0x3a4a6a, x, 2, -12, 0, false);
    for (let k = 0; k < 8; k++) bx(g, 4, .6, 9, 0xe8e8ee, -14 + k * 4 + 2, 4.4 + Math.sin(k * .9) * .5, -12);
    for (const x of [-9, 0, 9]) { bx(g, 1.4, 1.4, 5, 0xc8ccd4, x, 2.4, -6.5); }
    // torre de control con radar que gira
    bx(g, 2, 10, 2, 0xe8e8ee, 19, 5, -14); bx(g, 4, 1.8, 4, 0x2a3a5a, 19, 10.9, -14); bx(g, 4.4, .4, 4.4, 0xe8e8ee, 19, 12, -14);
    const radar = dyn(g, 19, 12.8, -14); bx(radar, 3, .8, .3, 0xd83a4a, 0, .4, 0); bake(radar, { geo: BOX }); anim.push(t => { radar.rotation.y = t * 2; });
    // hangares con tejado en arco
    for (const [x, z] of [[-19, 2], [-19, -8]]) { for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI; bx(g, 1.4, 1.4, 8, 0x6a7a6a, x + Math.cos(a) * 4, Math.sin(a) * 4 + .5, z); } bx(g, 8, 4, .3, 0x5a6878, x, 2, z - 3.9); }
    // aviones aparcados en la plataforma
    const jet = (p, x, z, ry, s = 1, liv = 0x3a8ae8) => { const q = new THREE.Group(); q.position.set(x, 0, z); q.rotation.y = ry; q.scale.setScalar(s); p.add(q);
      bx(q, 1.4, 1.4, 9, 0xf0f2f4, 0, 1.4, 0); bx(q, 9, .3, 2.2, 0xf0f2f4, 0, 1.2, .3); bx(q, 3.6, .25, 1, 0xf0f2f4, 0, 1.9, -4); bx(q, .25, 2, 1.4, liv, 0, 2.6, -4); bx(q, 1.42, .3, 8, liv, 0, 1.1, 0, 0, false); for (const sx of [-1, 1]) bx(q, .7, .7, 1.4, 0xd8dce4, sx * 2.4, .8, .8); return q; };
    jet(g, -9, -4, Math.PI * .5, 1, 0xd83a4a); jet(g, 0, -4, Math.PI * .5, 1, 0x3a8ae8); jet(g, 9, -4, Math.PI * .5, 1, 0x5ad06a);
    const cargo = jet(g, -19, 10, 0, 1.4, 0xff8a30);
    // el avión que despega, da la vuelta al archipiélago y aterriza
    const pl = dyn(g); const pq = jet(pl, 0, 0, 0, 1.1, 0xd83a4a); pq.rotation.y = 0; bake(pl, { geo: BOX });
    const trail = [];
    // ruta cerrada: carrera por la pista, despegue, vuelta por detrás de las dos islas, pasada por delante y aterrizaje
    const curve = new THREE.CatmullRomCurve3([[-22, .9, 14], [14, .9, 14], [30, 7, 8], [34, 15, -14], [10, 19, -32], [-26, 17, -26], [-40, 10, 2], [-32, 3, 15]].map(p => new THREE.Vector3(...p)), true, 'centripetal');
    const path = u => { const p = curve.getPointAt(((u % 1) + 1) % 1); return [p.x, p.y, p.z, 0]; };
    anim.push((t, dt) => {
      const u = t * .03, [x, y, z] = path(u), [x2, y2, z2] = path(u + .003), yaw = Math.atan2(x2 - x, z2 - z), [x3, , z3] = path(u + .01), turn = Math.atan2(x3 - x2, z3 - z2) - yaw;
      pl.position.set(x, y, z); pl.rotation.order = 'YXZ'; pl.rotation.set(-Math.atan2(y2 - y, Math.hypot(x2 - x, z2 - z)), yaw, clamp(-Math.atan2(Math.sin(turn), Math.cos(turn)) * 3, -.5, .5));
      if (y > 2 && R() < .6) void (puff(g, x - Math.sin(yaw) * 4, y + .9, z - Math.cos(yaw) * 4, 0xffffff, 1.1, .05));
    });
    void I; void cargo;
    const sock = dyn(g, 21, 0, 8); bx(sock, .2, 3, .2, 0x5a5e66, 0, 1.5, 0); const sk = dyn(sock, 0, 2.8, 0); bx(sk, .5, .5, 1.6, 0xff8a30, 0, 0, .8); bake(sock, { geo: BOX }); bake(sk, { geo: BOX }); anim.push(t => { sk.rotation.y = Math.sin(t * .8) * .5 + .4; });
  }
  // ---------- islas PRÓXIMAMENTE ----------
  function feria(g) {
    rock(g, 32, 30, 0x4a3a7a, 0x8a3ab0);
    const wheel = dyn(g, -6, 9, -4); for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; bx(wheel, .5, .5, 1.6, 0xff4fd8, Math.cos(a) * 7, Math.sin(a) * 7, 0, 0, false, glow(0xff4fd8)); bx(wheel, 1.2, 1.2, 1.2, pk([0x40e0ff, 0xf2c230, 0xff4fd8]), Math.cos(a) * 7.6, Math.sin(a) * 7.6, 0); }
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; bx(wheel, .25, 7, .25, 0xc8ccd4, Math.cos(a) * 3.5, Math.sin(a) * 3.5, 0, 0, false).rotation.z = a - Math.PI / 2; }
    bake(wheel, {}); bx(g, .6, 9, .6, 0xc8ccd4, -8, 4.5, -4); bx(g, .6, 9, .6, 0xc8ccd4, -4, 4.5, -4); anim.push(t => { wheel.rotation.z = t * .3; });
    for (let k = 0; k < 18; k++) { const x = -12 + k * 1.5, y = 1 + Math.abs(Math.sin(k * .5)) * 6; bx(g, 1.6, .4, 1.6, 0xf2c230, x, y, 8, 0, false, glow(0xf2c230)); bx(g, .3, y, .3, 0x5a5e66, x, y / 2, 8, 0, false); }
    for (const [x, z, c] of [[8, -6, 0xd83a4a], [10, 2, 0x3a8ae8]]) { bx(g, 5, 2.4, 5, 0xf4f4e8, x, 1.2, z); bx(g, 5.4, 1, 5.4, c, x, 2.8, z); bx(g, 3, 1, 3, c, x, 3.6, z); }
  }
  function touge(g) {
    rock(g, 34, 32, 0x6aa84a, 0x4a8a3a);
    for (let k = 0; k < 6; k++) { const s = 30 - k * 4.6; bx(g, s, 2.4, s * .9, k % 2 ? 0x5a9a3a : 0x6aa84a, 0, 1.2 + k * 2.4, 0); bx(g, s + .1, .2, .6, 0x5a5e66, 0, 2.5 + k * 2.4, s * .45 - .2, 0, false); }
    bx(g, 3, 2, 3, 0xf4f4f8, 0, 15.6, 0);
    const tor = (x, z, y) => { bx(g, .5, 3.2, .5, 0xd83a4a, x - 1.4, y + 1.6, z); bx(g, .5, 3.2, .5, 0xd83a4a, x + 1.4, y + 1.6, z); bx(g, 4.4, .5, .6, 0xd83a4a, x, y + 3.3, z); bx(g, 3.6, .3, .5, 0xd83a4a, x, y + 2.6, z); };
    tor(0, 6, 14.4); for (let k = 0; k < 3; k++) bx(g, 3.4 - k * .8, 1, 3.4 - k * .8, k % 2 ? 0x2a2a36 : 0xd83a4a, -9, 5 + k * 1.2, -9);
    for (let k = 0; k < 10; k++) bx(g, 1.2, 2.6, 1.2, 0x3a7a3a, rr(-14, 14), 1.3, rr(-13, 13));
  }
  function cantera(g) {
    rock(g, 32, 30, 0xd8b888, 0xc8a070);
    for (let k = 0; k < 4; k++) { const s = 24 - k * 5; for (const [w, d, x, z] of [[s, 1.6, 0, s / 2], [s, 1.6, 0, -s / 2], [1.6, s, s / 2, 0], [1.6, s, -s / 2, 0]]) bx(g, w, 1.2, d, k % 2 ? 0xc8a070 : 0xe0c898, x, -.2 - k * 1.2 + 1.2, z, 0, false); }
    bx(g, 6, .4, 6, 0xa08060, 0, -3.4, 0, 0, false);
    const exc = dyn(g, 8, 1, -9); bx(exc, 4, 2, 6, 0xf2c230, 0, 1, 0); const wheelE = dyn(exc, 0, 6, 4); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; bx(wheelE, 1, 1, 1, 0xd83a4a, 0, Math.cos(a) * 3, Math.sin(a) * 3); } bx(exc, .8, 6, .8, 0xf2c230, 0, 4, 2.4);
    bake(exc, { geo: BOX }); bake(wheelE, { geo: BOX }); anim.push(t => { wheelE.rotation.x = t * .8; });
    for (let k = 0; k < 6; k++) bx(g, 1.4, 1.4, 1.4, 0x3a3a46, -12 + k * 1.6, .7, 11);
  }
  function volcan(g) {
    rock(g, 32, 30, 0xe8d8a0, 0xd8c890);
    for (let k = 0; k < 6; k++) { const s = 22 - k * 3.2; bx(g, s, 2.2, s, k % 2 ? 0x4a3a3a : 0x5a4a44, 0, 1.1 + k * 2.2, -1); }
    bx(g, 4.6, .4, 4.6, 0xff6a20, 0, 13.4, -1, 0, false, glow(0xff6a20));
    for (let k = 0; k < 7; k++) { const a = k / 7 * TAU, x = Math.cos(a) * 13, z = Math.sin(a) * 12; bx(g, .5, 3.4, .5, 0x8a6a4a, x, 1.7, z); bx(g, 3, .3, 1, 0x4f9a4a, x, 3.5, z, a); bx(g, 1, .3, 3, 0x67b85a, x, 3.5, z, a); }
    anim.push(t => { if (R() < .25) puff(g, rr(-1, 1), 14, -1 + rr(-1, 1), pk([0x8a8a90, 0xa0a0a8, 0x6a6a70]), 3, .6); });
  }
  // ---------- CIRCUITOS: peana, el trazado en miniatura (con sus alturas) y lo que hace reconocible cada sitio ----------
  function miniTrack(g, id, road, edge, k = 30 / 520) {
    const CL = TRACK[id].CL;
    for (let i = 0; i < CL.length; i += 7) { const p = CL[i]; if (p.gap) continue; const y = .2 + p.y * k * 1.6; bx(g, 2.2, .35, 2.2, edge, p.x * k, y, p.z * k, 0, false); bx(g, 1.4, .4, 1.4, road, p.x * k, y + .05, p.z * k, 0, false); if (p.y > 1) bx(g, .5, y, .5, 0x6a6a74, p.x * k, y / 2, p.z * k, 0, false); }
    const p = CL[TRACK[id].startS]; bx(g, .4, 2.4, .4, 0x2a2a36, p.x * k, 1.4, p.z * k, 0, false); bx(g, 2.4, .5, .4, 0xd83a4a, p.x * k, 2.6, p.z * k, p.h, false);
  }
  const cars = (g, id, n = 3) => { const CL = TRACK[id].CL, k = 30 / 520; const cs = [...Array(n)].map((_, i) => { const c = dyn(g); bx(c, .8, .5, 1.4, [0xff8a30, 0x8ad8f0, 0xd83a4a, 0x5ad06a][i], 0, .5, 0); bake(c, { geo: BOX }); return c; });
    anim.push(t => cs.forEach((c, i) => { const L = CL.length, u = ((t * 40 + i * L / n) % L + L) % L | 0, p = CL[u]; c.position.set(p.x * k, .4 + p.y * k * 1.6, p.z * k); c.rotation.y = p.h; })); };
  function costa(g) {
    rock(g, 34, 34, 0xd8ccb0); bx(g, 34, .4, 9, 0x2a90c8, 0, .05, 13, 0, false); miniTrack(g, 'costa', 0x4a4a56, 0xe8dcc0); cars(g, 'costa');
    for (const x of [-3, -1.4, .2, 1.8]) { bx(g, 1.4, .6, .6, 0xf8f8f4, x, .4, 10.2); }
    for (let k = 0; k < 10; k++) { const x = rr(-15, 15), z = rr(-15, 6); if (Math.abs(x) < 9 && Math.abs(z) < 9) continue; const h = rr(1, 2.6); bx(g, 2, h, 2, pk([0xf2d0a0, 0xe8b090, 0xf0c8c8, 0xf4e4c0]), x, h / 2, z); bx(g, 2.2, .3, 2.2, 0xc0603a, x, h + .15, z, 0, false); }
    bx(g, 1, 4, 1, 0xf4f4f4, 14, 2, 14); bx(g, 1.1, .8, 1.1, 0xd83a4a, 14, 3.6, 14, 0, false);
  }
  function tokio(g) {
    rock(g, 34, 34, 0x3a3a4a); bx(g, 34, .4, 5, 0x1a2a4a, 0, .05, 15, 0, false); miniTrack(g, 'tokio', 0x34343e, 0x7a7a88); cars(g, 'tokio');
    for (let k = 0; k < 16; k++) { const x = rr(-15, 15), z = rr(-15, 10); if (Math.abs(x) < 10 && Math.abs(z) < 9) continue; const h = rr(3, 9); bx(g, 1.8, h, 1.8, 0x3a3e58, x, h / 2, z); bx(g, .2, h * .6, 1, pk([0xff4fd8, 0x40e0ff, 0xf2e040]), x + 1, h / 2, z, 0, false, glow(pk([0xff4fd8, 0x40e0ff, 0xf2e040]))); }
    for (let k = 0; k < 5; k++) bx(g, 2 - k * .3, 2.4, 2 - k * .3, k % 2 ? 0xf4f4f4 : 0xe8402e, -14, 1.2 + k * 2.4, -14);
  }
  function sabana(g) {
    rock(g, 34, 34, 0xd8b860); bx(g, 14, .3, 3, 0x4a8aa0, 10, .1, 1, 0, false); miniTrack(g, 'sabana', 0xb07a48, 0xc89a60); cars(g, 'sabana');
    for (let k = 0; k < 9; k++) { const x = rr(-15, 15), z = rr(-15, 15); bx(g, .3, 2, .3, 0x6a4a30, x, 1, z); bx(g, 2.6, .4, 2, 0x5a7a2a, x, 2.1, z, 0, false); }
    const herd = dyn(g); for (let k = 0; k < 6; k++) bx(herd, .6, .5, 1, 0x4a4038, rr(-2, 2), .5, rr(-2, 2)); bake(herd, { geo: BOX }); anim.push(t => { herd.position.set(-1, 0, Math.sin(t * .4) * 12); });
    bx(g, 1.2, .5, 1.6, 0x7a6a8a, 10, .3, 1); bx(g, 6, 5, 6, 0x7a6a5a, -12, 2.5, -13); bx(g, 3, 1.6, 3, 0xf4f4f8, -12, 5.6, -13, 0, false);
  }
  function rio(g) {
    rock(g, 34, 34, 0x6a9a4a); bx(g, 34, .4, 5, 0x2a7aa8, 0, .05, 15, 0, false); bx(g, 34, .3, 2, 0xe8d8a0, 0, .1, 12, 0, false); miniTrack(g, 'rio', 0x4a4a56, 0xe8e0d0); cars(g, 'rio');
    for (let k = 0; k < 18; k++) { const x = rr(6, 14), z = rr(-12, 0); bx(g, 1, rr(.8, 1.6), 1, pk([0xe86a5a, 0xf2c230, 0x5ab8e8, 0x8ad86a, 0xf4a0c0]), x, 1.2 + (z + 12) * .05, z); }
    bx(g, 8, 1.6, 1, 0xf4f0e4, -2.5, .8, 8); const tram = dyn(g); bx(tram, 1.4, .6, .6, 0xf2c230, 0, 1.9, 8); bake(tram, { geo: BOX }); anim.push(t => { tram.position.x = -2.5 + Math.sin(t * .5) * 3; });
    for (const [x, s] of [[8, 1.6], [13, 1]]) bx(g, 2.4 * s, 4 * s, 2.4 * s, 0x6a7a5a, x, 2 * s, 16);
  }
  function capadocia(g) {
    rock(g, 34, 34, 0xe8c8a0); miniTrack(g, 'capadocia', 0x8a7a70, 0xd8b890); cars(g, 'capadocia');
    for (let k = 0; k < 14; k++) { const x = rr(-15, 15), z = rr(-15, 15); if (Math.abs(x) < 10 && Math.abs(z) < 10) continue; const h = rr(2, 4); bx(g, 1.2, h, 1.2, 0xe0bc94, x, h / 2, z); bx(g, 1.4, .6, 1.4, 0x8a6a50, x, h + .3, z, 0, false); }
    const bl = [0, 1, 2].map(i => { const b = dyn(g, rr(-10, 10), 9 + i * 2, rr(-10, 10)); const c = [0xd83a4a, 0xf2c230, 0x3a8ae8][i]; bx(b, 2, 1, 2, c, 0, 0, 0); bx(b, 2.6, 1.4, 2.6, 0xf4f4f4, 0, 1.2, 0); bx(b, 1.6, .8, 1.6, c, 0, 2.2, 0); bx(b, .6, .5, .6, 0x8a5a3a, 0, -1.6, 0); bake(b, { geo: BOX }); return b; });
    anim.push(t => bl.forEach((b, i) => { b.position.y = 9 + i * 2 + Math.sin(t * .6 + i * 2) * .8; }));
  }
  function yucatan(g) {
    rock(g, 34, 34, 0x4a8a3a); miniTrack(g, 'yucatan', 0x9a9488, 0x7a8a6a); cars(g, 'yucatan');
    for (let k = 1; k <= 5; k++) bx(g, 10 - k * 1.6, 1.2, 4.5 - k * .5, k % 2 ? 0xb8b0a0 : 0xa8a090, -3.8, k * 1.2 - .6, -13.8);
    bx(g, 1.4, 1, 1.2, 0x8a3a2a, -3.8, 6.6, -13.8);
    for (let k = 0; k < 14; k++) { const x = rr(-15, 15), z = rr(-15, 15); if (Math.abs(x) < 10 && Math.abs(z) < 10) continue; bx(g, .3, 2, .3, 0x5a4030, x, 1, z); bx(g, 2, 1.6, 2, pk([0x2a6a2a, 0x3a7a2a]), x, 2.4, z, 0, false); }
    bx(g, 1.6, .2, 1.6, 0x2a8ab0, -2.3, .3, 11.3, 0, false);
    weather(g, 'rain');
  }
  function sidney(g) {
    rock(g, 34, 34, 0x9ab07a); bx(g, 12, .4, 12, 0x2a7ab8, -1.5, .05, -9.5, 0, false); miniTrack(g, 'sidney', 0x4a4a56, 0x8a8a90); cars(g, 'sidney');
    for (let k = 0; k <= 12; k++) { const t = k / 12, x = 5 - t * 12.5; bx(g, 1, .4, .4, 0x8a8a98, x, 1.4 + Math.sin(t * Math.PI) * 3, -6.6, 0, false); }
    for (let k = 0; k < 3; k++) bx(g, 1.6, 2 - k * .3, 1, 0xf8f8f4, -2 + k * 1.4, 1, 12.5, .3);
    for (let k = 0; k < 8; k++) { const x = rr(-14, 14), z = rr(-15, 4); if (Math.abs(x) < 12 && z > -12) continue; const h = rr(2, 6); bx(g, 1.6, h, 1.6, 0x8ab0c8, x, h / 2, z); }
  }
  function alpes(g) {
    rock(g, 34, 34, 0xeef2f8); miniTrack(g, 'alpes', 0x5a5e6a, 0xe0e6ee); cars(g, 'alpes');
    for (let k = 0; k < 16; k++) { const x = rr(-15, 15), z = rr(-15, 15); bx(g, .9, 1.4, .9, 0x2a5a3a, x, .7 + Math.max(0, -z) * .06, z); bx(g, .7, .3, .7, 0xf4f8fc, x, 1.5 + Math.max(0, -z) * .06, z, 0, false); }
    for (const [x, z, h] of [[-12, -15, 9], [4, -16, 12], [14, -14, 8]]) { bx(g, 8, h * .6, 6, 0x6a7080, x, h * .3, z); bx(g, 4, h * .4, 3, 0xf4f8fc, x, h * .8, z); }
    weather(g, 'snow');
  }
  function muralla(g) {
    rock(g, 34, 34, 0x7aa860); miniTrack(g, 'muralla', 0x9a8a78, 0xa89880); cars(g, 'muralla');
    for (let k = 0; k < 6; k++) { const x = rr(-14, 14), z = rr(-14, 14); bx(g, rr(4, 8), rr(1, 3), rr(4, 8), 0x6a9a50, x, .5, z, 0, false); }
    for (const [x, z] of [[3.5, -12], [-12, 6.3]]) { bx(g, 2, 3, 2, 0xa89880, x, 1.6, z); bx(g, 2.3, .4, 2.3, 0x6a3a2a, x, 3.3, z, 0, false); }
    weather(g, 'fog');
  }
  // ---------- el clima de cada circuito, también en su diorama: lluvia en la selva, nieve en los Alpes, niebla en la Muralla ----------
  function weather(g, kind) {
    const w = dyn(g), CL = { rain: 0x8a94a4, snow: 0xe8ecf4, fog: 0xe4dcd0 }[kind];
    if (kind !== 'fog') for (let k = 0; k < 6; k++) bx(w, rr(2.5, 4.5), rr(1, 1.8), rr(2.5, 4), CL, rr(-5, 5) + (k < 3 ? -6 : 6), 14 + rr(-.6, .6), rr(-5, 5), 0, false);   // dos nubecitas encima (la deformación las agranda)
    else for (let k = 0; k < 10; k++) bx(w, rr(8, 14), rr(.8, 1.6), rr(4, 8), CL, rr(-12, 12), rr(2, 5), rr(-12, 12), 0, false, new THREE.MeshBasicMaterial({ color: CL, transparent: true, opacity: .45, depthWrite: false }));   // bancos de niebla
    bake(w, { geo: BOX });
    if (kind === 'fog') { anim.push(t => { w.position.x = Math.sin(t * .2) * 2; }); return; }
    const dm = new THREE.MeshBasicMaterial({ color: kind === 'rain' ? 0xb8d0f0 : 0xffffff }), drops = [...Array(40)].map(() => {
      const o = new THREE.Mesh(BOX, dm); kind === 'rain' ? o.scale.set(.15, 1.2, .15) : o.scale.setScalar(.4); w.add(o); return { o, x: rr(-6, 6) + (R() < .5 ? -6 : 6), z: rr(-6, 6), t: R() }; });
    const sp = kind === 'rain' ? 1.4 : .25;
    anim.push((t, dt) => { for (const d of drops) { d.t = (d.t + dt * sp) % 1; d.o.position.set(d.x + (kind === 'snow' ? Math.sin(t + d.z) * .6 : 0), 13 - d.t * 13, d.z); } });
  }
  // ---------- partículas (cascada, humo, estela) ----------
  const parts = [], PM = new Map();
  function puff(p, x, y, z, c, s = 1.5, vy = .3) {
    let m = PM.get(c); if (!m) PM.set(c, m = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .9 }));
    const o = new THREE.Mesh(BOX, m.clone()); o.position.set(x, y, z); o.scale.setScalar(s * .5); p.add(o); const q = { o, life: 2.4, vy, s }; parts.push(q); if (parts.length > 160) { parts[0].o.removeFromParent(); parts.shift(); } return q;
  }
  function waterfall(g, x, z, w) {
    const wf = new THREE.Group(); wf.userData.dyn = true; g.add(wf);
    for (let k = 0; k < 8; k++) bx(wf, w - k * 1.2, 2.6, .8, k % 2 ? 0x3a88b8 : 0x4a98c8, x, -1.3 - k * 2.6, z + k * .15, 0, false);
    bake(wf, {});
    const dg = dyn(g), drops = []; for (let k = 0; k < 40; k++) { const o = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: k % 3 ? 0xd8f0ff : 0xffffff })); o.scale.setScalar(rr(.4, 1)); dg.add(o); drops.push({ o, t: R() * 3, x: x + rr(-w / 2, w / 2) }); }
    anim.push((t, dt) => { for (const d of drops) { d.t += dt; if (d.t > 3) { d.t = 0; d.x = x + rr(-w / 2, w / 2); } d.o.position.set(d.x, -d.t * d.t * 3.4, z + .6 + d.t * .4); d.o.visible = d.t < 2.8; } });
  }
  // ---------- el globo: la Tierra de verdad en vóxeles (src/earth.js): mares someros junto a la costa, playas, biomas, cordilleras con nieve y polos ----------
  // Bajo cada diorama el terreno pasa al del sitio (su borde de peana) y se funde con el de alrededor; la ciudad es una isla en el Atlántico.
  const D2R = Math.PI / 180, GR = 58, VS = 1, DS = V.ds;
  const dirOf = (lat, lon) => new THREE.Vector3(Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon));
  const spots = ISLANDS.map(I => dirOf(I.lat * D2R, I.lon * D2R));
  const noise = v => .5 * Math.sin(2.1 * v.x + 1.3 * v.z + .5) + .38 * Math.sin(3.7 * v.y - 2.2 * v.x + 1.1) + .27 * Math.sin(5.3 * v.z + 4.1 * v.y - .7) + .16 * Math.sin(9.1 * v.x - 7.3 * v.z + 2.3) + .1 * Math.sin(13 * v.y + 11 * v.x);
  const fine = v => Math.sin(31 * v.x + 17 * v.y) * Math.sin(23 * v.z - 29 * v.y) + .5 * Math.sin(57 * v.x - 41 * v.z);
  const BIO = {   // [suelo, copa], y cuánto se levanta
    grass: [0x6ab85a, 0x5aa84a, 1], taiga: [0x4a8a4a, 0x2f6f3f, 2], tundra: [0x9aa88a, 0xb0b8a0, 1], desert: [0xe8c87a, 0xd8b068, 1],
    savanna: [0xb8b85a, 0xa8a848, 1], jungle: [0x3f9a3a, 0x2a7a2a, 2], ice: [0xf4f8fc, 0xffffff, 1],
  };
  const globe = new THREE.Group(); root.add(globe);
  {
    const cells = [], v = new THREE.Vector3(), mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
    const BASE_A = .06;   // radio (en el globo, en radianes) donde manda el terreno del sitio
    for (let x = -GR; x <= GR; x += VS) for (let y = -GR; y <= GR; y += VS) for (let z = -GR; z <= GR; z += VS) {
      const d = Math.hypot(x, y, z); if (d > GR || d <= GR - VS * 1.05) continue;
      v.set(x, y, z).divideScalar(d);
      const lat = Math.asin(v.y) / D2R, lon = Math.atan2(v.x, v.z) / D2R;
      let near = -1, ni = 0; spots.forEach((q, i) => { const a = q.dot(v); if (a > near) { near = a; ni = i; } });
      const ang = Math.acos(Math.min(1, near)), inSite = ang < BASE_A, blend = ang < BASE_A * 1.8;
      let land = isLand(lat, lon), c, up = 0, top = null;
      const site = ISLANDS[ni].id, ped = PED[site] || PED.ciudad;
      if (site === 'ciudad' && ang < BASE_A * 1.25) land = true;   // la isla de la ciudad
      if (!land) {
        const cd = coast(lat, lon), pole = Math.abs(lat) > 77;
        c = pole ? 0xe4eef6 : cd <= 1 ? 0x4a9ad0 : cd <= 3 ? 0x3a86c4 : 0x2a62a0;
        if (site === 'ciudad' && ang < BASE_A * 1.7) c = 0x5ab0d8;   // laguna clara alrededor de la isla
        if (pole && fine(v) > .3) up = 1, top = 0xffffff;
      } else {
        const b = biome(lat, lon), [g0, g1, u] = BIO[b], h = relief(lat, lon), n = fine(v), cd = coast(lat, lon);
        c = g0; up = u; top = n > .4 ? g1 : g0;
        if (b === 'desert' && n > .6) up = 2, top = 0xd8a858;   // dunas
        if (b === 'grass' && noise(v) > .35) up = 2, top = 0x3f8f3a;   // bosques
        if (h) { up = 1 + h; top = h >= 3 ? 0xf4f6fa : h === 2 ? (n > 0 ? 0x8a8070 : 0x9a8c78) : 0x9a8460; }
        if (cd === 0 && !h && b !== 'ice' && b !== 'tundra') { c = 0xe8d8a0; up = 0; top = null; }   // playa
        if (inSite) { c = ped[0]; up = ang < BASE_A * .6 ? 2 : 1; top = ped[0]; }   // un montículo del terreno del sitio bajo el pie
        else if (blend && !h) { const t = 1 - (ang - BASE_A) / (BASE_A * .8); top = mix(top ?? c, ped[0], t * .8); }
        if (site === 'ciudad' && ang > BASE_A * .9 && ang < BASE_A * 1.25) { c = 0xf0e0a8; up = 0; top = null; }   // playa de la isla
      }
      cells.push([x, y, z, c]);
      for (let k = 1; k <= up; k++) cells.push([x + v.x * VS * k, y + v.y * VS * k, z + v.z * VS * k, k === up ? top : land ? 0x8a7a5a : 0xdde8f0]);
    }
    const gm = new THREE.InstancedMesh(BOX, new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }), cells.length), M4 = new THREE.Matrix4(), C = new THREE.Color();
    cells.forEach(([x, y, z, c], i) => { gm.setMatrixAt(i, M4.makeScale(VS * 1.02, VS * 1.02, VS * 1.02).setPosition(x, y, z)); gm.setColorAt(i, C.setHex(c)); });
    gm.frustumCulled = false; globe.add(gm); globe.userData.mesh = gm;
  }
  // ---------- nubes que orbitan (van por encima de los dioramas) ----------
  const cloudG = dyn(root);
  for (let k = 0; k < 18; k++) {
    const d = dirOf(rr(-1.1, 1.1), rr(0, TAU)), c = dyn(cloudG); c.position.copy(d).multiplyScalar(GR + rr(10, 14)); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
    const n = 3 + (R() * 3 | 0); for (let i = 0; i < n; i++) bx(c, rr(1.8, 3.6), rr(.9, 1.6), rr(1.5, 3), i % 2 ? 0xffffff : 0xf4f0f8, rr(-2.2, 2.2), rr(-.3, .6), rr(-1.5, 1.5), 0, false);
    bake(c, {});
  }
  // ---------- órbita amarilla con un coche grindando (guiño a la barra infinita) y avión que da la vuelta al globo ----------
  const orbit = dyn(root); orbit.rotation.set(.38, 0, .22); const OR = GR + 12;
  for (let k = 0; k < 90; k++) { if (k % 4 === 3) continue; const a = k / 90 * TAU, a2 = (k + 1) / 90 * TAU; bx(orbit, .7, .7, OR * (a2 - a) + .05, 0xf2c230, Math.cos(a) * OR, 0, Math.sin(a) * OR, -a, false, glow(0xf2c230)); }
  bake(orbit, {});
  const rider = dyn(orbit); bx(rider, 1.6, 1, 3, 0xff8a30, 0, .9, 0); bx(rider, 1.2, .5, 1.4, 0x2a3a5a, 0, 1.6, -.2, 0, false); bake(rider, { geo: BOX });
  const flyer = dyn(root); { const q = dyn(flyer); bx(q, 1.4, 1.4, 7, 0xf0f2f4, 0, 0, 0); bx(q, 7.5, .3, 2, 0xf0f2f4, 0, -.1, .3); bx(q, .25, 1.8, 1.4, 0xd83a4a, 0, 1.4, -3); bx(q, 3, .25, 1, 0xf0f2f4, 0, .2, -3.2); bake(q, { geo: BOX }); flyer.userData.q = q; }
  const flyAx = new THREE.Vector3(.35, 1, -.2).normalize(), flyU = new THREE.Vector3(1, -.35, 0).normalize(), flyV = new THREE.Vector3().crossVectors(flyAx, flyU);
  anim.push((t, dt) => {
    const a = t * .45; rider.position.set(Math.cos(a) * OR, 0, Math.sin(a) * OR); rider.rotation.y = -a;
    const b = t * .28, FR = GR + 10, P = flyU.clone().multiplyScalar(Math.cos(b) * FR).addScaledVector(flyV, Math.sin(b) * FR), T = flyU.clone().multiplyScalar(-Math.sin(b)).addScaledVector(flyV, Math.cos(b));
    flyer.position.copy(P); flyer.up.copy(P).normalize(); flyer.lookAt(P.clone().add(T).add(O));
    if (R() < .5) puff(root, P.x - T.x * 4, P.y - T.y * 4, P.z - T.z * 4, 0xffffff, .9, .02);
    cloudG.rotation.y = t * .03;
  });
  // ---------- dioramas: cada mapa en miniatura sobre su peana, de pie sobre la superficie del globo ----------
  const BUILD = { ciudad: city, aeropuerto: airport, feria, touge, cantera, volcan, costa, tokio, sabana, rio, capadocia, yucatan, sidney, alpes, muralla };
  // Deformación toon (en el sombreador, en el espacio del diorama sin escalar, así también se deforma lo que se mueve):
  // la peana se estrecha hasta un tercio donde toca el planeta, con barriga; lo de encima crece hacia arriba y el suelo se abomba un poco
  const DFM_HEAD = `uniform mat4 uDMat, uDInv; uniform float uDR;
vec4 dfm(vec4 wp) { vec3 b = (uDInv * wp).xyz; float y = b.y, s = clamp(1. + y / ${PED_H}., 0., 1.);
  float f = y >= 0. ? 1. + y * .028 : .32 + .68 * pow(s, .55) + .12 * sin(3.14159 * s) * s;
  b.y += 2. * max(0., 1. - dot(b.xz, b.xz) / (uDR * uDR)) * smoothstep(-6., 0., y);
  b.xz *= f; return uDMat * vec4(b, 1.); }
`;
  const DFM_PROJ = `vec4 mvPosition = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
#endif
  mvPosition = viewMatrix * dfm(modelMatrix * mvPosition);
  gl_Position = projectionMatrix * mvPosition;`;
  function deform(body, half) {
    const U = { uDMat: { value: new THREE.Matrix4() }, uDInv: { value: new THREE.Matrix4() }, uDR: { value: half * 1.25 } }, made = new Map();
    const mk = m => { let o = made.get(m); if (o) return o; o = m.clone(); made.set(m, o);
      o.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); sh.vertexShader = DFM_HEAD + sh.vertexShader.replace('#include <project_vertex>', DFM_PROJ); };
      o.customProgramCacheKey = () => 'dfm'; return o; };
    const visit = o => { if (o.isMesh) { o.material = Array.isArray(o.material) ? o.material.map(mk) : mk(o.material); o.frustumCulled = false; } o.children.forEach(visit); };
    visit(body); return U;
  }
  const isl = ISLANDS.map((I, i) => {
    const p = spots[i], la = I.lat * D2R, lo = I.lon * D2R, g = new THREE.Group(); globe.add(g);
    const Z = new THREE.Vector3(Math.sin(la) * Math.sin(lo), -Math.cos(la), Math.sin(la) * Math.cos(lo)).normalize(), X = new THREE.Vector3().crossVectors(p, Z);   // +z del diorama: hacia el sur (abajo en pantalla)
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, p, Z)); g.position.copy(p).multiplyScalar(GR + VS * 1.5 + V.sink);
    const k = 34 / Math.max(34, I.w);   // la ciudad, más grande, a la misma talla que los circuitos
    const body = new THREE.Group(); body.scale.setScalar(DS * k); g.add(body); PID = I.id; BUILD[I.id](body, I); bake(body, { geo: BOX });
    const U = deform(body, Math.max(I.w, I.d) / 2);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(34 * DS + 2, 10, 34 * DS + 2), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 3; hit.userData.i = i; g.add(hit);
    const sel = dyn(g, 0, -.2, 0); const r = 34 * DS * .62;
    for (let k = 0; k < 32; k++) { if (k % 3 === 2) continue; const a = k / 32 * TAU; bx(sel, .9, .3, .45, 0xf2c230, Math.cos(a) * r, 0, Math.sin(a) * r, -a, false, glow(0xf2c230)); }
    sel.visible = false;
    return { I, g, body, hit, sel, lift: 0, k, U };
  });
  // marcador sobre el diorama elegido: rombo rojo que flota y gira
  const pin = dyn(root); bx(pin, 2.2, 2.2, 2.2, 0xd83a4a, 0, 0, 0, 0, false, glow(0xff3a5a)).rotation.set(Math.PI / 4, 0, Math.PI / 4); bx(pin, 1, 1, 1, 0xf4f4e8, 0, 2.6, 0, 0, false, glow(0xffffff)).rotation.set(Math.PI / 4, 0, Math.PI / 4);

  // ---------- estado, cámara y controles ----------
  const st = { on: false, i: 0, hov: -1, t: 0, go: null, cam: new THREE.Vector3(0, 30, 200), look: new THREE.Vector3(), onPick: null, onBack: null, card: null, back: false };
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function hitAt(cx, cy) {   // el globo tapa los dioramas de detrás
    ndc.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
    const h = ray.intersectObjects([...isl.map(s => s.hit), globe.userData.mesh], false)[0]; return h && h.object.userData.i !== undefined ? h.object.userData.i : -1;
  }
  addEventListener('pointermove', e => { if (st.on && !st.go) st.hov = hitAt(e.clientX, e.clientY); });
  addEventListener('pointerdown', e => {
    if (!st.on || st.go || e.target.closest?.('#sel .card, #sel button')) return;
    const i = hitAt(e.clientX, e.clientY); if (i < 0) return;
    if (i === st.i) confirm(); else select(i);
  });
  addEventListener('keydown', e => {
    if (!st.on || st.go) return;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') { select((st.i + 1) % isl.length); e.preventDefault(); }
    else if (e.code === 'ArrowLeft' || e.code === 'KeyA') { select((st.i + isl.length - 1) % isl.length); e.preventDefault(); }
    else if (e.code === 'Enter' || e.code === 'Space') { confirm(); e.preventDefault(); }
    else if (e.code === 'Escape' && st.back) { st.onBack?.(); }
  });
  function select(i) { st.i = i; st.card?.(isl[i].I, i); }
  function confirm() { const I = isl[st.i].I; if (!I.play) { st.card?.(I, st.i, true); return; } st.go = { t: 0, id: I.id }; }
  // giro del globo que pone el punto (lat, lon) delante y un poco arriba (encima de la tarjeta)
  const TLAT = V.tlat * D2R, qx = new THREE.Quaternion(), qy = new THREE.Quaternion(), qs = new THREE.Quaternion(), qT = new THREE.Quaternion(), XA = new THREE.Vector3(1, 0, 0), YA = new THREE.Vector3(0, 1, 0);
  const faceQ = (I, sway) => { qy.setFromAxisAngle(YA, -I.lon * D2R + sway); qx.setFromAxisAngle(XA, I.lat * D2R - TLAT); return qT.copy(qx).multiply(qy); };
  const tmp = new THREE.Vector3(), wp = new THREE.Vector3(), nrm = new THREE.Vector3(), CAM = new THREE.Vector3(...V.cam), LOOK = new THREE.Vector3(...V.look);
  function step(dt) {
    st.t += dt; const t = st.t;
    for (const a of anim) a(t, dt);
    for (let k = parts.length - 1; k >= 0; k--) { const q = parts[k]; q.life -= dt; q.o.position.y += q.vy * dt * 4; q.o.scale.setScalar(q.s * (.5 + (2.4 - q.life) * .5)); q.o.material.opacity = clamp(q.life / 2.4, 0, 1) * .9; if (q.life <= 0) { q.o.removeFromParent(); parts.splice(k, 1); } }
    const cur = isl[st.i];
    globe.quaternion.slerp(faceQ(cur.I, st.go ? 0 : Math.sin(t * .22) * .14), Math.min(1, dt * (st.go ? 6 : 2.6)));
    isl.forEach((s, k) => {
      const on = k === st.i, hv = k === st.hov && !on;
      s.lift += ((on ? .8 : hv ? .4 : 0) - s.lift) * Math.min(1, dt * 5); const sc = DS * s.k * (on ? V.selS : V.others); s.body.scale.setScalar(s.body.scale.x + (sc - s.body.scale.x) * Math.min(1, dt * 6));
      s.body.position.y = PED_H * s.body.scale.x * .86 + s.lift + Math.sin(t * 1.4 + k) * .08;   // la peana medio hundida en el planeta
      s.sel.visible = on; if (on) s.sel.rotation.y = t * .5;
    });
    root.updateMatrixWorld(true); for (const s of isl) { s.U.uDMat.value.copy(s.body.matrixWorld); s.U.uDInv.value.copy(s.body.matrixWorld).invert(); }
    cur.g.getWorldPosition(wp); nrm.copy(wp).sub(O).normalize();
    pin.position.copy(wp).sub(O).addScaledVector(nrm, cur.body.position.y + 15 * cur.body.scale.x + 1.5 + Math.sin(t * 2.2) * .6); pin.rotation.y = t * 1.6;
    let camT = tmp.copy(CAM).multiplyScalar(camK()), lookT = LOOK, k = Math.min(1, dt * 2.4), fov = V.fov;
    if (st.go) {   // confirmado: la cámara se lanza hacia el diorama y destello
      st.go.t += dt; const g = ease(Math.min(1, st.go.t / .9)), dp = wp.clone().sub(O);
      camT = CAM.clone().multiplyScalar(camK()).lerp(dp.clone().addScaledVector(nrm, 16).add(new THREE.Vector3(0, 4, 0)), g); lookT = LOOK.clone().lerp(dp, g); k = Math.min(1, dt * 7); fov = V.fov - 10 * g;
      if (st.go.t > .9 && !st.go.done) { st.go.done = true; const id = st.go.id; setTimeout(() => { st.go = null; st.onPick?.(id); }, 30); }
    }
    st.cam.lerp(camT, k); st.look.lerp(lookT, k);
    camera.position.copy(st.cam).add(O); camera.lookAt(st.look.x + O.x, st.look.y + O.y, st.look.z + O.z);
    if (Math.abs(camera.fov - fov) > .01) camera.fov += (fov - camera.fov) * Math.min(1, dt * 6);
    // desplazamiento en pantalla (sin mover la cámara ni cambiar la perspectiva); al confirmar vuelve al centro para el zoom
    camera.updateProjectionMatrix(); { const off = offNow(), gk = st.go ? 1 - ease(Math.min(1, st.go.t / .9)) : 1, E = camera.projectionMatrix.elements; E[8] = -off[0] * 2 * gk; E[9] = off[1] * 2 * gk; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); }
    sky.position.copy(camera.position);
    return st.go ? clamp(st.go.t / .9, 0, 1) : 0;
  }
  return {
    get on() { return st.on; },
    open(id, { back = false } = {}) { st.on = true; st.back = back; root.visible = true; st.go = null; const i = ISLANDS.findIndex(I => I.id === id); select(i >= 0 ? i : 0); st.cam.set(0, 40, 210); st.look.copy(LOOK); globe.quaternion.copy(faceQ(isl[st.i].I, 1.2)); },
    close() { st.on = false; root.visible = false; st.hov = -1; },
    step, select, confirm,
    set onPick(f) { st.onPick = f; }, set onBack(f) { st.onBack = f; }, set card(f) { st.card = f; },
    get index() { return st.i; },
  };
}
