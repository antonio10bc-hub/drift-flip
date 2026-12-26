// Compone y graba los temas de duelo y del aeropuerto (DISENO.md §28): node scripts/compone-duelos.mjs [carpeta de salida] [tema]
//   duelo     142 ppm, fa menor: phonk de derrape. Cencerro, bajo 808 que resbala, disco rayado y el grito
//   revancha  152 ppm, re menor: guitarra de surf y quintas con distorsión sobre batería rota
//   cero      172 ppm, mi bemol frigio: metal industrial con coro y bocinazos de metales, y por detrás el espacio. El duelo final. Sus cortes (compases 8 y 32) los usa audio-music.js: CERO_T
//   embarque  112 ppm, sol: piano eléctrico, bajo que rebota y la llamada de megafonía hecha melodía. El aeropuerto
// Los instrumentos son los mismos con los que suena el juego (src/audio/kit.js) y los de sinte.mjs. Todos acaban en compás entero: el juego los encadena. Necesita ffmpeg.
import { execFileSync } from 'node:child_process';
import { writeFileSync, rmSync } from 'node:fs';
import { SR, TAU, rnd, nz, hz, clamp, Bus, echo, hall, colchon, piano, bajo, bombo, caja, plato, soplo, golpe, guia } from './sinte.mjs';
import { KIT, KSR } from '../src/audio/kit.js';
const OUT = process.argv[2] || new URL('../src/music', import.meta.url).pathname.replaceAll('%20', ' ');

// ---------- el banco del juego como instrumentos ----------
const memo = {}, smp = n => memo[n] ||= KIT[n]();
const toca = (b, t, n, v, rate = 1, pan = 0, max = 9) => { const d = smp(n), k = rate * KSR / SR, dur = Math.min(max, (d.length - 2) / KSR / rate); b.add(t, dur, pan, v, (s, i) => { const q = i * k, a = Math.floor(q); return (d[a] + (d[a + 1] - d[a]) * (q - a)) * Math.min(1, (dur - s) / .008); }); };
const nota = (b, t, n, m, v, pan = 0, max) => toca(b, t, n, v, hz(m) / 440, pan, max);
// bajo 808 largo que resbala de una nota a otra
const b808 = (b, t, m, d, v, to = m) => { let p = 0; b.add(t, d, 0, v, s => { const f = hz(m + (to - m) * clamp((s - d * .55) / (d * .3), 0, 1)); p += TAU * f * (1 + 2.2 * Math.exp(-s * 45)) / SR; return Math.tanh(2.6 * Math.sin(p)) * Math.exp(-s * 1.1) * Math.min(1, (d - s) / .012) * Math.min(1, s / .001); }); };
// bajo rasposo: dos sierras que se persiguen con el filtro respirando a compás
const reese = (b, t, m, d, v, wob) => { let p = 0, q = .3, a = 0, c = 0; b.add(t, d, 0, v, s => { p += hz(m) / SR; q += hz(m) * 1.012 / SR; p -= Math.floor(p); q -= Math.floor(q); const k = 1 - Math.exp(-TAU * (180 + 1500 * (.5 - .5 * Math.cos(TAU * s / wob)) ** 2) / SR); a += (p + q - 1 - a) * k; c += (a - c) * k; return Math.tanh(c * 2.4) * Math.min(1, s / .004, (d - s) / .01); }); };

