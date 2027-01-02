// Drift Flip: conducción arcade voxel en una ciudad-skatepark (derrapes, trucos aéreos, half pipes y grind en barras).
// Aquí solo se monta el juego: se crea cada parte en orden (el orden importa: el mapa gasta azar con semilla), se conectan y corre el bucle.
// Lo que hace cada una está en su carpeta de src/; el estado que comparten, en src/game/state.js.
import { stage, loaded, loadGlobe } from './start/loading.js';   // el primero: pantalla de carga
import { JOY } from './input/mobile.js';
import { createPad } from './input/pad.js';
import * as THREE from 'three';
import { FLOOR } from './render/floor.js';
import { makeCar } from './car/car.js';
import { makeGarage } from './car/garage.js';
import { carSetup } from './car/paint.js';
import { bodySet, CLASES } from './car/classes.js';
import { makeAudio } from './audio/audio.js';
import { medalTimes } from './race/racers.js';
import { createMedalShow } from './race/medal-show.js';
import { HW as RHW } from './race/track.js';
import { CIRCUITS as WORLD_CIRCUITS } from './race/circuits.js';
import { buildCity } from './city/city.js';
import { makeTraffic, ringPath, pathAt } from './city/traffic.js';
import { onRoad, districtOf, SOUTH_LIMIT, CELL } from './city/city-grid.js';
import { globeSpots } from './menu/selector.js';
import { createBarrios } from './city/barrios.js';
import { createDebris, createMega } from './render/destroy.js';
import { makeLocuras2 } from './city/locuras2.js';
import { Ring } from './core/grid.js';
import { FIX } from './fixed.js';
import { flowRails } from './city/flow.js';
import { fixRails } from './city/flow-fixes.js';
import { createRender } from './render/render.js';
import { createBalHole } from './rivals/bal-hole.js';
import { INK, RAIL } from './render/looks.js';
import { createTrails, TRAIL_FX } from './render/trails.js';
import { createParticles } from './render/particles.js';
import { createHudFx } from './hud/hud-fx.js';
import { createReplay } from './photo/replay.js';
import { createAutotest } from './test/autotest.js';
import { createLeaps } from './race/leap.js';
import { createRaceGhost } from './race/race-ghost.js';
import { createRaceHud } from './race/race-hud.js';
import { createRaceCam } from './race/race-cam.js';
import { createModes } from './city/modes.js';
import { createCityFx } from './city/city-fx.js';
import { createRain } from './render/rain.js';
import { createSpeedo } from './hud/speedo.js';
import { readLink } from './share/share.js';
import { createStats } from './stats.js';
import { createCityHorizon } from './city/city-horizon.js';
import { createCityVistas } from './city/city-vistas.js';
import { TAU, clamp, rnd, seeded } from './core/math.js';
import { V } from './core/vec.js';
import { $, fmt } from './core/dom.js';
import { seedAt } from './core/seed.js';
import { FIXED_DT, G, TB_LO, TB_HI, TB_MAX, WORLD } from './game/constants.js';
import { SET, saveBest } from './game/saved.js';
import { bkGrid } from './city/brk-index.js';
import { createPilotKeys } from './drive/pilot-keys.js';
import { listenKeys } from './input/keys.js';
import { makeBeamTex, makeShadowTex } from './car/soft-tex.js';
import { S, resetS, K, pressed, pressT, N, RACE, GR, AIR, LIVE } from './game/state.js';
import { launchAutotest } from './test/launch.js';
import { showPiecesGrid } from './test/pieces-grid.js';
import { createPose } from './drive/pose.js';
import { createFirstRun } from './start/first-run.js';
import { createWarm } from './start/warm-city.js';
import { createWorldSelect } from './menu/world-select.js';
import { createCreatorOpener } from './photo/creator-open.js';
import { setupPhoto } from './photo/photo-setup.js';
import { createExtrasStep } from './city/extras-step.js';
import { mountNorth } from './city/north.js';
import { createCityExtras, extrasReset } from './city/city-extras.js';
import { createSigns } from './city/signs.js';
import { createSoundFrame } from './audio/sound-frame.js';
import { createSong } from './hud/song.js';
import { createResult } from './hud/result.js';
import { createMilestone } from './hud/milestone.js';
import { createSignCar } from './hud/sign-car.js';
import { createTour } from './start/chispa-tour.js';
import { createGarageView } from './car/garage-view.js';
import { createGlobeCall } from './menu/globe-call.js';
import { createGarageIntro } from './car/garage-intro.js';
import { createPortal } from './render/portal.js';
import { bindMenuInput } from './menu/input-menus.js';
import { createSettingsMenu } from './menu/settings-menu.js';
import { createRaceStep } from './race/race-step.js';
import { createRaceTrack } from './race/race-track.js';
import { createRaceEnter } from './race/race-enter.js';
import { createMinimapView } from './hud/minimap-view.js';
import { createNav } from './city/nav.js';
import { createBoost } from './drive/boost.js';
import { createChaseCam } from './drive/chase-cam.js';
import { createLanding } from './drive/landing.js';
import { createWallride } from './drive/wallride.js';
import { createTricks } from './drive/tricks.js';
import { createContact } from './drive/contact.js';
import { createCombo } from './drive/combo.js';
import { createDayClock } from './render/day-clock.js';
import { createMegaMode } from './city/mega-mode.js';
import { createSmash } from './city/smash.js';
import { createCarShots } from './car/car-shots.js';
import { createLiveCars } from './car/live-car.js';
import { createChute } from './car/chute.js';
import { createCarFx } from './car/car-fx.js';
import { createHolo } from './car/holo.js';
import { createDayLights } from './render/day-lights.js';
import { createBoss } from './city/boss.js';
import { createCrane } from './city/crane.js';
import { createBends } from './city/bends.js';
import { createParked } from './city/parked.js';
import { createClouds } from './city/clouds.js';
import { buildRoads } from './city/roads.js';
import { createBorderWall } from './city/border-wall.js';
import { createGroundQuery } from './drive/ground-query.js';
import { createRailMeshes } from './city/rail-meshes.js';
import { createParkKit } from './city/park-kit.js';
import { createFloor } from './city/ground.js';
import { createDrive } from './drive/drive.js';
import { createFollowCam } from './drive/follow-cam.js';
import { createDriveView } from './drive/drive-view.js';
import { createStreetStep } from './drive/street-step.js';
import { createDriveFx } from './drive/drive-fx.js';
import { createRoll } from './drive/roll.js';
import { createGrind } from './drive/grind.js';
import { createUsage } from './game/usage.js';
import { openSharedLink } from './share/shared-links.js';
import { createDrone } from './drone/drone.js';
import { createCeroGift } from './start/cero-gift.js';
import { createEdges } from './drive/edges.js';
import { createParkFence } from './rivals/park-fence.js';
import { setupRivals } from './rivals/rivals-setup.js';
import { finishWorld } from './city/finish-world.js';
import { createMainMenu } from './menu/main-menu.js';
import { createMenuActions } from './menu/menu-actions.js';
import { createClassBanner } from './car/class-banner.js';
import { createCones } from './city/cones.js';

