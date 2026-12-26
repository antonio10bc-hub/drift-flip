// La banda: el banco de instrumentos del juego (src/audio/kit.js) más los sintetizadores y la mezcla final que comparten compone-duelos.mjs, compone-jefes.mjs y compone-ciudad.mjs.
import { execFileSync } from 'node:child_process';
import { writeFileSync, rmSync } from 'node:fs';
import { SR, TAU, rnd, nz, hz, clamp, Bus, bombo, plato, golpe } from './sinte.mjs';
import { KIT, KSR } from '../src/audio/kit.js';
export const CARPETA = process.argv[2] || new URL('../src/music', import.meta.url).pathname.replaceAll('%20', ' ');
export const compon = T => { for (const n in T) if (!process.argv[3] || process.argv[3].split(',').includes(n)) T[n](); };

// ---------- el banco del juego como instrumentos ----------
const memo = {}, smp = n => memo[n] ||= KIT[n]();
export const toca = (b, t, n, v, rate = 1, pan = 0, max = 9) => { const d = smp(n), k = rate * KSR / SR, dur = Math.min(max, (d.length - 2) / KSR / rate); b.add(t, dur, pan, v, (s, i) => { const q = i * k, a = Math.floor(q); return (d[a] + (d[a + 1] - d[a]) * (q - a)) * Math.min(1, (dur - s) / .008); }); };
export const nota = (b, t, n, m, v, pan = 0, max) => toca(b, t, n, v, hz(m) / 440, pan, max);

// ---------- bajos ----------
// 808 largo que resbala de una nota a otra; `dirt`: cuánto se rompe
export const b808 = (b, t, m, d, v, to = m, dirt = 2.6) => { let p = 0; b.add(t, d, 0, v, s => { const f = hz(m + (to - m) * clamp((s - d * .55) / (d * .3), 0, 1)); p += TAU * f * (1 + 2.2 * Math.exp(-s * 45)) / SR; return Math.tanh(dirt * Math.sin(p)) * Math.exp(-s * 1.1) * Math.min(1, (d - s) / .012) * Math.min(1, s / .001); }); };
// bajo rasposo: dos sierras que se persiguen con el filtro respirando a compás
export const reese = (b, t, m, d, v, wob) => { let p = 0, q = .3, a = 0, c = 0; b.add(t, d, 0, v, s => { p += hz(m) / SR; q += hz(m) * 1.012 / SR; p -= Math.floor(p); q -= Math.floor(q); const k = 1 - Math.exp(-TAU * (180 + 1500 * (.5 - .5 * Math.cos(TAU * s / wob)) ** 2) / SR); a += (p + q - 1 - a) * k; c += (a - c) * k; return Math.tanh(c * 2.4) * Math.min(1, s / .004, (d - s) / .01); }); };
// bajo de goma: FM con un mordisco al empezar cada nota
export const goma = (b, t, m, d, v, mord = 3) => { const w = TAU * hz(m); b.add(t, d + .04, 0, v, s => Math.tanh(1.7 * Math.sin(w * s + (.5 + mord * Math.exp(-s * 16)) * Math.sin(w * s))) * Math.min(1, s / .003, (d + .04 - s) / .04)); };
// subgrave limpio
export const sub = (b, t, m, d, v, to = m) => { let p = 0; b.add(t, d, 0, v, s => { p += TAU * hz(m + (to - m) * clamp((s - d * .6) / (d * .3), 0, 1)) / SR; return (Math.sin(p) + .18 * Math.sin(2 * p)) * Math.min(1, s / .006, (d - s) / .02); }); };