// mezcla final: todos a la misma altura que el resto de temas (unos -9 LUFS), con los picos sujetos
// eq: [graves, medios, agudos] en dB, para que tengan el mismo reparto que los temas de la ciudad
function master(name, b, eq, lufs = -9.2) {
  b.hp(30); let pk = 0; for (let i = 0; i < b.n; i++) pk = Math.max(pk, Math.abs(b.l[i]), Math.abs(b.r[i])); const g = .9 / pk, pcm = Buffer.alloc(b.n * 8);
  for (let i = 0; i < b.n; i++) { pcm.writeFloatLE(b.l[i] * g, i * 8); pcm.writeFloatLE(b.r[i] * g, i * 8 + 4); }
  const raw = `${OUT}/${name}.f32`, inp = ['-f', 'f32le', '-ar', SR, '-ac', 2, '-i', raw]; writeFileSync(raw, pcm);
  const ff = a => execFileSync('ffmpeg', ['-hide_banner', '-nostats', '-y', ...inp, ...a], { stdio: ['ignore', 'ignore', 'pipe'] }), chainOf = db => `bass=g=${eq[0]}:f=85,equalizer=f=1700:t=q:w=0.6:g=${eq[1]},treble=g=${eq[2]}:f=3600,volume=${db}dB,asoftclip=type=tanh:threshold=0.95,alimiter=limit=0.89:attack=2:release=60:level=false`;
  let db = 0; const med = () => { const o = execFileSync('sh', ['-c', `ffmpeg -hide_banner -nostats -f f32le -ar ${SR} -ac 2 -i "${raw}" -af "${chainOf(db)},ebur128" -f null - 2>&1`]).toString(); return +[...o.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].at(-1)[1]; };
  for (let k = 0; k < 4; k++) db += lufs - med();
  ff(['-af', chainOf(db), '-c:a', 'libmp3lame', '-b:a', '128k', `${OUT}/${name}.mp3`]); const fin = med(); rmSync(raw); console.log(name, (b.n / SR).toFixed(1) + ' s', fin + ' LUFS', 'ganancia ' + db.toFixed(1));
}
const reloj = (bpm, sw = 0) => { const Q = 60 / bpm, B = Q * 4; return { Q, B, at: (bar, st = 0) => bar * B + st * Q / 4 + (st % 2 >= 1 ? sw * Q / 4 : 0) }; };
const buses = (n, len) => Array.from({ length: n }, () => new Bus(len));
const filtro = (b, k) => b.each(c => { for (let i = 0; i < c.length; i++) c[i] = Math.tanh(c[i] * k) / k; });