const mapEl = $('map'), setEl = $('set'), start = $('start');
/*LATE*/
// lo que se crea más abajo y hace falta en módulos que se montan antes: se lee en el momento de usarlo, nunca al montar
const LATE = {
  get AU() { return AU; }, get AUTO() { return AUTO; }, get BARRIOS() { return BARRIOS; }, get GCALL() { return GCALL; }, get GLOBO() { return GLOBO; }, get KP() { return KP; },
  get LEAP() { return LEAP; }, get LOC() { return LOC; }, get MENU() { return MENU; }, get METER() { return METER; }, get MODES() { return MODES; },
  get RCAM() { return RCAM; }, get GHOST() { return GHOST; }, get RHUD() { return RHUD; }, get SEALIFE() { return SEALIFE; }, get SEL() { return SEL; }, get STATS() { return STATS; },
  get TRL() { return TRL; }, get ZNAME() { return ZNAME; }, get addCombo() { return addCombo; }, get apexCam() { return apexCam; }, get awardSpin() { return awardSpin; },
  get bigHit() { return bigHit; }, get brkKind() { return brkKind; }, get camNear() { return camNear; }, get dustRing() { return dustRing; },
  get dxAdd() { return dxAdd; }, get elFlash() { return elFlash; }, get endDrift() { return endDrift; }, get extrasStep() { return extrasStep; },
  get garageEl() { return garageEl; }, get groundH() { return groundH; }, get inWater() { return inWater; }, get isRP() { return isRP; }, get land() { return land; },
  get lettersFx() { return lettersFx; }, get lipStart() { return lipStart; }, get lipStep() { return lipStep; }, get mine() { return mine; },
  get openChute() { return openChute; }, get openCreator() { return openCreator; }, get goNext() { return goNext; }, get nextCircuit() { return nextCircuit; }, get openSel() { return openSel; }, get selPick() { return selPick; }, get placeAt() { return placeAt; },
  get pullIn() { return pullIn; }, get raceGroup() { return raceGroup; }, get raceRescue() { return raceRescue; }, get raceRespawn() { return raceRespawn; },
  get railBroken() { return railBroken; }, get railKick() { return railKick; }, get rememberCar() { return rememberCar; }, get keepCar() { return keepCar; }, get restartPiece() { return restartPiece; },
  get segHit() { return segHit; }, get showTrick() { return showTrick; }, get spawn() { return spawn; }, get startFirst() { return startFirst; },
  get syncPrevPose() { return syncPrevPose; }, get toggleSet() { return toggleSet; }, get trailOn() { return trailOn; }, get tryWall() { return tryWall; },
  get turboHud() { return turboHud; }, get turboKick() { return turboKick; }, get updateSkyClock() { return updateSkyClock; },
  get RESULT() { return RESULT; }, get CARTEL() { return CARTEL; }, get TOUR() { return TOUR; }, get PAD() { return PAD; }, get rookie() { return rookie; },
};
/*FIN*/
for (const n of ['keydown', 'keyup']) addEventListener(n, e => { LIVE.INI?.key(e); LIVE.DFILM?.key(e); }, true);   // el primero de todos: el mando y los botones táctiles mandan sus teclas a window, y ahí cuenta el orden
THREE.ColorManagement.enabled = false;
// el mundo se genera siempre igual: mientras se construye (ciudad, enlaces, relleno, carteles, letras, circuito) Math.random usa una semilla fija
const RAND = Math.random;
const AIR_MOD = import('./airport/airport.js');   // el norte del mapa se baja aparte mientras se monta la ciudad
const GLOBE_P = loadGlobe(globeSpots());   // el globo del menú se calcula en otro hilo mientras aquí se monta la ciudad
await stage(.3);
let worldReady; const WORLD_READY = new Promise(r => worldReady = r), FONTS = WORLD_READY.then(() => document.fonts?.ready);   // lo que llega solo (letra, módulos aparte) espera a que esté todo montado
Math.random = seeded(20261206);

// ---------- render retro, cielo, materiales y estilos de luz (src/render/render.js) ----------
const canvas = document.getElementById('c');
const RND = createRender({ canvas, onBeforeRender: () => { LIVE.INI?.view(); skFlush(); TRL.flush(isRP() ? LIVE.REPLAY.state.t : LIVE.simT + LIVE.demoT); LIVE.envTick?.(); }, getRace: () => RACE, onFiltSfx: () => AU.sfx('ui', 'click') });
const { gl, scene, camera, post, present, resize, toggleLines, IS_TOUCH, grad, BOX, HULL, RAILM, mat, glow, part, sky, sun, rim, LOOKS, setLook, lookCtl, raceLook, homeLook, filtLook, nextFilt, resetFilt } = RND;

const { ground } = createFloor({ scene, grad });
LIVE.world = new THREE.Group(); scene.add(LIVE.world);
const cityWorld = LIVE.world;

const {
  boxes, surfs, rails, GB, GS, GR_, reindex, unindex, qB, qS, qR, qB2, qS2, qR2, qB3, qS3, platform, kicker, slope, tint, qpH, qp, railPath, railGeo,
  taperRail, arcPts, railAt, railNear,
} = createParkKit({ HULL, RAILM, mat, part, LATE });
const { BOOST_M_A, BOOST_M_B, _bc1, _bc2, buildRails, railShow } = createRailMeshes({ BOX, HULL, RAILM, mat, part, cityWorld, rails, taperRail, railAt, LATE });
const { railBroken, surfLocal, surfIn, surfH, groundH, gradH } = createGroundQuery({ GB, GS, qB, qS, qpH });

// ---------- el mapa: cuadrícula de 7×7 celdas de 80 m (piezas y circuitos en src/city/city.js) ----------
// barra infinita: anillo amarillo en el cielo sobre la calle exterior, siempre visible (sin niebla); se sube por las barras-ascensor
const RING = (() => {
  const h = 200, R = 24, pts = [];
  for (const [cx, cz, a0] of [[h - R, h - R, 0], [-(h - R), h - R, Math.PI / 2], [-(h - R), -(h - R), Math.PI], [h - R, -(h - R), Math.PI * 1.5]])
    for (let k = 0; k <= 8; k++) { const a = a0 + k / 8 * Math.PI / 2; pts.push([cx + Math.cos(a) * R, cz + Math.sin(a) * R]); }
  let L = 0; const ls = pts.map((p, i) => (i && (L += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1])), L)); L += Math.hypot(pts[0][0] - pts.at(-1)[0], pts[0][1] - pts.at(-1)[1]);
  railPath(pts.map((p, i) => [p[0], p[1], 34 + 2.5 * Math.sin(ls[i] / L * TAU * 6)]), true, true);
  const r = rails.at(-1); r.own = r.sky = true; return r;
})();
const { BWALL, ROOF } = createBorderWall({ scene });
const nB0 = boxes.length; const CITY = buildCity({ world: LIVE.world, scene, boxes, surfs, rails, grad, railPath, arcPts, ring: RING, railNear, seedAt }); seedAt('g:city'); RND.setWin(CITY.win); for (let i = nB0; i < boxes.length; i++) boxes[i].st = 1;   // st: caja del lote estático del mapa (la destrucción masiva sabe agujerearla)
buildRoads({ BOX, mat, part });
await stage(.5, RAND);
GB.reindex(); GS.reindex();   // con la rejilla puesta, las consultas de flowRails no recorren el mapa entero (el mapa aún crece: después se quita)
flowRails({ boxesNear: (x, z, out) => GB.near(x, z, out), surfsNear: (x, z, out) => GS.near(x, z, out), rails, railGeo, groundH, onRoad, keep: FIX.letters || [] });   // finales limpios: ninguna barra te suelta contra un muro (src/city/flow.js)
GB.invalidate(); GS.invalidate();
fixRails(rails, railGeo);
buildRails();
// entorno exterior completo: metrópolis ortogonal en 3 cinturones + montañas vóxel de Chongqing + autopistas con tráfico + 2 puentes atirantados + bahía sur viva
const HORIZON_CITY = createCityHorizon({ world: LIVE.world, BOX, grad, WORLD, SOUTH_LIMIT });
const VISTAS = createCityVistas({ world: LIVE.world, BOX, grad });
const skyBeacons = [...HORIZON_CITY.skyBeacons, ...VISTAS.skyBeacons];
const { CLOUDS } = createClouds({ BOX, part });
// conos
const { cones, cone } = createCones({ part, groundH, CITY });
carSetup({ grad });   // antes del tráfico: sus coches de calle usan lunas toon
const { parkHit, PARKED } = createParked({ part, boxes, CITY, pop, LATE });
const beamTex = makeBeamTex();
seedAt('g:traffic'); const TRAFFIC = makeTraffic({ world: LIVE.world, boxes, surfs, rails, M: CITY.M, beamTex, blip: (x, z, cls) => AU.sfx('honk', x, 1.2, z, cls), mkCar: () => { const C = makeCar(part, { persist: false }); C.random(true); return C; } }); TRAFFIC.update(0, null);   // coches lentos: obstáculo, y la grúa hace de rampa

