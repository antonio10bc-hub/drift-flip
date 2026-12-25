// Drift Flip · Fachadas LED animadas estilo Chongqing (32 programas pixel-art distintos en ≤ 2 draw calls).
// Arquitectura:
//   - Mesh 0: Atlas 8×4 (768×768, celdas activas para variantes 0..10 y 12..31) con inset UV de 1 texel (0 bleeding).
//     Las 12..31 son los 20 paneles de rejilla 48×96 de src/city/led-panels/ (dibujados por src/city/city-led-grids.js).
//   - Mesh 1: Canvas dedicado (96×192) para variante 11 (emisión reactiva al COMBO en directo con pulso propio).
//   - NormalBlending con respaldo LED negro-índigo translúcido (contraste total sobre torres de cristal claro).
import * as THREE from 'three';
import { t as tr } from '../i18n.js';
import {
  LO_W, LO_H, HI_W, HI_H, NUM_VARIANTS, COMBO_VARIANT, ATLAS_COLS, ATLAS_ROWS, ATLAS_W, ATLAS_H, PAD_U, PAD_V, FLIPPABLE_VARIANTS, PX5,
  drawPxText, buildLouverMask,
} from './city-led-draw.js';
import { clamp } from '../core/math.js';
import { drawVariant11, ATLAS_DRAWERS } from './city-led-shows.js';

// Mosaico de un panel pixel-art (variantes ≥ 12, dibujados para 1:2): en una cara más ancha se repite en
// horizontal y en una más alta en vertical, para que el dibujo no se deforme. [columnas, filas]
function ledTiles(f, isAtlas) {
  const v = (((f.variant | 0) % NUM_VARIANTS) + NUM_VARIANTS) % NUM_VARIANTS;
  if (!isAtlas || v < 12 || Array.isArray(f.uvRange)) return [1, 1];
  const w = Number.isFinite(f.w) && f.w > 0 ? f.w : 16, h = Number.isFinite(f.h) && f.h > 0 ? f.h : 32, r = w / h;
  return r >= .5 ? [clamp(Math.round(r / .5), 1, 6), 1] : [1, clamp(Math.round(.5 / r), 1, 6)];
}