function duelo() {
  const { Q, B, at } = reloj(142), N = 48, len = B * N, [cb, bs, dr, vx, pd, gt, fx] = buses(7, len), kicks = [];
  // la melodía del cencerro: dos compases que preguntan y dos que contestan
  const R = [[0, 77], [3, 77], [6, 80], [8, 77], [11, 75], [14, 72], [16, 77], [19, 77], [22, 82], [24, 80], [27, 77], [30, 75], [32, 77], [35, 77], [38, 80], [40, 84], [43, 82], [46, 80], [48, 79], [50, 80], [52, 79], [54, 75], [56, 72], [59, 68], [62, 72]];
  const R2 = [[0, 84], [2, 84], [4, 82], [6, 80], [8, 82], [11, 80], [14, 77], [16, 84], [18, 84], [20, 87], [22, 84], [24, 82], [28, 80], [32, 82], [34, 82], [36, 80], [38, 79], [40, 80], [43, 77], [46, 75], [48, 77], [51, 72], [54, 75], [56, 77], [60, 77], [62, 79]];
  const root = [29, 29, 25, 27], sec = b => b < 4 ? 'in' : b < 12 ? 'a' : b < 20 ? 'b' : b < 24 ? 'br' : b < 32 ? 'a' : b < 44 ? 'c' : 'out';
  for (let bar = 0; bar < N; bar++) {
    const s = sec(bar), r = root[bar % 4], on = s !== 'in' && s !== 'br';
    if (bar % 4 === 0) { const L = s === 'c' || s === 'b' && bar % 8 === 4 ? R2 : R; for (const [st, m] of L) { nota(cb, at(bar, st), 'cencerro', m, .34, st % 4 ? .18 : -.18, .5); if (s === 'c') nota(cb, at(bar, st), 'cencerro', m - 12, .16, 0, .5); } }
    if (on) {
      for (const st of bar % 2 ? [0, 6, 8, 14] : [0, 3, 8, 11]) { bombo(dr, at(bar, st), st % 8 ? .7 : .95, 170, 50, .26); kicks.push(at(bar, st)); }
      for (const st of [4, 12]) { toca(dr, at(bar, st), 'palmada', .62); caja(dr, at(bar, st), .34, 200, 16); }
      for (let st = 0; st < 16; st++) if (st % 2 === 0 || s === 'c' || bar % 4 === 3 && st > 11) plato(dr, at(bar, st), (st % 4 === 2 ? .2 : .1) + rnd() * .03, st % 8 === 6 ? 14 : 62, st % 4 ? .35 : -.3);
      if (bar % 2) for (const k of [0, 1, 2]) plato(dr, at(bar, 14 + k * 2 / 3), .12, 70, .5);   // tresillo del final
      for (const [st, d, m, to] of [[0, 5.6, r, r], [6, 1.8, r + 12, r + 12], [8, 5.6, r, bar % 4 === 3 ? r + 7 : r], [14, 1.9, r + 7, r + 12]]) b808(bs, at(bar, st), m, d * Q / 4, .72, to);
    } else if (s === 'br') { b808(bs, at(bar), r, B * .95, .5, r + (bar === 23 ? 12 : 0)); for (const st of [4, 12]) toca(dr, at(bar, st), 'palmada', .3); }
    for (const m of [r + 24, r + 31, r + 36, r + 39]) colchon(pd, at(bar), m, B, s === 'in' || s === 'br' ? .13 : .07, .04, .1, 5, .012);
    if (s === 'b' || s === 'c') for (const st of [0, 6, 12]) nota(gt, at(bar, st), 'guitarra', r + 24 + 12, .2, st % 4 ? .6 : -.6, Q * (st === 12 ? 1 : 1.4));
    // la voz y el disco: quien manda aquí es la calle
    if (on && bar % 2 === 1) toca(vx, at(bar, 12), 'eh', .5, 1, .1); if (on && bar % 8 === 7) { toca(vx, at(bar, 8), 'ras2', .5, 1, -.4); toca(vx, at(bar, 11), 'ras4', .5, 1.1, .4); toca(vx, at(bar, 14), 'ras3', .5, 1, -.3); } else if (on && bar % 4 === 1) toca(vx, at(bar, 6), 'ras1', .36, .95, .5);
    if (s === 'in' && bar === 3 || bar === 23) { toca(vx, at(bar, 8), 'ras4', .6, .8); toca(vx, at(bar, 12), 'ras2', .6, 1.1); }
  }
  for (const b of [4, 24, 32]) { golpe(fx, at(b), .6); plato(fx, at(b), .4, 3); toca(vx, at(b), 'oh', .4, .8); } for (const b of [2.5, 22, 30.5]) soplo(fx, at(b), at(Math.ceil(b / 4) * 4) - at(b), .3, 300, 6500);
  for (let k = 0; k < 16; k++) caja(dr, at(23, k), .06 + k * .018, 210 + k * 6, 22);
  cb.lp(s => s < at(4) ? 700 + 5000 * (s / at(4)) ** 2 : s > at(20) && s < at(24) ? 1200 + 5000 * ((s - at(20)) / (B * 4)) ** 2 : 9000); filtro(cb, 2.2); pd.lp(s => 900 + 500 * Math.sin(s * .7)).duck(kicks, .75, .11); bs.duck(kicks, .45, .05).lp(2600); gt.duck(kicks, .4, .08); filtro(dr, 1.6);
  const send = new Bus(len).mix(cb, .5).mix(vx, .8).mix(gt, .3).mix(pd, .4).hp(300), dl = echo(new Bus(len).mix(cb, .55).mix(vx, .5), Q * .75, .4, .35);
  master('duelo', new Bus(len).mix(cb, 1.1).mix(pd).mix(gt).mix(vx).ancho(1.35).mix(bs, .8).mix(dr, .95).mix(fx, .6).mix(dl).mix(hall(send, 1.6, .24)).brillo(3000, .25), [-6, 3, 8]);
}