// ================= LOCURAS: barra infinita, edificio que se dobla, grúa imán y el jefe =================
function drawPoly(parent, pts, Mt, th = .3) {   // barra dibujada a partir de puntos [x, z, h] (en coordenadas del padre)
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az, ah] = pts[i], [bx, bz, bh] = pts[i + 1], len = Math.hypot(bx - ax, bz - az); if (len < .01) continue;
    const o = new THREE.Group(); o.position.set((ax + bx) / 2, (ah + bh) / 2, (az + bz) / 2); o.rotation.order = 'YXZ'; o.rotation.set(-Math.atan((bh - ah) / len), Math.atan2(bx - ax, bz - az), 0); parent.add(o);
    const L = Math.hypot(len, bh - ah) + .1, add = (m, w, l) => { const e = new THREE.Mesh(BOX, m); e.scale.set(w, w, l); o.add(e); return e; };
    add(Mt.r, th, L); add(Mt.i, th + .09, L + .09); if (Mt.g) add(Mt.g, th * 4, L);
    for (let s = 1.5; s < L - 1; s += 4) add(Mt.s, th + .02, .5).position.z = s - L / 2;
  }
}
// ---- barra infinita (siempre visible: sin niebla y con halo) ----
{ const Mt = { r: new THREE.MeshBasicMaterial({ color: 0xffd23a, fog: false }), i: new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide, fog: false }), s: new THREE.MeshBasicMaterial({ color: 0x2a2a36, fog: false }),
    g: new THREE.MeshBasicMaterial({ color: 0xfff0a0, fog: false, transparent: true, opacity: .25, depthWrite: false }) };
  const pts = RING.segs.map(g => [g.ax, g.az, g.ah]); pts.push(pts[0]); drawPoly(LIVE.world, pts, Mt, .55); }

const { BENDS, bendStep } = createBends({ glow, part, boxes, surfs, qpH, CITY, pop, LATE });

const { CRANE, magPos, magStep, catSpot, craneStep } = createCrane({ part, railNear, RING, CITY, pop, LATE });

const { BOSS, bossStep } = createBoss({ grad, HULL, mat, glow, part, boxes, rails, railPath, cones, drawPoly, pop, LATE });
function loco(dt, live) { bendStep(dt, live); craneStep(dt, live); bossStep(dt, live); LOC.update(dt, live); }

// ---------- coche deportivo voxel modular (tipo Supra; piezas en src/car/car.js, taller con G) ----------
carSetup({ grad });   // lunas transparentes con el mismo sombreado toon
const CAR = makeCar(part), { car, tilt, body, wheels, tailM, headM, tipL, tipR, exL, exR } = CAR; scene.add(car);
const { STAND, TAIL_BRK, beam, tailSet, CASAS, poolStep, CCITY, applyLights } = createDayLights({ mapEl, setEl, RND, scene, camera, post, setLook, cityWorld, CITY, HORIZON_CITY, VISTAS, CLOUDS, beamTex, TRAFFIC, CAR, car, body, tailM, headM, LATE });
const { FXC, _nc2, carFx, classFx, confetti, carChanged } = createCarFx({ scene, groundH, CAR, car, exL, exR, applyLights, zoneMsg, LATE });
const { CHUTE_MIN, CHUTE_VY, chuteVis } = createChute({ BOX, mat, part, car });
const { snapCar, snapObj, spinCar } = createCarShots({ gl, part }), LCARS = createLiveCars({ gl, part, touch: IS_TOUCH });   // LCARS: coches en 3D dentro de un panel
const garageEl = makeGarage(CAR, snapCar, { sfx: n => n === 'prev' || n === 'next' ? AU.sfx('tick', 'move', n === 'next' ? 1 : -1) : AU.sfx('ui', n), change: carChanged, clase: cl => showClass(cl), look: (k, tab) => garageLook(k, tab), random: () => { INTRO.used(); TOUR.used(); } });
const HOLOG = createHolo({ scene, groundH, CAR, car, part, sfx: (...a) => AU.sfx(...a), LATE });   // tu proyección holográfica
const { showClass } = createClassBanner({ LATE });
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5.1), new THREE.MeshBasicMaterial({ color: INK, map: makeShadowTex(), transparent: true, opacity: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -24 }));   // por delante del asfalto de los circuitos (polygonOffset hasta -5)
shadow.rotation.x = -Math.PI / 2; scene.add(shadow);

// ---------- partículas instanciadas y marcas de neumático (src/render/particles.js) ----------
const REC = new Ring(), FXL = new Ring();   // FXL: efectos grabados (partículas, marcas, roturas)
// cantidad de cada efecto del coche (el modo creador la sube o la baja; 1 = lo normal). fxN(k, n): cuántas partículas toca sacar
// cuando lo normal serían n (con decimales: la parte que sobra se sortea, así 0,6 sale el 60 % de las veces)
const FXK = { humo: 1, chispas: 1, llama: 1, estela: 1 };
const fxN = (k, n) => { const v = n * FXK[k]; return (v | 0) + (Math.random() < v % 1 ? 1 : 0); };
const isRP = () => !!(LIVE.REPLAY && LIVE.REPLAY.state);
const RAIN = createRain({ scene, camera, groundH, touch: IS_TOUCH });
const PARTS = createParticles({ scene, BOX, grad, isReplay: isRP, getSimT: () => LIVE.simT, onFx: e => FXL.push(e) });
const { spawn, clearParts: clearP0, updParts, dustRing, skSet, skFlush, skidSeg, clearSkids: clearSk0, skLast, ZERO } = PARTS;
const TRL = createTrails({ scene, isReplay: isRP, getSimT: () => LIVE.simT + LIVE.demoT, onFx: e => FXL.push(e) });   // huellas especiales (src/render/trails.js)
const clearSkids = () => { clearSk0(); TRL.clear(); };
const trailOn = () => CAR.cfg.huella !== 'goma';
function trailSeg(k, p, rec) {   // tramo de huella especial de la rueda k, con lo que salta de ella
  const h = CAR.cfg.huella, F = TRAIL_FX[h]; TRL.seg(k, p, h, CAR.neonM.color, rec);
  if (F && Math.random() < F.p) spawn(F.c[Math.random() * 3 | 0], p.clone().setY(p.y + .12), V(rnd(-1.6, 1.6), rnd(...F.v), rnd(-1.6, 1.6)), rnd(...F.l), rnd(...F.s), F.o);
}

// trozos rígidos de lo que se rompe y modo DESTRUCCIÓN MASIVA (src/render/destroy.js)
const DEB = createDebris({ scene, BOX, grad, HULL, groundH: (x, z, y) => groundH(x, z, y), onFx: e => FXL.push(e), isReplay: isRP, getSimT: () => LIVE.simT, onBote: (...a) => AU.sfx('trozo', ...a) });
const clearParts = () => { clearP0(); DEB.clear(); };
const MEGA_ON = !/[?&]autotest/.test(location.search);   // siempre encendida, sin tecla que la apague (la prueba de recorridos mide el mapa con las paredes enteras)
const megaOn = () => MEGA_ON && !RACE.on;

// ---------- sonido (src/audio/audio.js): todo sintetizado, posicional, con firma propia para cada acción ----------
listenKeys();
const AU = makeAudio();
const glassT = { s: -9, t: -9, n: 0, r: 0 };   // jarrones: último sonido, racha y última reposición
const { MBRK, inCasa, casaRival, casasUp, brkSmash } = createSmash({ CITY, CASAS, FXL, spawn, dustRing, DEB, megaOn, AU, glassT, pop, LATE });
const { MSLOW, MRAIL, railHeal, railRestoreAll, DX, eur, dxAdd, dxStep, bigHit, BRK_SP, groundWall, megaHit, megaThru, brkKind, wreck, megaShock } = createMegaMode({ camera, railShow, cones, PARKED, TRAFFIC, spawn, dustRing, DEB, AU, brkSmash, pop, LATE });

