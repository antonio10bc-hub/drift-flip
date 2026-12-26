// Compone y graba los cinco temas de los jefes (DISENO.md §28), uno por carácter: node scripts/compone-jefes.mjs [carpeta de salida] [tema,tema…]
//   callejero  148 ppm, fa menor: phonk de derrape con metales de estadio. Chispa y Brasa
//   electrico  160 ppm, la menor: consola portátil contra muralla de sierras. Neón, Rayo y Píxel
//   pesado     132 ppm, re frigio: guitarras graves, yunque y trombones. Óxido, Titán e Imán
//   oriental   150 ppm, mi hirajoshi: koto, flauta, tambores grandes y 808. Cobra, Menta y Farol
//   aereo      174 ppm, si menor: batería rota, guitarra de surf y cuerdas que despegan. Marea, Ciclón, Turbina y Hélice
// Todos arrancan igual, como un combate: dos compases de carrerilla y golpe. Nada de entrada larga: el duelo ya ha empezado. Acaban en compás entero y su último compás prepara el primero: el juego los repite.
// La melodía de cada jefe (src/audio/places.js) suena encima, en el tono del tema.
import { rnd, Bus, echo, hall, colchon, bombo, plato, soplo, golpe } from './sinte.mjs';
import { compon, toca, nota, b808, reese, goma, sub, sierras, pulso, pellizco, metales, braam, cajaza, crash, caida, debajo, canta, redoble, abre, rompe, reloj, buses, filtro, masteriza } from './banda.mjs';

function callejero() {
  const { Q, B, at } = reloj(148), N = 48, len = B * N, [cb, bs, dr, cj, mt, vx, pd, gt, fx] = buses(9, len), kicks = [];
  // in: carrerilla · a: el cencerro · b: contestan los metales · p: medio tiempo, la calle · c: todo junto · d: el cencerro, a dos voces
  const sec = b => b < 2 ? 'in' : b < 10 ? 'a' : b < 18 ? 'b' : b < 22 ? 'p' : b < 38 ? 'c' : b < 46 ? 'd' : 'fin';
  const root = b => { const s = sec(b); return s === 'b' || s === 'c' && b < 30 ? [25, 27, 29, 29, 25, 27, 24, 24][(b - (s === 'b' ? 10 : 22)) % 8] : [29, 29, 25, 27][(b - 2) % 4]; };
  // cencerro: dos compases preguntan y dos contestan
  const R = [[0, 77], [3, 77], [6, 80], [8, 77], [11, 75], [14, 72], [16, 77], [19, 77], [22, 82], [24, 80], [27, 77], [30, 75], [32, 77], [35, 77], [38, 80], [40, 84], [43, 82], [46, 80], [48, 79], [50, 80], [52, 79], [54, 75], [56, 72], [59, 68], [62, 72]];
  // metales: suben a gritar y caen en el do mayor que devuelve a casa
  const M = [[[0, 80, 6], [6, 77, 2], [8, 85, 4], [12, 84, 2], [14, 80, 2]], [[0, 82, 6], [6, 79, 2], [8, 87, 4], [12, 85, 2], [14, 84, 2]], [[0, 84, 8], [8, 80, 3], [11, 82, 3], [14, 84, 2]], [[0, 77, 6], [6, 79, 2], [8, 80, 2], [10, 82, 2], [12, 84, 4]],
    [[0, 85, 6], [6, 84, 2], [8, 80, 4], [12, 82, 2], [14, 84, 2]], [[0, 82, 6], [6, 80, 2], [8, 79, 4], [12, 80, 2], [14, 82, 2]], [[0, 84, 6], [6, 79, 2], [8, 76, 4], [12, 79, 4]], [[0, 84, 8], [8, 88, 8]]];
  const chord = r => r === 24 ? [60, 64, 67, 70] : r === 25 ? [61, 65, 68, 72] : r === 27 ? [58, 63, 67, 70] : [60, 65, 68, 72];
  for (let bar = 0; bar < N; bar++) {
    const s = sec(bar), r = root(bar), on = !['in', 'p', 'fin'].includes(s), fat = s === 'c' || s === 'd', i4 = (bar - 2) % 4;
    if ((s === 'a' || s === 'd' || s === 'c' && bar >= 30) && i4 === 0) for (const [st, m] of R) { nota(cb, at(bar, st), 'cencerro', m, .4, st % 4 ? .3 : -.3, .5); nota(cb, at(bar, st), 'cencerro', m - 12, .2, 0, .4); if (fat) nota(cb, at(bar, st), 'cencerro', debajo(m, chord(root(bar + (st >> 4)))), .16, st % 4 ? -.6 : .6, .4); }
    if (s === 'b' || s === 'c' && bar < 30) [0, 3, 6, 8, 11, 14].forEach((st, i) => nota(cb, at(bar, st), 'cencerro', chord(r)[[3, 1, 2, 3, 2, 0][i]] + 12, .2, i % 2 ? .5 : -.5, .3));   // el cencerro se queda marcando por detrás
    if (on) {
      const K = fat ? (bar % 2 ? [0, 3, 6, 8, 11, 14] : [0, 3, 8, 10, 11]) : bar % 2 ? [0, 6, 8, 14] : [0, 3, 8, 11];
      for (const st of K) { bombo(dr, at(bar, st), st % 8 ? .8 : 1.05, 190, 49, .24); kicks.push(at(bar, st)); } for (const st of [4, 12]) { cajaza(cj, at(bar, st), .62, 192, 12); toca(cj, at(bar, st), 'palmada', .5); } if (bar % 2) for (const st of [7, 15]) cajaza(cj, at(bar, st), .1, 230, 24);
      for (let st = 0; st < 16; st++) if (st % 2 === 0 || fat) plato(dr, at(bar, st), (st % 4 === 2 ? .3 : .13) + rnd() * .03, st % 8 === 6 ? 12 : 58, st % 4 ? .4 : -.35); if (bar % 2) for (const k of [0, 1, 2]) plato(dr, at(bar, 14 + k * 2 / 3), .16, 70, .55);
      for (const [st, d, m, to] of [[0, 5.6, r, r], [6, 1.8, r + 12, r + 12], [8, 5.6, r, i4 === 3 ? r + 7 : r], [14, 1.9, r + 7, r + 12]]) b808(bs, at(bar, st), m, d * Q / 4, .8, to, 3.4);
      for (const st of s === 'a' ? [0, 6, 12] : [0, 3, 6, 10, 12]) for (const p of [-.8, .8]) nota(gt, at(bar, st) + (p > 0 ? .009 : 0), 'guitarra', r + 24, st % 8 ? .24 : .34, p, Q * (st === 12 ? .9 : .55));
    } else if (s === 'p') {   // medio tiempo: palmas, disco y la gente
      b808(bs, at(bar), r, B * .95, .7, bar === 21 ? r + 12 : r, 3); bombo(dr, at(bar), 1, 180, 44, .34); kicks.push(at(bar)); cajaza(cj, at(bar, 8), .8, 180, 8); toca(cj, at(bar, 8), 'palmada', .6); for (const st of [4, 12]) toca(cj, at(bar, st), 'palmada', .28); for (let st = 0; st < 16; st += 2) plato(dr, at(bar, st), .16, 40, st % 4 ? .5 : -.5);
      [0, 3, 6, 10].forEach((st, i) => nota(cb, at(bar, st), 'cencerro', chord(r)[i] + 12, .3, i % 2 ? .5 : -.5, .6)); toca(vx, at(bar, 12), 'eh', .6); toca(vx, at(bar, 14), 'eh', .5, 1.12);
    }
    if (on || s === 'p') for (const m of chord(r)) sierras(pd, at(bar), m, B - .05, s === 'p' ? .14 : .085, { cut: 900, abre: 1700, cae: 2.2, a: .02, r: .1, sep: .012 });
    if (on && bar % 2 === 1) toca(vx, at(bar, 12), 'eh', .55, 1, .1); if (on && bar % 8 === 1) { toca(vx, at(bar, 8), 'ras2', .5, 1, -.5); toca(vx, at(bar, 11), 'ras4', .5, 1.1, .5); toca(vx, at(bar, 14), 'ras3', .5, 1, -.4); } else if (on && bar % 4 === 3) toca(vx, at(bar, 6), 'ras1', .4, .95, .55);
  }
  const brass = (b0, dos) => canta(M, b0, at, Q, (t, m, d) => { metales(mt, t, m, d * .94, .3); metales(mt, t, m - 12, d * .94, .22); if (dos) sierras(mt, t, m, d * .92, .13, { cut: 3000, abre: 4000, cae: 4 }); });
  brass(10, false); brass(22, true);
  for (const b of [30, 34]) [[0, 80, 8], [8, 77, 8], [16, 82, 8], [24, 84, 8], [32, 85, 14], [48, 82, 12], [60, 84, 4]].forEach(([st, m, d]) => metales(mt, at(b, st), m, d * Q / 4 * .95, .24));
  // carrerilla: escala que se despeña por semitonos, con el disco y un redoble; vuelve al final para enlazar
  for (const b of [0, 46]) { for (let k = 0; k < 16; k++) { nota(cb, at(b, k), 'cencerro', 89 - k, .4, k % 2 ? .4 : -.4, .3); nota(cb, at(b, k), 'cencerro', 84 - k, .24, k % 2 ? -.4 : .4, .3); } for (const [st, m] of [[0, 77], [3, 76], [6, 75], [9, 73], [12, 72]]) { metales(mt, at(b + 1, st), m, Q * .55, .32); metales(mt, at(b + 1, st), m - 12, Q * .55, .28); bombo(dr, at(b + 1, st), .95, 190, 50, .22); b808(bs, at(b + 1, st), 29 - st / 3 + (st > 8 ? -1 : 0), Q * .65, .7); } bombo(dr, at(b), 1.05, 190, 48, .3); b808(bs, at(b), 29, B * .9, .7, 29); toca(vx, at(b, 8), 'ras4', .6, .85, .3); toca(vx, at(b + 1, 14), 'eh', .6); redoble(cj, at, b + 2, .7); }
  for (const b of [0, 2, 10, 22, 30, 38]) abre(fx, at(b)); redoble(cj, at, 22, .8); soplo(fx, at(20), B * 2, .3, 300, 7000); caida(fx, at(18), B, .4); for (const b of [22, 38]) toca(vx, at(b), 'oh', .45, .8);
  cb.lp(s => s > at(18) && s < at(22) ? 1100 + 6000 * ((s - at(18)) / (B * 4)) ** 2 : 10500); filtro(cb, 2.2); pd.duck(kicks, .8, .1); bs.duck(kicks, .5, .05).lp(3200); gt.duck(kicks, .35, .07); mt.duck(kicks, .18, .06); filtro(dr, 1.7); filtro(cj, 1.3);
  const send = new Bus(len).mix(cb, .45).mix(mt, .7).mix(vx, .8).mix(gt, .25).mix(pd, .4).mix(cj, .22).hp(300), dl = echo(new Bus(len).mix(cb, .5).mix(vx, .5).mix(mt, .35), Q * .75, .4, .35);
  masteriza('callejero', new Bus(len).mix(cb, 1.15).mix(pd, 1.2).mix(gt).mix(mt, .82).mix(vx, 1.1).mix(bs, .75).mix(cj, 1.35).mix(dr, 1.35).mix(fx, 1.3).mix(dl).mix(hall(send, 1.7, .26)), { valles: [[at(18), at(22), .62]], color: [1, 1.5, 0, 0, 0, 0, 0] });
}

