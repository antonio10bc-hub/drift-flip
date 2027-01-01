// Drift Flip · Tu récord de caos volando como imagen (1080 × 1350), con el marco de la tarjeta de circuito: tu coche con su dron, los puntos, las oleadas y los gigantes.
import { t } from '../i18n.js';
import { startCard, endCard, sendImage, INK, RED, F } from './race-card.js';
export { sendImage };

export async function makeChaosCard(D) {   // D: { pts, olas, gig, name, car: dataURL, fmt }
  const { cv, x, fit } = await startCard({ bg: RED, mode: D.name || 'MODO DRON', car: D.car }), n = t('RÉCORD DE CAOS');
  x.textAlign = 'left'; fit(n, 76, 780); const w = x.measureText(n).width + 56; x.fillStyle = INK; x.fillRect(82, 700, w, 112); x.fillStyle = '#fff'; x.fillText(n, 110, 758);
  x.fillStyle = '#666'; F(x, 28); x.fillText(t('PUNTOS DE CAOS'), 86, 872); const p = D.fmt(D.pts); fit(p, 170, 890); x.fillStyle = RED; x.fillText(p, 78, 970);
  [['OLEADAS', D.olas], ['GIGANTES', D.gig]].forEach(([s, v], i) => { const X = 86 + i * 450; x.fillStyle = '#666'; F(x, 26); x.fillText(t(s), X, 1072); x.fillStyle = INK; F(x, 64); x.fillText(D.fmt(v), X, 1128); });
  x.fillStyle = INK; x.fillRect(82, 1180, 900, 6); F(x, 30); x.fillText(location.host, 84, 1236);
  return endCard(cv, 'driftflip-caos.png');
}
