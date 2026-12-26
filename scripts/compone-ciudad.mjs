// Compone y graba los temas de la ciudad que se suman a la baraja (DISENO.md §28): node scripts/compone-ciudad.mjs [carpeta de salida] [tema,tema…]
//   phonk nocturno
//     nocturna   132 ppm, do sostenido menor: cencerro que se arrastra, piano eléctrico y 808
//     derrape    142 ppm, sol menor: bombo a negras y cencerro con prisa, para ir de lado
//     neblina    104 ppm, la menor: kalimba, coro lejano y bajo lento. La ciudad a las tres de la mañana
//   drum & bass
//     autopista  174 ppm, fa sostenido menor: limpio y líquido. Piano eléctrico y flauta
//     horizonte  172 ppm, do menor: piano y muralla de sierras que levantan el vuelo
//     turbo      176 ppm, sol sostenido menor: bajo rasposo y arpegio de consola, el más rápido
// Acompañan, no mandan: las melodías dejan huecos y no hay gritos encima. Acaban en compás entero y con la batería viva, para que el fundido al siguiente no se note.
import { rnd, Bus, echo, hall, bombo, plato, soplo } from './sinte.mjs';
import { compon, toca, nota, b808, reese, goma, sub, sierras, pulso, pellizco, metales, rhodes, luz, cajaza, crash, caida, debajo, canta, redoble, abre, rompe, reloj, buses, filtro, masteriza } from './banda.mjs';

const cascabel = (cb, t, m, v, st, oct = .5) => { const p = st % 4 ? .3 : -.3; nota(cb, t, 'cencerro', m, v, p, .5); nota(cb, t, 'cencerro', m - 12, v * oct, -p, .4); };

function nocturna() {
  const { Q, B, at } = reloj(132), N = 48, len = B * N, [cb, ep, bs, dr, cj, pd, vx, ld, fx] = buses(9, len), kicks = [];
  const sec = b => b < 4 ? 'in' : b < 12 ? 'a' : b < 20 ? 'b' : b < 24 ? 'p' : b < 32 ? 'a2' : b < 44 ? 'c' : 'out';
  const CH = [[25, [56, 59, 63, 64]], [21, [56, 61, 64, 68]], [18, [57, 61, 64, 68]], [20, [54, 60, 63, 66]]];
  const R = [[0, 80], [3, 80], [6, 76], [8, 78], [11, 76], [14, 73], [16, 76], [19, 76], [22, 73], [24, 71], [27, 73], [30, 76], [32, 78], [35, 78], [38, 81], [40, 80], [43, 78], [46, 76], [48, 75], [50, 76], [52, 75], [54, 72], [56, 68], [60, 72]];
  const L = [[[0, 85, 8], [8, 83, 4], [12, 80, 4]], [[0, 81, 10], [10, 80, 2], [12, 76, 4]], [[0, 78, 8], [8, 81, 4], [12, 85, 4]], [[0, 84, 12], [12, 80, 4]]];
  for (let bar = 0; bar < N; bar++) {
    const s = sec(bar), [r, n] = CH[bar % 4], on = s !== 'in' && s !== 'p';
    if (bar % 4 === 0 && s !== 'b' && s !== 'p') for (const [st, m] of R) cascabel(cb, at(bar, st), m, .42, st);
    if (s === 'b') for (const [i, st] of [2, 6, 11, 14].entries()) cascabel(cb, at(bar, st), n[3 - i] + 12, .2, st, .2);
    for (const [st, d, v] of bar % 2 ? [[0, 5, .5], [6, 3, .34], [11, 4, .4]] : [[0, 7, .5], [10, 5, .4]]) n.forEach((m, i) => rhodes(ep, at(bar, st) + i * .009, m, d * Q / 4, v * .6));
    if (on) {
      for (const st of bar % 2 ? [0, 7, 10] : [0, 3, 10]) { bombo(dr, at(bar, st), st ? .85 : 1.05, 180, 46, .3); kicks.push(at(bar, st)); } cajaza(cj, at(bar, 8), .7, 186, 9); toca(cj, at(bar, 8), 'palmada', .55); if (s === 'c') for (const st of [4, 12]) toca(cj, at(bar, st), 'palmada', .2, 1.1, .4);
      for (let st = 0; st < 16; st++) if (st % 2 === 0 || s !== 'a' && (bar * 5 + st) % 8 === 3) plato(dr, at(bar, st), st % 4 === 2 ? .24 : .13 + rnd() * .03, st % 8 === 6 ? 15 : 62, st % 4 ? .45 : -.4); if (bar % 4 === 1 || bar % 4 === 3) for (let k = 0; k < 6; k++) plato(dr, at(bar, 12 + k * 2 / 3), .09 + k * .018, 72, .6 - k * .2);
      for (const [st, d, m, to] of [[0, 6, r, r], [7, 2.6, r + 12, r + 12], [10, 6, r, bar % 4 === 1 ? r + 9 : bar % 4 === 3 ? r + 5 : r + 12]]) b808(bs, at(bar, st), m + 12, d * Q / 4, .85, to + 12, 3);
    } else if (s === 'p') { sub(bs, at(bar), r + 12, B, .5); toca(cj, at(bar, 8), 'palmada', .3); if (bar % 2) toca(vx, at(bar, 12), 'freno', .3, .8, .3); }
    if (s !== 'in') for (const m of n) { sierras(pd, at(bar), m, B - .04, s === 'p' ? .1 : .07, { n: 5, cut: 1000, abre: 900, cae: 1.5, a: .06 }); if (s !== 'a') toca(pd, at(bar), 'oh', .08, 2 ** ((m - 67) / 12), m % 2 ? .7 : -.7, B); }
    if (on && bar % 8 === 7) { toca(vx, at(bar, 8), 'ras2', .34, .9, -.5); toca(vx, at(bar, 12), 'ras4', .34, .9, .5); }
  }
  for (const b of [12, 16, 36, 40]) canta(L, b, at, Q, (t, m, d, bar) => { sierras(ld, t, m, d * .95, .26, { cut: 2200, abre: 2600, cae: 3, from: m - 2, gl: .09, vib: .008 }); if (b > 20) sierras(ld, t, debajo(m, CH[bar % 4][1]), d * .95, .12, { n: 5, cut: 2200 }); });
  for (const b of [4, 12, 24, 32]) abre(fx, at(b), .8); redoble(cj, at, 24, .6, 186); soplo(fx, at(22), B * 2, .26, 260, 6000); caida(fx, at(20), B, .3); soplo(fx, at(3), B, .2, 300, 5000);
  cb.lp(t => t < at(4) ? 900 + 6000 * (t / at(4)) ** 2 : 9500); filtro(cb, 2); pd.duck(kicks, .7, .12); ep.duck(kicks, .3, .1); bs.duck(kicks, .4, .05).lp(2800); ld.duck(kicks, .25, .08); filtro(dr, 1.6); filtro(cj, 1.3);
  const send = new Bus(len).mix(cb, .55).mix(ep, .5).mix(ld, .6).mix(vx, .8).mix(cj, .25).mix(pd, .4).hp(280), dl = echo(new Bus(len).mix(cb, .5).mix(ld, .4).mix(vx, .5), Q * .75, .42, .38);
  masteriza('nocturna', new Bus(len).mix(cb, 1.35).mix(ep, .55).mix(ld, 1.4).mix(pd, 1.35).mix(vx, 1.2).mix(bs, .75).mix(cj, 1.3).mix(dr, 1.3).mix(fx, 1.4).mix(dl).mix(hall(send, 2.2, .3)), { valles: [[0, at(4), .8], [at(20), at(24), .72]], color: [.5, 1, 0, 0, 0, 0, 0] });
}