function electrico() {
  const { Q, B, at } = reloj(160), N = 52, len = B * N, [ld, ar, ac, bs, sb, dr, cj, vx, fx, sw] = buses(10, len), kicks = [];
  // in: carrerilla de consola · a: melodía de consola · b: muralla · p: se va la luz · c: todo · d: la muralla, otra octava · fin
  const sec = b => b < 2 ? 'in' : b < 10 ? 'a' : b < 18 ? 'b' : b < 22 ? 'p' : b < 30 ? 'a2' : b < 38 ? 'b2' : b < 42 ? 'x' : b < 50 ? 'b3' : 'fin';
  const Am = [33, [57, 60, 64]], F = [29, [57, 60, 65]], G = [31, [59, 62, 67]], Dm = [26, [57, 62, 65]], E = [28, [56, 59, 64]], Em = [28, [55, 59, 64]], CA = [Am, Am, F, G, Am, Am, Dm, E], CB = [F, G, Em, Am, F, G, Am, E];
  const ch = b => { const s = sec(b); return s === 'a' ? CA[b - 2] : s === 'a2' ? CA[b - 22] : s === 'b' ? CB[b - 10] : s === 'b2' ? CB[b - 30] : s === 'b3' ? CB[b - 42] : s === 'p' ? [F, G, Am, E][b - 18] : s === 'x' ? [Dm, Am, F, E][b - 38] : Am; };
  const MA = [[[0, 88, 3], [3, 88, 3], [6, 91, 2], [8, 88, 3], [11, 86, 3], [14, 84, 2]], [[0, 86, 3], [3, 84, 3], [6, 81, 6], [12, 79, 2], [14, 81, 2]], [[0, 84, 3], [3, 84, 3], [6, 86, 2], [8, 84, 3], [11, 81, 3], [14, 77, 2]], [[0, 79, 3], [3, 83, 3], [6, 86, 6], [12, 83, 2], [14, 86, 2]],
    [[0, 88, 3], [3, 88, 3], [6, 91, 2], [8, 93, 6], [14, 91, 2]], [[0, 88, 3], [3, 86, 3], [6, 84, 6], [12, 83, 2], [14, 84, 2]], [[0, 86, 6], [6, 89, 4], [10, 86, 2], [12, 84, 4]], [[0, 83, 4], [4, 80, 4], [8, 83, 4], [12, 88, 4]]];
  const MB = [[[0, 81, 8], [8, 84, 4], [12, 89, 4]], [[0, 86, 8], [8, 83, 4], [12, 86, 4]], [[0, 88, 6], [6, 86, 2], [8, 83, 4], [12, 79, 4]], [[0, 81, 12], [12, 83, 2], [14, 84, 2]], [[0, 84, 6], [6, 81, 2], [8, 89, 6], [14, 88, 2]], [[0, 86, 6], [6, 83, 2], [8, 91, 6], [14, 89, 2]], [[0, 88, 8], [8, 84, 4], [12, 81, 4]], [[0, 80, 4], [4, 83, 4], [8, 88, 8]]];
  for (let bar = 0; bar < N; bar++) {
    const s = sec(bar), [r, n] = ch(bar), on = !['in', 'p', 'fin'].includes(s), B2 = s[0] === 'b', fat = s === 'b2' || s === 'b3' || s === 'a2';
    if (s !== 'in' && s !== 'fin') {
      // arpegio de consola: cuatro notas que corren sin parar, de lado a lado
      const A = [n[0], n[1], n[2], n[0] + 12, n[1] + 12, n[0] + 12, n[2], n[1]]; for (let st = 0; st < 16; st++) pellizco(ar, at(bar, st), A[(st * (B2 ? 1 : 3)) % 8] + 12, (s === 'p' ? .2 : B2 ? .15 : .13) * (st % 4 ? .75 : 1.1), Math.sin(st * .8 + bar) * .9);
      for (const st of on ? (B2 ? [0, 3, 6, 8, 11, 14] : [2, 6, 10, 14]) : [0]) for (const m of n) sierras(ac, at(bar, st), m + (B2 ? 12 : 0), on ? Q * (B2 ? .55 : .3) : B, B2 ? .15 : on ? .1 : .13, { n: 5, cut: 1800, abre: 5200, cae: on ? 9 : 2, r: .06, sep: .011 });
    }
    if (on) {
      const K = fat ? [0, 4, 8, 12, ...(bar % 2 ? [7, 14] : [10])] : bar % 2 ? [0, 6, 8, 11] : [0, 3, 8, 10];
      for (const st of K) { bombo(dr, at(bar, st), st % 4 ? .82 : 1.05, 205, 50, .22); kicks.push(at(bar, st)); } for (const st of [4, 12]) { cajaza(cj, at(bar, st), .66, 205, 11); toca(cj, at(bar, st), 'palmada', .36); } if (bar % 4 === 3) for (const st of [13, 14, 15]) cajaza(cj, at(bar, st), .2 + (st - 13) * .1, 240, 20);
      for (let st = 0; st < 16; st++) plato(dr, at(bar, st), st % 4 === 2 ? .3 : .09 + rnd() * .04, st % 4 === 2 ? 15 : 64, st % 2 ? .45 : -.35);
      for (let st = 0; st < 16; st++) { const m = r + (st % 4 === 2 ? 12 : st === 11 ? 7 : st === 15 ? 10 : 0); if (st % 4 !== 1 || fat) goma(bs, at(bar, st), m + 12, Q * .2, st % 4 ? .3 : .4, st % 4 === 2 ? 4.5 : 2.6); } sub(sb, at(bar), r + 12, B * .97, .42); reese(bs, at(bar), r + 12, B, B2 ? .26 : .16, B2 ? Q : Q / 2);
    } else if (s === 'p') { sub(sb, at(bar), r + 12, B, .5); bombo(dr, at(bar), .9, 180, 46, .3); kicks.push(at(bar)); for (const st of [3, 7, 11, 15]) toca(cj, at(bar, st), 'palmada', .12 + (bar - 18) * .06, 1, st % 8 > 4 ? .5 : -.5); if (bar < 20) toca(vx, at(bar, 8), 'freno', .34, 1); }
    if (on && bar % 8 === 1) toca(vx, at(bar, 12), 'laser', .3, .9, .5); if (on && bar % 4 === 1) toca(vx, at(bar, 14), 'eh', .36, 1.12, -.2);
  }
  const chip = (b0, v, dos) => canta(MA, b0, at, Q, (t, m, d, bar) => { pulso(ld, t, m, d * .88, v, { pwm: .12, vib: .007 }); if (dos) { sierras(ld, t, m, d * .9, v * .75, { cut: 4200, abre: 3600 }); pulso(ld, t, debajo(m, ch(bar)[1]), d * .8, v * .34, { w: .5, ancho: .8 }); } });
  const muro = (b0, v, dos) => canta(MB, b0, at, Q, (t, m, d) => { sierras(ld, t, m, d * .96, v, { cut: 3600, abre: 5200, cae: 3, from: m - 1, vib: .006 }); sierras(ld, t, m - 12, d * .96, v * .6, { cut: 2600, n: 5 }); if (dos) pulso(ld, t, m + 12, d * .9, v * .22, { vib: .01 }); });
  chip(2, .3); muro(10, .4); canta(MB.slice(0, 4), 18, at, Q, (t, m, d) => pulso(sw, t, m, d * .8, .2, { cut: 2600, w: .5 })); chip(22, .26, true); muro(30, .42, true); muro(42, .44, true);
  // el corte: la consola se cuelga y vuelve a arrancar
  canta([[[0, 86, 2], [2, 86, 2], [4, 89, 4], [8, 86, 2], [10, 86, 2], [12, 81, 4]], [[0, 84, 2], [2, 84, 2], [4, 88, 4], [8, 84, 2], [10, 84, 2], [12, 81, 4]], [[0, 81, 2], [2, 81, 2], [4, 84, 4], [8, 89, 2], [10, 88, 2], [12, 84, 4]], [[0, 83, 2], [2, 80, 2], [4, 76, 2], [6, 80, 2], [8, 83, 2], [10, 86, 2], [12, 88, 4]]], 38, at, Q, (t, m, d) => { pulso(ld, t, m, d * .7, .3); pulso(ld, t, m - 12, d * .7, .2, { w: .5 }); });
  for (const b of [0, 50]) { for (let k = 0; k < 32; k++) pulso(ld, at(b, k), k < 16 ? 93 - k + (k % 2 ? 0 : 3) : 76 + [0, 4, 7, 12][k % 4] + (k > 23 ? 4 : 0), Q * .2, .22, { ancho: .5 }); for (const st of [0, 3, 6, 8, 11, 14, 16, 19, 22, 24, 26, 28, 30]) { bombo(dr, at(b, st), .85, 200, 50, .2); goma(bs, at(b, st), st < 16 ? 45 : 40, Q * .22, .4, 4); } for (const m of [57, 60, 64]) sierras(ac, at(b), m, B * .96, .12, { cut: 1200, abre: 5200, cae: 1.4 }); for (const m of [56, 59, 64, 68]) sierras(ac, at(b + 1), m, B * .92, .13, { cut: 1800, sube: 2.4 }); redoble(cj, at, b + 2, .8, 210); }
  for (const b of [0, 2, 10, 22, 30, 42]) abre(fx, at(b)); crash(fx, at(38), .4); for (const b of [22, 42]) { redoble(cj, at, b, .8, 210); soplo(fx, at(b - 2), B * 2, .32, 300, 8000); } caida(fx, at(18), B * 1.5, .5); toca(fx, at(22) - 1 / .8, 'absorbe', .5, .8);
  ac.duck(kicks, .72, .09); ar.duck(kicks, .4, .08); bs.duck(kicks, .5, .05); sb.duck(kicks, .65, .06); ld.duck(kicks, .15, .06); filtro(dr, 1.7); filtro(cj, 1.3); ac.lp(s => s > at(18) && s < at(22) ? 700 + 9000 * ((s - at(18)) / (B * 4)) ** 2 : 14000);
  const send = new Bus(len).mix(ld, .5).mix(ar, .7).mix(ac, .35).mix(cj, .25).mix(vx, .6).mix(sw, 1).hp(320), dl = echo(new Bus(len).mix(ld, .42).mix(ar, .4).mix(sw, .8).mix(vx, .4), Q * .75, .42, .38);
  masteriza('electrico', new Bus(len).mix(ld, .74).mix(sw).mix(ar, 1.35).mix(ac, 1.3).mix(vx, 1.1).mix(bs, .6).mix(sb, .75).mix(cj, 1.35).mix(dr, 1.3).mix(fx, 1.25).mix(dl).mix(hall(send, 1.8, .26)), { valles: [[at(18), at(22), .6]], color: [-1, 0, 0, 0, 0, 0, 0] });
}