// ---------- sintetizadores (sierra y pulso sin aliasing) ----------
const blep = (p, d) => p < d ? (p /= d, p + p - p * p - 1) : p > 1 - d ? (p = (p - 1) / d, p * p + p + p + 1) : 0;
const saw = (p, d) => 2 * p - 1 - blep(p, d), pul = (p, d, w) => { const q = p - w + (p < w ? 1 : 0); return (p < w ? 1 : -1) + blep(p, d) - blep(q, d) - (2 * w - 1); };
// voz genérica: `osc` y filtro de dos polos que va de `cut` a `cut + abre` y se cierra; vibrato que llega tarde; `from`: resbala desde otra nota
const voz = (b, t, m, d, v, pan, { osc = saw, det = 0, from = m, gl = .05, cut = 6000, abre = 0, cae = 9, a = .006, r = .1, vib = .005, w = .5, pwm = 0, dirt = 0, sube = 0 }) => {
  let p = rnd(), l = 0, l2 = 0, k = 0; const f0 = hz(m) * (1 + det);
  b.add(t, d + r, pan, v, (s, i) => {
    if (!(i & 15)) k = 1 - Math.exp(-TAU * Math.min(16000, (cut + abre * Math.min(1, s / .012) * Math.exp(-s * cae)) * (1 + sube * s / d)) / SR);
    const f = f0 * (from === m ? 1 : 2 ** ((from - m) * Math.max(0, 1 - s / gl) / 12)) * (1 + vib * Math.sin(TAU * 5.6 * s) * clamp(s * 3.2 - .6, 0, 1)), q = f / SR; p += q; p -= Math.floor(p);
    l += (osc(p, q, w + pwm * Math.sin(TAU * .7 * (t + s))) - l) * k; l2 += (l - l2) * k; const y = l2 * Math.min(1, s / a) * (s > d ? 1 - (s - d) / r : 1); return dirt ? Math.tanh(y * dirt) / Math.tanh(dirt) : y;
  });
};
// muralla de siete sierras: acordes y melodías anchas
export const sierras = (b, t, m, d, v, o = {}) => { const n = o.n || 7; for (let k = 0; k < n; k++) { const q = n > 1 ? k / (n - 1) * 2 - 1 : 0; voz(b, t, m, d, v / Math.sqrt(n), q * (o.ancho ?? .9), { r: .12, ...o, det: q * (o.sep ?? .009) }); } };
// melodía de consola portátil: dos pulsos, uno a cada lado
export const pulso = (b, t, m, d, v, o = {}) => { voz(b, t, m, d, v * .75, -(o.ancho ?? .35), { osc: pul, w: .25, r: .05, a: .002, cut: 9000, ...o, det: -.0015 }); voz(b, t, m, d, v * .75, o.ancho ?? .35, { osc: pul, w: .5, r: .05, a: .002, cut: 9000, ...o, det: .0015 }); };
// pellizco: sierra que se cierra enseguida, para arpegios
export const pellizco = (b, t, m, v, pan = 0, o = {}) => voz(b, t, m, .16, v, pan, { cut: 500, abre: 7000, cae: 17, a: .001, r: .16, vib: 0, ...o });
// sección de metales: cuatro sierras que entran con un resbalón y se abren; el tema épico
export const metales = (b, t, m, d, v, o = {}) => { for (const [q, p] of [[-.005, -.6], [.0035, .55], [-.0015, .15], [.006, -.2]]) voz(b, t + rnd() * .006, m, d, v * .55, p, { cut: 1500, abre: 3600, cae: 3.5, a: .018, r: .09, gl: .06, from: m - .7, dirt: 1.6, vib: .006, ...o, det: q }); };
// bocinazo: siete sierras graves que se abren de golpe
export const braam = (b, t, m, d, v) => [[0, -.7], [.09, .7], [-.09, 0], [12, .4], [11.93, -.4], [7, 0]].forEach(([k, p]) => { let q = rnd(), l = 0, l2 = 0; const f = hz(m + k); b.add(t, d, p, v, s => { q += f * (1 - .05 * Math.exp(-s * 9)) / SR; q -= Math.floor(q); const c = 1 - Math.exp(-TAU * (220 + 2900 * Math.min(1, s / .12) * Math.exp(-s * 1.5)) / SR); l += (2 * q - 1 - l) * c; l2 += (l - l2) * c; return Math.tanh(l2 * 2.2) * Math.min(1, s / .02, (d - s) / .12); }); });
// cuerda de luz: campanilla de cristal
export const luz = (b, t, m, v, pan) => { const w = TAU * hz(m); b.add(t, .5, pan, v, s => Math.sin(w * s + 2.4 * Math.exp(-s * 14) * Math.sin(w * 3.01 * s)) * Math.exp(-s * 9) * Math.min(1, s / .002)); };
// piano eléctrico: campana al atacar y cuerpo que queda, con trémolo de lado a lado
export const rhodes = (b, t, m, d, v) => { const w = TAU * hz(m), z = rnd() * TAU; for (const p of [-.7, .7]) b.add(t, d + .35, p, v, s => (Math.sin(w * s + (.35 + 1.5 * v * Math.exp(-s * 6)) * Math.sin(w * s)) + .16 * Math.exp(-s * 14) * Math.sin(w * 14 * s)) * Math.exp(-s * (.8 + m / 110)) * (1 + .28 * Math.sin(TAU * 4.4 * s + z + (p > 0 ? Math.PI : 0))) * Math.min(1, s / .003, (d + .35 - s) / .3)); };

