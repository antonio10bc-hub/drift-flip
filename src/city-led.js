// Drift Flip · Fachadas LED animadas estilo Chongqing (pixel-art chino nocturno en rascacielos).
// Arquitectura: máximo 4 draw calls en total (una BufferGeometry fusionada por variante 0..3).
import * as THREE from 'three';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

const LO_W = 48;
const LO_H = 96;
const HI_W = 96;
const HI_H = 192;
const CJK_FONT = '"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", "Heiti SC", sans-serif';

// Fuente pixel-art 5x7 hecha a mano para texto arcade ultra nítido (DRIFT, COMBO, ×N, 2099...)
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
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

function drawPxText(ctx, text, cx, cy, scale, color, haloColor) {
  const s = String(text).toUpperCase();
  const charW = 5 * scale;
  const gap = scale;
  const totalW = s.length * (charW + gap) - gap;
  const x0 = Math.round(cx - totalW / 2);
  const y0 = Math.round(cy - (7 * scale) / 2);

  if (haloColor) {
    ctx.fillStyle = haloColor;
    for (let ci = 0; ci < s.length; ci++) {
      const g = PX5[s[ci]] || PX5[' '];
      const gx = x0 + ci * (charW + gap);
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
    for (let r = 0; r < 7; r++) {
      const row = g[r];
      for (let c = 0; c < 5; c++) {
        if (row[c] === '1') ctx.fillRect(gx + c * scale, y0 + r * scale, scale, scale);
      }
    }
  }
}

// Caché de caracteres chinos convertidos a sprites pixel-art 100% nítidos (umbralizado binario + halo neón 1px)
const glyphCache = new Map();
let scratchCv = null;
let scratchCtx = null;

function getPixelGlyph(ch, boxSize, coreColor, haloColor, topColor) {
  const key = `${ch}|${boxSize}|${coreColor}|${haloColor || ''}|${topColor || ''}`;
  let cached = glyphCache.get(key);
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

  const img = sctx.getImageData(0, 0, dim, dim).data;
  const mask = new Uint8Array(dim * dim);
  let minX = dim, minY = dim, maxX = -1, maxY = -1;

  for (let y = 0; y < dim; y++) {
    for (let x = 0; x < dim; x++) {
      const a = img[(y * dim + x) * 4 + 3];
      if (a >= 92) {
        mask[y * dim + x] = 1;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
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
    const r = Math.floor(boxSize * 0.36);
    if (haloColor) {
      octx.fillStyle = haloColor;
      octx.fillRect(m - r - 1, m - r - 1, r * 2 + 2, r * 2 + 2);
    }
    octx.fillStyle = coreColor;
    octx.fillRect(m - r + 2, m - r + 2, r * 2 - 4, r * 2 - 4);
    glyphCache.set(key, out);
    return out;
  }

  // Centrar exactamente la caja de tinta real dentro del sprite
  const ox = Math.round((dim - (maxX - minX + 1)) / 2) - minX;
  const oy = Math.round((dim - (maxY - minY + 1)) / 2) - minY;
  const midY = (minY + maxY) * 0.5;

  // Halo neón saturado 1px (4-vecinos + esquinas suaves para activar el bloom de render.js)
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

  // Núcleo binario ultra nítido (con brillo superior opcional tipo LED degradado)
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

// Máscara compartida de matriz LED arquitectónica (lamas horizontales y montantes cada 4px)
function buildLouverMask() {
  const cv = document.createElement('canvas');
  cv.width = HI_W;
  cv.height = HI_H;
  const ctx = cv.getContext('2d');
  // Lamas horizontales cada 4px (aspecto inconfundible de fachada LED de rascacielos)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
  for (let y = 0; y < HI_H; y += 4) ctx.fillRect(0, y, HI_W, 1);
  // Sub-línea LED sutil intermedia
  ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
  for (let y = 2; y < HI_H; y += 4) ctx.fillRect(0, y, HI_W, 1);
  // Montantes verticales de muro cortina cada 4px
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  for (let x = 0; x < HI_W; x += 4) ctx.fillRect(x, 0, 1, HI_H);
  return cv;
}

// Fusionar todos los quads de una misma variante en una única BufferGeometry (1 draw call)
function buildMergedFacadeGeo(list) {
  const n = list.length;
  const pos = new Float32Array(n * 4 * 3);
  const uv = new Float32Array(n * 4 * 2);
  const idx = n * 4 > 65535 ? new Uint32Array(n * 6) : new Uint16Array(n * 6);

  for (let i = 0; i < n; i++) {
    const f = list[i];
    const yaw = f.yaw || 0;
    const hw = (f.w || 16) * 0.5;
    const hh = (f.h || 32) * 0.5;
    // PlaneGeometry(w, h) rotado en Y por yaw: right = (cos, 0, -sin), up = (0, 1, 0), normal = (sin, 0, cos)
    const rx = Math.cos(yaw) * hw;
    const rz = -Math.sin(yaw) * hw;
    const x = f.x;
    const y = f.y;
    const z = f.z;

    const v0 = i * 4;
    const p0 = v0 * 3;
    const u0 = v0 * 2;
    const t0 = i * 6;

    // 0: BL (u=0, v=0)
    pos[p0] = x - rx;     pos[p0 + 1] = y - hh; pos[p0 + 2] = z - rz;
    uv[u0] = 0;           uv[u0 + 1] = 0;
    // 1: BR (u=1, v=0)
    pos[p0 + 3] = x + rx; pos[p0 + 4] = y - hh; pos[p0 + 5] = z + rz;
    uv[u0 + 2] = 1;       uv[u0 + 3] = 0;
    // 2: TR (u=1, v=1)
    pos[p0 + 6] = x + rx; pos[p0 + 7] = y + hh; pos[p0 + 8] = z + rz;
    uv[u0 + 4] = 1;       uv[u0 + 5] = 1;
    // 3: TL (u=0, v=1)
    pos[p0 + 9] = x - rx; pos[p0 + 10] = y + hh; pos[p0 + 11] = z - rz;
    uv[u0 + 6] = 0;       uv[u0 + 7] = 1;

    // Triángulos CCW mirando hacia fuera (+normal): (BL, BR, TR) y (BL, TR, TL)
    idx[t0] = v0;     idx[t0 + 1] = v0 + 1; idx[t0 + 2] = v0 + 2;
    idx[t0 + 3] = v0; idx[t0 + 4] = v0 + 2; idx[t0 + 5] = v0 + 3;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeBoundingSphere();
  return geo;
}

// Dibujar un farolillo chino pixel-art (5x7)
function drawPixelLantern(ctx, x, y, pulse) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  // Remate superior dorado
  ctx.fillStyle = '#ffcc22';
  ctx.fillRect(ix + 1, iy, 3, 1);
  // Cuerpo rojo brillante
  ctx.fillStyle = pulse ? '#ff2a3c' : '#e01028';
  ctx.fillRect(ix, iy + 1, 5, 4);
  // Núcleo dorado interior
  ctx.fillStyle = pulse ? '#ffe878' : '#ffaa22';
  ctx.fillRect(ix + 1, iy + 2, 3, 2);
  // Base y borla colgante
  ctx.fillStyle = '#ffcc22';
  ctx.fillRect(ix + 1, iy + 5, 3, 1);
  ctx.fillStyle = '#ff6a00';
  ctx.fillRect(ix + 2, iy + 6, 1, 2);
}

// ==================== RENDERIZADORES DE LAS 4 VARIANTES CHONGQING ====================

// Variante 0 · Imperial Chongqing Carmesí y Oro (重庆 · 洪崖洞 · 山城)
const V0_ITEMS = [
  { ch: '重' }, { ch: '庆' }, { sep: 1 },
  { ch: '洪' }, { ch: '崖' }, { ch: '洞' }, { sep: 1 },
  { ch: '山' }, { ch: '城' }, { sep: 1 },
];

function drawVariant0(ctx, t) {
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, LO_W, LO_H);

  // Ondas carmesí pulsantes ascendentes
  for (let y = 0; y < LO_H; y += 2) {
    const w = Math.sin(y * 0.14 - t * 2.4) * 0.5 + 0.5;
    const w2 = Math.sin(y * 0.06 + t * 1.1) * 0.5 + 0.5;
    if (w > 0.35) {
      const k = (w - 0.35) / 0.65;
      const r = Math.round(58 + 130 * k * (0.65 + 0.35 * w2));
      const g = Math.round(8 + 26 * k * k);
      const b = Math.round(14 + 20 * k);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(3, y, LO_W - 6, 2);
    }
  }

  // Farolillos chinos pixel-art flotando hacia arriba
  for (let i = 0; i < 4; i++) {
    const lx = i % 2 === 0 ? 4 + (i * 3) % 5 : LO_W - 9 - (i * 2) % 4;
    const ly = LO_H - (((t * (7 + i * 1.4) + i * 26) % (LO_H + 14)) - 7);
    drawPixelLantern(ctx, lx, ly, Math.floor(t * 3 + i) % 2 === 0);
  }

  // Rieles laterales dorados estilo celosía Hongyadong
  const railShift = Math.floor(t * 10) % 8;
  for (let y = 0; y < LO_H; y++) {
    const on = ((y + railShift) & 7) < 5;
    ctx.fillStyle = on ? '#ff9918' : '#7a1020';
    ctx.fillRect(1, y, 2, 1);
    ctx.fillRect(LO_W - 3, y, 2, 1);
  }
  // Remates de alero dorado arriba y abajo
  ctx.fillStyle = '#ffcc28';
  ctx.fillRect(1, 1, LO_W - 2, 2);
  ctx.fillRect(1, LO_H - 3, LO_W - 2, 2);
  ctx.fillStyle = '#ff2038';
  ctx.fillRect(3, 3, LO_W - 6, 1);
  ctx.fillRect(3, LO_H - 4, LO_W - 6, 1);

  // Texto gigante chino desplazándose verticalmente: 重庆 · 洪崖洞 · 山城
  const step = 36;
  const totalH = V0_ITEMS.length * step;
  const scroll = (t * 16) % totalH;

  for (let i = 0; i < V0_ITEMS.length; i++) {
    let cy = i * step - scroll;
    while (cy < -step) cy += totalH;
    while (cy > LO_H + step) cy -= totalH;
    if (cy < -24 || cy > LO_H + 24) continue;

    const item = V0_ITEMS[i];
    if (item.sep) {
      // Separador de nube/linterna dorada
      const iy = Math.round(cy);
      ctx.fillStyle = '#ff2838';
      ctx.fillRect(10, iy - 2, LO_W - 20, 5);
      ctx.fillStyle = '#ffd848';
      ctx.fillRect(13, iy - 1, LO_W - 26, 3);
      ctx.fillStyle = '#fff8c8';
      ctx.fillRect(21, iy - 1, 6, 3);
    } else {
      drawGlyphCentered(ctx, item.ch, LO_W / 2, cy, 34, '#ffd440', '#ff1c34', '#fff7c8');
    }
  }
}

// Variante 1 · Cyberpunk Drift Cian y Magenta (漂移 · 极速 · 霓虹)
const V1_ITEMS = [
  { ch: '漂', c: 0 }, { ch: '移', c: 0 }, { sep: 'DRIFT', c: 1 },
  { ch: '极', c: 1 }, { ch: '速', c: 1 }, { sep: 'TURBO', c: 0 },
  { ch: '霓', c: 0 }, { ch: '虹', c: 1 }, { sep: 'NEON', c: 1 },
];

function drawVariant1(ctx, t) {
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, LO_W, LO_H);

  // Chevrones de velocidad descendiendo en neón (periodo 32 = 2×16 para alternar color sin parpadeo)
  const chevShift = Math.floor(t * 22) % 32;
  for (let row = -2; row < 9; row++) {
    const y = row * 16 + chevShift - 16;
    if (y > LO_H + 8 || y < -24) continue;
    const alt = (row & 1) === 0;
    ctx.fillStyle = alt ? '#004e7a' : '#580a5c';
    for (let dx = 0; dx < 18; dx += 2) {
      const yy = Math.round(y + dx * 0.5);
      ctx.fillRect(LO_W / 2 - 2 - dx, yy, 2, 2);
      ctx.fillRect(LO_W / 2 + dx, yy, 2, 2);
    }
  }

  // Barras de ecualizador neón en los laterales
  for (let i = 0; i < 12; i++) {
    const y = 6 + i * 7;
    const lv = Math.floor(2 + Math.abs(Math.sin(t * 4.8 + i * 0.85)) * 7);
    for (let b = 0; b < lv; b++) {
      ctx.fillStyle = b > 5 ? '#ff24d0' : b > 2 ? '#8038ff' : '#00ecff';
      ctx.fillRect(1 + b, y, 1, 4);
      ctx.fillRect(LO_W - 2 - b, y, 1, 4);
    }
  }

  // Ecualizador vertical en la base del edificio
  for (let c = 0; c < 10; c++) {
    const bh = Math.floor(4 + Math.abs(Math.sin(t * 5.6 + c * 0.9)) * 12);
    const bx = 4 + c * 4;
    for (let k = 0; k < bh; k += 2) {
      ctx.fillStyle = k > 8 ? '#ff24d0' : '#00f0ff';
      ctx.fillRect(bx, LO_H - 2 - k, 3, 1);
    }
  }

  // Barrido láser cian descendente
  const scanY = Math.floor((t * 38) % LO_H);
  ctx.fillStyle = 'rgba(0, 240, 255, 0.35)';
  ctx.fillRect(0, scanY, LO_W, 2);

  // Texto vertical gigante: 漂移 · 极速 · 霓虹
  const step = 36;
  const totalH = V1_ITEMS.length * step;
  const scroll = (t * 19) % totalH;

  for (let i = 0; i < V1_ITEMS.length; i++) {
    let cy = i * step - scroll;
    while (cy < -step) cy += totalH;
    while (cy > LO_H + step) cy -= totalH;
    if (cy < -24 || cy > LO_H + 24) continue;

    const item = V1_ITEMS[i];
    if (item.sep) {
      const iy = Math.round(cy);
      ctx.fillStyle = item.c ? '#ff1ec8' : '#00e8ff';
      ctx.fillRect(5, iy - 6, LO_W - 10, 1);
      ctx.fillRect(5, iy + 6, LO_W - 10, 1);
      drawPxText(ctx, item.sep, LO_W / 2, iy, 1, '#ffffff', item.c ? '#ff1ec8' : '#00d8ff');
    } else if (item.c === 0) {
      drawGlyphCentered(ctx, item.ch, LO_W / 2, cy, 34, '#70f8ff', '#00a8ff', '#e4ffff');
    } else {
      drawGlyphCentered(ctx, item.ch, LO_W / 2, cy, 34, '#ff78e8', '#ff10b8', '#ffe4ff');
    }
  }
}

// Variante 2 · Ola Dorada del Río y Skyline 2099 (夜城 · 天空 · 重庆)
const V2_ITEMS = [
  { ch: '夜' }, { ch: '城' }, { sep: '2099' },
  { ch: '天' }, { ch: '空' }, { sep: 'SKY' },
  { ch: '重' }, { ch: '庆' }, { sep: 'CQ' },
];

function drawVariant2(ctx, t) {
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, LO_W, LO_H);

  // Columnas de luz arquitectónicas sutiles en verde jade oscuro
  for (let x = 6; x < LO_W; x += 12) {
    const glow = Math.sin(t * 2.0 + x * 0.3) * 0.5 + 0.5;
    ctx.fillStyle = `rgb(0, ${Math.round(28 + 38 * glow)}, ${Math.round(30 + 36 * glow)})`;
    ctx.fillRect(x, 0, 2, LO_H);
  }

  // Cintas sinusoidales pixel-art ámbar dorado y jade (ríos Yangtsé y Jialing)
  for (let band = 0; band < 4; band++) {
    const baseY = 14 + band * 23;
    const isGold = band % 2 === 0;
    for (let x = 0; x < LO_W; x++) {
      const wy = Math.round(
        baseY +
        Math.sin(x * 0.16 + t * (2.6 + band * 0.35) + band * 1.4) * 5.5 +
        Math.cos(x * 0.09 - t * 1.8 + band) * 2.5
      );
      ctx.fillStyle = isGold ? '#9e4400' : '#006858';
      ctx.fillRect(x, wy - 2, 1, 5);
      ctx.fillStyle = isGold ? '#ffaa00' : '#00e898';
      ctx.fillRect(x, wy - 1, 1, 3);
      ctx.fillStyle = isGold ? '#fff098' : '#98ffdf';
      ctx.fillRect(x, wy, 1, 1);
    }
  }

  // Destellos estelares pixel-art parpadeando
  for (let s = 0; s < 6; s++) {
    const sx = (s * 17 + 7) % (LO_W - 6) + 3;
    const sy = (s * 29 + 11) % (LO_H - 16) + 8;
    const on = Math.sin(t * 4.2 + s * 2.1) > 0.35;
    if (on) {
      ctx.fillStyle = s % 2 ? '#00ffc0' : '#ffe060';
      ctx.fillRect(sx - 1, sy, 3, 1);
      ctx.fillRect(sx, sy - 1, 1, 3);
    }
  }

  // Franja superior e inferior Skyline 2099
  ctx.fillStyle = '#003834';
  ctx.fillRect(0, 0, LO_W, 10);
  ctx.fillStyle = '#00e898';
  ctx.fillRect(0, 10, LO_W, 1);
  drawPxText(ctx, 'CQ 2099', LO_W / 2, 5, 1, '#ffe878', '#ff7800');

  ctx.fillStyle = '#381e00';
  ctx.fillRect(0, LO_H - 10, LO_W, 10);
  ctx.fillStyle = '#ffaa00';
  ctx.fillRect(0, LO_H - 11, LO_W, 1);
  drawPxText(ctx, 'SKYLINE', LO_W / 2, LO_H - 5, 1, '#98ffe0', '#00a878');

  // Texto chino majestuoso en la franja central (entre y=12 y y=84)
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 11, LO_W, LO_H - 22);
  ctx.clip();

  const step = 36;
  const totalH = V2_ITEMS.length * step;
  const scroll = (t * 14) % totalH;

  for (let i = 0; i < V2_ITEMS.length; i++) {
    let cy = i * step - scroll;
    while (cy < -step) cy += totalH;
    while (cy > LO_H + step) cy -= totalH;
    if (cy < -18 || cy > LO_H + 18) continue;

    const item = V2_ITEMS[i];
    if (item.sep) {
      drawPxText(ctx, item.sep, LO_W / 2, cy, 1, '#fff4b0', '#00b880');
    } else {
      drawGlyphCentered(ctx, item.ch, LO_W / 2, cy, 32, '#ffd850', '#ff6800', '#fff9cc');
    }
  }
  ctx.restore();
}