// ---------- estado ----------
function reset() {
  resetS(CITY.spawn);
  skLast[0] = skLast[1] = null; TRL.lift(0); TRL.lift(1); LIVE.teleported = true;
  for (const c of cones) { c.fly = false; c.g.position.copy(c.home); c.g.rotation.set(0, 0, 0); }
  extrasReset();
  if (LIVE.MEGA) { LIVE.MEGA.restoreAll(); LIVE.CITYFX?.restoreAllLed(); LIVE.CDET?.restore(); }
  railRestoreAll();
  CITY.brk.restore(); LIVE.CITYFX?.clearGeysers(); FXL.filter(e => !'bcC'.includes(e[1]));
}
reset();
const camPos = V(S.x - Math.sin(S.yaw) * 8, 4, S.z - Math.cos(S.yaw) * 8), camLook = V(), camYaw = { v: S.yaw };
const elBal = $('bal'), elBalN = $('balN');
const SPDO = createSpeedo($('spd'), { lo: TB_LO / TB_MAX, hi: TB_HI / TB_MAX }), elCombo = $('combo');
const { dayNow, updateSkyClock, skyTimeLabel, stepSkyTime } = createDayClock({ RND, LOOKS, setLook, lookCtl, AU, pop, LATE });
const elZn = $('zn'); let znT = 0;
function zoneMsg(text) { elZn.textContent = text; elZn.classList.add('on'); clearTimeout(znT); znT = setTimeout(() => elZn.classList.remove('on'), 2500); }   // barrio/lugar: debajo del minimapa, sin tapar
function pop(text, color) { HFX.pop(text, color); }   // aviso en la cinta de arriba
const HFX = createHudFx();   // truco, combo, derrape y avisos (src/hud/hud-fx.js)
// ---------- ajustes (C): volumen por canal, sensibilidad y cámara; guardados en localStorage ----------
function applySet() { AU.setVol({ gen: SET.gen / 100, eng: SET.eng / 100, sfx: SET.sfx / 100, amb: SET.amb / 100, mus: SET.mus / 100 }); try { localStorage.setItem('driftflip.ajustes', JSON.stringify(SET)); } catch (e) {} }
applySet();
saveBest(); addEventListener('pagehide', saveBest);
const STATS = createStats(), mine = () => !AUTO.on && !ATS.run && !RACE.done;   // historial del piloto: solo cuenta cuando conduces tú
const { addCombo, showTrick, balStep, bankCombo, loseCombo } = createCombo({ camera, CCITY, spawn, AU, HFX, STATS, mine, LATE });

const { glance, blocked, ceilHit } = createContact({ GB, GS, GR_, qB2, qS2, qR2, railAt, railNear, surfLocal, surfIn, surfH, groundH, AU });
const { startTrick, snapRail, autoRail, grabRail, finishTrick, manualStart, manualStep } = createTricks({ GR_, qR, railAt, railNear, gradH, confetti, dustRing, AU, pop, mine, addCombo, showTrick, balStep, bankCombo, loseCombo, LATE });
const { turnWallNear, tryWall, wallStep, hopStart, hopStep, exitWall, trackWallStart, CWALL, cityWallEdge } = createWallride({ HULL, glow, part, GB, GS, qB3, qS3, railAt, surfLocal, surfH, groundH, CAR, fxN, spawn, AU, addCombo, showTrick, ceilHit, finishTrick, LATE });

const { grindStep } = createGrind({ railAt, railNear, railBroken, CAR, fxN, spawn, AU, pop, addCombo, balStep, loseCombo, hopStart, LATE });
const edges = createEdges({ BWALL, LATE });
const { rollStep } = createRoll({
  GS, qS, qpH, surfLocal, groundH, gradH, edges, parkHit, CAR, CHUTE_MIN, CHUTE_VY, spawn, megaOn, AU, BRK_SP, groundWall, megaHit, megaThru, camPos,
  camLook, camYaw, pop, loseCombo, glance, blocked, ceilHit, snapRail, autoRail, finishTrick, manualStep, turnWallNear, tryWall, cityWallEdge, LATE,
});
const { driveFx } = createDriveFx({ camera, CAR, tipL, tipR, exL, exR, _nc2, classFx, FXK, fxN, spawn, skidSeg, skLast, TRL, trailOn, trailSeg });
const { streetStep } = createStreetStep({ groundH, cones, PARKED, FXL, spawn, dustRing, DEB, megaOn, AU, glassT, MBRK, inCasa, brkSmash, MRAIL, railHeal, dxStep, BRK_SP, zoneMsg, LATE });
const { modelStep, driveHud } = createDriveView({ groundH, CAR, car, tilt, body, wheels, tailSet, chuteVis, shadow, elBal, elBalN, SPDO, HFX, LATE });
const { followCam } = createFollowCam({ camera, post, sky, railAt, groundH, CAR, camPos, camLook, camYaw, LATE });
const { step } = createDrive({
  gradH, BWALL, magStep, CAR, spawn, AU, reset, bankCombo, startTrick, wallStep, hopStep, exitWall, grindStep, rollStep, driveFx, streetStep, modelStep,
  driveHud, followCam, LATE,
});
const { openChute, land, awardSpin, lipStart, lipStep } = createLanding({ qpH, gradH, spawn, dustRing, AU, pop, addCombo, showTrick, balStep, loseCombo, finishTrick, manualStart });
const { apexCam, camBoxes, camNear, segHit, qO, occNow, occWarm, camMovers, camVis, camClose, camRail, pullIn } = createChaseCam({ cityWorld, GB, GR_, qB3, groundH, CITY, CAR, camPos, camLook, camYaw, LATE });
const { elFlash, elLines, turboHud, railKick, turboKick, endDrift } = createBoost({ spawn, megaOn, AU, DX, eur, SPDO, pop, addCombo, showTrick, loseCombo });

