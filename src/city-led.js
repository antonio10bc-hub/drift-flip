// Drift Flip · Fachadas LED animadas estilo Chongqing (32 programas pixel-art distintos en ≤ 2 draw calls).
// Arquitectura:
//   - Mesh 0: Atlas 8×4 (768×768, celdas activas para variantes 0..10 y 12..31) con inset UV de 1 texel (0 bleeding).
//     Las 12..31 son los 20 paneles de rejilla 48×96 de src/led-panels/ (dibujados por src/city-led-grids.js).
//   - Mesh 1: Canvas dedicado (96×192) para variante 11 (emisión reactiva al COMBO en directo con pulso propio).
//   - NormalBlending con respaldo LED negro-índigo translúcido (contraste total sobre torres de cristal claro).
import * as THREE from 'three';
import { GRID_DRAWERS } from './city-led-grids.js';
import { t as tr } from './i18n.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

const LO_W = 48;
const LO_H = 96;
const HI_W = 96;
const HI_H = 192;

const NUM_VARIANTS = 32;
const COMBO_VARIANT = 11;
const ATLAS_COLS = 8;
const ATLAS_ROWS = 4;
const ATLAS_W = HI_W * ATLAS_COLS; // 768
const ATLAS_H = HI_H * ATLAS_ROWS; // 768
const PAD_U = 1 / ATLAS_W;
const PAD_V = 1 / ATLAS_H;

// Variantes puramente gráficas (sin texto) que admiten espejo horizontal si phase > 0.5
const FLIPPABLE_VARIANTS = new Set([1, 2, 5, 6, 7, 8, 10]);

const CJK_FONT = '"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", "Heiti SC", sans-serif';

// Fuente pixel-art 5x7 hecha a mano para texto arcade ultra nítido
const PX5 = {
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '11110', '10001', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  'A': ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  'B': ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  'C': ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  'D': ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  'E': ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  'F': ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  'G': ['01110', '10001', '10000', '10111', '10001', '10001', '01110'],
  'H': ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  'I': ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  'J': ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  'K': ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  'L': ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  'M': ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  'N': ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  'O': ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  'P': ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  'Q': ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  'R': ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  'S': ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  'T': ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  'U': ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  'V': ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  'W': ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  'X': ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  'Y': ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  'Z': ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '×': ['00000', '10001', '01010', '00100', '01010', '10001', '00000'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ',': ['00000', '00000', '00000', '00000', '00100', '00100', '01000'],
  ':': ['00000', '00100', '00100', '00000', '00100', '00100', '00000'],
  '°': ['01100', '10010', '01100', '00000', '00000', '00000', '00000'],
  '*': ['00000', '00100', '10101', '01110', '10101', '00100', '00000'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

function clearPanel(ctx, backing = 'rgba(6, 8, 18, 0.78)') {
  ctx.clearRect(0, 0, LO_W, LO_H);
  ctx.fillStyle = backing;
  ctx.fillRect(0, 0, LO_W, LO_H);
}

function drawPxText(ctx, text, cx, cy, scale, color, haloColor) {
  const s = String(text).toUpperCase();
  const charW = 5 * scale;
  const gap = scale;
  const totalW = s.length * (charW + gap) - gap;
  const x0 = Math.round(cx - totalW / 2);
  const y0 = Math.round(cy - (7 * scale) / 2);
  drawPxTextLeft(ctx, s, x0, y0, scale, color, haloColor);
}

function drawPxTextLeft(ctx, text, x0, y0, scale, color, haloColor) {
  const s = String(text).toUpperCase();
  const charW = 5 * scale;
  const gap = scale;

  if (haloColor) {
    ctx.fillStyle = haloColor;
    for (let ci = 0; ci < s.length; ci++) {
      const g = PX5[s[ci]] || PX5[' '];
      const gx = x0 + ci * (charW + gap);
      if (gx + charW < -2 || gx > LO_W + 2) continue;
      for (let r = 0; r < 7; r++) {
        const row = g[r];
        for (let c = 0; c < 5; c++) {
          if (row[c] === '1') {
            ctx.fillRect(gx + c * scale - 1, y0 + r * scale, scale + 2, scale);
            ctx.fillRect(gx + c * scale, y0 + r * scale - 1, scale, scale + 2);
          }
        }
      }
    }
  }

  ctx.fillStyle = color;
  for (let ci = 0; ci < s.length; ci++) {
    const g = PX5[s[ci]] || PX5[' '];
    const gx = x0 + ci * (charW + gap);
    if (gx + charW < -2 || gx > LO_W + 2) continue;
    for (let r = 0; r < 7; r++) {
      const row = g[r];
      for (let c = 0; c < 5; c++) {
        if (row[c] === '1') ctx.fillRect(gx + c * scale, y0 + r * scale, scale, scale);
      }
    }
  }
}

function drawSprite(ctx, rows, palette, x0, y0, scale = 1) {
  const ix = Math.round(x0);
  const iy = Math.round(y0);
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === '.' || ch === ' ') continue;
      const col = palette[ch];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(ix + c * scale, iy + r * scale, scale, scale);
    }
  }
}

function drawPixelDisc(ctx, cx, cy, r, color) {
  ctx.fillStyle = color;
  const icx = Math.round(cx);
  const icy = Math.round(cy);
  const r2 = r * r;
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      if (dx * dx + dy * dy <= r2) {
        ctx.fillRect(icx + dx, icy + dy, 1, 1);
      }
    }
  }
}

function drawPixelLine(ctx, x0, y0, x1, y1, color, size = 1) {
  let ix0 = Math.round(x0);
  let iy0 = Math.round(y0);
  const ix1 = Math.round(x1);
  const iy1 = Math.round(y1);
  const dx = Math.abs(ix1 - ix0);
  const dy = Math.abs(iy1 - iy0);
  const sx = ix0 < ix1 ? 1 : -1;
  const sy = iy0 < iy1 ? 1 : -1;
  let err = dx - dy;
  ctx.fillStyle = color;
  for (let step = 0; step < 256; step++) {
    ctx.fillRect(ix0, iy0, size, size);
    if (ix0 === ix1 && iy0 === iy1) break;
    const e2 = err * 2;
    if (e2 > -dy) { err -= dy; ix0 += sx; }
    if (e2 < dx) { err += dx; iy0 += sy; }
  }
}

// Caché de caracteres chinos convertidos a sprites pixel-art 100% nítidos (umbralizado binario + halo neón 1px)
const glyphCache = new Map();
let scratchCv = null;
let scratchCtx = null;

