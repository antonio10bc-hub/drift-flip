// Drift Flip · El carné del piloto como imagen (1080 × 1350) para compartir: coche, puntos históricos y lo ganado.
import { RIVAL, drawEmblem } from './rivals-data.js';
const F = (x, s) => { x.font = s + "px 'Dela Gothic One', sans-serif"; };
export async function makeCarne(D) {   // D: { name, car: dataURL, pts, rows: [[texto, valor]], medals: [n1, n2, n3], zones: [[id de zona, color, vencida]], fmt }
  const cv = document.createElement('canvas'), W = cv.width = 1080, H = cv.height = 1350, x = cv.getContext('2d'), INK = '#111', RED = '#ff1f3d', img = new Image();
  await document.fonts?.load("40px 'Dela Gothic One'").catch(() => {}); img.src = D.car; await img.decode();
  const fit = (s, max, w) => { let k = max; F(x, k); while (k > 20 && x.measureText(s).width > w) F(x, k -= 2); return k; };
  x.fillStyle = RED; x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(0,0,0,.16)'; for (let j = 0; j < H; j += 22) for (let i = (j / 22 % 2) * 11; i < W; i += 22) { x.beginPath(); x.arc(i, j, 4, 0, 7); x.fill(); }
  x.fillStyle = INK; x.fillRect(62, 62, 972, 1242); x.fillStyle = '#fff'; x.fillRect(46, 46, 972, 1242); x.lineWidth = 10; x.strokeStyle = INK; x.strokeRect(46, 46, 972, 1242);
  x.fillStyle = INK; x.fillRect(46, 46, 972, 110); x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillStyle = '#fff'; F(x, 52); x.fillText('DRIFT FLIP', 82, 102); x.textAlign = 'right'; x.fillStyle = RED; F(x, 30); x.fillText('CARNÉ DE PILOTO', 984, 102);
  x.save(); x.beginPath(); x.rect(82, 192, 900, 420); x.clip(); x.fillStyle = RED; x.fillRect(82, 192, 900, 420); x.fillStyle = 'rgba(0,0,0,.24)'; for (let j = 192; j < 620; j += 18) for (let i = 82; i < 990; i += 18) { x.beginPath(); x.arc(i, j, 3, 0, 7); x.fill(); }
  x.imageSmoothingEnabled = false; const iw = 720, ih = iw * img.height / img.width; x.drawImage(img, 532 - iw / 2, 402 - ih / 2, iw, ih); x.restore(); x.lineWidth = 8; x.strokeRect(82, 192, 900, 420);
  const n = D.name || 'PILOTO'; const s = fit(n, 60, 700); const nw = x.measureText(n).width + 50; x.fillStyle = INK; x.fillRect(82, 566, nw, 92); x.fillStyle = '#fff'; x.textAlign = 'left'; F(x, s); x.fillText(n, 106, 614);
  x.fillStyle = '#666'; F(x, 24); x.fillText('PUNTOS HISTÓRICOS', 82, 700); const p = D.fmt(D.pts); fit(p, 120, 900); x.fillStyle = RED; x.fillText(p, 78, 776);
  D.rows.forEach(([k, v], i) => { const a = 82 + (i % 2) * 465, b = 876 + (i >> 1) * 62; x.fillStyle = '#666'; x.textAlign = 'left'; F(x, 20); x.fillText(k, a, b); x.fillStyle = INK; x.textAlign = 'right'; F(x, 28); x.fillText(v, a + 435, b); x.fillRect(a, b + 26, 435, 4); });
  D.zones.forEach(([z, col, won], i) => { const a = 118 + i * 75.6; x.globalAlpha = won ? 1 : .28; drawEmblem(x, RIVAL[z].id, a, 1118, 27, won ? RED : col, won); x.globalAlpha = 1; });
  x.textBaseline = 'middle'; ['#f2c230', '#c9ced6', '#c9824a'].forEach((c, i) => { const a = 112 + i * 130; x.fillStyle = INK; x.beginPath(); x.arc(a, 1220, 30, 0, 7); x.fill(); x.fillStyle = c; x.beginPath(); x.arc(a, 1220, 23, 0, 7); x.fill(); x.fillStyle = INK; x.textAlign = 'left'; F(x, 32); x.fillText(String(D.medals[i]), a + 40, 1222); });
  x.textAlign = 'right'; x.fillStyle = INK; F(x, 24); x.fillText(location.host, 982, 1222);
  return new File([await new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error('toBlob')), 'image/png'))], 'driftflip-carne.png', { type: 'image/png' });
}