const {
  ZCOL, ZNAME, pieceAt, linkPieces, firstOf, useNav, NAV, areaOf, ZREC, fmtT, METER, GCALL, PORT, buildPorticos, ARROW, placeAt, dropHere, restartPiece,
  nav,
} = createNav({ FONTS, scene, part, GB, groundH, CITY, isRP, skLast, TRL, AU, camPos, camLook, camYaw, elBal, pop, mine, loseCombo });
const { mmX, MMS, MMA, drawMini } = createMinimapView({ RND, gl, scene, LOOKS, setLook, boxes, rails, car, STAND, ZCOL, ZNAME, pieceAt, areaOf, ZREC, fmtT, LATE });
// menú del TAB (src/menu/menu.js): mapa de territorios, circuitos, garaje, trofeos y piloto; se monta más abajo, cuando existe todo lo que enseña
const ZKEY = '1234567890HM';   // tecla de cada zona en el mapa
const { goReto, SHARE, retoReady, goZone } = createMenuActions({ zoneMsg, pop, STATS, ZNAME, METER, placeAt, LATE });
// ---------- CIRCUITOS DEL MUNDO (src/race/circuits.js + src/race/race.js): carrera de 3 vueltas contra 9 rivales, cada circuito en su escena ----------
const { LAPS, rk, CLSCAR, rememberCar, keepCar, saveRec, raceGroup, WATER, CALM_SEA, swapSets, enterRace, exitRace, raceId, raceRespawn } = createRaceEnter({
  RAND, RND, scene, grad, BOX, glow, part, setLook, raceLook, ground, cityWorld, boxes, surfs, rails, reindex, unindex, platform, kicker, slope, tint,
  qp, railPath, railAt, buildRails, groundH, CITY, CAR, carChanged, REC, FXL, spawn, dustRing, clearSkids, clearParts, AU, railRestoreAll, elCombo,
  zoneMsg, METER, ARROW, placeAt, LATE,
});
const { raceRescue, rescueStep, raceEdge, raceIdx, cutHere, cutWallEdge } = createRaceTrack({ BWALL, CAR, spawn, dustRing, AU, elCombo, pop, trackWallStart, placeAt, LATE });
// rebufo: pegado detrás de un rival (3–22 m, en su estela) el aire empuja; al segundo y pico, ¡REBUFO! (turbo y combo)
const { raceSlow, ordinal, MEDAL, MEDAL_C, raceProg, racePlace, KP, raceStep } = createRaceStep({
  scene, CAR, spawn, dustRing, AU, MSLOW, pop, STATS, mine, addCombo, showTrick, bankCombo, occWarm, turboKick, endDrift, METER, LAPS, rk, saveRec,
  raceId, raceRescue, rescueStep, raceEdge, raceIdx, cutHere, cutWallEdge, LATE,
});
// ---- interfaz de carrera y minimapa (src/race/race-hud.js) + piloto automático / ?autotest (src/test/autotest.js) ----
const LEAP = createLeaps({ RACE, tip: (...a) => LATE.RHUD.tip(...a), getS: () => S, G, pop: (t, c) => pop(t, c), showTrick: (n, p) => showTrick(n, p), addCombo: (n, p) => addCombo(n, p), sfx: (n, ...a) => AU.sfx(n, ...a), spawn: (...a) => spawn(...a), endDrift: ok => endDrift(ok), groundH: (x, z, y) => groundH(x, z, y), camPos, camLook, actorCtx: () => ({ M: CITY.M, group: raceGroup }) });
const { AUTO, ATS } = createAutotest({ RACE, WORLD_CIRCUITS, K, getS: () => S, getSimT: () => LIVE.simT, clearHitstop: () => { LIVE.hitstop = 0; }, medalTimes, MEDAL, raceProg, raceRespawn, raceSlow, step, record: dt => LIVE.REPLAY.record(dt), raceStep, updParts, enterRace, placeAt, cutHere });
const RCAM = createRaceCam({ RACE, camera, sky, post, car, getS: () => S, groundH, camVis, camClose, camRail, camMovers, segHit });   // cámara de cine tras la meta
const MSHOW = createMedalShow({ snapObj, part, sfx: (...a) => AU.sfx(...a) });   // la medalla a lo grande: en la meta y al volver al globo
const GHOST = createRaceGhost({ scene, part, camera, tilt, cfg: () => CAR.cfg, rk, LATE });   // tu mejor carrera, como fantasma
const { RHUD, drawRaceMini } = createRaceHud({ MSHOW, RACE, LAPS, MEDAL, MEDAL_C, fmtT, pop, racePlace, raceProg, MMS, mmX, RHW, rails, getS: () => S, sfx: (...a) => AU.sfx(...a), shot: () => snapCar(CAR.cfg, { clear: true }), LATE });
const { ALBUM, ownOf, MENU, RANK } = createMainMenu({ LCARS, mapEl, setEl, CAR, snapCar, spinCar, garageEl, isRP, AU, STATS, mine, ZCOL, ZNAME, pieceAt, areaOf, ZREC, fmtT, MMA, ZKEY, goReto, SHARE, goZone, MEDAL, MEDAL_C, rk, LAPS, racePlace, LATE });
// ---------- bucle ----------
$('qk').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; b.blur(); for (const t of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(t, { code: b.dataset.key, key: b.dataset.key.slice(3).toLowerCase() })); });   // accesos rápidos: hacen lo mismo que su tecla
const { toggleSet, sndLabel, engineStart } = createSettingsMenu({ setEl, start, RND, gl, lookCtl, AU, applySet, METER, ALBUM });
bindMenuInput({ mapEl, setEl, start, resize, toggleLines, nextFilt, CAR, garageEl, isRP, AU, pop, AUTO, MENU, toggleSet, sndLabel, engineStart, LATE });
const PORTAL = createPortal({ gl, scene, camera, target: RND.target, car }); RND.setAfter(PORTAL.draw);
RND.setOver(createBalHole({ gl, el: elBal }).draw);   // segunda fase de CERO: el agujero que se traga el indicador de equilibrio
const INTRO = createGarageIntro({ scene, camera, gl, CAR, garageEl, sfx: (...a) => AU.sfx(...a) });
const { garageLook, garageStep } = createGarageView({
  camera, post, sky, groundH, CAR, car, tilt, body, wheels, tipL, tipR, exL, exR, tailSet, chuteVis, garageEl, shadow, spawn, TRL, trailSeg, AU,
  camPos, elBal, SPDO, HFX, PORTAL, INTRO, elFlash, elLines, METER,
});
// ---------- repetición y exportación a vídeo (src/photo/replay.js) ----------
LIVE.REPLAY = createReplay({
  getCreator: () => LIVE.CREATOR, REC, FXL, canvas, camera, sky, post, pressed, groundH, camVis, camClose, camRail, camMovers, segHit,
  clearParts, spawn, frac: DEB.frac, skSet, trSet: TRL.set, ZERO, getBrk: () => MODES.active().brk,
  worldSnap: () => MODES.active().snapWorld(),
  applyWorld: w => MODES.active().applyWorld(w),
  getCarNodes: () => ({ car, tilt, body, wheels, tailM, shadow }),
  tailSet, TAIL_BRK, chuteVis, getS: () => S, getSimT: () => LIVE.simT, addSimT: dt => (LIVE.simT += dt),
  AU, homeLook, setLook, resetFilt, syncPrevPose: () => syncPrevPose(),
});
const { audioFrame } = createSoundFrame({ mapEl, setEl, camera, GB, magPos, car, garageEl, isRP, AU, MSLOW, dayNow, LAPS, LATE });
const { SIGN_SC, makeSign } = createSigns({ FONTS, HULL, glow, part, groundH });
// ================= LOCURAS 2 (src/city/locuras2.js): puente levadizo, ballena, dirigible, monorraíl, torre giratoria y barrio pinball =================
seedAt('g:loc'); const LOC = makeLocuras2({ scene, world: cityWorld, part, mat, glow, HULL, BOX, RAIL, railPath, rails, boxes, surfs, kicker, drawPoly, anchors: CITY.anchors, addCombo, showTrick, pop,
  sfx: (...a) => AU.sfx(...a), spawn, V, SOUTH_LIMIT, grad, ringPath, pathAt, rnd, S: () => S, waterMat: CALM_SEA, carPos: () => car.position });