// ---------- batería ----------
export const cajaza = (b, t, v, tono = 196, cola = 11) => { let h = 0, g = 0, p = 0; b.add(t, .42, .04, v, s => { const n = nz(); h += (n - h) * .16; g += (n - h - g) * .8; p += TAU * tono * (1 + .55 * Math.exp(-s * 60)) / SR; return Math.tanh(1.5 * (Math.sin(p) * Math.exp(-s * 21) * 1.05 + Math.sin(p * 1.62) * Math.exp(-s * 34) * .35 + g * (.85 * Math.exp(-s * cola) + .5 * Math.exp(-s * 60)))); }); };
export const crash = (b, t, v, pan = 0) => { for (const q of [-.7, .7]) { let h = 0, g = 0; b.add(t, 2.2, clamp(pan + q, -1, 1), v, s => { const n = nz(); h += (n - h) * .42; g += (n - h - g) * .75; return g * (Math.exp(-s * 2.4) + .8 * Math.exp(-s * 22)) * Math.min(1, (2.2 - s) / .3); }); } };
export const caida = (b, t, d, v, f0 = 2600, f1 = 70) => { let p = 0, l = 0; b.add(t, d, 0, v, s => { const u = s / d; p += TAU * f0 * (f1 / f0) ** u / SR; l += (nz() - l) * (.5 * (1 - u) + .02); return (Math.sin(p) * .35 + l) * (1 - u) ** 1.5 * Math.min(1, s / .004); }); };

// ---------- montaje ----------
export const reloj = (bpm, sw = 0) => { const Q = 60 / bpm, B = Q * 4; return { Q, B, at: (bar, st = 0) => bar * B + st * Q / 4 + (st % 2 >= 1 ? sw * Q / 4 : 0) }; };
// segunda voz: la nota del acorde que queda justo por debajo de la melodía, a una tercera como poco
export const debajo = (m, acorde) => { for (let q = m - 3; q > m - 12; q--) if (acorde.some(a => (a - q) % 12 === 0)) return q; return m - 12; };
// una melodía escrita por compases: [[semicorchea, nota, semicorcheas], …]
export const canta = (M, bar0, at, Q, fn) => M.forEach((c, i) => c.forEach(([st, m, d]) => fn(at(bar0 + i, st), m, d * Q / 4, bar0 + i)));
// redoble que sube hasta el compás `bar`, y golpe que abre cada parte
export const redoble = (b, at, bar, v = 1, tono = 200) => { for (let k = 0; k < 16; k++) if (k > 7 || k % 2 === 0) cajaza(b, at(bar - 1, k), (.12 + k * .034) * v, tono + k * 5, 17); };
export const abre = (fx, t, v = 1) => { toca(fx, t, 'impacto', .75 * v, .95); golpe(fx, t, .4 * v); crash(fx, t, .5 * v); };
// batería rota de drum & bass: bombo, caja y golpecitos fantasma, con variación cada dos compases
export const rompe = (dr, cj, at, bar, kicks, v = 1, tono = 214) => { const K = [[0, 10], [0, 2, 10], [0, 10, 11], [0, 6, 10]][bar % 4], C = bar % 4 === 3 ? [4, 12, 15] : [4, 12]; for (const st of K) { bombo(dr, at(bar, st), (st ? .85 : 1.05) * v, 200, 52, .19); kicks.push(at(bar, st)); } for (const st of C) cajaza(cj, at(bar, st), (st === 15 ? .4 : .76) * v, tono, 12); for (const st of [7, 9, 14]) cajaza(cj, at(bar, st), .13 * v, tono + 22, 26); for (let st = 0; st < 16; st++) plato(dr, at(bar, st), (st % 4 === 2 ? .3 : st % 2 ? .07 : .17) * v, st % 8 === 6 ? 12 : 55, st % 4 ? .4 : -.35); };
export const buses = (n, len) => Array.from({ length: n }, () => new Bus(len));
export const filtro = (b, k) => b.each(c => { for (let i = 0; i < c.length; i++) c[i] = Math.tanh(c[i] * k) / k; });

