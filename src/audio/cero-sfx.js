// Drift Flip · LOS SONIDOS DE CERO (DISENO.md §28.8): cada momento del duelo final tiene el suyo. Metales, coro, golpes que tiemblan y agujeros negros.
// Las muestras salen de kit.js; todo va en la tónica del tema (tonic) y aparta la música un instante (MUS.duck) para que el golpe pegue.
// X: las herramientas de audio.js, ya con el audio en marcha: { now, G, nz, tone, thump, hit, reap, tonic, crowd, uiB, revIn, PINK, MUS, cook }
const NEED = ['impacto', 'braam', 'laser', 'absorbe', 'coro', 'portal', 'gong', 'latido', 'risa', 'taiko', 'cristal', 'metal'];
const semi = n => 2 ** (n / 12);
// un color por universo: [metales, coro, campana], en semitonos. El quinto es el mundo en negativo: suena del revés
const UNI = [[0, 0, [12, 19]], [1, 1, [13, 20]], [-4, -4, [15, 20]], [3, 3, [15, 22]], [-1, -1, [11, 14]]];

export function createCeroSfx(tools) {
  let X; const go = f => function (...a) { X = tools(); return f.apply(this, a); };
  // salida directa y con cola larga: rv, cuánto se queda flotando
  const bus = (v = 1, rv = .6, ttl = 6) => { const o = X.G(v), s = X.G(rv); o.connect(X.uiB); o.connect(s); s.connect(X.revIn); X.reap(ttl, o, s); return o; };
  const braam = (o, t, n, v) => X.hit(o, t, 'braam', v, X.tonic() * 2 * semi(n));   // la tónica, dos octavas por debajo del instrumento
  const coro = (o, t, n, v) => X.hit(o, t, 'coro', v, X.tonic() * semi(n) * (X.tonic() > .8 ? .5 : 1));
  const golpe = (o, t, v = 1, r = 1) => { X.hit(o, t, 'impacto', v, r); X.thump(o, t, 120, 30, .5, .5 * v); };
  const aire = (o, t, f, f2, d, v, a = .02) => X.nz(o, t, { buf: X.PINK, f, f2, Q: 1.1, d, v, a });
  const S = {
    ceroListo() { X.cook(NEED); },   // se le ve a lo lejos: se calcula todo antes de que haga falta

    // ---- películas ----
    ceroLlega() { const t = X.now(), o = bus(1.5, .6); X.hit(o, t, 'portal', .6, .75); braam(o, t + .1, -12, .4); aire(o, t, 200, 1800, 1.6, .5, 1.2); },   // viene de frente
    ceroTitulo() { const t = X.now(), o = bus(1, .8); X.MUS.duck(.3, 1.1); golpe(o, t); braam(o, t, 0, .75); coro(o, t, 0, .5); X.hit(o, t, 'gong', .4, .9); },   // JEFE FINAL · CERO
    ceroSalta() { const t = X.now(), o = bus(.8, .5, 3); aire(o, t, 400, 3600, .7, .6, .25); X.tone(o, t, { type: 'sawtooth', f: 110, f2: 660, d: .8, v: .1, lp: 2400, a: .1 }); },
    ceroCae() { const t = X.now(), o = bus(1, .5, 4); golpe(o, t, .8, 1.15); X.hit(o, t + .03, 'laser', .5, .8); aire(o, t, 500, 5200, .8, .8); },   // cae en la barra y sale disparado
    ceroMapa() { const t = X.now(), o = bus(1.6, .7, 5); [0, 7, 12, 13, 19, 24, 25, 31].forEach((n, i) => X.tone(o, t + i * .13, { type: 'triangle', f: X.tonic() * 440 * semi(n), d: .35, v: .11 })); aire(o, t, 200, 2600, 1.5, .4, .7); X.hit(o, t, 'latido', .5, .8); },   // la barra se dibuja entera
    ceroCuenta(n) {   // 3, 2, 1: cada número pesa más; el ¡YA! lo revienta todo
      const t = X.now(), o = bus(1, n ? .4 : .8, 5); if (n) { X.hit(o, t, 'taiko', .7 + (3 - n) * .12, .8); X.hit(o, t, 'impacto', .3 + (3 - n) * .12, 1.3); braam(o, t, [0, 1, 0, -1][n], .22 + (3 - n) * .08); if (n === 1) X.hit(o, t + .1, 'absorbe', .4, 1.8); return; }
      golpe(o, t, 1); braam(o, t, 0, .6); coro(o, t, 12, .3); X.hit(o, t, 'laser', .4, .6); this.crowd(.6);
    },
    ceroPillado() { const t = X.now(), o = bus(1, .8); X.MUS.duck(.2, 1.7); golpe(o, t, 1, .8); X.hit(o, t, 'cristal', .4, .7); X.hit(o, t + .05, 'gong', .5, .7); coro(o, t + .05, 0, .35); X.tone(o, t, { type: 'sawtooth', f: 220, f2: 42, d: 1.6, v: .16, lp: 900 }); },   // le tocas y el tiempo se frena
    ceroRisa() { const t = X.now(), o = bus(1, .7, 4); X.hit(o, t + .1, 'risa', .85, .85); X.hit(o, t + .1, 'risa', .4, .6, .3); braam(o, t, -12, .25); },
    ceroDespega() { const t = X.now(), o = bus(1, .7); X.MUS.duck(.3, 1.2); golpe(o, t); aire(o, t, 300, 6000, 1.5, 1.1, .1); X.tone(o, t, { type: 'sawtooth', f: 55, f2: 880, d: 1.7, v: .16, lp: 3200, a: .05 }); X.hit(o, t, 'laser', .5, .5); },   // salta de la barra al cielo
    ceroPortal() {   // de un circuito al otro: un túnel que se abre, se dobla y te suelta
      const t = X.now(), o = bus(1, .9, 7); X.MUS.duck(.25, 1.3); X.hit(o, t, 'portal', 1, 1.2, -.35); X.hit(o, t + .06, 'portal', .7, .9, .35); golpe(o, t, .6, 1.4); coro(o, t, 1, .35);
      X.tone(o, t + .15, { f: 1500, f2: 180, d: 1.1, v: .13, a: .1 }); aire(o, t + .2, 5000, 300, 1, .6, .2);   // y cae silbando
    },
    ceroAterriza() { const t = X.now(), o = bus(1, .9, 7); X.MUS.duck(.2, 1.2); golpe(o, t, 1, .75); X.hit(o, t + .07, 'impacto', .5, 1.2); braam(o, t, 0, .7); braam(o, t + .55, 1, .6); coro(o, t, 0, .45); },   // FASE 2
    ceroLejos() { const t = X.now(), o = bus(.8, .7, 4); aire(o, t, 3800, 260, .9, .6, .03); X.hit(o, t, 'latido', .5); },
    ceroTiembla() { const t = X.now(), o = bus(1.9, .5, 5); for (let k = 0; k < 9; k++) X.tone(o, t + k * k * .024, { type: 'square', f: X.tonic() * 440 * (k % 2 ? 1.06 : 1), f2: X.tonic() * 220, d: .12, v: .05 + k * .006, lp: 1800 }); X.hit(o, t, 'absorbe', .45, .42); },   // pierde el equilibrio: alarma que se acelera
    ceroRevienta() { const t = X.now(), o = bus(1, 1, 8); X.MUS.duck(.1, 2); golpe(o, t, 1, .65); X.hit(o, t + .12, 'impacto', .8, .9); X.hit(o, t + .02, 'cristal', .7, .8); X.hit(o, t + .3, 'cristal', .4, .55, .5); X.hit(o, t, 'laser', .6, .35); X.hit(o, t + .1, 'gong', .7, .6); coro(o, t + .15, 0, .4); },   // el cero se rompe
    ceroVictoria() { const t = X.now(), o = bus(1, .8, 8), f = X.tonic(); [[0, [0, 7, 12]], [.32, [3, 10, 15]], [.64, [5, 12, 17]], [.96, [7, 11, 14, 19]], [1.44, [0, 4, 7, 12, 16, 24]]].forEach(([d, N], i) => { for (const n of N) X.hit(o, t + d, 'metal', .2, f * semi(n)); X.hit(o, t + d, 'taiko', .5, 1 + i * .05); }); golpe(o, t + 1.44, .8); X.hit(o, t + 1.44, 'oh', .4, 1); this.crowd(1); },   // acaba en mayor: la única vez en todo el duelo

    // ---- persecución ----
    universo(n = 0) {   // caes en la barra y cambia el cielo: golpe, rasgón y el color de ese universo, mientras cruza la onda (0,75 s)
      const t = X.now(), k = ((n % 5) + 5) % 5, [b, c, L] = UNI[k], o = bus(1, .75, 5); X.MUS.duck(.4, .35);
      golpe(o, t, .9, 1.1 - k * .05); X.hit(o, t, 'laser', .5, [1, .7, 1.3, .55, .85][k]); braam(o, t + .02, b, .42); coro(o, t + .05, c, .3);
      if (k === 4) X.hit(o, t + .1, 'absorbe', .55, 1.5); else { X.hit(o, t + .04, 'portal', .4, 2.1 + k * .15, k % 2 ? .4 : -.4); }
      L.forEach((q, i) => X.tone(o, t + .16 + i * .12, { type: 'triangle', f: X.tonic() * 440 * semi(q), d: .8, v: .09 }));
    },
    ceroRompe() { const t = X.now(), o = bus(.9, .6, 4); X.hit(o, t, 'cristal', .55, .9); X.tone(o, t, { type: 'sawtooth', f: 330, f2: 36, d: .9, v: .2, lp: 1500 }); aire(o, t, 3500, 200, .7, .7); },   // te caes: el universo se rompe y vuelve la ciudad
    ceroCarga(d = .45) { const t = X.now(), o = bus(1.9, .4, 3); X.MUS.duck(.25, d); X.hit(o, t, 'absorbe', 1, 1 / d); X.tone(o, t, { type: 'sawtooth', f: 60, f2: 520, d: d * 3, sweep: d, v: .1, lp: 2200, a: d }).stop(t + d + .01); },   // traga luz: todo hacia dentro y corte seco
    huye() {   // y estalla: el sonido más gordo de la persecución
      const t = X.now(), o = bus(1, 1, 7); X.MUS.duck(.15, .8); golpe(o, t, 1, .7); X.hit(o, t + .06, 'impacto', .6, 1.3); braam(o, t, 0, .6); braam(o, t, 1, .4); X.hit(o, t, 'laser', .7, .45); X.hit(o, t + .05, 'portal', .8, 1.1);
      aire(o, t + .03, 6000, 240, 1.3, 1.2); for (let k = 0; k < 6; k++) aire(o, t + .16 + k * .1, 900 + k * 420, 300, .1, .5 - k * .05, .01);   // y los aros del túnel, uno tras otro
    },
    ceroVacio() { const t = X.now(), o = bus(.9, .5, 4); X.tone(o, t, { type: 'sawtooth', f: 520, f2: 48, d: .7, v: .16, lp: 1800 }); for (let k = 0; k < 4; k++) X.thump(o, t + .1 + k * .13, 90, 50, .07, .5 - k * .09); [0, 7, 12].forEach((n, i) => X.hit(o, t + .72 + i * .09, 'metal', .3, X.tonic() * semi(n))); },   // sin turbo: tose, se apaga y los metales te mandan a por él
    ceroLatido(k = 0) { const t = X.now(); X.hit(X.uiB, t, 'latido', .3 + .45 * k, 1 + k * .2); },   // le tienes cerca
    ceroReloj(s = 9) { const t = X.now(), o = bus(1, .3, 2); X.hit(o, t, 'taiko', .4 + (10 - s) * .04, 1.5); X.tone(o, t, { type: 'square', f: X.tonic() * 440 * (s < 4 ? 2 : 1), d: .09, v: .05, lp: 2600 }); },   // últimos diez segundos
    ceroGana() { const t = X.now(), o = bus(1, .8); X.MUS.duck(.2, 1.4); golpe(o, t, .7, .8); [0, -1, -5].forEach((n, i) => braam(o, t + i * .34, n, .5)); X.hit(o, t + .5, 'risa', .7, .8); },   // se te escapa
  };
  return Object.fromEntries(Object.entries(S).map(([k, f]) => [k, go(f)]));
}
