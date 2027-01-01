// Drift Flip · modo foto (F) y modo volar (N): el estudio y todo lo que src/photo/photo.js necesita del juego.
import * as THREE from 'three';
import { CLASES, FACTORY } from '../car/classes.js';
import { CIRCUIT_BY_ID } from '../race/circuits.js';
import { createPhoto } from './photo.js';
import { CAZA, createHunt } from './caza.js';
import { clamp } from '../core/math.js';
import { V } from '../core/vec.js';
import { $ } from '../core/dom.js';
import { S, K, pressed, RACE, GR, AIR, LIVE } from '../game/state.js';

export function setupPhoto({
  mapEl, setEl, canvas, RND, scene, camera, post, present, IS_TOUCH, sky, sun, rim, setLook, homeLook, filtLook, nextFilt, resetFilt, cityWorld, GB,
  groundH, CRANE, BOSS, CAR, car, wheels, beam, tailSet, CCITY, applyLights, FXC, garageEl, shadow, isRP, AU, camPos, skyTimeLabel, stepSkyTime, pop,
  camBoxes, segHit, qO, occNow, ZNAME, pieceAt, areaOf, dropHere, ALBUM, LOC, airGroup, SEALIFE,
}) {
  // ---------- modo foto (F) y modo volar (N) (src/photo/photo.js) ----------
  // ---- estudio del modo foto: esconde el mundo; fondo liso, suelo que se difumina y reflejo del coche (copia invertida) ----
  const STUDIO = new THREE.Group(); STUDIO.visible = false; scene.add(STUDIO);
  const STD_COL = [[0xeceef4, 0xd4d6e0], [0x14141c, 0x0a0a10], [0xd83a4a, 0xa82434], [0x3a64c8, 0x2a4898], [0x8ee0c4, 0x62b89c]];
  const stdFloor = new THREE.Mesh(new THREE.CircleGeometry(14, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .78, depthWrite: false, fog: false }));
  STUDIO.add(stdFloor);
  let stdMirror = null, stdSave = null;
  function studio(i) {
    if (i < 0) {   // fuera: todo como estaba
      if (!stdSave) return;
      for (const [o, v] of stdSave.vis) o.visible = v;
      scene.background = stdSave.bg; RND.setStudio(false);   // y vuelve la luz (y la niebla) que había
      if (stdMirror) { stdMirror.removeFromParent(); stdMirror = null; }
      STUDIO.visible = false; stdSave = null; rim.position.copy(RIM0); return;
    }
    if (!stdSave) {
      stdSave = { vis: [], bg: scene.background };
      for (const o of scene.children) if (o !== car && o !== shadow && o !== STUDIO && !o.userData.holo && !o.isLight && !(o.parent?.isLight)) { stdSave.vis.push([o, o.visible]); o.visible = false; }
      RND.setStudio(true);   // focos de estudio (src/render/render.js), antes de copiar el coche para el reflejo
      const gy = groundH(car.position.x, car.position.z, car.position.y + .6);
      STUDIO.position.set(car.position.x, gy + .02, car.position.z); STUDIO.visible = true;
      stdCopy();
    }
    const [bg, fl] = STD_COL[i % STD_COL.length]; scene.background = new THREE.Color(bg); stdFloor.material.color.setHex(fl);
  }
  function stdCopy() {   // el reflejo es una copia quieta: se rehace si cambian las luces
      const y = STUDIO.position.y; stdMirror?.removeFromParent(); FXC.pop = LIVE.POP_ON ? 1 : 0; CAR.setPop(FXC.pop);
      stdMirror = car.clone(true); stdMirror.matrixAutoUpdate = false; car.updateMatrixWorld(true);
      stdMirror.matrix.makeScale(1, -1, 1).setPosition(0, 2 * y, 0).multiply(car.matrixWorld);   // reflejo respecto al suelo del estudio
      stdMirror.traverse(o => { if (o.isSprite) o.visible = false; }); stdMirror.children.forEach(c => c.material === beam.material && (c.visible = false));
      scene.add(stdMirror);
  }
  const photoLights = m => { if (LIVE.PHL === m) return; LIVE.PHL = m; if (LIVE.LIGHT_C) applyLights(LIVE.LIGHT_C); tailSet(...LIVE.tailArg); if (stdMirror) stdCopy(); };
  // lo que el sombreador de la foto sabe del coche: su caja y sus ruedas, en sus ejes, y hacia dónde va (barrido)
  function photoCar(len) {
    const u = post.uniforms, box = new THREE.Box3(), b = new THREE.Box3(), m = new THREE.Matrix4(); car.updateMatrixWorld(true); u.uCarM.value.copy(car.matrixWorld); const inv = u.uCarI.value.copy(car.matrixWorld).invert();
    car.traverseVisible(o => { if (!o.isMesh || o === beam || o.material.blending === THREE.AdditiveBlending) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); box.union(b.copy(o.geometry.boundingBox).applyMatrix4(m.multiplyMatrices(inv, o.matrixWorld))); });
    u.uBxA.value.copy(box.min).addScalar(-.08); u.uBxB.value.copy(box.max).addScalar(.08); u.uBxA.value.y = Math.max(box.min.y, .0) + .04;
    wheels.slice(0, 4).forEach((w, i) => { const p = w.piv.getWorldPosition(V()), s = w.cam.getWorldScale(V()); p.applyMatrix4(inv); u.uWh.value[i].set(p.x, p.y, p.z, w.piv.visible && w.cam.visible ? .38 * s.y : 0); });
    const mv = !isRP() && Math.hypot(S.vx, S.vz) > 4, d = mv ? V(S.vx, 0, S.vz) : V(0, 0, 1).transformDirection(car.matrixWorld); u.uPan.value.copy(d.normalize().multiplyScalar(len)); u.uMot.value = len ? 1 : 0;
  }
  const photoInfo = () => {   // para los marcos: tu coche por su nombre (el del garaje, el de fábrica o su clase) y dónde está
    let L = []; try { L = JSON.parse(localStorage.getItem('driftflip.presets') || '[]'); } catch {}
    const eq = p => Object.keys(CAR.cfg).every(k => p.cfg[k] === undefined || p.cfg[k] === CAR.cfg[k]), f = L.find(eq) || FACTORY.find(p => p.cfg.clase === CAR.cfg.clase && eq(p)), cls = CLASES[CAR.cfg.clase].label;
    return { car: f?.name || 'MI COCHE', cls, place: photoPlace() };
  };
  const photoPlace = () => RACE.on ? CIRCUIT_BY_ID[RACE.id].name : ZNAME[pieceAt(car.position.x, car.position.z)?.zone || areaOf(car.position.x, car.position.z)] || 'CIUDAD';
  // el foco principal va con la cámara (alto y a su izquierda) y el de recorte por detrás: gires lo que gires, el lado que se ve está iluminado
  const studioAim = yaw => { sun.position.set(Math.sin(yaw - .6) * 100, 95, Math.cos(yaw - .6) * 100); rim.position.set(Math.sin(yaw + 2.5) * 90, 55, Math.cos(yaw + 2.5) * 90); };
  const RIM0 = rim.position.clone();
  // HD del modo foto: 1 en el visor, 2 al disparar (más grande; src/photo/photo.js la reduce y así suaviza los bordes)
  const photoHD = (m, fish) => RND.setHD(!m ? null : m > 1 ? { h: IS_TOUCH ? 1920 : 2160, mp: IS_TOUCH ? 6 : 16, fish } : { h: clamp(Math.round(innerHeight * devicePixelRatio), 720, IS_TOUCH ? 1080 : 1440), mp: IS_TOUCH ? 3 : 8, fish });
  // qué sale en la foto (src/photo/caza.js): lo mira contra los edificios quietos, no contra lo que se mueve
  const qH = [], huntClear = (a, b, all) => {
    camBoxes.length = 0;
    if (all) for (const o of occNow().range(Math.min(a.x, b.x), Math.min(a.z, b.z), Math.max(a.x, b.x), Math.max(a.z, b.z), qO)) if (!o.brk?.broken) camBoxes.push(o);
    for (const o of GB.range(Math.min(a.x, b.x), Math.min(a.z, b.z), Math.max(a.x, b.x), Math.max(a.z, b.z), qH)) if (!o.dyn && !o.off && o.h > 2.5) camBoxes.push(o);
    return segHit(a, b, 0) >= 1;
  };
  LIVE.PHOTO = createPhoto({
    album: ALBUM, hunt: CAZA, place: photoPlace, dropHere, info: photoInfo, lights: photoLights, recopy: () => { if (stdMirror) stdCopy(); }, carFx: photoCar,
    scan: createHunt({ camera, car, clear: huntClear, G: { city: cityWorld, air: airGroup, BOSS, LOC, CRANE, AIR, SEA: SEALIFE, get DRONES() { return LIVE.DRONES; }, party: () => !RACE.on && !isRP() && CCITY.step === 3 && CCITY.sky > .5 && RND.filtName() === 'NATURAL' } }),
    canvas, phEl: $('ph'), rpfEl: $('rpf'), scene, camera, sky, camPos, car, K, pressed, groundH,
    AU, homeLook, filtLook, setLook, nextFilt, resetFilt, pop,
    canOpen: () => LIVE.running && garageEl.hidden && !GR.on && mapEl.hidden && setEl.hidden && (!isRP() || (LIVE.REPLAY.setPause(true), LIVE.REPLAY.state.pause)),   // en la repetición: la pausa y foto de ese instante
    isReplay: isRP, wheels, post, studio, studioAim, hd: photoHD, present,
    stepTime: () => { resetFilt(); stepSkyTime(1 / 16); },
    timeLabel: skyTimeLabel,
  });
}
