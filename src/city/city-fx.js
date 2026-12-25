// Drift Flip · Ciudad viva (bloques 1, 2, 3 y 5):
// - Partículas ambientales (humo de chimeneas y barcos, chispas del horno, fuente viva, pétalos de cerezo)
// - Gaviotas sobre el puerto y bandadas de palomas en plazas que se espantan al pasar o tocar el claxon
// - Géiseres de agua al romper hidrantes (impulsan hacia arriba y dan truco)
// - Pantallas gigantes tipo Shibuya con anuncios arcade y retransmisión en directo del combo actual
// - Noche mejorada: balizas parpadeantes, boyas balanceándose y haces volumétricos (dirigible, estadio, monorraíl)
import * as THREE from 'three';
import { rig } from '../core/rig.js';
import { seaMesh } from '../render/sea.js';
import { createLedFacades } from './city-led.js';
import { TAU, clamp } from '../core/math.js';
import { V } from '../core/vec.js';
import { rnd } from '../core/math.js';
import { fmt } from '../core/dom.js';


export function createCityFx({ world, fx, skyBeacons = [], stadiumMasts = [], LOC, BOX, mat, HULL, spawn, addCombo, showTrick, sfx, waterMat }) {
  const root = new THREE.Group();
  root.userData.dyn = true;
  root.userData.noMini = true;
  world.add(root);

  let nightK = 0;
  let simClock = 0;
  const ledFacades = createLedFacades({ world, facades: fx.ledFacades || [], fmt });

  // ==================== 1. TEXTURA DE HAZ VOLUMÉTRICO (aditivo y muy ligero) ====================
  const coneTex = (() => {
    const W = 16, H = 64, d = new Uint8Array(W * H * 4);
    for (let y = 0; y < H; y++) {
      const v = y / (H - 1);   // 0 = punta (foco), 1 = base lejana
      const a = Math.pow(1 - v, 1.55) * Math.min(1, v * 8);
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        d[i] = d[i + 1] = d[i + 2] = 255;
        d[i + 3] = Math.round(255 * a);
      }
    }
    const t = new THREE.DataTexture(d, W, H);
    t.magFilter = t.minFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    return t;
  })();

  const makeBeamMat = (hex, baseOp) => new THREE.MeshBasicMaterial({
    map: coneTex, color: hex, transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: true,
    userData: { baseOp },
  });

  const beamMats = [];
  const beamMeshes = [];
  const regBeam = (mesh, m) => {
    mesh.visible = false;
    mesh.userData.noMini = true;
    beamMeshes.push(mesh);
    if (!beamMats.includes(m)) beamMats.push(m);
    return mesh;
  };

  // muchos haces iguales y quietos: una sola malla (rig.js)
  const fuseBeams = pivs => {
    for (const p of pivs) p.children[0].visible = true;
    for (const m of rig(pivs, { parent: root, margin: 0 })) regBeam(m, m.material);
  };

  // --- Foco del dirigible barriendo la ciudad de noche ---
  let blimpPivot = null;
  if (LOC && LOC.BLIMP && LOC.BLIMP.g) {
    blimpPivot = new THREE.Group();
    blimpPivot.position.set(0, -11.4, 2.2);
    blimpPivot.userData.noMini = true;
    const bm = makeBeamMat(0xfff0c8, .22);
    const geo = new THREE.CylinderGeometry(.55, 13, 56, 12, 1, true);
    geo.translate(0, -28, 0);
    const cone = regBeam(new THREE.Mesh(geo, bm), bm);
    blimpPivot.add(cone);
    LOC.BLIMP.g.add(blimpPivot);
  }

  // --- Haces de los focos de estadio del muro perimetral (CWALL) ---
  if (stadiumMasts.length) {
    const bm = makeBeamMat(0xffedc0, .14);
    const geo = new THREE.CylinderGeometry(.5, 6.2, 20, 10, 1, true);
    geo.translate(0, -10, 0);
    const pivs = [];
    for (const m of stadiumMasts) {
      const piv = new THREE.Group();
      piv.position.set(1.75, 11.2, 0);
      piv.rotation.z = .62;   // apunta hacia dentro de la ciudad, bañando el wallride
      piv.userData.noMini = true;
      piv.add(new THREE.Mesh(geo, bm));
      m.add(piv); pivs.push(piv);
    }
    fuseBeams(pivs);
  }

  // --- Faro frontal del monorraíl ---
  if (LOC && LOC.TRAIN && LOC.TRAIN.cars && LOC.TRAIN.cars[0]) {
    const bm = makeBeamMat(0xfff4d0, .2);
    const geo = new THREE.CylinderGeometry(.35, 3.6, 22, 10, 1, true);
    geo.translate(0, -11, 0);
    geo.rotateX(-Math.PI / 2);   // apunta hacia +z (delante del vagón)
    const cone = regBeam(new THREE.Mesh(geo, bm), bm);
    cone.position.set(0, .95, 5.9);
    cone.rotation.x = .08;
    LOC.TRAIN.cars[0].g.add(cone);
  }

  // --- Haz giratorio del faro marítimo del puerto (espigón oeste) ---
  let lightHousePivot = null;
  if (fx.lighthouse) {
    const [lx, ly, lz] = fx.lighthouse;
    lightHousePivot = new THREE.Group();
    lightHousePivot.position.set(lx, ly, lz);
    lightHousePivot.userData.noMini = true;
    const bm = makeBeamMat(0xffe89c, .26);
    const geo = new THREE.CylinderGeometry(.9, 10.5, 95, 12, 1, true);
    geo.translate(0, -47.5, 0);
    geo.rotateX(-Math.PI / 2);
    for (const dir of [0, Math.PI]) {
      const c = regBeam(new THREE.Mesh(geo, bm), bm);
      c.rotation.y = dir;
      c.rotation.x = .06;
      lightHousePivot.add(c);
    }
    root.add(lightHousePivot);
  }

  // --- Haces de las torres de focos de la terminal portuaria ---
  if (fx.portFloods && fx.portFloods.length) {
    const bm = makeBeamMat(0xfff2cc, .13);
    const geo = new THREE.CylinderGeometry(.8, 8.5, 22, 10, 1, true);
    geo.translate(0, -11, 0);
    const pivs = [];
    for (const [mx, my, mz] of fx.portFloods) {
      const piv = new THREE.Group();
      piv.position.set(mx, my, mz);
      piv.rotation.x = -.32;   // apunta hacia el muelle y el agua
      piv.userData.noMini = true;
      piv.add(new THREE.Mesh(geo, bm));
      root.add(piv); pivs.push(piv);
    }
    fuseBeams(pivs);
  }

  // ==================== 2. BALIZAS DE AVIACIÓN PARPADEANTES (1 InstancedMesh) ====================
  const allBeacons = [
    ...(fx.beacons || []).map(([x, y, z], i) => ({ x, y, z, s: .46, ph: i * 1.37 })),
    ...skyBeacons.map(([x, y, z], i) => ({ x, y, z, s: 2.2, ph: i * 1.91 + .7 })),
  ];
  const beaconMesh = allBeacons.length ? (() => {
    const m = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
    const im = new THREE.InstancedMesh(BOX, m, allBeacons.length);
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    im.setColorAt(0, new THREE.Color(0xff3040));
    im.instanceColor.setUsage(THREE.DynamicDrawUsage);
    im.frustumCulled = false;
    im.userData.noMini = true;
    root.add(im);
    return im;
  })() : null;

  // ==================== 2b. SEMÁFOROS ANIMADOS (1 InstancedMesh: verde → ámbar → rojo) ====================
  const tLights = fx.trafficLights || [];
  const tlMesh = tLights.length ? (() => {
    const m = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
    const im = new THREE.InstancedMesh(BOX, m, tLights.length);
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    im.setColorAt(0, new THREE.Color(0x30e86a));
    im.instanceColor.setUsage(THREE.DynamicDrawUsage);
    im.frustumCulled = false;
    im.userData.noMini = true;
    root.add(im);
    return im;
  })() : null;

  // ==================== 2c. ESTANQUE ANIMADO DEL GRAN PARQUE CENTRAL ====================
  if (fx.parkPond && waterMat) {
    const pp = fx.parkPond;
    const pond = seaMesh(new THREE.PlaneGeometry(pp.w, pp.d), waterMat);
    pond.rotation.x = -Math.PI / 2;
    pond.position.set(pp.x, .24, pp.z);
    pond.userData.dyn = true;
    world.add(pond);
  }
  // ==================== 3. BOYAS DEL PUERTO ANIMADAS CON BALANCEO Y LUZ ====================
  const buoys = (fx.buoys || []).map(([bx, bz, bc], idx) => {
    const g = new THREE.Group();
    g.position.set(bx, 0, bz);
    g.userData.dyn = true;
    g.userData.noMini = true;
    const addPart = (w, h, d, col, y, hull = true) => {
      const o = new THREE.Mesh(BOX, mat(col));
      o.scale.set(w, h, d); o.position.y = y; o.rotation.y = .4; g.add(o);
      if (hull) { const e = new THREE.Mesh(BOX, HULL); e.scale.set(w + .09, h + .09, d + .09); e.position.y = y; e.rotation.y = .4; g.add(e); }
    };
    addPart(1.9, .65, 1.9, bc, .3);
    addPart(1.1, 1.4, 1.1, 0xf4f4ec, 1.2);
    const lm = new THREE.MeshBasicMaterial({ color: bc, fog: false });
    const light = new THREE.Mesh(BOX, lm);
    light.scale.set(.44, .44, .44); light.position.y = 2.15;
    light.userData.dyn = true;   // parpadea: conserva su material
    g.add(light);
    root.add(g);
    return { g, lm, bc, ph: idx * 1.45, bx, bz };
  });

  // ==================== 4. PANTALLAS GIGANTES TIPO SHIBUYA EN DIRECTO ====================
  const shibuya = (() => {
    const list = fx.screens || [];
    if (!list.length) return null;
    const cv = document.createElement('canvas');
    cv.width = 256; cv.height = 144;
    const ctx = cv.getContext('2d');
    const tex = new THREE.CanvasTexture(cv);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.LinearFilter;
    tex.colorSpace = THREE.NoColorSpace;
    const scrMat = new THREE.MeshBasicMaterial({ map: tex, fog: true });
    const rimMat = new THREE.MeshBasicMaterial({ color: 0xff4fd8, fog: false });
    const mounts = [];
    for (const s of list) {
      const g = new THREE.Group();
      g.position.set(s.x, s.y, s.z);
      g.rotation.y = s.yaw;
      g.userData.noMini = true;
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.h), scrMat);
      plane.position.z = .08;
      g.add(plane);
      // borde luminoso superior e inferior de neón
      for (const sy of [-1, 1]) {
        const bar = new THREE.Mesh(BOX, rimMat);
        bar.scale.set(s.w + .3, .18, .18);
        bar.position.set(0, sy * (s.h / 2 + .12), .05);
        g.add(bar);
      }
      root.add(g);
      mounts.push(g);
    }

    const ADS = [
      { bg: '#14142b', ac: '#ff4fd8', ac2: '#40e0ff', t1: 'DRIFT FLIP', t2: '渋谷ドリフト・ライブ', sub: 'TOKYO ARCADE · OPEN CITY' },
      { bg: '#10223c', ac: '#f2c230', ac2: '#ff5252', t1: 'TURBO 99', t2: 'スーパーブースト全開', sub: 'PRESS SHIFT · NITRO MAX' },
      { bg: '#261028', ac: '#40e0ff', ac2: '#5ad06a', t1: 'SHIBUYA GP', t2: '峠アペックス選手権', sub: 'MONORAIL EXPRESS · LINE 01' },
      { bg: '#281414', ac: '#ff8a30', ac2: '#ffe480', t1: 'RAMEN GO!', t2: 'ラーメン横丁 24時間', sub: 'FRESH NOODLES · CITY PLAZA' },
    ];
    let lastDraw = -9, lastKey = '', bankFlash = null;

    function draw(now, S, live) {
      const inCombo = live && S && S.combo && S.combo.mult >= 2;
      const showBank = !inCombo && bankFlash && now < bankFlash.until;
      const mode = inCombo ? 'combo' : showBank ? 'bank' : 'ad';
      const adIdx = Math.floor(now / 5.5) % ADS.length;
      const key = mode === 'combo'
        ? `c:${S.combo.mult}:${Math.round(S.combo.pts / 25)}:${S.combo.items.at(-1) || ''}`
        : mode === 'bank' ? `b:${bankFlash.total}:${Math.floor(now * 5)}` : `a:${adIdx}:${Math.floor(now * 3)}`;
      if (key === lastKey && now - lastDraw < .35) return;
      lastKey = key; lastDraw = now;

      const W = 256, H = 144;
      if (mode === 'combo' || mode === 'bank') {
        const flash = Math.floor(now * 6) % 2 === 0;
        const mult = mode === 'combo' ? S.combo.mult : bankFlash.mult;
        const pts = mode === 'combo' ? Math.round(S.combo.pts * S.combo.mult) : bankFlash.total;
        const lastTrick = mode === 'combo' ? (S.combo.items.at(-1) || 'DRIFT') : '¡COMBO COBRADO!';
        rimMat.color.setHex(flash ? 0xff4fd8 : 0xf2c230);

        ctx.fillStyle = '#120d24';
        ctx.fillRect(0, 0, W, H);
        // rayos diagonales de fondo
        ctx.fillStyle = flash ? 'rgba(255,79,216,0.22)' : 'rgba(64,224,255,0.22)';
        for (let i = -2; i < 7; i++) {
          ctx.beginPath();
          ctx.moveTo(i * 48 + ((now * 40) % 48), 0);
          ctx.lineTo(i * 48 + 20 + ((now * 40) % 48), 0);
          ctx.lineTo(i * 48 - 18 + ((now * 40) % 48), H);
          ctx.lineTo(i * 48 - 38 + ((now * 40) % 48), H);
          ctx.fill();
        }
        // banda superior LIVE
        ctx.fillStyle = '#ff1f4a';
        ctx.fillRect(0, 0, W, 24);
        ctx.fillStyle = '#ffffff';
        ctx.font = "bold 13px 'Dela Gothic One', sans-serif";
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(flash ? '● LIVE CAM · SHIBUYA' : '  LIVE CAM · SHIBUYA', 10, 12);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#ffe860';
        ctx.fillText('×' + mult, W - 10, 12);

        // titular combo gigante
        ctx.textAlign = 'center';
        ctx.font = "bold 30px 'Dela Gothic One', sans-serif";
        ctx.fillStyle = '#0f0f1b';
        ctx.fillText('COMBO ×' + mult, W / 2 + 2, 60);
        ctx.fillStyle = flash ? '#ffe860' : '#ffffff';
        ctx.fillText('COMBO ×' + mult, W / 2, 58);

        // truco actual y puntuación
        ctx.font = "bold 17px 'Dela Gothic One', sans-serif";
        ctx.fillStyle = '#40e0ff';
        ctx.fillText(String(lastTrick).slice(0, 18), W / 2, 92);

        ctx.fillStyle = '#0a0a18';
        ctx.fillRect(14, 110, W - 28, 24);
        ctx.fillStyle = '#ff4fd8';
        ctx.font = "bold 16px 'Dela Gothic One', sans-serif";
        ctx.fillText(fmt(pts) + ' PTS', W / 2, 122);
      } else {
        const A = ADS[adIdx];
        rimMat.color.setHex(parseInt(A.ac.slice(1), 16));
        ctx.fillStyle = A.bg;
        ctx.fillRect(0, 0, W, H);
        // cuadrícula / franjas retro
        ctx.fillStyle = A.ac; ctx.globalAlpha = .16;
        for (let i = -2; i < 6; i++) {
          ctx.beginPath();
          ctx.moveTo(i * 56, 0); ctx.lineTo(i * 56 + 22, 0); ctx.lineTo(i * 56 - 24, H); ctx.lineTo(i * 56 - 46, H);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        // marco interior
        ctx.strokeStyle = A.ac; ctx.lineWidth = 4; ctx.strokeRect(6, 6, W - 12, H - 12);
        // barras de ecualizador animadas a los lados
        for (let b = 0; b < 5; b++) {
          const bh = 10 + Math.abs(Math.sin(now * 4.5 + b * 1.1)) * 28;
          ctx.fillStyle = b % 2 ? A.ac : A.ac2;
          ctx.fillRect(14 + b * 6, 104 - bh, 4, bh);
          ctx.fillRect(W - 18 - b * 6, 104 - bh, 4, bh);
        }
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = "bold 28px 'Dela Gothic One', sans-serif";
        ctx.fillStyle = '#0b0b16'; ctx.fillText(A.t1, W / 2 + 2, 50);
        ctx.fillStyle = '#ffffff'; ctx.fillText(A.t1, W / 2, 48);
        ctx.font = "bold 16px 'Dela Gothic One', sans-serif";
        ctx.fillStyle = A.ac; ctx.fillText(A.t2, W / 2, 82);
        // cinta inferior
        ctx.fillStyle = '#0c0c18'; ctx.fillRect(8, 110, W - 16, 24);
        ctx.fillStyle = A.ac2;
        ctx.font = "bold 11px sans-serif";
        ctx.fillText(A.sub, W / 2, 122);
      }
      // líneas de escaneo sutiles tipo pantalla LED
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);
      tex.needsUpdate = true;
    }

    return {
      draw,
      onBank(total, mult) { if (total >= 600) bankFlash = { total, mult, until: simClock + 2.8 }; },
    };
  })();

  // ==================== 5. GAVIOTAS EN EL PUERTO Y PALOMAS EN PLAZAS ====================
  const gulls = (() => {
    const out = [];
    const bodyM = mat(0xf6f6f2), wingM = mat(0xe4e8f0), tipM = mat(0x2c3040), beakM = mat(0xf09a28);
    for (let i = 0; i < 14; i++) {
      const g = new THREE.Group();
      g.userData.dyn = true; g.userData.noMini = true;
      const body = new THREE.Mesh(BOX, bodyM); body.scale.set(.38, .28, 1.15); g.add(body);
      const beak = new THREE.Mesh(BOX, beakM); beak.scale.set(.14, .12, .32); beak.position.set(0, -.02, .68); g.add(beak);
      const wings = [-1, 1].map(sd => {
        const p = new THREE.Group(); p.position.set(sd * .18, .05, .05);
        const w1 = new THREE.Mesh(BOX, wingM); w1.scale.set(1.15, .09, .46); w1.position.x = sd * .58; p.add(w1);
        const w2 = new THREE.Mesh(BOX, tipM); w2.scale.set(.42, .08, .34); w2.position.set(sd * 1.25, 0, -.06); p.add(w2);
        g.add(p); return { p, sd };
      });
      root.add(g);
      const cx = -165 + (i / 13) * 330 + Math.sin(i * 2.1) * 18;
      const cz = -265 - (i % 4) * 22;
      out.push({
        g, wings, cx, cz,
        rx: 22 + (i % 5) * 9, rz: 16 + (i % 3) * 8,
        y0: 27 + (i % 5) * 4.5,
        spd: (.24 + (i % 4) * .06) * (i % 2 ? 1 : -1),
        ph: i * 1.13,
      });
    }
    return out;
  })();

  const pigeons = (() => {
    const flocks = [];
    const raw = fx.plazas || [];
    const chosen = [];
    for (const [px, pz] of raw) {
      if (chosen.length >= 5) break;
      if (chosen.some(([x, z]) => Math.hypot(x - px, z - pz) < 60)) continue;
      chosen.push([px, pz]);
    }
    const bM = mat(0x9aa2b2), wM = mat(0x6e7688), neckM = mat(0x4a8a7a);
    chosen.forEach(([px, pz], fi) => {
      const birds = [];
      for (let i = 0; i < 6; i++) {
        const g = new THREE.Group();
        g.userData.dyn = true; g.userData.noMini = true;
        const body = new THREE.Mesh(BOX, bM); body.scale.set(.24, .22, .48); body.position.y = .14; g.add(body);
        const head = new THREE.Mesh(BOX, neckM); head.scale.set(.18, .2, .2); head.position.set(0, .28, .2); g.add(head);
        const wings = [-1, 1].map(sd => {
          const p = new THREE.Group(); p.position.set(sd * .12, .2, 0);
          const wm = new THREE.Mesh(BOX, wM); wm.scale.set(.44, .06, .3); wm.position.x = sd * .22; p.add(wm);
          g.add(p); return { p, sd };
        });
        const ang = (i / 6) * TAU + fi, r = 1.4 + (i % 3) * 1.1;
        const hx = px + Math.cos(ang) * r, hz = pz + Math.sin(ang) * r;
        g.position.set(hx, 0, hz); g.rotation.y = ang + 1.2;
        root.add(g);
        birds.push({ g, wings, hx, hz, x: hx, y: 0, z: hz, vx: 0, vy: 0, vz: 0, ph: i * 1.3 + fi });
      }
      flocks.push({ px, pz, birds, state: 'idle', t: 0 });
    });
    return flocks;
  })();

  // haces, boyas, gaviotas y palomas: una malla por material con sus grupos como huesos (rig.js)
  if (buoys.length) rig(buoys.map(b => b.g), { parent: root, margin: 4 });
  rig(gulls.map(b => b.g), { parent: root, margin: Infinity });
  for (const fl of pigeons) rig(fl.birds.map(b => b.g), { parent: root, margin: 40 });

  function scarePigeons(x, z, radius = 34) {
    for (const fl of pigeons) {
      if (fl.state === 'fly' && fl.t < 2.2) continue;
      if (Math.hypot(fl.px - x, fl.pz - z) > radius) continue;
      fl.state = 'fly'; fl.t = 0;
      for (const b of fl.birds) {
        const a = Math.atan2(b.x - x, b.z - z) + rnd(-.9, .9);
        const sp = rnd(7, 12);
        b.vx = Math.sin(a) * sp; b.vz = Math.cos(a) * sp; b.vy = rnd(6.5, 10.5);
      }
    }
  }

  // ==================== 6. GÉISERES DE HIDRANTES ROTOS ====================
  const geysers = [];
  function triggerGeyser(x, z) {
    geysers.push({ x, z, t: 7.5, cd: 0, emit: 0 });
    sfx && sfx('spout', x, 1.5, z);
    // estallido inicial de agua
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      spawn(i % 2 ? 0xeaf8ff : 0x5cc8f2, V(x, .8, z), V(Math.cos(a) * rnd(2, 5), rnd(7, 14), Math.sin(a) * rnd(2, 5)), rnd(.5, .9), rnd(.24, .42), { g: 22, basic: true, amb: true });
    }
  }

  // ==================== 7. ACTUALIZACIÓN POR FRAME ====================
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _sc = new THREE.Vector3(), _col = new THREE.Color();
  let emitSmoke = 0, emitWater = 0, emitPetal = 0;

  function update(dt, live, S, camPos) {
    simClock += dt;
    const now = simClock;
    const refX = S ? S.x : camPos.x, refZ = S ? S.z : camPos.z;

    // 1. Balizas de aviación parpadeantes
    ledFacades.update(dt, now, S, live);
    if (beaconMesh) {
      for (let i = 0; i < allBeacons.length; i++) {
        const b = allBeacons[i];
        const pulse = Math.pow(.5 + .5 * Math.sin(now * 2.6 + b.ph), 3);
        const k = .55 + pulse * (.7 + nightK * .55);
        _p.set(b.x, b.y, b.z);
        _sc.setScalar(b.s * (.82 + pulse * .42));
        beaconMesh.setMatrixAt(i, _m.compose(_p, _q, _sc));
        _col.setRGB(clamp(1.0 * k, 0, 1), clamp(.18 * k, 0, 1), clamp(.24 * k, 0, 1));
        beaconMesh.setColorAt(i, _col);
      }
      beaconMesh.instanceMatrix.needsUpdate = true;
      beaconMesh.instanceColor.needsUpdate = true;
    }

    // 1b. Semáforos ciclando verde → ámbar → rojo según fase
    if (tlMesh) {
      const cyc = now % 14;
      for (let i = 0; i < tLights.length; i++) {
        const [x, y, z, ph] = tLights[i];
        const t = (cyc + (ph ? 7 : 0)) % 14;
        const isGreen = t < 5.5, isAmber = t >= 5.5 && t < 7.0;
        const dy = isGreen ? -.42 : isAmber ? 0 : .42;
        _p.set(x, y + dy, z);
        _sc.set(.44, .34, .44);
        tlMesh.setMatrixAt(i, _m.compose(_p, _q, _sc));
        if (isGreen) _col.setHex(0x32f078);
        else if (isAmber) _col.setHex(0xffb824);
        else _col.setHex(0xff2a3c);
        tlMesh.setColorAt(i, _col);
      }
      tlMesh.instanceMatrix.needsUpdate = true;
      tlMesh.instanceColor.needsUpdate = true;
    }

    // 2. Boyas balanceándose en el puerto con luz parpadeante
    for (const b of buoys) {
      b.g.position.y = Math.sin(now * 2.0 + b.ph) * .22;
      b.g.rotation.x = Math.sin(now * 1.6 + b.ph) * .12;
      b.g.rotation.z = Math.cos(now * 1.4 + b.ph * 1.3) * .12;
      const blink = Math.sin(now * 3.2 + b.ph) > -.15;
      b.lm.color.setHex(b.bc).multiplyScalar(blink ? (1 + nightK * .35) : .28);
    }

    // 3. Foco del dirigible barriendo la ciudad y haz giratorio del faro del puerto
    if (blimpPivot && nightK > .05) {
      blimpPivot.rotation.x = Math.sin(now * .55) * .38;
      blimpPivot.rotation.z = Math.cos(now * .42) * .42;
    }
    if (lightHousePivot && nightK > .05) {
      lightHousePivot.rotation.y = now * .55;
    }

    // 4. Pantallas gigantes Shibuya
    if (shibuya) shibuya.draw(now, S, live);

    // 5. Gaviotas del puerto
    for (const g of gulls) {
      const a = now * g.spd + g.ph;
      const x = g.cx + Math.cos(a) * g.rx;
      const z = g.cz + Math.sin(a) * g.rz;
      const dx = -Math.sin(a) * g.rx * g.spd, dz = Math.cos(a) * g.rz * g.spd;
      g.g.position.set(x, g.y0 + Math.sin(now * 1.4 + g.ph) * 1.2, z);
      g.g.rotation.y = Math.atan2(dx, dz);
      g.g.rotation.z = g.spd > 0 ? -.18 : .18;
      const flap = Math.sin(now * 6.5 + g.ph) * .52;
      for (const w of g.wings) w.p.rotation.z = w.sd * flap;
    }

    // 6. Palomas en plazas (se espantan al acercarse el coche)
    for (const fl of pigeons) {
      if (live && S && fl.state === 'idle') {
        const d = Math.hypot(S.x - fl.px, S.z - fl.pz);
        const spd = Math.hypot(S.vx, S.vz);
        if (d < 16 && spd > 2) scarePigeons(S.x, S.z, 20);
      }
      if (fl.state === 'idle') {
        for (const b of fl.birds) {
          const hop = Math.max(0, Math.sin(now * 3.8 + b.ph * 2.1));
          b.g.position.set(b.hx, hop > .82 ? (hop - .82) * .6 : 0, b.hz);
          b.g.rotation.x = hop < .25 ? .22 : 0;   // picotea el suelo
          for (const w of b.wings) w.p.rotation.z = w.sd * -.35;
        }
      } else {
        fl.t += dt;
        const returning = fl.t > 4.2 && (!S || Math.hypot(S.x - fl.px, S.z - fl.pz) > 22);
        let landed = 0;
        for (const b of fl.birds) {
          if (returning) {
            const dx = b.hx - b.x, dz = b.hz - b.z, dy = -b.y;
            const d = Math.hypot(dx, dz);
            b.vx += (dx * .8 - b.vx) * Math.min(1, dt * 2.5);
            b.vz += (dz * .8 - b.vz) * Math.min(1, dt * 2.5);
            b.vy += (clamp(dy * .9, -4.5, 2) - b.vy) * Math.min(1, dt * 3);
            if (d < .8 && b.y < .15) { b.x = b.hx; b.y = 0; b.z = b.hz; b.vx = b.vy = b.vz = 0; landed++; }
          } else {
            // espiral ascendente y planeo en círculo
            const ang = Math.atan2(b.z - fl.pz, b.x - fl.px) + 1.5;
            b.vx += (Math.cos(ang) * 9 - b.vx) * Math.min(1, dt * 1.8);
            b.vz += (Math.sin(ang) * 9 - b.vz) * Math.min(1, dt * 1.8);
            b.vy += ((13 - b.y) * .9 - b.vy) * Math.min(1, dt * 2.2);
          }
          b.x += b.vx * dt; b.y = Math.max(0, b.y + b.vy * dt); b.z += b.vz * dt;
          b.g.position.set(b.x, b.y, b.z);
          b.g.rotation.x = 0;
          if (Math.hypot(b.vx, b.vz) > .5) b.g.rotation.y = Math.atan2(b.vx, b.vz);
          const flap = Math.sin(now * 18 + b.ph) * .72;
          for (const w of b.wings) w.p.rotation.z = w.sd * flap;
        }
        if (returning && landed === fl.birds.length) fl.state = 'idle';
      }
    }

    // 7. Géiseres de hidrantes activos (chorro de agua + impulso al coche)
    for (let i = geysers.length - 1; i >= 0; i--) {
      const g = geysers[i];
      g.t -= dt; g.cd = Math.max(0, g.cd - dt); g.emit += dt;
      if (g.t <= 0) { geysers.splice(i, 1); continue; }
      const pwr = Math.min(1, g.t / 1.5);
      while (g.emit > .035) {
        g.emit -= .035;
        for (let k = 0; k < 2; k++) {
          spawn(k ? 0xeaf8ff : 0x5cc8f2,
            V(g.x + rnd(-.22, .22), .45, g.z + rnd(-.22, .22)),
            V(rnd(-1.4, 1.4), rnd(11, 16) * pwr, rnd(-1.4, 1.4)),
            rnd(.55, .95), rnd(.26, .46) * pwr, { g: 22, basic: true, amb: true });
        }
      }
      if (live && S && !S.grind && g.cd <= 0 && pwr > .35 && Math.hypot(S.x - g.x, S.z - g.z) < 2.7 && S.y < 6.5) {
        g.cd = 1.25;
        S.grounded = false;
        S.vy = Math.max(S.vy, 14.5 * pwr);
        S.trauma = Math.min(1, S.trauma + .22);
        sfx && sfx('spout', g.x, 2, g.z);
        showTrick('¡GÉISER!', addCombo('GÉISER', 200));
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * TAU;
          spawn(k % 2 ? 0xffffff : 0x7ad8f8, V(g.x, S.y + .5, g.z), V(Math.cos(a) * 5, rnd(6, 11), Math.sin(a) * 5), .55, .32, { g: 20, basic: true, amb: true });
        }
      }
    }

    // 8. Partículas ambientales por distrito (limitadas por distancia para 0 coste lejano)
    emitSmoke += dt;
    if (emitSmoke >= .22) {
      emitSmoke = 0;
      for (const [cx, cy, cz, sc] of (fx.chimneys || [])) {
        if (Math.hypot(cx - refX, cz - refZ) > 235) continue;
        spawn(nightK > .4 ? 0x6a7086 : 0xe4e8ee,
          V(cx + rnd(-.4, .4), cy, cz + rnd(-.4, .4)),
          V(1.6 + rnd(-.3, .5), rnd(3.2, 4.8), rnd(-.4, .4)),
          rnd(2.2, 3.2), rnd(1.0, 1.6) * sc, { grow: true, drag: .25, amb: true });
      }
      for (const [fx0, fy0, fz0] of (fx.furnaces || [])) {
        if (Math.hypot(fx0 - refX, fz0 - refZ) > 120) continue;
        spawn(Math.random() < .5 ? 0xff9a30 : 0xffe066,
          V(fx0 + rnd(-1.4, 1.4), fy0, fz0 + rnd(-1.4, 1.4)),
          V(rnd(-1.5, 1.5), rnd(3.5, 6.5), rnd(-1.5, 1.5)),
          rnd(.7, 1.3), rnd(.16, .28), { basic: true, drag: .5, amb: true });
      }
      for (const [sx0, sy0, sz0] of (fx.steam || [])) {
        if (Math.hypot(sx0 - refX, sz0 - refZ) > 110 || Math.random() > .65) continue;
        spawn(0xf4f6fc,
          V(sx0 + rnd(-.4, .4), sy0, sz0 + rnd(-.4, .4)),
          V(rnd(-.4, .6), rnd(1.8, 3.0), rnd(-.4, .4)),
          rnd(1.3, 2.0), rnd(.32, .54), { grow: true, drag: .6, amb: true });
      }
    }

    emitWater += dt;
    if (emitWater >= .08) {
      emitWater = 0;
      for (const [fx0, fy0, fz0] of (fx.fountains || [])) {
        if (Math.hypot(fx0 - refX, fz0 - refZ) > 145) continue;
        const a = rnd(0, TAU), sp = rnd(1.0, 2.2);
        spawn(Math.random() < .45 ? 0xf2fcff : 0x70d0f4,
          V(fx0 + rnd(-.2, .2), fy0, fz0 + rnd(-.2, .2)),
          V(Math.cos(a) * sp, rnd(3.4, 5.4), Math.sin(a) * sp),
          rnd(.55, .85), rnd(.2, .34), { g: 13, basic: true, amb: true });
      }
    }

    emitPetal += dt;
    if (emitPetal >= .18) {
      emitPetal = 0;
      for (const [sx, sy, sz, s] of (fx.sakuras || [])) {
        if (Math.hypot(sx - refX, sz - refZ) > 90 || Math.random() > .45) continue;
        spawn(Math.random() < .5 ? 0xffb8d4 : 0xffe0ec,
          V(sx + rnd(-1.8, 1.8) * s, sy + rnd(-.6, .8), sz + rnd(-1.8, 1.8) * s),
          V(rnd(.4, 1.3), rnd(-1.3, -.7), rnd(-.4, .6)),
          rnd(2.6, 3.8), rnd(.16, .24), { sway: rnd(0, TAU), amb: true });
      }
    }
  }

  function setNight(k, trueNight = k) {
    nightK = k;
    const on = k > .05;
    for (const m of beamMats) m.opacity = m.userData.baseOp * k;
    for (const o of beamMeshes) o.visible = on;
    ledFacades.setNight(trueNight);
  }

  return {
    update,
    setNight,
    triggerGeyser,
    scarePigeons,
    onBank: (total, mult) => shibuya?.onBank(total, mult),
    clearGeysers: () => { geysers.length = 0; },
    damageLed: (R, isCollapse) => ledFacades?.damageAt?.(R, isCollapse),
    restoreLed: R => ledFacades?.restoreAt?.(R),
    restoreAllLed: () => ledFacades?.restoreAll?.(),
    led: ledFacades,
  };
}