// Fusionar fachadas en una única BufferGeometry (isAtlas=true → celdas 8×4 con inset 1 texel).
// geo.userData.q0 / qn: primer rectángulo y nº de rectángulos de cada fachada (para apagarlas y encenderlas).
function buildMergedFacadeGeo(list, isAtlas) {
  const n = list.length;
  const q0 = new Int32Array(n), qn = new Int32Array(n);
  let nq = 0;
  for (let i = 0; i < n; i++) { const [tx, ty] = ledTiles(list[i], isAtlas); q0[i] = nq; qn[i] = tx * ty; nq += tx * ty; }
  const pos = new Float32Array(nq * 4 * 3);
  const uv = new Float32Array(nq * 4 * 2);
  const idx = nq * 4 > 65535 ? new Uint32Array(nq * 6) : new Uint16Array(nq * 6);

  for (let i = 0; i < n; i++) {
    const f = list[i];
    const yaw = Number.isFinite(f.yaw) ? f.yaw : 0;
    const w = Number.isFinite(f.w) && f.w > 0 ? f.w : 16;
    const h = Number.isFinite(f.h) && f.h > 0 ? f.h : 32;
    const x = Number.isFinite(f.x) ? f.x : 0;
    const y = Number.isFinite(f.y) ? f.y : 0;
    const z = Number.isFinite(f.z) ? f.z : 0;
    const phase = Number.isFinite(f.phase) ? f.phase : 0;

    let uLeft = 0;
    let uRight = 1;
    let vMin = 0;
    let vMax = 1;

    if (isAtlas) {
      const v = (((f.variant | 0) % NUM_VARIANTS) + NUM_VARIANTS) % NUM_VARIANTS;
      const col = v % ATLAS_COLS;
      const row = (v / ATLAS_COLS) | 0;
      uLeft = col / ATLAS_COLS + PAD_U;
      uRight = (col + 1) / ATLAS_COLS - PAD_U;
      vMax = 1 - row / ATLAS_ROWS - PAD_V;
      vMin = 1 - (row + 1) / ATLAS_ROWS + PAD_V;

      if (FLIPPABLE_VARIANTS.has(v) && phase > 0.5) {
        const tmp = uLeft;
        uLeft = uRight;
        uRight = tmp;
      }
    }

    const hasUvRange = Array.isArray(f.uvRange) && f.uvRange.length >= 2;
    const rv0 = hasUvRange && Number.isFinite(f.uvRange[0]) ? clamp(f.uvRange[0], 0, 1) : 0;
    const rv1 = hasUvRange && Number.isFinite(f.uvRange[1]) ? clamp(f.uvRange[1], 0, 1) : 1;
    const cellV0 = vMin + (vMax - vMin) * rv0;
    const cellV1 = vMin + (vMax - vMin) * rv1;

    const [tx, ty] = ledTiles(f, isAtlas);
    const cs = Math.cos(yaw), sn = -Math.sin(yaw);
    const tw = w / tx, th = h / ty, rx = cs * tw * 0.5, rz = sn * tw * 0.5, hh = th * 0.5;
    for (let a = 0; a < tx; a++) for (let b = 0; b < ty; b++) {
      const q = q0[i] + a * ty + b;
      const off = (a + .5) * tw - w / 2, cx = x + cs * off, cz = z + sn * off, cy = y - h / 2 + (b + .5) * th;
      const v0 = q * 4, p0 = v0 * 3, u0 = v0 * 2, t0 = q * 6;
      // 0: BL · 1: BR · 2: TR · 3: TL
      pos[p0] = cx - rx;     pos[p0 + 1] = cy - hh;  pos[p0 + 2] = cz - rz;
      uv[u0] = uLeft;        uv[u0 + 1] = cellV0;
      pos[p0 + 3] = cx + rx; pos[p0 + 4] = cy - hh;  pos[p0 + 5] = cz + rz;
      uv[u0 + 2] = uRight;   uv[u0 + 3] = cellV0;
      pos[p0 + 6] = cx + rx; pos[p0 + 7] = cy + hh;  pos[p0 + 8] = cz + rz;
      uv[u0 + 4] = uRight;   uv[u0 + 5] = cellV1;
      pos[p0 + 9] = cx - rx; pos[p0 + 10] = cy + hh; pos[p0 + 11] = cz - rz;
      uv[u0 + 6] = uLeft;    uv[u0 + 7] = cellV1;
      // Triángulos CCW mirando hacia fuera (+normal)
      idx[t0] = v0;     idx[t0 + 1] = v0 + 1; idx[t0 + 2] = v0 + 2;
      idx[t0 + 3] = v0; idx[t0 + 4] = v0 + 2; idx[t0 + 5] = v0 + 3;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeBoundingSphere();
  geo.userData.q0 = q0;
  geo.userData.qn = qn;
  return geo;
}

export function createLedFacades({ world, facades = [], fmt = n => String(n) }) {
  if (!world || !facades || !facades.length) {
    return { update() {}, setNight() {}, damageAt() {}, restoreAt() {}, restoreAll() {} };
  }

  // Separar fachadas: variantes 0..10 y 12..31 → Mesh 0 (Atlas 8×4); variante 11 → Mesh 1 (Combo en directo)
  const atlasList = [];
  const comboList = [];
  const usedAtlasSet = new Set();

  for (let i = 0; i < facades.length; i++) {
    const f = facades[i];
    if (!f) continue;
    const v = (((f.variant | 0) % NUM_VARIANTS) + NUM_VARIANTS) % NUM_VARIANTS;
    if (v === COMBO_VARIANT) {
      comboList.push(f);
    } else {
      atlasList.push(f);
      usedAtlasSet.add(v);
    }
  }

  if (!atlasList.length && !comboList.length) {
    return { update() {}, setNight() {}, damageAt() {}, restoreAt() {}, restoreAll() {} };
  }

  const usedAtlasVariants = Array.from(usedAtlasSet).sort((a, b) => a - b);

  const root = new THREE.Group();
  root.userData.noMini = true;
  root.userData.dyn = true;
  world.add(root);

  const louverMask = buildLouverMask();

  // Lienzo low-res compartido (48×96) para renderizar cualquier programa antes de volcarlo
  const loCv = document.createElement('canvas');
  loCv.width = LO_W;
  loCv.height = LO_H;
  const loCtx = loCv.getContext('2d');
  loCtx.imageSmoothingEnabled = false;

  // Estado por fachada para apagado eléctrico, parpadeo y restauración (Destrucción Masiva)
  const slots = [null, null];
  const records = [];
  let flickerCount = 0;

  function registerMeshSlot(meshSlot, list, geo) {
    const posAttr = geo.getAttribute('position');
    posAttr.setUsage(THREE.DynamicDrawUsage);
    const posArr = posAttr.array;
    const origPos = new Float32Array(posArr);
    slots[meshSlot] = { posAttr, posArr, origPos };

    for (let i = 0; i < list.length; i++) {
      const f = list[i];
      const yaw = Number.isFinite(f.yaw) ? f.yaw : 0;
      const w = Number.isFinite(f.w) && f.w > 0 ? f.w : 16;
      const h = Number.isFinite(f.h) && f.h > 0 ? f.h : 32;
      const x = Number.isFinite(f.x) ? f.x : 0;
      const y = Number.isFinite(f.y) ? f.y : 0;
      const z = Number.isFinite(f.z) ? f.z : 0;
      const halfW = w * 0.5;
      records.push({
        meshSlot,
        vertOffset: geo.userData.q0[i] * 12,
        nVerts: geo.userData.qn[i] * 12,
        tiles: ledTiles(f, meshSlot === 0),
        yaw,
        w,
        h,
        variant: (((f.variant | 0) % NUM_VARIANTS) + NUM_VARIANTS) % NUM_VARIANTS,
        show: f.show || null,
        x,
        y,
        z,
        hw: Math.abs(Math.cos(yaw) * halfW),
        hh: h * 0.5,
        hd: Math.abs(Math.sin(yaw) * halfW),
        state: 0,
        flickerT: 0,
        deadUntil: 0,
        deadBox: null,
        hidden: false,
      });
    }
  }

  function hideQuad(slot, rec) {
    const arr = slot.posArr, o = rec.vertOffset;
    for (let k = 0; k < rec.nVerts; k += 3) {
      arr[o + k] = 0;
      arr[o + k + 1] = -9999;
      arr[o + k + 2] = 0;
    }
  }

  function showQuad(slot, rec) {
    const arr = slot.posArr, orig = slot.origPos, o = rec.vertOffset;
    for (let k = 0; k < rec.nVerts; k++) {
      arr[o + k] = orig[o + k];
    }
  }

  // --- Mesh 0: Atlas 8×4 (768×768) para variantes 0..10 y 12..31 ---
  let atlasCv = null;
  let atlasCtx = null;
  let atlasTex = null;
  let atlasMat = null;
  let atlasMesh = null;

  if (atlasList.length) {
    atlasCv = document.createElement('canvas');
    atlasCv.width = ATLAS_W;
    atlasCv.height = ATLAS_H;
    atlasCtx = atlasCv.getContext('2d');
    atlasCtx.imageSmoothingEnabled = false;

    atlasTex = new THREE.CanvasTexture(atlasCv);
    atlasTex.magFilter = THREE.NearestFilter;
    atlasTex.minFilter = THREE.NearestFilter;
    atlasTex.generateMipmaps = false;
    atlasTex.colorSpace = THREE.NoColorSpace;

    atlasMat = new THREE.MeshBasicMaterial({
      map: atlasTex,
      transparent: true,
      opacity: 0,
      blending: THREE.NormalBlending,
      depthWrite: false,
      fog: true,
      side: THREE.FrontSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    const atlasGeo = buildMergedFacadeGeo(atlasList, true);
    registerMeshSlot(0, atlasList, atlasGeo);
    atlasMesh = new THREE.Mesh(atlasGeo, atlasMat);
    atlasMesh.userData.noMini = true;
    atlasMesh.userData.dyn = true;
    atlasMesh.visible = false;
    root.add(atlasMesh);
  }

  // --- Mesh 1: Canvas dedicado (96×192) para variante 11 (COMBO en directo) ---
  let comboCv = null;
  let comboCtx = null;
  let comboTex = null;
  let comboMat = null;
  let comboMesh = null;

  if (comboList.length) {
    comboCv = document.createElement('canvas');
    comboCv.width = HI_W;
    comboCv.height = HI_H;
    comboCtx = comboCv.getContext('2d');
    comboCtx.imageSmoothingEnabled = false;

    comboTex = new THREE.CanvasTexture(comboCv);
    comboTex.magFilter = THREE.NearestFilter;
    comboTex.minFilter = THREE.NearestFilter;
    comboTex.generateMipmaps = false;
    comboTex.colorSpace = THREE.NoColorSpace;

    comboMat = new THREE.MeshBasicMaterial({
      map: comboTex,
      transparent: true,
      opacity: 0,
      blending: THREE.NormalBlending,
      depthWrite: false,
      fog: true,
      side: THREE.FrontSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    const comboGeo = buildMergedFacadeGeo(comboList, false);
    registerMeshSlot(1, comboList, comboGeo);
    comboMesh = new THREE.Mesh(comboGeo, comboMat);
    comboMesh.userData.noMini = true;
    comboMesh.userData.dyn = true;
    comboMesh.visible = false;
    root.add(comboMesh);
  }

  let nightK = 0;
  let baseOp = 0;
  let atlasAcc = 0;
  let comboAcc = 0;
  let atlasCursor = 0;
  let clock = 0;
  let dirty = true;
  let lastComboMult = 0;

  function renderAtlasCell(v, t) {
    const drawFn = ATLAS_DRAWERS[v];
    if (!drawFn || !atlasCtx) return;
    drawFn(loCtx, t);

    const col = v % ATLAS_COLS;
    const row = (v / ATLAS_COLS) | 0;
    const dx = col * HI_W;
    const dy = row * HI_H;

    atlasCtx.imageSmoothingEnabled = false;
    atlasCtx.clearRect(dx, dy, HI_W, HI_H);
    atlasCtx.drawImage(loCv, dx, dy, HI_W, HI_H);
    atlasCtx.drawImage(louverMask, dx, dy);
  }

  function renderComboCell(t, comboMult, comboPts) {
    if (!comboCtx) return;
    drawVariant11(loCtx, t, comboMult, comboPts, fmt);
    comboCtx.imageSmoothingEnabled = false;
    comboCtx.clearRect(0, 0, HI_W, HI_H);
    comboCtx.drawImage(loCv, 0, 0, HI_W, HI_H);
    comboCtx.drawImage(louverMask, 0, 0);
    comboTex.needsUpdate = true;
  }

  function renderAllImmediate(t, comboMult, comboPts) {
    if (atlasMesh && usedAtlasVariants.length) {
      for (let i = 0; i < usedAtlasVariants.length; i++) {
        renderAtlasCell(usedAtlasVariants[i], t);
      }
      atlasTex.needsUpdate = true;
    }
    if (comboMesh) {
      renderComboCell(t, comboMult, comboPts);
    }
  }

  function setNight(k) {
    const prevVisible = nightK > 0.42;
    nightK = clamp(k || 0, 0, 1);
    const on = nightK > 0.42;

    if (!on) {
      baseOp = 0;
      if (atlasMesh) {
        atlasMat.opacity = 0;
        atlasMesh.visible = false;
      }
      if (comboMesh) {
        comboMat.opacity = 0;
        comboMesh.visible = false;
      }
      return;
    }

    // Encendido suave al empezar la Hora Azul (k > 0.42 → 0, Hora Azul 0.72 → ~0.64, Noche Neón 1.0 → 0.96)
    const u = clamp((nightK - 0.42) / 0.58, 0, 1);
    baseOp = 0.96 * (u * (1.45 - 0.45 * u));

    if (atlasMesh) {
      atlasMat.opacity = baseOp;
      atlasMesh.visible = true;
    }
    if (comboMesh) {
      comboMat.opacity = lastComboMult >= 3 ? Math.min(1, baseOp + 0.06) : baseOp;
      comboMesh.visible = true;
    }

    // Al entrar en la noche, dibujar las 12 celdas inmediatamente para que ninguna fachada aparezca vacía
    if (!prevVisible) {
      dirty = false;
      atlasAcc = 0;
      comboAcc = 0;
      renderAllImmediate(clock, lastComboMult, 0);
    }
  }

  function damageAt(R, isCollapse = false) {
    if (!R || R.length < 6) return;
    const m = 1.6;
    const rx0 = R[0] - m;
    const ry0 = R[1] - m;
    const rz0 = R[2] - m;
    const rx1 = R[3] + m;
    const ry1 = R[4] + m;
    const rz1 = R[5] + m;

    for (let i = 0; i < records.length; i++) {
      const rec = records[i];
      if (rec.state !== 0) continue;
      if (
        rec.x + rec.hw < rx0 || rec.x - rec.hw > rx1 ||
        rec.y + rec.hh < ry0 || rec.y - rec.hh > ry1 ||
        rec.z + rec.hd < rz0 || rec.z - rec.hd > rz1
      ) continue;
      if (isCollapse || R[4] > rec.y - rec.hh * 0.5) {
        rec.state = 1;
        rec.flickerT = 0.28;
        rec.deadBox = [R[0], R[1], R[2], R[3], R[4], R[5]];
        flickerCount++;
      }
    }
  }

  function restoreAt(R) {
    if (!R || R.length < 6) return;
    const m = 2.0;
    const rx0 = R[0] - m;
    const ry0 = R[1] - m;
    const rz0 = R[2] - m;
    const rx1 = R[3] + m;
    const ry1 = R[4] + m;
    const rz1 = R[5] + m;
    let dirty0 = false;
    let dirty1 = false;

    for (let i = 0; i < records.length; i++) {
      const rec = records[i];
      if (rec.state === 0) continue;
      if (
        rec.x + rec.hw < rx0 || rec.x - rec.hw > rx1 ||
        rec.y + rec.hh < ry0 || rec.y - rec.hh > ry1 ||
        rec.z + rec.hd < rz0 || rec.z - rec.hd > rz1
      ) continue;
      if (rec.state === 1 && flickerCount > 0) flickerCount--;
      rec.state = 0;
      rec.flickerT = 0;
      rec.deadUntil = 0;
      rec.deadBox = null;
      rec.hidden = false;
      const slot = slots[rec.meshSlot];
      if (slot) {
        showQuad(slot, rec);
        if (rec.meshSlot === 0) dirty0 = true;
        else dirty1 = true;
      }
    }

    if (dirty0 && slots[0]) slots[0].posAttr.needsUpdate = true;
    if (dirty1 && slots[1]) slots[1].posAttr.needsUpdate = true;
  }

  function restoreAll() {
    let dirty0 = false;
    let dirty1 = false;

    for (let i = 0; i < records.length; i++) {
      const rec = records[i];
      if (rec.state === 0 && !rec.hidden) continue;
      rec.state = 0;
      rec.flickerT = 0;
      rec.deadUntil = 0;
      rec.deadBox = null;
      rec.hidden = false;
      const slot = slots[rec.meshSlot];
      if (slot) {
        showQuad(slot, rec);
        if (rec.meshSlot === 0) dirty0 = true;
        else dirty1 = true;
      }
    }

    flickerCount = 0;
    if (dirty0 && slots[0]) slots[0].posAttr.needsUpdate = true;
    if (dirty1 && slots[1]) slots[1].posAttr.needsUpdate = true;
  }

  // ---------- Capas sobre pantallas concretas (todas comparten el atlas, así que lo que es de UNA torre va encima) ----------
  //  · 'trick': al hacer un truco, la pantalla más cercana que te mira enseña su nombre y sus puntos
  //  · 'fire':  si pasas muy rápido delante del dragón o del fénix, echan fuego
  //  · 'show':  al entrar en un grupo (calle de los farolillos, galerías) destello y dragón que salta de pantalla en pantalla
  const OV_N = 6;
  const overlays = [];
  const ovLo = document.createElement('canvas');
  ovLo.width = LO_W;
  ovLo.height = LO_H;
  const ovLoCtx = ovLo.getContext('2d');
  ovLoCtx.imageSmoothingEnabled = false;
  for (let i = 0; i < OV_N; i++) {
    const cv = document.createElement('canvas');
    cv.width = HI_W;
    cv.height = HI_H;
    const c2 = cv.getContext('2d');
    c2.imageSmoothingEnabled = false;
    const tex = new THREE.CanvasTexture(cv);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.NoColorSpace;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, fog: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    mesh.visible = false;
    mesh.userData.noMini = true;
    mesh.userData.dyn = true;
    root.add(mesh);
    overlays.push({ cv, ctx: c2, tex, mat, mesh, rec: null, mode: null, t: 0, dur: 0, acc: 1, data: null });
  }
  const h01 = (a, b) => { const v = Math.sin(a * 91.7 + b * 37.3) * 43758.5453; return v - Math.floor(v); };
  const FIRE_VARIANTS = { 12: { kind: 'breath', ox: 10, oy: 24, ang: 1.15 }, 26: { kind: 'rise', ox: 24, oy: 58 } };   // dragón, fénix
  const groups = new Map();
  for (const rec of records) if (rec.show && rec.meshSlot === 0) { if (!groups.has(rec.show)) groups.set(rec.show, []); groups.get(rec.show).push(rec); }
  const groupBox = new Map();
  for (const [k, list] of groups) {
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    for (const r of list) { x0 = Math.min(x0, r.x); x1 = Math.max(x1, r.x); z0 = Math.min(z0, r.z); z1 = Math.max(z1, r.z); }
    groupBox.set(k, [x0 - 8, z0 - 8, x1 + 8, z1 + 8]);
  }
  let lastTrickN = null, showCd = 0, fireAcc = 0;
  const fireCd = new Map();

  function ovPlace(o, rec) {
    const [tx, ty] = rec.tiles;
    const nx = Math.sin(rec.yaw), nz = Math.cos(rec.yaw);
    o.mesh.position.set(rec.x + nx * 0.08, rec.y, rec.z + nz * 0.08);
    o.mesh.rotation.set(0, rec.yaw, 0);
    o.mesh.scale.set(rec.w / tx, rec.h / ty, 1);
  }

  function ovStart(rec, mode, dur, data, steal = false) {
    const o = overlays.find(q => q.rec === rec && q.mode)
      || overlays.find(q => !q.mode)
      || overlays.filter(q => steal || q.mode !== 'show').sort((a, b) => b.t - a.t)[0];
    if (!o) return null;
    o.rec = rec; o.mode = mode; o.t = 0; o.dur = dur; o.data = data; o.acc = 1;
    ovPlace(o, rec);
    o.mat.opacity = baseOp;
    o.mesh.visible = baseOp > 0;
    return o;
  }

  function ovStop(o) { o.mode = null; o.rec = null; o.mesh.visible = false; }

  // pantalla encendida que mira al jugador, la más cercana y mejor si está delante (hacia donde mira el coche)
  function nearestRec(S, R, test) {
    const hx = Math.sin(S.yaw || 0), hz = Math.cos(S.yaw || 0);
    let best = null, bs = 1e9;
    for (let i = 0; i < records.length; i++) {
      const r = records[i];
      if (r.state !== 0 || r.hidden || (test && !test(r))) continue;
      const dx = S.x - r.x, dz = S.z - r.z;
      if (Math.abs(dx) > R || Math.abs(dz) > R || Math.abs((S.y || 0) - r.y) > 70) continue;
      const d = Math.hypot(dx, dz);
      if (d >= R || dx * Math.sin(r.yaw) + dz * Math.cos(r.yaw) < 2) continue;
      const score = d * (1.6 - (-dx * hx - dz * hz) / (d || 1));
      if (score < bs) { best = r; bs = score; }
    }
    return best;
  }

  // nombre del truco en la fuente pixel 5×7 (sin tildes; palabras en líneas; grande si cabe)
  function trickData(ev) {
    const raw = String(tr(ev.name || '')).toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const words = raw.split('').map(ch => (PX5[ch] ? ch : ' ')).join('').split(/\s+/).filter(Boolean);
    let sc = words.length && words.length <= 5 && words.every(w => w.length <= 4) ? 2 : 1;
    const lines = [];
    if (sc === 2) lines.push(...words);
    else for (const w0 of words) {
      // las palabras de más de 7 letras se parten por su guion o por la mitad con guion
      const parts = [];
      let w = w0;
      while (w.length > 7) {
        const hy = w.indexOf('-');
        const cut = hy > 0 && hy < 7 ? hy + 1 : Math.min(6, Math.ceil(w.length / 2));
        parts.push(w.slice(0, cut) + (w[cut - 1] === '-' ? '' : '-'));
        w = w.slice(cut);
      }
      parts.push(w);
      parts.forEach((part, i) => {
        const last = lines[lines.length - 1];
        if (i === 0 && last && !last.endsWith('-') && last.length + 1 + part.length <= 7) lines[lines.length - 1] = last + ' ' + part; else lines.push(part);
      });
    }
    const pts = String(fmt(ev.pts || 0)).split('').filter(ch => PX5[ch]).join('');
    return { lines: lines.slice(0, 8), sc, pts };
  }

  function drawOvTrick(c, t, d, dur) {
    c.clearRect(0, 0, LO_W, LO_H);
    c.fillStyle = 'rgba(6, 8, 18, 0.92)';
    c.fillRect(0, 0, LO_W, LO_H);
    const col = ['#38e8ff', '#ff3bd4', '#ffd23a'][(t * 6 | 0) % 3];
    c.fillStyle = col;
    c.fillRect(1, 1, LO_W - 2, 2); c.fillRect(1, LO_H - 3, LO_W - 2, 2); c.fillRect(1, 1, 2, LO_H - 2); c.fillRect(LO_W - 3, 1, 2, LO_H - 2);
    const sc = d.sc, lh = 7 * sc + 2 * sc + 1;
    let y = Math.round((LO_H - (d.lines.length * lh + 12)) / 2);
    const pop = Math.min(1, t / 0.18);
    for (let i = 0; i < d.lines.length; i++) {
      if (pop < (i + 1) / d.lines.length && i > 0) break;
      drawPxText(c, d.lines[i], LO_W / 2, y + 3.5 * sc, sc, '#fff6d0', '#ff2a7a');
      y += lh;
    }
    if (t > 0.25) drawPxText(c, '+' + d.pts, LO_W / 2, y + 6, 1, '#ffea00', '#a04000');
    const k = t < 0.14 ? 1 - t / 0.14 : 0;
    if (k > 0) { c.fillStyle = `rgba(255, 255, 255, ${k.toFixed(3)})`; c.fillRect(0, 0, LO_W, LO_H); }
    if (t > dur - 0.3) { c.globalCompositeOperation = 'destination-out'; c.fillStyle = `rgba(0, 0, 0, ${((t - (dur - 0.3)) / 0.3).toFixed(3)})`; c.fillRect(0, 0, LO_W, LO_H); c.globalCompositeOperation = 'source-over'; }
  }

  function drawOvFire(c, t, d, dur) {
    c.clearRect(0, 0, LO_W, LO_H);
    const fade = clamp((dur - t) / 0.4, 0, 1);
    for (let i = 0; i < 160; i++) {
      const birth = h01(i, d.seed) * (dur - 0.6), age = t - birth;
      if (age < 0 || age > 0.7) continue;
      const k = age / 0.7, h2 = h01(i * 3.1, d.seed + 7);
      let x, y;
      if (d.kind === 'breath') { const a = d.ang + (h2 - 0.5) * (0.3 + k * 0.8), r = k * 64; x = d.ox + Math.cos(a) * r; y = d.oy + Math.sin(a) * r; }
      else { x = d.ox + (h2 - 0.5) * 34 * (0.3 + k); y = d.oy - k * 62; }
      const sz = Math.max(2, Math.round(2 + k * 4));
      c.globalAlpha = fade * (1 - k * 0.45);
      c.fillStyle = k < 0.18 ? '#fffbe0' : k < 0.42 ? '#ffea00' : k < 0.7 ? '#ff8800' : '#ff2a00';
      c.fillRect(Math.round(x - sz / 2), Math.round(y - sz / 2), sz, sz);
    }
    c.globalAlpha = 1;
  }

  // destello y dragón que cruza la pantalla (cada pantalla del grupo con su retraso, en el sentido de la marcha)
  function drawOvShow(c, t, d) {
    c.clearRect(0, 0, LO_W, LO_H);
    const u = t - d.delay;
    if (u < 0) return;
    if (u < 0.3) { c.fillStyle = `rgba(255, 246, 220, ${((1 - u / 0.3) * 0.55).toFixed(3)})`; c.fillRect(0, 0, LO_W, LO_H); }
    const k = (u - 0.12) / 1.3;
    if (k < 0 || k > 1) return;
    const hx = -12 + k * 76, yc = 48;
    const X = x => (d.dir > 0 ? x : LO_W - 1 - x);
    const yAt = x => yc + Math.sin(x * 0.16 - u * 7) * 16;
    for (let s2 = 15; s2 >= 0; s2--) {
      const x = hx - s2 * 3.6, y = yAt(x), r = s2 > 11 ? 2 : 3;   // la cola se afina
      if (x < -8 || x > LO_W + 8) continue;
      const px = Math.round(X(x) - r), py = Math.round(y - r);
      c.fillStyle = '#ff1e56'; c.fillRect(px, py, r * 2 + 1, r * 2 + 1);
      c.fillStyle = '#ffea00'; c.fillRect(px + 1, py + r * 2 - 1, r * 2 - 1, 2);
      if (s2 % 2 === 0) { c.fillStyle = '#ff6a00'; c.fillRect(px + 1, py - 2, r * 2 - 1, 2); }
    }
    const y = yAt(hx), px = Math.round(X(hx) - 4), py = Math.round(y - 4);
    c.fillStyle = '#ff6a00'; c.fillRect(px, py, 9, 9);
    c.fillStyle = '#ffea00'; c.fillRect(px + (d.dir > 0 ? 7 : -3), py + 4, 5, 3);
    c.fillStyle = '#ffea00'; c.fillRect(px + (d.dir > 0 ? 0 : 6), py - 3, 3, 3);
    c.fillStyle = '#00f0ff'; c.fillRect(px + (d.dir > 0 ? 5 : 2), py + 2, 2, 2);
  }

  function ovRender(o) {
    const c = ovLoCtx;
    if (o.mode === 'trick') drawOvTrick(c, o.t, o.data, o.dur);
    else if (o.mode === 'fire') drawOvFire(c, o.t, o.data, o.dur);
    else drawOvShow(c, o.t, o.data);
    o.ctx.clearRect(0, 0, HI_W, HI_H);
    o.ctx.drawImage(ovLo, 0, 0, HI_W, HI_H);
    o.ctx.globalCompositeOperation = 'source-atop';   // lamas solo sobre lo pintado: lo transparente deja ver la pantalla
    o.ctx.drawImage(louverMask, 0, 0);
    o.ctx.globalCompositeOperation = 'source-over';
    o.tex.needsUpdate = true;
  }

  function ovUpdate(dt, S, live) {
    const on = baseOp > 0;
    // nombre del truco (el contador se sigue aunque sea de día, para no enseñar uno viejo al anochecer)
    const ev = live && S ? S.trickEv : null;
    if (ev && ev.n !== lastTrickN) {
      if (lastTrickN !== null && on) { const rec = nearestRec(S, 70); if (rec) ovStart(rec, 'trick', 2.4, trickData(ev)); }
      lastTrickN = ev.n;
    } else if (!ev && lastTrickN === null && live) lastTrickN = -1;
    if (on && live && S) {
      const sp = Math.hypot(S.vx || 0, S.vz || 0);
      // fuego del dragón y del fénix al pasar muy rápido
      fireAcc += dt;
      if (fireAcc > 0.15) {
        fireAcc = 0;
        for (const [r, cd] of fireCd) if (cd < clock) fireCd.delete(r);
        if (sp > 30) {
          const rec = nearestRec(S, 55, r => !!FIRE_VARIANTS[r.variant] && !fireCd.has(r));
          if (rec) { fireCd.set(rec, clock + 5); ovStart(rec, 'fire', 1.7, { ...FIRE_VARIANTS[rec.variant], seed: clock % 97 }); }
        }
      }
      // espectáculo de calle al entrar en el grupo
      showCd -= dt;
      if (showCd <= 0 && sp > 6) {
        for (const [k, box] of groupBox) {
          if (S.x < box[0] || S.x > box[2] || S.z < box[1] || S.z > box[3]) continue;
          const list = groups.get(k).filter(r => r.state === 0 && !r.hidden), vx = S.vx / sp, vz = S.vz / sp;
          list.sort((a, b) => (a.x - S.x) * vx + (a.z - S.z) * vz - ((b.x - S.x) * vx + (b.z - S.z) * vz));
          list.slice(0, OV_N).forEach((r, i) => {
            const side = vx * Math.cos(r.yaw) - vz * Math.sin(r.yaw);
            ovStart(r, 'show', i * 0.5 + 1.6, { dir: side >= 0 ? 1 : -1, delay: i * 0.5 }, true);
          });
          showCd = 30;
          break;
        }
      }
    }
    for (const o of overlays) {
      if (!o.mode) continue;
      o.t += dt;
      if (o.t >= o.dur || !on || (o.rec && (o.rec.state !== 0 || o.rec.hidden))) { ovStop(o); continue; }
      o.mat.opacity = baseOp;
      o.mesh.visible = true;
      o.acc += dt;
      if (o.acc >= 0.033) { o.acc = 0; ovRender(o); }
    }
  }

  function update(dt, now, S, live) {
    const stepDt = dt > 0 && dt < 0.5 ? dt : 0.016;

    // Avanzar parpadeo eléctrico de fachadas dañadas incluso fuera de la noche para mantener sincronía
    if (flickerCount > 0) {
      let dirty0 = false;
      let dirty1 = false;
      for (let i = 0; i < records.length; i++) {
        const rec = records[i];
        if (rec.state !== 1) continue;
        rec.flickerT -= stepDt;
        const slot = slots[rec.meshSlot];
        if (!slot) continue;
        if (rec.flickerT <= 0) {
          rec.flickerT = 0;
          rec.state = 2;
          if (flickerCount > 0) flickerCount--;
          if (!rec.hidden) {
            hideQuad(slot, rec);
            rec.hidden = true;
            if (rec.meshSlot === 0) dirty0 = true;
            else dirty1 = true;
          }
        } else {
          const wantHidden = !(Math.sin(rec.flickerT * 65) > 0);
          if (wantHidden !== rec.hidden) {
            if (wantHidden) hideQuad(slot, rec);
            else showQuad(slot, rec);
            rec.hidden = wantHidden;
            if (rec.meshSlot === 0) dirty0 = true;
            else dirty1 = true;
          }
        }
      }
      if (dirty0 && slots[0]) slots[0].posAttr.needsUpdate = true;
      if (dirty1 && slots[1]) slots[1].posAttr.needsUpdate = true;
    }

    ovUpdate(stepDt, S, live);
    if (nightK <= 0.42) return;

    clock += stepDt;
    const t = typeof now === 'number' && Number.isFinite(now) ? now : clock;

    const inCombo = !!(live && S && S.combo && S.combo.mult >= 3);
    const comboMult = inCombo ? S.combo.mult : 0;
    const comboPts = inCombo ? (S.combo.pts || 0) * comboMult : 0;
    const comboChanged = comboMult !== lastComboMult;

    if (dirty) {
      dirty = false;
      atlasAcc = 0;
      comboAcc = 0;
      lastComboMult = comboMult;
      renderAllImmediate(t, comboMult, comboPts);
      if (comboMesh && baseOp > 0) {
        comboMat.opacity = comboMult >= 3 ? Math.min(1, baseOp + 0.06) : baseOp;
      }
      return;
    }

    // Redibujado escalonado del Atlas (hasta 10 celdas cada 0.06 s en round-robin → ~5 FPS por programa con los 31 en uso)
    if (atlasMesh && usedAtlasVariants.length) {
      atlasAcc += stepDt;
      if (atlasAcc >= 0.06) {
        atlasAcc = 0;
        const count = Math.min(10, Math.max(4, Math.ceil(usedAtlasVariants.length / 3)), usedAtlasVariants.length);
        for (let i = 0; i < count; i++) {
          const v = usedAtlasVariants[atlasCursor % usedAtlasVariants.length];
          atlasCursor = (atlasCursor + 1) % usedAtlasVariants.length;
          renderAtlasCell(v, t);
        }
        atlasTex.needsUpdate = true;
      }
    }

    // Variante 11: redibujado inmediato al cambiar combo o cada 0.12 s (0.09 s en erupción)
    if (comboMesh) {
      comboAcc += stepDt;
      const interval = comboMult >= 3 ? 0.09 : 0.12;
      if (comboChanged || comboAcc >= interval) {
        comboAcc = 0;
        lastComboMult = comboMult;
        renderComboCell(t, comboMult, comboPts);
      }
      if (baseOp > 0) {
        comboMat.opacity = comboMult >= 3
          ? Math.min(1, baseOp + 0.03 + 0.05 * (Math.sin(t * 14) * 0.5 + 0.5))
          : baseOp;
      }
    } else if (comboChanged) {
      lastComboMult = comboMult;
    }
  }

  return { update, setNight, damageAt, restoreAt, restoreAll, get overlays() { return overlays; }, get groups() { return groups; } };
}