// Variante 3 · MEGAFACHADA REACTIVA AL COMBO EN DIRECTO (狂飙 · DRIFT · 重庆  ⇄  ×N · 漂移 · COMBO)
const V3_ITEMS = [
  { ch: '狂', c: 0 }, { ch: '飙', c: 0 }, { sep: 'DRIFT' },
  { ch: '重', c: 1 }, { ch: '庆', c: 1 }, { sep: 'TURBO' },
];

function drawVariant3(ctx, t, comboMult, comboPts, fmt) {
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, LO_W, LO_H);

  if (comboMult >= 3) {
    // === MODO ERUPCIÓN DE COMBO EN DIRECTO ===
    const flash = Math.floor(t * 7.5) % 2 === 0;

    // Rayos diagonales estroboscópicos oro y magenta por toda la torre
    const shift = Math.floor(t * 36) % 12;
    for (let y = 0; y < LO_H; y += 2) {
      for (let x = 0; x < LO_W; x += 2) {
        const band = ((x + y - shift) % 12 + 12) % 12;
        if (band < 4) {
          ctx.fillStyle = flash ? '#5c0848' : '#5e3200';
          ctx.fillRect(x, y, 2, 2);
        }
      }
    }

    // Luces perimetrales persiguiéndose a toda velocidad
    const chase = Math.floor(t * 16) % 4;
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

    // Banda superior: COMBO parpadeante
    ctx.fillStyle = flash ? '#ff18b8' : '#ff9800';
    ctx.fillRect(3, 4, LO_W - 6, 11);
    drawPxText(ctx, 'COMBO', LO_W / 2, 10, 1, '#ffffff', '#680038');

    // Multiplicador GIGANTE ×N en el tercio superior
    const multStr = '×' + Math.min(99, Math.floor(comboMult));
    const mScale = multStr.length <= 2 ? 3 : 2;
    drawPxText(
      ctx,
      multStr,
      LO_W / 2,
      30,
      mScale,
      flash ? '#fff480' : '#ffffff',
      flash ? '#ff14b8' : '#ff8800'
    );

    // Caracteres chinos gigantes 漂 移 pulsando al ritmo del combo
    const gCore = flash ? '#ff90f0' : '#ffe860';
    const gHalo = flash ? '#ff10b0' : '#ff5500';
    drawGlyphCentered(ctx, '漂', 14, 59, 22, gCore, gHalo, '#ffffff');
    drawGlyphCentered(ctx, '移', 34, 59, 22, gCore, gHalo, '#ffffff');

    // Banda inferior: puntuación en directo o barra de energía del combo
    ctx.fillStyle = flash ? '#300428' : '#321800';
    ctx.fillRect(3, 75, LO_W - 6, 15);
    ctx.fillStyle = flash ? '#ffe840' : '#ff24d0';
    ctx.fillRect(3, 75, LO_W - 6, 1);
    ctx.fillRect(3, 89, LO_W - 6, 1);

    const ptsLabel = comboPts > 0 ? String(fmt(Math.round(comboPts))).slice(0, 7) : 'MAX!!';
    drawPxText(ctx, ptsLabel, LO_W / 2, 82, 1, '#ffe860', '#ff14a8');
    return;
  }

  // === MODO NORMAL: CORAL Y TURQUESA CON ANILLOS NEÓN EXPANSIVOS ===
  const cx = LO_W * 0.5;
  const cy = LO_H * 0.5;
  for (let rIdx = 0; rIdx < 4; rIdx++) {
    const rad = ((t * 14 + rIdx * 12) % 48) + 3;
    const isCoral = rIdx % 2 === 0;
    ctx.fillStyle = isCoral ? '#c82048' : '#009e94';
    const steps = Math.max(16, Math.round(rad * 2.4));
    for (let k = 0; k < steps; k++) {
      const a = (k / steps) * TAU;
      const px = Math.round(cx + Math.cos(a) * rad * 0.72);
      const py = Math.round(cy + Math.sin(a) * rad * 1.18);
      if (px >= 2 && px < LO_W - 2 && py >= 2 && py < LO_H - 2) {
        ctx.fillRect(px, py, 2, 2);
      }
    }
  }

  // Esquinas HUD luminosas en turquesa y coral
  ctx.fillStyle = '#00f0d8';
  ctx.fillRect(1, 1, 8, 2); ctx.fillRect(1, 1, 2, 8);
  ctx.fillRect(LO_W - 9, 1, 8, 2); ctx.fillRect(LO_W - 3, 1, 2, 8);
  ctx.fillStyle = '#ff3858';
  ctx.fillRect(1, LO_H - 3, 8, 2); ctx.fillRect(1, LO_H - 9, 2, 8);
  ctx.fillRect(LO_W - 9, LO_H - 3, 8, 2); ctx.fillRect(LO_W - 3, LO_H - 9, 2, 8);

  // Texto vertical: 狂飙 · DRIFT · 重庆
  const step = 36;
  const totalH = V3_ITEMS.length * step;
  const scroll = (t * 17) % totalH;

  for (let i = 0; i < V3_ITEMS.length; i++) {
    let yPos = i * step - scroll;
    while (yPos < -step) yPos += totalH;
    while (yPos > LO_H + step) yPos -= totalH;
    if (yPos < -24 || yPos > LO_H + 24) continue;

    const item = V3_ITEMS[i];
    if (item.sep) {
      const iy = Math.round(yPos);
      ctx.fillStyle = '#003838';
      ctx.fillRect(4, iy - 6, LO_W - 8, 13);
      ctx.fillStyle = '#00f0d8';
      ctx.fillRect(4, iy - 6, LO_W - 8, 1);
      ctx.fillRect(4, iy + 6, LO_W - 8, 1);
      drawPxText(ctx, item.sep, LO_W / 2, iy, 1, '#fff4b8', '#ff2850');
    } else if (item.c === 0) {
      drawGlyphCentered(ctx, item.ch, LO_W / 2, yPos, 34, '#ff7888', '#ff1848', '#ffe4d0');
    } else {
      drawGlyphCentered(ctx, item.ch, LO_W / 2, yPos, 34, '#70fff0', '#00c8b8', '#e8ffff');
    }
  }
}

