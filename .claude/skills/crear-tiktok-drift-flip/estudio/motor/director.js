// Planos, línea de tiempo y paso fijo a 60 fps. Lee /video/video.js (el vídeo que toca).
import * as J from './juego.js';
import video from '/video/video.js';
export { video };
const { FPS } = J, B = 60 / video.musica.bpm;
export const PLANOS = Object.entries(video.planos).map(([n, p]) => ({ n, p, dur: p.beats * B }));
export const TL = (() => { let f = 0, tt = 0; return PLANOS.map(o => { tt += o.dur; const N = Math.round(tt * FPS) - f, r = { n: o.n, f0: f, N }; f += N; return r; }); })();
export const TOTAL = TL.at(-1).f0 + TL.at(-1).N;
let cur = null, F = null;
export const golpe1 = n => video.golpes?.[n]?.[0] ?? 1e9;
export async function setup() { await J.entrar(video.mapa, video.look); await video.montar?.(); }
export function begin(n) { const i = PLANOS.findIndex(o => o.n === n); cur = PLANOS[i].p; F = {}; J.reiniciar(7 + n.length * 131); video.reiniciar?.(); cur.init?.(F); J.salida(); return TL[i].N; }
export function tick(t) { const dt = 1 / FPS; J.antes(dt); cur.step(t, dt, F); J.despues(dt, video.cadaFotograma); }
export const draw = () => J.dibujar();
