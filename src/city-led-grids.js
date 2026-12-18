// Drift Flip · Paneles LED pixel-art del barrio chino (variantes 12..31 del atlas de city-led.js).
// Cada panel es un .txt de src/led-panels/ con el formato que se pide a Gemini: rejilla de 96 líneas × 48
// caracteres (una letra por píxel, '.' = fondo), su leyenda «A = #rrggbb», y opcionalmente el texto chino
// aparte y un sprite de animación con sus fotogramas. El número del panel (PANEL #NN) fija su variante: 11 + NN.
// Para cambiar un panel basta con sustituir su .txt; lo que el .txt describe en prosa (dónde va el texto,
// dónde y a qué ritmo se mueve el sprite) está traducido a mano en CFG.
// Encima del dibujo, sin tocarlo: una franja clara barre el panel despacio, el texto late, algunos paneles
// sin sprite hacen titilar un color, y todo lo encendido derrama un halo de neón a sus vecinos.
const W = 48, H = 96;
const CJK_FONT = '"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", "Heiti SC", sans-serif';
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

// ---------- lectura de los .txt ----------
const RAW = import.meta.glob('./led-panels/*.txt', { query: '?raw', import: 'default', eager: true });
const hexOf = s => parseInt(s.slice(1), 16);
function parsePanel(txt) {
  const L = txt.split(/\r?\n/);
  const id = +((txt.match(/PANEL #(\d+)/) || [])[1] || 0);
  const grid = L.filter(l => /^[.A-Z]{48}$/.test(l)).slice(0, H);
  const legend = (from, to) => {
    const pal = {}; let on = false;
    for (const l of L) {
      if (l.startsWith(from)) { on = true; continue; }
      if (!on) continue;
      if (to && l.startsWith(to)) break;
      const m = l.match(/^([A-Z]) = (#[0-9a-fA-F]{6})/);
      if (m) pal[m[1]] = hexOf(m[2]); else if (Object.keys(pal).length && !l.trim()) break;
    }
    return pal;
  };
  const pal = legend('LEYENDA DE COLORES');
  const spal = legend('Leyenda del sprite');
  const frames = []; let cur = null;
  for (const l of L) {
    if (/^Fotograma \d+:/.test(l)) { cur = []; frames.push(cur); continue; }
    if (cur && /^[.A-Z]+$/.test(l)) cur.push(l); else if (cur && cur.length) cur = null;
  }
  return { id, grid, pal, spal, frames };
}
const PANELS = {};
for (const txt of Object.values(RAW)) { const p = parsePanel(txt); if (p.id && p.grid.length === H) PANELS[p.id] = p; }

// ---------- lo que cada .txt pide en prosa ----------
// text: caracteres en vertical, repartidos entre las filas y0..y1 y centrados entre las columnas x0..x1
// anim: instancias del sprite. x,y = esquina; seq = fotogramas, ms = cadencia; pause = segundos apagado tras
//       la secuencia; t0 = desfase; bob = sube y baja; path = [x0,y0,x1,y1] recorrido en dur s (cycle = periodo);
//       rand = fotograma al azar en cada paso; tl = [[fotograma, s], …] línea de tiempo; flipX / flipY = espejo
// blink: letra de la rejilla que titila (paneles sin sprite)
const CFG = {
  1: { anim: [{ x: 4, y: 18, seq: [0, 1, 2, 1], ms: 180, bob: 2 }] },
  2: { anim: [{ x: 34, y: 36, seq: [0, 1, 2, 1], ms: 220 }] },
  3: { text: { s: '重庆', y0: 14, y1: 80, c: 0xff00aa }, anim: [{ x: 0, y: 44, seq: [0, 1], ms: 400 }, { x: 40, y: 44, seq: [0, 1], ms: 400 }] },
  4: { text: { s: '洪崖洞', y0: 18, y1: 72, c: 0xff7b00 }, anim: [{ x: 4, y: 16, seq: [0, 1, 2, 1], ms: 300 }, { x: 36, y: 16, seq: [0, 1, 2, 1], ms: 300, t0: .45 }] },
  5: { anim: [{ path: [26, 38, 0, 66], dur: 2.4, seq: [0, 1], ms: 250 }] },
  6: { anim: [{ x: 18, y: 40, seq: [0, 1, 2], ms: 260 }] },
  7: { text: { s: '福', y0: 36, y1: 52, x0: 16, x1: 31, c: 0xffea00 }, anim: [{ x: 18, y: 76, seq: [1, 0, 2, 0], ms: 320 }] },
  8: { text: { s: '不夜城', y0: 14, y1: 80, c: 0x00f0ff }, anim: [{ x: 4, y: 12, seq: [0, 1, 2], ms: 140, pause: .5 }, { x: 34, y: 66, seq: [0, 1, 2], ms: 140, pause: .5, t0: .46 }] },
  9: { anim: [{ x: 18, y: 16, seq: [0, 1, 2], ms: 240 }] },
  10: { text: { s: '赛博朋克', y0: 12, y1: 82, c: 0x00f0ff }, anim: [{ path: [3, 84, 3, 10], dur: 1.8, cycle: 3.6, seq: [0, 1], ms: 120 }, { path: [37, 10, 37, 84], dur: 1.8, cycle: 3.6, t0: 1.8, seq: [0, 1], ms: 120, flipY: true }] },
  11: { blink: 'E' },
  12: { text: { s: '魔幻山城', y0: 10, y1: 68, x0: 8, x1: 33, c: 0x00ff66 }, blink: 'C' },
  13: { anim: [{ x: 10, y: 24, tl: [[0, 2.2], [1, .09], [2, .09], [1, .09], [0, .09]] }] },
  14: { text: { s: '未来世界', y0: 12, y1: 82, c: 0x00f0ff }, anim: [{ x: 4, y: 36, seq: [0, 1, 2, 3], ms: 160 }, { x: 36, y: 36, seq: [0, 1, 2, 3], ms: 160, flipX: true }] },
  15: { anim: [{ path: [4, 76, 4, 16], dur: 3, seq: [0, 1, 2], ms: 200 }, { path: [34, 76, 34, 16], dur: 3, t0: 1.5, seq: [0, 1, 2], ms: 200 }] },
  16: { text: { s: '吃火锅', y0: 14, y1: 78, c: 0xffea00, o: 0xff7b00 }, anim: [{ x: 4, y: 42, rand: true, ms: 150 }, { x: 36, y: 52, rand: true, ms: 150, t0: .07 }] },
  17: { blink: 'C' },
  18: { text: { s: '霓虹璀璨', y0: 12, y1: 82, c: 0xff00aa }, anim: [{ x: 2, y: 10, seq: [2, 0, 1, 0], ms: 220 }, { x: 36, y: 48, seq: [2, 0, 1, 0], ms: 220, t0: .3 }, { x: 2, y: 72, seq: [2, 0, 1, 0], ms: 220, t0: .6 }] },
  19: { blink: 'D' },
  20: { text: { s: '江湖重庆', y0: 14, y1: 82, c: 0xffea00 }, blink: 'C' },
};

// ---------- caracteres chinos reales, rasterizados con la fuente del sistema ----------
const gCache = new Map();
let gCv = null, gCtx = null;
function glyph(ch, size) {
  const key = ch + '|' + size;
  if (gCache.has(key)) return gCache.get(key);
  const dim = size * 2;
  if (!gCv) { gCv = document.createElement('canvas'); gCtx = gCv.getContext('2d', { willReadFrequently: true }); }
  if (gCv.width < dim) { gCv.width = gCv.height = dim; }
  gCtx.clearRect(0, 0, dim, dim);
  gCtx.fillStyle = '#fff'; gCtx.textAlign = 'center'; gCtx.textBaseline = 'middle';
  gCtx.font = `900 ${size}px ${CJK_FONT}`;
  gCtx.fillText(ch, dim / 2, dim / 2);
  const d = gCtx.getImageData(0, 0, dim, dim).data;
  let x0 = dim, y0 = dim, x1 = -1, y1 = -1;
  const m = new Uint8Array(dim * dim);
  for (let y = 0; y < dim; y++) for (let x = 0; x < dim; x++) if (d[(y * dim + x) * 4 + 3] >= 110) {
    m[y * dim + x] = 1; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  const g = x1 < 0 ? null : { dim, m, x0, y0, x1, y1 };
  gCache.set(key, g);
  return g;
}

// ---------- dibujo ----------
function prep(p) {
  const cfg = CFG[p.id] || {};
  const grid = new Array(W * H).fill(null);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const ch = p.grid[y][x]; if (ch !== '.') grid[y * W + x] = ch; }
  return { ...p, cfg, gridC: grid, acc: new Float32Array(W * H * 3), lit: new Uint8Array(W * H), img: null, txt: null };
}

// posiciones de los caracteres (una vez, cuando hay lienzo)
function layoutText(P) {
  const T = P.cfg.text; if (!T) return [];
  const chars = Array.from(T.s), n = chars.length, x0 = T.x0 ?? 12, x1 = T.x1 ?? 35;
  const slot = (T.y1 - T.y0 + 1) / n, size = Math.max(8, Math.floor(Math.min(slot - 1, x1 - x0 + 1)));
  const out = [];
  chars.forEach((ch, k) => {
    const g = glyph(ch, size); if (!g) return;
    const cx = (x0 + x1 + 1) / 2, cy = T.y0 + slot * (k + .5);
    out.push({ g, ox: Math.round(cx - (g.x0 + g.x1 + 1) / 2), oy: Math.round(cy - (g.y0 + g.y1 + 1) / 2) });
  });
  return out;
}

function frameAt(a, t, nF) {
  const tt = t + (a.t0 || 0);
  if (a.tl) {
    const tot = a.tl.reduce((s, e) => s + e[1], 0); let u = tt % tot;
    for (const [f, d] of a.tl) { if (u < d) return f; u -= d; }
    return a.tl[0][0];
  }
  if (a.rand) return Math.floor(hash(Math.floor(tt * 1000 / a.ms), a.x || 0) * nF) % nF;
  const seq = a.seq || [0], per = seq.length * a.ms / 1000 + (a.pause || 0), u = tt % per;
  const i = Math.floor(u * 1000 / a.ms);
  return i < seq.length ? seq[i] : -1;
}

function draw(P, ctx, t) {
  const { acc, lit, gridC, pal, cfg } = P;
  acc.fill(0); lit.fill(0);
  const set = (i, c, b) => { acc[i * 3] = ((c >> 16) & 255) * b; acc[i * 3 + 1] = ((c >> 8) & 255) * b; acc[i * 3 + 2] = (c & 255) * b; lit[i] = 1; };
  const mix = (c, w) => { const k = 1 - w; return (((((c >> 16) & 255) * k + 255 * w) | 0) << 16) | (((((c >> 8) & 255) * k + 255 * w) | 0) << 8) | (((c & 255) * k + 255 * w) | 0); };
  const scan = ((t * 16) % 140) - 22;
  // rejilla
  for (let y = 0; y < H; y++) {
    const wb = .22 * Math.max(0, 1 - Math.abs(y - scan) / 5);
    for (let x = 0; x < W; x++) {
      const i = y * W + x, ch = gridC[i]; if (!ch) continue;
      let b = .92;
      if (ch === cfg.blink) b = Math.sin(t * 3.4 + hash(x >> 2, y >> 2) * 6.283) > -.3 ? 1 : .35;
      set(i, wb > 0 ? mix(pal[ch] ?? 0xffffff, wb) : (pal[ch] ?? 0xffffff), b);
    }
  }
  // texto: contorno oscuro de su color (o el que pida el .txt) y núcleo que late y se aclara con la franja
  if (cfg.text) {
    if (!P.txt) P.txt = layoutText(P);
    const T = cfg.text, oc = T.o ?? (((((T.c >> 16) & 255) * .3) << 16) | ((((T.c >> 8) & 255) * .3) << 8) | ((T.c & 255) * .3)), pulse = .86 + .14 * Math.sin(t * 2.2);
    for (const { g, ox, oy } of P.txt) {
      for (let pass = 0; pass < 2; pass++) for (let gy = g.y0 - 1; gy <= g.y1 + 1; gy++) for (let gx = g.x0 - 1; gx <= g.x1 + 1; gx++) {
        const x = ox + gx, y = oy + gy; if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const on = gx >= 0 && gy >= 0 && gx < g.dim && gy < g.dim && g.m[gy * g.dim + gx];
        if (pass === 0 && !on) {
          let near = false;
          for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) { const u = gx + dx, v = gy + dy; if (u >= 0 && v >= 0 && u < g.dim && v < g.dim && g.m[v * g.dim + u]) { near = true; break; } }
          if (near) set(y * W + x, oc, 1);
        } else if (pass === 1 && on) {
          const wb = .5 * Math.max(0, 1 - Math.abs(y - scan) / 4);
          set(y * W + x, wb > 0 ? mix(T.c, wb) : T.c, pulse);
        }
      }
    }
  }
  // sprites animados
  if (cfg.anim && P.frames.length) {
    const nF = P.frames.length;
    for (const a of cfg.anim) {
      let x = a.x || 0, y = a.y || 0;
      if (a.path) {
        const cyc = a.cycle || a.dur, u = (t + (a.t0 || 0)) % cyc; if (u > a.dur) continue;
        const k = u / a.dur; x = a.path[0] + (a.path[2] - a.path[0]) * k; y = a.path[1] + (a.path[3] - a.path[1]) * k;
      }
      if (a.bob) y += Math.sin(t * 2.6) * a.bob;
      const f = frameAt(a, t, nF); if (f < 0 || !P.frames[f]) continue;
      const rows = P.frames[f], ix = Math.round(x), iy = Math.round(y), h = rows.length;
      for (let r = 0; r < h; r++) {
        const row = rows[a.flipY ? h - 1 - r : r], w = row.length;
        for (let c = 0; c < w; c++) {
          const ch = row[a.flipX ? w - 1 - c : c]; if (ch === '.') continue;
          const X = ix + c, Y = iy + r; if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
          set(Y * W + X, P.spal[ch] ?? pal[ch] ?? 0xffffff, 1);
        }
      }
    }
  }
  // volcado con halo de neón
  if (!P.img) P.img = ctx.createImageData(W, H);
  const d = P.img.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    let r = 0, g = 0, bl = 0;
    if (lit[i]) { r = acc[i * 3]; g = acc[i * 3 + 1]; bl = acc[i * 3 + 2]; }
    else {
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        const j = yy * W + xx; if (!lit[j]) continue;
        const k = dx && dy ? .08 : .17;
        r += acc[j * 3] * k; g += acc[j * 3 + 1] * k; bl += acc[j * 3 + 2] * k;
      }
    }
    const o = i * 4;
    d[o] = Math.min(255, 6 + r); d[o + 1] = Math.min(255, 8 + g); d[o + 2] = Math.min(255, 18 + bl);
    d[o + 3] = lit[i] ? 255 : Math.min(255, 199 + Math.max(r, g, bl) * .25);
  }
  ctx.putImageData(P.img, 0, 0);
}

export const GRID_FIRST = 12, GRID_COUNT = 20;
export const panelGrid = id => PANELS[id] || null;   // rejilla y leyenda tal cual (el espectáculo de drones de src/drones.js las usa)
// Dibujantes de las variantes 12..31 (panel NN → variante 11 + NN); si falta un .txt, su celda queda vacía
export const GRID_DRAWERS = Array.from({ length: GRID_COUNT }, (_, k) => {
  const p = PANELS[k + 1]; if (!p) return null;
  let P = null;
  return (ctx, t) => draw(P || (P = prep(p)), ctx, t);
});