function derrape() {
  const { Q, B, at } = reloj(142), N = 52, len = B * N, [cb, bs, dr, cj, mt, pd, vx, gt, fx] = buses(9, len), kicks = [];
  const sec = b => b < 4 ? 'in' : b < 12 ? 'a' : b < 20 ? 'b' : b < 24 ? 'p' : b < 32 ? 'a2' : b < 40 ? 'b2' : b < 48 ? 'c' : 'out';
  const Gm = [31, [58, 62, 67, 70]], Eb = [27, [58, 63, 67, 70]], F = [29, [57, 60, 65, 69]], Cm = [24, [60, 63, 67, 72]], D = [26, [57, 60, 66, 69]], CA = [Gm, Gm, Eb, F], CB = [Cm, D, Gm, Gm, Eb, F, D, D];
  const ch = b => sec(b)[0] === 'b' ? CB[(b - 12) % 20 % 8] : CA[b % 4];
  const R = [[0, 79], [2, 79], [5, 79], [8, 82], [10, 79], [13, 77], [16, 79], [18, 79], [21, 84], [24, 82], [26, 79], [29, 77], [32, 75], [34, 75], [37, 79], [40, 82], [42, 84], [45, 82], [48, 81], [50, 81], [53, 77], [56, 84], [58, 82], [61, 81]];
  const M = [[[0, 84, 6], [6, 87, 2], [8, 86, 4], [12, 84, 4]], [[0, 81, 8], [8, 78, 4], [12, 81, 4]], [[0, 82, 6], [6, 81, 2], [8, 79, 8]], [[0, 77, 4], [4, 79, 4], [8, 82, 4], [12, 86, 4]], [[0, 87, 8], [8, 82, 4], [12, 79, 4]], [[0, 84, 8], [8, 81, 4], [12, 77, 4]], [[0, 78, 6], [6, 81, 2], [8, 86, 8]], [[0, 86, 4], [4, 84, 4], [8, 81, 4], [12, 78, 4]]];
  for (let bar = 0; bar < N; bar++) {
    const s = sec(bar), [r, n] = ch(bar), on = s !== 'in' && s !== 'p', be = s[0] === 'b';
    if (!be && s !== 'p' && bar % 4 === 0) for (const [st, m] of R) { cascabel(cb, at(bar, st), m, .42, st); if (s === 'c' || s === 'a2') nota(cb, at(bar, st), 'cencerro', debajo(m, CA[st >> 4][1]), .14, st % 4 ? -.6 : .6, .4); }
    if (be) for (const [i, st] of [0, 2, 5, 8, 10, 13].entries()) cascabel(cb, at(bar, st), n[[3, 1, 2, 3, 2, 1][i]] + 12, .17, st, .3);
    if (on) {
      for (const st of [0, 4, 8, 12]) { bombo(dr, at(bar, st), 1.05, 195, 48, .24); kicks.push(at(bar, st)); } if (bar % 2) bombo(dr, at(bar, 14), .7, 190, 50, .2); for (const st of [4, 12]) { cajaza(cj, at(bar, st), .6, 198, 13); toca(cj, at(bar, st), 'palmada', .5); }
      for (let st = 0; st < 16; st++) plato(dr, at(bar, st), st % 4 === 2 ? .36 : st % 2 ? .06 : .1, st % 4 === 2 ? 13 : 62, st % 4 ? .4 : -.4); if (s === 'c') for (const st of [3, 6, 11, 14]) toca(dr, at(bar, st), 'palos', .16, 1.1, st % 8 > 4 ? .7 : -.7);
      for (const st of [0, 3, 6, 8, 11, 14]) b808(bs, at(bar, st), r + (st === 6 || st === 14 ? 12 : 0) + (r < 27 ? 12 : 0), Q * (st % 8 === 3 ? .7 : .62), .8, r + (st === 14 && bar % 4 === 3 ? 14 : st === 6 || st === 14 ? 12 : 0) + (r < 27 ? 12 : 0), 4);
      if (s !== 'a') for (const st of [2, 6, 10, 14]) for (const m of n) sierras(pd, at(bar, st), m, Q * .34, .1, { n: 5, cut: 1600, abre: 3600, cae: 9, r: .06 });
      if (s === 'c' || s === 'b2') for (const st of [0, 6, 12]) for (const p of [-.85, .85]) nota(gt, at(bar, st) + (p > 0 ? .009 : 0), 'guitarra', r + 24, .26, p, Q * .8);
    } else if (s === 'p') { b808(bs, at(bar), r, B * .94, .6, bar === 23 ? r + 12 : r, 3); for (const st of [4, 12]) toca(cj, at(bar, st), 'palmada', .4); for (let st = 2; st < 16; st += 4) plato(dr, at(bar, st), .24, 15, .3); [0, 5, 10].forEach((st, i) => cascabel(cb, at(bar, st), n[3 - i] + 12, .34, st)); }
    for (const m of n) sierras(pd, at(bar), m, B - .04, s === 'p' ? .12 : .05, { n: 5, cut: 900, abre: 800, cae: 1.5, a: .05 });
    if (on && bar % 4 === 3) toca(vx, at(bar, 12), 'eh', .32, .95, .2); if (on && bar % 8 === 3) { toca(vx, at(bar, 6), 'ras1', .36, .95, -.5); toca(vx, at(bar, 9), 'ras3', .36, 1, .5); }
  }
  for (const [b, dos] of [[12, 0], [32, 1]]) canta(M, b, at, Q, (t, m, d, bar) => { metales(mt, t, m - 12, d * .92, .3); sierras(mt, t, m, d * .92, dos ? .16 : .08, { cut: 2600, abre: 2600, cae: 4 }); if (dos) metales(mt, t, debajo(m, ch(bar)[1]) - 12, d * .92, .14); });
  for (const b of [4, 12, 24, 32, 40]) abre(fx, at(b), .85); for (const b of [4, 24]) redoble(cj, at, b, .6); soplo(fx, at(22), B * 2, .3, 260, 7000); caida(fx, at(20), B, .3);
  cb.lp(t => t < at(4) ? 1000 + 7000 * (t / at(4)) ** 2 : t > at(20) && t < at(24) ? 1800 + 7000 * ((t - at(20)) / (4 * B)) ** 2 : 10000); filtro(cb, 2.2); pd.duck(kicks, .85, .13); bs.duck(kicks, .55, .06).lp(3000); mt.duck(kicks, .3, .08); gt.duck(kicks, .4, .08); filtro(dr, 1.7); filtro(cj, 1.3);
  const send = new Bus(len).mix(cb, .45).mix(mt, .7).mix(vx, .8).mix(cj, .22).mix(pd, .4).hp(300), dl = echo(new Bus(len).mix(cb, .45).mix(mt, .35).mix(vx, .5), Q * .75, .4, .36);
  masteriza('derrape', new Bus(len).mix(cb, 1.15).mix(mt, .85).mix(pd, 1.2).mix(gt, .9).mix(vx).mix(bs, .72).mix(cj, 1.3).mix(dr, 1.35).mix(fx).mix(dl).mix(hall(send, 1.7, .26)), { valles: [[0, at(4), .8], [at(20), at(24), .7]], color: [1, 1, 0, 0, 0, 0, 0] });
}