function getPixelGlyph(ch, boxSize, coreColor, haloColor, topColor) {
  const key = `${ch}|${boxSize}|${coreColor}|${haloColor || ''}|${topColor || ''}`;
  const cached = glyphCache.get(key);
  if (cached) return cached;

  const pad = 2;
  const dim = boxSize + pad * 2;
  if (!scratchCv || scratchCv.width < dim || scratchCv.height < dim) {
    scratchCv = document.createElement('canvas');
    scratchCv.width = Math.max(48, dim);
    scratchCv.height = Math.max(48, dim);
    scratchCtx = scratchCv.getContext('2d', { willReadFrequently: true });
  }

  const sctx = scratchCtx;
  sctx.clearRect(0, 0, dim, dim);
  sctx.fillStyle = '#ffffff';
  sctx.textAlign = 'center';
  sctx.textBaseline = 'middle';
  sctx.font = `900 ${Math.round(boxSize * 0.88)}px ${CJK_FONT}`;
  sctx.fillText(ch, dim / 2, dim / 2 + 1);

  const imgObj = sctx.getImageData ? sctx.getImageData(0, 0, dim, dim) : null;
  const img = imgObj && imgObj.data ? imgObj.data : null;
  const mask = new Uint8Array(dim * dim);
  let minX = dim, minY = dim, maxX = -1, maxY = -1;

  if (img && img.length >= dim * dim * 4) {
    const thresh = boxSize <= 12 ? 72 : 92;
    for (let y = 0; y < dim; y++) {
      for (let x = 0; x < dim; x++) {
        const a = img[(y * dim + x) * 4 + 3];
        if (a >= thresh) {
          mask[y * dim + x] = 1;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
  }

  const out = document.createElement('canvas');
  out.width = dim;
  out.height = dim;
  const octx = out.getContext('2d');

  // Respaldo geométrico si el sistema no tuviera glifo CJK
  if (maxX < 0) {
    const m = Math.floor(dim / 2);
    const r = Math.max(2, Math.floor(boxSize * 0.36));
    if (haloColor) {
      octx.fillStyle = haloColor;
      octx.fillRect(m - r - 1, m - r - 1, r * 2 + 2, r * 2 + 2);
    }
    octx.fillStyle = coreColor;
    octx.fillRect(m - r + 1, m - r + 1, Math.max(2, r * 2 - 2), Math.max(2, r * 2 - 2));
    glyphCache.set(key, out);
    return out;
  }

  const ox = Math.round((dim - (maxX - minX + 1)) / 2) - minX;
  const oy = Math.round((dim - (maxY - minY + 1)) / 2) - minY;
  const midY = (minY + maxY) * 0.5;

  if (haloColor) {
    octx.fillStyle = haloColor;
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        if (!mask[y * dim + x]) continue;
        const dx = x + ox;
        const dy = y + oy;
        if (x === 0 || !mask[y * dim + (x - 1)]) octx.fillRect(dx - 1, dy, 1, 1);
        if (x === dim - 1 || !mask[y * dim + (x + 1)]) octx.fillRect(dx + 1, dy, 1, 1);
        if (y === 0 || !mask[(y - 1) * dim + x]) octx.fillRect(dx, dy - 1, 1, 1);
        if (y === dim - 1 || !mask[(y + 1) * dim + x]) octx.fillRect(dx, dy + 1, 1, 1);
      }
    }
  }

  for (let y = minY; y <= maxY; y++) {
    octx.fillStyle = topColor && y < midY ? topColor : coreColor;
    for (let x = minX; x <= maxX; x++) {
      if (mask[y * dim + x]) octx.fillRect(x + ox, y + oy, 1, 1);
    }
  }

  glyphCache.set(key, out);
  return out;
}

function drawGlyphCentered(ctx, ch, cx, cy, boxSize, coreColor, haloColor, topColor) {
  const sp = getPixelGlyph(ch, boxSize, coreColor, haloColor, topColor);
  ctx.drawImage(sp, Math.round(cx - sp.width / 2), Math.round(cy - sp.height / 2));
}

// Máscara compartida de matriz LED arquitectónica (lamas horizontales y montantes sutiles cada 4px)
function buildLouverMask() {
  const cv = document.createElement('canvas');
  cv.width = HI_W;
  cv.height = HI_H;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = 'rgba(4, 6, 14, 0.36)';
  for (let y = 0; y < HI_H; y += 4) ctx.fillRect(0, y, HI_W, 1);
  ctx.fillStyle = 'rgba(4, 6, 14, 0.16)';
  for (let y = 2; y < HI_H; y += 4) ctx.fillRect(0, y, HI_W, 1);
  ctx.fillStyle = 'rgba(4, 6, 14, 0.28)';
  for (let x = 0; x < HI_W; x += 4) ctx.fillRect(x, 0, 1, HI_H);
  return cv;
}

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

// ============================================================================
//  12 PROGRAMAS PIXEL-ART LED DISTINTOS PARA EL SKYLINE DE CHONGQING (0..11)
// ============================================================================

// --- 0 · Giant Vertical Chinese Neon Calligraphy (重庆 · 山城 · 洪崖洞) ---
const V0_ITEMS = [
  { ch: '重', c: 0 }, { ch: '庆', c: 0 }, { sep: 0 },
  { ch: '山', c: 1 }, { ch: '城', c: 1 }, { sep: 1 },
  { ch: '洪', c: 2 }, { ch: '崖', c: 2 }, { ch: '洞', c: 2 }, { sep: 2 },
];

function drawVariant0(ctx, t) {
  clearPanel(ctx, 'rgba(8, 5, 20, 0.80)');

  // Ondas verticales neón sutiles en el fondo (magenta / cian)
  for (let y = 0; y < LO_H; y += 3) {
    const w = Math.sin(y * 0.12 - t * 2.6) * 0.5 + 0.5;
    if (w > 0.52) {
      const k = (w - 0.52) / 0.48;
      ctx.fillStyle = y % 6 === 0
        ? `rgb(${Math.round(90 + 80 * k)}, 10, ${Math.round(85 + 65 * k)})`
        : `rgb(10, ${Math.round(50 + 60 * k)}, ${Math.round(90 + 70 * k)})`;
      ctx.fillRect(4, y, LO_W - 8, 2);
    }
  }

  // Bordes laterales luminosos con persecución pixel-art en magenta, cian y oro
  const railShift = Math.floor(t * 14) % 12;
  for (let y = 2; y < LO_H - 2; y += 2) {
    const k = (y + railShift) % 12;
    ctx.fillStyle = k < 4 ? '#ff1ca8' : k < 8 ? '#00f0ff' : '#ffd430';
    ctx.fillRect(1, y, 2, 2);
    ctx.fillRect(LO_W - 3, y, 2, 2);
  }
  // Remates de esquina dorados y cian
  ctx.fillStyle = '#ffd430';
  ctx.fillRect(1, 1, LO_W - 2, 2);
  ctx.fillRect(1, LO_H - 3, LO_W - 2, 2);
  ctx.fillStyle = '#00f0ff';
  ctx.fillRect(3, 3, 7, 1); ctx.fillRect(LO_W - 10, 3, 7, 1);
  ctx.fillRect(3, LO_H - 4, 7, 1); ctx.fillRect(LO_W - 10, LO_H - 4, 7, 1);

  // Caligrafía china gigante desplazándose: 重庆 · 山城 · 洪崖洞
  const step = 36;
  const totalH = V0_ITEMS.length * step;
  const scroll = (t * 17) % totalH;

  for (let i = 0; i < V0_ITEMS.length; i++) {
    let cy = i * step - scroll;
    while (cy < -step) cy += totalH;
    while (cy > LO_H + step) cy -= totalH;
    if (cy < -22 || cy > LO_H + 22) continue;

    const item = V0_ITEMS[i];
    if (item.sep !== undefined) {
      const iy = Math.round(cy);
      const barCol = item.sep === 0 ? '#ff1ca8' : item.sep === 1 ? '#00f0ff' : '#ffd430';
      ctx.fillStyle = barCol;
      ctx.fillRect(6, iy - 2, LO_W - 12, 1);
      ctx.fillRect(6, iy + 2, LO_W - 12, 1);
      ctx.fillStyle = '#fff6c8';
      ctx.fillRect(19, iy - 1, 10, 3);
      ctx.fillStyle = barCol;
      ctx.fillRect(10, iy, 6, 1);
      ctx.fillRect(LO_W - 16, iy, 6, 1);
    } else if (item.c === 0) {
      drawGlyphCentered(ctx, item.ch, LO_W / 2, cy, 34, '#ff40c0', '#ff0078', '#ffd8f4');
    } else if (item.c === 1) {
      drawGlyphCentered(ctx, item.ch, LO_W / 2, cy, 34, '#40f4ff', '#0098ff', '#e4ffff');
    } else {
      drawGlyphCentered(ctx, item.ch, LO_W / 2, cy, 34, '#ffd438', '#ff2838', '#fff8c8');
    }
  }
}

// --- 1 · Neon Cyber Dragon (龙) ---
const DRAGON_HEAD = [
  '..Y...Y....Y...Y..',
  '...Y.Y......Y.Y...',
  '..OORYRYYYYRYROO..',
  '.OORRRRRRRRRRRROO.',
  '.ORRRGGRRRRGGROO..',
  '.ORRRGGRRRRGGROO..',
  'OORRRRRRRRRRRRRROO',
  '..ORRRRROORRRRRO..',
  '..OORRRRRRRRRROO..',
  '...ORRWORROWROO...',
  '...ORRRWWWWWRRO...',
  '....OOORRRROOO....',
  '.....Y.OOOO.Y.....',
];
const DRAGON_PAL = {
  R: '#ff1c2e',
  O: '#ff7010',
  Y: '#ffe438',
  G: '#00ffaa',
  W: '#fff8e0',
};

function drawVariant1(ctx, t) {
  clearPanel(ctx, 'rgba(12, 4, 8, 0.80)');

  // Resplandor ascendente de brasas en el fondo
  for (let i = 0; i < 16; i++) {
    const sx = (i * 19 + Math.floor(Math.sin(t * 2 + i) * 4) + 48) % (LO_W - 4) + 2;
    const sy = LO_H - 2 - (((t * (14 + (i % 5) * 4) + i * 17) % (LO_H - 4)));
    ctx.fillStyle = i % 3 === 0 ? '#ffe848' : i % 2 === 0 ? '#ff6410' : '#ff1e30';
    ctx.fillRect(Math.round(sx), Math.round(sy), i % 4 === 0 ? 2 : 1, 2);
  }

  // Cuerpo serpenteante del dragón subiendo toda la altura del rascacielos
  for (let y = 92; y >= 22; y -= 2) {
    const prog = (92 - y) / 70; // 0 cola .. 1 cuello
    const sway = Math.sin(y * 0.115 - t * 3.8) * (10 + 4 * Math.sin(prog * Math.PI));
    const cx = LO_W * 0.5 + sway;
    const rad = Math.max(2, Math.round(2.2 + 4.4 * Math.sin(prog * Math.PI * 0.82 + 0.25)));

    // Escamas exteriores carmesí
    drawPixelDisc(ctx, cx, y, rad, '#d81024');
    // Núcleo naranja fuego
    if (rad >= 3) drawPixelDisc(ctx, cx, y, rad - 1, '#ff5e10');
    // Escamas doradas alternas en el vientre
    if (((y >> 1) + Math.floor(t * 10)) % 3 === 0) {
      ctx.fillStyle = '#ffe038';
      ctx.fillRect(Math.round(cx) - 1, y, 3, 2);
    }
    // Aletas dorsales brillantes
    if (y % 6 === 0) {
      const side = Math.cos(y * 0.115 - t * 3.8) >= 0 ? -1 : 1;
      ctx.fillStyle = '#ffe848';
      ctx.fillRect(Math.round(cx + side * (rad + 1)), y - 1, 2, 2);
      ctx.fillStyle = '#ff2438';
      ctx.fillRect(Math.round(cx + side * (rad + 2)), y, 2, 1);
    }
  }

  // Garras doradas y perlas de energía flanqueando el cuerpo
  for (let g = 0; g < 2; g++) {
    const gy = g === 0 ? 48 : 74;
    const gx = g === 0 ? 9 : LO_W - 14;
    const pulse = Math.sin(t * 5 + g * 2) > 0;
    ctx.fillStyle = '#ff6a10';
    ctx.fillRect(gx, gy, 5, 2);
    ctx.fillStyle = '#ffe038';
    ctx.fillRect(gx, gy - 1, 1, 4);
    ctx.fillRect(gx + 2, gy - 1, 1, 4);
    ctx.fillRect(gx + 4, gy - 1, 1, 4);
    // Perla mística esmeralda/oro
    drawPixelDisc(ctx, gx + 2, gy - 5, 2, pulse ? '#00ffaa' : '#ffd838');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(gx + 2, gy - 6, 1, 1);
  }

  // Cabeza pixel-art del dragón en el tercio superior
  const headX = Math.round(LO_W * 0.5 + Math.sin(20 * 0.115 - t * 3.8) * 6) - 9;
  const headY = 12 + Math.round(Math.sin(t * 4.2) * 2);
  drawSprite(ctx, DRAGON_HEAD, DRAGON_PAL, headX, headY, 1);

  // Bigotes dorados ondeantes
  const wx = Math.round(Math.sin(t * 6) * 2);
  drawPixelLine(ctx, headX + 1, headY + 7, headX - 4, headY + 4 + wx, '#ffe438');
  drawPixelLine(ctx, headX + 16, headY + 7, headX + 21, headY + 4 - wx, '#ffe438');

  // Llamarada ascendente sobre la cabeza
  for (let f = 0; f < 5; f++) {
    const fx = headX + 4 + f * 2 + Math.round(Math.sin(t * 9 + f) * 1.5);
    const fy = headY - 2 - Math.floor((t * 18 + f * 5) % 10);
    if (fy >= 1) {
      ctx.fillStyle = fy < headY - 6 ? '#ff2430' : fy < headY - 3 ? '#ff8814' : '#fff068';
      ctx.fillRect(fx, fy, 2, 2);
    }
  }

  // Borde imperial superior e inferior en carmesí y oro
  ctx.fillStyle = '#ff2230';
  ctx.fillRect(1, 1, LO_W - 2, 2);
  ctx.fillRect(1, LO_H - 3, LO_W - 2, 2);
  ctx.fillStyle = '#ffe038';
  ctx.fillRect(4, 2, LO_W - 8, 1);
  ctx.fillRect(4, LO_H - 3, LO_W - 8, 1);
}

// --- 2 · Koi Fish & Lotus Pond (锦鲤) ---
const LOTUS_SPRITE = [
  '....PP....',
  '..PPLLP...',
  '.PPLYYLP..',
  'PPLYYYYLP.',
  '.GGPPPPGG.',
  'GGGGGGGGGG',
  '.GGGGGGGG.',
];
const LOTUS_PAL = {
  P: '#ff349c',
  L: '#ff90d4',
  Y: '#ffe648',
  G: '#00c878',
};

function drawKoi(ctx, phase, invertColor) {
  // Recorrido en figura-8 vertical por todo el estanque
  const segs = 10;
  for (let s = segs - 1; s >= 0; s--) {
    const u = phase - s * 0.11;
    const x = LO_W * 0.5 + Math.sin(u) * 13.5;
    const y = LO_H * 0.5 + Math.sin(u * 2) * 32;
    const ix = Math.round(x);
    const iy = Math.round(y);

    if (s === segs - 1) {
      // Aleta caudal ondeando
      const wag = Math.sin(phase * 9) * 2.2;
      ctx.fillStyle = invertColor ? '#fff6e8' : '#ff8c28';
      ctx.fillRect(ix - 2 + Math.round(wag), iy - 1, 4, 3);
      ctx.fillStyle = invertColor ? '#ff4818' : '#ffe088';
      ctx.fillRect(ix - 1 + Math.round(wag), iy, 2, 2);
      continue;
    }

    const r = s <= 2 ? 3 : s <= 5 ? 2 : 1;
    // Aletas pectorales en el segmento 2
    if (s === 2) {
      ctx.fillStyle = '#ffd8a8';
      ctx.fillRect(ix - 5, iy, 2, 2);
      ctx.fillRect(ix + 4, iy, 2, 2);
    }

    const isSpot = (s === 1 || s === 4 || s === 6);
    const mainCol = invertColor ? (isSpot ? '#ff3c14' : '#fff8ee') : (isSpot ? '#fff8ee' : '#ff4c14');
    const hiCol = invertColor ? '#ffe8b8' : '#ffaa28';
    drawPixelDisc(ctx, ix, iy, r, mainCol);
    if (r >= 2) {
      ctx.fillStyle = hiCol;
      ctx.fillRect(ix, iy - 1, 1, 1);
    }
    // Ojos del koi en la cabeza
    if (s === 0) {
      ctx.fillStyle = '#101424';
      ctx.fillRect(ix - 2, iy - 1, 1, 1);
      ctx.fillRect(ix + 2, iy - 1, 1, 1);
    }
  }
}

function drawVariant2(ctx, t) {
  clearPanel(ctx, 'rgba(6, 14, 34, 0.82)');

  // Ondas concéntricas de agua índigo/turquesa
  const ripples = [
    { x: 14, y: 24, o: 0.0 },
    { x: 34, y: 54, o: 0.45 },
    { x: 18, y: 80, o: 0.8 },
  ];
  for (let i = 0; i < ripples.length; i++) {
    const rp = ripples[i];
    const rad = ((t * 7 + rp.o * 20) % 20) + 3;
    const steps = 20;
    ctx.fillStyle = rad > 15 ? '#0a3a6a' : '#0088c8';
    for (let k = 0; k < steps; k++) {
      const a = (k / steps) * TAU;
      const px = Math.round(rp.x + Math.cos(a) * rad);
      const py = Math.round(rp.y + Math.sin(a) * rad * 0.72);
      if (px >= 1 && px < LO_W - 1 && py >= 1 && py < LO_H - 1) {
        ctx.fillRect(px, py, 1, 1);
      }
    }
  }

  // Flores de loto flotantes con hojas de jade
  const bob = Math.round(Math.sin(t * 2.2));
  drawSprite(ctx, LOTUS_SPRITE, LOTUS_PAL, 4, 10 + bob, 1);
  drawSprite(ctx, LOTUS_SPRITE, LOTUS_PAL, 34, 44 - bob, 1);
  drawSprite(ctx, LOTUS_SPRITE, LOTUS_PAL, 6, 78 + bob, 1);

  // Dos carpas Koi nadando en figura-8 opuestas
  drawKoi(ctx, t * 1.35, false);
  drawKoi(ctx, t * 1.35 + Math.PI, true);

  // Destellos de agua en superficie
  for (let s = 0; s < 6; s++) {
    if (Math.sin(t * 4.5 + s * 2.3) > 0.4) {
      const sx = (s * 13 + 7) % (LO_W - 6) + 3;
      const sy = (s * 23 + 9) % (LO_H - 8) + 4;
      ctx.fillStyle = '#70f8ff';
      ctx.fillRect(sx, sy, 2, 1);
    }
  }

  // Marco sutil aguamarina
  ctx.fillStyle = '#00d8c0';
  ctx.fillRect(1, 1, LO_W - 2, 1);
  ctx.fillRect(1, LO_H - 2, LO_W - 2, 1);
}

// --- 3 · Hanzi Digital Matrix Rain ---
const MATRIX_CHARS = ['漂', '移', '极', '速', '夜', '城', '霓', '虹', '重', '庆', '光', '电'];
const MATRIX_COLS = [
  { x: 6, speed: 24, len: 7, off: 0, seed: 3 },
  { x: 18, speed: 31, len: 6, off: 38, seed: 7 },
  { x: 30, speed: 21, len: 8, off: 74, seed: 11 },
  { x: 42, speed: 28, len: 7, off: 19, seed: 5 },
];

function drawVariant3(ctx, t) {
  clearPanel(ctx, 'rgba(3, 12, 8, 0.82)');

  // Rieles digitales sutiles entre columnas
  ctx.fillStyle = '#072a18';
  for (let x = 12; x < LO_W; x += 12) ctx.fillRect(x, 0, 1, LO_H);

  // Destellos rápidos de código binario en los huecos
  for (let b = 0; b < 8; b++) {
    const bx = 12 * ((b % 3) + 1);
    const by = Math.floor((t * (42 + b * 7) + b * 29) % LO_H);
    ctx.fillStyle = '#00ff88';
    ctx.fillRect(bx, by, 1, 3);
  }

  // 4 columnas nítidas de caracteres Hanzi cayendo en cascada Matrix
  const stepY = 11;
  const wrapH = LO_H + stepY * 8;
  for (let c = 0; c < MATRIX_COLS.length; c++) {
    const col = MATRIX_COLS[c];
    const headY = ((t * col.speed + col.off) % wrapH) - stepY;
    const headRow = Math.floor(headY / stepY);

    for (let k = 0; k < col.len; k++) {
      const rowIdx = headRow - k;
      const cy = rowIdx * stepY + 6;
      if (cy < -6 || cy > LO_H + 6) continue;

      const chIdx = (((rowIdx * 3 + col.seed + Math.floor(t * 2 + c)) % MATRIX_CHARS.length) + MATRIX_CHARS.length) % MATRIX_CHARS.length;
      const ch = MATRIX_CHARS[chIdx];

      if (k === 0) {
        drawGlyphCentered(ctx, ch, col.x, cy, 10, '#e8fff4', '#00ff88', '#ffffff');
      } else if (k === 1) {
        drawGlyphCentered(ctx, ch, col.x, cy, 10, '#38ffb0', '#00b868', '#a8ffe0');
      } else if (k <= 3) {
        drawGlyphCentered(ctx, ch, col.x, cy, 10, '#00d868', '#005a30');
      } else {
        drawGlyphCentered(ctx, ch, col.x, cy, 10, '#007840', null);
      }
    }
  }

  // Barrido horizontal cibernético verde-menta
  const scanY = Math.floor((t * 32) % LO_H);
  ctx.fillStyle = 'rgba(0, 255, 140, 0.25)';
  ctx.fillRect(0, scanY, LO_W, 2);
}

// --- 4 · Pixel Drift Car & Turbo Gauge ---
const DRIFT_CAR = [
  '......BBBBBBBB........',
  '....BBCCCCCCCCBB......',
  '...RRRRRRRRRRRRRRYY...',
  '..RRRRRCCCCCCRRRRRYY..',
  '.RRRRRRRRRRRRRRRRRRW..',
  'RRRRRRRRRRRRRRRRRRRRW.',
  'KRRRRRKKRRRRRRKKRRRRW.',
  '.KKKKKKKRRRRRRKKKKKK..',
  '..KKKK..........KKKK..',
];
const DRIFT_CAR_PAL = {
  R: '#ff223e',
  B: '#102850',
  C: '#48f4ff',
  Y: '#ff9818',
  W: '#fff8d0',
  K: '#141824',
};

function drawVariant4(ctx, t) {
  clearPanel(ctx, 'rgba(6, 10, 24, 0.82)');

  // Banda superior de bandera a cuadros
  const chkShift = Math.floor(t * 10) % 4;
  for (let x = 0; x < LO_W; x += 2) {
    const a = (((x >> 1) + chkShift) & 1) === 0;
    ctx.fillStyle = a ? '#e8f4ff' : '#101830';
    ctx.fillRect(x, 1, 2, 2);
    ctx.fillStyle = a ? '#101830' : '#e8f4ff';
    ctx.fillRect(x, 3, 2, 2);
  }

  // Titular pixel DRIFT
  drawPxText(ctx, 'DRIFT', LO_W / 2, 11, 1, '#ffffff', '#00b8ff');
  ctx.fillStyle = '#00ecff';
  ctx.fillRect(3, 17, LO_W - 6, 1);

  // Medidores gemelos de RPM y TURBO (centro)
  const rpm = 0.45 + 0.55 * (Math.sin(t * 3.4) * 0.5 + 0.5);
  const boost = 0.35 + 0.65 * (Math.sin(t * 4.8 + 1.1) * 0.5 + 0.5);

  // Marco izquierdo RPM
  ctx.fillStyle = '#122244';
  ctx.fillRect(4, 21, 17, 26);
  const rpmBars = Math.round(rpm * 11);
  for (let b = 0; b < 11; b++) {
    const by = 44 - b * 2;
    if (b < rpmBars) {
      ctx.fillStyle = b >= 9 ? '#ff1868' : b >= 6 ? '#ffaa14' : '#24ff88';
      ctx.fillRect(6, by, 13, 1);
    } else {
      ctx.fillStyle = '#1c2a48';
      ctx.fillRect(6, by, 13, 1);
    }
  }

  // Marco derecho BOOST
  ctx.fillStyle = '#122244';
  ctx.fillRect(27, 21, 17, 26);
  const boostBars = Math.round(boost * 11);
  for (let b = 0; b < 11; b++) {
    const by = 44 - b * 2;
    if (b < boostBars) {
      ctx.fillStyle = b >= 8 ? '#ff24d0' : '#00ecff';
      ctx.fillRect(29, by, 13, 1);
    } else {
      ctx.fillStyle = '#1c2a48';
      ctx.fillRect(29, by, 13, 1);
    }
  }

  // Indicador TURBO pulsante
  const hot = rpm > 0.82;
  ctx.fillStyle = hot ? '#ff1868' : '#0e2854';
  ctx.fillRect(4, 50, LO_W - 8, 10);
  drawPxText(ctx, 'TURBO', LO_W / 2, 55, 1, hot ? '#fff480' : '#70f8ff', hot ? '#ff1048' : '#0070ff');

  // Asfalto con líneas de velocidad diagonales
  ctx.fillStyle = '#0e1428';
  ctx.fillRect(0, 64, LO_W, 32);
  const roadShift = Math.floor(t * 28) % 12;
  ctx.fillStyle = '#1e64ff';
  for (let x = -12; x < LO_W + 12; x += 12) {
    drawPixelLine(ctx, x - roadShift, 94, x + 10 - roadShift, 66, '#1a58d8');
  }
  ctx.fillStyle = '#00e8ff';
  ctx.fillRect(0, 64, LO_W, 1);

  // Humo de neumático y chispas doradas/azules detrás del coche
  const carX = 18 + Math.round(Math.sin(t * 5.2) * 2);
  const carY = 75 + Math.round(Math.sin(t * 8.4));
  for (let s = 0; s < 5; s++) {
    const age = (t * 2.6 + s * 0.22) % 1;
    const sx = carX - 2 - age * 14;
    const sy = carY + 6 - age * 6 + Math.sin(s * 3 + t * 5) * 1.5;
    drawPixelDisc(ctx, sx, sy, age < 0.5 ? 2 : 1, age < 0.4 ? '#c0e8ff' : '#4070c8');
  }
  for (let p = 0; p < 7; p++) {
    const age = (t * 4.0 + p * 0.17) % 1;
    const px = Math.round(carX + 1 - age * 17);
    const py = Math.round(carY + 8 - age * 9 + age * age * 8);
    ctx.fillStyle = p % 2 === 0 ? '#ffe038' : '#00f4ff';
    ctx.fillRect(px, py, 2, 1);
  }

  // Haz de faros delante del coche
  ctx.fillStyle = 'rgba(0, 240, 255, 0.35)';
  ctx.fillRect(carX + 21, carY + 4, 8, 3);

  // Coche deportivo pixel-art derrapando
  drawSprite(ctx, DRIFT_CAR, DRIFT_CAR_PAL, carX, carY, 1);
}

// --- 5 · Liziba Sky-Monorail (轻轨) ---
function drawVariant5(ctx, t) {
  clearPanel(ctx, 'rgba(8, 8, 24, 0.82)');

  // Corona arquitectónica superior
  ctx.fillStyle = '#9038ff';
  ctx.fillRect(2, 2, LO_W - 4, 2);
  ctx.fillStyle = '#00e4ff';
  ctx.fillRect(6, 5, LO_W - 12, 1);
  // Ventanas de rascacielos de fondo
  for (let row = 0; row < 4; row++) {
    const wy = 8 + row * 4;
    for (let col = 0; col < 6; col++) {
      const wx = 5 + col * 7;
      ctx.fillStyle = ((row + col) % 3 === 0) ? '#ffb828' : '#264488';
      ctx.fillRect(wx, wy, 4, 2);
    }
  }

  // Puente elevado superior + lanzadera cian (izquierda <- derecha)
  ctx.fillStyle = '#382078';
  ctx.fillRect(0, 29, LO_W, 3);
  ctx.fillStyle = '#00e8ff';
  ctx.fillRect(0, 29, LO_W, 1);
  const shutX = LO_W - (((t * 22) % (LO_W + 26)) - 4);
  const sx = Math.round(shutX);
  ctx.fillStyle = '#00f0ff';
  ctx.fillRect(sx, 25, 18, 4);
  ctx.fillStyle = '#fff8c8';
  ctx.fillRect(sx + 2, 26, 3, 2);
  ctx.fillRect(sx + 7, 26, 3, 2);
  ctx.fillRect(sx + 12, 26, 3, 2);

  // Arcos neón apilados estilo viaducto 8D Chongqing
  for (let a = 0; a < 3; a++) {
    const ax = 4 + a * 15;
    ctx.fillStyle = '#9038ff';
    ctx.fillRect(ax, 33, 2, 12);
    ctx.fillRect(ax + 10, 33, 2, 12);
    ctx.fillRect(ax + 2, 33, 8, 2);
    ctx.fillStyle = '#ff38b8';
    ctx.fillRect(ax + 3, 35, 6, 1);
  }

  // Portal central iluminado de la estación Liziba (el tren atraviesa el edificio)
  ctx.fillStyle = '#180c30';
  ctx.fillRect(0, 45, LO_W, 16);
  // Arco del túnel en oro ámbar
  ctx.fillStyle = '#ffaa18';
  ctx.fillRect(10, 44, 28, 2);
  ctx.fillRect(10, 44, 2, 16);
  ctx.fillRect(36, 44, 2, 16);
  ctx.fillStyle = '#ffe868';
  ctx.fillRect(12, 45, 24, 1);

  // Viga del monorraíl central
  ctx.fillStyle = '#344878';
  ctx.fillRect(0, 58, LO_W, 4);
  ctx.fillStyle = '#ffaa18';
  ctx.fillRect(0, 58, LO_W, 1);
  // Pilares bajos con arcos luminosos
  for (let p = 0; p < 3; p++) {
    const px = 6 + p * 16;
    ctx.fillStyle = '#5828c8';
    ctx.fillRect(px, 62, 4, 16);
    ctx.fillStyle = '#00e4ff';
    ctx.fillRect(px + 1, 63, 2, 14);
  }

  // Tren monorraíl amarillo y cian deslizándose de izquierda a derecha
  const trainLen = 34;
  const tx = Math.round(((t * 28) % (LO_W + trainLen + 8)) - trainLen);
  // Haz de luz delantero
  ctx.fillStyle = 'rgba(255, 240, 150, 0.45)';
  ctx.fillRect(tx + trainLen, 51, 8, 5);
  // Carrocería principal amarillo vivo
  ctx.fillStyle = '#ffe028';
  ctx.fillRect(tx, 50, trainLen, 8);
  // Franja techo cian + acento naranja
  ctx.fillStyle = '#00f0ff';
  ctx.fillRect(tx + 1, 50, trainLen - 2, 2);
  ctx.fillStyle = '#ff6814';
  ctx.fillRect(tx, 56, trainLen, 2);
  // Ventanas iluminadas de los vagones
  ctx.fillStyle = '#f0ffff';
  for (let w = 2; w < trainLen - 4; w += 5) {
    ctx.fillRect(tx + w, 52, 3, 3);
  }
  // Faro blanco en la nariz
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(tx + trainLen - 2, 53, 2, 2);

  // Reflejos dorados y cian del río Jialing en la base
  ctx.fillStyle = '#0a1434';
  ctx.fillRect(0, 78, LO_W, 18);
  for (let ry = 80; ry < LO_H - 1; ry += 3) {
    const shift = Math.round(Math.sin(t * 3.5 + ry * 0.5) * 4);
    ctx.fillStyle = ry % 6 === 0 ? '#ffaa18' : '#00e4ff';
    ctx.fillRect(8 + shift, ry, 14, 1);
    ctx.fillStyle = ry % 6 === 0 ? '#ff38b8' : '#ffe868';
    ctx.fillRect(26 - shift, ry + 1, 12, 1);
  }
}

// --- 6 · Lucky Maneki-Neko / Cyber Panda (招财) ---
// Sprites 18×21 dibujados a escala 2 → 36×42 px gigantes y ultra nítidos
const NEKO_BASE = [
  '..YY..........YY..',
  '.YPPY........YPPY.',
  '.YPPYYYYYYYYYYPPY.',
  '.YYYYYYYYYYYYYYYY.',
  'YYYYYYYYYYYYYYYYYY',
  'YYYKKYYYYYYYYKKYYY',
  'YYKWWKYYYYYYKWWKYY',
  'YYPKKYYYYYYYYKKPYY',
  'YYYYYYYYRRYYYYYYYY',
  '.YYYYYYKYYKYYYYYY.',
  '..RRRRRRRRRRRRRR..',
  '..RRRRRGGGGGRRRR..',
  '.YYYYYYGYYGYYYYYY.',
  'YYYYYYYYGGYYYYYYYY',
  'YYYYYYGGGGGGYYYYYY',
  'YYYYYYGYGGYGYYYYYY',
  'YYYYYYGGGGGGYYYYYY',
  '.YYYYYYYYYYYYYYYY.',
  '..YYYYYYYYYYYYYY..',
  '...YYYY....YYYY...',
  '...YYYY....YYYY...',
];
const NEKO_PAL = {
  Y: '#ffd838',
  P: '#ff3478',
  K: '#141220',
  W: '#ffffff',
  R: '#ff1c34',
  G: '#ff9c14',
};

const PANDA_BASE = [
  '..KKK........KKK..',
  '.KKKKK......KKKKK.',
  '.KKKKWWWWWWWWKKKK.',
  '..KKWWWWWWWWWWKK..',
  '.WWWWWWWWWWWWWWWW.',
  '.WWCCCCCCCCCCCCWW.',
  'WWCMMMMMMMMMMMMCWW',
  'WWCCCCCCCCCCCCCCWW',
  '.WWWWWWWWWWWWWWWW.',
  '.WWWWWWKKKKWWWWWW.',
  '..WWWWWWKKWWWWWW..',
  '...WWWWWWWWWWWW...',
  '..KKKKKKKKKKKKKK..',
  '.KKKKWWWWWWWWKKKK.',
  'KKKKWWWWWWWWWWKKKK',
  'KKKKWWWWWWWWWWKKKK',
  '.KKKWWWWWWWWWWKKK.',
  '..KKWWWWWWWWWWKK..',
  '...KKKK....KKKK...',
  '...KKKK....KKKK...',
];
const PANDA_PAL = {
  W: '#f4f8ff',
  K: '#121626',
  C: '#00f4ff',
  M: '#ff24c8',
};

function drawCoin(ctx, cx, cy, phase) {
  const ix = Math.round(cx);
  const iy = Math.round(cy);
  const thin = Math.abs(Math.cos(phase)) < 0.35;
  ctx.fillStyle = '#ffd428';
  if (thin) {
    ctx.fillRect(ix, iy - 2, 2, 5);
  } else {
    ctx.fillRect(ix - 2, iy - 2, 5, 5);
    ctx.fillStyle = '#ff8800';
    ctx.fillRect(ix - 1, iy - 1, 3, 3);
    ctx.fillStyle = '#180c18';
    ctx.fillRect(ix, iy, 1, 1);
  }
}

function drawVariant6(ctx, t) {
  const showPanda = (t % 9.0) >= 4.5;
  clearPanel(ctx, showPanda ? 'rgba(6, 12, 22, 0.82)' : 'rgba(20, 6, 10, 0.82)');

  // Marco festivo rojo/oro (Neko) o cian/esmeralda (Panda)
  ctx.fillStyle = showPanda ? '#00f0ff' : '#ff2238';
  ctx.fillRect(1, 1, LO_W - 2, 2);
  ctx.fillRect(1, LO_H - 3, LO_W - 2, 2);
  ctx.fillStyle = showPanda ? '#24ff88' : '#ffd428';
  ctx.fillRect(1, 3, 2, LO_H - 6);
  ctx.fillRect(LO_W - 3, 3, 2, LO_H - 6);

  // Monedas doradas flotando hacia arriba
  for (let i = 0; i < 6; i++) {
    const cx = 6 + ((i * 17) % (LO_W - 12));
    const cy = LO_H - 4 - (((t * (10 + i * 2) + i * 16) % (LO_H - 8)));
    drawCoin(ctx, cx, cy, t * 4 + i);
  }

  if (!showPanda) {
    // Maneki-Neko gigante centrado + pata saludando arriba y abajo
    const bx = 6;
    const by = 27;
    drawSprite(ctx, NEKO_BASE, NEKO_PAL, bx, by, 2);

    const waveUp = Math.sin(t * 7.5) > 0;
    const pawY = waveUp ? by + 16 : by + 24;
    ctx.fillStyle = '#ffd838';
    ctx.fillRect(bx - 3, pawY, 6, 10);
    ctx.fillStyle = '#ff3478';
    ctx.fillRect(bx - 2, pawY + 1, 4, 3);

    // Destellos de buena suerte arriba y abajo
    for (let s = 0; s < 4; s++) {
      const sx = 9 + s * 10;
      const sy = s % 2 === 0 ? 12 : 82;
      if (Math.sin(t * 6 + s * 1.7) > 0) {
        ctx.fillStyle = '#fff488';
        ctx.fillRect(sx - 2, sy, 5, 1);
        ctx.fillRect(sx, sy - 2, 1, 5);
      }
    }
  } else {
    // Bambú neón esmeralda en los laterales
    for (let side = 0; side < 2; side++) {
      const bx = side === 0 ? 4 : LO_W - 7;
      for (let seg = 0; seg < 6; seg++) {
        const sy = 10 + seg * 13;
        ctx.fillStyle = '#00d878';
        ctx.fillRect(bx, sy, 3, 10);
        ctx.fillStyle = '#70ffb8';
        ctx.fillRect(bx, sy + 10, 3, 2);
      }
    }

    // Cyber Panda gigante con visor neón animado
    const px = 6;
    const py = 28 + Math.round(Math.sin(t * 4.5));
    drawSprite(ctx, PANDA_BASE, PANDA_PAL, px, py, 2);

    // Destello láser deslizándose por el visor del panda
    const glintX = px + 6 + Math.floor((t * 28) % 24);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(glintX, py + 11, 4, 4);
  }
}

// --- 7 · Chongqing Sky Lanterns & Fireworks (灯火) ---
function drawSkyLantern(ctx, x, y, big, flicker) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (big) {
    ctx.fillStyle = '#ff2230';
    ctx.fillRect(ix + 1, iy, 5, 1);
    ctx.fillRect(ix, iy + 1, 7, 5);
    ctx.fillStyle = flicker ? '#ff9818' : '#ff6814';
    ctx.fillRect(ix + 1, iy + 1, 5, 4);
    ctx.fillStyle = flicker ? '#fff498' : '#ffd848';
    ctx.fillRect(ix + 2, iy + 2, 3, 3);
    ctx.fillStyle = '#cc5210';
    ctx.fillRect(ix + 2, iy + 6, 3, 1);
    ctx.fillStyle = '#fff8c0';
    ctx.fillRect(ix + 3, iy + 7, 1, 1);
  } else {
    ctx.fillStyle = '#ff2a38';
    ctx.fillRect(ix, iy, 5, 4);
    ctx.fillStyle = flicker ? '#ffe868' : '#ffaa20';
    ctx.fillRect(ix + 1, iy + 1, 3, 2);
    ctx.fillStyle = '#ff7818';
    ctx.fillRect(ix + 2, iy + 4, 1, 1);
  }
}

