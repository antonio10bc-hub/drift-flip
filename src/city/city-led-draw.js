// Drift Flip · fachadas LED: medidas del atlas y lápices de píxel (letras, dibujos, líneas, glifos).

export const LO_W = 48;
export const LO_H = 96;
export const HI_W = 96;
export const HI_H = 192;

export const NUM_VARIANTS = 32;
export const COMBO_VARIANT = 11;
export const ATLAS_COLS = 8;
export const ATLAS_ROWS = 4;
export const ATLAS_W = HI_W * ATLAS_COLS; // 768
export const ATLAS_H = HI_H * ATLAS_ROWS; // 768
export const PAD_U = 1 / ATLAS_W;
export const PAD_V = 1 / ATLAS_H;

// Variantes puramente gráficas (sin texto) que admiten espejo horizontal si phase > 0.5
export const FLIPPABLE_VARIANTS = new Set([1, 2, 5, 6, 7, 8, 10]);

const CJK_FONT = '"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", "Heiti SC", sans-serif';

// Fuente pixel-art 5x7 hecha a mano para texto arcade ultra nítido
export const PX5 = {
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

export function clearPanel(ctx, backing = 'rgba(6, 8, 18, 0.78)') {
  ctx.clearRect(0, 0, LO_W, LO_H);
  ctx.fillStyle = backing;
  ctx.fillRect(0, 0, LO_W, LO_H);
}

export function drawPxText(ctx, text, cx, cy, scale, color, haloColor) {
  const s = String(text).toUpperCase();
  const charW = 5 * scale;
  const gap = scale;
  const totalW = s.length * (charW + gap) - gap;
  const x0 = Math.round(cx - totalW / 2);
  const y0 = Math.round(cy - (7 * scale) / 2);
  drawPxTextLeft(ctx, s, x0, y0, scale, color, haloColor);
}

export function drawPxTextLeft(ctx, text, x0, y0, scale, color, haloColor) {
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

export function drawSprite(ctx, rows, palette, x0, y0, scale = 1) {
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

export function drawPixelDisc(ctx, cx, cy, r, color) {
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

export function drawPixelLine(ctx, x0, y0, x1, y1, color, size = 1) {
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

export function drawGlyphCentered(ctx, ch, cx, cy, boxSize, coreColor, haloColor, topColor) {
  const sp = getPixelGlyph(ch, boxSize, coreColor, haloColor, topColor);
  ctx.drawImage(sp, Math.round(cx - sp.width / 2), Math.round(cy - sp.height / 2));
}

// Máscara compartida de matriz LED arquitectónica (lamas horizontales y montantes sutiles cada 4px)
export function buildLouverMask() {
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
