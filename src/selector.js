// Drift Flip · MUNDO: pantalla para elegir mapa. La Tierra de verdad en vóxeles (src/earth.js; en la propia escena del juego, muy lejos de la ciudad)
// con cada mapa en su sitio real: primero la CIUDAD y después los 9 circuitos del mundo (src/circuits.js). Cada sitio es un anillo pintado en el
// terreno con un rombo de luz; al elegirlo, su maqueta (src/marks.js) aparece encima como holograma (src/holo.js).
// Al elegir, el globo gira hasta poner delante el sitio. Todo tiene vida: nubes que orbitan, el avión y el coche de la órbita.
import * as THREE from 'three';
import { CIRCUITS, TRACK } from './circuits.js';
import { isLand, coast, relief, biome } from './earth.js';
import { makeMarks, THEME } from './marks.js';
import { makeHolo } from './holo.js';
import { makeSkyFx } from './skyfx.js';

const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = t => t * t * (3 - 2 * t);
// cada mapa en su sitio de verdad (aprox.): la ciudad en mitad del Atlántico y los circuitos en su país; las flechas van hacia el este
// dando la vuelta al mundo desde la ciudad
const east = I => ((I.lon + 40) % 360 + 360) % 360;
export const ISLANDS = [
  { id: 'ciudad', lat: 30, lon: -40, name: 'CIUDAD', kana: 'シティ', play: true, pos: [-40, 0, 0], w: 50, d: 44,
    desc: 'LA CIUDAD-SKATEPARK: PARQUE, RASCACIELOS, BARRIO HONGYADONG, JARDÍN, POLÍGONO Y PUERTO. BARRA INFINITA, MONORRAÍL, GRÚA IMÁN, BALLENA, GRAN BICHO Y DRONES.', stats: '54 PIEZAS · 4 ZONAS' },
  ...CIRCUITS.map(c => ({ id: c.id, lat: c.lat, lon: c.lon, name: c.name, kana: c.kana, play: true, w: 34, d: 34, circuit: true,
    desc: c.desc, stats: (TRACK[c.id].L / 1000).toFixed(1).replace('.', ',') + ' KM · 3 VUELTAS · 4 RIVALES' })).sort((a, b) => east(a) - east(b) || b.lat - a.lat),
];

// el globo en sectores, cada uno con su malla, su eje (dir) y su apertura (ang) para saltarse los que quedan detrás. slot[q]: [atributo de color, primer vértice]
// del cuadrado q, para teñir los anillos. (Vértices propios y de 4 en 4 bytes: compartir uno solo grande, o 3 bytes sueltos, atasca el primer dibujo)
function globeSectors(mat, scale, pos, nor, col, nq, R) {
  const N = 3, B = Array.from({ length: 6 * N * N }, () => ({ ids: [], dir: new THREE.Vector3() })), v = new THREE.Vector3(), cell = t => Math.min(N - 1, Math.floor((t * .5 + .5) * N)), slot = new Array(nq);
  const at = q => { const o = q * 12; return v.set(pos[o] + pos[o + 6], pos[o + 1] + pos[o + 7], pos[o + 2] + pos[o + 8]).normalize(); };   // centro del cuadrado: media de dos esquinas opuestas
  for (let q = 0; q < nq; q++) {
    at(q); const ax = Math.abs(v.x), ay = Math.abs(v.y), az = Math.abs(v.z), m = Math.max(ax, ay, az), f = m === ax ? 0 : m === ay ? 1 : 2;
    const [a, b, c] = f === 0 ? [v.x, v.y, v.z] : f === 1 ? [v.y, v.x, v.z] : [v.z, v.x, v.y], s = B[(f * 2 + (a > 0 ? 1 : 0)) * N * N + cell(b / m) * N + cell(c / m)];
    s.ids.push(q); s.dir.add(v);
  }
  const sectors = B.filter(s => s.ids.length).map(s => {
    s.dir.normalize(); let min = 1; const n = s.ids.length, P = new Int16Array(n * 16), D = new Int8Array(n * 16), C = new Uint8Array(n * 16).fill(255), ix = new Uint32Array(n * 6), colA = new THREE.BufferAttribute(C, 4, true);
    s.ids.forEach((q, i) => {
      min = Math.min(min, at(q).dot(s.dir)); slot[q] = [colA, i * 4];
      for (let k = 0; k < 4; k++) for (let a = 0; a < 3; a++) { const o = (q * 4 + k) * 3 + a, t = (i * 4 + k) * 4 + a; P[t] = pos[o]; D[t] = nor[o]; C[t] = col[o]; }
      const v0 = i * 4; ix.set([v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3], i * 6);
    });
    const g = new THREE.BufferGeometry(), ang = Math.acos(min), k = 1 / scale;
    g.setAttribute('position', new THREE.BufferAttribute(P, 4)); g.setAttribute('normal', new THREE.BufferAttribute(D, 4, true)); g.setAttribute('color', colA);
    g.setIndex(new THREE.BufferAttribute(ix, 1)); g.boundingSphere = new THREE.Sphere(s.dir.clone().multiplyScalar(R * k), (2 * Math.sin(ang / 2) * R + 6) * k);
    const m = new THREE.Mesh(g, mat); m.scale.setScalar(scale);
    return { m, dir: s.dir, ang };
  });
  return { sectors, slot };
}