function revancha() {
  const { Q, B, at } = reloj(152), N = 52, len = B * N, [sf, gt, bs, dr, vx, or, fx] = buses(7, len), kicks = [];
  const root = b => [38, 38, 34, 36, 38, 38, 31, 33][b % 8], sec = b => b < 4 ? 'in' : b < 20 ? 'a' : b < 28 ? 'b' : b < 32 ? 'br' : 'c';
  // punteo de surf: baja la escala armónica con la púa a dos manos
  const M = [[0, 86, 4], [4, 85, 2], [6, 86, 2], [8, 81, 6], [14, 82, 2], [16, 81, 4], [20, 79, 2], [22, 77, 2], [24, 79, 8], [32, 82, 4], [36, 81, 2], [38, 82, 2], [40, 77, 6], [46, 79, 2], [48, 76, 4], [52, 77, 2], [54, 79, 2], [56, 81, 8]], pick = (b, t, m, d, v, pan) => { for (let k = 0; k < d; k++) nota(b, t + k * Q / 4, 'surf', m, v * (k ? .62 : 1) * (k % 2 ? .8 : 1), pan, k < d - 1 ? Q / 4 : Q); };
  for (let bar = 0; bar < N; bar++) {
    const s = sec(bar), r = root(bar), minor = ![34, 36, 33].includes(r), on = s !== 'br';
    if (bar % 4 === 0 && (s === 'a' || s === 'c')) for (const [st, m, d] of M) { pick(sf, at(bar, st), m, d, .42, -.12); if (s === 'c') pick(sf, at(bar, st), m - (minor ? 5 : 4) , d, .2, .5); }
    if (s === 'b') [0, 3, 6, 8, 11, 14].forEach((st, i) => nota(sf, at(bar, st), 'surf', r + 36 + [0, 7, 12, 15, 12, 7][i] + (minor ? 0 : i === 3 ? 1 : 0), .4, i % 2 ? .4 : -.4, Q));
    if (on) {
      const K = bar % 2 ? [0, 3, 10, 11] : [0, 7, 10], C = [4, 12]; for (const st of K) { bombo(dr, at(bar, st), st ? .72 : .9, 160, 52, .24); kicks.push(at(bar, st)); } for (const st of C) { caja(dr, at(bar, st), .62, 208, 12); toca(dr, at(bar, st), 'palmada', .22); } for (const st of [7, 9, 15]) caja(dr, at(bar, st), .13, 218, 26);
      for (let st = 0; st < 16; st += 2) plato(dr, at(bar, st), st % 4 ? .24 : .16, s === 'c' ? 9 : 34, .3); if (bar % 8 === 7) [8, 10, 11, 12, 13, 14, 15].forEach((st, i) => toca(dr, at(bar, st), i % 2 ? 'surdo' : 'taiko', .5, 1.7 - i * .1, .5 - i * .16, .3));
      for (let st = 0; st < 16; st += 2) bajo(bs, at(bar, st), r + (st === 6 || st === 14 ? 12 : st === 12 ? 7 : 0), Q * .44, st % 4 ? .34 : .44, 2.6);
      for (const st of s === 'c' ? [0, 2, 4, 6, 8, 10, 12, 14] : [0, 3, 6, 10, 12]) for (const p of [-.8, .8]) nota(gt, at(bar, st) + (p > 0 ? .011 : 0), 'guitarra', r + 24, st % 8 ? .26 : .36, p, Q * (s === 'c' ? .45 : .62));
    } else { for (const p of [-.8, .8]) nota(gt, at(bar), 'guitarra', r + 24, .4, p, B); for (let st = 0; st < 16; st += 2) toca(dr, at(bar, st), 'palmada', .16 + (bar - 28) * .07); bajo(bs, at(bar), r, B * .9, .4, 2.4); }
    if (s !== 'in') for (const m of [r + 24, r + 24 + (minor ? 3 : 4), r + 31]) colchon(or, at(bar), m + 12, B, .05, .02, .08, 4, .01);
    if (on && bar % 4 === 3) { toca(vx, at(bar, 10), 'eh', .5); toca(vx, at(bar, 14), 'eh', .55, 1.06); } if (bar % 8 === 5) toca(vx, at(bar, 6), 'ras2', .4, 1, .5);
  }
  for (const b of [0, 4, 20, 32, 40]) { golpe(fx, at(b), .45); plato(fx, at(b), .45, 2.6, -.3); toca(fx, at(b), 'oh', .25, .9); } soplo(fx, at(30), at(32) - at(30), .32, 300, 7000); for (let k = 0; k < 16; k++) caja(dr, at(31, k), .08 + k * .022, 205 + k * 5, 20);
  gt.duck(kicks, .3, .07); filtro(dr, 1.6); filtro(sf, 1.6); or.lp(2600); bs.lp(1500);
  const send = new Bus(len).mix(sf, .9).mix(vx, .7).mix(gt, .15).mix(dr, .08).hp(260), dl = echo(new Bus(len).mix(sf, .7), Q * .5, .35, .35);
  master('revancha', new Bus(len).mix(sf, 1.25).mix(gt, .85).mix(or).mix(vx, .9).ancho(1.35).mix(bs, .75).mix(dr, 1.05).mix(fx, .6).mix(dl).mix(hall(send, 1.9, .3)).brillo(2600, .25), [-1.5, 3, 5]);
}