LIVE.CITYFX = createCityFx({ world: cityWorld, fx: CITY.fx, skyBeacons, stadiumMasts: CWALL.stadiumMasts, LOC, BOX, mat, HULL, spawn, addCombo, showTrick, sfx: (...a) => AU.sfx(...a), waterMat: CALM_SEA });
// detalle fino de fachadas, vecinos y ventanas que se encienden una a una: módulo aparte (src/city/city-detail.js)
const CITY_BOXES = [...boxes], CITY_RAILS = [...rails], CITY_SURFS = [...surfs];   // copia: al entrar en un circuito, las listas cambian
Promise.all([import('./city/city-detail.js'), WORLD_READY]).then(([m]) => {
  LIVE.CDET = m.createCityDetail({ world: cityWorld, M: CITY.M, grad, fx: CITY.fx, boxes: CITY_BOXES, rails: CITY_RAILS, railNear, surfs: CITY_SURFS });
  RND.setWin(CITY.win, m.windowsByDusk(CITY.win));
}).catch(e => console.warn('detalle de la ciudad:', e));
if (LIVE.LIGHT_C) LIVE.CITYFX.setNight(clamp(Math.max(LIVE.LIGHT_C.night || 0, LIVE.LIGHT_C.lamp || 0, (LIVE.LIGHT_C.head?.[1] || 0) / 2), 0, 1), LIVE.LIGHT_C.night != null ? clamp(LIVE.LIGHT_C.night, 0, 1) : (LIVE.LIGHT_C.win ? 1 : 0));
setTimeout(() => { for (const c of WORLD_CIRCUITS) c.deco?.().catch(() => {}); }, 4000);   // los decorados de los circuitos se bajan ya, sin prisa (así están al entrar)
Promise.all([import('./city/drones.js'), WORLD_READY]).then(([m]) => {   // espectáculo de drones sobre Hongyadong: se carga aparte y monta los coches cuando le tocan
  LIVE.DRONES = m.createDrones({ world: cityWorld, classes: Object.keys(CLASES), fmt, mine: () => CAR.cfg, cfgOf: cl => CLSCAR[cl] || { clase: cl, ...CLASES[cl].base }, mkCar: cfg => makeCar(part, { cfg, persist: false }) });
  if (LIVE.LIGHT_C) LIVE.DRONES.setNight(LIVE.LIGHT_C.night != null ? clamp(LIVE.LIGHT_C.night, 0, 1) : (LIVE.LIGHT_C.win ? 1 : 0));
});
const inWater = (x, z) => MODES.active().waterAt(x, z);   // mar y canal del puerto · agua de los circuitos
createCityExtras({ part, boxes, surfs, rails, kicker, railAt, railNear, groundH, RING, CITY, CRANE, AU, makeSign });
await stage(.65, RAND);
const { airGroup, letterPos } = await mountNorth({
  AIR_MOD, FONTS, camera, grad, BOX, HULL, mat, glow, part, cityWorld, boxes, surfs, rails, railPath, railGeo, arcPts, railAt, railNear, buildRails,
  groundH, CITY, VISTAS, cones, cone, drawPoly, spawn, AU, pop, addCombo, showTrick, grabRail, turboKick, ZCOL, ZNAME, linkPieces, firstOf, useNav, NAV,
  buildPorticos, swapSets, SIGN_SC, makeSign,
});
// mapa terminado: rejillas de colisión y fusión del decorado estático en mallas por zona (de ~3.300 mallas a unas decenas)
reindex();
const { SEALIFE, GLASS } = finishWorld({ RAND, gl, scene, BOX, part, sky, sun, ground, cityWorld, boxes, CITY, cones, PARKED, TRAFFIC, CRANE, BOSS, car, STAND, WATER, airGroup });
const { COURSEFX, TALK } = setupRivals({
  RND, scene, camera, IS_TOUCH, part, sky, cityWorld, boxes, surfs, rails, railAt, groundH, RING, TRAFFIC, CAR, tilt, spawn, AU, casaRival, casasUp,
  MSLOW, railRestoreAll, bigHit, camPos, camLook, camYaw, pop, STATS, ZCOL, ZNAME, pieceAt, METER, placeAt, retoReady, LCARS, front: cfg => snapFront(cfg), LATE,
});
// barrios por descubrir (src/city/barrios.js): el MAPA enseña solo los que ya has pisado
const snapFront = cfg => snapCar(cfg, { clear: true, trim: true, px: [480, 300], dir: new THREE.Vector3(-5, .9, 8).normalize() });   // el coche de los carteles: casi de frente, mirando a la derecha
const CARTEL = createSignCar({ LCARS, snap: snapFront });   // el coche en 3D de los carteles grandes
const BARRIOS = createBarrios({ sign: CARTEL.put, zones: () => LIVE.ZONES, own: ownOf, cells: z => LIVE.PIECES.filter(p => p.zone === z).map(p => p.cell), known: z => ZREC[z] != null || LIVE.RIV.beaten(z), color: z => ZCOL[z] || '#fff', name: z => ZNAME[z], boss: z => LIVE.RIV.def(z), snap: cfg => snapCar(cfg, { clear: true }), front: snapFront, cell: CELL, group: cityWorld, post, el: $('bnew'), sfx: (...a) => AU.sfx(...a) });
gl.compile(BARRIOS.mesh, camera, scene);   // que no se compile al entrar en el primer barrio, con el coche en marcha
const { rookie, parkShut, parkFence } = createParkFence({ mine, ZCOL, BARRIOS, COURSEFX, AU, pop, endDrift, placeAt, tour: () => LATE.TOUR });
const barrioNow = () => { const z = barrioAt(); return z && z !== 'parque' && (parkShut() || LATE.TOUR.busy) ? null : z; };   // la calle de alrededor es del parque mientras está cerrado o CHISPA te está enseñando el juego
const barrioAt = () => mine() && !RESULT.on && !RACE.on && !MODES.over && (!LIVE.INI || LIVE.INI.over) && !LIVE.DFILM?.on && !LIVE.RIV.duel && !LIVE.RIV.ring && !LIVE.RETO.on && !LIVE.EX.word.on ? pieceAt(S.x, S.z)?.zone || ownOf(Math.round(S.x / CELL), Math.round(S.z / CELL)) : null;
const MODES = createModes({ CITY, AIR, RACE, SOUTH_LIMIT, districtOf, areaOf, TRAFFIC, loco, LOC, BOSS, CRANE, BENDS, EX: LIVE.EX, railNear, RING, drawMini, drawRaceMini, RIV: () => LIVE.RIV, RETO: () => LIVE.RETO });
LIVE.MEGA = createMega({ scene, BOX, grad, HULL, boxes, GB, D: DEB, getStat: z => MODES.active().stat?.(z),
  onBrk: R => { const md = MODES.active(), BK = md.hasBreakables && md.brk; if (!BK) return; for (const o of bkGrid(BK).range(R[0] - 1, R[2] - 1, R[3] + 1, R[5] + 1, [])) if (!o.broken && o.h > R[1] && o.x + o.r > R[0] && o.x - o.r < R[3] && o.z + o.r > R[2] && o.z - o.r < R[5]) brkSmash(BK, o); } });

const { lettersFx, extrasStep } = createExtrasStep({ camera, letterPos, CRANE, catSpot, car, FXL, spawn, DEB, AU, mine, addCombo, showTrick, METER, BARRIOS, MODES });

setupPhoto({
  mapEl, setEl, canvas, RND, scene, camera, post, present, IS_TOUCH, sky, sun, rim, setLook, homeLook, filtLook, nextFilt, resetFilt, cityWorld, GB,
  groundH, CRANE, BOSS, CAR, car, wheels, beam, tailSet, CCITY, applyLights, FXC, garageEl, shadow, isRP, AU, camPos, skyTimeLabel, stepSkyTime, pop,
  camBoxes, segHit, qO, occNow, ZNAME, pieceAt, areaOf, dropHere, ALBUM, LOC, airGroup, SEALIFE,
});
const { openCreator } = createCreatorOpener({ canvas, RND, setLook, homeLook, nextFilt, resetFilt, CAR, car, applyLights, FXK, isRP, spawn, AU, SPDO, HFX });

function enterCity() {   // desde el selector: a la ciudad (sale del circuito si hace falta), en la salida
  LIVE.MEGA?.restoreAll(); railRestoreAll();
  const left = RACE.on && !RACE.done && RACE.go !== null ? RACE.def.name : ''; if (RACE.on) exitRace();
  clearSkids(); clearParts(); REC.clear(); FXL.clear(); AU.reset(); ARROW.hide(); N.cur = N.run = N.guide = N.last = null;
  placeAt(CITY.spawn); LIVE.RIV.aside('parque', CITY.spawn, LIVE.RETO.mark()); LIVE.RETO.clear(CITY.spawn); S.combo = null; elCombo.hidden = true; S.dist = null;
  LIVE.MAP_ID = 'ciudad'; try { localStorage.setItem('driftflip.mundo', LIVE.MAP_ID); } catch (e) {}
  if (left) RESULT.show({ kind: 'off', title: 'CARRERA ANULADA', top: 'CIRCUITO', ic: 'circuits', name: left, color: '#fff', cfg: CAR.cfg, say: 'HAS DEJADO LA CARRERA A MEDIAS' });
}
const { selFl, SEL, optEl, layoutOpt, openSel, closeSel, selPick, nextCircuit, goNext } = await createWorldSelect({
  mapEl, start, RAND, GLOBE_P, RND, scene, camera, grad, BOX, glow, part, sky, setLook, CAR, snapCar, snapObj, AU, zoneMsg, fmtT, MMA, CLSCAR, enterRace,
  ordinal, MEDAL, MEDAL_C, enterCity, fitStart, MSHOW, LATE,
});
// ---------- primera partida (src/start/inicio.js): el yermo es otro sitio, con las listas de piezas vacías; la ciudad espera guardada y sin tocar ----------
const { WARM } = createWarm({ gl, scene, camera, cityWorld, STAND, WATER });
const { startFirst, arrive } = createFirstRun({
  start, RND, scene, camera, IS_TOUCH, grad, BOX, part, sky, LOOKS, setLook, ground, cityWorld, boxes, surfs, rails, reindex, kicker, railPath, railAt,
  CITY, drawPoly, car, REC, FXL, spawn, dustRing, clearSkids, DEB, clearParts, AU, bigHit, zoneMsg, addCombo, showTrick, ARROW, placeAt, MMA, WATER,
  swapSets, engineStart, MODES, enterCity, selFl, closeSel, WARM,
});
function selStep(dt) { const p = SEL.step(dt); if (!optEl.hidden) layoutOpt(); selFl.style.opacity = p > .55 ? ((p - .55) / .45).toFixed(3) : ''; }
// la ventana de instrucciones siempre cabe en pantalla: se escala si hace falta
function fitStart() {
  const b = start.firstElementChild; if (!b || start.hidden) return; b.style.zoom = '';
  const k = Math.min(1, innerHeight * .96 / b.offsetHeight, innerWidth * .97 / b.offsetWidth); b.style.zoom = k < 1 ? Math.max(.6, k).toFixed(3) : '';   // por debajo del 60 % no se lee: entonces se desplaza
}
addEventListener('resize', fitStart);
openSel(false);
openSharedLink({ start, snapCar, garageEl, AU, ZNAME, METER, goReto, engineStart, selPick });
const { prevP, syncPrevPose, savePrevPose, snapCurPose, interpPose } = createPose({ camera, sky, car, shadow, camPos, camLook });
const PAD = createPad({   // mando (src/input/pad.js)
  K, S: () => S, sel: () => SEL.on, photo: () => !!LIVE.PHOTO.ph, replay: () => isRP(), running: () => LIVE.running, auto: () => AUTO.on || RACE.done, rumble: () => SET.rum / 100,
  blocked: () => AU.blocked(), pop,
});
const { takeOver, giveBack } = createPilotKeys({ AUTO });
const SONG = createSong({ AU });   // el título del tema que entra
const GLOBO = createGlobeCall({ sfx: (...a) => AU.sfx(...a), track: METER.track, raced: () => Object.keys(RACE.rec || {}).length > 0 });   // la llamada al menú y al globo
const { USE, usage } = createUsage({ mapEl, setEl, RND, garageEl, isRP, mine, METER, MENU, SEL, LATE });
const RESULT = createResult({ CARTEL });   // el cartel de fin de carrera
const TOUR = createTour({ AU, mapEl, garageEl, front: snapFront, INTRO, GCALL, RESULT, rookie, LCARS, LATE });   // CHISPA te enseña el juego al ganarle
const HITO = createMilestone({ pts: () => STATS.get('pts'), rank: () => RANK.load(), up: () => RESULT.on, sfx: () => AU.sfx('letraFull'), track: (puntos, puesto) => METER.track('points_milestone', { puntos, puesto }),   // 100.000, 1 millón…: el cartel grande con tu coche y tu puesto
  show: o => RESULT.show({ ...o, cfg: CAR.cfg }) });