function neblina() {
  const { Q, B, at } = reloj(104, .2), N = 36, len = B * N, [kl, ep, bs, dr, cj, pd, cb, vx, fx] = buses(9, len), kicks = [];
  const sec = b => b < 4 ? 'in' : b < 12 ? 'a' : b < 20 ? 'b' : b < 24 ? 'p' : b < 32 ? 'c' : 'out';
  const CH = [[33, [55, 59, 60, 64]], [29, [57, 60, 64, 67]], [26, [53, 57, 60, 64]], [28, [56, 59, 62, 65]]];
  const R = [[0, 88], [3, 84], [6, 81], [10, 83], [12, 84], [16, 81], [22, 79], [24, 81], [28, 84], [32, 86], [35, 84], [38, 81], [42, 77], [44, 81], [48, 80], [52, 83], [54, 86], [58, 83], [60, 80]];
  const C = [[0, 76], [3, 76], [6, 72], [11, 74], [14, 76], [19, 72], [22, 69], [27, 72], [32, 74], [35, 74], [38, 77], [43, 76], [46, 74], [51, 71], [54, 68], [59, 71]];
  for (let bar = 0; bar < N; bar++) {
    const s = sec(bar), [r, n] = CH[bar % 4], on = s !== 'in' && s !== 'p', lo = r < 28 ? r + 12 : r;
    if (bar % 4 === 0 && s !== 'b') for (const [st, m] of R) { nota(kl, at(bar, st), 'kalimba', m, .5, st % 4 ? .35 : -.35, 1.1); luz(kl, at(bar, st), m + 12, .05, st % 4 ? -.7 : .7); }
    if (bar % 4 === 0 && (s === 'b' || s === 'c')) for (const [st, m] of C) cascabel(cb, at(bar, st), m, s === 'b' ? .4 : .24, st, .4);
    for (const [st, d, v] of bar % 2 ? [[0, 4, .5], [5, 3, .3], [10, 5, .42]] : [[0, 6, .5], [7, 3, .32], [12, 4, .36]]) n.forEach((m, i) => rhodes(ep, at(bar, st) + i * .012 + rnd() * .006, m, d * Q / 4, v * .6));
    if (on) {
      for (const st of bar % 2 ? [0, 9, 10] : [0, 6, 10]) { bombo(dr, at(bar, st), st ? .8 : 1.05, 160, 46, .32); kicks.push(at(bar, st)); } for (const st of [4, 12]) { cajaza(cj, at(bar, st), .6, 178, 10); toca(cj, at(bar, st), 'palmada', .36, .92); } cajaza(cj, at(bar, 15), .1, 200, 24);
      for (let st = 0; st < 16; st++) if (st % 2 === 0 || (bar + st) % 5 === 0) plato(dr, at(bar, st), st % 4 === 2 ? .24 : .14 + rnd() * .04, st === 14 ? 13 : 58, st % 4 ? .4 : -.4);
      for (const [st, d, m, to] of [[0, 5.4, lo, lo], [6, 3, lo, lo + (bar % 2 ? 12 : 0)], [10, 5.6, lo + (bar % 4 === 1 ? 7 : 0), lo + (bar % 4 === 3 ? 5 : 0)]]) b808(bs, at(bar, st), m, d * Q / 4, .85, to, 2.4);
    } else if (s === 'p') { sub(bs, at(bar), lo, B, .5); toca(cj, at(bar, 12), 'palos', .2, .9, .4); toca(cj, at(bar, 4), 'palos', .14, .9, -.4); }
    for (const m of n) { sierras(pd, at(bar), m, B - .04, .06, { n: 5, cut: 800, abre: 600, cae: 1, a: .15, r: .2 }); if (s !== 'in') toca(pd, at(bar), 'oh', s === 'p' ? .14 : .08, 2 ** ((m - 67) / 12), m % 2 ? .7 : -.7, B); }
    if (bar % 8 === 7) toca(vx, at(bar, 12), 'freno', .3, .9, .3); if (on && bar % 8 === 3) toca(vx, at(bar, 14), 'ras1', .26, .85, -.5);
  }
  { let h = 0; fx.add(0, len, -.4, .012, s => { h += (rnd() - .5 - h) * .5; return h + (rnd() > .9997 ? (rnd() - .5) * 14 : 0); }); }   // vinilo
  for (const b of [4, 12, 24]) { toca(fx, at(b), 'impacto', .5, .9); crash(fx, at(b), .3); } soplo(fx, at(22), B * 2, .2, 240, 4200); caida(fx, at(20), B, .22);
  filtro(cb, 1.8); cb.lp(6500); pd.duck(kicks, .6, .14); ep.duck(kicks, .3, .1); bs.duck(kicks, .35, .05).lp(2400); filtro(dr, 1.5);
  const send = new Bus(len).mix(kl, .8).mix(ep, .5).mix(cb, .6).mix(vx, .8).mix(cj, .25).mix(pd, .5).hp(260), dl = echo(new Bus(len).mix(kl, .7).mix(cb, .5).mix(vx, .5), Q * .75, .45, .42);
  masteriza('neblina', new Bus(len).mix(kl, 1.8).mix(ep, .56).mix(cb, 1.5).mix(pd, 1.4).mix(vx).mix(bs, .72).mix(cj, 1.25).mix(dr, 1.2).mix(fx).mix(dl).mix(hall(send, 2.6, .32)), { valles: [[0, at(4), .78], [at(20), at(24), .72]], lufs: -9, color: [1, 1, .5, 0, 0, -1, -1] });
}

