// ---------- Drift Flip · banco de sonidos propios ----------
// Instrumentos, percusión, voces y bichos, tocados muestra a muestra una sola vez y guardados: audio.js los dispara como si fueran grabaciones (más o menos agudos).
// Aquí no hay Web Audio: KIT[nombre]() devuelve un Float32Array a KSR, con pico 1. Los melódicos suenan en A = 440 Hz (`rate = Hz / 440`).
// Quién suena en cada sitio lo dice places.js. El azar es propio: no gasta el del mapa.
export const KSR = 32000;
const TAU = Math.PI * 2, A = 440;
let sd = 11; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647, nz = () => rn() * 2 - 1, rr = (a, b) => a + rn() * (b - a);
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ex = (t, k) => Math.exp(-t * k), at = (t, a) => Math.min(1, t / a), sin = Math.sin;

const buf = s => new Float32Array(Math.ceil(s * KSR));
const make = (s, fn) => { const b = buf(s); for (let i = 0; i < b.length; i++) b[i] = fn(i / KSR, i); return b; };
const mix = (b, o, t = 0, v = 1) => { const i0 = Math.round(t * KSR); for (let i = 0; i < o.length && i0 + i < b.length; i++) if (i0 + i >= 0) b[i0 + i] += o[i] * v; return b; };
const each = (b, fn) => { for (let i = 0; i < b.length; i++) b[i] = fn(b[i], i / KSR); return b; };
const lp = (b, f) => { let a = 0, c = 0; for (let i = 0; i < b.length; i++) { const k = 1 - Math.exp(-TAU * (typeof f === 'function' ? f(i / KSR) : f) / KSR); a += (b[i] - a) * k; c += (a - c) * k; b[i] = c; } return b; };
const hp = (b, f) => { const k = 1 - Math.exp(-TAU * f / KSR); let a = 0; for (let i = 0; i < b.length; i++) { a += (b[i] - a) * k; b[i] -= a; } return b; };
const bp = (b, f, Q) => { let l = 0, m = 0; const o = new Float32Array(b.length); for (let i = 0; i < b.length; i++) { const w = 2 * sin(Math.PI * Math.min(KSR / 7, typeof f === 'function' ? f(i / KSR) : f) / KSR); l += w * m; m += w * (b[i] - l - m / Q); o[i] = m / Q; } return o; };
const sat = (b, k) => each(b, x => Math.tanh(x * k));
const end = (b, fade = .02) => { let p = 1e-6; const n = b.length, f = fade * KSR; for (const x of b) p = Math.max(p, Math.abs(x)); for (let i = 0; i < n; i++) b[i] = b[i] / p * Math.min(1, (n - i) / f); return b; };
// oscilador: f y v pueden cambiar con el tiempo; s: seno, w: sierra, q: cuadrada
const osc = (s, sh, f, v) => { let p = rn(); return make(s, t => { p += (typeof f === 'function' ? f(t) : f) / KSR; p -= Math.floor(p); return (sh === 's' ? sin(TAU * p) : sh === 'w' ? 2 * p - 1 : p < .5 ? 1 : -1) * v(t); }); };
const noise = (s, v) => make(s, t => nz() * v(t));
const modes = (s, L, v = 1) => { const b = buf(s); for (const [f, k, a] of L) { const p = rn(); for (let i = 0; i < b.length; i++) { const t = i / KSR; b[i] += sin(TAU * (f * t + p)) * ex(t, k) * a * v * at(t, .0008); } } return b; };
// cuerda pulsada: br (0 oscura..1 brillante) · hold: cuánto dura · bend: la nota entra desafinada y cae a su sitio · pk: dónde se pulsa
function string(s, f, { br = .7, hold = .996, bend = 0, pk = .18 } = {}) {
  const N = Math.ceil(KSR / f) + 4, D = new Float32Array(N * 2), E = new Float32Array(Math.round(KSR / f)); let p = 0;
  for (let i = 0; i < E.length; i++) { p += (nz() - p) * br; E[i] = p; }
  const cut = Math.max(1, Math.round(E.length * pk)), X = E.map((x, i) => x - E[(i + cut) % E.length]); let z = 0, w = 0;
  return make(s, (t, i) => { const d = KSR / (f * (1 + bend * ex(t, 22))) - .5, q = w - d + D.length * 2, a = Math.floor(q), k = q - a, y = D[a % D.length] * (1 - k) + D[(a + 1) % D.length] * k, o = (y + z) * .5; z = y; D[w] = (i < X.length ? X[i] : 0) + o * hold; w = (w + 1) % D.length; return D[(w - 1 + D.length) % D.length]; });
}
// garganta: pulso de las cuerdas vocales (con aire y temblor) por las formantes de la vocal. F: [frecuencia, Q, peso], y cada una puede moverse
function throat(s, f, F, v, { air = .12, rough = 0, jit = .012, pe = .82 } = {}) {
  let p = rn(), j = 0, g = 1; const src = make(s, t => { j += (nz() - j) * .002; p += (typeof f === 'function' ? f(t) : f) * (1 + j * jit * 20) / KSR; if (p >= 1) { p -= 1; g = 1 - rough * rn(); } return ((p < .6 ? sin(Math.PI * p / .6) ** 2 : 0) * 2 - .6 + (1 - p) * .5) * g; });
  let last = 0, wind = 0; each(src, x => { const y = x - pe * last; last = x; wind += (nz() - wind) * .35; return y + wind * air * .45; });   // los agudos que da la boca abierta: sin ellos no se entiende la vocal
  const o = buf(s); for (const [q, Q, a] of F) mix(o, bp(src, q, Q), 0, a); return each(o, (x, t) => x * v(t));
}
const drum = (s, f0, f1, k, dec, hit = .3, tone = 900) => { let p = 0; const b = make(s, t => { p += (f1 + (f0 - f1) * ex(t, k)) / KSR; return sin(TAU * p) * ex(t, dec) * at(t, .001); }); return mix(b, lp(noise(.05, t => ex(t, 90)), tone), 0, hit * 3); };
// disco rayado: la mano mueve la aguja (pos, en segundos) por la muestra
const scratch = (from, s, pos, gate) => make(s, t => { const q = cl(pos(t) * KSR, 0, from.length - 2), i = Math.floor(q); return (from[i] + (from[i + 1] - from[i]) * (q - i)) * gate(t); });

