// Drift Flip · números que se usan en todas partes. Sin THREE ni DOM: también lo cargan los hilos aparte (globe-worker.js).
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const rnd = (a = 0, b = 1) => a + Math.random() * (b - a);   // con el Math.random que toque: el de la semilla del mundo o el normal
export const angDiff = (a, b) => ((a - b + Math.PI) % TAU + TAU) % TAU - Math.PI;   // a - b en (-π, π]
export const smooth = t => t * t * (3 - 2 * t);
// azar con semilla: devuelve un generador como Math.random que siempre da la misma serie
export const seeded = seed => { let a = seed | 0; const f = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.st = () => a; return f; };
