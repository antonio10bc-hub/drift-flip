// Sintetizador para componer la música del juego sin muestras: buses estéreo, eco, reverberación e instrumentos.
// Lo usan compone-intro.mjs y compone-duelos.mjs. La semilla es fija: el mismo guion da siempre la misma canción.
import { writeFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
export const SR = 44100, TAU = Math.PI * 2;
let seed = 7; export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, nz = () => rnd() * 2 - 1;
export const hz = m => 440 * 2 ** ((m - 69) / 12), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Bus {
  constructor(secs) { this.n = Math.ceil(secs * SR); this.l = new Float32Array(this.n); this.r = new Float32Array(this.n); }
  add(t, d, pan, v, fn) {   // fn(segundos, muestra) → valor
    const i0 = Math.round(t * SR), n = Math.round(d * SR), a = v * Math.cos((pan + 1) * Math.PI / 4), b = v * Math.sin((pan + 1) * Math.PI / 4);
    for (let i = 0; i < n; i++) { const j = i0 + i, y = fn(i / SR, i); if (j >= 0 && j < this.n) { this.l[j] += y * a; this.r[j] += y * b; } }
  }
  mix(o, k = 1) { for (let i = 0; i < this.n; i++) { this.l[i] += o.l[i] * k; this.r[i] += o.r[i] * k; } return this; }
  each(fn) { for (const c of [this.l, this.r]) fn(c); return this; }
  lp(fc) { return this.each(c => { let a = 0, b = 0; for (let i = 0; i < c.length; i++) { const k = 1 - Math.exp(-TAU * (typeof fc === 'function' ? fc(i / SR) : fc) / SR); a += (c[i] - a) * k; b += (a - b) * k; c[i] = b; } }); }
  hp(fc) { const k = 1 - Math.exp(-TAU * fc / SR); return this.each(c => { let a = 0; for (let i = 0; i < c.length; i++) { a += (c[i] - a) * k; c[i] -= a; } }); }
  gain(fn) { return this.each(c => { for (let i = 0; i < c.length; i++) c[i] *= fn(i / SR); }); }
  brillo(fc, k) { const q = 1 - Math.exp(-TAU * fc / SR); return this.each(c => { let a = 0; for (let i = 0; i < c.length; i++) { a += (c[i] - a) * q; c[i] += (c[i] - a) * k; } }); }
  ancho(k) { for (let i = 0; i < this.n; i++) { const m = (this.l[i] + this.r[i]) / 2, s = (this.l[i] - this.r[i]) / 2 * k; this.l[i] = m + s; this.r[i] = m - s; } return this; }
  duck(ts, k, rel) { const g = new Float32Array(this.n).fill(1); for (const t of ts) { const i0 = Math.round(t * SR), n = rel * 4 * SR; for (let i = 0; i < n && i0 + i < this.n; i++) g[i0 + i] = Math.min(g[i0 + i], 1 - k * Math.exp(-i / SR / rel)); } return this.each(c => { for (let i = 0; i < c.length; i++) c[i] *= g[i]; }); }
}
export function echo(b, t, fb, wet) {   // eco que rebota de lado a lado
  const o = new Bus(b.n / SR), d = Math.round(t * SR); let a = 0, c = 0;
  for (let i = d; i < b.n; i++) { const x = (b.l[i - d] + b.r[i - d]) * .5; a += (x + o.r[i - d] * fb - a) * .35; c += (o.l[i - d] - c) * .35; o.l[i] = a; o.r[i] = c * fb ** .5; } return o.gain(() => wet);
}
export function hall(b, rt, wet, damp = .3) {   // reverberación de ocho líneas
  const D = [1423, 1777, 1999, 2371, 2677, 3089, 3547, 3943], L = D.map(d => new Float32Array(d)), z = new Float32Array(8), y = new Float32Array(8), g = D.map(d => 10 ** (-3 * d / SR / rt)), o = new Bus(b.n / SR), pre = 900;
  for (let i = 0; i < b.n; i++) {
    let s = 0; for (let k = 0; k < 8; k++) { z[k] += (L[k][i % D[k]] - z[k]) * (1 - damp); y[k] = z[k] * g[k]; s += y[k]; } s /= 4; const xl = i >= pre ? b.l[i - pre] : 0, xr = i >= pre ? b.r[i - pre] : 0;
    for (let k = 0; k < 8; k++) L[k][i % D[k]] = y[k] - s + (k & 1 ? xr : xl);
    o.l[i] = (y[0] + y[2] - y[4] + y[6]) * .5; o.r[i] = (y[1] - y[3] + y[5] + y[7]) * .5;
  }
  return o.gain(() => wet);
}

// ---------- instrumentos ----------
export const env = (t, d, a, r) => Math.min(1, t / a) * clamp((d - t) / r, 0, 1);
export const piano = (b, t, m, d, v, pan = 0) => { const f = hz(m), w = TAU * f; b.add(t, d + .5, pan, v, s => { const e = Math.exp(-s * (1.1 + m / 90)) * env(s, d + .5, .004, .45); return e * (Math.sin(w * s + 1.1 * v * 3 * Math.exp(-s * 3.5) * Math.sin(w * s)) + .1 * Math.exp(-s * 9) * Math.sin(w * 7 * s)) * (1 + .12 * Math.sin(TAU * 4.6 * s)); }); };
export const cuerda = (b, t, m, d, v, pan = 0, br = .5) => {   // cuerda pulsada
  const f = hz(m), N = SR / f, n = Math.floor(N), L = new Float32Array(n + 2); let p = 0; for (let i = 0; i < n + 2; i++) { p += (nz() - p) * br; L[i] = p; } let i = 0, z = 0, dc = 0; const fr = N - n, k = .9965 - m * .00002;
  b.add(t, d, pan, v * 2.2, s => { const a = L[i % (n + 1)], c = L[(i + 1) % (n + 1)], x = a + (c - a) * (1 - fr); z = (x + z) * .5; L[i % (n + 1)] = z * k; i++; dc += (x - dc) * .002; return (x - dc) * env(s, d, .001, .08); });
};
export const colchon = (b, t, m, d, v, a = .8, r = 1.2, voces = 5, spread = .009) => { for (let k = 0; k < voces; k++) { const q = voces > 1 ? k / (voces - 1) * 2 - 1 : 0, f = hz(m) * (1 + q * spread); let ph = rnd(); b.add(t, d + r, q * .8, v / Math.sqrt(voces), s => { ph += f / SR; ph -= Math.floor(ph); return (2 * ph - 1) * env(s, d + r, a, r); }); } };
export const bajo = (b, t, m, d, v, dirt = 1.4) => { const f = hz(m); b.add(t, d + .06, 0, v, s => Math.tanh(dirt * (Math.sin(TAU * f * s) + .35 * Math.sin(TAU * 2 * f * s) * Math.exp(-s * 5) + .12 * Math.sin(TAU * 3 * f * s) * Math.exp(-s * 8))) * env(s, d + .06, .008, .06)); };
export const flauta = (b, t, m, d, v, pan = 0, from = m) => { let ph = 0, n = 0; b.add(t, d + .12, pan, v, s => { const f = hz(from + (m - from) * Math.min(1, s / .07)) * (1 + .006 * Math.sin(TAU * 5.2 * s) * clamp((s - .18) * 4, 0, 1)); ph += TAU * f / SR; n += (nz() - n) * .2; return (Math.sin(ph) + .22 * Math.sin(2 * ph) + .1 * Math.sin(3 * ph) + n * .12) * env(s, d + .12, .035, .12); }); };
export const guia = (b, t, m, d, v, from = m) => { for (const [q, p] of [[-.006, -.5], [0, 0], [.006, .5]]) { let ph = rnd(), lo = 0; b.add(t, d + .1, p, v, s => { ph += hz(from + (m - from) * Math.min(1, s / .05)) * (1 + q + .005 * Math.sin(TAU * 5.5 * s) * clamp(s * 3 - .5, 0, 1)) / SR; ph -= Math.floor(ph); lo += ((2 * ph - 1) - lo) * .32; return lo * env(s, d + .1, .008, .1); }); } };
export const bombo = (b, t, v, f0 = 125, f1 = 46, d = .32) => { let ph = 0; b.add(t, d, 0, v, s => { ph += TAU * (f1 + (f0 - f1) * Math.exp(-s * 34)) / SR; return Math.tanh(1.5 * Math.sin(ph)) * Math.exp(-s * 9) * env(s, d, .001, .05) + (s < .004 ? nz() * .25 : 0); }); };
export const caja = (b, t, v, tone = 190, dec = 15) => { let h = 0; b.add(t, .3, .05, v, s => { const n = nz(); h += (n - h) * .25; return ((n - h) * .7 + h * .4) * Math.exp(-s * dec) + Math.sin(TAU * tone * s) * Math.exp(-s * 24) * .7; }); };
export const aro = (b, t, v) => b.add(t, .07, -.25, v, s => (Math.sin(TAU * 1710 * s) + .7 * Math.sin(TAU * 820 * s)) * Math.exp(-s * 75));
export const plato = (b, t, v, dec = 55, pan = .3) => { let h = 0, g = 0; b.add(t, Math.min(1.6, 6 / dec), pan, v, s => { const n = nz(); h += (n - h) * .55; g += (n - h - g) * .7; return g * Math.exp(-s * dec); }); };
export const timbal = (b, t, v, f = 62, pan = 0) => { let ph = 0, h = 0; b.add(t, 1.5, pan, v, s => { ph += TAU * f * (1 + .7 * Math.exp(-s * 22)) / SR; h += (nz() - h) * .08; return Math.tanh(1.8 * Math.sin(ph)) * Math.exp(-s * 3.6) + h * 1.6 * Math.exp(-s * 26); }); };
export const golpe = (b, t, v) => { let ph = 0, h = 0; b.add(t, 3.2, 0, v, s => { ph += TAU * (31 + 60 * Math.exp(-s * 7)) / SR; h += (nz() - h) * (.05 + .5 * Math.exp(-s * 5)); return Math.tanh(2.2 * Math.sin(ph)) * Math.exp(-s * 1.8) + h * 1.1 * Math.exp(-s * 3.2); }); };
export const soplo = (b, t, d, v, f0, f1) => { let lo = 0, bp = 0; b.add(t, d, 0, v, s => { const u = s / d, f = 2 * Math.sin(Math.PI * f0 * (f1 / f0) ** u / SR); lo += f * bp; const hi = nz() - lo - .7 * bp; bp += f * hi; return bp * u * u * Math.min(1, (d - s) / .01); }); };

export function grabar(OUT, name, b, db) {   // volumen medio pedido, picos sujetos y a AAC
  b.hp(28); let e = 0; for (let i = 0; i < b.n; i++) e += (b.l[i] ** 2 + b.r[i] ** 2) / 2; const g = 10 ** (db / 20) / Math.sqrt(e / b.n); let pk = 0;
  const soft = x => { const a = Math.abs(x); return a < .7 ? x : Math.sign(x) * (.7 + .17 * Math.tanh((a - .7) / .17)); };
  const pcm = Buffer.alloc(44 + b.n * 4); pcm.write('RIFF', 0); pcm.writeUInt32LE(36 + b.n * 4, 4); pcm.write('WAVEfmt ', 8); pcm.writeUInt32LE(16, 16); pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(2, 22); pcm.writeUInt32LE(SR, 24); pcm.writeUInt32LE(SR * 4, 28); pcm.writeUInt16LE(4, 32); pcm.writeUInt16LE(16, 34); pcm.write('data', 36); pcm.writeUInt32LE(b.n * 4, 40);
  for (let i = 0; i < b.n; i++) { const l = soft(b.l[i] * g), r = soft(b.r[i] * g); pk = Math.max(pk, Math.abs(l), Math.abs(r)); pcm.writeInt16LE(l * 32767 | 0, 44 + i * 4); pcm.writeInt16LE(r * 32767 | 0, 46 + i * 4); }
  const w = `${OUT}/${name}.wav`; writeFileSync(w, pcm); if (process.platform === 'darwin') execFileSync('afconvert', ['-f', 'm4af', '-d', 'aac', '-b', '128000', '-q', '127', w, `${OUT}/${name}.m4a`]); else execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', w, '-c:a', 'aac', '-b:a', '128k', `${OUT}/${name}.m4a`]); if (!process.env.WAV) rmSync(w); console.log(name, (b.n / SR).toFixed(1) + ' s', 'pico', pk.toFixed(2));
}