function autopista() {
  const { Q, B, at } = reloj(174), N = 64, len = B * N, [ep, ld, pd, bs, sb, dr, cj, ar, vx, fx] = buses(10, len), kicks = [];
  const sec = b => b < 4 ? 'in' : b < 20 ? 'a' : b < 36 ? 'b' : b < 42 ? 'p' : b < 58 ? 'c' : 'out';
  const CH = [[30, [57, 61, 64, 68]], [26, [57, 61, 64, 66]], [33, [57, 59, 61, 64]], [28, [56, 59, 61, 66]]];
  const M = [[[0, 85, 10], [10, 83, 2], [12, 81, 4]], [[0, 81, 8], [8, 78, 4], [12, 81, 4]], [[0, 85, 6], [6, 88, 6], [12, 85, 4]], [[0, 83, 12], [12, 80, 4]], [[0, 85, 10], [10, 88, 2], [12, 90, 4]], [[0, 90, 6], [6, 88, 2], [8, 85, 8]], [[0, 88, 6], [6, 85, 2], [8, 83, 4], [12, 81, 4]], [[0, 83, 8], [8, 80, 8]]];
  for (let bar = 0; bar < N; bar++) {
    const s = sec(bar), [r, n] = CH[bar % 4], on = s !== 'p', lo = r < 30 ? r + 12 : r, full = s === 'b' || s === 'c';
    for (const [st, d, v] of bar % 2 ? [[2, 4, .42], [7, 3, .34], [12, 4, .4]] : [[0, 5, .46], [6, 4, .36], [11, 4, .4]]) n.forEach((m, i) => rhodes(ep, at(bar, st) + i * .005, m + (i === 0 && full ? 12 : 0), d * Q / 4, v * .6));
    if (on) { rompe(dr, cj, at, bar, kicks, s === 'in' ? .8 : 1, 206); if (full) for (const st of [0, 4, 8, 12]) plato(dr, at(bar, st), .12, 9, -.5); }
    if (s !== 'in') { for (const [st, d, k] of on ? [[0, 5.5, 0], [6, 3, 0], [10, 4, bar % 2 ? 7 : 12], [14, 2, bar % 4 === 3 ? 10 : 0]] : [[0, 16, 0]]) { sub(sb, at(bar, st), lo + k, d * Q / 4 * .96, .6); if (on) goma(bs, at(bar, st), lo + k + 12, d * Q / 4 * .8, .2, 2); } }
    for (const m of n) sierras(pd, at(bar), m + (s === 'p' ? 12 : 0), B - .03, full ? .085 : .07, { n: 5, cut: full ? 1900 : 1200, abre: 700, cae: 1.4, a: .08, r: .2 });
    if (full || s === 'p') { const A = [n[0], n[2], n[3], n[1] + 12, n[2] + 12, n[3], n[1] + 12, n[2]]; for (let st = 0; st < 16; st += s === 'p' ? 2 : 1) luz(ar, at(bar, st), A[(st * 3 + bar) % 8] + 12, (s === 'p' ? .22 : .13) * (st % 4 ? .75 : 1.1), Math.sin(st * .9 + bar) * .9); }
    if (on && s !== 'in' && bar % 4 === 1) toca(vx, at(bar, 6), 'uh', .3, 1.35, -.4); if (full && bar % 8 === 7) toca(vx, at(bar, 8), 'oh', .26, 1.26, .4);
  }
  const canto = (b0, dos) => canta(M, b0, at, Q, (t, m, d, bar) => { for (let k = 0; k * .62 < d; k++) nota(ld, t + k * .62, 'flauta', m, k ? .22 : .38, -.1, Math.min(.74, d - k * .62 + .12)); sierras(ld, t, m, d * .95, dos ? .2 : .1, { cut: 2400, abre: 2000, cae: 3, a: .02, vib: .007 }); if (dos) sierras(ld, t, debajo(m, CH[bar % 4][1]), d * .95, .1, { n: 5, cut: 2000 }); });
  canto(12); canto(20, true); canto(42, true); canto(50, true); canta(M.slice(0, 4), 36, at, Q, (t, m, d) => { for (let k = 0; k * .62 < d; k++) nota(ld, t + k * .62, 'flauta', m, k ? .2 : .34, 0, Math.min(.74, d - k * .62 + .12)); });
  for (const b of [4, 20, 42]) abre(fx, at(b), .7); redoble(cj, at, 42, .6, 206); soplo(fx, at(38), B * 4, .3, 240, 7500); caida(fx, at(36), B * 2, .3); crash(fx, at(12), .25);
  pd.duck(kicks, .55, .1); ep.duck(kicks, .25, .08); sb.duck(kicks, .5, .05); bs.duck(kicks, .4, .05).lp(2600); ar.duck(kicks, .25, .07); filtro(dr, 1.6); filtro(cj, 1.3); ep.lp(t => t < at(4) ? 900 + 6000 * (t / at(4)) ** 2 : 9000);
  const send = new Bus(len).mix(ep, .5).mix(ld, .8).mix(ar, .8).mix(pd, .5).mix(cj, .22).mix(vx, .9).hp(280), dl = echo(new Bus(len).mix(ld, .5).mix(ar, .5).mix(vx, .6).mix(ep, .2), Q * .75, .45, .4);
  masteriza('autopista', new Bus(len).mix(ep, .56).mix(ld, 1.1).mix(pd, 1.4).mix(ar, 1.6).mix(vx, 1.2).mix(bs, .6).mix(sb, .8).mix(cj, 1.3).mix(dr, 1.3).mix(fx, 1.4).mix(dl).mix(hall(send, 2.4, .3)), { valles: [[0, at(4), .8], [at(36), at(42), .66]], color: [0, .5, 0, 0, 0, 0, 0] });
}