function pesado() {
  const { Q, B, at } = reloj(132), N = 44, len = B * N, [gt, br, co, ld, bs, sb, dr, cj, yq, tk, fx, pd] = buses(12, len), kicks = [], golpes = [];
  // in: la máquina arranca · a: el riff y el yunque · b: marcha de trombones a medio tiempo · p: respira el gigante · c: marcha con doble bombo · d: el riff, con coro · fin
  const sec = b => b < 2 ? 'in' : b < 10 ? 'a' : b < 18 ? 'b' : b < 20 ? 'p' : b < 28 ? 'd' : b < 36 ? 'c' : b < 42 ? 'x' : 'fin';
  const Dm = [26, [62, 65, 69]], Eb = [27, [63, 67, 70]], Bb = [22, [58, 62, 65]], C = [24, [60, 64, 67]], A7 = [21, [57, 61, 64]], CB = [Dm, Dm, Eb, Dm, Bb, C, Eb, A7], CA = [Dm, Dm, Dm, Eb, Dm, Dm, Bb, C];
  const ch = b => { const s = sec(b); return s === 'a' ? CA[b - 2] : s === 'd' ? CA[b - 20] : s === 'b' ? CB[b - 10] : s === 'c' ? CB[b - 28] : s === 'x' ? [Dm, Eb, Dm, Bb, Eb, A7][b - 36] : s === 'p' ? [Dm, A7][b - 18] : Dm; };
  // riff de un compás: [semicorchea, semitonos, larga]. Los huecos pesan tanto como los golpes
  const RF = [[[0, 0, 1], [3, 0, 0], [4, 0, 0], [6, 1, 1], [9, 0, 0], [10, 0, 0], [12, 3, 1], [14, 1, 0], [15, 0, 0]], [[0, 0, 1], [3, 0, 0], [4, 0, 0], [6, 6, 1], [9, 0, 0], [10, 0, 0], [12, 5, 1], [14, 3, 0], [15, 1, 0]]];
  const M = [[[0, 74, 4], [4, 74, 2], [6, 77, 2], [8, 81, 6], [14, 79, 2]], [[0, 77, 4], [4, 74, 4], [8, 69, 8]], [[0, 75, 4], [4, 75, 2], [6, 79, 2], [8, 82, 6], [14, 81, 2]], [[0, 81, 4], [4, 77, 4], [8, 74, 8]], [[0, 82, 6], [6, 81, 2], [8, 77, 4], [12, 74, 4]], [[0, 84, 6], [6, 82, 2], [8, 79, 4], [12, 76, 4]], [[0, 87, 4], [4, 86, 2], [6, 82, 2], [8, 79, 4], [12, 75, 4]], [[0, 81, 6], [6, 79, 2], [8, 76, 4], [12, 73, 4]]];
  const gtr = (t, m, v, d) => { for (const p of [-.9, .9]) nota(gt, t + (p > 0 ? .009 : 0), 'guitarra', m, v, p, d); };
  for (let bar = 0; bar < N; bar++) {
    const s = sec(bar), [r, n] = ch(bar), riff = s === 'a' || s === 'd' || s === 'x', lento = s === 'b', march = s === 'b' || s === 'c';
    if (riff) {
      for (const [st, k, big] of RF[bar % 2]) { const m = r + 12 + k, t = at(bar, st); gtr(t, m + 12, big ? .5 : .32, big ? Q * .5 : Q * .16); nota(gt, t, 'guitarra', m, big ? .4 : .26, 0, big ? Q * .5 : Q * .16); b808(sb, t, m, big ? Q * .55 : Q * .22, big ? .62 : .42, m, 3.2); if (big || st % 4 === 0) { bombo(dr, t, 1, 200, 48, .22); kicks.push(t); } else bombo(dr, t, .7, 200, 52, .15); }
      for (const st of [4, 12]) { cajaza(cj, at(bar, st), .78, 178, 8); toca(cj, at(bar, st), 'taiko', .34, 1.8); golpes.push(at(bar, st)); }
      for (let st = 0; st < 16; st += 2) plato(dr, at(bar, st), st % 4 ? .2 : .32, s === 'a' ? 30 : 9, st % 4 ? .45 : -.35);
      for (const [st, v] of bar % 2 ? [[4, .5], [7, .2], [12, .5]] : [[4, .5], [10, .22], [12, .5], [15, .2]]) nota(yq, at(bar, st), 'yunque', 74, v, st % 8 ? .35 : -.35, .7);   // el yunque cae con la caja
      reese(bs, at(bar), r + 12, B, .34, bar % 2 ? Q / 2 : Q);
    }
    if (march) {
      const K = lento ? [0, 6, 10] : bar % 2 ? [0, 1, 2, 3, 6, 7, 8, 9, 10, 11] : [0, 2, 3, 6, 8, 10, 11, 14]; for (const st of K) { bombo(dr, at(bar, st), st % 4 ? .8 : 1.05, 195, 46, lento ? .32 : .18); if (st % 2 === 0) kicks.push(at(bar, st)); }
      for (const st of lento ? [8] : [4, 12]) { cajaza(cj, at(bar, st), .85, 172, 7); toca(cj, at(bar, st), 'palmada', .4); toca(cj, at(bar, st), 'taiko', .4, 1.7); golpes.push(at(bar, st)); }
      for (const st of lento ? [0, 4, 12] : [4, 12]) nota(yq, at(bar, st), 'yunque', 74 + (st === 12 ? 5 : 0), .4, st % 8 ? .4 : -.4, .8); for (let st = 0; st < 16; st += 4) plato(dr, at(bar, st), .32, 7, st % 8 ? .5 : -.4); if (!lento) for (let st = 2; st < 16; st += 4) plato(dr, at(bar, st), .2, 14, .5);
      for (const [st, d] of lento ? [[0, 5], [6, 3.6], [10, 5.6]] : [[0, 2], [3, 2], [6, 2], [8, 2], [11, 2], [14, 2]]) { gtr(at(bar, st), r + 24, .44, d * Q / 4); b808(sb, at(bar, st), r + 12, d * Q / 4, .66, r + 12, 3); }
      reese(bs, at(bar), r + 12, B, .3, Q);
    }
    if (riff && s !== 'a' || march) for (const m of n) for (const [k, p] of [[0, -.7], [12, .7]]) toca(co, at(bar), 'oh', .2, 2 ** ((m - k - 55) / 12) , p, B);
    if (s === 'p') { colchon(pd, at(bar), r + 24, B, .16, .05, .2, 5, .014); for (const m of n) colchon(pd, at(bar), m, B, .1, .1, .2, 5, .014); braam(br, at(bar), r + 12, B * .95, .5); for (const [st, v] of [[0, .9], [3, .4], [6, .6], [8, .8], [10, .5], [12, .7], [13, .5], [14, .8], [15, .9]]) toca(tk, at(bar, st), 'taiko', v, st % 4 ? 1.25 : .9, st % 4 ? .5 : -.3); reese(bs, at(bar), r + 12, B, .4, bar % 2 ? Q / 2 : Q); }
    if (riff && bar % 4 === 1) [8, 10, 11, 12, 13, 14, 15].forEach((st, i) => toca(tk, at(bar, st), 'taiko', .4 + i * .05, 1.6 - i * .1, .6 - i * .2, .35)); if ((riff || march) && bar % 4 === 2 || s === 'x') braam(br, at(bar), r + 12, B * .8, .26);
  }
  const marcha = (b0, dos) => canta(M, b0, at, Q, (t, m, d) => { metales(ld, t, m - 12, d * .9, .36, { cut: 1100, abre: 3400 }); metales(ld, t, m - 24, d * .9, .3, { cut: 800, abre: 2200 }); nota(ld, t, 'metal', m - 12, .2, 0, d); if (dos) { metales(ld, t, m, d * .92, .26); sierras(ld, t, m, d * .92, .14, { cut: 3200, abre: 3600 }); } });
  marcha(10); marcha(28, true);
  // sobre el riff, una llamada de tres notas que no se resuelve
  for (const [b, o] of [[4, 0], [8, 0], [20, 12], [24, 12], [36, 12], [38, 12]]) [[0, 74, 6], [6, 75, 4], [10, 81, 6], [16, 79, 6], [22, 77, 2], [24, 75, 8]].forEach(([st, m, d]) => { metales(ld, at(b, st), m - 12 + o, d * Q / 4 * .92, .3); if (o) metales(ld, at(b, st), m - 12, d * Q / 4 * .92, .24); });
  for (const b of [0, 42]) { braam(br, at(b), 38, B * .95, .6); braam(br, at(b + 1), 37, B * .7, .55); for (let k = 0; k < 12; k++) gtr(at(b, k * 4 / 3), 62 - k, .34, Q * .28); for (const st of [0, 4, 8, 12]) { nota(yq, at(b, st), 'yunque', 74 - st / 4, .55, st % 8 ? .4 : -.4, .8); toca(tk, at(b, st), 'taiko', .8, .9); } for (const st of [0, 3, 6, 9, 12, 14]) { gtr(at(b + 1, st), [50, 51, 50, 53, 51, 49][[0, 3, 6, 9, 12, 14].indexOf(st)], .5, Q * .5); bombo(dr, at(b + 1, st), 1, 200, 48, .22); b808(sb, at(b + 1, st), [38, 39, 38, 41, 39, 37][[0, 3, 6, 9, 12, 14].indexOf(st)], Q * .6, .6); } redoble(cj, at, b + 2, .7, 180); }
  for (const b of [0, 2, 10, 20, 28, 36]) abre(fx, at(b), 1.15); toca(fx, at(18), 'gong', .6, .8); redoble(cj, at, 20, .9, 180); redoble(cj, at, 10, .6, 180); soplo(fx, at(18), B * 2, .3, 220, 5200); toca(fx, at(20) - 1 / .7, 'absorbe', .7, .7); toca(fx, at(28), 'dragon', .3, .6);
  co.lp(4800).duck(kicks, .4, .08); bs.duck(kicks, .55, .06); sb.duck(kicks, .4, .04); pd.lp(2400); gt.duck(golpes, .3, .06); filtro(gt, 1.6); filtro(dr, 1.9); filtro(cj, 1.4); ld.duck(golpes, .15, .06);
  const send = new Bus(len).mix(ld, .8).mix(co, .8).mix(yq, .6).mix(tk, .6).mix(br, .5).mix(cj, .3).mix(pd, .4).hp(220), dl = echo(new Bus(len).mix(ld, .3).mix(yq, .4), Q * .75, .4, .35);
  masteriza('pesado', new Bus(len).mix(gt, 1.1).mix(ld, .74).mix(co, 1.6).mix(br, .75).mix(pd).mix(yq, 1.1).mix(tk, .95).mix(bs, .55).mix(sb, .7).mix(cj, 1.3).mix(dr, 1.25).mix(fx, 1.4).mix(dl).mix(hall(send, 2.6, .3)), { valles: [[at(18), at(20), .75]], color: [1, 2, .5, 0, -.5, -.5, 0] });
}

