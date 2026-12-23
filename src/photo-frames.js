// Drift Flip · Marcos del modo foto: se pintan encima de la imagen, igual en el visor que en la foto guardada.
export const FRAMES = ['NO', 'REVISTA', 'POLAROID', 'PÓSTER'];
const INK = '#0f0f1b', RED = '#d83a4a', YEL = '#f2c230', FONT = "'Dela Gothic One', sans-serif", KANA = '写真特集 走り屋 ドリフト';

// la letra japonesa se carga aparte: sin esto, la primera foto saldría con otra
export const frameFont = () => document.fonts?.load('20px ' + FONT, KANA).catch(() => {});

// o: { car, cls, place } · x: contexto de un lienzo de W × H con la foto (o vacío, en el visor)
export function drawFrame(x, W, H, kind, o) {
  if (!kind) return;
  const u = Math.min(W, H) / 100, tall = H > W;
  const text = (s, px, py, size, col, { max = W, align = 'left', skew = 0, edge = 0 } = {}) => {   // encoge si no cabe
    x.font = size + 'px ' + FONT; const w = x.measureText(s).width; if (w > max) size *= max / w;
    x.save(); x.translate(px, py); if (skew) x.transform(1, 0, skew, 1, 0, 0); x.font = size + 'px ' + FONT; x.textAlign = align; x.textBaseline = 'alphabetic';
    if (edge) { x.lineWidth = edge; x.lineJoin = 'round'; x.strokeStyle = INK; x.strokeText(s, 0, 0); } x.fillStyle = col; x.fillText(s, 0, 0); x.restore(); return size;
  };
  const down = (s, px, py, size, col) => { [...s].forEach((c, i) => text(c, px, py + i * size * 1.08, size, col, { align: 'center', edge: size * .16 })); };
  x.save();
  if (FRAMES[kind] === 'REVISTA') {
    const m = 5 * u, big = tall ? 19 * u : 17 * u;
    text('DRIFT FLIP', W / 2, m + big * .82, big, RED, { max: W - m * 2, align: 'center', edge: 2.2 * u });
    x.fillStyle = YEL; x.fillRect(m, m + big + 1.5 * u, 22 * u, 6 * u); text('写真特集', m + 2 * u, m + big + 6 * u, 4.4 * u, INK, { max: 18 * u });
    const by = H - m; text(o.car, m, by - 7 * u, 10 * u, '#fff', { max: W - m * 2 - 26 * u, edge: 1.8 * u });
    text(o.cls + ' · ' + o.place, m, by - 1 * u, 4 * u, YEL, { max: W - m * 2 - 26 * u, edge: 1 * u });
    const bw = 21 * u, bh = 13 * u, bx = W - m - bw, y0 = by - bh; x.fillStyle = '#fff'; x.fillRect(bx, y0, bw, bh); x.fillStyle = INK;   // código de barras
    for (let i = 0, a = 1.5 * u; a < bw - 2 * u; i++) { const w = (.35 + ((i * 7) % 4) * .28) * u; x.fillRect(bx + a, y0 + 1.5 * u, w, bh - 3 * u); a += w + (.35 + ((i * 5) % 3) * .25) * u; }
  } else if (FRAMES[kind] === 'POLAROID') {
    const b = 5 * u, f = 19 * u; x.fillStyle = '#f6f4ee'; x.fillRect(0, 0, W, b); x.fillRect(0, 0, b, H); x.fillRect(W - b, 0, b, H); x.fillRect(0, H - f, W, f);
    x.strokeStyle = 'rgba(15,15,27,.28)'; x.lineWidth = .5 * u; x.strokeRect(b, b, W - b * 2, H - b - f);
    text(o.car, b, H - f + 10 * u, 6.5 * u, INK, { max: W - b * 2 - 34 * u, skew: -.12 }); text(o.place, b, H - f + 15.5 * u, 3.4 * u, '#77727f', { max: W - b * 2 - 34 * u });
    text('DRIFT FLIP', W - b, H - f + 11.5 * u, 4.6 * u, RED, { align: 'right', max: 31 * u });
  } else {
    const h = 25 * u; x.fillStyle = INK; x.beginPath(); x.moveTo(0, H - h - 9 * u); x.lineTo(W, H - h + 3 * u); x.lineTo(W, H); x.lineTo(0, H); x.fill();
    x.fillStyle = RED; x.beginPath(); x.moveTo(0, H - h - 5.5 * u); x.lineTo(W, H - h + 6.5 * u); x.lineTo(W, H); x.lineTo(0, H); x.fill();
    const s = text(o.car, 6 * u, H - 9.5 * u, 14 * u, '#fff', { max: W - 12 * u - (tall ? 0 : 40 * u), skew: -.16, edge: 1.8 * u });
    text(o.cls + ' · ' + o.place, 6 * u, H - 4 * u, 3.8 * u, YEL, { max: W * .6, edge: .9 * u }); text('DRIFT FLIP', W - 5 * u, H - 4 * u, 5 * u, '#fff', { align: 'right', max: W * .3, edge: 1 * u });
    down('ドリフト', W - 10 * u, 15 * u, 10 * u, RED);
    x.strokeStyle = INK; x.lineWidth = 3 * u; x.strokeRect(1.5 * u, 1.5 * u, W - 3 * u, H - 3 * u);
  }
  x.restore();
}
