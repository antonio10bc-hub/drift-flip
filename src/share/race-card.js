// Drift Flip · El resultado de un circuito como imagen (1080 × 1350) para compartir: tu coche, la medalla, el circuito y el tiempo.
import { drawIcon } from '../hud/icons.js';
import { t } from '../i18n.js';
export const INK = '#111', RED = '#ff1f3d';
export const F = (x, s) => { x.font = s + "px 'Dela Gothic One', sans-serif"; };

// el marco de las dos tarjetas: cabecera y el coche en su recuadro · D: { bg, mode, car }
export async function startCard(D) {
  const cv = document.createElement('canvas'), W = cv.width = 1080, H = cv.height = 1350, x = cv.getContext('2d'), img = new Image(), bg = D.bg;
  await document.fonts?.load("40px 'Dela Gothic One'").catch(() => {}); img.src = D.car; await img.decode();
  const fit = (s, max, w) => { let k = max; F(x, k); while (k > 20 && x.measureText(s).width > w) F(x, k -= 2); }, dots = (a, b, w, h, d, r) => { x.beginPath(); for (let j = b, k = 0; j < b + h; j += d / 2, k ^= 1) for (let i = a + k * d / 2; i < a + w; i += d) { x.moveTo(i + r, j); x.arc(i, j, r, 0, 7); } x.fill(); };
  x.fillStyle = bg; x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(0,0,0,.16)'; dots(0, 0, W, H, 32, 5);
  x.fillStyle = INK; x.fillRect(62, 62, 972, 1242); x.fillStyle = '#fff'; x.fillRect(46, 46, 972, 1242); x.lineWidth = 10; x.strokeStyle = INK; x.strokeRect(46, 46, 972, 1242);
  x.textBaseline = 'middle'; x.fillStyle = INK; x.fillRect(46, 46, 972, 110); x.textAlign = 'left'; x.fillStyle = '#fff'; F(x, 52); x.fillText('DRIFT FLIP', 82, 102); x.textAlign = 'right'; x.fillStyle = bg; fit(t(D.mode), 30, 420); x.fillText(t(D.mode), 984, 102);
  x.save(); x.beginPath(); x.rect(82, 192, 900, 560); x.clip(); x.fillStyle = bg; x.fillRect(82, 192, 900, 560); x.fillStyle = 'rgba(0,0,0,.2)'; dots(82, 192, 900, 560, 26, 4);
  x.imageSmoothingEnabled = false; const iw = 860, ih = iw * img.height / img.width; x.drawImage(img, 532 - iw / 2, 500 - ih / 2, iw, ih); x.restore(); x.lineWidth = 8; x.strokeRect(82, 192, 900, 560);
  return { cv, x, fit, dots };
}
export const endCard = async (cv, name) => new File([await new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error('toBlob')), 'image/png'))], name, { type: 'image/png' });
export async function makeRaceCard(D) {   // D: { name: circuito, mode: gran premio o copa, place, time, medal: 0…3, color, medalName, car: dataURL }
  const bg = D.medal ? D.color : RED, { cv, x, fit } = await startCard({ bg, mode: D.mode, car: D.car });
  // el puesto, inclinado como en la meta; al otro lado, la medalla
  x.save(); x.translate(110, 300); x.transform(1, 0, -.14, 1, 0, 0); F(x, 190); x.textAlign = 'left'; x.lineJoin = 'round'; x.lineWidth = 26; x.fillStyle = INK; x.strokeText(D.place + 'º', 10, 12); x.strokeText(D.place + 'º', 0, 0); x.fillStyle = D.place === 1 ? '#f2c230' : '#fff'; x.fillText(D.place + 'º', 0, 0); x.restore();
  const n = t(D.name); fit(n, 76, 780); const nw = x.measureText(n).width + 56; x.fillStyle = INK; x.fillRect(82, 700, nw, 112); x.fillStyle = '#fff'; x.textAlign = 'left'; x.fillText(n, 110, 758);
  const m = D.medal; if (m) { drawIcon(x, 'medal-' + m, 850, 1000, 300); x.textAlign = 'center'; x.fillStyle = INK; F(x, 44); x.fillText(t(D.medalName), 850, 1180); }
  x.textAlign = 'left'; x.fillStyle = '#666'; F(x, 28); x.fillText(t('TIEMPO'), 86, 900); fit(D.time, 190, m ? 600 : 890); x.fillStyle = RED; x.fillText(D.time, 78, 1010);
  x.fillStyle = INK; x.fillRect(82, 1130, m ? 560 : 900, 6); F(x, 30); x.fillText(location.host, 84, 1212);
  return endCard(cv, 'driftflip-circuito.png');
}
// móvil: la hoja de compartir; ordenador: al portapapeles y, si no se deja, descargada. 'shared' | 'copied' | 'saved' | 'no'
export async function sendImage(file) {
  if (document.body.classList.contains('touch') && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return 'shared'; } catch (e) { if (e.name === 'AbortError') return 'no'; } }
  else if (navigator.clipboard?.write && window.ClipboardItem) { try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': file })]); return 'copied'; } catch {} }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return 'saved';
}