function oriental() {
  const { Q, B, at } = reloj(150), N = 48, len = B * N, [kt, fl, gz, bs, dr, cj, tk, pd, vx, fx, ld] = buses(11, len), kicks = [];
  // in: carrera de koto · a: koto y 808 · b: la flauta sobre los tambores · p: el patio, solo koto y gong · c: koto y flauta juntos · d: la flauta con metales · fin
  const sec = b => b < 2 ? 'in' : b < 10 ? 'a' : b < 18 ? 'b' : b < 22 ? 'p' : b < 30 ? 'c' : b < 38 ? 'd' : b < 46 ? 'c2' : 'fin';
  const Em = [28, [59, 64, 71]], C = [24, [60, 64, 67]], G = [31, [59, 62, 67]], Bs = [23, [59, 66, 71]], CA = [Em, Em, C, Bs], CB = [Em, C, G, Bs, Em, C, C, Bs];
  const ch = b => { const s = sec(b); return s === 'a' ? CA[(b - 2) % 4] : s === 'b' ? CB[b - 10] : s === 'c' ? CA[(b - 22) % 4] : s === 'd' ? CB[b - 30] : s === 'c2' ? CA[(b - 38) % 4] : s === 'p' ? [Em, C, Em, Bs][b - 18] : b % 2 ? Bs : Em; };
  // koto en hirajoshi (mi, fa#, sol, si, do): pregunta que baja y respuesta que se cuelga en el fa#
  const K = [[0, 88], [3, 84], [4, 83], [6, 79], [8, 83], [10, 84], [12, 83], [14, 79], [16, 78], [18, 79], [20, 83], [23, 79], [24, 78], [26, 76], [28, 71], [30, 76], [32, 84], [35, 83], [36, 84], [38, 88], [40, 90], [42, 88], [44, 84], [46, 83], [48, 83], [50, 84], [52, 83], [54, 79], [56, 78], [59, 79], [62, 83]];
  const F = [[[0, 88, 10], [10, 90, 2], [12, 91, 4]], [[0, 88, 8], [8, 84, 4], [12, 83, 4]], [[0, 83, 10], [10, 84, 2], [12, 88, 4]], [[0, 90, 12], [12, 91, 2], [14, 90, 2]], [[0, 91, 6], [6, 90, 2], [8, 88, 8]], [[0, 84, 6], [6, 88, 2], [8, 90, 4], [12, 91, 4]], [[0, 95, 8], [8, 91, 4], [12, 90, 4]], [[0, 90, 8], [8, 83, 8]]];
  const TK = [[0, 1, .85], [3, .4, 1.3], [4, .55, 1.1], [6, .7, .85], [8, .45, 1.3], [10, .9, .85], [12, .55, 1.1], [14, .4, 1.3], [15, .5, 1.3]];
  for (let bar = 0; bar < N; bar++) {
    const s = sec(bar), [r, n] = ch(bar), on = !['in', 'p', 'fin'].includes(s), koto = s === 'a' || s[0] === 'c', fat = s === 'c2' || s === 'd', b0 = s === 'a' ? 2 : s === 'c' ? 22 : 38;
    if (koto && (bar - b0) % 4 === 0) for (const [st, m] of K) { const v = .5 * (st % 4 ? .85 : 1.1); nota(kt, at(bar, st), 'koto', m, v, -.25, .9); nota(kt, at(bar, st) + .012, 'guzheng', m - 12, v * .6, .35, .9); if (s !== 'a') nota(kt, at(bar, st), 'koto', m + 12, v * .3, .1, .6); }
    if (s === 'b' || s === 'd') [0, 2, 3, 5, 6, 8, 10, 11, 13, 14].forEach((st, i) => nota(gz, at(bar, st), 'guzheng', n[[0, 2, 1, 2, 0, 1, 2, 1, 0, 2][i]] + 12, .24, i % 2 ? .7 : -.7, .4));   // guzheng que teje por detrás
    if (on) {
      const D = fat ? [0, 3, 6, 10, 11] : bar % 2 ? [0, 7, 10] : [0, 3, 10]; for (const st of D) { bombo(dr, at(bar, st), st ? .85 : 1.05, 185, 46, .28); kicks.push(at(bar, st)); } for (const st of fat ? [4, 12] : [8]) { cajaza(cj, at(bar, st), .72, 200, 9); toca(cj, at(bar, st), 'palmada', .5); } if (bar % 4 === 3) for (const st of [13, 14, 15]) cajaza(cj, at(bar, st), .22, 230, 20);
      for (let st = 0; st < 16; st++) if (st % 2 === 0 || (bar * 3 + st) % 7 < 2) plato(dr, at(bar, st), st % 8 === 4 ? .28 : .14 + rnd() * .04, st % 8 === 6 ? 16 : 66, st % 4 ? .5 : -.4); if (bar % 2) for (let k = 0; k < 6; k++) plato(dr, at(bar, 12 + k * 2 / 3), .1 + k * .02, 70, .6 - k * .2);
      for (const [st, d, m, to] of bar % 4 === 3 ? [[0, 6, r, r], [7, 3, r, r + 12], [10, 6, r + 12, r]] : [[0, 6, r, r], [7, 2.6, r + 12, r + 12], [10, 6, r, r + (bar % 2 ? 12 : 0)]]) b808(bs, at(bar, st), m + 12, d * Q / 4, .85, to + 12, 3.2);
      for (const [st, v, k] of TK) if (s !== 'a' || st % 4 !== 3) toca(tk, at(bar, st), 'taiko', v * (s === 'a' ? .4 : .62), k, st % 4 ? .55 : -.2); for (const st of [3, 7, 11, 14]) toca(tk, at(bar, st), 'palos', .22, 1.1, st % 8 > 4 ? -.7 : .7);
    }
    if (s === 'p') { [0, 3, 6, 8, 12].forEach((st, i) => { nota(kt, at(bar, st), 'koto', [88, 84, 83, 79, 78][i] - (bar % 2 ? 12 : 0), .55, i % 2 ? .4 : -.4, 1.2); nota(kt, at(bar, st), 'guzheng', [64, 60, 59, 67, 66][i], .3, 0, 1.2); }); sub(bs, at(bar), r + 12, B, .5); for (const [st, v] of [[0, .9], [10, .5], [12, .4 + (bar - 18) * .15], [14, .4 + (bar - 18) * .15]]) toca(tk, at(bar, st), 'taiko', v, st ? 1.2 : .8, st ? .4 : 0); if (bar > 19) toca(vx, at(bar, 12), 'eh', .5, .9); }
    for (const m of n) sierras(pd, at(bar), m, B - .04, s === 'p' ? .1 : on ? .1 : .06, { n: 5, cut: 1300, abre: 1200, cae: 1.5, a: .05, sep: .008 }); if (on && s !== 'a') for (const m of n) toca(pd, at(bar), 'oh', .1, 2 ** ((m - 55) / 12), m % 2 ? .6 : -.6, B);
    if (on && bar % 4 === 1) toca(vx, at(bar, 14), 'eh', .5, .9, -.2);
  }
  const canto = (b0, dos) => canta(F, b0, at, Q, (t, m, d) => { for (let k = 0; k * .62 < d; k++) nota(fl, t + k * .62, 'flauta', m, k ? .3 : .5, -.15, Math.min(.74, d - k * .62 + .1)); sierras(ld, t, m, d * .95, dos ? .2 : .11, { cut: 2600, abre: 2600, cae: 4, from: m - 1, gl: .08, vib: .009 }); if (dos) { metales(ld, t, m - 12, d * .92, .3); } });
  canto(10); canto(30, true); canta(F.slice(0, 4), 42, at, Q, (t, m, d) => { sierras(ld, t, m, d * .95, .12, { cut: 2600, vib: .009 }); metales(ld, t, m - 12, d * .9, .2); });
  // carrera: el koto cae en cascada por la escala y vuelve a subir
  const H = [100, 96, 95, 91, 90, 88, 84, 83, 79, 78, 76, 72, 71, 67, 66, 64]; for (const b of [0, 46]) { H.forEach((m, k) => { nota(kt, at(b, k), 'koto', m, .5, .7 - k * .09, .8); nota(kt, at(b + 1, k), 'koto', H[15 - k], .4, -.7 + k * .09, .6); nota(kt, at(b + 1, k), 'guzheng', H[15 - k] - 12, .3, 0, .6); }); toca(fx, at(b), 'gong', .8, .9); for (const st of [0, 6, 10]) toca(tk, at(b, st), 'taiko', .9, .8); for (let k = 0; k < 16; k++) toca(tk, at(b + 1, k), 'taiko', .25 + k * .04, 1.5 - k * .04, k % 2 ? .4 : -.4, .35); b808(bs, at(b), 40, B * .9, .7, 40); b808(bs, at(b + 1), 35, B * .8, .7, 47); toca(vx, at(b + 1, 12), 'eh', .6, .9); }
  for (const b of [2, 10, 22, 30, 38]) abre(fx, at(b)); for (const b of [18, 30]) toca(fx, at(b), 'gong', .6, 1); redoble(cj, at, 22, .7); redoble(cj, at, 38, .7); soplo(fx, at(20), B * 2, .3, 300, 6500); caida(fx, at(18), B, .35);
  pd.duck(kicks, .7, .1); bs.duck(kicks, .4, .05).lp(3000); gz.duck(kicks, .25, .06); ld.duck(kicks, .2, .07); filtro(kt, 1.6); filtro(dr, 1.7); filtro(cj, 1.3); filtro(tk, 1.5);
  const send = new Bus(len).mix(kt, .55).mix(fl, 1).mix(gz, .6).mix(tk, .4).mix(cj, .25).mix(ld, .5).mix(vx, .7).mix(pd, .4).hp(260), dl = echo(new Bus(len).mix(kt, .45).mix(fl, .7).mix(vx, .4), Q * .75, .42, .4);
  masteriza('oriental', new Bus(len).mix(kt, 1.7).mix(fl, .95).mix(ld).mix(gz, 1.8).mix(pd, 1.2).mix(vx, 1.2).mix(tk, .85).mix(bs, .64).mix(cj, 1.4).mix(dr, 1.3).mix(fx, 1.3).mix(dl).mix(hall(send, 2.3, .3)), { valles: [[at(18), at(22), .75]], color: [1, 1, 0, 0, 0, 0, 0] });
}

