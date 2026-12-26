// Compone y graba el tema de CERO y el del aeropuerto (DISENO.md §28): node scripts/compone-duelos.mjs [carpeta de salida] [tema]
//   cero      172 ppm, mi bemol frigio: metal industrial con coro y bocinazos de metales, y por detrás el espacio. El duelo final. Sus cortes (compases 8 y 32) los usa audio-music.js: CERO_T
//   embarque  112 ppm, sol: piano eléctrico, bajo que rebota y la llamada de megafonía hecha melodía. El aeropuerto
// Los instrumentos están en banda.mjs y sinte.mjs. Los dos acaban en compás entero: el juego los encadena. Necesita ffmpeg. Los de los otros jefes: compone-jefes.mjs.
import { rnd, hz, Bus, echo, hall, colchon, bajo, bombo, caja, plato, soplo, golpe, guia } from './sinte.mjs';
import { compon, toca, nota, b808, reese, braam, luz, reloj, buses, filtro, master, masteriza } from './banda.mjs';

function cero() {
  const { Q, B, at } = reloj(172), N = 72, len = B * N, [co, bs, sb, dr, gt, br, ld, ar, sp, tk, vx, fx] = buses(12, len), kicks = [], golpes = [];
  // in: el espacio, antes de salir · a: rompe · h: a medio tiempo, coro y bocinazos · c: segunda fase, doble bombo · v: el vacío · z: final con todo
  const sec = b => b < 8 ? 'in' : b < 24 ? 'a' : b < 32 ? 'h' : b < 48 ? 'c' : b < 56 ? 'v' : 'z';
  // mi bemol frigio: el semitono de arriba (fa bemol) es el que asusta. [bajo, coro]
  const CHD = [[27, [63, 66, 70]], [27, [63, 66, 70]], [28, [64, 68, 71]], [27, [63, 66, 70]], [23, [59, 63, 66]], [25, [61, 65, 68]], [28, [64, 68, 71]], [26, [62, 65, 69]]];
  // riff: [semicorchea, semitonos, larga] en dos compases. Púa apagada y golpes que se quedan
  const RIFF = [[0, 0, 0], [1, 0, 0], [2, 0, 0], [3, 12, 1], [6, 0, 0], [7, 0, 0], [8, 1, 1], [11, 0, 0], [12, 0, 0], [13, 0, 0], [14, 6, 1], [16, 0, 0], [17, 0, 0], [18, 0, 0], [19, 12, 1], [22, 0, 0], [23, 0, 0], [24, 13, 1], [26, 12, 1], [28, 8, 1], [30, 6, 1]];
  const M = [[0, 87, 6], [6, 88, 2], [8, 87, 4], [12, 82, 4], [16, 83, 6], [22, 85, 2], [24, 82, 8], [32, 87, 4], [36, 90, 4], [40, 88, 6], [46, 87, 2], [48, 85, 4], [52, 83, 4], [56, 86, 8]];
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
  masteriza('embarque', new Bus(len).mix(ep, 1.1).mix(ch, 1.2).mix(gt, 1.2).mix(pd).mix(vx).mix(bs, .8).mix(dr, .95).mix(dl).mix(hall(send, 2, .26)), { valles: [[at(20), at(24), .8]], lufs: -9, color: [0, 0, 0, 0, 0, -1, -1] });
}
compon({ cero, embarque });
