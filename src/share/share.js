// Drift Flip · Compartir (DISENO.md §22): los enlaces llevan dentro lo que se comparte, detrás del #, así que no pasa por ningún servidor.
// #r=… un reto (recorrido, tiempo, nombre, coche y fantasma) · #c=… un coche. Lo que llega de un enlace no es de fiar: se mide, se limpia y, si algo no cuadra, se descarta.
import { COURSES } from '../rivals/reto.js';
import { carCode, codeCar } from '../car/car-code.js';
import { TAU } from '../core/math.js';

const VER = 1, MAXB = 32768, MAXC = 12000, ANG = 128;   // ángulos en 128 pasos por vuelta; posiciones en decímetros
export const cleanName = (s, n = 12) => String(s ?? '').normalize('NFC').replace(/[^\p{L}\p{N} ._!?-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, n).toUpperCase();
const b64 = u => { let s = ''; for (const b of u) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function pipe(u, T) {   // con tope: un enlace trucado no puede inflarse sin límite
  const r = new Blob([u]).stream().pipeThrough(new T('deflate-raw')).getReader(), out = []; let n = 0;
  for (;;) { const { done, value } = await r.read(); if (done) break; if ((n += value.length) > MAXB) { r.cancel().catch(() => {}); throw new Error('largo'); } out.push(value); }
  const o = new Uint8Array(n); let p = 0; for (const c of out) { o.set(c, p); p += c.length; } return o;
}
class Out {
  a = [];
  n(v) { v = Math.max(0, Math.round(v)); while (v > 127) { this.a.push(v % 128 + 128); v = Math.floor(v / 128); } this.a.push(v); }
  z(v) { this.n(v < 0 ? -v * 2 - 1 : v * 2); }
  s(t) { const u = new TextEncoder().encode(t); this.n(u.length); this.a.push(...u); }
}
class In {
  p = 0; constructor(u) { this.u = u; }
  n() { let v = 0, k = 1; for (let i = 0; i < 6; i++) { if (this.p >= this.u.length) throw new Error('corto'); const b = this.u[this.p++]; v += (b & 127) * k; if (b < 128) return v; k *= 128; } throw new Error('número'); }
  z() { const v = this.n(); return v % 2 ? -(v + 1) / 2 : v / 2; }
  s(max) { const n = this.n(); if (n > max || this.p + n > this.u.length) throw new Error('texto'); return new TextDecoder().decode(this.u.subarray(this.p, this.p += n)); }
}
const near = (d, m) => { d %= m; return d > m / 2 ? d - m : d < -m / 2 ? d + m : d; };

// r: { i: recorrido, t, sp, g: 7 enteros por muestra a 10 Hz (src/rivals/reto.js), name, cfg }. Viaja una muestra de cada dos
export async function packRun(r) {
  const o = new Out(), N = r.g.length / 7, J = Math.ceil((N - 1) / 2) + 1; let q = 0;
  o.n(r.i); o.n(r.t * 1000); for (const s of r.sp) { const c = Math.round(s * 100); o.n(c - q); q = c; } o.s(cleanName(r.name)); o.s(r.cfg ? carCode(r.cfg) : ''); o.n(J);
  for (let c = 0; c < 7; c++) { let a = 0, d = 0; for (let j = 0; j < J; j++) {   // canal a canal: la posición, como cambio de velocidad; los ángulos, como cambio
    const v = r.g[Math.min(2 * j, N - 1) * 7 + c], k = c < 3 ? Math.round(v / 10) : Math.round(v / 1000 / TAU * ANG); let e = k - a; if (c > 2) e = near(e, ANG);
    o.z(c < 3 && j > 1 ? e - d : e); d = e; a = k; } }
  const u = Uint8Array.from(o.a);
  if (typeof CompressionStream === 'function') try { const z = await pipe(u, CompressionStream); if (z.length < u.length) return VER + 'z' + b64(z); } catch {}
  return VER + 'n' + b64(u);
}
export async function unpackRun(s) {
  if (s.length > MAXC || !/^\d[zn][\w-]+$/.test(s) || +s[0] !== VER) throw new Error('formato');
  let u = un64(s.slice(2)); if (s[1] === 'z') u = await pipe(u, DecompressionStream);
  const I = new In(u), i = I.n(), K = COURSES[i]; if (!K) throw new Error('recorrido');
  const t = I.n() / 1000, sp = []; let q = 0; for (let k = 0; k < K[2]; k++) sp.push((q += I.n()) / 100);
  if (!(t > 3 && t < 200) || sp.some((v, k) => v <= (k ? sp[k - 1] : 0) || v > t + .02)) throw new Error('tiempos'); sp[sp.length - 1] = t;
  const name = cleanName(I.s(64)), code = I.s(600), cfg = code ? codeCar(code) : null, J = I.n(); if (J < 5 || J > 1002 || Math.abs((J - 1) / 5 - t) > 1) throw new Error('muestras');
  const ch = [...Array(7)].map((_, c) => { let a = 0, d = 0; return [...Array(J)].map((_, j) => { const e = I.z(); d = c < 3 && j > 1 ? d + e : e; a += d; if (Math.abs(a) > 60000) throw new Error('fuera'); return c < 3 ? a * 10 : a / ANG * TAU * 1000; }); });
  const g = []; for (let j = 0; j < J; j++) for (const half of j < J - 1 ? [0, 1] : [0]) for (let c = 0; c < 7; c++) {   // la muestra que falta, por la curva que pasa por sus vecinas
    const p = ch[c], a = p[j]; if (!half) { g.push(Math.round(a)); continue; } const b = p[j + 1];
    g.push(Math.round(c < 3 && j && j < J - 2 ? (9 * (a + b) - p[j - 1] - p[j + 2]) / 16 : (a + b) / 2)); }
  return { i, t, sp, g, name, cfg };
}
export const packCar = (name, cfg) => b64(new TextEncoder().encode(cleanName(name, 18) + '\n' + carCode(cfg)));
export function unpackCar(s) {
  if (s.length > 2000 || !/^[\w-]+$/.test(s)) throw new Error('formato');
  const [name, code] = new TextDecoder().decode(un64(s)).split('\n'), cfg = /^DF-/.test(code || '') && codeCar(code); if (!cfg) throw new Error('coche'); return { name: cleanName(name, 18) || 'COCHE', cfg };
}
export const linkOf = (k, v) => location.origin + location.pathname + '#' + k + '=' + v;
// lo que trae la dirección, y se borra de ella para que recargar no lo repita: null · { run } · { car } · { bad }
export async function readLink() {
  const m = /^#([rc])=(.+)$/.exec(location.hash); if (!m) return null; history.replaceState(null, '', location.pathname + location.search);
  try { return m[1] === 'r' ? { run: await unpackRun(m[2]) } : { car: unpackCar(m[2]) }; } catch (e) { return { bad: true }; }
}
// móvil: la hoja de compartir; ordenador: al portapapeles. 'copied' | 'shared' | 'no'
export async function sendLink(url, text) {
  if (document.body.classList.contains('touch') && navigator.share) { try { await navigator.share({ title: 'Drift Flip', text, url }); return 'shared'; } catch (e) { if (e.name === 'AbortError') return 'no'; } }
  try { await navigator.clipboard.writeText(url); return 'copied'; } catch { prompt('DRIFT FLIP', url); return 'no'; }   // sin permiso para copiar: a mano
}