function aereo() {
  const { Q, B, at } = reloj(174), N = 58, len = B * N, [sf, st7, pn, bs, sb, dr, cj, gt, ld, vx, fx] = buses(11, len), kicks = [];
  // in: a la pista · a: guitarra de surf · b: las cuerdas despegan · p: por encima de las nubes · c: surf y metales · d: cuerdas y sierras, arriba del todo · fin
  const sec = b => b < 2 ? 'in' : b < 18 ? 'a' : b < 26 ? 'b' : b < 32 ? 'p' : b < 40 ? 'c' : b < 56 ? 'd' : 'fin';
  const Bm = [35, [59, 62, 66]], G = [31, [59, 62, 67]], D = [26, [57, 62, 66]], A = [33, [57, 61, 64]], Em = [28, [59, 64, 67]], Fs = [30, [58, 61, 66]], CA = [Bm, G, D, A, Bm, G, Em, Fs], CB = [G, A, Bm, D, G, A, Fs, Bm];
  const ch = b => { const s = sec(b); return s === 'a' ? CA[(b - 2) % 8] : s === 'c' ? CA[b - 32] : s === 'b' ? CB[b - 18] : s === 'd' ? CB[(b - 40) % 8] : s === 'p' ? [G, D, Em, G, A, Fs][b - 26] : Bm; };
  const MA = [[[0, 83, 6], [6, 85, 2], [8, 86, 4], [12, 90, 4]], [[0, 88, 6], [6, 86, 2], [8, 83, 8]], [[0, 86, 6], [6, 88, 2], [8, 90, 4], [12, 93, 4]], [[0, 91, 3], [3, 90, 3], [6, 88, 2], [8, 85, 8]], [[0, 83, 4], [4, 90, 4], [8, 88, 2], [10, 86, 2], [12, 85, 2], [14, 86, 2]], [[0, 88, 4], [4, 86, 4], [8, 83, 4], [12, 79, 4]], [[0, 88, 4], [4, 91, 4], [8, 90, 2], [10, 88, 2], [12, 86, 4]], [[0, 85, 6], [6, 82, 2], [8, 78, 4], [12, 85, 4]]];
  // las cuerdas: notas largas que suben un peldaño en cada compás
  const MB = [[[0, 83, 12], [12, 86, 4]], [[0, 85, 12], [12, 88, 4]], [[0, 90, 8], [8, 86, 4], [12, 83, 4]], [[0, 81, 8], [8, 86, 8]], [[0, 91, 8], [8, 90, 4], [12, 86, 4]], [[0, 88, 8], [8, 93, 8]], [[0, 90, 6], [6, 88, 2], [8, 85, 4], [12, 82, 4]], [[0, 83, 14], [14, 85, 2]]];
  const pua = (t, m, d, v, pan) => { const n = Math.max(1, Math.round(d / (Q / 4))); for (let k = 0; k < n; k++) nota(sf, t + k * Q / 4, 'surf', m, v * (k ? .6 : 1) * (k % 2 ? .82 : 1), pan, k < n - 1 ? Q / 4 : Q * .9); };
  for (let bar = 0; bar < N; bar++) {
    const s = sec(bar), [r, n] = ch(bar), on = !['in', 'p', 'fin'].includes(s), up = s === 'b' || s === 'd', lo = r < 28 ? r + 12 : r;
    if (on) {
      rompe(dr, cj, at, bar, kicks); if (up || s === 'c') plato(dr, at(bar), .3, 5, -.4);
      for (const [st, d, k] of [[0, 3, 0], [3, 3, 0], [6, 2, 12], [8, 2, 0], [10, 3, 0], [13, 3, 7]]) { goma(bs, at(bar, st), lo + k + 12, d * Q / 4 * .8, .32, 3); } sub(sb, at(bar), lo + (lo < 30 ? 12 : 0), B * .97, .5); reese(bs, at(bar), lo + 12, B, up ? .32 : .22, bar % 2 ? Q : Q * 2);
      if (!up) for (const st of [0, 3, 6, 10, 12]) for (const p of [-.85, .85]) nota(gt, at(bar, st) + (p > 0 ? .008 : 0), 'guitarra', lo + 24, st % 8 ? .24 : .32, p, Q * .5);
      const P = [n[0], n[1], n[2], n[0] + 12, n[1] + 12, n[2], n[0] + 12, n[1]]; for (let st = 0; st < 16; st++) if (up || st % 2 === 0) nota(pn, at(bar, st), 'piano', P[(st * 3) % 8] + 12, (up ? .2 : .13) * (st % 4 ? .8 : 1.1), Math.sin(st * .9) * .8, .5);
    }
    if (s === 'p') { [0, 3, 6, 8, 11, 14].forEach((st, i) => nota(pn, at(bar, st), 'piano', n[[0, 1, 2, 1, 2, 0][i]] + (i > 2 ? 24 : 12), .4, i % 2 ? .5 : -.5, 1.3)); sub(sb, at(bar), lo, B, .42); if (bar > 28) { for (let st = 0; st < 16; st += 2) plato(dr, at(bar, st), .08 + (bar - 29) * .04, 50, .4); for (const st of [4, 12]) cajaza(cj, at(bar, st), .2 + (bar - 29) * .1, 214, 14); } }
    if (s !== 'in' && s !== 'fin') for (const m of [n[0], n[1], n[2], n[0] + 12]) sierras(st7, at(bar), m, B - .03, up ? .12 : s === 'p' ? .11 : .06, { n: 5, cut: up ? 2600 : 1300, abre: up ? 1800 : 600, cae: 1.6, a: s === 'p' ? .2 : .03, r: .16, sep: .008 });
    if (on && bar % 8 === 1) toca(vx, at(bar, 8), 'uh', .5, 1.2, .2); if (on && bar % 4 === 3) toca(vx, at(bar, 12), 'eh', .36, 1.12, -.2);
  }
  const surf = (b0, dos) => canta(MA, b0, at, Q, (t, m, d, bar) => { pua(t, m, d, .46, -.15); if (dos) { pua(t, debajo(m, ch(bar)[1]), d, .18, .55); metales(ld, t, m - 12, d * .92, .3); } });
  const vuela = (b0, dos) => canta(MB, b0, at, Q, (t, m, d, bar) => { sierras(ld, t, m, d * .97, .3, { cut: 3200, abre: 3400, cae: 2, a: .02, from: m - .8, vib: .007 }); sierras(ld, t, m - 12, d * .97, .22, { n: 5, cut: 2200 }); metales(ld, t, m - 12, d * .95, dos ? .3 : .16); if (dos) sierras(ld, t, debajo(m, ch(bar)[1]), d * .95, .1, { cut: 3000 }); });
  surf(2); surf(10, true); vuela(18); canta(MB.slice(0, 4), 26, at, Q, (t, m, d) => { for (let k = 0; k * .62 < d; k++) nota(pn, t + k * .62, 'flauta', m, .34, 0, Math.min(.74, d - k * .62 + .12)); }); surf(32, true); vuela(40, false); vuela(48, true);
  for (const b of [0, 56]) { for (let k = 0; k < 16; k++) { nota(sf, at(b, k), 'surf', [95, 94, 93, 92, 91, 90, 89, 88, 87, 86, 85, 84, 83, 82, 81, 80][k], .5, -.2, .3); nota(sf, at(b, k), 'surf', 83 - k, .3, .4, .3); } for (const [st, m] of [[0, 78], [3, 82], [6, 85], [8, 90], [11, 85], [14, 88]]) { metales(ld, at(b + 1, st), m - 12, Q * .5, .36); pua(at(b + 1, st), m, Q * .5, .4, 0); } for (const st of [0, 4, 8, 12, 16, 19, 22, 24, 27, 30]) bombo(dr, at(b, st), .95, 200, 52, .2); reese(bs, at(b), 35, B, .5, Q); reese(bs, at(b + 1), 30, B, .5, Q / 2); redoble(cj, at, b + 2, .85, 214); }
  for (const b of [0, 2, 10, 18, 32, 40, 48]) abre(fx, at(b), b === 10 || b === 48 ? .7 : 1); for (const b of [32, 40]) redoble(cj, at, b, .8, 214); soplo(fx, at(29), B * 3, .36, 260, 8000); soplo(fx, at(16), B * 2, .26, 300, 7000); caida(fx, at(26), B * 2, .4);
  st7.duck(kicks, .55, .09); pn.duck(kicks, .25, .07); bs.duck(kicks, .55, .05).lp(4200); sb.duck(kicks, .6, .06); ld.duck(kicks, .15, .06); gt.duck(kicks, .3, .06); filtro(sf, 1.7); filtro(dr, 1.7); filtro(cj, 1.35);
  const send = new Bus(len).mix(sf, .7).mix(ld, .55).mix(st7, .5).mix(pn, .8).mix(cj, .22).mix(vx, .8).hp(280), dl = echo(new Bus(len).mix(sf, .5).mix(ld, .3).mix(pn, .4).mix(vx, .5), Q * .75, .42, .38);
  masteriza('aereo', new Bus(len).mix(sf, 1.35).mix(ld, .85).mix(st7, 1.1).mix(pn, 1.15).mix(gt, .85).mix(vx, 1.5).mix(bs, .55).mix(sb, .8).mix(cj, 1.4).mix(dr, 1.35).mix(fx, 1.2).mix(dl).mix(hall(send, 2.2, .28)), { valles: [[at(26), at(32), .6]], color: [0, .5, 0, 0, 0, 0, 0] });
}
compon({ callejero, electrico, pesado, oriental, aereo });