export function makeSelector({ scene, camera, part, bake, BOX, glow, sky, grad }) {
  // encuadre: el sitio elegido en el horizonte del globo, de lado, con la maqueta en holograma encima; el globo desplazado en pantalla
  // hacia el hueco que deja el póster rojo de la izquierda (en vertical, hacia arriba, encima del póster de abajo)
  const V = { tlat: 52, cam: [0, 40, 70], look: [0, 50, 38], fov: 46 };
  const tall = () => innerWidth < innerHeight, offNow = () => tall() ? [0, -.17] : [.2, 0], camK = () => tall() ? 1.65 : clamp(2.1 / (innerWidth / innerHeight), 1.08, 1.8);   // cuanto más estrecha la ventana, más lejos la cámara para que quepan globo y anillo
  const O = new THREE.Vector3(0, 0, 7000);   // lejos de todo: debajo solo hay cielo
  const root = new THREE.Group(); root.position.copy(O); root.visible = false; scene.add(root);
  let seed = 7; const R = () => { seed = seed * 16807 % 2147483647; return (seed - 1) / 2147483646; }, rr = (a, b) => a + R() * (b - a), pk = a => a[R() * a.length | 0];
  const bx = (g, w, h, d, c, x, y, z, ry = 0, hull = true, m) => { const o = part(g, w, h, d, c, x, y, z, hull, m); if (ry) { o.rotation.y = ry; if (hull) g.children[g.children.length - 1].rotation.y = ry; } return o; };
  const dyn = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.userData.dyn = true; p.add(g); return g; };
  const anim = [];   // funciones (t, dt) que animan cada isla

  // ---------- partículas (cascada, humo, estela): pool reutilizable sin clonar ni fugar materiales ----------
  const parts = [], puffPool = [];
  function puff(p, x, y, z, c, s = 1.5, vy = .3) {
    let q;
    if (parts.length >= 160) { q = parts.shift(); }
    else if (puffPool.length) { q = puffPool.pop(); q.o.visible = true; }
    else { const o = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .9 })); p.add(o); q = { o, life: 0, vy: 0, s: 1 }; }
    q.o.material.color.setHex(c); q.o.material.opacity = .9; q.o.position.set(x, y, z); q.o.scale.setScalar(s * .5);
    q.life = 2.4; q.vy = vy; q.s = s; parts.push(q); return q;
  }
  // ---------- el globo: la Tierra de verdad en vóxeles (src/earth.js): mares someros junto a la costa, playas, biomas, cordilleras con nieve y polos ----------
  // La ciudad es una isla en mitad del Atlántico, el doble de grande que el anillo de un circuito.
  const D2R = Math.PI / 180, GR = 58, VS = .5;   // medio vóxel: el doble de cubos por lado que antes, superficie más lisa (la máscara de tierra es de medio grado, justo un vóxel)
  const dirOf = (lat, lon) => new THREE.Vector3(Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon));
  const spots = ISLANDS.map(I => dirOf(I.lat * D2R, I.lon * D2R));
  const noise = v => .5 * Math.sin(2.1 * v.x + 1.3 * v.z + .5) + .38 * Math.sin(3.7 * v.y - 2.2 * v.x + 1.1) + .27 * Math.sin(5.3 * v.z + 4.1 * v.y - .7) + .16 * Math.sin(9.1 * v.x - 7.3 * v.z + 2.3) + .1 * Math.sin(13 * v.y + 11 * v.x);
  const fine = v => Math.sin(31 * v.x + 17 * v.y) * Math.sin(23 * v.z - 29 * v.y) + .5 * Math.sin(57 * v.x - 41 * v.z);
  const BIO = {   // [suelo, copa], y cuánto se levanta
    grass: [0x6ab85a, 0x5aa84a, 1], taiga: [0x4a8a4a, 0x2f6f3f, 2], tundra: [0x9aa88a, 0xb0b8a0, 1], desert: [0xe8c87a, 0xd8b068, 1],
    savanna: [0xb8b85a, 0xa8a848, 1], jungle: [0x3f9a3a, 0x2a7a2a, 2], ice: [0xf4f8fc, 0xffffff, 1],
  };
  const globe = new THREE.Group(); root.add(globe);
  // anillo de cada sitio pintado en los propios vóxeles del globo (se funde con el terreno); cambia de color al pasar por encima o elegirlo
  const RING = [.041, .052], CORE = .012, rings = ISLANDS.map(() => ({ cells: [], st: -1 }));
  {
    const cellM = new Map(), v = new THREE.Vector3(), BASE_A = .12, GR2 = GR * GR, RIN2 = (GR - VS * 1.05) ** 2, nSpots = spots.length;   // solo se recorre la cáscara esférica
    // celdas en la rejilla de VS (índices enteros) → color; lo que se apila encima también cae en la rejilla, así se pueden quitar las caras tapadas
    const KEY = (i, j, k) => ((i + 256) * 512 + (j + 256)) * 512 + (k + 256);
    const put = (x, y, z, c) => { const key = KEY(Math.round(x / VS), Math.round(y / VS), Math.round(z / VS)); cellM.set(key, c); return key; };
    const addCell = (x, y, z) => {
      const d = Math.hypot(x, y, z); if (d > GR || d <= GR - VS * 1.05) return;
      v.set(x, y, z).divideScalar(d);
      const lat = Math.asin(v.y) / D2R, lon = Math.atan2(v.x, v.z) / D2R;
      let near = -1, ni = 0; for (let i = 0; i < nSpots; i++) { const a = spots[i].dot(v); if (a > near) { near = a; ni = i; } }
      const ang = Math.acos(Math.min(1, near)), site = ISLANDS[ni].id;
      let land = isLand(lat, lon), c, up = 0, top = null;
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
        if (h) { up = 1 + h * 2; top = h >= 3 ? 0xf4f6fa : h === 2 ? (n > 0 ? 0x8a8070 : 0x9a8c78) : 0x9a8460; }
        if (cd === 0 && !h && b !== 'ice' && b !== 'tundra') { c = 0xe8d8a0; up = 0; top = null; }   // playa
        if (ang < .07 && up > 1) { up = 1; if (h) top = h >= 3 ? 0xf4f6fa : 0x9a8460; }   // bajo cada sitio el terreno se allana: las montañas no tapan el monumento ni su circuito
        if (site === 'ciudad' && ang > BASE_A * .9 && ang < BASE_A * 1.25) { c = 0xf0e0a8; up = 0; top = null; }   // playa de la isla
      }
      const rs = site === 'ciudad' ? 2 : 1, inRing = ang > RING[0] * rs && ang < RING[1] * rs, inCore = ang < CORE * rs;   // en la isla de la ciudad, el anillo también al doble
      if (inRing || inCore) { up = Math.min(up, land ? 1 : 0); if (up) top = c; }
      let kTop = put(x, y, z, c);
      for (let k = 1; k <= up; k++) kTop = put(x + v.x * VS * k, y + v.y * VS * k, z + v.z * VS * k, k === up ? top : land ? 0x8a7a5a : 0xdde8f0);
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
    const { sectors, slot } = globeSectors(new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad, vertexColors: true }), VS / 2, pos, nor, col, nq, GR);
    globe.userData.sectors = sectors; globe.userData.quads = vr; globe.userData.slot = slot;
    for (const s of globe.userData.sectors) globe.add(s.m);
    // para el ratón: una esfera invisible en vez de recorrer cientos de miles de cubos
    const hitG = new THREE.Mesh(new THREE.SphereGeometry(GR + VS, 32, 16), new THREE.MeshBasicMaterial({ visible: false })); globe.add(hitG); globe.userData.hit = hitG;
  }
  const _ca = new THREE.Color(), _cb = new THREE.Color();
  function paintRing(k, stt) {   // 0 reposo · 1 encima · 2 elegido
    const r = rings[k]; if (r.st === stt) return; r.st = stt;
    const acc = THEME[ISLANDS[k].id][1], { quads, slot } = globe.userData;
    for (const [key, c, core] of r.cells) {
      _ca.setHex(c); _cb.setHex(acc);
      if (stt === 2) _ca.copy(_cb).lerp(_ca.setHex(0xffffff), core ? .5 : .2); else _ca.lerp(_cb, core ? .75 : stt ? .7 : .4);
      const [q0, n] = quads.get(key), R8 = _ca.r * 255 | 0, G8 = _ca.g * 255 | 0, B8 = _ca.b * 255 | 0;
      for (let q = q0; q < q0 + n; q++) {
        const [A, v0] = slot[q]; for (let u = v0 * 4; u < v0 * 4 + 16; u += 4) { A.array[u] = R8; A.array[u + 1] = G8; A.array[u + 2] = B8; }
        A.addUpdateRange(v0 * 4, 16); A.needsUpdate = true;
      }
    }
  }
  // ---------- nubes que orbitan (van por encima de los sitios) ----------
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
  const _fP = new THREE.Vector3(), _fT = new THREE.Vector3(), _fL = new THREE.Vector3();
  anim.push((t, dt) => {
    const a = t * .45; rider.position.set(Math.cos(a) * OR, 0, Math.sin(a) * OR); rider.rotation.y = -a;
    const b = t * .28, FR = GR + 10;
    _fP.copy(flyU).multiplyScalar(Math.cos(b) * FR).addScaledVector(flyV, Math.sin(b) * FR);
    _fT.copy(flyU).multiplyScalar(-Math.sin(b)).addScaledVector(flyV, Math.cos(b));
    flyer.position.copy(_fP); flyer.up.copy(_fP).normalize(); flyer.lookAt(_fL.copy(_fP).add(_fT).add(O));
    if (R() < Math.min(1, dt * 30)) puff(root, _fP.x - _fT.x * 4, _fP.y - _fT.y * 4, _fP.z - _fT.z * 4, 0xffffff, .9, .02);
    cloudG.rotation.y = t * .03;
  });
  // ---------- sitios: en reposo anillo en el terreno + rombo de luz; al elegirlo, la maqueta como holograma encima (src/holo.js) ----------
  const MRK = makeMarks({ bx, dyn, bake, BOX, glow, anim, TRACK });
  const isl = ISLANDS.map((I, i) => {
    const p = spots[i], la = I.lat * D2R, lo = I.lon * D2R, g = new THREE.Group(); globe.add(g);
    const Z = new THREE.Vector3(Math.sin(la) * Math.sin(lo), -Math.cos(la), Math.sin(la) * Math.cos(lo)).normalize(), X = new THREE.Vector3().crossVectors(p, Z);   // +z del sitio: hacia el sur (abajo en pantalla)
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, p, Z)); g.position.copy(p).multiplyScalar(GR + VS * 1.5);
    const beacon = new THREE.Group(); g.add(beacon); MRK.beacon(beacon, I.id); bake(beacon, { geo: BOX });
    const body = new THREE.Group(); body.visible = false; g.add(body); const dims = MRK.site(body, I.id); bake(body, { geo: BOX });
    const holo = makeHolo(body, g, THEME[I.id][1], dims), hs = Math.max(1, dims.R / 6.5);   // la ciudad, más grande: también se toca en más sitio
    const hit = new THREE.Mesh(new THREE.BoxGeometry(10 * hs, 8 * hs, 10 * hs), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 2.5 * hs; hit.userData.i = i; g.add(hit);
    return { I, g, beacon, body, holo, hit, popT: 0 };
  });

  const SKYFX = makeSkyFx({ root, bx, dyn, bake, BOX, glow, camera, sky });   // cielo del sitio, lo que vuela y el cartel del récord (src/skyfx.js)
  const _b = new THREE.Vector3(), _o = new THREE.Vector3(), _l = new THREE.Vector3(), _t = new THREE.Vector3();
  // ---------- estado, cámara y controles ----------
  const st = { on: false, i: 0, hov: -1, t: 0, go: null, cam: new THREE.Vector3(0, 30, 200), look: new THREE.Vector3(), onPick: null, onBack: null, card: null, back: false, opt: false, onEnter: null, onOptKey: null, sp: new THREE.Vector3(), px: { h: {}, c: {} }, ipx: [], optHl: 0 };   // opt: dentro de un sitio, con sus modos colgando de la isla
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function hitAt(cx, cy) {   // el globo tapa los dioramas de detrás
    ndc.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
    const h = ray.intersectObjects([...isl.map(s => s.hit), globe.userData.hit], false)[0]; return h && h.object.userData.i !== undefined ? h.object.userData.i : -1;
  }
  function isletAt(cx, cy) {   // dentro de un sitio: -1 nada, 0 la isla (gran premio), 1..5 las islitas de cada clase
    ndc.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
    const h = ray.intersectObjects([...ilt.map(o => o.hit), isl[st.i].hit], false)[0]; if (!h) return -1;
    return h.object.userData.ilt != null ? h.object.userData.ilt + 1 : 0;
  }
  addEventListener('pointermove', e => { if (!st.on || st.go) return; if (st.opt) { const k = isletAt(e.clientX, e.clientY); if (k >= 0) st.onOptHover?.(k); document.body.style.cursor = k >= 0 ? 'pointer' : ''; return; } st.hov = hitAt(e.clientX, e.clientY); });
  addEventListener('pointerdown', e => {
    if (!st.on || st.go || e.target.closest?.('#sel .card, #sel button, #sel .hint, #selopt button')) return;
    const i = hitAt(e.clientX, e.clientY);
    if (st.opt) { const k = isletAt(e.clientX, e.clientY); if (k >= 0) st.onOptPick?.(k); else if (i >= 0 && i !== st.i) select(i); else st.onOptBack?.(); return; }   // dentro de un sitio: tocar fuera de las tarjetas vuelve (u otro sitio, va a él)
    if (i < 0) return;
    if (i === st.i) enter(); else select(i);
  });
  addEventListener('keydown', e => {
    if (!st.on || st.go) return;
    if (st.opt && st.onOptKey?.(e)) { e.preventDefault(); return; }   // dentro del sitio: las tarjetas de modo se llevan sus teclas
    if (e.code === 'ArrowRight' || e.code === 'KeyD') { select((st.i + 1) % isl.length); e.preventDefault(); }
    else if (e.code === 'ArrowLeft' || e.code === 'KeyA') { select((st.i + isl.length - 1) % isl.length); e.preventDefault(); }
    else if (e.code === 'Enter' || e.code === 'Space') { enter(); e.preventDefault(); }
    else if (e.code === 'Escape' && st.back) { st.onBack?.(); }
  });
  function select(i) { st.opt = false; setIslets(null); st.i = i; st.card?.(isl[i].I, i); }
  function enter() { const I = isl[st.i].I; if (!I.play) { st.card?.(I, st.i, true); return; } if (!st.onEnter?.(I)) confirm(); }   // ENTRAR: un sitio con modos los abre (onEnter); si no, a jugar
  function confirm(cls = null) { const I = isl[st.i].I; if (!I.play) { st.card?.(I, st.i, true); return; } st.go = { t: 0, id: I.id, cls }; }   // cls: copa de una clase (tarjetas de modo)
  // ---------- islitas de modos: al ENTRAR en un sitio, 5 islitas en arco por detrás de la isla, cada una con el coche de su clase en holograma ----------
  const ilt = [], ITH = .24, ISP = .13, ISH = -.035, IH = 5, padG = new THREE.CylinderGeometry(1, 1.25, .5, 6), iHold = new THREE.Group();   // ISH: el arco, un poco girado hacia la izquierda
  const iClr = new THREE.Mesh(new THREE.PlaneGeometry(.01, .01), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  iClr.frustumCulled = false; iClr.renderOrder = 19; iClr.onBeforeRender = r => { r.state.buffers.depth.setMask(true); r.clearDepth(); }; iHold.add(iClr);   // borra la profundidad justo antes de las islitas
  const iClr2 = iClr.clone(); iClr2.frustumCulled = false; iClr2.onBeforeRender = iClr.onBeforeRender; iClr2.renderOrder = 39; iHold.add(iClr2); let iTop = null;   // y otra vez antes de la maqueta de la isla
  function setIslets(list) {   // list: [{ obj (coche, Object3D), acc (color) }] o null para quitarlas
    for (const o of ilt) { o.g.removeFromParent(); o.g.traverse(m => { if (m.geometry && m.geometry !== padG && m.geometry !== BOX) m.geometry.dispose(); }); }
    ilt.length = 0; iHold.removeFromParent();
    if (iTop) { iTop.body.traverse(m => { if (m.isMesh) m.renderOrder -= 40; }); iTop = null; }
    if (!list) return;
    const cur = isl[st.i]; iTop = cur; cur.body.traverse(m => { if (m.isMesh) m.renderOrder += 40; });   // capas: lo demás < islitas < la maqueta de la isla, delante de todo
    iHold.position.copy(cur.g.position); iHold.quaternion.copy(cur.g.quaternion); globe.add(iHold);   // en el marco de la isla pero aparte: si la isla crece (gran premio), ellas no
    list.forEach((it, k) => {
      // en el cielo, siguiendo la curva del horizonte: sobre una esfera mayor que el globo, por detrás de la isla y abiertas a los lados
      const ph = (k - (list.length - 1) / 2) * ISP + ISH, d = _t.set(Math.sin(ph), Math.cos(ph) * Math.cos(ITH), -Math.cos(ph) * Math.sin(ITH)).normalize(), g = new THREE.Group();
      g.position.set(0, -(GR + VS * 1.5), 0).addScaledVector(d, GR + IH); g.quaternion.setFromUnitVectors(_o.set(0, 1, 0), d); iHold.add(g);
      const pad = new THREE.Mesh(padG, new THREE.MeshBasicMaterial({ color: it.acc, transparent: true, opacity: .55, depthWrite: false })); pad.scale.set(2.2, 1, 2.2); g.add(pad);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.9, .12, 4, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true })); ring.rotation.x = Math.PI / 2; ring.position.y = .3; g.add(ring);
      const body = new THREE.Group(); body.visible = false; g.add(body);
      const car = it.obj; car.scale.setScalar(1.4); car.position.y = -3.4; body.add(car); bake(body, {});
      const holo = makeHolo(body, g, it.acc);
      const hit = new THREE.Mesh(new THREE.BoxGeometry(7, 9, 7), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 4; hit.userData.ilt = k; g.add(hit);
      g.traverse(m => { if (m.isMesh) m.renderOrder = 20 + m.renderOrder; });   // siempre delante de lo que vuela (nubes, cometas…): se pintan después de borrar la profundidad (iClr)
      ilt.push({ g, body, holo, hit, t: -k * .09, sc: 0 });
    });
  }
  // giro del globo que pone el punto (lat, lon) delante y un poco arriba (encima de la tarjeta)
  const TLAT = V.tlat * D2R, qx = new THREE.Quaternion(), qy = new THREE.Quaternion(), qs = new THREE.Quaternion(), qT = new THREE.Quaternion(), XA = new THREE.Vector3(1, 0, 0), YA = new THREE.Vector3(0, 1, 0);
  const faceQ = (I, sway) => { qy.setFromAxisAngle(YA, -I.lon * D2R + sway); qx.setFromAxisAngle(XA, I.lat * D2R - TLAT); return qT.copy(qx).multiply(qy); };
  const tmp = new THREE.Vector3(), wp = new THREE.Vector3(), nrm = new THREE.Vector3(), CAM = new THREE.Vector3(...V.cam), LOOK = new THREE.Vector3(...V.look);
  function step(dt) {
    st.t += dt; const t = st.t;
    for (const a of anim) a(t, dt);
    for (let k = parts.length - 1; k >= 0; k--) { const q = parts[k]; q.life -= dt; q.o.position.y += q.vy * dt * 4; q.o.scale.setScalar(q.s * (.5 + (2.4 - q.life) * .5)); q.o.material.opacity = clamp(q.life / 2.4, 0, 1) * .9; if (q.life <= 0) { q.o.visible = false; puffPool.push(q); parts[k] = parts[parts.length - 1]; parts.pop(); } }
    const cur = isl[st.i];
    globe.quaternion.slerp(faceQ(cur.I, st.go || st.opt ? 0 : Math.sin(t * .22) * .05), Math.min(1, dt * (st.go ? 6 : 2.6)));
    root.updateMatrixWorld(true);
    { const D = globe.worldToLocal(_o.copy(camera.position)).length(), hz = Math.acos(Math.min(1, GR / D)) + .3; _o.divideScalar(D); for (const s of globe.userData.sectors) s.m.visible = s.dir.angleTo(_o) - s.ang < hz; }   // la cara de atrás del globo no se dibuja (margen: el relieve asoma)
    isl.forEach((s, k) => {
      const on = k === st.i, hv = k === st.hov && !on;
      paintRing(k, on ? 2 : hv ? 1 : 0);
      s.holo.step(on, s.popT, dt, t);
      s.beacon.visible = !on;
      if (!on) { const gem = s.beacon.userData.gem, bs = hv ? 1.6 : 1; gem.rotation.y = t * 1.5 + k; gem.position.y = 1.5 + Math.sin(t * 2 + k) * .15; s.beacon.scale.setScalar(s.beacon.scale.x + (bs - s.beacon.scale.x) * Math.min(1, dt * 10)); }
      s.popT = on ? s.popT + dt : 0;
    });
    root.updateMatrixWorld(true); cur.g.getWorldPosition(wp); nrm.copy(wp).sub(O).normalize();
    SKYFX.step(cur.I.id, _b.copy(wp).sub(O), nrm, t, dt);
    let camT = tmp.copy(CAM).multiplyScalar(camK()), lookT = LOOK, k = Math.min(1, dt * 2.4), fov = V.fov;
    if (st.opt && !st.go) { const dp = _o.copy(wp).sub(O); camT.lerp(dp.addScaledVector(nrm, 16), .14); lookT = _l.copy(LOOK).lerp(wp.clone().sub(O), .12); fov = V.fov - 3; }   // dentro: un poco de zoom hacia la isla
    if (st.go) {   // confirmado: la cámara se lanza hacia el sitio y destello
      st.go.t += dt; const g = ease(Math.min(1, st.go.t / .9)), dp = wp.clone().sub(O);
      camT = CAM.clone().multiplyScalar(camK()).lerp(dp.clone().addScaledVector(nrm, 16).add(new THREE.Vector3(0, 4, 0)), g); lookT = LOOK.clone().lerp(dp, g); k = Math.min(1, dt * 7); fov = V.fov - 10 * g;
      if (st.go.t > .9 && !st.go.done) { st.go.done = true; const { id, cls } = st.go; setTimeout(() => { st.go = null; st.onPick?.(id, cls); }, 30); }
    }
    st.cam.lerp(camT, k); st.look.lerp(lookT, k);
    camera.position.copy(st.cam).add(O); camera.lookAt(st.look.x + O.x, st.look.y + O.y, st.look.z + O.z);
    if (Math.abs(camera.fov - fov) > .01) camera.fov += (fov - camera.fov) * Math.min(1, dt * 6);
    // desplazamiento en pantalla (sin mover la cámara ni cambiar la perspectiva); al confirmar vuelve al centro para el zoom
    camera.updateProjectionMatrix(); { const off = offNow(), gk = st.go ? 1 - ease(Math.min(1, st.go.t / .9)) : 1, E = camera.projectionMatrix.elements; E[8] = -off[0] * 2 * gk; E[9] = off[1] * 2 * gk; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); }
    sky.position.copy(camera.position);
    for (let k = 0; k < ilt.length; k++) {   // islitas: aparecen una tras otra; la señalada crece
      const o = ilt[k]; o.t += dt; o.holo.step(o.t > 0, Math.max(0, o.t), dt, t + k);
      const tg = (st.optHl === k + 1 ? 1.35 : 1) * ease(clamp(o.t / .35, 0, 1)); o.sc += (tg - o.sc) * Math.min(1, dt * 12); o.g.scale.setScalar(Math.max(.001, o.sc));
    }
    isl.forEach((s, k) => { const tg = st.opt && k === st.i && st.optHl === 0 ? 1.2 : 1; s.g.scale.setScalar(s.g.scale.x + (tg - s.g.scale.x) * Math.min(1, dt * 10)); });   // gran premio señalado: la isla crece un poco
    camera.updateMatrixWorld(); st.sp.copy(wp).addScaledVector(nrm, 5).project(camera);   // punto de la isla en pantalla
    st.ipx.length = ilt.length + 1; for (let k = 0; k <= ilt.length; k++) {   // dónde caen en pantalla la isla (0) y cada islita (encima de su coche)
      const g = k ? ilt[k - 1].g : cur.g; _o.set(0, k ? 7 : -1, 0); g.localToWorld(_o).project(camera);
      st.ipx[k] = { x: (_o.x + 1) / 2 * innerWidth, y: (1 - _o.y) / 2 * innerHeight };
    }
    if (st.opt) {   // de dónde salen las líneas de los modos: lo más alto de la maqueta (la torre, la montaña, el árbol…), que gira con ella
      if (!cur.top) { cur.top = new THREE.Vector3(0, -1e9, 0); const m = new THREE.Matrix4(); cur.body.traverse(o => { const a = o.geometry?.attributes?.position; if (!o.isMesh || !a) return; m.identity(); for (let q = o; q && q !== cur.body; q = q.parent) { q.updateMatrix(); m.premultiply(q.matrix); } for (let j = 0; j < a.count; j++) { _t.fromBufferAttribute(a, j).applyMatrix4(m); if (_t.y > cur.top.y) cur.top.copy(_t); } }); }
      cur.body.updateMatrixWorld(true); _o.copy(cur.top).applyMatrix4(cur.body.matrixWorld).project(camera);
      st.px.h.x = (_o.x + 1) / 2 * innerWidth; st.px.h.y = (1 - _o.y) / 2 * innerHeight;
      _o.set(0, cur.top.y, 0).applyMatrix4(cur.body.matrixWorld).project(camera); st.px.c.x = (_o.x + 1) / 2 * innerWidth; st.px.c.y = (1 - _o.y) / 2 * innerHeight;   // su eje a esa altura (no gira): para colocar las tarjetas
    }
    return st.go ? clamp(st.go.t / .9, 0, 1) : 0;
  }
  return {
    get on() { return st.on; },
    open(id, { back = false } = {}) { st.on = true; st.back = back; root.visible = true; st.go = null; const i = ISLANDS.findIndex(I => I.id === id); for (const s of isl) s.popT = 0; select(i >= 0 ? i : 0); st.cam.set(0, 40, 210); st.look.copy(LOOK); globe.quaternion.copy(faceQ(isl[st.i].I, 1.2)); },
    close() { st.on = false; root.visible = false; st.hov = -1; },
    step, select, confirm, enter, setSign: SKYFX.setSign,
    get opt() { return st.opt; }, set opt(v) { st.opt = v; }, set onEnter(f) { st.onEnter = f; }, set onOptKey(f) { st.onOptKey = f; }, set onOptBack(f) { st.onOptBack = f; }, set onOptPick(f) { st.onOptPick = f; }, set onOptHover(f) { st.onOptHover = f; }, set optHl(k) { st.optHl = k; }, get islePx() { return st.ipx; }, setIslets,
    get anchorPx() { return st.px; },
    get sitePx() { return { x: (st.sp.x + 1) / 2 * innerWidth, y: (1 - st.sp.y) / 2 * innerHeight }; },
    set onPick(f) { st.onPick = f; }, set onBack(f) { st.onBack = f; }, set card(f) { st.card = f; },
    get index() { return st.i; },
  };
}