function horizonte() {
  const { Q, B, at } = reloj(172), N = 62, len = B * N, [pn, ld, pd, bs, sb, dr, cj, vx, fx] = buses(9, len), kicks = [];
  const sec = b => b < 4 ? 'in' : b < 20 ? 'a' : b < 28 ? 'b' : b < 34 ? 'p' : b < 50 ? 'c' : b < 58 ? 'a2' : 'out';
  const Ab = [32, [60, 63, 67, 68]], Bb = [34, [58, 62, 65, 70]], Cm = [24, [58, 60, 63, 67]], Eb = [27, [58, 63, 65, 67]], G = [31, [58, 62, 65, 67]], CH = [Ab, Bb, Cm, Eb, Ab, Bb, G, Cm], base = b => b < 28 ? 4 : b < 50 ? 34 : 50;
  const ch = b => sec(b) === 'p' ? [Ab, Bb, Cm, Eb, Ab, G][b - 28] : CH[(b - base(b) + 80) % 8];
  const M = [[[0, 84, 6], [6, 87, 6], [12, 84, 4]], [[0, 86, 6], [6, 82, 6], [12, 77, 4]], [[0, 79, 6], [6, 84, 2], [8, 87, 4], [12, 91, 4]], [[0, 91, 8], [8, 89, 4], [12, 87, 4]], [[0, 87, 6], [6, 84, 6], [12, 87, 4]], [[0, 89, 6], [6, 86, 6], [12, 82, 4]], [[0, 86, 6], [6, 87, 2], [8, 86, 4], [12, 82, 4]], [[0, 84, 16]]];
  for (let bar = 0; bar < N; bar++) {
    const s = sec(bar), [r, n] = ch(bar), on = s !== 'p', big = s === 'b' || s === 'c', lo = r < 30 ? r + 12 : r;
    // piano: acordes a contratiempo que empujan
    for (const [st, v] of s === 'p' ? [[0, .5], [6, .34], [12, .4]] : [[0, .5], [3, .36], [6, .44], [10, .38], [13, .4]]) { n.forEach((m, i) => nota(pn, at(bar, st) + rnd() * .006, 'piano', m + (i === 0 ? 12 : 0), v * .55, i / 3 * 1.4 - .7, Q * (s === 'p' ? 1.6 : .8))); nota(pn, at(bar, st), 'piano', lo + 12, v * .4, 0, Q * .8); }
    if (on) { rompe(dr, cj, at, bar, kicks, s === 'in' ? .8 : 1, 212); if (big) plato(dr, at(bar), .3, 5, -.4); }
    if (s !== 'in') { sub(sb, at(bar), lo, on ? Q * 2.4 : B, .6); if (on) { sub(sb, at(bar, 10), lo + (bar % 2 ? 7 : 0), Q * 1.45, .55); reese(bs, at(bar), lo + 12, B, big ? .3 : .16, big ? Q : Q * 2); } }
    for (const m of n) sierras(pd, at(bar), m, B - .03, big ? .12 : .06, { n: 5, cut: big ? 2600 : 1100, abre: big ? 1500 : 500, cae: 1.5, a: s === 'p' ? .2 : .03, r: .16 }); if (big) for (const st of [3, 6, 11, 14]) for (const m of n.slice(1)) pellizco(pd, at(bar, st), m + 12, .1, st % 4 > 2 ? .7 : -.7);
    if (on && bar % 8 === 3 && s !== 'in') toca(vx, at(bar, 8), 'oh', .3, 1.2, .3); if (big && bar % 4 === 1) toca(vx, at(bar, 12), 'uh', .3, 1.3, -.4);
  }
  const vuela = (b0, k) => canta(M, b0, at, Q, (t, m, d, bar) => { nota(pn, t, 'piano', m, .5, 0, d + .3); nota(pn, t, 'piano', m + 12, .2, .2, d + .2); if (k) { sierras(ld, t, m, d * .96, .26, { cut: 2900, abre: 3000, cae: 2.4, a: .015, from: m - .8, vib: .006 }); sierras(ld, t, m - 12, d * .96, .16, { n: 5, cut: 2000 }); } if (k > 1) sierras(ld, t, debajo(m, ch(bar)[1]), d * .96, .11, { n: 5, cut: 2600 }); });
  vuela(12, 0); vuela(20, 1); vuela(34, 1); vuela(42, 2); vuela(50, 0); canta(M.slice(0, 4), 28, at, Q, (t, m, d) => { for (let k = 0; k * .62 < d; k++) nota(ld, t + k * .62, 'flauta', m, k ? .2 : .32, 0, Math.min(.74, d - k * .62 + .12)); });
  for (const b of [4, 20, 34, 42]) abre(fx, at(b), b === 42 ? .5 : .75); for (const b of [20, 34]) redoble(cj, at, b, .6, 212); soplo(fx, at(31), B * 3, .32, 240, 8000); soplo(fx, at(18), B * 2, .2, 300, 6000); caida(fx, at(28), B * 2, .3);
  pd.duck(kicks, .6, .1); pn.duck(kicks, .25, .07); bs.duck(kicks, .55, .05).lp(3400); sb.duck(kicks, .55, .06); ld.duck(kicks, .2, .07); filtro(dr, 1.65); filtro(cj, 1.3); pn.lp(t => t < at(4) ? 900 + 7000 * (t / at(4)) ** 2 : 11000);
  const send = new Bus(len).mix(pn, .55).mix(ld, .6).mix(pd, .4).mix(cj, .22).mix(vx, .9).hp(280), dl = echo(new Bus(len).mix(pn, .3).mix(ld, .35).mix(vx, .5), Q * .75, .42, .38);
  masteriza('horizonte', new Bus(len).mix(pn, .95).mix(ld, 1.2).mix(pd, 1.2).mix(vx, 1.2).mix(bs, .5).mix(sb, .8).mix(cj, 1.35).mix(dr, 1.3).mix(fx).mix(dl).mix(hall(send, 2.3, .3)), { valles: [[0, at(4), .8], [at(28), at(34), .66]], color: [0, .5, 0, 0, 0, 0, 0] });
}