export function createLedFacades({ world, facades = [], fmt = n => String(n) }) {
  if (!world || !facades || !facades.length) {
    return { update() {}, setNight() {} };
  }

  // Agrupar fachadas por variante (0..3) → máximo 4 draw calls totales
  const buckets = [[], [], [], []];
  for (let i = 0; i < facades.length; i++) {
    const f = facades[i];
    if (!f) continue;
    const v = (((f.variant | 0) % 4) + 4) % 4;
    buckets[v].push(f);
  }

  const root = new THREE.Group();
  root.userData.noMini = true;
  root.userData.dyn = true;
  world.add(root);

  const louverMask = buildLouverMask();
  const variants = [];

  for (let v = 0; v < 4; v++) {
    const list = buckets[v];
    if (!list.length) continue;

    const loCv = document.createElement('canvas');
    loCv.width = LO_W;
    loCv.height = LO_H;
    const loCtx = loCv.getContext('2d');
    loCtx.imageSmoothingEnabled = false;

    const hiCv = document.createElement('canvas');
    hiCv.width = HI_W;
    hiCv.height = HI_H;
    const hiCtx = hiCv.getContext('2d');
    hiCtx.imageSmoothingEnabled = false;

    const tex = new THREE.CanvasTexture(hiCv);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.NoColorSpace;

    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: true,
      side: THREE.FrontSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    const geo = buildMergedFacadeGeo(list);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData.noMini = true;
    mesh.userData.dyn = true;
    mesh.visible = false;
    root.add(mesh);

    variants.push({ v, loCv, loCtx, hiCv, hiCtx, tex, mat, mesh });
  }

  if (!variants.length) {
    return { update() {}, setNight() {} };
  }

  let nightK = 0;
  let baseOp = 0;
  let acc = 0;
  let clock = 0;
  let dirty = true;
  let lastComboMult = 0;

  function renderAll(t, comboMult, comboPts) {
    for (let i = 0; i < variants.length; i++) {
      const slot = variants[i];
      if (slot.v === 0) drawVariant0(slot.loCtx, t);
      else if (slot.v === 1) drawVariant1(slot.loCtx, t);
      else if (slot.v === 2) drawVariant2(slot.loCtx, t);
      else drawVariant3(slot.loCtx, t, comboMult, comboPts, fmt);

      slot.hiCtx.imageSmoothingEnabled = false;
      slot.hiCtx.drawImage(slot.loCv, 0, 0, HI_W, HI_H);
      slot.hiCtx.drawImage(louverMask, 0, 0);
      slot.tex.needsUpdate = true;

      // En erupción de combo, la variante 3 brilla un poco más para destacar
      if (slot.v === 3 && baseOp > 0) {
        slot.mat.opacity = comboMult >= 3 ? Math.min(1, baseOp + 0.08) : baseOp;
      }
    }
  }

  function setNight(k) {
    const prevVisible = nightK > 0.12;
    nightK = clamp(k || 0, 0, 1);
    const on = nightK > 0.12;

    if (!on) {
      baseOp = 0;
      for (let i = 0; i < variants.length; i++) {
        variants[i].mat.opacity = 0;
        variants[i].mesh.visible = false;
      }
      return;
    }

    // Golden Hour (~0.45 → ~0.25 sutil) hasta Hora Azul / Noche Neón / Lluvia (1.0 → 0.92 luminoso)
    const u = clamp((nightK - 0.12) / 0.88, 0, 1);
    baseOp = 0.14 + 0.78 * u * u;

    for (let i = 0; i < variants.length; i++) {
      const slot = variants[i];
      slot.mat.opacity = (slot.v === 3 && lastComboMult >= 3) ? Math.min(1, baseOp + 0.08) : baseOp;
      slot.mesh.visible = true;
    }

    if (!prevVisible) {
      dirty = true;
      renderAll(clock, lastComboMult, 0);
      dirty = false;
      acc = 0;
    }
  }

  function update(dt, now, S, live) {
    if (nightK <= 0.15) return;

    const stepDt = dt > 0 && dt < 0.5 ? dt : 0.016;
    clock += stepDt;
    const t = typeof now === 'number' && Number.isFinite(now) ? now : clock;

    const inCombo = !!(live && S && S.combo && S.combo.mult >= 3);
    const comboMult = inCombo ? S.combo.mult : 0;
    const comboPts = inCombo ? (S.combo.pts || 0) * comboMult : 0;
    const comboChanged = comboMult !== lastComboMult;

    acc += stepDt;
    if (!dirty && !comboChanged && acc < 0.14) return;

    acc = 0;
    dirty = false;
    lastComboMult = comboMult;
    renderAll(t, comboMult, comboPts);
  }

  return { update, setNight };
}