const memo = {}; const own = n => memo[n] ||= RAW[n]();   // piezas que usan otras
const crowdVox = (n, s, F, pitch, v) => { const b = buf(s + .06); for (let i = 0; i < n; i++) { const f = pitch(i), d = rr(0, .035), sc = rr(.92, 1.1); mix(b, throat(s, t => f * (1 + .1 * ex(t, 18) - .1 * t / s), F.map(([q, Q, a]) => [q * sc, Q, a]), v, { air: .2, rough: .15 }), d, rr(.6, 1)); } return b; };

const RAW = {
  // ---- melódicos (A = 440) ----
  cencerro: () => { const b = osc(.7, 'q', A, t => (.75 * ex(t, 26) + .32 * ex(t, 6.5)) * at(t, .001)); mix(b, osc(.7, 'q', A * 1.483, t => (.6 * ex(t, 30) + .22 * ex(t, 7.5)) * at(t, .001))); const c = bp(b, 1150, 1.1); mix(c, b, 0, .22); return sat(hp(c, 260), 2.2); },   // el cencerro de la 808: la nota del derrape
  kalimba: () => { const b = modes(1.1, [[A, 4.2, 1], [A * 2.01, 8, .16], [A * 5.42, 24, .3], [A * 8.9, 46, .14]]); mix(b, bp(noise(.03, t => ex(t, 160)), 1900, 2), 0, .7); return each(b, (x, t) => x + .1 * Math.sign(x) * Math.max(0, Math.abs(x) - .35) * ex(t, 5)); },
  marimba: () => mix(modes(.8, [[A, 7, 1], [A * 3.93, 21, .34], [A * 9.4, 60, .13]]), lp(noise(.02, t => ex(t, 220)), 1400), 0, .9),
  koto: () => string(1.2, A, { br: .92, hold: .9965, bend: .035, pk: .09 }),
  guzheng: () => { const b = string(1.4, A, { br: .8, hold: .998, bend: -.05, pk: .13 }); return mix(b, string(1.3, A * 2, { br: .6, hold: .995, pk: .2 }), .012, .3); },
  laud: () => { const b = string(1, A, { br: .42, hold: .994, bend: .012, pk: .22 }); mix(b, string(1, A * 1.004, { br: .4, hold: .993, pk: .2 }), .009, .8); return mix(b, drum(.12, 210, 120, 40, 34, .5, 1500), 0, .22); },
  surf: () => { const b = sat(string(1.2, A, { br: .85, hold: .9972, bend: .01, pk: .07 }), 2.4); const o = buf(1.2); mix(o, b); for (const [d, v] of [[.041, .3], [.067, .24], [.093, .2], [.131, .14]]) mix(o, bp(b, 1700, .8), d, v); return each(o, (x, t) => x * (.72 + .28 * sin(TAU * 8.5 * t))); },   // guitarra de surf con muelle y trémolo
  acordeon: () => { const b = buf(.7); for (const [k, v] of [[1, .5], [1.007, .5], [.994, .45], [2.004, .22]]) mix(b, osc(.7, 'w', A * k, t => at(t, .02) * (t < .3 ? 1 : ex(t - .3, 13)) * v)); return hp(lp(b, 3400), 200); },
  esquila: () => { const b = modes(1.2, [[A, 5, .8], [A * 1.53, 7, .7], [A * 2.18, 9, .5], [A * 2.94, 13, .4], [A * 4.4, 22, .25], [A * 5.9, 34, .15]]); return mix(b, bp(noise(.03, t => ex(t, 140)), 2600, 1.4), 0, .8); },   // cencerro de vaca de verdad
  agogo: () => { const b = modes(.7, [[A, 7, 1], [A * 2.03, 9, .5], [A * 2.92, 14, .45], [A * 5.3, 26, .25]]); return sat(mix(b, bp(noise(.02, t => ex(t, 200)), 3200, 1.5), 0, .7), 1.4); },
  piano: () => { const m = t => 1.7 * ex(t, 4.5); return make(1.3, t => (sin(TAU * A * t + m(t) * sin(TAU * A * t)) + .2 * ex(t, 11) * sin(TAU * A * 7 * t)) * ex(t, 3.4) * at(t, .002) * (.85 + .15 * sin(TAU * 5.5 * t))); },   // piano eléctrico: el aeropuerto
  consola: () => osc(.32, 'q', t => A * (t < .035 ? .5 : 1), t => (t < .2 ? 1 : ex(t - .2, 26)) * .9 * at(t, .001)),
  guitarra: () => { const b = string(1, A / 2, { br: .75, hold: .9985, pk: .12 }); mix(b, string(1, A * .75, { br: .7, hold: .9985, pk: .14 }), .004, .9); mix(b, string(1, A, { br: .7, hold: .998, pk: .16 }), .008, .7); return each(hp(lp(sat(b, 9), 3300), 90), (x, t) => x * (t < .5 ? 1 : ex(t - .5, 9))); },   // quinta con distorsión
  metal: () => { const b = buf(.8); for (const [k, v] of [[1, 1], [1.004, .8], [.5, .5]]) mix(b, osc(.8, 'w', t => A * k * (1 - .06 * ex(t, 40)), t => at(t, .018) * (.7 + .3 * ex(t, 9)) * (t < .4 ? 1 : ex(t - .4, 11)) * v)); return lp(b, t => 700 + 4200 * at(t, .05) * ex(t, 3)); },   // viento metal: fanfarrias
  yunque: () => modes(.9, [[A, 6, .6], [A * 2.41, 9, 1], [A * 3.9, 12, .7], [A * 6.7, 20, .5], [A * 9.1, 34, .3]]),
  flauta: () => { let n = 0, p = 0; return make(.75, t => { p += A * (1 - .05 * ex(t, 40)) * (1 + .009 * sin(TAU * 5.6 * t) * cl(t * 5 - .8)) / KSR; n += (nz() - n) * .3; return (sin(TAU * p) + .2 * sin(TAU * 2 * p) + n * (.12 + .7 * ex(t, 45))) * at(t, .025) * (t < .45 ? 1 : ex(t - .45, 12)); }); },
  // ---- percusión ----
  b808: () => { let p = 0; const b = make(1.1, t => { p += (46 + 120 * ex(t, 38)) / KSR; return sin(TAU * p) * ex(t, 3.6) * at(t, .001); }); mix(b, lp(noise(.02, t => ex(t, 200)), 2600), 0, 1); return sat(b, 3.2); },   // distorsionado: también se nota en un móvil
  palmada: () => { const b = buf(.35); for (const d of [0, .011, .021]) mix(b, noise(.012, t => ex(t, 260)), d, .8); mix(b, noise(.3, t => ex(t, 19)), .03, .7); const o = bp(b, 1250, 1.3); return mix(o, hp(b, 2500), 0, .12); },
  taiko: () => sat(mix(drum(1.1, 150, 62, 24, 4.2, .5, 700), drum(.3, 330, 180, 30, 20, .2), 0, .35), 1.7),
  surdo: () => mix(drum(.7, 120, 68, 30, 7, .35, 900), modes(.2, [[212, 22, .3]])),
  djembe: () => mix(drum(.45, 290, 118, 60, 13, .4, 2400), modes(.18, [[415, 26, .4], [730, 40, .25]])),
  darbuka: () => { const b = modes(.4, [[196, 13, 1], [392, 24, .5], [610, 34, .4]]); return mix(b, bp(noise(.05, t => ex(t, 100)), 2400, 1.2), 0, 1.2); },
  palos: () => modes(.16, [[1220, 42, 1], [2610, 60, .5], [4300, 90, .25]]),
  sordo: () => sat(mix(drum(.8, 105, 44, 26, 6, .4, 500), modes(.5, [[131, 9, .3], [311, 14, .16]])), 1.6),   // golpe de contenedor: el aeropuerto
  gong: () => { const b = buf(3.2); for (let i = 0; i < 16; i++) { const f = 92 * (1 + i * .47 + rr(-.06, .06)), k = .9 + i * .22, a = i < 3 ? 1 : .75 / (1 + i * .16), up = .03 + i * .035, p = rn(), b2 = 1 + rr(-.002, .002); for (let n = 0; n < b.length; n++) { const t = n / KSR; b[n] += (sin(TAU * (f * t * (1 - .012 * ex(t, 2)) + p)) + .5 * sin(TAU * (f * b2 * t))) * ex(t, k) * at(t, up) * a; } } return mix(b, drum(.3, 160, 70, 30, 12, .5, 500), 0, 2); },
  silbato: () => { let p = 0; const b = make(.42, t => { p += 2350 * (1 + .035 * sin(TAU * 31 * t)) / KSR; return (sin(TAU * p) + .25 * sin(TAU * 2 * p) + nz() * .12) * (.65 + .35 * sin(TAU * 31 * t)) * at(t, .012) * (t < .33 ? 1 : ex(t - .33, 50)); }); return b; },
  cuica: () => throat(.4, t => 260 + 330 * sin(Math.PI * cl(t / .38)) ** 1.5, [[620, 2, 1], [1300, 3, .6]], t => at(t, .02) * (t < .28 ? 1 : ex(t - .28, 25)), { air: .05, jit: .004 }),
  didge: () => throat(2.2, 69, [[t => 420 + 260 * sin(TAU * 2.1 * t), 5, 1], [t => 1250 + 420 * sin(TAU * 2.1 * t + 1), 7, .5], [130, 1.5, 1.1]], t => at(t, .12) * (.72 + .28 * sin(TAU * 4.2 * t)) * cl((2.2 - t) * 3), { air: .1, jit: .003 }),
  // ---- voces de la calle ----
  eh: () => crowdVox(8, .34, [[540, 5, 1], [1820, 7, 2], [2550, 8, 1.1]], i => [118, 132, 147, 165, 196, 220, 247, 277][i], t => at(t, .018) * (t < .16 ? 1 : ex(t - .16, 17))),   // ¡EH!
  oh: () => crowdVox(9, 1, [[470, 5, 1], [860, 7, .7], [2450, 9, .18]], i => [110, 131, 147, 165, 175, 196, 220, 262, 294][i], t => at(t, .09) * (t < .5 ? 1 : ex(t - .5, 6))),   // ¡OOOH!
  uh: () => crowdVox(6, .5, [[340, 5, 1], [980, 7, .4], [2300, 9, .1]], i => [147, 131, 123, 165, 196, 175][i], t => at(t, .03) * (t < .2 ? 1 : ex(t - .2, 9))),   // uuuh, casi
  // el disco: rayar la voz de arriba. Uno por eje de truco y el frenazo
  ras1: () => scratch(own('eh'), .26, t => .03 + .2 * sin(Math.PI * cl(t / .24)) ** 1.2, t => at(t, .004) * (t > .115 && t < .13 ? .1 : 1) * cl((.26 - t) * 40)),
  ras2: () => scratch(own('eh'), .3, t => .02 + .13 * (1 - Math.cos(TAU * t / .1)) / 2 + t * .15, t => (t % .1 < .012 ? .1 : 1) * cl((.3 - t) * 30)),
  ras3: () => scratch(own('eh'), .2, t => .02 + .24 * cl(t / .17) ** 2, t => cl((.2 - t) * 50)),
  ras4: () => scratch(own('eh'), .34, t => .25 * Math.abs(sin(TAU * t / .3 + t * 6)), t => (.35 + .65 * (sin(TAU * 26 * t) > -.3 ? 1 : 0)) * cl((.34 - t) * 30)),
  freno: () => { const o = own('oh'); return scratch(o, .7, t => .1 + .62 * (1 - (1 - cl(t / .68)) ** 2.4), t => cl((.7 - t) * 8)); },   // el plato se para
  // ---- bichos y sitio ----
  elefante: () => { const f = t => 330 + 420 * at(t, .16) - 190 * cl((t - .55) * 1.6) + 26 * sin(TAU * 23 * t); const b = throat(1.25, f, [[900, 2, 1], [1750, 3, .9], [2900, 4, .5]], t => at(t, .05) * cl((1.25 - t) * 3.2) * (.8 + .2 * sin(TAU * 23 * t)), { air: .3, rough: .35, jit: .03 }); return sat(b, 2); },
  leon: () => { const b = buf(2.2); mix(b, throat(1.5, t => 58 + 48 * sin(Math.PI * cl(t / 1.4)), [[t => 330 + 260 * sin(Math.PI * cl(t / 1.4)), 3, 1], [1050, 3, .4]], t => sin(Math.PI * cl(t / 1.5)) ** .7, { pe: .5, air: .45, rough: .7, jit: .04 })); mix(b, throat(.5, 54, [[300, 3, 1], [800, 3, .3]], t => sin(Math.PI * cl(t / .5)), { pe: .5, air: .5, rough: .7 }), 1.6, .45); return sat(b, 2); },
  dragon: () => { const b = throat(2.2, t => 46 + 60 * at(t, .3) - 38 * cl((t - .8) / 1.4), [[t => 300 + 420 * at(t, .35) - 300 * cl((t - .9) / 1.2), 2.6, 1], [t => 1100 + 500 * at(t, .4), 3, .6], [2700, 3, .25]], t => at(t, .12) * cl((2.2 - t) * 1.1), { pe: .5, air: .5, rough: .8, jit: .05 }); mix(b, lp(noise(2, t => at(t, .4) * cl((2 - t) * .8)), 420), .1, .9); return sat(b, 2.6); },
  yeti: () => { const b = throat(1.5, t => 92 + 118 * at(t, .3) - 100 * cl((t - .6) / .9), [[t => 350 + 480 * at(t, .4) - 420 * cl((t - .7) / .8), 4, 1], [1500, 5, .5], [2600, 6, .2]], t => at(t, .06) * cl((1.5 - t) * 2), { pe: .5, air: .3, rough: .55, jit: .04 }); return sat(b, 2.8); },
  tucan: () => { const b = buf(.62); for (let i = 0; i < 3; i++) mix(b, throat(.15, t => 430 - 1100 * t, [[1250, 4, 1], [2300, 5, .8]], t => at(t, .008) * ex(t, 11), { air: .12, rough: .75, jit: .05 }), i * .2 + rr(0, .02), 1 - i * .15); return sat(b, 2.5); },
  mono: () => { const b = throat(2.4, t => 95 + 60 * sin(Math.PI * cl(t / 2.2)) + 14 * sin(TAU * 7 * t), [[t => 380 + 260 * sin(Math.PI * cl(t / 2)), 4, 1], [900, 5, .5]], t => sin(Math.PI * cl(t / 2.4)) ** .6 * (.7 + .3 * sin(TAU * 7 * t)), { pe: .5, air: .55, rough: .6, jit: .05 }); return sat(b, 2); },   // aullador, a lo lejos en la selva
  gaviota: () => { const b = buf(1.5); [0, .32, .6, .84, 1.05].forEach((d, i) => mix(b, throat(.3, t => 1150 - 40 * i + 520 * sin(Math.PI * cl(t / .13)) * ex(t, 5) - 500 * t, [[1700, 3, 1], [3300, 4, .7]], t => at(t, .02) * ex(t, i ? 9 : 5), { air: .1, rough: .25, jit: .02 }), d, i ? .8 : 1)); return b; },
  cucaburra: () => { const b = buf(1.7); let d = 0; for (let i = 0; i < 11; i++) { const k = sin(Math.PI * (i + 1) / 13), f = 430 + 420 * k; mix(b, throat(.13, t => f * (1 + .5 * sin(Math.PI * cl(t / .1))), [[950, 3, 1], [1900, 4, .8]], t => at(t, .01) * ex(t, 13), { air: .15, rough: .3 }), d, .4 + .6 * k); d += .15 - .035 * k; } return sat(b, 1.6); },   // la risa de Australia
  aguila: () => { const b = buf(1.4); mix(b, osc(.9, 's', t => 2900 - 900 * cl(t / .85) + 60 * sin(TAU * 42 * t), t => at(t, .03) * ex(t, 2.6))); mix(b, bp(noise(.9, t => ex(t, 3)), t => 2900 - 900 * t, 9), 0, .9); return b; },
  corneja: () => { const b = buf(1); for (let i = 0; i < 2; i++) mix(b, throat(.32, t => 330 - 60 * t, [[1150, 3, 1], [1850, 4, .8]], t => at(t, .02) * cl((.32 - t) * 9), { air: .25, rough: .8, jit: .05 }), i * .48); return sat(b, 2); },
  vacas: () => { const b = buf(2.6); let t = 0; while (t < 1.9) { const k = [.62, .74, .93, .55][Math.floor(rn() * 4)], o = own('esquila'), n = buf(1); for (let i = 0; i < n.length; i++) { const q = i * k, a = Math.floor(q); n[i] = (o[a] || 0) * (1 - q + a) + (o[a + 1] || 0) * (q - a); } mix(b, n, t, rr(.25, 1)); t += rr(.09, .38); } return b; },   // un rebaño que se mueve
  batucada: () => { const b = buf(2.6), Q = .134; for (let s = 0; s < 18; s++) { if (s % 8 === 4) mix(b, own('surdo'), s * Q, 1); if (s % 8 === 0) mix(b, own('surdo'), s * Q, .5); mix(b, hp(noise(.05, t => ex(t, 70)), 3000), s * Q, s % 4 === 3 || s % 4 === 0 ? .35 : .14); if ([0, 3, 6, 10, 12].includes(s % 16)) mix(b, own('agogo'), s * Q, .32); } return each(b, (x, t) => x * at(t, .3) * cl((2.6 - t) * 2)); },
  andenes: () => { const b = buf(1.9), N = [0, 4, 7, 12, 11, 7, 9]; N.forEach((n, i) => { const f = A * 2 ** (n / 12); mix(b, modes(.7, [[f, 5, 1], [f * 2, 8, .3], [f * 4, 16, .1]]), i * .17, .6); }); return b; },   // la melodía del andén
  chirridos: () => { const b = buf(1.4); for (let i = 0; i < 6; i++) mix(b, osc(.1, 's', t => 1560 - 330 * (t > .05 ? 1 : 0), t => at(t, .004) * cl((.1 - t) * 60)), i * .22, .8); return b; },   // semáforo de peatones de Tokio
  yate: () => { const b = buf(2); for (const f of [138, 174]) mix(b, osc(1.9, 'w', f, t => at(t, .08) * cl((1.9 - t) * 4) * .5)); return lp(b, 800); },
  globo: () => { const b = noise(1.8, t => at(t, .06) * (t < 1.1 ? 1 : ex(t - 1.1, 7)) * (.75 + .25 * sin(TAU * 19 * t))); const o = lp(b.slice(), 480); mix(o, bp(b, 210, 2), 0, 1.6); return o; },   // quemador: llama que ruge, no siseo
  // fondos que dan la vuelta (4 s): bichos con ritmo, no ruido
  chicharras: () => bed(4, b => { for (let k = 0; k < 5; k++) { const f = Math.round(rr(3400, 5200)), r = [9, 11, 7, 13, 8][k], v = [.5, .35, .4, .25, .3][k], p0 = rn(); loopAdd(b, t => { const g = Math.max(0, sin(TAU * (r * t + p0))) ** 6, slow = .5 + .5 * sin(TAU * (t / 4 + k * .21)); return sin(TAU * f * t) * g * slow * v; }); } }),
  selva: () => bed(4, b => { for (let k = 0; k < 4; k++) { const f = rr(2600, 4300), r = [6, 10, 5, 14][k]; loopAdd(b, t => sin(TAU * Math.round(f) * t) * Math.max(0, sin(TAU * (r * t + k * .3))) ** 8 * .3 * (.5 + .5 * sin(TAU * (t / 4 + k * .27)))); } for (const [d, f] of [[.3, 520], [.55, 520], [1.7, 430], [2.4, 610], [2.62, 610], [3.3, 460]]) wrapMix(b, osc(.14, 's', t => f * (1 + .7 * t / .14), t => sin(Math.PI * cl(t / .14)) ** 2), d, .5); }),   // insectos y ranas
  // ---- CERO (cero-sfx.js): jefe final y agujero negro ----
  braam: () => { const b = buf(2.6), v = t => at(t, .03) * (t < 1.3 ? 1 : ex(t - 1.3, 2.6)); for (const [k, a] of [[1, 1], [1.006, .9], [.994, .9], [2.003, .7], [1.997, .6], [3, .45], [.5, .8]]) mix(b, osc(2.6, 'w', t => 55 * k * (1 - .05 * ex(t, 9)), t => v(t) * a)); const g = lp(sat(b, 1.1), t => 260 + 3000 * at(t, .22) * ex(t, 1.5)); mix(g, osc(2.6, 's', 55, t => v(t) * .7)); return sat(g, 2.6); },   // bocinazo de metales, en La (55 Hz): rate = Hz / 55
  impacto: () => { let p = 0; const b = make(2.4, t => { p += (30 + 150 * ex(t, 16)) / KSR; return Math.tanh(3 * sin(TAU * p)) * ex(t, 2.1) * at(t, .001); }); mix(b, lp(noise(1, t => ex(t, 7)), t => 300 + 6500 * ex(t, 11)), 0, 1.5); mix(b, modes(1.6, [[143, 4, .5], [219, 5, .5], [387, 6, .4], [611, 8, .35], [1033, 11, .25], [1720, 16, .2]]), 0, .7); return sat(b, 1.9); },
  absorbe: () => { let p = 0; const b = make(1, t => { p += (40 + 700 * t ** 3) / KSR; return (sin(TAU * p) + .5 * sin(TAU * 1.5 * p)) * t ** 1.6; }); mix(b, bp(noise(1, t => t ** 2.4), t => 300 + 3800 * t * t, 2.5), 0, 2.2); for (let k = 0; k < 14; k++) mix(b, modes(.07, [[500 + k * 170, 50, 1]]), 1 - .8 * .8 ** k, .12 + k * .03); return sat(b, 1.8); },   // todo hacia dentro y se corta en seco: rate = 1 / segundos
  portal: () => { const b = buf(1.7), v = t => sin(Math.PI * cl(t / 1.7)) ** 1.3; for (const k of [1, 1.5, 2.02, 3.01, 4.05]) mix(b, osc(1.7, 'w', t => 82 * k * 2 ** (1.6 * sin(Math.PI * cl(t / 1.7) - .5)), t => v(t) * (.6 + .4 * sin(TAU * (6 + 16 * t) * t)) / k)); const c = bp(b, t => 300 + 3400 * sin(Math.PI * cl(t / 1.7)) ** 2, 1.4); return lp(sat(mix(c, bp(noise(1.7, v), t => 400 + 1400 * cl(t / 1.7), 3), 0, .35), 2), 2600); },
  coro: () => { const b = buf(2); for (const [f, a] of [[110, .9], [130.8, .7], [164.8, .8], [220, 1], [261.6, .7], [329.6, .6], [440, .45]]) for (const d of [.994, 1.007]) mix(b, throat(2, t => f * d * (1 + .008 * sin(TAU * 5.3 * t + f)), [[720, 5, 1.4], [1150, 7, 1], [2700, 8, .7]], t => at(t, .04) * (t < .8 ? 1 : ex(t - .8, 3.4)), { air: .1, jit: .006 }), rr(0, .02), a); return b; },   // coro en La menor
  risa: () => { const b = buf(1.7); [0, .2, .39, .57, .76, .98].forEach((d, i) => { for (const k of [1, .5, 1.02]) mix(b, throat(.24, t => (112 - i * 7) * k * (1.12 - .9 * t), [[600, 4, 1.3], [1080, 6, 1], [2400, 7, .6]], t => at(t, .012) * ex(t, 9), { air: .3, rough: .4 }), d, 1 - i * .07); }); return sat(b, 1.6); },
  laser: () => { let p = 0, q = 0; return sat(make(.6, t => { p += 90 + 2600 * ex(t, 12); q += 1; return sin(TAU * p / KSR + 3 * ex(t, 6) * sin(TAU * 173 * t)) * ex(t, 6.5) * at(t, .001); }), 2.4); },
  cristal: () => { const b = buf(1.6); for (let k = 0; k < 34; k++) { const f = rr(1500, 6800); mix(b, modes(.5, [[f, rr(9, 24), 1], [f * 1.53, 26, .4]]), rr(0, 1) ** 2 * .9, rr(.15, .6)); } return mix(b, hp(noise(.2, t => ex(t, 24)), 1800), 0, 1); },
  // ---- materiales: lo que se rompe suena a lo que es (materials.js). El hormigón no lleva agudos: serían cristales ----
  escombro: () => {   // crujido seco, cuerpo grave y cascotes que ruedan
    const b = buf(1.6); mix(b, drum(.6, 125, 46, 30, 9, .8, 600), 0, .55); mix(b, hp(lp(noise(.7, t => at(t, .002) * ex(t, 6.5)), t => 420 + 2300 * ex(t, 8)), 160), 0, 2.3);
    for (let i = 0; i < 38; i++) { const t = .03 + rn() ** 1.7 * 1.25; mix(b, bp(noise(.07, u => at(u, .001) * ex(u, rr(45, 85))), rr(320, 1350), 2.2), t, rr(.9, 2.6) * (1 - t / 1.7)); } return lp(sat(b, 1.5), 3600);
  },
  ladrillo: () => {   // tabique: más seco y más claro, con el yeso que se deshace
    const b = buf(1.1); mix(b, drum(.35, 190, 70, 34, 13, .7, 700)); mix(b, bp(noise(.5, t => at(t, .002) * ex(t, 11)), t => 420 + 900 * ex(t, 9), .8), 0, 1.5);
    for (let i = 0; i < 26; i++) { const t = .02 + rn() ** 1.6 * .8, f = rr(420, 1250); mix(b, modes(.06, [[f, 75, 1], [f * 1.9, 120, .3]]), t, rr(.12, .4) * (1 - t)); } return sat(b, 1.4);
  },
  chapa: () => {   // plancha que se arruga: modos que no casan entre sí y tiemblan
    const b = modes(1.2, [[142, 5, .8], [233, 6.5, .9], [391, 8, .75], [618, 10, .6], [947, 14, .5], [1480, 19, .34], [2310, 28, .2]]); each(b, (x, t) => x * (1 + .55 * sin(TAU * (23 - 9 * t) * t) * ex(t, 3.5)));
    mix(b, bp(noise(.4, t => at(t, .003) * ex(t, 9) * (.6 + .4 * sin(TAU * 41 * t))), t => 1900 - 900 * cl(t / .3), 1.6), 0, 1.3); return sat(mix(b, drum(.2, 150, 60, 40, 20, .3)), 1.7);
  },
  tabla: () => {   // tablones: el chasquido, la fibra que cede y las astillas
    const b = modes(.55, [[208, 21, .9], [476, 30, .7], [905, 46, .5], [1720, 74, .26]]); for (const [t, v] of [[0, 1.5], [.022, .9], [.05, .7], [.085, .55], [.14, .4], [.2, .3], [.29, .22]]) mix(b, bp(noise(.03, u => ex(u, 150)), rr(900, 2300), 1.8), t, v * 1.6); return sat(b, 1.6);
  },
  hojas: () => { const b = each(hp(noise(.9, t => at(t, .012) * ex(t, 4.6)), 1500), (x, t) => x * (.45 + .55 * Math.abs(sin(TAU * 17 * t + 5 * sin(TAU * 6 * t))))); for (let i = 0; i < 7; i++) mix(b, modes(.05, [[rr(700, 1700), 95, 1]]), rr(0, .32), rr(.15, .4)); return lp(b, 6500); },
  // un trozo que cae al suelo, de cada material
  cascote: () => mix(modes(.14, [[262, 52, .9], [505, 74, .5]]), bp(noise(.1, t => ex(t, 62)), 560, 1.6), 0, 1.7),
  astilla: () => mix(modes(.12, [[540, 56, 1], [1210, 85, .45], [2050, 120, .2]]), bp(noise(.03, t => ex(t, 170)), 1700, 1.5), 0, .8),
  esquirla: () => modes(.4, [[3140, 15, 1], [4760, 22, .6], [6900, 31, .3], [8800, 44, .15]]),
  lata: () => mix(modes(.34, [[418, 13, .8], [1035, 19, .7], [1690, 25, .4], [2720, 36, .25]]), bp(noise(.03, t => ex(t, 150)), 2300, 1.4), 0, .7),
  // ---- menús: piezas de teclado bueno. El chasquido dura menos de lo que se tarda en pensarlo y el cuerpo va afinado (su nota, la5, sigue el tono del tema) ----
  muesca: () => mix(mix(modes(.05, [[1760, 135, .9], [3520, 170, .6], [5280, 230, .4], [440, 95, .4]]), hp(noise(.006, t => ex(t, 620)), 2800), 0, 1.3), mix(modes(.03, [[2640, 230, .4]]), hp(noise(.004, t => ex(t, 900)), 3200), 0, .5), .019, .5),
  toque: () => { const b = modes(.12, [[880, 100, .9], [1760, 135, .8], [3520, 200, .5], [220, 60, .5]]); mix(b, hp(noise(.007, t => ex(t, 560)), 2400), 0, 1.4); return mix(b, mix(modes(.035, [[2640, 190, .5], [1320, 160, .35]]), hp(noise(.004, t => ex(t, 900)), 3000), 0, .7), .046, .7); },   // baja, hace tope y vuelve
  tope: () => { const o = modes(.1, [[165, 42, 1], [410, 78, .4]]); mix(o, lp(noise(.02, t => ex(t, 190)), 900), 0, .8); const b = buf(.24); mix(b, o); return mix(b, o, .085, .75); },   // no se puede: dos golpes sordos
  latido: () => { const b = drum(.5, 95, 40, 26, 11, .15, 400); return sat(mix(b, drum(.3, 80, 38, 26, 14, .1, 300), .17, .7), 2.2); },
};
const bed = (s, fn) => { const b = buf(s); b.loop = true; fn(b); return b; };
const loopAdd = (b, fn) => { for (let i = 0; i < b.length; i++) b[i] += fn(i / KSR); };
const wrapMix = (b, o, t, v) => { const i0 = Math.round(t * KSR); for (let i = 0; i < o.length; i++) b[(i0 + i) % b.length] += o[i] * v; };

export const KIT = Object.fromEntries(Object.keys(RAW).map(n => [n, () => { const b = own(n).slice(); if (memo[n].loop) { let p = 0; for (const x of b) p = Math.max(p, Math.abs(x)); return b.map(x => x / p); } return end(b); }]));
