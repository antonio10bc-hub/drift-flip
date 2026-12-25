// Drift Flip · proyección de holograma de un botón a un coche (src/car/garage-intro.js): el marco del botón viaja y crece hasta rodear el coche.
// Se pinta en píxel gordo sobre la interfaz: volumen con líneas de barrido, marcos que avanzan, aristas con el color partido, cubos y saltos de señal.
import { clamp, smooth } from '../core/math.js';

const PX = 3, FRAMES = 6, BITS = 46;   // px de pantalla por píxel · marcos de camino · cubos sueltos
const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]], hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

export function createHoloBeam(host) {
  const cv = document.createElement('canvas'), g = cv.getContext('2d'); host.prepend(cv);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  function clear() { g.clearRect(0, 0, cv.width, cv.height); }
  // a, b: { x, y, w, h } en px de pantalla (centro y medio tamaño), del botón y del coche · k: 0→1, cuánto ha salido el haz
  function draw(t, a, b, k) {
    const W = Math.ceil(innerWidth / PX), H = Math.ceil(innerHeight / PX); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } else clear();
    if (k <= 0) return; if (still.matches) t = 0;
    const at = (u, [sx, sy]) => { const s = smooth(u); return [(a.x + (b.x - a.x) * u + sx * (a.w + (b.w - a.w) * s)) / PX, (a.y + (b.y - a.y) * u + sy * (a.h + (b.h - a.h) * s)) / PX]; };
    const path = (u0, u1, c, d) => { g.beginPath(); for (let i = 0; i <= 10; i++) g.lineTo(...at(u0 + (u1 - u0) * i / 10, c)); if (d) { for (let i = 10; i >= 0; i--) g.lineTo(...at(u0 + (u1 - u0) * i / 10, d)); g.closePath(); } };
    const wire = (f, al, w = 1) => { g.lineWidth = w; for (const [dx, col] of [[-1, '255,70,200'], [1, '70,120,255'], [0, '40,205,255']]) { g.save(); g.translate(dx, 0); g.strokeStyle = `rgba(${col},${dx ? al * .5 : al})`; f(); g.stroke(); g.restore(); } };
    // volumen: las cuatro caras, y encima se borran las líneas de barrido
    const gr = g.createLinearGradient(a.x / PX, a.y / PX, b.x / PX, b.y / PX); gr.addColorStop(0, 'rgba(53,216,255,.34)'); gr.addColorStop(.7, 'rgba(53,216,255,.16)'); gr.addColorStop(1, 'rgba(53,216,255,.03)'); g.fillStyle = gr;
    for (let i = 0; i < 4; i++) { path(0, k, CORNERS[i], CORNERS[(i + 1) % 4]); g.fill(); }
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,.6)'; for (let y = -4 + (t * 14 % 4 | 0); y < H; y += 4) g.fillRect(0, y, W, 2); g.globalCompositeOperation = 'source-over';
    const flick = .8 + .2 * hash(Math.floor(t * 24));
    for (const c of CORNERS) wire(() => path(0, k, c), .75 * flick);
    for (let i = 0; i < FRAMES; i++) {
      const u = ((i / FRAMES + t * .75) % 1) * k, al = Math.min(1, u * 8) * (1 - u * .55) * flick;
      wire(() => { g.beginPath(); for (const c of CORNERS) g.lineTo(...at(u, c)); g.closePath(); }, al);
    }
    for (let i = 0; i < BITS; i++) {
      const u = (hash(i) + t * (.5 + hash(i + 50) * .9)) % 1; if (u > k) continue;
      const [x, y] = at(u, [hash(i + 100) * 2 - 1, hash(i + 150) * 2 - 1]), s = 1 + (hash(i + 200) * 3 | 0); g.fillStyle = i % 3 ? `rgba(40,205,255,${.9 - u * .4})` : 'rgba(255,255,255,.95)'; g.fillRect(x | 0, y | 0, s, s);
    }
    if (k >= 1) {   // esquinas fijas alrededor del coche: aquí es donde se proyecta
      g.fillStyle = `rgba(190,248,255,${flick})`; const n = Math.max(5, b.w / PX * .16) | 0;
      for (const c of CORNERS) { const [x, y] = at(1, c).map(Math.round); g.fillRect(c[0] > 0 ? x - n : x, y - 1, n, 2); g.fillRect(x - 1, c[1] > 0 ? y - n : y, 2, n); }
    }
    if (!still.matches) for (let i = 0; i < 2; i++) {   // salto de señal: alguna franja se va de lado un instante
      const q = Math.floor(t * 11) + i * 31; if (hash(q) < .55) continue;
      const y = Math.floor(hash(q + 7) * H * .8), h = 3 + (hash(q + 9) * 7 | 0), dx = Math.round(clamp(hash(q + 11) * 2 - 1, -1, 1) * 6), d = g.getImageData(0, y, W, h); g.clearRect(0, y, W, h); g.putImageData(d, dx, y);
    }
  }
  return { draw, clear };
}