function cero() {
  const { Q, B, at } = reloj(172), N = 72, len = B * N, [co, bs, sb, dr, gt, br, ld, ar, sp, tk, vx, fx] = buses(12, len), kicks = [], golpes = [];
  // in: el espacio, antes de salir · a: rompe · h: a medio tiempo, coro y bocinazos · c: segunda fase, doble bombo · v: el vacío · z: final con todo
  const sec = b => b < 8 ? 'in' : b < 24 ? 'a' : b < 32 ? 'h' : b < 48 ? 'c' : b < 56 ? 'v' : 'z';
  // mi bemol frigio: el semitono de arriba (fa bemol) es el que asusta. [bajo, coro]
  const CHD = [[27, [63, 66, 70]], [27, [63, 66, 70]], [28, [64, 68, 71]], [27, [63, 66, 70]], [23, [59, 63, 66]], [25, [61, 65, 68]], [28, [64, 68, 71]], [26, [62, 65, 69]]];
  // riff: [semicorchea, semitonos, larga] en dos compases. Púa apagada y golpes que se quedan
  const RIFF = [[0, 0, 0], [1, 0, 0], [2, 0, 0], [3, 12, 1], [6, 0, 0], [7, 0, 0], [8, 1, 1], [11, 0, 0], [12, 0, 0], [13, 0, 0], [14, 6, 1], [16, 0, 0], [17, 0, 0], [18, 0, 0], [19, 12, 1], [22, 0, 0], [23, 0, 0], [24, 13, 1], [26, 12, 1], [28, 8, 1], [30, 6, 1]];
  const M = [[0, 87, 6], [6, 88, 2], [8, 87, 4], [12, 82, 4], [16, 83, 6], [22, 85, 2], [24, 82, 8], [32, 87, 4], [36, 90, 4], [40, 88, 6], [46, 87, 2], [48, 85, 4], [52, 83, 4], [56, 86, 8]];
  // bocinazo de metales: siete sierras que se abren de golpe
  const braam = (b, t, m, d, v) => [[0, -.7], [.09, .7], [-.09, 0], [12, .4], [11.93, -.4], [7, 0]].forEach(([k, p]) => { let q = rnd(), l = 0, l2 = 0; const f = hz(m + k); b.add(t, d, p, v, s => { q += f * (1 - .05 * Math.exp(-s * 9)) / SR; q -= Math.floor(q); const c = 1 - Math.exp(-TAU * (220 + 2900 * Math.min(1, s / .12) * Math.exp(-s * 1.5)) / SR); l += (2 * q - 1 - l) * c; l2 += (l - l2) * c; return Math.tanh(l2 * 2.2) * Math.min(1, s / .02, (d - s) / .12); }); });
  // cuerda de luz: arpegio de cristal que da vueltas por detrás
  const luz = (b, t, m, v, pan) => { const w = TAU * hz(m); b.add(t, .5, pan, v, s => Math.sin(w * s + 2.4 * Math.exp(-s * 14) * Math.sin(w * 3.01 * s)) * Math.exp(-s * 9) * Math.min(1, s / .002)); };
  // golpe de caja de estadio
  const cajon = (t, v) => { caja(dr, t, v, 188, 9); toca(dr, t, 'palmada', v * .5); toca(dr, t, 'taiko', v * .35, 1.9); golpes.push(t); };
  for (let bar = 0; bar < N; bar++) {
    const s = sec(bar), [r, n] = CHD[bar % 8], full = s === 'a' || s === 'c' || s === 'z', fat = s === 'c' || s === 'z';
    // ---- el espacio: siempre está, y se queda solo en la entrada y en el vacío ----
    const hueco = s === 'in' || s === 'v'; for (const m of [r + 12, r + 24, ...n]) colchon(sp, at(bar), m, B, hueco ? .1 : .045, .15, .5, 5, .016);
    if (bar % 2 === 0) for (const [st, m] of [[2, n[2] + 24], [10, n[0] + 25]]) luz(sp, at(bar, st), m, hueco ? .3 : .1, st > 4 ? .8 : -.8);   // señales de radio, lejos
    const A = [n[0], n[1], n[2], n[0] + 12, n[2], n[1] + 12, n[2] + 12, n[1]]; for (let st = 0; st < 16; st++) luz(ar, at(bar, st), A[(st * 3 + bar) % 8] + 12, (hueco ? .1 + (s === 'in' ? bar * .012 : (bar - 48) * .02) : s === 'h' ? .15 : .12) * (st % 4 ? .75 : 1.15), Math.sin(st * 1.1 + bar) * .85);
    if (bar % 8 === 0) toca(fx, at(bar), 'gong', hueco ? .7 : .5, .9);
    if (hueco) { if (bar % 2 === 0) braam(br, at(bar), r + (bar % 8 === 6 ? 1 : 0), B * 1.7, .2 + (bar % 8) * .022); reese(bs, at(bar), r + 12, B, .2 + (bar % 8) * .035, B / (bar % 8 > 5 ? 4 : 1)); if (bar % 8 > 1) guia(sp, at(bar), n[2] + 12, B * .9, .05, n[2] + (bar % 2 ? 13 : 11)); }
    if (hueco) for (const [st, v] of [[0, .85], [6, .4], [10, .5], ...(bar % 8 > 3 ? [[3, .35], [12, .5], [14, .55]] : [])]) toca(tk, at(bar, st), 'taiko', v, st % 4 ? 1.2 : .85, st % 4 ? .45 : -.2);
    // ---- coro ----
    if (s === 'h' || fat || s === 'a' && bar % 8 > 3 || s === 'in' && bar > 3) for (const st of s === 'h' ? [0, 6, 12] : fat ? [0, 8] : [0]) for (const m of n) for (const [k, p] of [[0, -.6], [12, .6], [-12, 0]]) toca(co, at(bar, st), 'oh', s === 'h' ? .26 : .17, hz(m - k) / 196, p, s === 'h' ? Q * 1.4 : B);
    // ---- la banda ----
    if (full) {
      const K = fat ? (bar % 4 === 3 ? [0, 1, 2, 3, 6, 7, 8, 9, 10, 11] : [0, 1, 3, 6, 7, 8, 10, 11, 14, 15]) : bar % 2 ? [0, 3, 6, 8, 10, 11] : [0, 3, 6, 7, 10, 14];
      for (const st of K) { bombo(dr, at(bar, st), st % 4 ? .74 : 1, 210, 50, .2); if (st % 2 === 0) kicks.push(at(bar, st)); } for (const st of [4, 12]) cajon(at(bar, st), .85);
      for (const st of [7, 9, 15]) caja(dr, at(bar, st), .13, 225, 26); for (let st = 0; st < 16; st += fat ? 2 : 1) plato(dr, at(bar, st), fat ? (st % 4 ? .2 : .3) : st % 4 === 2 ? .22 : .08, fat ? 11 : 48, st % 4 ? .45 : -.3);
      if (bar % 2 === 0) for (const [st, k, big] of RIFF) { const m = CHD[(bar + (st > 15 ? 1 : 0)) % 8][0] + 12 + k, t = at(bar, st); for (const p of [-.85, .85]) nota(gt, t + (p > 0 ? .008 : 0), 'guitarra', m, big ? .5 : .34, p, big ? Q * .55 : Q * .17); b808(sb, t, m - (k > 5 ? 12 : 0), big ? Q * .5 : Q * .22, big ? .5 : .36); }
      reese(bs, at(bar), r + 12, B, fat ? .42 : .34, bar % 4 === 3 ? Q / 2 : Q);
      if (bar % 4 === 0) braam(br, at(bar), r, B * .9, .22); if (fat && bar % 4 === 2) braam(br, at(bar), r + 1, B * .8, .2);
      if (bar % 8 === 7) [8, 9, 10, 11, 12, 13, 14, 15].forEach((st, i) => toca(tk, at(bar, st), 'taiko', .45 + i * .05, 1.7 - i * .1, .6 - i * .17, .3));
    } else if (s === 'h') {   // medio tiempo: cada golpe pesa una tonelada
      for (const st of [0, 3, 10]) { bombo(dr, at(bar, st), 1, 190, 44, .34); kicks.push(at(bar, st)); } cajon(at(bar, 8), 1); for (let st = 0; st < 16; st += 4) plato(dr, at(bar, st), .3, 7, st % 8 ? .5 : -.4);
      b808(sb, at(bar), r + 12, B * .6, .75, r + (bar % 4 === 3 ? 13 : 12)); b808(sb, at(bar, 10), r + 12, Q * 1.4, .6, r); reese(bs, at(bar), r + 12, B, .5, bar % 2 ? Q / 2 : Q * 2 / 3);
      braam(br, at(bar), r, Q * 2.4, .34); braam(br, at(bar, 10), r + (bar % 2 ? 1 : 12), Q * 1.4, .28); for (const p of [-.85, .85]) nota(gt, at(bar), 'guitarra', r + 12, .5, p, Q * 2);
    }
    // ---- melodía: sintetizador que canta como un theremín sobre los metales; al final, a dos voces ----
    if (bar % 4 === 0 && (s === 'a' && bar >= 16 || fat)) for (const [st, m, d] of M) { const t = at(bar, st), D = d * Q / 4; guia(ld, t, m, D, .17, m - 1); nota(ld, t, 'metal', m - 12, .36, -.2, D + .1); if (s === 'z' && bar >= 64) { guia(ld, t, m - 5, D, .1); nota(ld, t, 'metal', m - 17, .26, .4, D + .1); } }
    if (full && bar % 4 === 3) { toca(vx, at(bar, 12), 'eh', .55, .8); toca(vx, at(bar, 8), 'ras4', .4, .8, .4); } if (full && bar % 4 === 1) toca(vx, at(bar, 14), 'laser', .3, .8, -.5);
  }
  for (const b of [8, 24, 32, 56]) { toca(fx, at(b), 'impacto', 1, .9); golpe(fx, at(b), .7); plato(fx, at(b), .55, 2.2); toca(fx, at(b), 'dragon', .35, .6); toca(fx, at(b) - 1 / .7, 'absorbe', .8, .7); soplo(fx, at(b - 3), B * 3, .24, 220, 5200); for (let k = 0; k < 16; k++) if (b !== 24) caja(dr, at(b - 1, k), .08 + k * .03, 195 + k * 6, 20); }
  for (const b of [48, 64]) { toca(fx, at(b), 'impacto', .8, .75); plato(fx, at(b), .5, 2); toca(fx, at(b), 'portal', .5, .8); }
  co.lp(4600).duck(kicks, .45, .08); bs.duck(kicks, .55, .06); sb.duck(kicks, .4, .04); sp.duck(kicks, .5, .12); filtro(dr, 1.9); gt.duck(golpes, .3, .06); filtro(gt, 1.5); br.lp(5200); ar.lp(t => 2600 + 1800 * Math.sin(t * .45));
  const send = new Bus(len).mix(co, .8).mix(ld, .6).mix(tk, .6).mix(br, .5).mix(vx, .7).mix(ar, .9).mix(sp, .8).mix(dr, .05).hp(230), dl = echo(new Bus(len).mix(ld, .5).mix(vx, .5).mix(ar, 1).mix(sp, .4), Q * .75, .5, .45);
  master('cero', new Bus(len).mix(co, 1.05).mix(gt, .95).mix(br, .9).mix(ld, 1.05).mix(ar, 1.1).mix(sp, 1.1).mix(vx).ancho(1.45).mix(tk, .9).mix(bs, .62).mix(sb, .7).mix(dr, 1.1).mix(fx, .75).mix(dl).mix(hall(send, 3.6, .3)).brillo(2800, .3), [-3, 3.5, 6], -8.6);
}