const FW_PALETTES = [
  ['#ffffff', '#ff28c8', '#a028ff'],
  ['#ffffff', '#00f4ff', '#1888ff'],
  ['#ffffff', '#ffe438', '#ff5418'],
  ['#ffffff', '#48ff88', '#00d8c0'],
];

function drawVariant7(ctx, t) {
  clearPanel(ctx, 'rgba(10, 6, 22, 0.82)');

  // Estrellas parpadeando en el cielo nocturno
  for (let s = 0; s < 12; s++) {
    if (Math.sin(t * 3.2 + s * 2.7) > 0.25) {
      const sx = (s * 17 + 5) % (LO_W - 4) + 2;
      const sy = (s * 19 + 4) % 56 + 2;
      ctx.fillStyle = s % 2 === 0 ? '#d8e8ff' : '#ffe8a8';
      ctx.fillRect(sx, sy, 1, 1);
    }
  }

  // 3 fuegos artificiales pixel-art escalonados
  for (let f = 0; f < 3; f++) {
    const period = 3.2 + f * 0.55;
    const cycle = Math.floor((t + f * 1.15) / period);
    const u = ((t + f * 1.15) % period) / period;
    const fx = 10 + ((cycle * 13 + f * 15) % 28);
    const fy = 16 + ((cycle * 11 + f * 13) % 34);
    const pal = FW_PALETTES[(cycle + f) % FW_PALETTES.length];

    if (u < 0.26) {
      // Cohete subiendo
      const p = u / 0.26;
      const ry = Math.round(LO_H - 10 - (LO_H - 10 - fy) * p);
      ctx.fillStyle = '#fff4b0';
      ctx.fillRect(fx, ry, 2, 2);
      ctx.fillStyle = pal[1];
      ctx.fillRect(fx, ry + 2, 1, 4);
    } else if (u < 0.86) {
      // Estallido radial pixel-art de 12 rayos
      const p = (u - 0.26) / 0.60;
      const rad = 2 + p * 14;
      const grav = p * p * 5;
      const rays = 12;
      for (let r = 0; r < rays; r++) {
        const a = (r / rays) * TAU + f * 0.25;
        const px = Math.round(fx + Math.cos(a) * rad);
        const py = Math.round(fy + Math.sin(a) * rad + grav);
        if (px >= 1 && px < LO_W - 1 && py >= 1 && py < LO_H - 8) {
          ctx.fillStyle = p < 0.25 ? pal[0] : p < 0.65 ? pal[1] : pal[2];
          ctx.fillRect(px, py, p < 0.55 ? 2 : 1, p < 0.55 ? 2 : 1);
        }
        // Chispas interiores
        if (p < 0.7) {
          const ix = Math.round(fx + Math.cos(a) * rad * 0.55);
          const iy = Math.round(fy + Math.sin(a) * rad * 0.55 + grav * 0.5);
          if (ix >= 1 && ix < LO_W - 1 && iy >= 1 && iy < LO_H - 8) {
            ctx.fillStyle = pal[0];
            ctx.fillRect(ix, iy, 1, 1);
          }
        }
      }
    }
  }

  // 5 farolillos chinos de papel flotando hacia arriba con balanceo suave
  for (let i = 0; i < 5; i++) {
    const big = i % 2 === 0;
    const baseX = 5 + i * 9;
    const lx = baseX + Math.sin(t * 1.4 + i * 1.8) * 3.5;
    const ly = LO_H - 6 - (((t * (6.5 + i * 1.2) + i * 21) % (LO_H + 10)) - 6);
    drawSkyLantern(ctx, lx, ly, big, Math.sin(t * 6 + i) > 0);
  }

  // Silueta sutil del skyline de Chongqing en la base
  ctx.fillStyle = '#181034';
  ctx.fillRect(0, 88, LO_W, 8);
  ctx.fillRect(5, 84, 7, 12);
  ctx.fillRect(18, 82, 9, 14);
  ctx.fillRect(34, 85, 8, 11);
  ctx.fillStyle = '#ffaa22';
  ctx.fillRect(7, 86, 3, 1);
  ctx.fillRect(20, 85, 5, 1);
  ctx.fillRect(36, 87, 4, 1);
}

