// Drift Flip · luces según la hora del día: faros, pilotos, farolas y cómo cambia la ciudad.
import * as THREE from 'three';
import { FLOOR } from './floor.js';
import { createComboCity } from '../city/combo-city.js';
import { clamp } from '../core/math.js';
import { S, RACE, GR, AIR, LIVE } from '../game/state.js';

export function createDayLights({ mapEl, setEl, RND, scene, camera, post, setLook, cityWorld, CITY, HORIZON_CITY, VISTAS, CLOUDS, beamTex, TRAFFIC, CAR, car, body, tailM, headM, LATE }) {
  // ---- luces según la hora del día: haz de los faros, pilotos y farolas con charco de luz en el suelo ----
  // el foco existe siempre (intensidad 0 de día): así no cambia el número de luces y no se recompilan los shaders al cambiar de estilo
  const headL = new THREE.SpotLight(0xfff0d0, 0, 48, .5, .3, 0); headL.position.set(0, 1.05, 2.1); headL.target.position.set(0, -.4, 16); body.add(headL, headL.target);   // va con la carrocería: alumbra hacia donde mira el coche, también en el aire
  const STAND = new THREE.SpotLight(0xffffff, 0); STAND.visible = false; scene.add(STAND);   // suplente del faro, apagado: se enciende al dibujar algo sin el coche (minimapa, reflejos), por lo mismo
  const TAIL_BRK = 0xff3040;   // piloto trasero al frenar
  // halos (faros, pilotos, freno y marcha atrás) y haz de los faros en el suelo de noche
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(9, 16).rotateX(-Math.PI / 2).rotateY(Math.PI), new THREE.MeshBasicMaterial({ map: beamTex, color: 0xffe6b0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  beam.position.z = 10; beam.visible = false; car.add(beam);
  const headOf = c => LIVE.PHL ? LIVE.PHL === 3 ? 0 : 2.5 : c.head[1];
  const tailSet = (brk, rev = false, gy = null) => {
    LIVE.tailArg = [brk, rev, gy]; brk ||= LIVE.PHL === 2;
    tailM.color.setHex(brk ? TAIL_BRK : LIVE.TAIL_REST);
    const H = CAR.halo; if (!H) return;
    const n = LIVE.LIGHT_C ? clamp(headOf(LIVE.LIGHT_C) / 1.5, 0, 1) : 0;
    for (const sp of H.h) { sp.material.opacity = .1 + .65 * n; sp.material.color.setHex(0xfff0c8).multiply(_tint); }
    for (const sp of H.t) { sp.material.opacity = brk ? .9 : .06 + .4 * n; sp.scale.setScalar(sp.userData.s * (brk ? 1.3 : 1)); }
    for (const sp of H.r) sp.material.opacity = rev ? .85 : 0;
    beam.visible = n > 0 && gy != null && car.position.y - gy < 1.6;
    if (beam.visible) { beam.material.opacity = .3 * n; beam.material.color.setHex(0xffe6b0).multiply(_tint); beam.position.y = gy - car.position.y + .06; }
  };
  const CASAS = CITY.brk.list.filter(o => o.casa);
  const LAMPS = CITY.brk.list.filter(o => o.lamp);
  const poolTex = (() => { const N = 32, d = new Uint8Array(N * N * 4);   // charco por anillos (como el sombreado toon): centro, medio y borde
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const r = Math.hypot(x + .5 - N / 2, y + .5 - N / 2) / (N / 2), i = (y * N + x) * 4;
      d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = r < .42 ? 255 : r < .7 ? 150 : r < .95 ? 70 : 0; }
    const t = new THREE.DataTexture(d, N, N); t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
  const poolM = new THREE.MeshBasicMaterial({ map: poolTex, color: 0xffd890, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(11, 11).rotateX(-Math.PI / 2), poolM, Math.max(1, LAMPS.length)); pools.count = LAMPS.length;
  pools.userData.dyn = true; pools.frustumCulled = false; pools.visible = false; cityWorld.add(pools);
  const poolSync = () => { const m = new THREE.Matrix4(); LAMPS.forEach((o, i) => { m.makeTranslation(o.x, .08, o.z); if (o.broken) m.makeScale(0, 0, 0); pools.setMatrixAt(i, m); o._pb = o.broken; }); pools.instanceMatrix.needsUpdate = true; };
  poolSync();
  const poolStep = () => { if (pools.visible && LAMPS.some(o => o._pb !== o.broken)) poolSync(); };   // farola rota = sin charco
  const _tint = new THREE.Color();
  const CCITY = createComboCity({ onStep: k => LATE.AU.sfx('cityUp', k), onBlackout: () => LATE.AU.sfx('cityOff') }); RND.setCombo(CCITY);   // la ciudad reacciona al combo
  let _envT = performance.now() / 1000, _prevFlash = 0, _thunderT = 0;
  LIVE.envTick = () => {
    const now = performance.now() / 1000, dt = Math.min(.05, Math.max(0, now - _envT)); _envT = now;
    const allowCycle = LIVE._booted && !LATE.SEL.on && !RACE.on && !LATE.isRP() && !LIVE.PHOTO?.ph && LATE.garageEl.hidden && !GR.on && mapEl.hidden && setEl.hidden;
    const inCity = LIVE._booted && !LATE.SEL.on && !RACE.on; FLOOR.uFlCalm.value = inCity || !LIVE._booted ? CCITY.calm() : 0; post.uniforms.uInkK.value = inCity ? .72 : 1;
    if (!inCity || LATE.isRP()) { if (CCITY.on) { CCITY.reset(); RND.repaint(); } }
    else if (LIVE.running && !LIVE.PHOTO?.ph && LATE.garageEl.hidden && mapEl.hidden && setEl.hidden && CCITY.tick(dt, S.combo ? S.combo.mult : 0, RND.quality.level > 1 ? .6 : 1)) RND.repaint();
    RND.tickSky(dt, now, allowCycle);
    const fl = RND.cycle?.flash || 0;
    if (fl > .45 && _prevFlash <= .45 && _thunderT <= 0) _thunderT = .55 + Math.random() * .9;
    _prevFlash = fl;
    if (_thunderT > 0) {
      _thunderT -= dt;
      if (_thunderT <= 0 && LIVE.running && !LATE.isRP() && LATE.garageEl.hidden && !LIVE.PHOTO?.ph) LATE.AU.sfx('thunder', .72 + Math.random() * .35);
    }
    if (typeof LATE.updateSkyClock === 'function') LATE.updateSkyClock();
    const wu = CITY.water?.userData?.u;
    if (wu) wu.uTime.value = now;
    if (CLOUDS && cityWorld.visible) {
      const k = CLOUDS.k = Math.max(0, Math.min(1, (CLOUDS.k ?? 1) + (LIVE.DFILM?.on ? -dt : dt) * 2.5)); CLOUDS.g.visible = k > 0;   // el vuelo que enseña el recorrido va por encima: las nubes lo taparían
      for (const cl of CLOUDS.list) { cl.cg.scale.setScalar(k || .001); cl.cg.position.x += cl.v * dt; if (cl.cg.position.x > 470) cl.cg.position.x = -470; }
    }
    if (cityWorld.visible && !RACE.on) {
      HORIZON_CITY.update(dt, now);
      VISTAS.update(dt, now); LATE.SEALIFE.update(dt, now, camera.position, wu.uFoam.value); AIR.cull?.(); if (LIVE.EX?.holo) LATE.lettersFx(dt);
      LIVE.DRONES?.update(dt, camera.position);
      // niebla atmosférica adaptada a la altura: desde 108 m (Torre Apex / Sky-Rails) deja ver el skyline exterior y las montañas sin cortes bruscos
      if (LIVE.LIGHT_C && !LIVE.PHOTO?.fly && (!LIVE._booted || !LATE.SEL.on)) {
        const fogA = clamp(LIVE.LIGHT_C.fogAmt || 0, 0, 1);
        const altBoost = clamp((camera.position.y - 22) * 2.5, 0, 260) * (1 - fogA);
        const tgtFar = LIVE.LIGHT_C.fog[2] + (1 - fogA) * 440 + altBoost;
        const tgtNear = LIVE.LIGHT_C.fog[1] + (1 - fogA) * 55;
        scene.fog.near = tgtNear;
        scene.fog.far = tgtFar;
        if (wu) { wu.uFogNear.value = tgtNear; wu.uFogFar.value = tgtFar; }
      }
      if (LIVE.CITYFX) {
        const liveCity = LIVE.running && !LATE.isRP() && LATE.garageEl.hidden && !LIVE.PHOTO?.ph && mapEl.hidden;
        LIVE.CITYFX.update(dt, liveCity, LIVE.running ? S : null, camera.position);
        LIVE.CDET?.update(dt, LIVE.running ? S : null, liveCity, camera.position, RND.quality.level);
      }
    }
  };
  const _wSky = new THREE.Color(), _wSun = new THREE.Color(), _wNight = new THREE.Color(), _wFog = new THREE.Color(), _wCity = new THREE.Color();
  const applyLights = c => {
    const h = headOf(c); LIVE.LIGHT_C = c; LIVE.POP_ON = h > 0; _tint.setHex(CAR.headTint);   // faros escamoteables: arriba cuando lucen
    headL.color.setHex(c.head[0]).multiply(_tint); headL.intensity = h;
    headM.color.setHex(h >= 1.5 ? 0xffeca0 : h > 0 ? 0xfff2b8 : 0xd4d0c2).multiply(_tint);   // de día los faros se ven apagados (crema mate); de noche lucen y brillan
    LIVE.TAIL_REST = h > 0 ? 0xc81e30 : 0x9a1a28; if (tailM.color.getHex() !== TAIL_BRK) tailM.color.setHex(LIVE.TAIL_REST);
    if (LIVE._booted && LIVE.PHOTO?.ph) tailSet(...LIVE.tailArg);   // con el juego parado nadie más apaga los halos y el haz
    CITY.M.lamp.color.setScalar(.72 + .28 * c.lamp);   // bombilla apagada = amarillo mate
    poolM.opacity = .42 * c.lamp; pools.visible = c.lamp > 0; if (pools.visible) poolSync();
    const night = c.night != null ? clamp(c.night, 0, 1) : (c.win ? 1 : 0);
    const nightAmt = clamp(Math.max(night, c.lamp || 0, c.head[1] / 2), 0, 1);
    const lit = Math.max(night * (1 - (c.dark || 0)), c.neon || 0);   // pantallas y ventanas: de noche o con combo; el apagón las corta
    TRAFFIC.setNight(nightAmt);
    if (LIVE.CITYFX) LIVE.CITYFX.setNight(nightAmt, lit);
    LIVE.DRONES?.setNight(night);
    HORIZON_CITY.setNight(lit, c); AIR?.O?.setNight(lit);
    VISTAS.setNight(lit, c);
    // niebla atmosférica ampliada para el skyline exterior y montañas (sin tocar NIEBLA ESPESA ni carreras)
    if (!LIVE._booted || (!RACE.on && !LIVE.PHOTO?.fly && !LATE.SEL.on)) {
      const fogA = clamp(c.fogAmt || 0, 0, 1);
      const altBoost = clamp((camera.position.y - 22) * 2.5, 0, 260) * (1 - fogA);
      scene.fog.near = c.fog[1] + (1 - fogA) * 55;
      scene.fog.far = c.fog[2] + (1 - fogA) * 440 + altBoost;
    }
    // mar animado y nubes vóxel adaptados de forma continua a la hora del día y clima
    const wu = CITY.water?.userData?.u;
    if (wu) {
      wu.uFogColor.value.setHex(c.fog[0]); wu.uFogNear.value = scene.fog.near; wu.uFogFar.value = scene.fog.far;
      if (wu.uSunDir && c.sunDir) wu.uSunDir.value.set(...c.sunDir).normalize();
      if (wu.uMoonDir && c.moonDir) wu.uMoonDir.value.set(...c.moonDir).normalize();
      if (wu.uSunCol) wu.uSunCol.value.setRGB(...c.sky[3]);
      if (wu.uNight) wu.uNight.value = night;
      if (wu.uCityCol) wu.uCityCol.value.setRGB(...(c.cityGlow || [.25, .85, 1]));
      _wSky.setRGB(...c.sky[1]); _wSun.setRGB(...c.sky[3]);
      wu.uStorm.value = clamp((c.storm || 0) + (c.rain || 0) * .5, 0, 1); wu.uRain.value = c.rain || 0; wu.uSkyA.value.setRGB(...c.sky[0]); wu.uSkyB.value.setRGB(...c.sky[1]);
      wu.uDeep.value.setHex(0x1d5b8e).lerp(_wSky, .18).lerp(_wNight.setHex(0x0c1a34), night);
      wu.uMid.value.setHex(0x2d7cb0).lerp(_wSky, .22).lerp(_wNight.setHex(0x162c52), night);
      wu.uLight.value.setHex(0x54a8d6).lerp(_wSun, .2).lerp(_wNight.setHex(0x284c7c), night);
      wu.uFoam.value.setHex(0xe2f6ff).lerp(_wSun, .25).lerp(_wNight.setHex(0x7ac8e8), night);
    }
    if (CLOUDS) {
      const storm = clamp(c.storm || 0, 0, 1), fogA = clamp(c.fogAmt || 0, 0, 1), fl = clamp(c.flash || 0, 0, 1);
      _wSky.setRGB(...c.sky[0]); _wSun.setRGB(...c.sky[3]); _wFog.setHex(c.fog[0]);
      _wCity.setRGB(...(c.cityGlow || c.sky[0]));
      // de día: nubes luminosas teñidas por el sol; de noche: silueta oscura azul noche con leve brillo urbano (nunca blancas)
      CLOUDS.topM.color.copy(_wSky).lerp(_wSun, .52).multiplyScalar(.98);
      _wNight.setRGB(...c.sky[1]).lerp(_wSky, .5).multiplyScalar(1.15);   // luz de luna por arriba
      CLOUDS.topM.color.lerp(_wNight, night);
      CLOUDS.botM.color.setRGB(...c.sky[1]).lerp(CLOUDS.topM.color, .4).multiplyScalar(.88);
      _wNight.setRGB(...c.sky[2]).lerp(_wCity, .3).multiplyScalar(.62);
      CLOUDS.botM.color.lerp(_wNight, night);
      if (storm > .01) {
        CLOUDS.topM.color.lerp(_wNight.setHex(0x242c3c), storm * .68);
        CLOUDS.botM.color.lerp(_wNight.setHex(0x161c28), storm * .74);
      }
      if (fogA > .01) {
        CLOUDS.topM.color.lerp(_wFog, fogA * .82);
        CLOUDS.botM.color.lerp(_wFog, fogA * .88);
      }
      if (fl > .005) {
        CLOUDS.topM.color.lerp(_wNight.setHex(0xc8dcff), fl * .45);
        CLOUDS.botM.color.lerp(_wNight.setHex(0x9ab4e8), fl * .38);
      }
      if (CLOUDS.mat) CLOUDS.mat.color.copy(CLOUDS.topM.color);
    }
  };
  RND.setLights(applyLights);
  setLook(RND.getLook());

  return { STAND, TAIL_BRK, beam, tailSet, CASAS, poolStep, CCITY, applyLights };
}
