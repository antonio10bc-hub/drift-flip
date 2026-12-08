// Drift Flip · MUNDO: pantalla para elegir mapa. La Tierra de verdad en vóxeles (src/earth.js; en la propia escena del juego, muy lejos de la ciudad)
// con cada mapa en su sitio real: primero la CIUDAD y después los 9 circuitos del mundo (src/circuits.js). Cada sitio es un monumento pequeño
// rodeado por su circuito en miniatura, con un cochecito dando vueltas (src/marks.js); al elegirlo, encima se dibuja el trazado como holograma.
// Al elegir, el globo gira hasta poner delante el sitio. Todo tiene vida: nubes que orbitan, el avión y el coche de la órbita.
import * as THREE from 'three';
import { CIRCUITS, TRACK } from './circuits.js';
import { isLand, coast, relief, biome } from './earth.js';
import { makeMarks } from './marks.js';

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
  // encuadre: el sitio elegido en el horizonte del globo, de lado, con el holograma del trazado encima; el globo desplazado en pantalla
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
  // La ciudad es una isla en mitad del Atlántico.
  const D2R = Math.PI / 180, GR = 58, VS = 1;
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
    const cells = [], v = new THREE.Vector3(), BASE_A = .06, GR2 = GR * GR, RIN2 = (GR - VS * 1.05) ** 2, nSpots = spots.length;   // solo se recorre la cáscara esférica (~42k celdas en vez de 1,6M)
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
        if (h) { up = 1 + h; top = h >= 3 ? 0xf4f6fa : h === 2 ? (n > 0 ? 0x8a8070 : 0x9a8c78) : 0x9a8460; }
        if (cd === 0 && !h && b !== 'ice' && b !== 'tundra') { c = 0xe8d8a0; up = 0; top = null; }   // playa
        if (ang < .07 && up > 1) { up = 1; if (h) top = h >= 3 ? 0xf4f6fa : 0x9a8460; }   // bajo cada sitio el terreno se allana: las montañas no tapan el monumento ni su circuito
        if (site === 'ciudad' && ang > BASE_A * .9 && ang < BASE_A * 1.25) { c = 0xf0e0a8; up = 0; top = null; }   // playa de la isla
      }
      cells.push([x, y, z, c]);
      for (let k = 1; k <= up; k++) cells.push([x + v.x * VS * k, y + v.y * VS * k, z + v.z * VS * k, k === up ? top : land ? 0x8a7a5a : 0xdde8f0]);
    };
    for (let x = -GR; x <= GR; x += VS) for (let y = -GR; y <= GR; y += VS) {
      const r2 = GR2 - x * x - y * y; if (r2 < 0) continue;
      const zMax = Math.floor(Math.sqrt(r2)), ri2 = RIN2 - x * x - y * y, zMin = ri2 > 0 ? Math.floor(Math.sqrt(ri2)) + 1 : 0;
      for (let z = zMin; z <= zMax; z += VS) { addCell(x, y, z); if (z > 0) addCell(x, y, -z); }
    }
    const gm = new THREE.InstancedMesh(BOX, new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }), cells.length), M4 = new THREE.Matrix4(), C = new THREE.Color();
    cells.forEach(([x, y, z, c], i) => { gm.setMatrixAt(i, M4.makeScale(VS * 1.02, VS * 1.02, VS * 1.02).setPosition(x, y, z)); gm.setColorAt(i, C.setHex(c)); });
    gm.frustumCulled = false; globe.add(gm); globe.userData.mesh = gm;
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
  // ---------- sitios: en reposo baliza limpia; al elegirlo, bloque Pop-Up que emerge del hueco con diorama 2x ----------
  const MRK = makeMarks({ bx, dyn, bake, BOX, glow, anim, TRACK });
  const isl = ISLANDS.map((I, i) => {
    const p = spots[i], la = I.lat * D2R, lo = I.lon * D2R, g = new THREE.Group(); globe.add(g);
    const Z = new THREE.Vector3(Math.sin(la) * Math.sin(lo), -Math.cos(la), Math.sin(la) * Math.cos(lo)).normalize(), X = new THREE.Vector3().crossVectors(p, Z);   // +z del sitio: hacia el sur (abajo en pantalla)
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, p, Z)); g.position.copy(p).multiplyScalar(GR + VS * 1.15);
    const beacon = new THREE.Group(); g.add(beacon); MRK.beacon(beacon, I.id); bake(beacon, { geo: BOX });
    const socket = new THREE.Group(); socket.visible = false; g.add(socket); MRK.socket(socket); bake(socket, { geo: BOX });
    const body = new THREE.Group(); body.visible = false; g.add(body); MRK.site(body, I.id); bake(body, { geo: BOX });
    const pop = MRK.outline(I.id); pop.visible = false; root.add(pop);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(10, 8, 10), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 2.5; hit.userData.i = i; g.add(hit);
    return { I, g, beacon, socket, body, hit, pop, popT: 0, lift: 0 };
  });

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
    for (let k = parts.length - 1; k >= 0; k--) { const q = parts[k]; q.life -= dt; q.o.position.y += q.vy * dt * 4; q.o.scale.setScalar(q.s * (.5 + (2.4 - q.life) * .5)); q.o.material.opacity = clamp(q.life / 2.4, 0, 1) * .9; if (q.life <= 0) { q.o.visible = false; puffPool.push(q); parts[k] = parts[parts.length - 1]; parts.pop(); } }
    const cur = isl[st.i];
    globe.quaternion.slerp(faceQ(cur.I, st.go ? 0 : Math.sin(t * .22) * .05), Math.min(1, dt * (st.go ? 6 : 2.6)));
    isl.forEach((s, k) => {
      const on = k === st.i, hv = k === st.hov && !on;
      const targetLift = on ? 1 : 0;
      s.lift += (targetLift - s.lift) * Math.min(1, dt * (on ? 6.5 : 9));
      if (!on && s.lift < .01) s.lift = 0;
      const e = s.lift < .5 ? 2 * s.lift * s.lift : 1 - Math.pow(-2 * s.lift + 2, 2) / 2;
      const over = on && s.popT > .05 && s.popT < .65 ? Math.sin((s.popT - .05) / .6 * Math.PI) * .12 : 0;   // rebote sutil al emerger
      const showPop = s.lift > .02;
      s.body.visible = showPop; s.socket.visible = showPop;
      s.beacon.visible = !showPop;
      if (showPop) {
        s.body.position.y = -2.2 + (4.45 + over * 2) * e;
        s.body.scale.setScalar(.35 + (.85 + over * .4) * e);
        s.socket.scale.setScalar(.5 + .5 * e);
      } else {
        const bsc = hv ? 1.35 : 1 + Math.sin(t * 3 + k) * .06;
        s.beacon.scale.setScalar(s.beacon.scale.x + (bsc - s.beacon.scale.x) * Math.min(1, dt * 10));
      }
      s.popT = on ? s.popT + dt : 0;
    });
    root.updateMatrixWorld(true); cur.g.getWorldPosition(wp); nrm.copy(wp).sub(O).normalize();
    {   // holograma del trazado: aparece con un rebote y se dibuja tramo a tramo, mirando a cámara, encima de la maqueta elevada
      for (const s of isl) { const p = s.pop; p.visible = s === cur && s.popT > .25; if (!p.visible) continue; const u = Math.min(1, (s.popT - .25) / .5), segs = p.userData.segs;
        p.position.copy(wp).sub(O).addScaledVector(nrm, 15.2 + Math.sin(t * 1.6) * .3); p.quaternion.copy(camera.quaternion);
        p.scale.setScalar(1 + Math.sin(u * Math.PI) * .12); const n = Math.ceil(clamp((s.popT - .25) / 1.1, 0, 1) * segs.length); segs.forEach((o, j) => { o.visible = j < n; }); }
    }
    let camT = tmp.copy(CAM).multiplyScalar(camK()), lookT = LOOK, k = Math.min(1, dt * 2.4), fov = V.fov;
    if (st.go) {   // confirmado: la cámara se lanza hacia el sitio y destello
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
    open(id, { back = false } = {}) { st.on = true; st.back = back; root.visible = true; st.go = null; const i = ISLANDS.findIndex(I => I.id === id); for (const s of isl) { s.lift = 0; s.popT = 0; } select(i >= 0 ? i : 0); st.cam.set(0, 40, 210); st.look.copy(LOOK); globe.quaternion.copy(faceQ(isl[st.i].I, 1.2)); },
    close() { st.on = false; root.visible = false; st.hov = -1; },
    step, select, confirm,
    set onPick(f) { st.onPick = f; }, set onBack(f) { st.onBack = f; }, set card(f) { st.card = f; },
    get index() { return st.i; },
  };
}