// mezcla final a mano (CERO y el aeropuerto). eq: [graves, medios, agudos] en dB
const FF = ['-hide_banner', '-nostats', '-y'];
const crudo = (name, b) => { b.hp(30); let pk = 0; for (let i = 0; i < b.n; i++) pk = Math.max(pk, Math.abs(b.l[i]), Math.abs(b.r[i])); const g = .9 / pk, pcm = Buffer.alloc(b.n * 8); for (let i = 0; i < b.n; i++) { pcm.writeFloatLE(b.l[i] * g, i * 8); pcm.writeFloatLE(b.r[i] * g, i * 8 + 4); } const raw = `${CARPETA}/${name}.f32`; writeFileSync(raw, pcm); return raw; };
const entra = raw => ['-f', 'f32le', '-ar', SR, '-ac', 2, '-i', raw], cierra = db => `volume=${db}dB,asoftclip=type=tanh:threshold=0.95,alimiter=limit=0.89:attack=2:release=60:level=false`;
const sonoridad = (raw, af) => +[...execFileSync('sh', ['-c', `ffmpeg -hide_banner -nostats -f f32le -ar ${SR} -ac 2 -i "${raw}" -af "${af},ebur128" -f null - 2>&1`]).toString().matchAll(/I:\s+(-?[\d.]+) LUFS/g)].at(-1)[1];
function escribe(name, raw, cad, lufs, secs) {
  let db = 0; for (let k = 0; k < 4; k++) db += lufs - sonoridad(raw, `${cad},${cierra(db)}`);
  execFileSync('ffmpeg', [...FF, ...entra(raw), '-af', `${cad},${cierra(db)}`, '-c:a', 'libmp3lame', '-b:a', '128k', `${CARPETA}/${name}.mp3`], { stdio: 'ignore' }); rmSync(raw); console.log(name, secs.toFixed(1) + ' s', 'ganancia ' + db.toFixed(1), cad);
}
export function master(name, b, eq, lufs = -9.2) { escribe(name, crudo(name, b), `bass=g=${eq[0]}:f=85,equalizer=f=1700:t=q:w=0.6:g=${eq[1]},treble=g=${eq[2]}:f=3600`, lufs, b.n / SR); }

