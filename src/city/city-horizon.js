// Drift Flip · Horizonte Metropolitano Exterior y Skyline Chongqing en 3 Profundidades.
// Módulo 100% determinista (sin Math.random global), sin colisiones, fuera de la ciudad jugable y del océano sur,
// empaquetado en exactamente 3 InstancedMesh (sólidos + ventanas nocturnas + acentos neón) = 3 draw calls totales.
import * as THREE from 'three';
import { skinMat } from '../render/floor.js';
import { glassMat } from '../render/glass.js';
import { NORTH_LIMIT } from './city-grid.js';
import { instancedZones } from '../core/boxes.js';
import { seeded } from '../core/math.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = t => {
  const k = clamp(t, 0, 1);
  return k * k * (3 - 2 * k);
};
const shade = (hex, k) => {
  const r = clamp(Math.round(((hex >> 16) & 255) * k), 0, 255);
  const g = clamp(Math.round(((hex >> 8) & 255) * k), 0, 255);
  const b = clamp(Math.round((hex & 255) * k), 0, 255);
  return (r << 16) | (g << 8) | b;
};

// Paletas arquitectónicas diurnas y nocturnas
const DAY_MODERN = [0xc4d0dc, 0xd2cec4, 0xbcc6d2, 0xbcd0d4, 0xd8d6d0, 0xb2c2d4];
const DAY_PODIUM = [0x3c4452, 0x464f5e, 0x4e5664, 0x363e4a];
const DAY_GLASS = [0x90aec8, 0x7e9eb8, 0xa2bdd4, 0x86a6c0, 0x6f8ea8];
const DAY_BELT2 = [0xbac8d8, 0xc8ced6, 0xaec0d4, 0xc2ccd6, 0xb2c4d0, 0xd0cec8];
const DAY_BELT3 = [0xb0c0d4, 0xa4b6cc, 0xbeccd8, 0x9cb0c8, 0xc4ceda];
const DAY_IND = [0x8e96a2, 0xb06c58, 0xd0c6b4, 0x9ea4ae, 0xc0b8a8];
const DAY_PORT_CONT = [0xb8463c, 0x346494, 0xd49a38, 0x2e7d78, 0x5c6878];
const TREE_LEAF = [0x467e4e, 0x548e56, 0x3d7046, 0x5d945c];
const NEON_COLS = [0x38e8ff, 0xff3a88, 0xffcc48, 0x62f0ff];

