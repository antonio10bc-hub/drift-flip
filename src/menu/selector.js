// Drift Flip · MUNDO: pantalla para elegir mapa. La Tierra de verdad en vóxeles (src/menu/earth.js y src/menu/globe.js; en la propia escena del juego, muy lejos de la ciudad)
// con cada mapa en su sitio real: primero la CIUDAD y después los 9 circuitos del mundo (src/race/circuits.js). Cada sitio es un anillo pintado en el
// terreno con un rombo de luz; al elegirlo, su maqueta (src/menu/marks.js) aparece encima como holograma (src/menu/holo.js).
// Al elegir, el globo gira hasta poner delante el sitio. Todo tiene vida: nubes que orbitan, el avión y el coche de la órbita.
import * as THREE from 'three';
import { CIRCUITS, TRACK } from '../race/circuits.js';
import { N_RIVALS } from '../race/racers.js';
import { makeMarks, THEME } from './marks.js';
import { makeHolo } from './holo.js';
import { makeSkyFx } from './skyfx.js';
import { makeGlobeLife } from './globe-life.js';
import { createGlobeFilm } from './globe-film.js';
import { TAU, clamp } from '../core/math.js';

const ease = t => t * t * (3 - 2 * t);
// cada mapa en su sitio de verdad (aprox.): la ciudad en mitad del Atlántico y los circuitos en su país; las flechas van hacia el este
// dando la vuelta al mundo desde la ciudad
const east = I => ((I.lon + 40) % 360 + 360) % 360;
export const ISLANDS = [
  { id: 'ciudad', lat: 30, lon: -40, name: 'CIUDAD', kana: 'シティ', play: true, pos: [-40, 0, 0], w: 50, d: 44,
    desc: 'LA CIUDAD-SKATEPARK: PARQUE, RASCACIELOS, BARRIO HONGYADONG, JARDÍN, POLÍGONO Y PUERTO. BARRA INFINITA, MONORRAÍL, GRÚA IMÁN, BALLENA, GRAN BICHO Y DRONES. AL NORTE, POR EL NUDO DE AUTOPISTA, EL AEROPUERTO.', stats: '110 PIEZAS · 10 ZONAS' },
  ...CIRCUITS.map(c => ({ id: c.id, lat: c.lat, lon: c.lon, name: c.name, kana: c.kana, play: true, w: 34, d: 34, circuit: true,
    desc: c.desc, stats: (TRACK[c.id].L / 1000).toFixed(1).replace('.', ',') + ' KM · 3 VUELTAS · ' + N_RIVALS + ' RIVALES' })).sort((a, b) => east(a) - east(b) || b.lat - a.lat),
];