function embarque() {
  const { Q, B, at } = reloj(112, .22), N = 40, len = B * N, [ep, bs, dr, ch, pd, gt, vx] = buses(7, len), kicks = [];
  // do mayor 9 · si menor 7 · la menor 9 · re 13: siempre a punto de despegar. La melodía es el «ding, dang, dong» de la megafonía
  const CHD = [[36, [64, 67, 71, 74]], [35, [62, 66, 69, 74]], [33, [60, 64, 67, 71]], [38, [60, 64, 66, 71]]], sec = b => b < 4 ? 'in' : b < 12 ? 'a' : b < 20 ? 'b' : b < 24 ? 'br' : b < 36 ? 'c' : 'out';
  const M = [[0, 86], [4, 83], [8, 79], [14, 81], [16, 83], [22, 81], [26, 78], [32, 79], [36, 83], [40, 88], [46, 86], [48, 84], [52, 81], [56, 78], [60, 79]];
  for (let bar = 0; bar < N; bar++) {
    const s = sec(bar), [r, n] = CHD[bar % 4], on = s !== 'in' && s !== 'br', hum = () => rnd() * .008;
    for (const [st, v, d] of bar % 2 ? [[0, .3, 2], [3, .2, 1], [7, .28, 2], [11, .22, 1], [14, .24, 1]] : [[0, .3, 3], [6, .24, 1], [10, .28, 2], [13, .18, 1]]) n.forEach((m, i) => nota(ep, at(bar, st) + i * .006 + hum(), 'piano', m, v * .7, i / 3 - .5, d * Q * .5));
    if (s !== 'in') for (const [st, m, v] of [[0, r, .5], [3, r + 12, .3], [4, r, .22], [6, r + 7, .36], [8, r, .42], [11, r + 10, .3], [12, r + 12, .4], [14, r + 7, .3], [15, r + 9, .24]]) if (s !== 'br' || !(st % 8)) bajo(bs, at(bar, st), m, Q * (st % 8 ? .22 : .5), v, 2.2);
    if (on) {
      for (const st of [0, 4, 8, 12]) { bombo(dr, at(bar, st), .8, 140, 50, .24); kicks.push(at(bar, st)); } for (const st of [4, 12]) { toca(dr, at(bar, st), 'palmada', .5); caja(dr, at(bar, st), .16, 190, 20); }
      for (let st = 0; st < 16; st++) plato(dr, at(bar, st), st % 4 === 2 ? .26 : .06 + rnd() * .04, st % 4 === 2 ? 17 : 70, st % 2 ? .4 : -.3); if (s === 'c') for (const st of [0, 3, 6, 10, 12]) toca(dr, at(bar, st), 'palos', .12, 1, .6);
    } else if (s === 'br') for (const st of [4, 12]) toca(dr, at(bar, st), 'palmada', .3);
    if (bar % 4 === 0 && s !== 'b') for (const [st, m] of M) if (s !== 'in' || st < 16) { nota(ch, at(bar, st), s === 'c' ? 'marimba' : 'piano', m, .34, .15, 1.2); nota(ch, at(bar, st), 'piano', m + 12, .1, -.4, 1); }
    if (s === 'b' || s === 'c') for (const st of [2, 5, 7, 10, 13, 15]) n.slice(1).forEach((m, i) => nota(gt, at(bar, st) + i * .004, 'surf', m + 12, .11, -.55, .07));   // guitarra muda, a contratiempo
    for (const m of n) colchon(pd, at(bar), m, B, .045, .3, .4, 5, .008);
    if (s === 'b' && bar % 4 === 0) [[0, 91], [6, 90], [8, 88], [14, 86], [16, 83], [32, 88], [38, 86], [40, 84], [46, 83], [48, 81], [54, 83], [56, 86]].forEach(([st, m]) => nota(ch, at(bar, st), 'flauta', m, .26, -.1, 1));
    if (on && bar % 8 === 7) { toca(vx, at(bar, 12), 'eh', .3); toca(vx, at(bar, 8), 'ras1', .26, 1.05, .4); }
  }
  ep.duck(kicks, .3, .1); pd.lp(2200).duck(kicks, .6, .13); bs.lp(1500); filtro(dr, 1.4);
  const send = new Bus(len).mix(ep, .5).mix(ch, 1).mix(pd, .4).mix(gt, .4).mix(vx, .6).hp(260), dl = echo(new Bus(len).mix(ch, .8), Q * .75, .42, .4);
  master('embarque', new Bus(len).mix(ep, 1.1).mix(ch, 1.2).mix(gt, 1.2).mix(pd).mix(vx).ancho(1.5).mix(bs, .8).mix(dr, .95).mix(dl).mix(hall(send, 2, .26)).brillo(2600, .35), [-.5, 2, 9], -10);
}
const T = { duelo, revancha, cero, embarque }; for (const n in T) if (!process.argv[3] || process.argv[3] === n) T[n]();