export function createCityHorizon({
  world,
  BOX = new THREE.BoxGeometry(1, 1, 1),
  grad = null,
  WORLD = 272,
  SOUTH_LIMIT = 282,
}) {
  const rng = seeded(202699);
  const _savedRandom = Math.random;
  Math.random = rng;
  try {
  const rand = (a = 0, b = 1) => a + rng() * (b - a);
  const pick = arr => arr[(rng() * arr.length) | 0];
  const pickWinCol = () => {
    const u = rng();
    if (u < 0.38) return 0xffe29c; // tungsteno cálido
    if (u < 0.66) return 0xfff0cc; // crema suave
    if (u < 0.88) return 0xa8e8ff; // oficina cian frío
    return 0xffb86c;               // ámbar cálido ocasional
  };

  const group = new THREE.Group();
  group.userData.dyn = true;
  group.userData.noMini = true;
  if (world) world.add(group);

  // Límites estrictos de exclusión
  const PLAY_X = Math.max(275.2, WORLD + 3.2);
  const PLAY_N = Math.max(275.2, WORLD + 3.2);
  const PLAY_S = Math.max(282.0, SOUTH_LIMIT);
  const OCEAN_GROUND_Z = -279.8; // nunca z < -280
  const OCEAN_BLDG_Z = -274.5;   // edificios nunca al sur de z = -275
  const OUTER = 920;

  // Corredores de viaducto elevado, skyways exteriores y enlaces multinivel (city-vistas.js)
  const VIADUCT_C = 304;
  const VIADUCT_HALF = 13.5;
  const SKYWAY_C = 464;
  const SKYWAY_HALF = 13.5;
  const TALL_THRESH = 3.6;
  const MAIN_INTERCHANGES = [
    [-VIADUCT_C, VIADUCT_C],
    [VIADUCT_C, VIADUCT_C],
  ];
  const MAIN_INTERCHANGE_R = 82;
  const OUTER_INTERCHANGES = [
    [-SKYWAY_C, SKYWAY_C],
    [SKYWAY_C, SKYWAY_C],
    [-VIADUCT_C, SKYWAY_C],
    [VIADUCT_C, SKYWAY_C],
    [-SKYWAY_C, VIADUCT_C],
    [SKYWAY_C, VIADUCT_C],
  ];
  const OUTER_INTERCHANGE_R = 54;

  // Almacenamiento plano de instancias: [x, y, z, w, h, d, ry, col]
  const solids = [];
  const wins = [];
  const neons = [];
  const skyBeacons = [];

  function overlapsRange(a0, a1, b0, b1) {
    return a1 > b0 && a0 < b1;
  }

  function isValidBox(x, y, z, w, h, d, ry, isGround) {
    if (
      !Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z) ||
      !Number.isFinite(w) || !Number.isFinite(h) || !Number.isFinite(d) ||
      !Number.isFinite(ry) || w <= 0.01 || h <= 0.01 || d <= 0.01
    ) {
      return false;
    }
    const ca = Math.abs(Math.cos(ry));
    const sa = Math.abs(Math.sin(ry));
    const hw = (w * ca + d * sa) * 0.5;
    const hd = (w * sa + d * ca) * 0.5;
    const x0 = x - hw, x1 = x + hw;
    const z0 = z - hd, z1 = z + hd;

    // 1. Nunca invadir la ciudad jugable [-275..275] x [-282..275]
    if (overlapsRange(x0, x1, -PLAY_X, PLAY_X) && overlapsRange(z0, z1, -PLAY_S, PLAY_N)) {
      return false;
    }
    // 2. Nunca invadir el océano sur
    if (z0 < (isGround ? OCEAN_GROUND_Z : OCEAN_BLDG_Z)) {
      return false;
    }
    // 3. Nunca colocar geometría alta (h > 3.6 o cima > 3.8) dentro de viaductos, skyways,
    //    enlaces multinivel ni curvas de aproximación a puentes (losas/asfalto isGround siguen libres).
    const isTall = !isGround && (h > TALL_THRESH || (y + h * 0.5) > 3.8);
    if (isTall) {
      // 3a. Corredores primarios de autopista elevada (±304, semiancho 13.5 m)
      if (
        overlapsRange(x0, x1, -VIADUCT_C - VIADUCT_HALF, -VIADUCT_C + VIADUCT_HALF) ||
        overlapsRange(x0, x1, VIADUCT_C - VIADUCT_HALF, VIADUCT_C + VIADUCT_HALF) ||
        overlapsRange(z0, z1, VIADUCT_C - VIADUCT_HALF, VIADUCT_C + VIADUCT_HALF)
      ) {
        return false;
      }

      // 3b. Corredores secundarios de skyways exteriores de gran altura (±464, semiancho 13.5 m)
      if (
        (overlapsRange(z0, z1, SKYWAY_C - SKYWAY_HALF, SKYWAY_C + SKYWAY_HALF) && overlapsRange(x0, x1, -640, 640)) ||
        (overlapsRange(x0, x1, -SKYWAY_C - SKYWAY_HALF, -SKYWAY_C + SKYWAY_HALF) && overlapsRange(z0, z1, -160, 540)) ||
        (overlapsRange(x0, x1, SKYWAY_C - SKYWAY_HALF, SKYWAY_C + SKYWAY_HALF) && overlapsRange(z0, z1, -160, 540))
      ) {
        return false;
      }

      // 3c. Los 2 enlaces multinivel estilo Huangjuewan en (-304, 304) y (+304, 304), radio libre 82 m
      for (let k = 0; k < MAIN_INTERCHANGES.length; k++) {
        const ix = MAIN_INTERCHANGES[k][0];
        const iz = MAIN_INTERCHANGES[k][1];
        const dx = Math.max(0, Math.abs(x - ix) - hw);
        const dz = Math.max(0, Math.abs(z - iz) - hd);
        if (Math.hypot(dx, dz) < MAIN_INTERCHANGE_R) {
          return false;
        }
      }

      // 3d. Enlaces de skyway exterior en (±464, 464), (±304, 464) y (±464, 304), radio libre 54 m
      for (let k = 0; k < OUTER_INTERCHANGES.length; k++) {
        const ix = OUTER_INTERCHANGES[k][0];
        const iz = OUTER_INTERCHANGES[k][1];
        const dx = Math.max(0, Math.abs(x - ix) - hw);
        const dz = Math.max(0, Math.abs(z - iz) - hd);
        if (Math.hypot(dx, dz) < OUTER_INTERCHANGE_R) {
          return false;
        }
      }

      // 3d-bis. Franja de ramales curvos conectores entre (±304, 304) y el skyway exterior z = 464
      if (
        overlapsRange(z0, z1, 355, 455) &&
        (overlapsRange(x0, x1, 315, 435) || overlapsRange(x0, x1, -435, -315))
      ) {
        return false;
      }

      // 3e. Zonas de curva de aproximación de los puentes sur
      if (
        overlapsRange(z0, z1, -282, -240) &&
        (overlapsRange(x0, x1, 286, 365) || overlapsRange(x0, x1, -365, -286))
      ) {
        return false;
      }
    }
    return true;
  }

  // detrás del barrio Hongyadong (esquina x < 0, z > 0) el horizonte toma su estilo: cuerpos negros, bandas rojas y oro, neón rojo
  // (solo cambia el color, no el azar: el resto del horizonte sigue idéntico)
  const CN_BODY = [0x26282f, 0x2c2e36, 0x31333c], CN_BAND = [0xc8323a, 0xe8b23c, 0x8c8c94];
  const inCN = (x, z) => x < -150 && z > 150 && Math.hypot(x + 250, z - 250) < 360;
  const lum = c => ((c >> 16) & 255) * .3 + ((c >> 8) & 255) * .59 + (c & 255) * .11;
  const cnTint = (x, y, z, h, col) => {
    const k = Math.abs(Math.round(x * 3.1 + z * 1.7 + y * .7)) % 3;
    if (h <= 1.8 && y > 4) return CN_BAND[k];
    return lum(col) > 120 ? CN_BODY[k] : col;
  };
  function addSolid(x, y, z, w, h, d, col, ry = 0, isGround = false) {
    if (!isValidBox(x, y, z, w, h, d, ry, isGround)) return false;
    if (!isGround && y > 1 && inCN(x, z)) col = cnTint(x, y, z, h, col);
    solids.push(x, y, z, w, h, d, ry, col);
    return true;
  }

  function addWin(x, y, z, w, h, d, col, ry = 0) {
    if (!isValidBox(x, y, z, w, h, d, ry, false)) return false;
    wins.push(x, y, z, w, h, d, ry, col);
    return true;
  }

  function addNeon(x, y, z, w, h, d, col, ry = 0) {
    if (!isValidBox(x, y, z, w, h, d, ry, false)) return false;
    if (inCN(x, z)) col = Math.abs(Math.round(x + z)) % 3 ? 0xff3b30 : 0xffbe38;
    neons.push(x, y, z, w, h, d, ry, col);
    return true;
  }

  // ==================== ITEM 7: PLATAFORMAS URBANAS Y CUADRÍCULA DE 80 m ====================
  // 3 losas base sin solape que cubren el plano exterior hasta ±920 m (oculta el damero claro del suelo)
  {
    const slabCol = 0x303642;
    // Norte: x ∈ [-920..920], z ∈ [275.4..920]
    const nZ0 = PLAY_N + 0.2, nZ1 = OUTER;
    addSolid(0, 0.04, (nZ0 + nZ1) * 0.5, OUTER * 2, 0.04, nZ1 - nZ0, slabCol, 0, true);
    // Oeste: x ∈ [-920..-275.4], z ∈ [-279.6..275.4]
    const wX0 = -OUTER, wX1 = -PLAY_X - 0.2;
    const sZ0 = -279.6, sZ1 = nZ0;
    addSolid((wX0 + wX1) * 0.5, 0.04, (sZ0 + sZ1) * 0.5, wX1 - wX0, 0.04, sZ1 - sZ0, slabCol, 0, true);
    // Este: x ∈ [275.4..920], z ∈ [-279.6..275.4]
    const eX0 = PLAY_X + 0.2, eX1 = OUTER;
    addSolid((eX0 + eX1) * 0.5, 0.04, (sZ0 + sZ1) * 0.5, eX1 - eX0, 0.04, sZ1 - sZ0, slabCol, 0, true);

    // Muro/malecon costero sur limpio en el borde oeste y este junto al mar
    const seaCol = 0x626c7a;
    addSolid((wX0 + wX1) * 0.5, 0.34, -278.7, wX1 - wX0, 0.64, 1.6, seaCol, 0, true);
    addSolid((eX0 + eX1) * 0.5, 0.34, -278.7, eX1 - eX0, 0.64, 1.6, seaCol, 0, true);
  }

  // Avenidas ortogonales continuando exactamente la cuadrícula de 80 m (±40, ±120, ±200, ±280, ..., ±680)
  {
    const roadCol = 0x242832;
    const walkCol = 0x525a68;
    const roadY = 0.075, roadH = 0.03;
    const walkY = 0.125, walkH = 0.07;
    const roadW = 18;
    const walkW = 2.8;
    const spanMax = 885;
    const sMin = -278.0;
    const nEdge = PLAY_N + 0.4;
    const xEdge = PLAY_X + 0.4;

    const addNSRoad = (cx, z0, z1, rw = roadW, withWalks = true) => {
      const len = z1 - z0;
      if (len < 4) return;
      const cz = (z0 + z1) * 0.5;
      addSolid(cx, roadY, cz, rw, roadH, len, roadCol, 0, true);
      if (withWalks) {
        const off = rw * 0.5 + walkW * 0.5;
        addSolid(cx - off, walkY, cz, walkW, walkH, len, walkCol, 0, true);
        addSolid(cx + off, walkY, cz, walkW, walkH, len, walkCol, 0, true);
      }
    };
    const addEWRoad = (cz, x0, x1, rw = roadW, withWalks = true) => {
      const len = x1 - x0;
      if (len < 4) return;
      const cx = (x0 + x1) * 0.5;
      addSolid(cx, roadY, cz, len, roadH, rw, roadCol, 0, true);
      if (withWalks) {
        const off = rw * 0.5 + walkW * 0.5;
        addSolid(cx, walkY, cz - off, len, walkH, walkW, walkCol, 0, true);
        addSolid(cx, walkY, cz + off, len, walkH, walkW, walkCol, 0, true);
      }
    };

    // Calles N-S exteriores completas (±360..±680)
    for (const sx of [-680, -600, -520, -440, -360, 360, 440, 520, 600, 680]) {
      addNSRoad(sx, sMin, spanMax);
    }
    // Calles N-S que salen de la ciudad hacia el norte (±40, ±120, ±200)
    for (const sx of [-200, -120, -40, 40, 120, 200]) {
      addNSRoad(sx, nEdge, spanMax);
    }
    // Bulevares perimetrales junto a ±280 (encajados estrictamente fuera de ±275.4)
    addNSRoad(-283.5, sMin, spanMax, 13.5, false);
    addNSRoad(283.5, sMin, spanMax, 13.5, false);
    addEWRoad(283.5, -spanMax, spanMax, 13.5, false);

    // Calzada sombreada bajo los corredores de viaducto elevado (±304 y z = +304)
    addNSRoad(-VIADUCT_C, sMin, spanMax, 19.0, false);
    addNSRoad(VIADUCT_C, sMin, spanMax, 19.0, false);
    addEWRoad(VIADUCT_C, -spanMax, spanMax, 19.0, false);
    // Mediana gris clara bajo los viaductos
    addSolid(-VIADUCT_C, 0.11, (sMin + spanMax) * 0.5, 1.4, 0.06, spanMax - sMin, 0x687282, 0, true);
    addSolid(VIADUCT_C, 0.11, (sMin + spanMax) * 0.5, 1.4, 0.06, spanMax - sMin, 0x687282, 0, true);
    addSolid(0, 0.11, VIADUCT_C, spanMax * 2, 0.06, 1.4, 0x687282, 0, true);

    // Calles E-W exteriores norte (360..680)
    for (const sz of [360, 440, 520, 600, 680]) {
      addEWRoad(sz, -spanMax, spanMax);
    }
    // Calles E-W que salen hacia Oeste y Este (-200..200)
    for (const sz of [-200, -120, -40, 40, 120, 200]) {
      addEWRoad(sz, -spanMax, -xEdge);
      addEWRoad(sz, xEdge, spanMax);
    }

    // Parches de parque/ladera verde en flancos exteriores (r > 520, estilo ciudad montañosa Chongqing)
    const hillCols = [0x4b7854, 0x3f6b49, 0x54845a, 0x375f42];
    const parkPads = [
      // Flanco oeste lejano
      [-760, -120, 96, 120], [-820, 140, 110, 150], [-800, 420, 120, 140], [-740, 680, 150, 140],
      // Flanco norte lejano
      [-480, 825, 180, 110], [-180, 840, 210, 105], [160, 845, 220, 105], [490, 825, 190, 110],
      // Flanco este lejano
      [740, 680, 150, 140], [800, 420, 120, 140], [820, 140, 110, 150], [760, -120, 96, 120],
    ];
    for (const [px, pz, pw, pd] of parkPads) {
      addSolid(px, 0.11, pz, pw, 0.12, pd, hillCols[0], 0, true);
      // Colinas escalonadas suaves detrás del skyline lejano (fuera de corredores de viaducto)
      const layers = 2 + ((rng() * 2) | 0);
      for (let l = 0; l < layers; l++) {
        const s = 0.78 - l * 0.22;
        const lh = 4.5 + l * 6.5 + rand(0, 4.5);
        const ox = rand(-pw * 0.12, pw * 0.12);
        const oz = rand(-pd * 0.12, pd * 0.12);
        addSolid(px + ox, lh * 0.5, pz + oz, pw * s, lh, pd * s, hillCols[(l + 1) % hillCols.length]);
      }
    }
  }

  // ==================== AUXILIARES ARQUITECTÓNICOS Y NOCTURNOS ====================
  function addTree(x, z, sc = 1) {
    const th = 2.0 * sc;
    const cw = 3.1 * sc;
    const ch = 2.6 * sc;
    addSolid(x, th * 0.5, z, 0.65 * sc, th, 0.65 * sc, 0x5a4434);
    addSolid(x, th + ch * 0.45, z, cw, ch, cw, pick(TREE_LEAF));
  }

  // Ventanas nocturnas realistas: parches por planta en caras visibles hacia la ciudad + laterales
  function addFacadeWindows(x, z, w, d, yStart, yEnd, opts = {}) {
    const {
      floorStep = 4.2,
      litProb = 0.52,
      belt = 1,
      allFaces = false,
      warmBias = false,
    } = opts;
    if (yEnd - yStart < 3.0) return;

    // Determinar las 2 caras más visibles desde la ciudad (el jugador está cerca de (0, 0))
    const faces = [];
    if (allFaces) {
      faces.push('N', 'S', 'E', 'W');
    } else {
      if (z > 40) faces.push('S');
      else if (z < -40) faces.push('N');
      else faces.push(z >= 0 ? 'S' : 'N');

      if (x > 40) faces.push('W');
      else if (x < -40) faces.push('E');
      else faces.push(x >= 0 ? 'W' : 'E');

      // En Cinturón 1 cercano añadir una tercera cara ocasional en edificios esquina
      if (belt === 1 && faces.length === 2 && rng() < 0.45) {
        if (Math.abs(x) > Math.abs(z)) faces.push(z >= 0 ? 'N' : 'S');
        else faces.push(x >= 0 ? 'E' : 'W');
      }
    }

    const eps = 0.2;
    const pickCol = () => {
      if (warmBias && rng() < 0.72) return rng() < 0.55 ? 0xffe29c : 0xfff0cc;
      return pickWinCol();
    };

    for (const f of faces) {
      const horizX = f === 'N' || f === 'S';
      const span = horizX ? w : d;
      if (span < 6) continue;
      const sign = (f === 'N' || f === 'E') ? 1 : -1;
      const usable = span - 2.2;

      for (let y = yStart + rand(0.6, 2.2); y < yEnd - 1.8; y += floorStep + rand(-0.35, 0.65)) {
        if (rng() > litProb) continue;
        // 1 o 2 segmentos parciales de ventana por planta (nunca franjas idénticas de lado a lado)
        const segs = usable > 16 && rng() < 0.34 ? 2 : 1;
        const winH = rng() < 0.16 ? rand(2.8, 4.1) : rand(1.5, 2.4);

        for (let s = 0; s < segs; s++) {
          let segW, off;
          if (segs === 2) {
            const half = usable * 0.46;
            segW = half * rand(0.45, 0.88);
            const slotCenter = (s === 0 ? -0.26 : 0.26) * usable;
            off = slotCenter + rand(-half * 0.12, half * 0.12);
          } else {
            segW = usable * rand(0.26, 0.68);
            const maxOff = Math.max(0, (usable - segW) * 0.5);
            off = rand(-maxOff, maxOff);
          }
          const col = pickCol();
          if (horizX) {
            addWin(x + off, y, z + sign * (d * 0.5 + eps), segW, winH, 0.24, col);
          } else {
            addWin(x + sign * (w * 0.5 + eps), y, z + off, 0.24, winH, segW, col);
          }
        }
      }
    }
  }

  // Aletas verticales neón Chongqing en las 2 esquinas orientadas hacia la ciudad
  function addCornerNeonFins(x, z, w, d, y0, y1, col, thickness = 0.72) {
    const h = y1 - y0;
    if (h < 10) return;
    const yc = (y0 + y1) * 0.5;
    const sx = x >= 0 ? -1 : 1; // hacia x=0
    const sz = z >= 0 ? -1 : 1; // hacia z=0
    const ox = w * 0.5 + thickness * 0.35;
    const oz = d * 0.5 + thickness * 0.35;

    // Esquina principal mirando a la ciudad + esquina adyacente principal
    addNeon(x + sx * ox, yc, z + sz * oz, thickness, h, thickness, col);
    if (Math.abs(x) > Math.abs(z)) {
      addNeon(x + sx * ox, yc, z - sz * oz, thickness, h * rand(0.75, 1.0), thickness, col);
    } else {
      addNeon(x - sx * ox, yc, z + sz * oz, thickness, h * rand(0.75, 1.0), thickness, col);
    }
  }

  // Banda luminosa de coronación y/o cartel azotea estilo Chongqing
  function addCrownNeon(x, z, w, d, yTop, col, billboard = false) {
    const bandH = rand(0.75, 1.35);
    const sx = x >= 0 ? -1 : 1;
    const sz = z >= 0 ? -1 : 1;
    // Dos caras visibles de la cornisa superior
    addNeon(x, yTop, z + sz * (d * 0.5 + 0.22), w + 0.5, bandH, 0.32, col);
    addNeon(x + sx * (w * 0.5 + 0.22), yTop, z, 0.32, bandH, d + 0.5, col);

    if (billboard && Math.max(w, d) >= 14) {
      const bCol = pick(NEON_COLS);
      const bh = rand(2.8, 5.2);
      if (Math.abs(z) >= Math.abs(x)) {
        const bw = clamp(w * rand(0.45, 0.72), 6, 16);
        addNeon(x + rand(-w * 0.1, w * 0.1), yTop + bh * 0.5 + 0.8, z + sz * (d * 0.32), bw, bh, 0.6, bCol);
      } else {
        const bd = clamp(d * rand(0.45, 0.72), 6, 16);
        addNeon(x + sx * (w * 0.32), yTop + bh * 0.5 + 0.8, z + rand(-d * 0.1, d * 0.1), 0.6, bh, bd, bCol);
      }
    }
  }

  // ==================== CONSTRUCTORES POR CINTURÓN Y DISTRITO ====================

  // Cinturón 1 · NE Polígono Industrial (almacenes, naves, silos)
  function buildIndustrialBlock(x0, x1, z0, z1) {
    const bw = x1 - x0, bd = z1 - z0;
    const cx = (x0 + x1) * 0.5, cz = (z0 + z1) * 0.5;
    addSolid(cx, 0.13, cz, bw + 1.2, 0.08, bd + 1.2, 0x484f5c, 0, true);

    const cols = bw > 38 ? 2 : 1;
    const rows = bd > 38 ? 2 : 1;
    const cw = bw / cols, cd = bd / rows;

    for (let ix = 0; ix < cols; ix++) {
      for (let iz = 0; iz < rows; iz++) {
        const px = x0 + (ix + 0.5) * cw;
        const pz = z0 + (iz + 0.5) * cd;
        const roll = rng();

        if (roll < 0.26) {
          // Grupo de silos industriales + nave auxiliar baja
          const baseH = rand(5, 8);
          addSolid(px, baseH * 0.5, pz, cw * 0.78, baseH, cd * 0.72, 0x5c6470);
          const nSilos = cw > 24 ? 3 : 2;
          const siloW = clamp(cw * 0.24, 5.2, 7.8);
          for (let k = 0; k < nSilos; k++) {
            const sx = px + (k - (nSilos - 1) * 0.5) * (siloW + 1.8);
            const sh = rand(18, 29);
            const scol = k % 2 ? 0xc8ced6 : 0x9ea6b2;
            if (addSolid(sx, sh * 0.5, pz, siloW, sh, siloW, scol)) {
              addSolid(sx, sh - 2.2, pz, siloW + 0.5, 0.9, siloW + 0.5, 0x4a5260);
              addSolid(sx, sh + 0.6, pz, siloW * 0.72, 1.2, siloW * 0.72, 0x707886);
            }
          }
          if (rng() < 0.45) {
            const stackH = rand(26, 36);
            addSolid(px + cw * 0.28, stackH * 0.5, pz - cd * 0.24, 2.2, stackH, 2.2, 0x7e8692);
            addSolid(px + cw * 0.28, stackH - 1.5, pz - cd * 0.24, 2.5, 1.4, 2.5, 0xc8523e);
          }
        } else {
          // Nave industrial / fábrica con cubierta oscura y lucernarios
          const w = cw * rand(0.74, 0.88);
          const d = cd * rand(0.74, 0.88);
          const h = rand(12, 21);
          const bodyCol = pick(DAY_IND);
          if (!addSolid(px, h * 0.5, pz, w, h, d, bodyCol)) continue;
          addSolid(px, 1.5, pz, w + 0.4, 3.0, d + 0.4, 0x444c58);
          addSolid(px, h + 0.55, pz, w + 0.6, 1.1, d + 0.6, 0x4e5664);
          // Dientes de sierra / lucernarios en techo
          const nRibs = d > 20 ? 3 : 2;
          for (let r = 0; r < nRibs; r++) {
            const rz = pz + (r - (nRibs - 1) * 0.5) * (d / (nRibs + 0.4));
            addSolid(px, h + 1.8, rz, w * 0.78, 1.6, 2.4, 0x7a8a9c);
          }
          addFacadeWindows(px, pz, w, d, h * 0.45, h - 1.5, {
            floorStep: 5.5, litProb: 0.34, belt: 1, warmBias: true,
          });
        }
      }
    }
  }

  // Cinturón 1 · SW/SE Puerto Costero (depósitos logísticos y pilas de contenedores)
  function buildPortDepotBlock(x0, x1, z0, z1) {
    const bw = x1 - x0, bd = z1 - z0;
    const cx = (x0 + x1) * 0.5, cz = (z0 + z1) * 0.5;
    addSolid(cx, 0.13, cz, bw + 1.2, 0.08, bd + 1.2, 0x565e6c, 0, true);

    // Mitad sur: patios de contenedores apilados; mitad norte: nave logística / oficinas portuarias
    const splitZ = z0 + bd * 0.46;
    // Nave logística o edificio portuario en mitad norte
    const nw = bw * rand(0.76, 0.88);
    const nd = (z1 - splitZ) * rand(0.74, 0.88);
    const nh = rand(14, 28);
    const nz = (splitZ + z1) * 0.5;
    if (addSolid(cx, nh * 0.5, nz, nw, nh, nd, pick([0xb6c0cc, 0x9aa4b2, 0xc8ccd2]))) {
      addSolid(cx, nh + 0.5, nz, nw + 0.6, 1.0, nd + 0.6, pick([0x324b6e, 0xa8523e, 0x485464]));
      addFacadeWindows(cx, nz, nw, nd, 5, nh - 1.5, { floorStep: 4.5, litProb: 0.42, belt: 1 });
    }

    // Contenedores apilados en la franja cercana al muelle
    const nStacks = bw > 38 ? 3 : 2;
    const sw = (bw - 4) / nStacks;
    for (let k = 0; k < nStacks; k++) {
      const sx = x0 + 2 + (k + 0.5) * sw;
      const sz = (z0 + splitZ) * 0.5 + rand(-2, 2);
      const tiers = 2 + ((rng() * 2) | 0);
      for (let t = 0; t < tiers; t++) {
        addSolid(sx, 1.45 + t * 2.95, sz, sw * 0.78, 2.85, rand(10, 14), pick(DAY_PORT_CONT));
      }
    }
  }

  // Cinturón 1 · Extensión urbana moderna Chongqing (media altura 12..44 m)
  function buildDowntownMidriseBlock(x0, x1, z0, z1, isEdgeStrip) {
    const bw = x1 - x0, bd = z1 - z0;
    const cx = (x0 + x1) * 0.5, cz = (z0 + z1) * 0.5;
    // Acera elevada de manzana
    addSolid(cx, 0.13, cz, bw + 1.4, 0.08, bd + 1.4, 0x5c6472, 0, true);

    const cols = bw > 38 ? 2 : 1;
    const rows = bd > 38 ? 2 : 1;
    const cw = bw / cols, cd = bd / rows;

    for (let ix = 0; ix < cols; ix++) {
      for (let iz = 0; iz < rows; iz++) {
        const px = x0 + (ix + 0.5) * cw + rand(-1.2, 1.2);
        const pz = z0 + (iz + 0.5) * cd + rand(-1.2, 1.2);
        const w = clamp(cw * rand(0.66, 0.84), 12, cw - 3);
        const d = clamp(cd * rand(0.66, 0.84), 12, cd - 3);
        const h = isEdgeStrip ? rand(14, 34) : rand(18, 44);

        const bodyCol = pick(DAY_MODERN);
        const podCol = pick(DAY_PODIUM);
        const podH = rand(4.2, 6.5);

        // Podio oscuro comercial a pie de calle + marquesina (si no cabe la base, no emitir pisos superiores flotantes)
        if (!addSolid(px, podH * 0.5, pz, w + 0.7, podH, d + 0.7, podCol)) continue;
        addSolid(px, podH + 0.35, pz, w + 1.3, 0.45, d + 1.3, shade(podCol, 1.18));
        // Cuerpo principal + bandas horizontales arquitectónicas diurnas
        const shaftH = h - podH;
        if (!addSolid(px, podH + shaftH * 0.5, pz, w, shaftH, d, bodyCol)) continue;
        const bandCol = shade(bodyCol, 0.84);
        const bandStep = rand(7.5, 10.5);
        for (let by = podH + bandStep; by < h - 3; by += bandStep) {
          addSolid(px, by, pz, w + 0.36, 0.75, d + 0.36, bandCol);
        }

        // Retranqueo superior o bloque mecánico de azotea
        if (h > 25 && rng() < 0.65) {
          const tw = w * rand(0.62, 0.78);
          const td = d * rand(0.62, 0.78);
          const th = rand(4.5, 9.5);
          addSolid(px + rand(-1.2, 1.2), h + th * 0.5, pz + rand(-1.2, 1.2), tw, th, td, shade(bodyCol, 0.93));
          // Cornisa y cuarto de máquinas
          addSolid(px, h + th + 1.2, pz, tw * 0.45, 2.4, td * 0.45, 0x626c7c);
          addSolid(px + tw * 0.2, h + th + 0.75, pz - td * 0.2, tw * 0.22, 1.5, td * 0.22, 0x7c8694);
        } else {
          // Pretil + casetón de azotea + equipos HVAC
          addSolid(px, h + 0.55, pz, w + 0.35, 1.1, d + 0.35, shade(bodyCol, 0.86));
          addSolid(px + rand(-w * 0.15, w * 0.15), h + 1.8, pz + rand(-d * 0.15, d * 0.15), w * 0.36, 2.5, d * 0.34, 0x667080);
          addSolid(px - w * 0.22, h + 0.8, pz + d * 0.18, 2.6, 1.4, 2.2, 0x7a8492);
        }

        // Ventanas nocturnas realistas
        addFacadeWindows(px, pz, w, d, podH + 2.2, h - 1.5, {
          floorStep: rand(4.6, 5.6),
          litProb: rand(0.46, 0.62),
          belt: 1,
          warmBias: rng() < 0.55,
        });

        // Acento luminoso discreto en algunos comercios/azoteas del Cinturón 1
        if (h > 26 && rng() < 0.30) {
          addCrownNeon(px, pz, w, d, h + 0.2, pick(NEON_COLS), rng() < 0.4);
        }
      }
    }

    // Árboles vóxel ocasionales en las esquinas de acera de la manzana
    if (rng() < 0.72) {
      const nTrees = 2 + ((rng() * 3) | 0);
      for (let t = 0; t < nTrees; t++) {
        const edge = t % 4;
        const tx = edge === 0 ? x0 + 1.4 : edge === 1 ? x1 - 1.4 : rand(x0 + 3, x1 - 3);
        const tz = edge === 2 ? z0 + 1.4 : edge === 3 ? z1 - 1.4 : rand(z0 + 3, z1 - 3);
        addTree(tx, tz, rand(0.85, 1.15));
      }
    }
  }

  // ==================== CINTURÓN 2 (440..620 m): 5 SILUETAS CHONGQING (46..118 m) ====================
  function buildBelt2Block(x0, x1, z0, z1, archIdx) {
    const bw = x1 - x0, bd = z1 - z0;
    const cx = (x0 + x1) * 0.5, cz = (z0 + z1) * 0.5;
    // Acera/plaza de manzana
    addSolid(cx, 0.13, cz, bw + 1.4, 0.08, bd + 1.4, 0x525a68, 0, true);
    // Si la parcela entera invade un enlace o viaducto, no construir torres ni tramos superiores flotantes
    if (!isValidBox(cx, 12, cz, bw, 24, bd, 0, false)) return;

    const H = rand(52, 118);
    const colA = pick(DAY_BELT2);
    const colGlass = pick(DAY_GLASS);
    const colPod = pick(DAY_PODIUM);
    const neonCol = pick(NEON_COLS);

    if (archIdx === 0) {
      // 1) Stepped Glass Tower: podio amplio + fuste acristalado + retranqueo superior + aleta corona + anexo
      const pw = Math.min(bw * 0.88, rand(36, 48));
      const pd = Math.min(bd * 0.88, rand(36, 48));
      const ph = rand(9, 13);
      addSolid(cx, ph * 0.5, cz, pw, ph, pd, colPod);
      addSolid(cx, ph + 0.4, cz, pw + 0.7, 0.8, pd + 0.7, shade(colA, 0.78));

      const w1 = pw * rand(0.66, 0.76), d1 = pd * rand(0.66, 0.76);
      const h1 = H * rand(0.56, 0.66);
      addSolid(cx, ph + (h1 - ph) * 0.5, cz, w1, h1 - ph, d1, colGlass);
      // Bandas mecánicas horizontales (lectura de escala diurna)
      for (const f of [0.32, 0.65, 0.96]) {
        addSolid(cx, ph + (h1 - ph) * f, cz, w1 + 0.55, 1.8, d1 + 0.55, shade(colA, 0.74));
      }

      const w2 = w1 * rand(0.64, 0.75), d2 = d1 * rand(0.64, 0.75);
      const h2 = H * 0.92;
      addSolid(cx, h1 + (h2 - h1) * 0.5, cz, w2, h2 - h1, d2, colA);
      addSolid(cx, h1 + (h2 - h1) * 0.5, cz, w2 + 0.45, 1.5, d2 + 0.45, shade(colGlass, 0.82));

      // Aleta arquitectónica de corona
      const finH = H - h2 + rand(4, 9);
      const finEW = rng() < 0.5;
      addSolid(cx, h2 + finH * 0.5, cz, finEW ? w2 * 0.92 : 2.6, finH, finEW ? 2.6 : d2 * 0.92, shade(colA, 1.06));
      // Anexo medio en esquina del podio
      if (bw > 44) {
        const ah = rand(22, 36);
        addSolid(cx + pw * 0.32, ph + ah * 0.5, cz - pd * 0.28, 13, ah, 13, pick(DAY_MODERN));
      }

      addFacadeWindows(cx, cz, w1, d1, ph + 3, h1 - 2, { floorStep: 5.8, litProb: 0.50, belt: 2 });
      addFacadeWindows(cx, cz, w2, d2, h1 + 3, h2 - 2, { floorStep: 5.6, litProb: 0.56, belt: 2 });
      if (rng() < 0.78) addCornerNeonFins(cx, cz, w1, d1, ph + 4, h1, neonCol, 0.78);
      addCrownNeon(cx, cz, w2, d2, h2 - 0.5, neonCol, rng() < 0.45);
    } else if (archIdx === 1) {
      // 2) Twin Towers + Skybridge (dos torres paralelas unidas al ~65% por pasarela aérea)
      const alongX = bw >= bd;
      const pw = bw * 0.88, pd = bd * 0.88;
      const ph = rand(7.5, 10.5);
      addSolid(cx, ph * 0.5, cz, pw, ph, pd, colPod);
      addSolid(cx, ph + 0.35, cz, pw + 0.6, 0.7, pd + 0.6, shade(colA, 0.76));

      const gap = rand(10, 14);
      const tSpan = ((alongX ? pw : pd) - gap - 4) * 0.5;
      const tw = clamp(alongX ? tSpan : pw * rand(0.46, 0.62), 11, 19);
      const td = clamp(alongX ? pd * rand(0.46, 0.62) : tSpan, 11, 19);
      const sep = (alongX ? tw : td) * 0.5 + gap * 0.5;

      const hA = clamp(H, 58, 114);
      const hB = hA * rand(0.90, 1.0);
      const xA = cx + (alongX ? -sep : 0), zA = cz + (alongX ? 0 : -sep);
      const xB = cx + (alongX ? sep : 0), zB = cz + (alongX ? 0 : sep);

      addSolid(xA, ph + (hA - ph) * 0.5, zA, tw, hA - ph, td, colA);
      addSolid(xB, ph + (hB - ph) * 0.5, zB, tw, hB - ph, td, colA);
      // Bandas mecánicas + coronas gemelas
      addSolid(xA, hA * 0.45, zA, tw + 0.45, 1.6, td + 0.45, shade(colA, 0.75));
      addSolid(xB, hB * 0.45, zB, tw + 0.45, 1.6, td + 0.45, shade(colA, 0.75));
      addSolid(xA, hA + 2.2, zA, tw * 0.78, 4.4, td * 0.78, colGlass);
      addSolid(xB, hB + 2.2, zB, tw * 0.78, 4.4, td * 0.78, colGlass);

      // Skybridge a ~65% de altura
      const bridgeY = Math.min(hA, hB) * rand(0.62, 0.69);
      const bridgeH = rand(4.8, 6.6);
      const bw2 = alongX ? gap + tw * 0.5 : tw * 0.74;
      const bd2 = alongX ? td * 0.74 : gap + td * 0.5;
      addSolid(cx, bridgeY, cz, bw2, bridgeH, bd2, colGlass);
      addSolid(cx, bridgeY + bridgeH * 0.5 + 0.45, cz, bw2 + 0.4, 0.9, bd2 + 0.4, shade(colA, 0.8));
      // Barra neón inferior del skybridge + ventanas del puente
      addNeon(cx, bridgeY - bridgeH * 0.5 - 0.45, cz, bw2 * 0.96, 0.85, bd2 * 0.96, neonCol);
      addWin(cx, bridgeY, cz, bw2 + 0.35, bridgeH * 0.45, bd2 + 0.35, 0xfff0cc);

      addFacadeWindows(xA, zA, tw, td, ph + 3, hA - 2, { floorStep: 6.0, litProb: 0.48, belt: 2 });
      addFacadeWindows(xB, zB, tw, td, ph + 3, hB - 2, { floorStep: 6.0, litProb: 0.48, belt: 2 });
      if (rng() < 0.75) {
        addCornerNeonFins(xA, zA, tw, td, ph + 4, hA, neonCol, 0.68);
        addCornerNeonFins(xB, zB, tw, td, ph + 4, hB, neonCol, 0.68);
      }
    } else if (archIdx === 2) {
      // 3) Slanted / Stepped Crown Supertall (corona escalonada diagonal de 4 terrazas)
      const w = Math.min(bw * 0.76, rand(22, 34));
      const d = Math.min(bd * 0.76, rand(22, 34));
      const ph = rand(8, 12);
      const baseTop = H * 0.72;
      addSolid(cx, ph * 0.5, cz, w + 6, ph, d + 6, colPod);
      addSolid(cx, ph + (baseTop - ph) * 0.5, cz, w, baseTop - ph, d, colA);
      // Pilastras de contraste y cornisas
      addSolid(cx, ph + (baseTop - ph) * 0.5, cz, w + 0.8, baseTop - ph, d * 0.34, colGlass);
      addSolid(cx, ph + (baseTop - ph) * 0.48, cz, w + 0.6, 1.8, d + 0.6, shade(colA, 0.75));

      // 4 escalones diagonales ascendentes en la corona
      const steps = 4;
      const stepAxisX = rng() < 0.5;
      const dir = rng() < 0.5 ? 1 : -1;
      const crownSpan = H - baseTop;
      for (let s = 0; s < steps; s++) {
        const frac = 1 - s * 0.21;
        const sh = crownSpan * ((s + 1) / steps);
        const sw = stepAxisX ? w * frac : w * (0.94 - s * 0.04);
        const sd = stepAxisX ? d * (0.94 - s * 0.04) : d * frac;
        const ox = stepAxisX ? dir * (w - sw) * 0.5 : 0;
        const oz = stepAxisX ? 0 : dir * (d - sd) * 0.5;
        addSolid(cx + ox, baseTop + sh * 0.5, cz + oz, sw, sh, sd, s % 2 ? colGlass : shade(colA, 1.04));
        if (s === steps - 1) {
          addCrownNeon(cx + ox, cz + oz, sw, sd, baseTop + sh - 0.4, neonCol, rng() < 0.6);
        }
      }
      addFacadeWindows(cx, cz, w, d, ph + 3, baseTop - 2, { floorStep: 5.8, litProb: 0.52, belt: 2 });
      addCornerNeonFins(cx, cz, w, d, ph + 6, baseTop, neonCol, 0.78);
    } else if (archIdx === 3) {
      // 4) Spire Megatower (fuste cruciforme escalonado + aguja metálica + baliza en skyBeacons)
      const hMega = rand(78, 118);
      const w = Math.min(bw * 0.74, rand(22, 32));
      const d = Math.min(bd * 0.74, rand(22, 32));
      const ph = rand(9, 13);
      addSolid(cx, ph * 0.5, cz, w + 6, ph, d + 6, colPod);

      const h1 = hMega * 0.55;
      const h2 = hMega * 0.82;
      // Fuste cruciforme
      addSolid(cx, ph + (h1 - ph) * 0.5, cz, w, h1 - ph, d * 0.76, colA);
      addSolid(cx, ph + (h1 - ph) * 0.5, cz, w * 0.76, h1 - ph, d, colGlass);
      addSolid(cx, h1, cz, w + 0.5, 1.8, d * 0.8, shade(colA, 0.74));
      // Tramo medio
      const w2 = w * 0.66, d2 = d * 0.66;
      addSolid(cx, h1 + (h2 - h1) * 0.5, cz, w2, h2 - h1, d2, colGlass);
      addSolid(cx, h2, cz, w2 + 0.5, 1.6, d2 + 0.5, shade(colA, 0.78));
      // Linterna superior
      const w3 = w * 0.42, d3 = d * 0.42;
      addSolid(cx, h2 + (hMega - h2) * 0.5, cz, w3, hMega - h2, d3, shade(colA, 1.06));
      // Aguja metálica alta + baliza de aviación
      const spireH = rand(15, 24);
      addSolid(cx, hMega + spireH * 0.5, cz, 1.4, spireH, 1.4, 0xd8e2ec);
      if (isValidBox(cx, hMega + spireH, cz, 2, 2, 2, 0, false)) {
        skyBeacons.push([cx, hMega + spireH + 0.6, cz]);
      }

      addFacadeWindows(cx, cz, w, d * 0.76, ph + 3, h1 - 2, { floorStep: 6.2, litProb: 0.50, belt: 2 });
      addFacadeWindows(cx, cz, w2, d2, h1 + 3, h2 - 2, { floorStep: 5.8, litProb: 0.56, belt: 2 });
      addCornerNeonFins(cx, cz, w2, d2, h1, h2, neonCol, 0.76);
      addCrownNeon(cx, cz, w3, d3, hMega - 0.6, neonCol, false);
    } else {
      // 5) Clustered Residential Complex (3 torres esbeltas escalonadas sobre podio común)
      const pw = bw * 0.88, pd = bd * 0.88;
      const ph = rand(6.5, 9.0);
      addSolid(cx, ph * 0.5, cz, pw, ph, pd, colPod);
      addSolid(cx, ph + 0.35, cz, pw + 0.6, 0.7, pd + 0.6, 0x5c6472);

      const slots = bw > 36 && bd > 36
        ? [[-0.25, -0.22, 0.70], [0.24, -0.18, 0.88], [0.0, 0.24, 1.0]]
        : [[-0.22, 0.0, 0.78], [0.22, 0.0, 1.0]];
      const baseH = rand(52, 86);
      for (let k = 0; k < slots.length; k++) {
        const [ox, oz, hMul] = slots[k];
        const tx = cx + ox * pw;
        const tz = cz + oz * pd;
        const tw = clamp(pw * rand(0.32, 0.40), 11, 17);
        const td = clamp(pd * rand(0.32, 0.40), 11, 17);
        const th = baseH * hMul;
        const tCol = k % 2 ? colA : pick(DAY_MODERN);
        addSolid(tx, ph + (th - ph) * 0.5, tz, tw, th - ph, td, tCol);
        // Bandas horizontales de balcones/forjados
        for (let by = ph + 12; by < th - 6; by += 12) {
          addSolid(tx, by, tz, tw + 0.4, 0.8, td + 0.4, shade(tCol, 0.84));
        }
        addSolid(tx, th + 1.1, tz, tw * 0.72, 2.2, td * 0.72, shade(tCol, 0.84));
        addFacadeWindows(tx, tz, tw, td, ph + 2.5, th - 1.5, {
          floorStep: 5.2, litProb: 0.56, belt: 2, warmBias: true,
        });
      }
      // Árboles en patio del podio
      addTree(cx - pw * 0.34, cz + pd * 0.34, 1.0);
      addTree(cx + pw * 0.34, cz - pd * 0.34, 0.95);
    }
  }

  // ==================== CINTURÓN 3 (620..840 m): SUPERTORRES MONUMENTALES (75..165 m) ====================
  function buildBelt3Block(x0, x1, z0, z1) {
    const bw = x1 - x0, bd = z1 - z0;
    const cx = (x0 + x1) * 0.5, cz = (z0 + z1) * 0.5;
    const heroCol = pick(DAY_BELT3);
    const glassCol = pick(DAY_GLASS);
    const neonCol = pick(NEON_COLS);

    const H = rand(76, 165);
    const w = Math.min(bw * 0.76, rand(24, 38));
    const d = Math.min(bd * 0.76, rand(24, 38));
    const h1 = H * rand(0.56, 0.68);

    // Torre principal monumental con retranqueo atmosférico y bandas de escala
    if (!addSolid(cx, h1 * 0.5, cz, w, h1, d, heroCol)) return;
    addSolid(cx, h1 * 0.5, cz, w + 0.8, 2.4, d + 0.8, shade(heroCol, 0.78));
    const w2 = w * rand(0.62, 0.76);
    const d2 = d * rand(0.62, 0.76);
    const h2 = H * (H > 125 ? 0.88 : 0.96);
    addSolid(cx, h1 + (h2 - h1) * 0.5, cz, w2, h2 - h1, d2, glassCol);

    if (H > 125) {
      const w3 = w2 * 0.62, d3 = d2 * 0.62;
      addSolid(cx, h2 + (H - h2) * 0.5, cz, w3, H - h2, d3, shade(heroCol, 1.05));
    }

    // Aguja + baliza de aviación en picos > 115 m (apoyada exactamente en la azotea real)
    if (H > 115) {
      const spireBase = H > 125 ? H : h2;
      const spireH = rand(14, 24);
      addSolid(cx, spireBase + spireH * 0.5, cz, 1.6, spireH, 1.6, 0xd8e2ec);
      if (isValidBox(cx, spireBase + spireH, cz, 2, 2, 2, 0, false)) {
        skyBeacons.push([cx, spireBase + spireH + 0.8, cz]);
      }
    }

    // Torres acompañantes densificando el fondo urbano
    if (bw > 44 && rng() < 0.82) {
      const side = rng() < 0.5 ? 1 : -1;
      const ax = cx + side * rand(14, 20);
      const az = cz + (rng() < 0.5 ? 1 : -1) * rand(10, 16);
      const aw = rand(14, 21), ad = rand(14, 21), ah = rand(52, H * 0.72);
      if (addSolid(ax, ah * 0.5, az, aw, ah, ad, shade(heroCol, 0.9))) {
        addSolid(ax, ah + 1.0, az, aw * 0.7, 2.0, ad * 0.7, shade(heroCol, 0.78));
        addFacadeWindows(ax, az, aw, ad, 16, ah - 4, { floorStep: 9.2, litProb: 0.42, belt: 3 });
      }
    }

    // Ventanas más espaciadas (escala lejana) y aletas/coronas neón de larga distancia
    addFacadeWindows(cx, cz, w, d, 18, h1 - 4, { floorStep: 8.6, litProb: 0.48, belt: 3 });
    addFacadeWindows(cx, cz, w2, d2, h1 + 5, h2 - 3, { floorStep: 8.2, litProb: 0.52, belt: 3 });

    if (H > 92 && rng() < 0.74) {
      addCornerNeonFins(cx, cz, w, d, h1 * 0.25, h1, neonCol, 0.95);
    }
    if (rng() < 0.68) {
      addCrownNeon(cx, cz, w2, d2, h2 - 0.8, neonCol, H > 118 && rng() < 0.5);
    }
  }

  // ==================== RECORRIDO DE LA CUADRÍCULA ORTOGONAL DE 80 m ====================
  // Cada celda (i, j) tiene centro (i*80, j*80). Ciudad jugable: |i| <= 3 y j <= 3.
  // Borde sur de tierra: j = -3 (z ∈ [-280..-200]); más al sur es el mar del puerto.
  let archCycle = 0;

  for (let j = -3; j <= 10; j++) {
    for (let i = -10; i <= 10; i++) {
      // Saltar la ciudad jugable
      if (Math.abs(i) <= 3 && j <= 3) continue;

      const cx = i * 80;
      const cz = j * 80;

      // Distancia efectiva al perímetro (combina ortogonal + radial suave para horizonte natural)
      const cheb = Math.max(Math.abs(cx), cz > 0 ? cz : 0);
      const rad = Math.hypot(cx, cz > 0 ? cz : 0);
      const D = cz >= 0 ? Math.max(cheb, rad * 0.86) : Math.abs(cx);
      if (D > 845) continue;

      // Rectángulo edificable de la manzana (respetando calles de 24 m, viaductos ±304 y mar z >= -271)
      let x0 = cx - 28, x1 = cx + 28;
      let z0 = cz - 28, z1 = cz + 28;

      if (i === 4) { x0 = 318.0; x1 = 348.0; }
      else if (i === -4) { x0 = -348.0; x1 = -318.0; }
      if (j === 4) { z0 = 318.0; z1 = 348.0; }
      if (j === -3) { z0 = -270.5; z1 = -212.0; }

      if (x1 - x0 < 16 || z1 - z0 < 16) continue;

      // Parques urbanos verdes ocasionales en flancos lejanos (r > 540) para respiro visual
      if (rad > 540 && ((i * 7 + j * 13) & 15) === 0) {
        const pw = x1 - x0, pd = z1 - z0;
        const pcx = (x0 + x1) * 0.5, pcz = (z0 + z1) * 0.5;
        addSolid(pcx, 0.12, pcz, pw + 1.2, 0.1, pd + 1.2, 0x4b7854, 0, true);
        for (let t = 0; t < 5; t++) {
          addTree(rand(x0 + 4, x1 - 4), rand(z0 + 4, z1 - 4), rand(1.0, 1.35));
        }
        continue;
      }

      if (D <= 438) {
        // CINTURÓN 1: Relleno del "Dead Moat" (±282 → ±440 m) con identidad por distrito
        const isEdgeStrip = Math.abs(i) === 4 || j === 4;
        if (cx > 280 && cz > 100) {
          buildIndustrialBlock(x0, x1, z0, z1);
        } else if (cz <= -160 && Math.abs(cx) > 315) {
          buildPortDepotBlock(x0, x1, z0, z1);
        } else {
          buildDowntownMidriseBlock(x0, x1, z0, z1, isEdgeStrip);
        }
      } else if (D <= 630) {
        // CINTURÓN 2: Rascacielos Chongqing en 5 siluetas variadas
        const arch = (archCycle + ((rng() * 2) | 0)) % 5;
        archCycle = (archCycle + 1) % 5;
        buildBelt2Block(x0, x1, z0, z1, arch);
      } else {
        // CINTURÓN 3: Supertorres monumentales lejanas (75..165 m)
        buildBelt3Block(x0, x1, z0, z1);
      }
    }
  }

  // ==================== EMPAQUETADO: cajas instanciadas por zona (boxes.js) ====================
  // El nudo y el aeropuerto ocupan el norte: aquí se quita el relleno que caería dentro (el azar ya está gastado: lo demás no se mueve)
  // y, a los lados, los edificios bajan de altura hacia el norte para que se vean llegar los aviones
  const AX = PLAY_X + .4, AZ0 = PLAY_N - 8, AZ1 = NORTH_LIMIT + 20;
  const LOW = [1, 1, 1, 1, 1, .86, .72, .6, .52, .46, .42];
  // a los lados del norte, hasta x = ±520, los distritos los pone src/airport/air-edges.js
  const edge = (x, z, hx = 0, hz = 0) => Math.abs(x) - hx < 520 && z - hz > 326 && z < 1180;
  function clearNorth(data) {
    const out = [];
    for (let o = 0; o < data.length; o += 8) {
      let [x, y, z, w, h, d, ry, col] = data.slice(o, o + 8); const side = Math.abs(Math.sin(ry)) > .7, hx = (side ? d : w) / 2, hz = (side ? w : d) / 2;
      const inside = x - hx < AX && x + hx > -AX && z + hz > AZ0 && z - hz < AZ1;
      if (h < 1 && y < 1) {   // suelo y calles: solo se recorta el trozo de dentro
        if (!inside || side) { if (!inside) out.push(x, y, z, w, h, d, ry, col); continue; }
        const x0 = x - hx, x1 = x + hx, z0 = z - hz, z1 = z + hz, a = Math.max(z0, AZ0);
        if (a > z0) out.push(x, y, (z0 + a) / 2, w, h, a - z0, ry, col);
        if (x0 < -AX) out.push((x0 - AX) / 2, y, (a + z1) / 2, -AX - x0, h, z1 - a, ry, col);
        if (x1 > AX) out.push((x1 + AX) / 2, y, (a + z1) / 2, x1 - AX, h, z1 - a, ry, col);
        continue;
      }
      if (inside || edge(x, z, hx, hz)) continue;
      const k = z > 340 ? LOW[Math.min(10, Math.round(z / 80))] : 1;
      out.push(x, y * k, z, w, h * k, d, ry, col);
    }
    return out;
  }

  function buildInstanced(all, material) {
    const data = clearNorth(all);
    const g = new THREE.Group(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler();
    g.userData.dyn = true; g.userData.noMini = true;
    g.add(...instancedZones((data.length / 8) | 0, (k, M, C) => {
      const o = k * 8;
      M.compose(P.set(data[o], data[o + 1], data[o + 2]), Q.setFromEuler(E.set(0, data[o + 6], 0)), S.set(data[o + 3], data[o + 4], data[o + 5])); C.setHex(data[o + 7]);
    }, BOX, material));
    group.add(g); return g;
  }

  const solidMat = glassMat(skinMat(new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad, fog: true }), { world: true }), { far: true });
  const winMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, fog: true });
  const neonMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, fog: true });

  const solidMesh = buildInstanced(solids, solidMat);
  const winMesh = buildInstanced(wins, winMat);
  const neonMesh = buildInstanced(neons, neonMat);

  winMesh.visible = false;
  neonMesh.visible = false;

  // ==================== CICLO DÍA / NOCHE Y ACTUALIZACIÓN LIGERA ====================
  let clock = 0;
  let neonBaseOp = 0;

  function setNight(night = 0, _c) {
    const n = Number.isFinite(night) ? clamp(night, 0, 1) : 0;
    const winOp = n > 0.25 ? smooth((n - 0.25) / 0.65) * 0.84 : 0;
    const neonOp = n > 0.40 ? smooth((n - 0.40) / 0.55) * 0.92 : 0;

    winMesh.visible = winOp > 0.004;
    winMat.opacity = winOp;

    neonBaseOp = neonOp;
    neonMesh.visible = neonOp > 0.004;
    neonMat.opacity = neonOp;
  }

  function update(dt = 0, now) {
    clock += dt || 0;
    if (!neonMesh.visible) return;
    const t = Number.isFinite(now) ? now : clock;
    neonMat.opacity = neonBaseOp * (0.955 + 0.045 * Math.sin(t * 1.45));
  }

  const beacons = skyBeacons.filter(([x, , z]) => !(Math.abs(x) < AX && z > AZ0) && !edge(x, z)).map(([x, y, z]) => [x, z > 340 ? y * LOW[Math.min(10, Math.round(z / 80))] : y, z]);
  return { group, skyBeacons: beacons, update, setNight, solidMesh, winMesh, neonMesh };
  } finally {
    Math.random = _savedRandom;
  }
}