function turbo() {
  const { Q, B, at } = reloj(176), N = 60, len = B * N, [ar, cb, bs, sb, dr, cj, pd, mt, vx, fx] = buses(10, len), kicks = [];
  const sec = b => b < 4 ? 'in' : b < 16 ? 'a' : b < 24 ? 'b' : b < 28 ? 'p' : b < 44 ? 'c' : b < 56 ? 'b2' : 'out';
  const G = [32, [59, 63, 68]], E = [28, [59, 64, 68]], F = [30, [58, 61, 66]], Cs = [25, [61, 64, 68]], D = [27, [58, 63, 67]], CA = [G, G, E, F], CB = [Cs, E, F, G, Cs, E, D, D];
  const ch = b => sec(b)[0] === 'b' ? CB[(b < 24 ? b - 16 : b - 44) % 8] : CA[b % 4];
  const R = [[0, 80], [3, 83], [6, 87], [8, 85], [11, 83], [14, 82], [16, 83], [19, 80], [22, 78], [24, 80], [30, 82], [32, 83], [35, 88], [38, 87], [40, 85], [43, 83], [46, 80], [48, 82], [51, 85], [54, 90], [56, 87], [59, 85], [62, 82]];
  const M = [[[0, 85, 6], [6, 87, 2], [8, 88, 8]], [[0, 88, 6], [6, 87, 2], [8, 83, 8]], [[0, 85, 6], [6, 87, 2], [8, 90, 8]], [[0, 87, 12], [12, 83, 4]], [[0, 85, 4], [4, 88, 4], [8, 92, 8]], [[0, 92, 6], [6, 90, 2], [8, 88, 8]], [[0, 87, 8], [8, 91, 8]], [[0, 87, 8], [8, 82, 4], [12, 79, 4]]];
  for (let bar = 0; bar < N; bar++) {
    const s = sec(bar), [r, n] = ch(bar), on = s !== 'p', be = s[0] === 'b', lo = r < 28 ? r + 12 : r;
    if (!be && bar % 4 === 0) for (const [st, m] of R) { const v = s === 'p' ? .2 : .26; pulso(ar, at(bar, st), m, Q * .4, v, { pwm: .1 }); pulso(ar, at(bar, st), m - 12, Q * .3, v * .5, { w: .5, ancho: .7 }); if (s === 'c') cascabel(cb, at(bar, st), m, .24, st, .4); }
    if (be || s === 'c') { const A = [n[0], n[1], n[2], n[0] + 12, n[1] + 12, n[2], n[0] + 12, n[1]]; for (let st = 0; st < 16; st++) pellizco(ar, at(bar, st), A[(st * 3) % 8] + 12, .13 * (st % 4 ? .75 : 1.1), Math.sin(st * .8 + bar) * .9); }
    if (on) {
      rompe(dr, cj, at, bar, kicks, s === 'in' ? .85 : 1, 220); if (s === 'c' && bar % 2) for (const st of [6, 13]) toca(dr, at(bar, st), 'surdo', .3, 1.6, .5);
      if (s !== 'in') { for (const [st, d, k, w] of bar % 2 ? [[0, 3, 0, Q], [3, 3, 0, Q / 2], [6, 4, 12, Q / 2], [11, 5, 0, Q / 3]] : [[0, 6, 0, Q], [6, 2, 12, Q / 2], [8, 3, 0, Q / 2], [11, 5, 7, Q / 2]]) reese(bs, at(bar, st), lo + k + (k ? 0 : 12), d * Q / 4 * .94, .5, w); sub(sb, at(bar), lo, B * .97, .55); }
    } else { sub(sb, at(bar), lo, B, .5); for (const st of [4, 12]) toca(cj, at(bar, st), 'palmada', .3); reese(bs, at(bar), lo + 12, B, .14 + (bar - 24) * .07, Q * 2 / (bar - 23)); }
    for (const m of n) sierras(pd, at(bar), m, B - .03, be ? .1 : .055, { n: 5, cut: be ? 2100 : 1000, abre: 900, cae: 1.4, a: .04, r: .14 }); if (be) for (const st of [0, 3, 6, 10]) for (const m of n) sierras(pd, at(bar, st), m + 12, Q * .4, .08, { n: 5, cut: 1800, abre: 4600, cae: 9, r: .06 });
    if (on && bar % 8 === 7) toca(vx, at(bar, 8), 'laser', .2, .7, -.5); if (on && s !== 'in' && bar % 4 === 3) toca(vx, at(bar, 12), 'uh', .3, 1.15, .3);
  }
  for (const b of [16, 44]) canta(M, b, at, Q, (t, m, d, bar) => { sierras(mt, t, m, d * .95, .22, { cut: 2800, abre: 3000, cae: 3, from: m - 1, vib: .006 }); metales(mt, t, m - 12, d * .93, .2); if (b > 40) sierras(mt, t, debajo(m, ch(bar)[1]), d * .95, .1, { n: 5, cut: 2400 }); }); canta(M.slice(0, 4), 52, at, Q, (t, m, d) => sierras(mt, t, m - 12, d * .95, .05, { n: 3 }));
  for (const b of [4, 16, 28, 44]) abre(fx, at(b), .75); redoble(cj, at, 28, .7, 220); soplo(fx, at(26), B * 2, .3, 260, 8000); caida(fx, at(24), B, .3);
  pd.duck(kicks, .6, .1); ar.duck(kicks, .25, .07); bs.duck(kicks, .5, .05); sb.duck(kicks, .55, .06); mt.duck(kicks, .2, .07); filtro(dr, 1.7); filtro(cj, 1.35); filtro(cb, 2); ar.lp(t => t < at(4) ? 900 + 8000 * (t / at(4)) ** 2 : 10500);
  const send = new Bus(len).mix(ar, .6).mix(cb, .45).mix(mt, .65).mix(pd, .35).mix(cj, .22).mix(vx, .8).hp(300), dl = echo(new Bus(len).mix(ar, .45).mix(mt, .3).mix(vx, .5), Q * .75, .42, .38);
  masteriza('turbo', new Bus(len).mix(ar, 1.15).mix(cb).mix(mt, .85).mix(pd, 1.15).mix(vx).mix(bs, .58).mix(sb, .75).mix(cj, 1.35).mix(dr, 1.35).mix(fx).mix(dl).mix(hall(send, 1.8, .26)), { valles: [[0, at(4), .82], [at(24), at(28), .7]], color: [0, .5, 0, 0, 0, 0, 0] });
}
compon({ nocturna, derrape, neblina, autopista, horizonte, turbo });
