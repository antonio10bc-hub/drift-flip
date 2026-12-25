// Compone y graba la música de la primera partida (DISENO.md §25): node scripts/compone-intro.mjs [carpeta de salida]
//   yermo    tema tranquilo del tutorial (82 ppm, mi mayor, da la vuelta)
//   genesis  la ciudad se genera: seis compases que crecen y el golpe en el segundo 11,6, justo cuando la cámara vuelve al coche (UP + DOWN en src/start/inicio.js)
// Todo se sintetiza aquí, sin muestras. Se codifica con afconvert, así que solo funciona en macOS.
import { writeFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const OUT = process.argv[2] || new URL('../src/music', import.meta.url).pathname.replaceAll('%20', ' '), SR = 44100, TAU = Math.PI * 2;
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, nz = () => rnd() * 2 - 1;
const hz = m => 440 * 2 ** ((m - 69) / 12), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

class Bus {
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
function echo(b, t, fb, wet) {   // eco que rebota de lado a lado
  const o = new Bus(b.n / SR), d = Math.round(t * SR); let a = 0, c = 0;
  for (let i = d; i < b.n; i++) { const x = (b.l[i - d] + b.r[i - d]) * .5; a += (x + o.r[i - d] * fb - a) * .35; c += (o.l[i - d] - c) * .35; o.l[i] = a; o.r[i] = c * fb ** .5; } return o.gain(() => wet);
}
function hall(b, rt, wet, damp = .3) {   // reverberación de ocho líneas
  const D = [1423, 1777, 1999, 2371, 2677, 3089, 3547, 3943], L = D.map(d => new Float32Array(d)), z = new Float32Array(8), y = new Float32Array(8), g = D.map(d => 10 ** (-3 * d / SR / rt)), o = new Bus(b.n / SR), pre = 900;
  for (let i = 0; i < b.n; i++) {
    let s = 0; for (let k = 0; k < 8; k++) { z[k] += (L[k][i % D[k]] - z[k]) * (1 - damp); y[k] = z[k] * g[k]; s += y[k]; } s /= 4; const xl = i >= pre ? b.l[i - pre] : 0, xr = i >= pre ? b.r[i - pre] : 0;
    for (let k = 0; k < 8; k++) L[k][i % D[k]] = y[k] - s + (k & 1 ? xr : xl);
    o.l[i] = (y[0] + y[2] - y[4] + y[6]) * .5; o.r[i] = (y[1] - y[3] + y[5] + y[7]) * .5;
  }
  return o.gain(() => wet);
}

// ---------- instrumentos ----------
const env = (t, d, a, r) => Math.min(1, t / a) * clamp((d - t) / r, 0, 1);
const piano = (b, t, m, d, v, pan = 0) => { const f = hz(m), w = TAU * f; b.add(t, d + .5, pan, v, s => { const e = Math.exp(-s * (1.1 + m / 90)) * env(s, d + .5, .004, .45); return e * (Math.sin(w * s + 1.1 * v * 3 * Math.exp(-s * 3.5) * Math.sin(w * s)) + .1 * Math.exp(-s * 9) * Math.sin(w * 7 * s)) * (1 + .12 * Math.sin(TAU * 4.6 * s)); }); };
const cuerda = (b, t, m, d, v, pan = 0, br = .5) => {   // cuerda pulsada
  const f = hz(m), N = SR / f, n = Math.floor(N), L = new Float32Array(n + 2); let p = 0; for (let i = 0; i < n + 2; i++) { p += (nz() - p) * br; L[i] = p; } let i = 0, z = 0, dc = 0; const fr = N - n, k = .9965 - m * .00002;
  b.add(t, d, pan, v * 2.2, s => { const a = L[i % (n + 1)], c = L[(i + 1) % (n + 1)], x = a + (c - a) * (1 - fr); z = (x + z) * .5; L[i % (n + 1)] = z * k; i++; dc += (x - dc) * .002; return (x - dc) * env(s, d, .001, .08); });
};
const colchon = (b, t, m, d, v, a = .8, r = 1.2, voces = 5, spread = .009) => { for (let k = 0; k < voces; k++) { const q = voces > 1 ? k / (voces - 1) * 2 - 1 : 0, f = hz(m) * (1 + q * spread); let ph = rnd(); b.add(t, d + r, q * .8, v / Math.sqrt(voces), s => { ph += f / SR; ph -= Math.floor(ph); return (2 * ph - 1) * env(s, d + r, a, r); }); } };
const bajo = (b, t, m, d, v, dirt = 1.4) => { const f = hz(m); b.add(t, d + .06, 0, v, s => Math.tanh(dirt * (Math.sin(TAU * f * s) + .35 * Math.sin(TAU * 2 * f * s) * Math.exp(-s * 5) + .12 * Math.sin(TAU * 3 * f * s) * Math.exp(-s * 8))) * env(s, d + .06, .008, .06)); };
const flauta = (b, t, m, d, v, pan = 0, from = m) => { let ph = 0, n = 0; b.add(t, d + .12, pan, v, s => { const f = hz(from + (m - from) * Math.min(1, s / .07)) * (1 + .006 * Math.sin(TAU * 5.2 * s) * clamp((s - .18) * 4, 0, 1)); ph += TAU * f / SR; n += (nz() - n) * .2; return (Math.sin(ph) + .22 * Math.sin(2 * ph) + .1 * Math.sin(3 * ph) + n * .12) * env(s, d + .12, .035, .12); }); };
const guia = (b, t, m, d, v, from = m) => { for (const [q, p] of [[-.006, -.5], [0, 0], [.006, .5]]) { let ph = rnd(), lo = 0; b.add(t, d + .1, p, v, s => { ph += hz(from + (m - from) * Math.min(1, s / .05)) * (1 + q + .005 * Math.sin(TAU * 5.5 * s) * clamp(s * 3 - .5, 0, 1)) / SR; ph -= Math.floor(ph); lo += ((2 * ph - 1) - lo) * .32; return lo * env(s, d + .1, .008, .1); }); } };
const bombo = (b, t, v, f0 = 125, f1 = 46, d = .32) => { let ph = 0; b.add(t, d, 0, v, s => { ph += TAU * (f1 + (f0 - f1) * Math.exp(-s * 34)) / SR; return Math.tanh(1.5 * Math.sin(ph)) * Math.exp(-s * 9) * env(s, d, .001, .05) + (s < .004 ? nz() * .25 : 0); }); };
const caja = (b, t, v, tone = 190, dec = 15) => { let h = 0; b.add(t, .3, .05, v, s => { const n = nz(); h += (n - h) * .25; return ((n - h) * .7 + h * .4) * Math.exp(-s * dec) + Math.sin(TAU * tone * s) * Math.exp(-s * 24) * .7; }); };
const aro = (b, t, v) => b.add(t, .07, -.25, v, s => (Math.sin(TAU * 1710 * s) + .7 * Math.sin(TAU * 820 * s)) * Math.exp(-s * 75));
const plato = (b, t, v, dec = 55, pan = .3) => { let h = 0, g = 0; b.add(t, Math.min(1.6, 6 / dec), pan, v, s => { const n = nz(); h += (n - h) * .55; g += (n - h - g) * .7; return g * Math.exp(-s * dec); }); };
const timbal = (b, t, v, f = 62, pan = 0) => { let ph = 0, h = 0; b.add(t, 1.5, pan, v, s => { ph += TAU * f * (1 + .7 * Math.exp(-s * 22)) / SR; h += (nz() - h) * .08; return Math.tanh(1.8 * Math.sin(ph)) * Math.exp(-s * 3.6) + h * 1.6 * Math.exp(-s * 26); }); };
const golpe = (b, t, v) => { let ph = 0, h = 0; b.add(t, 3.2, 0, v, s => { ph += TAU * (31 + 60 * Math.exp(-s * 7)) / SR; h += (nz() - h) * (.05 + .5 * Math.exp(-s * 5)); return Math.tanh(2.2 * Math.sin(ph)) * Math.exp(-s * 1.8) + h * 1.1 * Math.exp(-s * 3.2); }); };
const soplo = (b, t, d, v, f0, f1) => { let lo = 0, bp = 0; b.add(t, d, 0, v, s => { const u = s / d, f = 2 * Math.sin(Math.PI * f0 * (f1 / f0) ** u / SR); lo += f * bp; const hi = nz() - lo - .7 * bp; bp += f * hi; return bp * u * u * Math.min(1, (d - s) / .01); }); };

function grabar(name, b, db) {   // volumen medio pedido, picos sujetos y a AAC
  b.hp(28); let e = 0; for (let i = 0; i < b.n; i++) e += (b.l[i] ** 2 + b.r[i] ** 2) / 2; const g = 10 ** (db / 20) / Math.sqrt(e / b.n); let pk = 0;
  const soft = x => { const a = Math.abs(x); return a < .7 ? x : Math.sign(x) * (.7 + .17 * Math.tanh((a - .7) / .17)); };
  const pcm = Buffer.alloc(44 + b.n * 4); pcm.write('RIFF', 0); pcm.writeUInt32LE(36 + b.n * 4, 4); pcm.write('WAVEfmt ', 8); pcm.writeUInt32LE(16, 16); pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(2, 22); pcm.writeUInt32LE(SR, 24); pcm.writeUInt32LE(SR * 4, 28); pcm.writeUInt16LE(4, 32); pcm.writeUInt16LE(16, 34); pcm.write('data', 36); pcm.writeUInt32LE(b.n * 4, 40);
  for (let i = 0; i < b.n; i++) { const l = soft(b.l[i] * g), r = soft(b.r[i] * g); pk = Math.max(pk, Math.abs(l), Math.abs(r)); pcm.writeInt16LE(l * 32767 | 0, 44 + i * 4); pcm.writeInt16LE(r * 32767 | 0, 46 + i * 4); }
  const w = `${OUT}/${name}.wav`; writeFileSync(w, pcm); execFileSync('afconvert', ['-f', 'm4af', '-d', 'aac', '-b', '128000', '-q', '127', w, `${OUT}/${name}.m4a`]); if (!process.env.WAV) rmSync(w); console.log(name, (b.n / SR).toFixed(1) + ' s', 'pico', pk.toFixed(2));
}

// notas: mi mayor. Mi4 = 64
const CH = { A: [45, [57, 61, 64, 68, 71]], Gsm: [44, [56, 59, 63, 66, 71]], Csm: [37, [56, 59, 64, 68, 71]], B: [47, [57, 61, 64, 66, 71]], Fsm: [42, [57, 61, 64, 68, 73]], E: [40, [56, 59, 63, 66, 71]], EG: [44, [56, 59, 64, 71]] };
// el motivo de los dos temas: si do# mi sol# fa# mi
function yermo() {
  const bpm = 82, Q = 60 / bpm, B = Q * 4, BARS = 32, len = B * BARS + 2.4, at = (bar, st) => bar * B + (Math.floor(st / 2) * 2 + (st % 2 ? 1.14 : 0)) * Q / 4;   // semicorcheas con balanceo
  const [ep, pad, gt, bs, dr, fl, amb] = Array.from({ length: 7 }, () => new Bus(len)), kicks = [];
  const A = ['A', 'Gsm', 'Csm', 'B'], S2 = ['Fsm', 'B', 'E', 'Csm'], prog = [...A, ...A, ...A, ...S2, ...S2, ...A, ...A, 'A', 'Gsm', 'A', 'B'];
  prog.forEach((c, bar) => {
    const [r, n] = CH[c], sec = bar < 4 ? 0 : bar < 12 ? 1 : bar < 20 ? 2 : bar < 24 ? 3 : 4, hum = () => rnd() * .012;
    n.forEach((m, i) => { piano(ep, at(bar, 0) + i * .014 + hum(), m, B * .55, .15, i / 4 - .5); if (sec !== 3) piano(ep, at(bar, bar % 2 ? 10 : 7) + i * .009 + hum(), m, B * .32, .1, i / 4 - .5); });
    for (const m of n.slice(0, 4)) colchon(pad, bar * B, m + (sec === 3 ? 12 : 0), B, sec === 0 || sec === 3 ? .1 : .065, 1, 1.4);
    // guitarra: arpegio suelto que cambia cada dos compases
    const pat = bar % 2 ? [[0, 0], [3, 2], [6, 4], [8, 3], [11, 2], [14, 1]] : [[0, 0], [2, 2], [4, 3], [7, 4], [10, 3], [12, 2]];
    if (sec !== 2 || bar % 2) for (const [st, k] of pat) cuerda(gt, at(bar, st) + hum(), n[k % n.length] + (k > 2 ? 12 : 0), 1.7, .1 + rnd() * .035, k % 2 ? .7 : -.6, .8);
    if (sec !== 0) { const lo = r < 40 ? r : r - (r > 44 ? 12 : 0); bajo(bs, at(bar, 0), lo, Q * 1.4, .34); if (sec !== 3) { bajo(bs, at(bar, 7), lo, Q * .45, .26); bajo(bs, at(bar, 10), lo + 7, Q * .5, .22); if (bar % 2) bajo(bs, at(bar, 14), lo + 12, Q * .35, .2); } }
    if (sec === 1 || sec === 2 || sec === 4) {
      for (const st of bar % 2 ? [0, 7, 10] : [0, 10]) { bombo(dr, at(bar, st), st ? .42 : .52); kicks.push(at(bar, st)); }
      for (const st of [4, 12]) caja(dr, at(bar, st) + .012, .2, 178, 19); if (bar % 4 === 3) caja(dr, at(bar, 15), .07, 200, 28);
      for (let st = 0; st < 16; st += sec === 1 && bar < 8 ? 4 : 2) plato(dr, at(bar, st + (st % 8 === 6 && bar % 2 ? 1 : 0)), .05 + (st % 4 ? .035 : 0) + rnd() * .015, st === 14 ? 16 : 60);
      for (let st = 1; st < 16; st += 2) plato(dr, at(bar, st), .014 + rnd() * .01, 90, -.5);
    } else if (sec === 3) for (const st of [4, 12]) aro(dr, at(bar, st), .07);
  });
  const mel = [[12, 0, 71, 3], [12, 3, 73, 3], [12, 6, 76, 6], [12, 13, 80, 3], [13, 0, 78, 6], [13, 6, 76, 2], [13, 8, 73, 7], [14, 0, 71, 3], [14, 3, 75, 3], [14, 6, 78, 5], [14, 12, 76, 4], [15, 0, 75, 4], [15, 4, 71, 10],
    [16, 0, 73, 3], [16, 3, 76, 3], [16, 6, 80, 6], [16, 13, 81, 3], [17, 0, 83, 6], [17, 6, 80, 2], [17, 8, 78, 7], [18, 0, 80, 3], [18, 3, 78, 3], [18, 6, 75, 5], [18, 12, 71, 4], [19, 0, 73, 14],
    [24, 6, 71, 2], [24, 8, 73, 2], [24, 10, 76, 6], [26, 6, 71, 2], [26, 8, 73, 2], [26, 10, 80, 4], [26, 14, 78, 2], [27, 0, 76, 10]];
  mel.forEach(([b, s, m, l], i) => flauta(fl, at(b, s), m, l * Q / 4 * .94, .15, .1, i && s ? mel[i - 1][2] : m));
  { let c = 0, w = 0; amb.add(0, len, 0, .05, () => { if (rnd() > .99985) c = nz() * 1.6; c *= .86; w += (nz() - w) * .06; return c * .5 + w * .1; }); }   // aire de vinilo
  pad.lp(s => 900 + 500 * Math.sin(s * .21)).duck(kicks, .4, .16); ep.brillo(600, 1.6).lp(6500).duck(kicks, .2, .12); bs.lp(900); gt.brillo(900, 1.2).lp(9500); fl.brillo(900, .8); dr.brillo(3000, 1);
  const send = new Bus(len).mix(ep, .5).mix(gt, .7).mix(fl, 1).mix(pad, .6), dl = echo(new Bus(len).mix(gt, .6).mix(fl, .9), Q * .75, .5, .5);
  grabar('yermo', new Bus(len).mix(ep).mix(pad, .9).mix(gt, 1.5).mix(fl).ancho(1.7).mix(bs, .5).mix(dr, .85).mix(amb).mix(dl).mix(hall(send.mix(dl, .5).hp(200), 2.1, .26)).brillo(1100, .7).gain(s => Math.min(1, s / .05) * clamp((len - s) / 2.4, 0, 1)), -17.5);
}

function genesis() {
  const DROP = 11.6, B = DROP / 6, Q = B / 4, len = DROP + B * 8 + 3.6, at = (bar, st = 0) => bar * B + st * Q / 4;
  const [st, arp, bs, dr, tk, ld, fx, gt, co] = Array.from({ length: 9 }, () => new Bus(len)), kicks = [];
  // subida: la, la, si, do#m, la, si. Todo se va abriendo: el arpegio, los graves y los timbales, que caen cuando la onda llega a cada anillo
  ['A', 'A', 'B', 'Csm', 'A', 'B'].forEach((c, bar) => {
    const [r, n] = CH[c], u = bar / 5, d = bar === 5 ? B * .86 : B;
    for (const m of [r - 12 < 33 ? r : r - 12, r, ...n]) colchon(st, at(bar), m, d, .07 + .07 * u, bar ? .12 : 1.1, .25, 7, .011); if (bar > 1) for (const m of n.slice(1)) colchon(st, at(bar), m + 12, d, .03 + .05 * u, .2, .25, 7, .012);
    for (const [k, f] of [[1, 640], [2, 1080], [3, 2500]]) { const m = n[k]; let ph = 0, a = 0, b2 = 0; co.add(at(bar), d + .3, k * .4 - .8, .09 + .1 * u, s => { ph += hz(m + 12) * (1 + .006 * Math.sin(TAU * 5 * s + k)) / SR; ph -= Math.floor(ph); const w = 2 * Math.sin(Math.PI * f / SR); a += w * b2; b2 += w * ((2 * ph - 1) - a - .25 * b2); return b2 * env(s, d + .3, .3, .3); }); }   // coro
    const up = [0, 2, 4, 3, 1, 3, 4, 2], stp = bar < 2 ? 2 : 1; for (let k = 0; k < (bar === 5 ? 14 : 16); k += stp) { const m = n[up[(k / stp | 0) % 8] % n.length] + 12 + (bar > 3 && k % 8 > 3 ? 12 : 0); cuerda(arp, at(bar, k), m, .8, .07 + .09 * u + (k % 4 ? 0 : .03), Math.sin(k * 1.9) * .7, .5 + .3 * u); piano(arp, at(bar, k), m, .25, .035 + .05 * u, -Math.sin(k * 1.9) * .7); }
    timbal(tk, at(bar), .3 + .35 * u, 58); if (bar > 0) { timbal(tk, at(bar, 10), .2 + .2 * u, 74, -.4); timbal(tk, at(bar, 12), .24 + .25 * u, 66, .4); } if (bar > 2) for (const k of [3, 6, 14]) timbal(tk, at(bar, k), .14 + .14 * u, 88, k % 4 ? .5 : -.5);
    if (bar > 3) for (let k = 0; k < (bar === 5 ? 14 : 16); k += 2) plato(dr, at(bar, k), .06, 45);
  });
  for (let k = 0; k < 24; k++) { const s = DROP - B * .86 + B * .76 * (k / 24) ** .82; caja(dr, s, .05 + .24 * (k / 24) ** 1.6, 200 + k * 5, 20); }   // redoble
  soplo(fx, DROP - 3, 2.88, .3, 260, 7000); [[71, 3.7, 4], [73, 3.95, 4], [76, 4, 8]].forEach(([m], i) => guia(ld, at(4, i * 4), m, Q * .9, .035)); guia(ld, at(4, 12), 80, Q * 1, .045); guia(ld, at(5, 0), 78, Q * 2, .05); guia(ld, at(5, 8), 83, Q * 1.4, .06);
  // golpe y la ciudad es tuya: batería rota, guitarra y el motivo entero
  golpe(fx, DROP, .75); plato(fx, DROP, .5, 2.6, -.3); plato(fx, DROP, .45, 2.9, .4);
  ['A', 'EG', 'B', 'Csm', 'A', 'EG', 'B', 'E'].forEach((c, i) => {
    const bar = 6 + i, [r, n] = CH[c], end = i === 7, lo = r > 44 ? r - 12 : r;
    for (const m of [r, ...n, n[2] + 12]) colchon(st, at(bar), m, end ? B * 1.4 : B * .97, .1, .02, end ? 2.6 : .08, 7, .012);
    if (end) { golpe(fx, at(bar), .5); plato(fx, at(bar), .4, 2.4); bombo(dr, at(bar), .8); bajo(bs, at(bar), lo, B, .4); n.forEach((m, k) => cuerda(gt, at(bar) + k * .03, m + 12, 4, .16, k / 2 - 1, .7)); return; }
    for (const k of i % 2 ? [0, 3, 10, 11] : [0, 6, 10]) { bombo(dr, at(bar, k), k ? .58 : .72, 150, 48); kicks.push(at(bar, k)); } for (const k of [4, 12]) caja(dr, at(bar, k), .42, 205, 13); for (const k of [7, 9, 15]) caja(dr, at(bar, k), .09, 215, 26); for (let k = 0; k < 16; k += 2) plato(dr, at(bar, k), k % 4 ? .13 : .08, k === 14 ? 12 : 42);
    for (let k = 0; k < 16; k += 2) bajo(bs, at(bar, k), lo + (k === 6 || k === 14 ? 12 : 0), Q * .42, k % 4 ? .28 : .36, 2.4);
    for (const k of [0, 3, 6, 8, 11, 14]) for (const [j, m] of [r + 12, r + 19, r + 24].entries()) { cuerda(gt, at(bar, k) + j * .004, m, Q * .9, .12, -.75, .9); cuerda(gt, at(bar, k) + .013 + j * .004, m, Q * .9, .12, .75, .85); }
    const up = [0, 2, 4, 2, 3, 1, 4, 3]; for (let k = 0; k < 16; k++) piano(arp, at(bar, k), n[up[k % 8] % n.length] + 24, .2, .035, Math.sin(k * 2.3) * .8);
  });
  const mel = [[6, 0, 71, 2], [6, 2, 73, 2], [6, 4, 76, 6], [6, 10, 80, 6], [7, 0, 78, 6], [7, 6, 76, 4], [7, 10, 71, 6], [8, 0, 73, 2], [8, 2, 75, 2], [8, 4, 78, 6], [8, 10, 83, 6], [9, 0, 80, 8], [9, 8, 78, 4], [9, 12, 76, 4], [10, 0, 71, 2], [10, 2, 73, 2], [10, 4, 76, 6], [10, 10, 80, 6], [11, 0, 83, 6], [11, 6, 80, 4], [11, 10, 78, 6], [12, 0, 78, 4], [12, 4, 80, 4], [12, 8, 81, 4], [12, 12, 83, 4], [13, 0, 88, 18]];
  mel.forEach(([b, s, m, l], i) => guia(ld, at(b, s), m, l * Q / 4 * .93, .1, s ? mel[i - 1][2] : m));
  gt.each(c => { for (let i = 0; i < c.length; i++) c[i] = Math.tanh(c[i] * 5) * .22; }).lp(3800).hp(140);
  st.lp(s => s < DROP ? 260 + 5200 * (s / DROP) ** 2.2 : 4800).duck(kicks, .45, .13); bs.lp(1300); co.gain(s => s < DROP ? 1 : 0); arp.lp(s => s < DROP ? 1400 + 6500 * (s / DROP) ** 1.5 : 7000); ld.lp(6200); tk.lp(3000);
  const dry = new Bus(len).mix(st, .95).mix(arp).mix(ld, 1.15).mix(gt, 1.1).mix(co, .8).ancho(1.7).mix(bs, .5).mix(dr, 1.1).mix(tk, .7).mix(fx, .8), send = new Bus(len).mix(st, .4).mix(arp, .8).mix(ld, .9).mix(tk, .6).mix(co, 1).mix(dr, .12).mix(gt, .25).hp(180), dl = echo(new Bus(len).mix(ld, .9).mix(arp, .4), Q * .75, .45, .4);
  const cut = s => s > DROP - B * .1 && s < DROP ? Math.max(.12, 1 - (s - DROP + B * .1) / .05) : 1;   // un parpadeo de silencio justo antes del golpe
  grabar('genesis', dry.mix(dl).mix(hall(send, 2.8, .26)).brillo(2200, .9).gain(s => (s < DROP ? .85 - .22 * clamp((s - 6) / 4, 0, 1) : 1.05) * Math.min(1, s / .03) * cut(s) * clamp((len - s) / 2, 0, 1)), -14.5);
}
yermo(); genesis();
