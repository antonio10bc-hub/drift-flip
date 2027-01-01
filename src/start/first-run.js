// Drift Flip · primera partida: monta el yermo (src/start/inicio.js) y, al terminar, abre la ciudad.
import { TAU, rnd } from '../core/math.js';
import { V } from '../core/vec.js';
import { S, K, pressed, N, LIVE } from '../game/state.js';

export function createFirstRun({
  start, RND, scene, camera, IS_TOUCH, grad, BOX, part, sky, LOOKS, setLook, ground, cityWorld, boxes, surfs, rails, reindex, kicker, railPath, railAt,
  CITY, drawPoly, car, REC, FXL, spawn, dustRing, clearSkids, DEB, clearParts, AU, bigHit, zoneMsg, addCombo, showTrick, ARROW, placeAt, MMA, WATER,
  swapSets, engineStart, MODES, enterCity, selFl, closeSel, WARM,
}) {
  const FIRST_BACK = 28;   // metros entre donde apareces tras la primera partida y CHISPA
  const spot = () => { const e = CITY.spawn; placeAt({ x: e.x - Math.sin(e.yaw) * FIRST_BACK, z: e.z - Math.cos(e.yaw) * FIRST_BACK, yaw: e.yaw }); };   // CHISPA espera en la salida de su circuito: tú, bastante más atrás, con sitio para coger carrerilla
  const meet = () => LIVE.RIV.meet('parque', { x: S.x, y: S.y, z: S.z, yaw: S.yaw });   // CHISPA espera a la vista (DISENO.md §20.7)
  function startFirst(m) {
    closeSel(); LIVE.selFirst = false; start.hidden = true; MODES.over = 'yermo';
    const city = swapSets({ b: [], s: [], r: [] }); cityWorld.visible = WATER.visible = LIVE.BWALL_G.visible = false; ARROW.hide(); N.cur = N.run = N.guide = null;
    const cut = (L, o) => { const i = L.indexOf(o); if (i >= 0) { L.splice(i, 1); reindex(); } };
    setLook(LOOKS.findIndex(l => l[0] === 'ACTUAL'));   // de día, sin tocar el estilo guardado
    LIVE.INI = m.createInicio({ scene, camera, part, ground, K, pressed, BOX, grad, sky, drawPoly, railAt, target: RND.target, touch: IS_TOUCH, cityRoots: [cityWorld, WATER], S: () => S, sfx: (...a) => AU.sfx(...a),
      pose: () => car.position, camYaw: () => Math.atan2(car.position.x - camera.position.x, car.position.z - camera.position.z),
      addRail: pts => { railPath(pts); const r = rails.at(-1); r.own = true; reindex(); return r; },
      addRamp: (g, ...a) => { const w = LIVE.world; LIVE.world = g; kicker(...a); LIVE.world = w; reindex(); return surfs.at(-1); },
      addBox: b => { boxes.push(b); reindex(); },
      cut: p => { if (p.rail) cut(rails, p.rail); if (p.surf) cut(surfs, p.surf); if (p.box) cut(boxes, p.box); },
      burst: (x, y, z, c, n) => { for (let i = 0; i < n; i++) spawn(i % 3 ? c : 0xffffff, V(x + rnd(-.8, .8), y, z + rnd(-.8, .8)), V(S.vx * .6 + rnd(-4, 4), rnd(1, 6), S.vz * .6 + rnd(-4, 4)), rnd(.3, .6), rnd(.1, .22), { basic: true, g: 12 }); },
      ring: (x, z) => { for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; spawn(i % 3 ? 0x35d8ff : 0xffffff, V(x + Math.cos(a) * 1.5, .2, z + Math.sin(a) * 1.5), V(Math.cos(a) * 9, rnd(1, 5), Math.sin(a) * 9), rnd(.4, .8), rnd(.12, .26), { basic: true, g: 6 }); } },
      smash: (p, bricks) => {
        S.vx *= .86; S.vz *= .86; S.trauma = Math.min(1, S.trauma + .55); AU.sfx('smash', 'ladrillo', S.x, S.y + 1, S.z, 2); AU.sfx('crash', .75); dustRing(S.x, S.y, S.z, 14, 7, .8); bigHit(S.x, S.y + 1, S.z, 1);
        DEB.frac(bricks, { x: S.x, z: S.z, vx: S.vx, vz: S.vz, gy: 0 }, { size: 1.5, H: p.box.h, max: 60, life: 5 }); showTrick('¡PARED ROTA!', addCombo('PARED', 500));
      },
      photo: () => { if (!IS_TOUCH) MMA.photo(); },
      warm: WARM.all, prep: WARM.step,
      near: v => { camera.near = RND.post.uniforms.uNear.value = v; },
      compile: WARM.start,
      toCity: () => {
        swapSets(city); MODES.over = null; cityWorld.visible = WATER.visible = LIVE.BWALL_G.visible = true; RND.cycle.setTime(.23); setLook(RND.getBase()); RND.cycle.setTime(.23); LIVE.score = 0; enterCity(); spot();
      },
      end: () => { zoneMsg('CIUDAD'); meet(); },
      music: { ready: () => AU.musicReady(), drop: left => AU.musicDrop(left) },
    });
    placeAt(LIVE.INI.origin); clearSkids(); clearParts(); REC.clear(); FXL.clear(); AU.reset();
    selFl.classList.remove('go'); void selFl.offsetWidth; selFl.classList.add('go'); AU.init(); AU.sfx('travel'); LIVE.running = true; engineStart();
  }

  return { startFirst, arrive() { enterCity(); spot(); meet(); } };   // arrive: la llegada a la ciudad, tal cual, para la prueba (src/test/first-duel.js)
}