// --- 8 · Synthwave Sun & Audio Equalizer ---
function drawVariant8(ctx, t) {
  clearPanel(ctx, 'rgba(14, 5, 28, 0.82)');

  // Estrellas synthwave en la zona superior
  for (let s = 0; s < 8; s++) {
    const sx = (s * 13 + 3) % (LO_W - 4) + 2;
    const sy = 2 + ((s * 7) % 16);
    ctx.fillStyle = s % 2 === 0 ? '#ff60d8' : '#70f8ff';
    ctx.fillRect(sx, sy, 1, 1);
  }

  // Sol retro gigante con bandas horizontales animadas
  const sunCx = LO_W * 0.5;
  const sunCy = 25;
  const sunR = 17;
  const stripeScroll = (t * 6) % 4;
  for (let dy = -sunR; dy <= sunR; dy++) {
    const y = sunCy + dy;
    // Ranuras horizontales en la mitad inferior del sol
    if (dy > 2) {
      const gapMod = (dy + stripeScroll) % 4;
      const gapW = dy > 10 ? 1.8 : 1.1;
      if (gapMod < gapW) continue;
    }
    const halfW = Math.floor(Math.sqrt(sunR * sunR - dy * dy));
    const u = (dy + sunR) / (sunR * 2);
    ctx.fillStyle = u < 0.26 ? '#fff248' : u < 0.52 ? '#ff9618' : u < 0.78 ? '#ff2c68' : '#ff14b8';
    ctx.fillRect(sunCx - halfW, y, halfW * 2 + 1, 1);
  }

  // Línea de horizonte rosa neón
  ctx.fillStyle = '#ff20b8';
  ctx.fillRect(0, 45, LO_W, 2);
  ctx.fillStyle = '#ffd8ff';
  ctx.fillRect(6, 45, LO_W - 12, 1);

  // Rejilla láser cian en perspectiva (y = 47..69)
  ctx.fillStyle = '#0c0824';
  ctx.fillRect(0, 47, LO_W, 23);
  for (let k = -3; k <= 3; k++) {
    const xTop = sunCx + k * 5;
    const xBot = sunCx + k * 14;
    drawPixelLine(ctx, xTop, 47, xBot, 69, '#00d8ff');
  }
  const gridPhase = (t * 1.4) % 1;
  for (let r = 0; r < 5; r++) {
    const p = (r + gridPhase) / 5;
    const gy = Math.round(47 + p * p * 22);
    ctx.fillStyle = gy > 60 ? '#40f8ff' : '#0098cc';
    ctx.fillRect(0, gy, LO_W, 1);
  }

  // Ecualizador de espectro de 8 columnas en la zona inferior (y = 72..94)
  ctx.fillStyle = '#140826';
  ctx.fillRect(0, 70, LO_W, 26);
  ctx.fillStyle = '#ff24c8';
  ctx.fillRect(0, 70, LO_W, 1);

  for (let c = 0; c < 8; c++) {
    const v = 0.25 + 0.75 * (Math.sin(t * (4.4 + c * 0.45) + c * 1.1) * 0.5 + 0.5);
    const bars = Math.max(1, Math.round(v * 7));
    const bx = 4 + c * 5;
    for (let b = 0; b < bars; b++) {
      const by = 92 - b * 3;
      ctx.fillStyle = b >= 5 ? '#ff24c8' : b >= 3 ? '#9838ff' : '#00eeff';
      ctx.fillRect(bx, by, 4, 2);
    }
    // Tope pico flotante amarillo brillante
    const peakY = 92 - bars * 3;
    if (peakY >= 72) {
      ctx.fillStyle = '#fff060';
      ctx.fillRect(bx, peakY, 4, 1);
    }
  }
}