// masterización por referencia: reparto por bandas, anchura y sonoridad como la media de los temas de la ciudad, que es a lo que suena el juego.
// `valles`: [desde, hasta, cuánto] en segundos · `color`: dB de más o de menos que se le dejan a cada banda por ser como es (un tema pesado lleva más graves)
const BANDA = [[20, 60], [60, 120], [120, 300], [300, 800], [800, 2500], [2500, 6000], [6000, 11000]], REF = [-9, -8.8, -8.6, -8.8, -5.8, -8.6, -12.8], ANCHO = .54;
function reparto(l, r) {   // energía por bandas del centro, en dB sobre el total, y anchura (lados / centro)
  const n = 4096, A = new Float64Array(n / 2), re = new Float64Array(n), im = new Float64Array(n); let mm = 0, ss = 0;
  for (let i = 0; i < l.length; i++) { mm += ((l[i] + r[i]) / 2) ** 2; ss += ((l[i] - r[i]) / 2) ** 2; }
  for (let o = 0; o + n < l.length; o += n * 3) {
    for (let i = 0; i < n; i++) { let j = 0; for (let k = i, q = n >> 1; q; q >>= 1, k >>= 1) if (k & 1) j |= q; re[j] = (l[o + i] + r[o + i]) / 2 * (.5 - .5 * Math.cos(TAU * i / n)); im[j] = 0; }
    for (let s = 2; s <= n; s <<= 1) { const h = s >> 1, wr = Math.cos(TAU / s), wi = -Math.sin(TAU / s); for (let i = 0; i < n; i += s) { let cr = 1, ci = 0; for (let k = 0; k < h; k++) { const a = i + k, c = a + h, x = re[c] * cr - im[c] * ci, y = re[c] * ci + im[c] * cr; re[c] = re[a] - x; im[c] = im[a] - y; re[a] += x; im[a] += y; const z = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = z; } } }
    for (let i = 0; i < n / 2; i++) A[i] += re[i] ** 2 + im[i] ** 2;
  }
  const T = A.reduce((a, c) => a + c, 0); return { b: BANDA.map(([a, c]) => { let e = 0; for (let i = Math.ceil(a * n / SR); i < c * n / SR; i++) e += A[i]; return 10 * Math.log10(e / T + 1e-9); }), w: Math.sqrt(ss / mm) };
}
export function masteriza(name, b, { color = [], lufs = -8.6, ancho = ANCHO, valles = [] } = {}) {
  if (valles.length) b.gain(t => { let g = 1; for (const [a, c, k] of valles) if (t > a && t < c) g = Math.min(g, k + (1 - k) * Math.max(0, 1 - (t - a) / .15, (t - c + .15) / .15)); return g; });   // las partes tranquilas respiran
  // los graves, al centro; los lados se abren hasta la anchura pedida
  const lado = new Bus(b.n / SR); for (let i = 0; i < b.n; i++) lado.l[i] = (b.l[i] - b.r[i]) / 2; const K = 1 - Math.exp(-TAU * 160 / SR); let a = 0; for (let i = 0; i < b.n; i++) { a += (lado.l[i] - a) * K; lado.l[i] -= a; }
  const raw = crudo(name, b), eq = BANDA.map(() => 0), cad = () => BANDA.map(([a, c], i) => `equalizer=f=${Math.round(Math.sqrt(a * c))}:t=o:w=${i < 1 ? 1.4 : Math.log2(c / a).toFixed(2)}:g=${eq[i].toFixed(1)}`).join(',') + ',acompressor=threshold=-16dB:ratio=1.8:attack=18:release=140:knee=6';
  let m; for (let k = 0; k < 4; k++) { const o = execFileSync('ffmpeg', [...FF, ...entra(raw), '-af', cad(), '-f', 'f32le', '-'], { stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 30 }), f = new Float32Array(o.buffer.slice(o.byteOffset, o.byteOffset + (o.length & ~7))), l = new Float32Array(f.length / 2), r = new Float32Array(f.length / 2); for (let i = 0; i < l.length; i++) { l[i] = f[2 * i]; r[i] = f[2 * i + 1]; } m = reparto(l, r); if (k < 3) for (let i = 0; i < 7; i++) eq[i] = clamp(eq[i] + .75 * (REF[i] + (color[i] || 0) - m.b[i]), -9, 9); }
  rmSync(raw); const x = clamp(ancho / m.w, .6, 2.4) - 1; for (let i = 0; i < b.n; i++) { b.l[i] += lado.l[i] * x; b.r[i] -= lado.l[i] * x; }
  escribe(name, crudo(name, b), cad(), lufs, b.n / SR);
}