LIVE.DRONE = createDrone({ scene, camera, CAR, tilt, body, grad, HULL, GB, groundH, edges, ROOF, spawn, dustRing, AU, pop, bankCombo, addCombo, showTrick, DX, wreck, megaShock, megaOn, garageEl, isRP, LCARS, front: cfg => snapFront(cfg), part, snapObj, LATE });   // el modo dron (X), al vencer a CERO
const GIFT = createCeroGift({ METER, color: '#ff4257', busy: { up: () => RESULT.on, any: () => !!TOUR.phase || BARRIOS.on || HITO.on || LIVE.EX.word.on || isRP() || SEL.on } });   // CERO te da sus regalos
// conducir: simulación a paso fijo, con el dibujo interpolado entre los dos últimos pasos
function drive(dt) {
  if (LIVE.teleported) { LIVE.teleported = false; syncPrevPose(); }
  LIVE.physAcc = LIVE.DFILM?.on ? 0 : Math.min(LIVE.physAcc + dt, FIXED_DT * 4);   // presentando un duelo, el mundo espera
  while (LIVE.physAcc >= FIXED_DT) {
    savePrevPose();
    if (AUTO.on) AUTO.drive(FIXED_DT);
    LIVE.INI?.pre(); TOUR.pre();
    const sd = raceSlow(FIXED_DT), endK = RACE.done && takeOver();
    step(sd); LIVE.REPLAY.record(sd); STATS.score(LIVE.score, mine()); if (mine()) { const v = Math.hypot(S.vx, S.vz); STATS.drive(v, sd); STATS.max('kmh', Math.round(v * 3.6)); }
    if (endK) giveBack(endK);
    if (RACE.on) raceStep(sd, FIXED_DT); else if (!LIVE.INI || LIVE.INI.over) { parkFence(sd); LIVE.RIV.step(sd, S, LIVE.RETO.quiet || LIVE.DRONE.on); LIVE.RETO.step(sd, S); if (LIVE.DRONE.on) N.cur = N.run = N.guide = null; else nav(sd); } else LIVE.INI.post(sd);   // volando no se corre: ni récords ni guía
    if (LIVE.teleported) { LIVE.teleported = false; syncPrevPose(); break; }
    snapCurPose();
    LIVE.physAcc -= FIXED_DT;
    if (LIVE.hitstop > 0) { LIVE.physAcc = 0; break; }
  }
  interpPose(LIVE.physAcc / FIXED_DT); if (!RACE.on && !MODES.over) { const k = clamp(LIVE.physAcc / FIXED_DT, 0, 1); LIVE.RIV.draw(k); LIVE.RETO.draw(k); ARROW.draw(dt, !!N.guide?.riv && !LIVE.EX.word.on, car, S, N.guide?.to.entry, COURSEFX.bad); if (LIVE.DFILM?.on) ARROW.hide(); }
  RESULT.step(LIVE.DFILM?.talk?.on ? 0 : dt); HITO.step(dt, USE.section === 'ciudad' && mine() && !TOUR.phase && !BARRIOS.on && !LIVE.RIV.hunt && !LIVE.DFILM?.on && !LIVE.EX.word.on); LIVE.DFILM?.step(dt); LIVE.INI?.draw(dt); { const z = barrioNow(); if (BARRIOS.step(dt, z, S)) METER.track('district_discovered', { barrio: z, lleva: BARRIOS.count }); }
  GIFT.step(dt); LIVE.DRONE.draw(dt);
  if (RACE.on) GHOST.draw(clamp(LIVE.physAcc / FIXED_DT, 0, 1));
  if (RACE.done) RCAM.step(RACE.slow > 0 ? dt * .6 : dt);
}
let miniT = 0, shown = 0, last = performance.now();
function frame(now) {
  if (shown < 3 && ++shown === 3) { loaded(); METER.loaded(); AU.auto(); }   // con dos fotogramas ya pintados, fuera la pantalla de carga
  if (ATS.run) { ATS.frame(); last = now; requestAnimationFrame(frame); return; }   // ?autotest: solo simulación, sin dibujar
  const raw = (now - last) / 1000, dt = Math.max(0, Math.min(.05, raw)); last = now;   // el primer rAF puede llegar con un now anterior a last
  PAD.step(dt); TOUR.step(dt); METER.tick(raw, usage()); { const n = rookie(), hd = HITO.on ? 0 : dt; GCALL.step(hd, USE.section, n); INTRO.rookie(n); GLOBO.step(hd, USE.section, !n && GCALL.done); SONG.step(dt, USE.section === 'ciudad' && !isRP() && !HITO.on); }
  const rp = isRP(), ph = LIVE.PHOTO.ph, fly = LIVE.PHOTO.fly, md = MODES.active(); if (LIVE.INI?.over) LIVE.INI = null;
  post.uniforms.uFish.value = SEL.on || !LIVE.running ? 0 : ph ? +!!LIVE.PHOTO.fx.fish : !fly && garageEl.hidden && !GR.on && !RACE.done ? SET.fish / 100 : 0;   // ojo de pez: foto o ajuste de conducción
  RND.quality.tick(raw, LIVE.running && !SEL.on && !rp && !ph && mapEl.hidden && setEl.hidden && garageEl.hidden && !GR.on && !LIVE.CREATOR?.paused && !LIVE.INI?.lock && !LIVE.DFILM?.on);
  if (SEL.on || !RACE.on) GHOST.hide(); if (SEL.on || RACE.on || (!garageEl.hidden || GR.on) && !LIVE.DRONE.on) LIVE.DRONE.park();   // el taller abierto en el aire no lo suelta
  if (SEL.on) { LIVE.physAcc = 0; prevP.ok = false; selStep(dt); }   // mapa del mundo: islas, cámara propia
  else if (LIVE.running) {
    if (ph) { LIVE.physAcc = 0; LIVE.PHOTO.photoCam(dt); }   // modo foto: todo congelado (también sobre una repetición en pausa)
    else if (fly) { LIVE.physAcc = 0; LIVE.PHOTO.flyCam(dt); }   // modo volar: coche congelado, cámara libre (también sobre una repetición en pausa)
    else if (rp) { LIVE.physAcc = 0; prevP.ok = false; LIVE.REPLAY.replayStep(dt); }
    else if (LIVE.hitstop > 0 && garageEl.hidden && !GR.on) { LIVE.physAcc = 0; LIVE.hitstop -= dt; }   // hitstop: todo congelado un instante
    else if (!mapEl.hidden || !setEl.hidden || LIVE.CREATOR?.paused) { LIVE.physAcc = 0; /* mapa, ajustes o panel del modo creador abiertos: pausa */ }
    else if ((!garageEl.hidden || GR.on) && garageStep(dt)) { LIVE.physAcc = 0; prevP.ok = false; }
    else drive(dt);
    if (rp) GHOST.hide();
    if (!rp) COURSEFX.tick(dt); TALK.step(dt, !rp && !LIVE.PHOTO?.ph && !LIVE.DFILM?.on && (!LIVE.INI || LIVE.INI.over) && !BARRIOS.title && !RESULT.on && !LIVE.EX.word.on, camera); COURSEFX.show(!rp && !LIVE.PHOTO?.ph); if (rp || LIVE.PHOTO?.ph) { ARROW.hide(); LIVE.DRONE.clean(!rp); }   // en la repetición y en las fotos, sin hologramas
    if (!rp && !IS_TOUCH && (!LIVE.INI || LIVE.INI.over)) { miniT -= dt; if (miniT <= 0) { miniT = .033; md.drawMini(); } }
  }
  else { LIVE.physAcc = 0; prevP.ok = false; camYaw.v += dt * .15; camera.position.set(S.x + Math.sin(camYaw.v) * 9, S.y + 3.2, S.z + Math.cos(camYaw.v) * 9); camera.lookAt(S.x, S.y + .8, S.z); car.position.set(S.x, S.y, S.z); sky.position.copy(camera.position); }
  if (!rp && !ph && !(LIVE.hitstop > 0) && !md.isRace && !SEL.on) md.updateWorld(dt, LIVE.running ? S : null, LIVE.running && garageEl.hidden && !GR.on);
  if (md.isRace && !rp && !ph && !(LIVE.hitstop > 0) && mapEl.hidden && setEl.hidden && LIVE.running && garageEl.hidden && !GR.on) {
    const rdt = RACE.slow > 0 ? dt * .3 : dt; RACE.t += rdt;
    if (RACE.cd <= 0) RACE.riv.update(rdt, { x: S.x, z: S.z, p: raceProg(), on: RACE.go !== null && !RACE.done });
    for (const f of RACE.R.anim) f(RACE.t, rdt, RACE.riv.list, S, camera);   // lo que se mueve en el circuito (hipopótamos, ñus, globos, tranvía…)
  }
  { const pdt = ph || (LIVE.hitstop > 0 && !rp) || (rp && LIVE.REPLAY.state.pause) ? 0 : RACE.slow > 0 || MSLOW.t > 0 ? dt * .3 : dt; updParts(pdt); DEB.update(pdt); }
  carFx(dt); HOLOG.step(dt);
  post.uniforms.uSea.value = cityWorld.visible && !RACE.on ? -283 : -1e6;
  RAIN.step(ph || (rp && LIVE.REPLAY.state.pause) ? 0 : dt, SEL.on || !garageEl.hidden || GR.on ? 0 : LIVE.LIGHT_C?.rain || 0, LIVE.LIGHT_C, LIVE.running ? S.y : 0, RND.quality.level);
  if (!LIVE.running || SEL.on) BARRIOS.warm(dt);
  if (LIVE.running) audioFrame(dt); else AU.idle(dt, SEL.on ? null : { scene: RACE.on ? 'race' : 'city', id: 'race:' + RACE.id, on: !RACE.on, day: dayNow() });   // selector o pantalla de inicio: calla el mundo y suena el menú
  poolStep();
  if (cityWorld.visible && !RACE.on && !SEL.on && !LIVE.INI?.film) GLASS?.tick(dt);
  if (BARRIOS.on && mapEl.hidden && setEl.hidden && garageEl.hidden && !GR.on && !ph) BARRIOS.draw(dt, car.position, LIVE.running && !SEL.on && !rp && !RACE.on);
  BWALL.uCar.value.set(S.x, S.y + .6, S.z); BWALL.uT.value = now / 1000; BWALL.uHit.value = Math.max(0, BWALL.uHit.value - dt * 1.5);
  { const pA = .5 + .5 * Math.sin(now * .009), pB = 1 - pA; BOOST_M_A.color.copy(_bc1).lerp(_bc2, pA); BOOST_M_B.color.copy(_bc1).lerp(_bc2, pB); }
  LCARS.step(dt); present();
  LIVE.CREATOR?.compose(dt);   // modo creador: el fotograma con su formato, la marca y el HUD de vídeo (lo que se graba)
  if (ph && ph.snap) { ph.snap = false; LIVE.PHOTO.savePhoto(); METER.track('photo_taken', { en: isRP() ? 'repeticion' : RACE.on ? 'carrera' : 'ciudad' }); }
  requestAnimationFrame(frame);
}
function startLoop() { last = performance.now(); requestAnimationFrame(frame); }
LIVE._booted = true; worldReady();
await stage(.9);
startLoop();
import('./input/touch.js');   // controles táctiles: simulan teclas, así que van cuando ya hay quien las oiga
if (import.meta.env.DEV || /[?&](debug|autotest)/.test(location.search) || location.hostname === 'localhost' || location.hostname === '127.0.0.1') {
  window.__dbg = { GIFT, get DRONE() { return LIVE.DRONE; }, GHOST, MSHOW, RESULT, HITO, STATS, TOUR, MENU, openSel, PORTAL, INTRO, GLOBO, garageEl, get DFILM() { return LIVE.DFILM; }, TALK, WARM, GLASS, PAD, JOY, K, SHARE, readLink, get RIV() { return LIVE.RIV; }, get RETO() { return LIVE.RETO; }, ALBUM, CCITY, FLOOR, SEALIFE, RCAM, TRL, snapCar, bodySet, BARRIOS, get CDET() { return LIVE.CDET; }, HFX, addCombo, showTrick, bankCombo, loseCombo, pop, get MEGA() { return LIVE.MEGA; }, DEB, get simT() { return LIVE.simT; }, MODES, ATS, AUTO, AU, AIR, airGroup, placeAt, get PIECES_() { return LIVE.PIECES; }, get SEL() { return SEL; }, get INI() { return LIVE.INI; }, pick: id => { LIVE.FIRST = false; selPick(id); }, LOC, gl, GB, GS, GRail: GR_, groundH, EX: LIVE.EX, get PH() { return LIVE.PHOTO.ph; }, PHOTO: LIVE.PHOTO, RACE, enterRace, exitRace, PORT, PIECES: LIVE.PIECES, N, ARROW, COURSEFX, scene, rails, RING, BENDS, CRANE, BOSS, surfs, camNear, segHit, railAt, get S() { return S; }, get RP() { return LIVE.REPLAY.state; }, get REPLAY() { return LIVE.REPLAY; }, REC, FXL, boxes, tryWall, GR, CAR, car, camera, set: o => Object.assign(S, o), K, pressed, pressT, TRAFFIC, brk: CITY.brk, AU, CITY, PARKED, RND, get CITYFX() { return LIVE.CITYFX; }, get DRONES() { return LIVE.DRONES; }, setLook, LOOKS };
}
if (import.meta.env.DEV || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) import('./test/cero-key.js').then(m => m.createCeroKey({ RING, rails, railAt, placeAt }));   // tecla 0: directo a CERO, solo en localhost (dev o preview). En la web publicada ni se descarga
if (import.meta.env.DEV) import('./test/story-menu.js').then(m => m.createStory({ start, selPick, arrive, placeAt, pieceAt }));   // columna de momentos de la historia; en la web publicada no existe
if (import.meta.env.DEV) import('./test/campo.js').then(m => m.createCampo({ startFirst, garage: garageEl }));   // ?campo: suelo vacío para probar el coche; en la web publicada no existe
// ?piezas: parrilla de miniaturas de cada pieza en cada clase (revisar encajes de un vistazo tras cada cambio)
showPiecesGrid({ start, snapCar, closeSel });
launchAutotest({ start, boxes, surfs, rails, reindex, railAt, RING, step, NAV, placeAt, nav, ATS, closeSel, arrive });
//FIN