// --- 9 · Chongqing Cyber Clock & Telemetry (2099) ---
const MARQUEE_STR = 'DRIFT FLIP * CHONGQING * 2099 * ';

function drawVariant9(ctx, t) {
  clearPanel(ctx, 'rgba(5, 10, 22, 0.84)');

  // Esquinas HUD cian
  ctx.fillStyle = '#00ecff';
  ctx.fillRect(1, 1, 7, 1); ctx.fillRect(1, 1, 1, 7);
  ctx.fillRect(LO_W - 8, 1, 7, 1); ctx.fillRect(LO_W - 2, 1, 1, 7);
  ctx.fillRect(1, LO_H - 2, 7, 1); ctx.fillRect(1, LO_H - 8, 1, 7);
  ctx.fillRect(LO_W - 8, LO_H - 2, 7, 1); ctx.fillRect(LO_W - 2, LO_H - 8, 1, 7);

  // Encabezado 2099 + LED de estado verde parpadeante
  drawPxText(ctx, '2099', LO_W / 2 - 2, 8, 1, '#ffe458', '#ff7810');
  ctx.fillStyle = Math.floor(t * 3) % 2 === 0 ? '#38ff88' : '#0a4824';
  ctx.fillRect(LO_W - 7, 6, 3, 3);
  ctx.fillStyle = '#0088aa';
  ctx.fillRect(3, 14, LO_W - 6, 1);

  // Reloj digital gigante animado (HH:MM)
  ctx.fillStyle = '#091a36';
  ctx.fillRect(3, 17, LO_W - 6, 15);
  ctx.fillStyle = '#00ecff';
  ctx.fillRect(3, 17, LO_W - 6, 1);
  ctx.fillRect(3, 31, LO_W - 6, 1);

  const minsTotal = (22 * 60 + 48 + Math.floor(t * 0.5)) % (24 * 60);
  const hh = String(Math.floor(minsTotal / 60)).padStart(2, '0');
  const mm = String(minsTotal % 60).padStart(2, '0');
  const sep = Math.floor(t * 2) % 2 === 0 ? ':' : ' ';
  drawPxText(ctx, `${hh}${sep}${mm}`, LO_W / 2, 24, 1, '#e8ffff', '#00a8ff');

  // Panel clima Chongqing: 重庆 24°C
  drawGlyphCentered(ctx, '重', 10, 44, 12, '#ffd848', '#ff6410', '#fff8cc');
  drawGlyphCentered(ctx, '庆', 21, 44, 12, '#ffd848', '#ff6410', '#fff8cc');
  drawPxText(ctx, '24°C', 36, 44, 1, '#70fff0', '#0088aa');
  ctx.fillStyle = '#0088aa';
  ctx.fillRect(3, 53, LO_W - 6, 1);

  // Osciloscopio / onda radar-latido en vivo (y = 57..76)
  ctx.fillStyle = '#061822';
  ctx.fillRect(3, 57, LO_W - 6, 20);
  ctx.fillStyle = '#0c3040';
  ctx.fillRect(3, 67, LO_W - 6, 1);
  for (let gx = 10; gx < LO_W - 4; gx += 8) ctx.fillRect(gx, 57, 1, 20);

  const sweepX = 4 + Math.floor((t * 26) % (LO_W - 8));
  let prevY = 67;
  for (let x = 4; x < LO_W - 4; x++) {
    const phase = ((x - t * 22) % 20 + 20) % 20;
    let dy = 0;
    if (phase < 2) dy = -2;
    else if (phase < 4) dy = 2;
    else if (phase < 6) dy = -8;
    else if (phase < 8) dy = 6;
    else if (phase < 10) dy = -3;
    const wy = 67 + dy;
    const dist = ((sweepX - x) + (LO_W - 8)) % (LO_W - 8);
    ctx.fillStyle = dist < 6 ? '#c8ffe0' : dist < 18 ? '#38ff88' : '#008858';
    drawPixelLine(ctx, x - 1, prevY, x, wy, ctx.fillStyle);
    prevY = wy;
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(sweepX, prevY - 1, 2, 2);

  // Marquesina desplazándose horizontalmente: DRIFT FLIP * CHONGQING *
  ctx.fillStyle = '#241404';
  ctx.fillRect(3, 80, LO_W - 6, 11);
  ctx.fillStyle = '#ffb820';
  ctx.fillRect(3, 80, LO_W - 6, 1);
  ctx.fillRect(3, 90, LO_W - 6, 1);

  ctx.save();
  ctx.beginPath();
  ctx.rect(4, 81, LO_W - 8, 9);
  ctx.clip();
  const strW = MARQUEE_STR.length * 6;
  const scrollX = Math.floor((t * 22) % strW);
  drawPxTextLeft(ctx, MARQUEE_STR, 4 - scrollX, 82, 1, '#fff4b0', '#ff6800');
  drawPxTextLeft(ctx, MARQUEE_STR, 4 - scrollX + strW, 82, 1, '#fff4b0', '#ff6800');
  ctx.restore();
}

// --- 10 · Neon Pagoda & Geometric Laser Tunnel ---
function drawDiamond(ctx, cx, cy, rx, ry, color) {
  drawPixelLine(ctx, cx, cy - ry, cx + rx, cy, color);
  drawPixelLine(ctx, cx + rx, cy, cx, cy + ry, color);
  drawPixelLine(ctx, cx, cy + ry, cx - rx, cy, color);
  drawPixelLine(ctx, cx - rx, cy, cx, cy - ry, color);
}

function drawVariant10(ctx, t) {
  clearPanel(ctx, 'rgba(10, 5, 22, 0.82)');

  const cx = LO_W * 0.5;
  const cy = LO_H * 0.5;
  const ringCols = ['#a030ff', '#00f0ff', '#ff24b4'];

  // Túnel láser geométrico de diamantes concéntricos expandiéndose
  for (let i = 0; i < 6; i++) {
    const u = ((t * 0.55 + i / 6) % 1);
    const rx = Math.round(3 + u * 28);
    const ry = Math.round(5 + u * 50);
    drawDiamond(ctx, cx, cy, rx, ry, ringCols[i % 3]);
  }

  // Rieles láser laterales simétricos
  const pulse = Math.floor(t * 8) % 2 === 0;
  ctx.fillStyle = pulse ? '#00f0ff' : '#ff24b4';
  ctx.fillRect(1, 4, 1, LO_H - 8);
  ctx.fillRect(LO_W - 2, 4, 1, LO_H - 8);

  // Silueta dorada de la Pagoda Hongyadong (3 niveles con aleros curvos)
  // Aguja superior pulsante
  ctx.fillStyle = pulse ? '#ffffff' : '#ffe868';
  ctx.fillRect(cx, 17, 1, 6);
  ctx.fillStyle = '#ffd230';
  ctx.fillRect(cx - 1, 21, 3, 2);

  // Nivel 1 (superior)
  ctx.fillStyle = '#ff3040';
  ctx.fillRect(cx - 8, 25, 17, 2);
  ctx.fillStyle = '#ffd230';
  ctx.fillRect(cx - 9, 24, 2, 2); ctx.fillRect(cx + 8, 24, 2, 2); // puntas curvas
  ctx.fillRect(cx - 6, 23, 13, 2);
  ctx.fillStyle = '#220c28';
  ctx.fillRect(cx - 5, 27, 11, 8);
  ctx.fillStyle = '#ffaa18';
  ctx.fillRect(cx - 3, 29, 2, 4); ctx.fillRect(cx + 2, 29, 2, 4);

  // Nivel 2 (medio)
  ctx.fillStyle = '#ff3040';
  ctx.fillRect(cx - 12, 37, 25, 2);
  ctx.fillStyle = '#ffd230';
  ctx.fillRect(cx - 13, 36, 2, 2); ctx.fillRect(cx + 12, 36, 2, 2);
  ctx.fillRect(cx - 10, 35, 21, 2);
  ctx.fillStyle = '#220c28';
  ctx.fillRect(cx - 8, 39, 17, 11);
  ctx.fillStyle = '#ffd848';
  ctx.fillRect(cx - 6, 42, 3, 5);
  ctx.fillRect(cx - 1, 42, 3, 5);
  ctx.fillRect(cx + 4, 42, 3, 5);

  // Nivel 3 (base principal)
  ctx.fillStyle = '#ff3040';
  ctx.fillRect(cx - 16, 52, 33, 3);
  ctx.fillStyle = '#ffd230';
  ctx.fillRect(cx - 17, 50, 2, 3); ctx.fillRect(cx + 16, 50, 2, 3);
  ctx.fillRect(cx - 13, 50, 27, 2);
  ctx.fillStyle = '#200a24';
  ctx.fillRect(cx - 12, 55, 25, 18);
  // Pilares carmesí y portal iluminado central
  ctx.fillStyle = '#ff2840';
  ctx.fillRect(cx - 12, 55, 2, 18);
  ctx.fillRect(cx + 11, 55, 2, 18);
  ctx.fillStyle = '#ffe868';
  ctx.fillRect(cx - 4, 61, 9, 12);
  ctx.fillStyle = '#fff8c8';
  ctx.fillRect(cx - 2, 63, 5, 10);
  // Ventanas laterales
  ctx.fillStyle = '#ff9c18';
  ctx.fillRect(cx - 9, 59, 3, 6);
  ctx.fillRect(cx + 7, 59, 3, 6);

  // Podio dorado luminoso
  ctx.fillStyle = '#ffd230';
  ctx.fillRect(cx - 15, 73, 31, 3);
  ctx.fillStyle = '#00f0ff';
  ctx.fillRect(cx - 17, 76, 35, 2);
}

// --- 11 · Live Combo Broadcast (COMBO ×N / 极速狂飙) ---
const V11_ITEMS = [
  { ch: '极', c: 0 }, { ch: '速', c: 0 }, { sep: 'DRIFT' },
  { ch: '狂', c: 1 }, { ch: '飙', c: 1 }, { sep: 'MAX!' },
  { ch: '漂', c: 0 }, { ch: '移', c: 1 }, { sep: 'TURBO' },
];

function drawVariant11(ctx, t, comboMult, comboPts, fmt) {
  if (comboMult >= 3) {
    // === MODO ERUPCIÓN DE COMBO EN DIRECTO ===
    const flash = Math.floor(t * 8.0) % 2 === 0;
    clearPanel(ctx, flash ? 'rgba(24, 4, 20, 0.88)' : 'rgba(26, 12, 2, 0.88)');

    // Rayos diagonales estroboscópicos oro y magenta
    const shift = Math.floor(t * 38) % 12;
    for (let y = 0; y < LO_H; y += 2) {
      for (let x = 0; x < LO_W; x += 2) {
        const band = ((x + y - shift) % 12 + 12) % 12;
        if (band < 4) {
          ctx.fillStyle = flash ? '#740858' : '#783c00';
          ctx.fillRect(x, y, 2, 2);
        }
      }
    }

    // Chispas explosivas detrás del multiplicador
    for (let s = 0; s < 10; s++) {
      const a = (s / 10) * TAU + t * 2.5;
      const rad = 8 + ((t * 24 + s * 4) % 16);
      const sx = Math.round(LO_W * 0.5 + Math.cos(a) * rad);
      const sy = Math.round(31 + Math.sin(a) * rad * 0.8);
      if (sx >= 2 && sx < LO_W - 2 && sy >= 14 && sy < 48) {
        ctx.fillStyle = s % 2 === 0 ? '#ffe848' : '#ff24d0';
        ctx.fillRect(sx, sy, 2, 2);
      }
    }

    // Luces perimetrales persiguiéndose a toda velocidad
    const chase = Math.floor(t * 18) % 4;
    for (let y = 0; y < LO_H; y += 2) {
      const hot = ((y >> 1) + chase) % 4 === 0;
      ctx.fillStyle = hot ? '#ffe840' : '#ff14b8';
      ctx.fillRect(0, y, 2, 2);
      ctx.fillRect(LO_W - 2, y, 2, 2);
    }
    for (let x = 0; x < LO_W; x += 2) {
      const hot = ((x >> 1) + chase) % 4 === 0;
      ctx.fillStyle = hot ? '#ffe840' : '#ff14b8';
      ctx.fillRect(x, 0, 2, 2);
      ctx.fillRect(x, LO_H - 2, 2, 2);
    }

    // Banda superior COMBO parpadeante
    ctx.fillStyle = flash ? '#ff18b8' : '#ff9800';
    ctx.fillRect(3, 4, LO_W - 6, 11);
    drawPxText(ctx, 'COMBO', LO_W / 2, 10, 1, '#ffffff', '#680038');

    // Multiplicador GIGANTE ×N
    const multStr = '×' + Math.min(99, Math.floor(comboMult));
    const mScale = multStr.length <= 2 ? 3 : 2;
    drawPxText(
      ctx,
      multStr,
      LO_W / 2,
      30,
      mScale,
      flash ? '#fff480' : '#ffffff',
      flash ? '#ff14b8' : '#ff7800'
    );

    // Caracteres chinos gigantes 漂 移 pulsando al ritmo del combo
    const gCore = flash ? '#ff90f0' : '#ffe860';
    const gHalo = flash ? '#ff10b0' : '#ff4800';
    drawGlyphCentered(ctx, '漂', 14, 59, 22, gCore, gHalo, '#ffffff');
    drawGlyphCentered(ctx, '移', 34, 59, 22, gCore, gHalo, '#ffffff');

    // Banda inferior: puntuación formateada en directo
    ctx.fillStyle = flash ? '#38042c' : '#3a1a00';
    ctx.fillRect(3, 75, LO_W - 6, 15);
    ctx.fillStyle = flash ? '#ffe840' : '#ff24d0';
    ctx.fillRect(3, 75, LO_W - 6, 1);
    ctx.fillRect(3, 89, LO_W - 6, 1);

    const ptsLabel = comboPts > 0 ? String(fmt(Math.round(comboPts))).slice(0, 7) : 'MAX!!';
    drawPxText(ctx, ptsLabel, LO_W / 2, 82, 1, '#ffe860', '#ff14a8');
    return;
  }

  // === MODO SHOWCASE ARCADE: CARMESÍ, ORO Y FUEGOS ARTIFICIALES ===
  clearPanel(ctx, 'rgba(18, 4, 12, 0.82)');

  // Fuegos artificiales dorados y carmesí en el fondo
  for (let f = 0; f < 2; f++) {
    const u = ((t * 0.55 + f * 0.5) % 1);
    const fx = f === 0 ? 12 : 36;
    const fy = f === 0 ? 24 : 70;
    const rad = 2 + u * 13;
    for (let r = 0; r < 8; r++) {
      const a = (r / 8) * TAU;
      const px = Math.round(fx + Math.cos(a) * rad);
      const py = Math.round(fy + Math.sin(a) * rad);
      if (px >= 2 && px < LO_W - 2 && py >= 2 && py < LO_H - 2) {
        ctx.fillStyle = u < 0.45 ? '#ffe858' : '#ff2850';
        ctx.fillRect(px, py, 2, 2);
      }
    }
  }

  // Luces arcade perimetrales carmesí y oro
  const chase = Math.floor(t * 10) % 6;
  for (let y = 0; y < LO_H; y += 2) {
    ctx.fillStyle = ((y >> 1) + chase) % 6 < 3 ? '#ff2044' : '#ffd838';
    ctx.fillRect(1, y, 2, 2);
    ctx.fillRect(LO_W - 3, y, 2, 2);
  }
  ctx.fillStyle = '#ffd838';
  ctx.fillRect(1, 1, LO_W - 2, 2);
  ctx.fillRect(1, LO_H - 3, LO_W - 2, 2);

  // Desplazamiento vertical gigante: 极速 · 狂飙 · 漂移
  const step = 36;
  const totalH = V11_ITEMS.length * step;
  const scroll = (t * 18) % totalH;

  for (let i = 0; i < V11_ITEMS.length; i++) {
    let yPos = i * step - scroll;
    while (yPos < -step) yPos += totalH;
    while (yPos > LO_H + step) yPos -= totalH;
    if (yPos < -22 || yPos > LO_H + 22) continue;

    const item = V11_ITEMS[i];
    if (item.sep) {
      const iy = Math.round(yPos);
      ctx.fillStyle = '#400818';
      ctx.fillRect(4, iy - 6, LO_W - 8, 13);
      ctx.fillStyle = '#ffd838';
      ctx.fillRect(4, iy - 6, LO_W - 8, 1);
      ctx.fillRect(4, iy + 6, LO_W - 8, 1);
      drawPxText(ctx, item.sep, LO_W / 2, iy, 1, '#fff8c0', '#ff1848');
    } else if (item.c === 0) {
      drawGlyphCentered(ctx, item.ch, LO_W / 2, yPos, 32, '#ffd840', '#ff1c38', '#fff8cc');
    } else {
      drawGlyphCentered(ctx, item.ch, LO_W / 2, yPos, 32, '#ff68a8', '#ff1058', '#ffe4f0');
    }
  }
}

const ATLAS_DRAWERS = [
  drawVariant0,
  drawVariant1,
  drawVariant2,
  drawVariant3,
  drawVariant4,
  drawVariant5,
  drawVariant6,
  drawVariant7,
  drawVariant8,
  drawVariant9,
  drawVariant10,
  null, // 11 = combo (lienzo propio)
  ...GRID_DRAWERS, // 12..31
];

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