// dirección de cada sitio en el globo, para src/menu/globe.js
export const globeSpots = () => ISLANDS.map(I => { const a = I.lat * Math.PI / 180, o = I.lon * Math.PI / 180; return { id: I.id, x: Math.cos(a) * Math.sin(o), y: Math.sin(a), z: Math.cos(a) * Math.cos(o) }; });
export function makeSelector({ scene, camera, part, bake, BOX, glow, sky, grad, GLOBE }) {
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
  // ---------- el globo: la Tierra de verdad en vóxeles (src/menu/earth.js): mares someros junto a la costa, playas, biomas, cordilleras con nieve y polos ----------
  // La ciudad es una isla en mitad del Atlántico, el doble de grande que el anillo de un circuito.
  const D2R = Math.PI / 180, { GR, VS } = GLOBE;
  const dirOf = (lat, lon) => new THREE.Vector3(Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon));
  const spots = ISLANDS.map(I => dirOf(I.lat * D2R, I.lon * D2R));
  const globe = new THREE.Group(); root.add(globe);
  const rings = GLOBE.rings;   // anillo de cada sitio, pintado en los propios vóxeles: sus celdas las busca src/menu/globe.js
  {
    const mat = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad, vertexColors: true }), scale = VS / 2, k = 1 / scale;
    globe.userData.sectors = GLOBE.sectors.map(({ P, D, C, ix, dir, ang }) => {
      const g = new THREE.BufferGeometry(), d = new THREE.Vector3(dir.x, dir.y, dir.z), colA = new THREE.BufferAttribute(C, 4, true);
      g.setAttribute('position', new THREE.BufferAttribute(P, 4)); g.setAttribute('normal', new THREE.BufferAttribute(D, 4, true)); g.setAttribute('color', colA);
      g.setIndex(new THREE.BufferAttribute(ix, 1)); g.boundingSphere = new THREE.Sphere(d.clone().multiplyScalar(GR * k), (2 * Math.sin(ang / 2) * GR + 6) * k);
      const m = new THREE.Mesh(g, mat); m.scale.setScalar(scale); globe.add(m);
      return { m, dir: d, ang, colA };
    });
    // para el ratón: una esfera invisible en vez de recorrer cientos de miles de cubos
    const hitG = new THREE.Mesh(new THREE.SphereGeometry(GR + VS, 32, 16), new THREE.MeshBasicMaterial({ visible: false })); globe.add(hitG); globe.userData.hit = hitG;
  }
  const _ca = new THREE.Color(), _cb = new THREE.Color();
  function paintRing(k, stt) {   // -1 escondido · 0 reposo · 1 encima · 2 elegido
    const r = rings[k]; if (r.st === stt) return; r.st = stt;
    const acc = THEME[ISLANDS[k].id][1], { sectors } = globe.userData;
    for (const [slots, c, core] of r.cells) {
      _ca.setHex(c); _cb.setHex(acc);
      if (stt < 0) { /* sin anillo: el terreno tal cual */ } else if (stt === 2) _ca.copy(_cb).lerp(_ca.setHex(0xffffff), core ? .5 : .2); else _ca.lerp(_cb, core ? .75 : stt ? .7 : .4);
      const R8 = _ca.r * 255 | 0, G8 = _ca.g * 255 | 0, B8 = _ca.b * 255 | 0;
      for (const [si, v0] of slots) {
        const A = sectors[si].colA; for (let u = v0 * 4; u < v0 * 4 + 16; u += 4) { A.array[u] = R8; A.array[u + 1] = G8; A.array[u + 2] = B8; }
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
  // ---------- sitios: en reposo anillo en el terreno + rombo de luz; al elegirlo, la maqueta como holograma encima (src/menu/holo.js) ----------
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

  const life = makeGlobeLife({ globe, bx, dyn, bake, BOX, GR, dirOf, puff: (...a) => puff(root, ...a) }); anim.push(t => life(t));   // monumentos, barcos, ballenas y humo (src/menu/globe-life.js)
  const SKYFX = makeSkyFx({ root, bx, dyn, bake, BOX, glow, camera, sky });   // cielo del sitio, lo que vuela y el cartel del récord (src/menu/skyfx.js)
  const _b = new THREE.Vector3(), _o = new THREE.Vector3(), _l = new THREE.Vector3(), _t = new THREE.Vector3();
  // ---------- estado, cámara y controles ----------
  const st = { on: false, i: 0, hov: -1, t: 0, go: null, cam: new THREE.Vector3(0, 30, 200), look: new THREE.Vector3(), onPick: null, onBack: null, card: null, back: false, opt: false, onEnter: null, onOptKey: null, solo: false, busy: null, sp: new THREE.Vector3(), px: { h: {}, c: {} }, ipx: [], optHl: 0 };   // opt: dentro de un sitio, con sus modos colgando de la isla
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  // la segunda vez que se va al mundo: los circuitos se añaden uno a uno (src/menu/globe-film.js). Cualquier toque o tecla la salta
  const spinQ = new THREE.Quaternion(), UP_ = new THREE.Vector3(0, 1, 0); let film = null, filmMix = 0, filmEnd = null, filmT = 0;
  function startFilm(cb, end) { film = createGlobeFilm({ globe, spots, sites: isl.map(s => s.g), acc: ISLANDS.map(I => THEME[I.id][1]), R: GR, cb }); filmEnd = end; filmMix = 1; filmT = 0; }
  function stopFilm(call = true) { if (!film) return; film.dispose(); film = null; const f = filmEnd; filmEnd = null; if (call) f?.(); }
  const skipFilm = e => { if (!film) return false; if (!e?.repeat && filmT > .6) stopFilm(); return true; };
  function hitAt(cx, cy) {   // el globo tapa los dioramas de detrás
    ndc.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
    const h = ray.intersectObjects([...(st.solo ? [isl[st.i]] : isl).map(s => s.hit), globe.userData.hit], false)[0]; return h && h.object.userData.i !== undefined ? h.object.userData.i : -1;
  }
  function isletAt(cx, cy) {   // dentro de un sitio: -1 nada, 0 la isla (gran premio), 1..5 las islitas de cada clase
    ndc.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
    const h = ray.intersectObjects([...ilt.map(o => o.hit), isl[st.i].hit], false)[0]; if (!h) return -1;
    return h.object.userData.ilt != null ? h.object.userData.ilt + 1 : 0;
  }
  addEventListener('pointermove', e => { if (!st.on || st.go || film || e.target.closest?.('#set')) return; if (st.opt) { const k = isletAt(e.clientX, e.clientY); if (k >= 0) st.onOptHover?.(k); document.body.style.cursor = k >= 0 ? 'pointer' : ''; return; } const h = hitAt(e.clientX, e.clientY); if (h !== st.hov) { st.hov = h; if (h >= 0 && h !== st.i) st.onHover?.(h); } });
  addEventListener('pointerdown', e => {
    if (st.on && !e.target.closest?.('#set, #selM') && skipFilm(e)) return;
    if (!st.on || st.go || e.target.closest?.('#set, #sel .card, #sel button, #sel .hint, #selopt button')) return;
    const i = hitAt(e.clientX, e.clientY);
    if (st.opt) { const k = isletAt(e.clientX, e.clientY); if (k >= 0) st.onOptPick?.(k); else if (i >= 0 && i !== st.i) select(i); else st.onOptBack?.(); return; }   // dentro de un sitio: tocar fuera de las tarjetas vuelve (u otro sitio, va a él)
    if (i < 0) return;
    if (i === st.i) enter(); else select(i);
  });
  addEventListener('keydown', e => {
    if (!st.on || st.go || st.busy?.(e)) return;
    if (film && !/^(Key[MC]|Shift|Control|Alt|Meta)/.test(e.code)) { skipFilm(e); e.preventDefault(); return; }
    if (st.opt && st.onOptKey?.(e)) { e.preventDefault(); return; }   // dentro del sitio: las tarjetas de modo se llevan sus teclas
    if (st.solo && /^(Arrow(Left|Right)|Key[AD])$/.test(e.code)) return;   // primera partida: no hay otro sitio al que ir
    if (e.code === 'ArrowRight' || e.code === 'KeyD') { select((st.i + 1) % isl.length); e.preventDefault(); }
    else if (e.code === 'ArrowLeft' || e.code === 'KeyA') { select((st.i + isl.length - 1) % isl.length); e.preventDefault(); }
    else if (e.code === 'Enter' || e.code === 'Space') { enter(); e.preventDefault(); }
    else if (e.code === 'Escape' && st.back) { st.onBack?.(); }
  });
  function select(i) { st.opt = false; setIslets(null); st.i = i; st.card?.(isl[i].I, i); }
  function enter() { const I = isl[st.i].I; if (!I.play) { st.card?.(I, st.i, true); return; } if (!st.onEnter?.(I)) confirm(); }   // ENTRAR: un sitio con modos los abre (onEnter); si no, a jugar
  function confirm(cls = null) { const I = isl[st.i].I; if (!I.play) { st.card?.(I, st.i, true); return; } st.go = { t: 0, id: I.id, cls }; st.onGo?.(); }   // cls: copa de una clase (tarjetas de modo)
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
    if (film) { filmT += dt; const k = film.step(dt); if (film.k === k && film.seen(k)) st.i = k; if (film.done) stopFilm(); }
    filmMix += ((film ? 1 : 0) - filmMix) * Math.min(1, dt * 2.2); if (!film && filmMix < .002) filmMix = 0;
    const cur = isl[st.i];
    const fq = faceQ(film ? isl[film.k].I : cur.I, st.go || st.opt ? 0 : Math.sin(t * .22) * .05); if (film?.spin) fq.multiply(spinQ.setFromAxisAngle(UP_, -film.spin));
    globe.quaternion.slerp(fq, film?.spin ? 1 : Math.min(1, dt * (st.go ? 6 : film ? 4.4 : 2.6)));
    root.updateMatrixWorld(true);
    { const D = globe.worldToLocal(_o.copy(camera.position)).length(), hz = Math.acos(Math.min(1, GR / D)) + .3; _o.divideScalar(D); for (const s of globe.userData.sectors) s.m.visible = s.dir.angleTo(_o) - s.ang < hz; }   // la cara de atrás del globo no se dibuja (margen: el relieve asoma)
    isl.forEach((s, k) => {
      const on = film ? film.seen(k) : k === st.i, hv = k === st.hov && !on;   // en la cinemática se quedan encendidas todas las que ya han salido
      s.g.visible = film ? film.seen(k) : on || !st.solo; paintRing(k, on ? 2 : !s.g.visible ? -1 : hv ? 1 : 0);
      s.holo.step(on, s.popT, dt, t);
      s.beacon.visible = !on;
      if (!on) { const gem = s.beacon.userData.gem, bs = hv ? 1.6 : 1; gem.rotation.y = t * 1.5 + k; gem.position.y = 1.5 + Math.sin(t * 2 + k) * .15; s.beacon.scale.setScalar(s.beacon.scale.x + (bs - s.beacon.scale.x) * Math.min(1, dt * 10)); }
      s.popT = on ? s.popT + dt : 0;
    });
    root.updateMatrixWorld(true); cur.g.getWorldPosition(wp); nrm.copy(wp).sub(O).normalize();
    SKYFX.step(cur.I.id, _b.copy(wp).sub(O), nrm, t, dt);
    let camT = tmp.copy(CAM).multiplyScalar(camK()), lookT = LOOK, k = Math.min(1, dt * 2.4), fov = V.fov;
    if (film) { const w = film.wide; camT.multiplyScalar(1 + w * .5).add(_o.set(Math.sin(filmT * .5) * 7, w * 6, 0)); lookT = _l.copy(LOOK).lerp(_t.set(0, 24, 10), w * .8); k = Math.min(1, dt * 3); fov = V.fov - film.kick * 5; }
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
    camera.updateProjectionMatrix(); { const off = offNow(), gk = (1 - filmMix) * (st.go ? 1 - ease(Math.min(1, st.go.t / .9)) : 1), E = camera.projectionMatrix.elements; E[8] = -off[0] * 2 * gk; E[9] = off[1] * 2 * gk; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); }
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
    get film() { return film; }, startFilm, stopFilm, skipFilm,
    open(id, { back = false } = {}) { st.on = true; st.back = back; root.visible = true; st.go = null; const i = ISLANDS.findIndex(I => I.id === id); for (const s of isl) s.popT = 0; select(i >= 0 ? i : 0); st.cam.set(0, 40, 210); st.look.copy(LOOK); globe.quaternion.copy(faceQ(isl[st.i].I, 1.2)); },
    close() { stopFilm(false); filmMix = 0; st.on = false; root.visible = false; st.hov = -1; },
    step, select, confirm, enter, setSign: SKYFX.setSign, get solo() { return st.solo; }, set solo(v) { st.solo = v; },   // solo: se ve un único sitio (primera partida)
    get opt() { return st.opt; }, set opt(v) { st.opt = v; }, set onEnter(f) { st.onEnter = f; }, set onOptKey(f) { st.onOptKey = f; }, set onOptBack(f) { st.onOptBack = f; }, set onOptPick(f) { st.onOptPick = f; }, set onOptHover(f) { st.onOptHover = f; }, set optHl(k) { st.optHl = k; }, get islePx() { return st.ipx; }, setIslets,
    get anchorPx() { return st.px; },
    get sitePx() { return { x: (st.sp.x + 1) / 2 * innerWidth, y: (1 - st.sp.y) / 2 * innerHeight }; },
    set onPick(f) { st.onPick = f; }, set busy(f) { st.busy = f; },   // busy(e): true si algo por encima se queda la tecla
    set onHover(f) { st.onHover = f; }, set onGo(f) { st.onGo = f; }, set onBack(f) { st.onBack = f; }, set card(f) { st.card = f; },
    get index() { return st.i; }, acc: k => THEME[ISLANDS[k].id][1],
  };
}
