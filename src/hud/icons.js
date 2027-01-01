// Drift Flip · todos los iconos 2D salen de una sola imagen, src/icons.webp: 10 × 9 celdas de 128 px (DISENO.md §17.9).
// En el DOM: icon('map') da un <x-i>, que recorta su celda por CSS (src/styles.css). En un lienzo: drawIcon.
import SHEET from '../icons.webp';

const COLS = 10, ROWS = 9, CELL = 128;
const IDS = `map challenge circuits album car trophies driver world close menu
photo workshop settings creator restart share sound-on sound-off style wheel
keyboard gamepad aero tyre paint sticker headlight engine arrow-left arrow-right
play pause record favourite edit star check swipe hold player
rival-chispa rival-neon rival-brasa rival-marea rival-rayo rival-pixel rival-cobra rival-oxido rival-ciclon rival-titan
rival-menta rival-farol rival-cero rival-hidden ghost ghost-done medal-1 medal-2 medal-3 sun
moon rain fog haze hunt-bicho hunt-ballena hunt-delfines hunt-lejos hunt-dirigible hunt-monorrail
hunt-grua hunt-drones hunt-combo hunt-zepelin hunt-escuadrilla hunt-pinguinos hunt-pato hunt-platillo hunt-gato hunt-apuros
rival-turbina rival-helice rival-iman dron`.split(/\s+/);
const AT = new Map(IDS.map((id, i) => [id, [i % COLS, i / COLS | 0]]));
const at = id => { const p = AT.get(id); if (!p) throw new Error('icono desconocido: ' + id); return p; };

// cls: 'ic' (el de siempre) u otra clase con su tamaño · txt: número encima (medallas y fantasma) · st: estilo aparte
// index.html lleva los suyos escritos con la misma forma: --x es la columna e --y la fila, desde 0.
export const icon = (id, cls = 'ic', txt = '', st = '') => { const [x, y] = at(id); return `<x-i class="${cls}" style="--x:${x};--y:${y}${st ? ';' + st : ''}" aria-hidden="true">${txt === '' ? '' : `<u>${txt}</u>`}</x-i>`; };

const img = new Image(); img.src = SHEET;
export function drawIcon(x, id, cx, cy, size) {   // centrado en cx, cy, con el giro que lleve el lienzo; si la imagen aún no ha llegado, nada
  const [a, b] = at(id); if (!img.complete || !img.naturalWidth) return;
  const s = x.imageSmoothingEnabled, q = x.imageSmoothingQuality; x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
  x.drawImage(img, a * CELL, b * CELL, CELL, CELL, cx - size / 2, cy - size / 2, size, size); x.imageSmoothingEnabled = s; x.imageSmoothingQuality = q;
}
