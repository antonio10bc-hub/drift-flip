// ---------- Drift Flip · diseño de sonido ----------
// Todo sintetizado en tiempo real con Web Audio, buscando un timbre físico (nada de pitidos chiptune); la música va aparte (src/audio-music.js).
// El coche (motor, neumáticos y barra) se sintetiza muestra a muestra en src/audio-dsp.js; aquí están la mezcla, los golpes, el ambiente
// por barrio, el sonido posicional (estéreo + distancia) y la acústica del sitio (calle, túnel…, src/acoustics.js).import { makeMusic } from './audio-music.js';
import { Ring } from './grid.js';
import { makeMusic } from './audio-music.js';
import DSP from './audio-dsp.js?raw';
const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a = 0, b = 1) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];

// timbre de motor según el escape montado en el Taller
const ENGINES = {
  doble: { vol: 0.75, knock: 0.12, gear: 0.6, cyl: 6, amp: [1, .9, .97, .92, 1, .88], tim: [1, 1, 1, 1, 1, 1], res: [[105, 40, 1], [380, 120, .55], [1350, 500, .22]], comb: 2.4, fb: .4, rough: .25, drive: 2.2, nz: .3, crackle: .5, turbo: 1, red: 7400, idle: 850 },   // 6 en línea turbo
  central: { vol: 0.68, knock: 0.15, gear: 0.8, cyl: 4, amp: [1, .93, .98, .9], tim: [1, 1, 1, 1], res: [[150, 60, 1], [620, 200, .6], [2100, 700, .3]], comb: 1.7, fb: .35, rough: .2, drive: 2.6, nz: .45, crackle: .7, turbo: .8, red: 8200, idle: 950 },   // 4 cilindros rabioso
  cuadruple: { vol: 0.65, knock: 0.1, gear: 0.3, cyl: 8, amp: [1, .62, 1, .75, .92, .58, 1, .7], tim: [1.12, .9, 1.08, .92, 1.1, .9, 1.06, .94], res: [[78, 30, 1], [290, 110, .5], [1050, 450, .2]], comb: 3.2, fb: .45, rough: .45, drive: 2.4, nz: .25, crackle: .4, turbo: 0, red: 6800, idle: 700 },   // V8 cruzado (borboteo)
  lateral: { vol: 0.6, knock: 0.12, gear: 0.5, cyl: 8, amp: [1, .85, 1, .85, 1, .85, 1, .85], tim: [1, 1, 1, 1, 1, 1, 1, 1], res: [[95, 50, 1], [480, 180, .7], [1800, 600, .35]], comb: 1.4, fb: .3, rough: .3, drive: 3.2, nz: .5, crackle: 1, turbo: 0, red: 7800, idle: 800 },   // V8 plano, tubos laterales a pelo
  zoomies: { vol: 0.62, knock: 0.14, gear: 1.2, cyl: 8, amp: [1, .55, 1, .7, .95, .5, 1, .65], tim: [1.15, .87, 1.1, .9, 1.12, .88, 1.08, .92], res: [[70, 35, 1], [260, 120, .6], [950, 500, .3]], comb: 1.1, fb: .25, rough: .55, drive: 3.6, nz: .55, crackle: 1.2, turbo: .5, red: 7000, idle: 750 },   // V8 de drag sin silencioso
  ovalado: { vol: 0.78, knock: 0.16, gear: 0.4, cyl: 4, amp: [1, .7, .95, .66], tim: [1.18, .84, 1.14, .88], res: [[120, 45, 1], [450, 150, .5], [1500, 500, .2]], comb: 2.8, fb: .42, rough: .35, drive: 2.1, nz: .3, crackle: .5, turbo: 1.1, red: 7600, idle: 850 },   // bóxer (retumbo irregular)
  rally: { vol: 0.69, knock: 0.16, gear: 1.6, cyl: 5, amp: [1, .9, .95, .88, .97], tim: [1, 1, 1, 1, 1], res: [[125, 55, 1], [520, 170, .6], [1900, 650, .3]], comb: 2, fb: .38, rough: .3, drive: 2.6, nz: .4, crackle: 1.4, turbo: 1.4, red: 7800, idle: 900 },   // 5 cilindros con antilag
};
// voces propias de cada clase (MOTOR · DE LA CLASE)
Object.assign(ENGINES, {
  v10: { vol: 0.55, knock: 0.1, gear: 0.9, cyl: 10, amp: [1, .92, .97, .9, 1, .94, .96, .9, 1, .93], tim: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], res: [[170, 70, 1], [700, 240, .6], [2600, 800, .35]], comb: 1.5, fb: .3, rough: .15, drive: 2.8, nz: .35, crackle: .8, turbo: 0, red: 9200, idle: 1000 },   // deportivo: aullido agudo
  diesel: { vol: 0.81, knock: 0.5, gear: 0.3, cyl: 8, amp: [1, .8, 1, .85, 1, .8, 1, .85], tim: [1.05, .95, 1.04, .96, 1.05, .95, 1.03, .97], res: [[60, 25, 1], [220, 90, .6], [800, 350, .25]], comb: 3.6, fb: .5, rough: .6, drive: 2, nz: .7, crackle: .2, turbo: 1.6, red: 4800, idle: 650 },   // truck: turbodiésel ronco
  clasico: { vol: 0.72, knock: 0.12, gear: 0.2, cyl: 8, amp: [1, .55, 1, .7, .95, .5, 1, .65], tim: [1.2, .84, 1.15, .88, 1.18, .85, 1.12, .9], res: [[68, 28, 1], [250, 100, .55], [900, 400, .22]], comb: 3.4, fb: .48, rough: .55, drive: 2.2, nz: .3, crackle: .9, turbo: 0, red: 5800, idle: 700 },   // V8 gordo y perezoso
  petardo: { vol: 0.92, knock: 0.3, gear: 0.2, cyl: 2, amp: [1, .6], tim: [1.3, .7], res: [[200, 80, 1], [900, 300, .7], [3200, 1000, .4]], comb: 1.2, fb: .2, rough: .8, drive: 3.5, nz: .6, crackle: 1.6, turbo: 0, red: 9500, idle: 1200 },   // rarezas: bicilíndrico de juguete
});
const CLASS_VOICE = { deportivo: 'v10', truck: 'diesel', clasico: 'clasico', rarezas: 'petardo' };
const HONK_CLS = { x: { f: [415, 525], w: 'sawtooth', bp: 480, d: .3 }, deportivo: { f: [560, 700], w: 'square', bp: 640, d: .22 }, truck: { f: [150, 190, 226], w: 'sawtooth', bp: 260, d: .6 }, clasico: { f: [330, 415], w: 'triangle', bp: 380, d: .45 }, rarezas: { f: [780, 1040], w: 'square', bp: 900, d: .14 } };
const CLASS_HORN = { deportivo: 'doble', truck: 'barco', clasico: 'cucaracha', rarezas: 'pato' };
// rarezas y coches de calle: cada uno (CUERPO) con su motor y su claxon
const VEH_VOICE = { bus: 'diesel', perrito: 'petardo', limusina: 'clasico', tanque: 'diesel', tren: 'diesel', anfibio: 'rally', nave: 'v10', bomberos: 'diesel', dragon: 'clasico', submarino: 'diesel', helados: 'petardo', tuktuk: 'petardo', dino: 'rally', carrito: 'v10', sofa: 'clasico', banera: 'petardo', berlinetta: 'v10', biturbo: 'rally', gtazul: 'rally', pato: 'petardo', zapatilla: 'petardo', piano: 'v10', pirata: 'diesel', calabaza: 'clasico',
  cinque: 'petardo', micro: 'petardo', escarabajo: 'petardo', kombi: 'petardo', cuatrolatas: 'petardo', utilitario: 'doble', berlina: 'doble', hatch: 'doble', familiar: 'doble', suv: 'diesel', mono: 'diesel', furgon: 'diesel', taxi: 'diesel' };   // y los de calle: los V8 se quedan para los antiguos
const VEH_HORN = { bus: 'doble', perrito: 'pato', limusina: 'melodia', tanque: 'barco', tren: 'barco', anfibio: 'bocinita', nave: 'triple', bomberos: 'triple', dragon: 'melodia', submarino: 'barco', helados: 'melodia', tuktuk: 'bocinita', dino: 'barco', carrito: 'triple', sofa: 'cucaracha', banera: 'pato', berlinetta: 'doble', biturbo: 'doble', gtazul: 'doble', pato: 'pato', zapatilla: 'bocinita', piano: 'melodia', pirata: 'barco', calabaza: 'melodia',
  cinque: 'bocinita', micro: 'bocinita', cuatrolatas: 'bocinita', utilitario: 'doble', berlina: 'doble', hatch: 'doble', familiar: 'doble', suv: 'doble', mono: 'doble', furgon: 'doble', taxi: 'doble' };
const vehOf = c => c && (c.clase === 'rarezas' || c.clase === 'clasico') ? c.cuerpo : null;
const GEARS = [500, 300, 212, 162, 130, 105, 87];   // rpm por m/s en cada marcha
// paisaje sonoro de los circuitos (race:id) y del aeropuerto (air:zona): peso de cada capa de ambiente y sucesos al azar (ev)
const AMB_MAP = {
  'race:costa': { sea: .55, city: .05, wind: .1, ev: 'puerto' }, 'race:tokio': { city: .25, ev: 'centro' }, 'race:sabana': { wind: .25, leaves: .12, ev: 'parque' },
  'race:rio': { city: .15, sea: .25, leaves: .1, ev: 'parque' }, 'race:capadocia': { wind: .3, ev: 'monte' }, 'race:yucatan': { leaves: .3, ev: 'parque' },
  'race:sidney': { sea: .45, city: .1, ev: 'puerto' }, 'race:alpes': { wind: .5, ev: 'monte' }, 'race:muralla': { wind: .35, leaves: .05, ev: 'monte' },
  'air:runway': { jet: .6, wind: .15, ev: 'aero' }, 'air:pistas': { jet: .45, wind: .1, ev: 'aero' }, 'air:terminal': { jet: .18, city: .12, ev: 'aero' },
  'air:hoteles': { city: .24, wind: .05, ev: 'centro' }, 'air:mercado': { city: .22, leaves: .06, ev: 'centro' },
  'air:nudo': { city: .2, jet: .1, wind: .06, ev: 'centro' }, 'air:llegadas': { jet: .2, city: .15, ev: 'aero' }, 'air:hangares': { jet: .2, ind: .1, ev: 'taller' }, 'air:carga': { jet: .2, ind: .14, ev: 'muelle' },
}, AMB_DEF = { city: .08, wind: .1, ev: 'none' };


export function makeAudio() {
  const MUS_VOL = .45, ENG_VOL = .145, TIRE_VOL = .34, GRIND_VOL = .38; let sceneRv, ac = null, muted = true, VOL = { gen: 1, eng: 1, sfx: 1, amb: 1, mus: 1 }, engV, fxV, ambV, recDst = null, lim, master, comp, world, play, sceneB, sfxB, carIn, carG, carPan, ambB, musB, uiB, revIn, revG, rev, revSmall;
  let mode = 'play';   // 'play' (jugando) · 'pause' (mapa, ajustes, foto) · 'menu' (selector y pantalla de inicio): decide qué se oye
  let WHITE, PINK, BROWN, ready = null, tireNode = null, grindNode = null, revT, tunS, cityS, engNode = null, engLP, engG, engProf = ENGINES.doble, engKey = 'doble';
  const MUS = makeMusic();
  const L = { x: 0, y: 0, z: 0, fx: 0, fz: 1 }, CAR = { x: 0, y: 0, z: 0, d: 8, pd: 8, dop: 1 };
  const st = { calm: 0, sh: 0, rpm: 900, gear: 0, cut: 0, load: 0, thrP: false, tp: 0, pops: 0, lim: 0, drift: 0, ring: 0 };
  let slowK = 1, inGarage = false; const LOOP = {};   // capas continuas
  const AREC = new Ring(), AEV = new Ring(); let replay = false, rpT = -1, rpI = 0, rpJ = 0, splashUntil = 0;
  const A = { get muted() { return muted; }, get ctx() { return ac; } };

  // ---- utilidades ----
  function noiseBuf(kind, secs = 3) {
    const n = ac.sampleRate * secs | 0, b = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c); let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, br = 0;
      for (let i = 0; i < n; i++) {
        const w = Math.random() * 2 - 1;
        if (kind === 'w') d[i] = w * .5;
        else if (kind === 'p') { b0 = .99886 * b0 + w * .0555179; b1 = .99332 * b1 + w * .0750759; b2 = .969 * b2 + w * .153852; b3 = .8665 * b3 + w * .3104856; b4 = .55 * b4 + w * .5329522; b5 = -.7616 * b5 - w * .016898; d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * .5362) * .11; b6 = w * .115926; }
        else { br = (br + .02 * w) / 1.02; d[i] = br * 3.2; }
      }
    }
    return b;
  }
  function impulse(secs, rt, { dark = .5, gap = 0, taps = 6, tapMax = .09 } = {}) {   // respuesta de sala sintética: ecos de fachada + cola que se apaga antes en agudos (como el aire y el hormigón)
    const sr = ac.sampleRate, n = sr * secs | 0, b = ac.createBuffer(2, n, sr); let e = 0;
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c); let lp = 0, lp2 = 0;
      for (let i = gap * sr | 0; i < n; i++) { const t = i / sr, k = clamp(1 - dark * (.35 + t / secs * 1.1), .035, 1); lp += (Math.random() * 2 - 1 - lp) * k; lp2 += (lp - lp2) * Math.min(1, k * 1.6); d[i] = lp2 * Math.pow(10, -3 * t / rt) * Math.min(1, (i - gap * sr) / (.004 * sr)) * (1 - i / n); }
      for (let k = 0; k < taps; k++) { const i = (rnd(.011, tapMax) * sr) | 0; for (let j = 0; j < 24 && i + j < n; j++) d[i + j] += rnd(-.5, .5) * (1 - j / 24); }
      for (let i = 0; i < n; i++) e += d[i] * d[i];
    }
    const g = 1 / Math.sqrt(e / 2); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] *= g; }   // misma energía en todas las salas
    return b;
  }
  const now = () => ac.currentTime;
  const G = (v = 1) => { const g = ac.createGain(); g.gain.value = v; return g; };
  const F = (type, f, Q = .7) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = Q; return b; };
  const chain = (...n) => { for (let i = 0; i < n.length - 1; i++) n[i].connect(n[i + 1]); return n[n.length - 1]; };
  const ramp = (p, v, tc = .05) => { const t = now(); if (p._v !== undefined && Math.abs(p._v - v) < 1e-4 && t - p._vt < .5) return; p._v = v; p._vt = t; p.setTargetAtTime(v, t, tc); };   // no reprograma si el valor no cambia
  // limpieza de nodos intermedios temporales (out, filtros, waveshapers, envíos a reverb): evita acumular nodos zombis en el grafo
  const REAP = []; let reapTimer = 0;
  function flushReap() {
    reapTimer = 0; if (!ac || !REAP.length) return;
    const t = now();
    for (let i = REAP.length - 1; i >= 0; i--) {
      if (REAP[i][0] <= t) { for (const n of REAP[i][1]) try { n.disconnect(); } catch {} REAP[i] = REAP[REAP.length - 1]; REAP.pop(); }
    }
    if (REAP.length && !reapTimer) reapTimer = setTimeout(flushReap, 1500);
  }
  function reap(dur, ...nodes) {
    if (!ac) return;
    REAP.push([now() + dur + .25, nodes]);
    if (!reapTimer) reapTimer = setTimeout(flushReap, 1500);
  }
  function src(buf, loop = true, rate = 1) { const s = ac.createBufferSource(); s.buffer = buf; s.loop = loop; s.playbackRate.value = rate; s.start(0, Math.random() * buf.duration); return s; }

  // posición de una fuente respecto al oyente (cámara): ganancia por distancia y panorama
  function place(x, y, z, ref = 12) {
    const dx = x - L.x, dy = y - L.y, dz = z - L.z, d = Math.hypot(dx, dy, dz) + .001;
    const g = 1 / (1 + Math.max(0, d - ref) / ref), pan = clamp((dx * -L.fz + dz * L.fx) / d, -1, 1) * clamp(d / 6, 0, .85);
    return { g, pan, d, far: clamp(d / 120, 0, 1) };
  }
  // salida de un sonido puntual: 'car' (va con el coche), [x,y,z] (en el mundo) o null (no posicional)
  function out(at, vol = 1, rv = .2, ttl = 2.6) {
    const g = G(vol);
    if (at === 'car') { g.connect(carIn); reap(ttl, g); return g; }
    if (Array.isArray(at)) {
      const q = place(at[0], at[1], at[2], at[3] || 12); if (q.g < .015) { g.gain.value = 0; }
      g.gain.value *= q.g; const p = ac.createStereoPanner(); p.pan.value = q.pan;
      const lp = F('lowpass', 18000 - q.far * 15000);   // de lejos se pierde el brillo
      chain(g, lp, p, sceneB); const s = G(rv + q.far * .5); p.connect(s); s.connect(sceneRv); reap(ttl, g, lp, p, s); return g;
    }
    g.connect(sfxB); if (rv) { const s = G(rv); g.connect(s); s.connect(revIn); reap(ttl, g, s); } else reap(ttl, g); return g;
  }
  // primitivas de síntesis
  function nz(dst, t, o) {   // ráfaga de ruido filtrado con envolvente
    const s = ac.createBufferSource(); s.buffer = o.buf || WHITE; s.playbackRate.value = o.rate || 1;
    const f = F(o.type || 'bandpass', o.f || 1000, o.Q || .8), g = G(0);
    if (o.f2) f.frequency.setValueAtTime(o.f, t), f.frequency.exponentialRampToValueAtTime(o.f2, t + (o.sweep || o.d));
    const a = o.a || .002; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.v, t + a); g.gain.setTargetAtTime(0, t + a + (o.h || 0), o.d / 4);
    chain(s, f, g, dst); s.loop = true; s.onended = () => { s.disconnect(); f.disconnect(); g.disconnect(); }; s.start(t, Math.random() * 2); s.stop(t + a + (o.h || 0) + o.d * 1.6 + .05); return g;
  }
  function tone(dst, t, o) {   // oscilador con barrido y envolvente
    const s = ac.createOscillator(); s.type = o.type || 'sine'; s.frequency.setValueAtTime(o.f, t); if (o.f2) s.frequency.exponentialRampToValueAtTime(o.f2, t + (o.sweep || o.d));
    if (o.det) s.detune.value = o.det;
    const g = G(0), a = o.a || .003; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.v, t + a); g.gain.setTargetAtTime(0, t + a + (o.h || 0), o.d / 4);
    let n = s; if (o.lp) { n = F('lowpass', o.lp, .7); s.connect(n); }
    chain(n, g, dst); s.onended = () => { s.disconnect(); if (n !== s) n.disconnect(); g.disconnect(); }; s.start(t); s.stop(t + a + (o.h || 0) + o.d * 1.6 + .05); return s;
  }
  function modal(dst, t, modes, v, damp = 1) {   // golpe metálico: suma de modos inarmónicos que decaen a su ritmo
    for (const [f, d, a] of modes) tone(dst, t, { f: f * rnd(.985, 1.015), d: d * damp, v: v * a, a: .001 });
    nz(dst, t, { type: 'highpass', f: 2500, d: .03, v: v * .5 });   // transitorio del impacto
  }
  function thump(dst, t, f0, f1, d, v) {   // golpe grave: cuerpo + nudillo en medios, para que también se note en altavoces de portátil y móvil
    tone(dst, t, { f: f0, f2: f1, d, v: v * .72, a: .002 }); tone(dst, t, { type: 'triangle', f: f0 * 3.1, f2: f1 * 2.2, d: d * .45, v: v * .3, a: .001 });
    nz(dst, t, { buf: PINK, f: 420 + f0 * 4, Q: .7, d: Math.min(.09, d * .4), v: v * .55, a: .001 });
  }
  // acorde de sierra con filtro que se cierra, en el tono del tema que suena: la firma de premios y trucos (nada de campanitas)
  function stab(t, semis, { d = .5, v = .1, cut = 2600, gap = 0, rv = .35 } = {}) {
    const f = F('lowpass', cut, 1.1), w = sat(2), s = G(rv); f.frequency.setValueAtTime(cut, t); f.frequency.setTargetAtTime(380, t + .03 + gap * semis.length, d * .4); chain(f, w, uiB); chain(w, s, revIn); reap(d * 2 + gap * semis.length + 1, f, w, s);
    semis.forEach((n, i) => { const fr = MUS.root * Math.pow(2, n / 12); for (const dt of [-7, 7]) tone(f, t + i * gap, { type: 'sawtooth', f: fr, det: dt, d, v, a: .004, h: d * .25 }); });
  }
  const CURVES = {}, sat = (k = 2) => { const w = ac.createWaveShaper(); w.curve = CURVES[k] || (CURVES[k] = (() => { const n = 1024, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(x * k) / Math.tanh(k); } return c; })()); return w; };   // curva calculada una vez por dureza

  // ---- grafo ----
  function build() {
    WHITE = noiseBuf('w'); PINK = noiseBuf('p'); BROWN = noiseBuf('b');
    master = G(muted ? 0 : .9 * VOL.gen); comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .18;
    lim = ac.createDynamicsCompressor(); lim.threshold.value = -2; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .08;
    chain(comp, lim, master, ac.destination);
    world = F('lowpass', 20000, .5); play = G(1); chain(world, play, comp);   // filtro del mundo (repetición, agua, Taller, pausa) · play: el juego entero (0 en el menú)
    fxV = G(1); fxV.connect(world); ambV = G(1); ambV.connect(world);
    sfxB = G(1); sfxB.connect(fxV); sceneB = G(1); sceneB.connect(sfxB); ambB = G(.8); ambB.connect(ambV); musB = G(MUS_VOL); musB.connect(comp); uiB = G(.7); uiB.connect(comp);
    // salas: calle (ecos de fachadas) y túnel (cola densa); el sitio decide cuánto va a cada una (A.update)
    const conv = b => { const c = ac.createConvolver(); c.normalize = false; c.buffer = b; return c; };
    rev = conv(impulse(2.2, 1.7, { dark: .62, gap: .01, taps: 7, tapMax: .13 })); revIn = G(1); revG = G(.4); chain(revIn, rev, revG, world); sceneRv = G(1); sceneRv.connect(revIn);
    revT = G(0); chain(revT, conv(impulse(1.9, 1.5, { dark: .4, taps: 12, tapMax: .05 })), G(.5), world);
    carIn = G(1); carG = G(1); carPan = ac.createStereoPanner(); const cfx = G(1); chain(carIn, cfx, carG, carPan, world); engV = G(1); engV.connect(carG); A._cfx = cfx; cityS = G(.1); chain(carPan, cityS, revIn); tunS = G(0); chain(carPan, tunS, revT);

    // motor, neumáticos y barra: worklets (si no los hay, el motor usa una onda periódica de reserva y lo demás calla)
    engLP = F('lowpass', 9000, .5); engG = G(0); chain(engLP, engG, engV);
    const blob = URL.createObjectURL(new Blob([DSP], { type: 'application/javascript' }));
    const wk = name => new AudioWorkletNode(ac, name, { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2] });
    ready = (ac.audioWorklet ? ac.audioWorklet.addModule(blob) : Promise.reject()).then(() => {
      engNode = wk('df-engine'); engNode.connect(engLP); setEngine(engKey);
      tireNode = wk('df-tire'); chain(tireNode, G(TIRE_VOL), carIn); grindNode = wk('df-grind'); chain(grindNode, G(GRIND_VOL), carIn);
    }).catch(() => {
      const o = ac.createOscillator(), re = new Float32Array(24), im = new Float32Array(24); for (let k = 1; k < 24; k++) im[k] = (k % 2 ? 1 : .6) / Math.pow(k, .9);
      o.setPeriodicWave(ac.createPeriodicWave(re, im)); o.connect(engLP); o.start(); engNode = { fallback: o, parameters: { get: k => k === 'rpm' ? { setTargetAtTime: (v, t, c) => o.frequency.setTargetAtTime(v / 60 * engProf.cyl / 2, t, c) } : { setTargetAtTime() {} } } };
    }).finally(() => URL.revokeObjectURL(blob));
    // silbido del turbo (aire, no un pitido) y soplador de la marcha
    const L2 = (name, s, ...n) => { const g = G(0); chain(s, ...n, g); LOOP[name] = g; return g; };
    LOOP.whistF = F('bandpass', 4000, 9); L2('whist', src(WHITE), LOOP.whistF).connect(engV);
    LOOP.gearO = ac.createOscillator(); LOOP.gearO.type = 'triangle'; LOOP.gearO.frequency.value = 300; LOOP.gearO.start(); L2('gear', LOOP.gearO, F('lowpass', 2600)).connect(engV);
    L2('burn', src(PINK), F('bandpass', 620, .6)).connect(carIn);   // llama del turbo mientras empuja
    // wallride: hueco del hormigón (la goma la pone el neumático)
    LOOP.wallF = F('bandpass', 170, 1.1); L2('wall', src(BROWN), LOOP.wallF).connect(carIn);
    // viento (oyente) y remolino al girar en el aire
    LOOP.windF = F('bandpass', 500, .5); L2('wind', src(PINK), LOOP.windF).connect(sfxB);
    LOOP.whooshF = F('bandpass', 600, 1.6); L2('whoosh', src(PINK), LOOP.whooshF).connect(carIn);
    // ---- ambiente por barrio ----
    LOOP.cityF = F('lowpass', 220, .6); L2('city', src(BROWN), LOOP.cityF).connect(ambB); chain(src(PINK), F('bandpass', 640, .5), G(.16), LOOP.city);   // tráfico lejano: grave + rumor en medios
    LOOP.leafF = F('bandpass', 1100, .5); L2('leaves', src(PINK), LOOP.leafF).connect(ambB);
    { const g = G(0); for (const [f, a] of [[50, 1], [100, .6], [150, .35], [250, .12]]) { const o = ac.createOscillator(); o.frequency.value = f; const ga = G(a); chain(o, ga, g); o.start(); } const n = src(BROWN), nf = F('lowpass', 160), ng = G(.8); chain(n, nf, ng, g); g.connect(ambB); LOOP.ind = g; }
    { const g = G(0), w = src(BROWN), wf = F('lowpass', 520, .5), f2 = src(PINK), ff = F('highpass', 2200, .5), fg = G(.35); chain(w, wf, g); chain(f2, ff, fg, g); g.connect(ambB); LOOP.sea = g; }
    { const g = G(0), s = src(WHITE), f = F('highpass', 1500, .4), f2 = LOOP.rainF = F('lowpass', 9000, .5), d = src(PINK), df = F('bandpass', 1300, .8), dg = G(.5); chain(s, f, f2, g); chain(d, df, dg, g); g.connect(ambB); LOOP.rain = g; }   // lluvia: siseo + repiqueteo sobre el asfalto
    { const g = G(0), w = src(BROWN), wf = F('lowpass', 260, .6), o = ac.createOscillator(), og = G(.035), o2 = ac.createOscillator(), og2 = G(.02); o.frequency.value = 3150; o2.frequency.value = 4710; chain(w, wf, g); chain(o, og, g); chain(o2, og2, g); o.start(); o2.start(); g.connect(ambB); LOOP.jet = g; LOOP.jetO = o; }   // aeropuerto: turbinas al ralentí a lo lejos
    LOOP.alt = (() => { const g = G(0), s = src(PINK), f = F('bandpass', 280, .7); chain(s, f, g, ambB); LOOP.altF = f; return g; })();
    // muro holográfico: zumbido eléctrico con batido
    { const g = G(0), o1 = ac.createOscillator(), o2 = ac.createOscillator(), bp = F('bandpass', 900, 3), lp = F('lowpass', 2600); o1.type = 'sawtooth'; o2.type = 'sawtooth'; o1.frequency.value = 100; o2.frequency.value = 100.7; o1.connect(bp); o2.connect(bp); const sub = ac.createOscillator(); sub.frequency.value = 50; const sg = G(.5); chain(sub, sg, g); o1.start(); o2.start(); sub.start(); chain(bp, lp, g); LOOP.holoP = ac.createStereoPanner(); chain(g, LOOP.holoP, sfxB); LOOP.holo = g; }
    // emisores del mundo con voz propia (tráfico, grúa, jefe)
    EM.init();
    MUS.init({ ac, out: musB, G, F, chain, ramp, now });
  }

  // ---- emisores posicionales continuos ----
  const EM = {
    v: [],
    init() {
      const mk = kind => { const g = G(0), p = ac.createStereoPanner(), lp = F('lowpass', 8000); chain(g, lp, p, sfxB); const r = G(.15); p.connect(r); r.connect(revIn); return { kind, g, p, lp, x: 0, y: 0, z: 0, used: false, id: -1 }; };
      for (let i = 0; i < 3; i++) {   // coches del tráfico: diésel al ralentí que sube con la velocidad
        const e = mk('traffic'); e.o = ac.createOscillator(); e.o.type = 'sawtooth'; e.o.frequency.value = 38; e.o2 = ac.createOscillator(); e.o2.type = 'sawtooth'; e.o2.frequency.value = 19; e.o2.detune.value = 9; e.o2.start(); const f = F('lowpass', 260, 1.2), ws = sat(2), n = src(BROWN), nf = F('bandpass', 180, 2), ng = G(.6);
        chain(e.o, ws, f, e.g); chain(e.o2, G(.7), ws); chain(n, nf, ng, e.g); e.o.start(); e.f = f; this.v.push(e);
      }
      { const e = mk('crane'); for (const [f, a] of [[50, .5], [100, .35], [150, .25], [300, .08]]) { const o = ac.createOscillator(); o.type = f === 100 ? 'square' : 'sine'; o.frequency.value = f; const ga = G(a * (f === 100 ? .15 : 1)); chain(o, ga, e.g); o.start(); } e.motor = (() => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 90; const f = F('bandpass', 400, 2), g = G(0); chain(o, f, g, e.g); o.start(); return { o, g }; })(); this.v.push(e); this.crane = e; }
      { const e = mk('boss'); const s = src(PINK), f1 = F('bandpass', 320, 5), f2 = F('bandpass', 760, 6), br = G(0); s.connect(f1); s.connect(f2); f1.connect(br); f2.connect(br); br.connect(e.g); e.breath = br;
        const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 42; const of = F('lowpass', 180, 3), og = G(.35); chain(o, of, og, e.g); o.start(); e.growl = o; this.v.push(e); this.boss = e; }
      { const e = mk('ring'); for (const f of [220, 330.7, 441.3, 662]) { const o = ac.createOscillator(); o.frequency.value = f; const g = G(.12 / (f / 220)); chain(o, g, e.g); o.start(); } this.v.push(e); this.ring = e; }
      { const e = mk('apex'); const o1 = ac.createOscillator(), o2 = ac.createOscillator(), g1 = G(.55), g2 = G(.32), f = F('lowpass', 380, 1.8);
        o1.type = 'sine'; o1.frequency.value = 92; o2.type = 'triangle'; o2.frequency.value = 138;
        o1.connect(g1); g1.connect(f); o2.connect(g2); g2.connect(f); f.connect(e.g);
        o1.start(); o2.start(); e.o1 = o1; e.o2 = o2; e.f = f; this.v.push(e); this.apex = e; }
    },
    set(e, x, y, z, vol, ref = 14) { const q = place(x, y, z, ref); ramp(e.g.gain, vol * q.g, .08); ramp(e.p.pan, q.pan, .08); ramp(e.lp.frequency, 16000 - q.far * 14000, .1); e.used = true; },
  };

  // ---- sonidos puntuales: cada acción tiene su firma ----
  const SFX = {
    // ---- coche ----
    start(at) { const t = now(); for (let k = 0; k < 5; k++) nz(carIn, t + k * .11, { buf: BROWN, type: 'bandpass', f: 220, Q: 2, d: .09, v: .85 }); thump(carIn, t + .58, 90, 45, .3, .4); st.rpm = 2600; st.load = 1; },   // motor de arranque y arranca
    jump() { const t = now(); thump(carIn, t, 110, 55, .12, .45); nz(carIn, t, { buf: PINK, f: 500, f2: 1600, Q: .9, d: .25, v: .25, a: .02 }); modal(carIn, t + .02, [[420, .08, .3], [910, .06, .2]], .25); },   // suspensión que se descarga + aire
    land(k = .4) { const t = now(); thump(carIn, t, 85 + k * 30, 32, .3 + k * .25, .5 + k * .7); nz(carIn, t, { buf: BROWN, type: 'lowpass', f: 900, d: .25, v: .4 + k }); modal(carIn, t + .01, [[310, .12, .4], [760, .09, .3], [1540, .05, .2]], .2 + k * .3); nz(carIn, t + .02, { type: 'bandpass', f: 2600, Q: .5, d: .12, v: .12 * k }); if (k > .35) nz(carIn, t + .04, { f: 1100, Q: 7, d: .12, v: .25 * k, h: .04 }); },   // golpe de chasis + muelles + gravilla + chirrido de goma
    badLand() { const t = now(); this.crash(1); for (let i = 0; i < 9; i++) tone(carIn, t + .05 + Math.random() * .25, { f: rnd(2800, 6500), d: rnd(.05, .15), v: .12 }); nz(carIn, t + .05, { f: 1600, Q: 1, d: .6, v: .35, h: .3 }); },   // chapa + cristales + arrastre
    slam() { const t = now(); thump(carIn, t, 70, 24, .9, 1.4); nz(carIn, t, { buf: BROWN, type: 'lowpass', f: 600, d: .8, v: 1.2 }); modal(carIn, t, [[180, .4, .5], [455, .3, .3], [1020, .2, .2]], .5); const s = G(1); nz(s, t, { buf: PINK, type: 'lowpass', f: 400, d: 1.4, v: .8 }); s.connect(revIn); reap(2.5, s); },   // salida del Taller: caída en picado
    crash(k = .6) { const t = now(); const d = G(1), w = sat(4); chain(d, w, carIn); thump(d, t, 95, 30, .35, .7 * k + .2); nz(d, t, { buf: BROWN, type: 'lowpass', f: 1200, f2: 200, d: .35, v: .9 * k + .2 }); modal(d, t, [[237, .35, .5], [612, .25, .45], [1123, .18, .35], [2310, .12, .2], [3770, .08, .15]], .35 * k + .1); nz(d, t + .01, { f: 3000, Q: .6, d: .2, v: .25 * k }); reap(1.0, d, w); },   // golpe seco: cuerpo + chapa abollada
    trick(kind) {   // despegue de truco: tirón de suspensión + barrido de aire según el eje
      const t = now(), f = { roll: [700, 1900], pitch: [400, 1200], yaw: [900, 2600], cork: [500, 2200] }[kind] || [600, 1800];
      nz(carIn, t, { buf: PINK, f: f[0], f2: f[1], Q: 1.2, d: .35, v: .35, a: .03 }); thump(carIn, t, 90, 50, .1, .3);
    },
    trickAir() { const t = now(); nz(carIn, t, { buf: PINK, f: 800, f2: 2400, Q: 1.4, d: .3, v: .3, a: .04 }); },
    trickDone(n) {   // truco completado: chasquido de aire + quinta que sube por la escala con el multiplicador
      const t = now(), k = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24][clamp(n | 0, 0, 10)];
      nz(carIn, t, { buf: PINK, f: 3000, f2: 700, Q: .8, d: .18, v: .3 }); stab(t, [k, k + 7], { d: .22, v: .1, cut: 1500 + n * 260, rv: .3 });
    },
    spin(n) { const t = now(); nz(carIn, t, { buf: PINK, f: 2400, f2: 500, Q: 1, d: .35, v: .25 }); this.trickDone(n); },
    clean() { const t = now(); stab(t, [12, 15, 19], { d: .3, v: .06, cut: 3600, gap: .035 }); nz(uiB, t, { f: 6000, type: 'highpass', d: .16, v: .08 }); },   // limpio: tres notas rápidas
    bank(total, rec) {   // cobrar: barrido + golpe grave + acorde metálico que crece con los puntos
      const t = now(), k = clamp(Math.log10(Math.max(total, 10)) / 4, .2, 1), s = G(.5); s.connect(revIn); reap(3.6, s);
      nz(uiB, t, { buf: PINK, f: 400, f2: 5000, Q: .8, d: .22 + k * .2, v: .2, a: .015 }); thump(uiB, t + .02, 130, 45, .35, .45 * k + .2);
      stab(t + .03, rec ? [-12, 0, 7, 12, 15, 19] : [0, 7, 12].slice(0, 1 + Math.round(k * 2)), { d: .45 + k * .5, v: .09, cut: 1400 + k * 2600 });
      if (rec) { nz(s, t + .1, { type: 'highpass', f: 5000, d: 1.4, v: .2, a: .15 }); MUS.duck(.5, 1); }   // brillo de récord (la música se aparta)
    },
    cityUp(k) {   // la ciudad sube un escalón con el combo (×3, ×5, ×10): interruptor y acorde cada vez más ancho
      const t = now(); thump(uiB, t, 90 + k * 20, 40, .3, .25 + k * .12); nz(uiB, t, { buf: PINK, f: 500, f2: 2500 + k * 1500, Q: .8, d: .3 + k * .15, v: .1 + k * .03, a: .02 });
      stab(t + .04, [[0, 7], [0, 7, 12], [-12, 0, 7, 12, 19]][k - 1], { d: .4 + k * .3, v: .07, cut: 1500 + k * 900, gap: .04 });
    },
    cityOff() { const t = now(); thump(uiB, t, 80, 26, .5, .6); MUS.duck(.25, .8); },   // apagón: golpe sordo y la música se hunde un momento
    lose() { const t = now(); tone(uiB, t, { type: 'sawtooth', f: MUS.root * 1.5, f2: MUS.root * .45, d: .5, v: .16, lp: 900 }); tone(uiB, t + .04, { type: 'sawtooth', f: MUS.root * 1.78, f2: MUS.root * .53, d: .45, v: .1, lp: 700 }); nz(uiB, t, { buf: PINK, type: 'lowpass', f: 1800, f2: 150, d: .5, v: .25 }); },   // se desinfla
    // ---- barra ----
    grindOn(mat, axle) {   // enganche: golpe metálico (o de cable) + chispa
      const t = now();
      if (mat === 1) { modal(carIn, t, [[96, .9, .6], [192.5, .7, .4], [289, .5, .3], [1210, .2, .15]], .55); thump(carIn, t, 70, 40, .15, .5); }
      else if (mat === 3) { modal(carIn, t, [[180, .25, .7], [430, .2, .5], [960, .12, .3]], .6); thump(carIn, t, 80, 40, .15, .6); }
      else modal(carIn, t, [[523 * (axle ? 1.2 : 1), .5, .5], [1187, .35, .45], [2210, .25, .35], [3517, .15, .25], [5600, .08, .15]], .6);
      nz(carIn, t, { type: 'highpass', f: 4000, d: .25, v: .35 }); thump(carIn, t, 120, 45, .12, .45);
    },
    grindOff() { const t = now(); modal(carIn, t, [[700, .12, .3], [1650, .08, .2]], .35); nz(carIn, t, { buf: PINK, f: 700, f2: 1500, d: .2, v: .2 }); },
    grindFall() { const t = now(); this.crash(.7); nz(carIn, t, { f: 3200, f2: 1400, Q: 4, d: .45, v: .35, h: .1 }); },   // raspa y se cae
    railBoost() { const t = now(); this.turbo(1); modal(carIn, t, [[660, .4, .4], [1480, .3, .3]], .4); },
    sky() { const t = now(); const s = G(1); s.connect(revIn); reap(4.5, s); nz(s, t, { buf: PINK, f: 300, f2: 3000, d: 1.6, v: 1.6, a: .4 }); nz(carIn, t, { buf: PINK, f: 300, f2: 2500, d: 1, v: .8, a: .2 }); for (const f of [440, 660, 990]) { tone(s, t + .1, { f, d: 2.2, v: .12, a: .5 }); tone(uiB, t + .1, { f, d: 1.6, v: .05, a: .4 }); } },   // barra infinita: el cielo se abre
    // ---- carrera: rebufo, lianas, salto de pared, medallas ----
    draftGo() { const t = now(); nz(carIn, t, { buf: PINK, f: 250, f2: 4200, Q: .7, d: .7, v: 1.1, a: .05 }); thump(carIn, t + .05, 60, 30, .5, .8); const s = G(.6); nz(s, t, { buf: PINK, type: 'highpass', f: 1800, d: 1.2, v: .6, a: .1 }); s.connect(revIn); reap(2.4, s); },   // reventón de aire al salir de la estela
    liana() { const t = now(); nz(carIn, t, { buf: PINK, f: 500, f2: 2600, Q: 1.4, d: .45, v: .6, a: .03 }); for (let i = 0; i < 7; i++) nz(carIn, t + .05 + i * rnd(.03, .07), { buf: PINK, type: 'highpass', f: rnd(2000, 4500), d: .06, v: .3 }); modal(carIn, t, [[190, .3, .5], [380, .2, .3]], .3); },   // latigazo de la liana y hojas
    wallKick() { const t = now(); modal(carIn, t, [[520, .2, .5], [1240, .12, .3]], .45); nz(carIn, t, { buf: BROWN, type: 'lowpass', f: 1400, d: .3, v: .8 }); nz(carIn, t, { buf: PINK, f: 800, f2: 3500, Q: 1, d: .4, v: .4, a: .02 }); },   // patada contra la pared
    medal(k) { const t = now(), s = G(.4); s.connect(revIn); reap(2.6, s); MUS.duck(.4, 1.6); stab(t, [[0, 7, 12, 15, 19, 24], [0, 7, 12, 15], [0, 7, 10]][k - 1] || [0], { d: 1, v: .11, cut: 4200 - k * 700, gap: .085, rv: .5 }); thump(uiB, t, 120, 42, .4, .5); nz(s, t + .1, { type: 'highpass', f: 5000, d: 1.2, v: .2, a: .2 }); this.crowd(1.2 - k * .2); },   // fanfarria (más corta cuanto peor la medalla) y el público
    count(n) {   // semáforo de salida: pitido seco y grave por número, agudo y largo al ¡YA!
      const t = now(), f = n ? 440 : 880, s = G(.25); s.connect(revIn); reap(1.6, s);
      for (const [m, v] of [[1, .12], [2, .05], [3, .02]]) tone(uiB, t, { type: m === 1 ? 'square' : 'sine', f: f * m, d: n ? .18 : .5, h: n ? .12 : .3, v, lp: 2600, a: .004 });
      if (!n) { thump(uiB, t, 110, 38, .5, .7); nz(s, t, { buf: PINK, f: 600, f2: 3500, Q: .7, d: .8, v: .6 }); this.crowd(.8); }
    },
    finalLap() { const t = now(), s = G(.5); s.connect(revIn); reap(3.2, s); MUS.duck(.45, 1); for (let k = 0; k < 3; k++) { modal(s, t + k * .16, [[1046.5, .5, .5], [2637, .3, .25], [4186, .2, .15]], .35); modal(uiB, t + k * .16, [[1046.5, .4, .5], [2637, .25, .25]], .25); } nz(uiB, t, { buf: PINK, f: 300, f2: 4000, Q: .8, d: .7, v: .3, a: .2 }); thump(uiB, t, 110, 40, .4, .45); this.crowd(.7); },   // ¡ÚLTIMA VUELTA!: campana triple + subida
    finish(place) {   // meta sin medalla: acorde que cae si quedas atrás, que sube si ganas
      const t = now(), s = G(.5); s.connect(revIn); reap(3, s); MUS.duck(.35, 1.4); thump(uiB, t, 120, 40, .4, .5); this.crowd(place <= 3 ? .9 : .5);
      stab(t, place === 1 ? [0, 7, 12, 19, 24] : place <= 3 ? [0, 7, 12] : [0, 3, -2], { d: .9, v: .1, cut: 3000, gap: .06, rv: .5 });
    },
    crowd(k = .7) {   // el público: muchas gargantas (formantes que tiemblan) y algún silbido
      const t = now(), o = G(k * 3), s = G(.7); chain(o, fxV); chain(o, s, revIn); reap(4.5, o, s);
      for (const [f, Q, v, p] of [[520, 2.2, .3, -.5], [900, 2.5, .3, .45], [1450, 3, .2, -.2], [2500, 3, .09, .3]]) { const pn = ac.createStereoPanner(); pn.pan.value = p; pn.connect(o); reap(4.5, pn); nz(pn, t + rnd(0, .1), { buf: PINK, f, f2: f * rnd(1.1, 1.3), sweep: 1.2, Q, d: 2, v, a: rnd(.25, .45), h: .7 }); }
      for (let i = 0; i < 3; i++) { const f = rnd(2100, 2900), tt = t + rnd(.3, 1.6); tone(o, tt, { f, f2: f * 1.35, sweep: .15, d: .3, v: .025, a: .03 }); }
    },
    rivalGrind(x, y, z) { const o = out([x, y, z, 10], .7, .2, 1.2), t = now(); modal(o, t, [[534, .3, .5], [1382, .2, .4], [2960, .1, .25]], .6); nz(o, t, { type: 'highpass', f: 3500, d: .5, v: .25, h: .2 }); },   // un rival engancha una barra
    rivalLand(x, y, z) { const o = out([x, y, z, 10], .8, .2, 1), t = now(); thump(o, t, 95, 40, .25, .8); nz(o, t, { f: 1000, Q: 6, d: .15, v: .3 }); },   // un rival cae de un salto
    // del menú al sitio: la música del menú se frena como un plato mientras la cámara se lanza (0,9 s) y sube el soplido; el golpe cae con el destello
    dive() {
      const t = now(), T = .92, s = G(.5); s.connect(revIn); reap(4, s); MUS.exit();
      for (const o of [uiB, s]) { nz(o, t, { buf: PINK, f: 260, f2: 5200, Q: 1.3, d: .12, sweep: T, v: 1, a: T }); nz(o, t + T, { type: 'highpass', f: 5200, f2: 1800, d: 1.3, v: .22 }); }
      for (const [k, d] of [[.5, -8], [.5, 8], [.75, 0]]) tone(uiB, t, { type: 'sawtooth', f: MUS.root * k, f2: MUS.root * k * 4, det: d, sweep: T, d: .08, v: .1, a: T, lp: 2600 });
      for (let i = 0; i < 7; i++) nz(uiB, t + T * (1 - Math.pow(1 - i / 7, 1.7)), { f: 2400 + i * 260, Q: 3, d: .014, v: .5 + i * .12 });   // carraca que se acelera
      thump(uiB, t + T, 125, 36, .6, 1); thump(s, t + T, 90, 40, .4, .6); modal(uiB, t + T, [[210, .3, .5], [540, .2, .3], [1270, .12, .2]], .35);
    },
    travel() { const t = now(), s = G(.5); s.connect(revIn); reap(2.4, s); nz(uiB, t, { buf: PINK, f: 200, f2: 3500, Q: .9, d: .9, v: .35, a: .25 }); nz(s, t + .3, { buf: PINK, type: 'lowpass', f: 1200, f2: 200, d: 1, v: .4 }); thump(uiB, t + .55, 90, 35, .5, .45); },   // viaje a otro mapa: ráfaga de aire y aterrizaje suave
    // ---- pared y tubo ----
    wallOn() { const t = now(); thump(carIn, t, 75, 38, .25, .8); nz(carIn, t, { buf: BROWN, type: 'lowpass', f: 1000, d: .25, v: .7 }); nz(carIn, t, { f: 1300, Q: 6, d: .25, v: .25 }); },   // rueda contra hormigón
    wallJump() { this.jump(); nz(carIn, now(), { f: 900, Q: 5, d: .12, v: .25 }); },
    chute() {   // paracaídas: tela que sale con un siseo, aleteo y ¡FLOP! al inflarse
      const t = now(); nz(carIn, t, { buf: PINK, f: 600, f2: 2400, Q: 1, d: .3, v: .3, a: .05 });
      for (let i = 0; i < 6; i++) nz(carIn, t + .08 + i * .045, { buf: PINK, type: 'bandpass', f: rnd(250, 500), Q: 2, d: .05, v: .35 });
      thump(carIn, t + .36, 95, 45, .25, .7); nz(carIn, t + .36, { buf: BROWN, type: 'lowpass', f: 700, d: .35, v: .6 });
      const s = G(.4); nz(s, t + .36, { buf: PINK, type: 'lowpass', f: 900, d: .8, v: .4 }); s.connect(revIn); reap(2.0, s);
    },
    qp() { const t = now(); nz(carIn, t, { buf: PINK, f: 400, f2: 2000, Q: .8, d: .5, v: .35, a: .05 }); thump(carIn, t, 90, 60, .12, .25); },   // sale del tubo hacia arriba
    lip() { const t = now(); modal(carIn, t, [[740, .25, .5], [1810, .15, .3], [3100, .08, .2]], .5); thump(carIn, t, 90, 40, .2, .6); },   // coping metálico
    lipFall() { this.crash(.6); },
    manual() { const t = now(); thump(carIn, t, 70, 45, .2, .4); nz(carIn, t + .05, { f: 300, Q: 8, d: .2, v: .15 }); },   // el morro se levanta (crujido de muelle)
    manualFall() { this.crash(.8); },
    // ---- derrape y turbo ----
    driftOn() { const t = now(); if (t - (st.dOn ?? -9) < .5) return; st.dOn = t; const d = G(1), w = sat(3); chain(d, w, carIn); nz(d, t, { f: 1150, Q: 10, d: .2, v: 2.4, h: .04 }); nz(d, t, { f: 2200, Q: 12, d: .14, v: 1.1 }); reap(.6, d, w); },
    pieza(n) { const t = now(), k = 2 ** ([0, 2, 4, 7, 9][n % 5] / 12 + Math.min(2, Math.floor(n / 5))), f = 523 * k; modal(carIn, t, [[f, .3, .5], [f * 2, .16, .25], [f * 3.01, .08, .12]], .6); nz(carIn, t, { type: 'highpass', f: 3500, d: .16, v: .4 }); },   // elemento de un recorrido completado: sube una nota cada vez
    turboReady(lv) { const t = now(); modal(carIn, t, [[1320 * (lv === 2 ? 1.5 : 1), .18, .5], [2900, .1, .2]], .45); nz(carIn, t, { type: 'highpass', f: 5000, d: .1, v: .3 }); },   // chispa de carga
    turbo(lv = 1) {   // descarga: bocanada de llama + estallidos + silbido
      const t = now(); thump(carIn, t, 70, 30, .4, .9); nz(carIn, t, { buf: BROWN, type: 'lowpass', f: 1500, f2: 300, d: .45, v: 1 });
      nz(carIn, t, { buf: PINK, f: 1500, f2: 5500, Q: 2, d: .6, v: .25, a: .03 }); for (let i = 0; i < (lv === 2 ? 5 : 3); i++) this.pop(t + .06 + i * rnd(.05, .09), 1);
      const s = G(.5); nz(s, t, { buf: PINK, type: 'lowpass', f: 900, d: 1, v: .5 }); s.connect(revIn); reap(2.0, s);
    },
    pop(t = now(), k = .6) {   // petardeo del escape
      const d = G(1), w = sat(5); chain(d, w, carIn); nz(d, t, { buf: BROWN, type: 'lowpass', f: rnd(900, 2200), d: rnd(.03, .07), v: k * rnd(.6, 1.1) }); thump(d, t, rnd(90, 140), 40, .05, k * .5);
      const s = G(.25 * k); nz(s, t, { buf: PINK, type: 'lowpass', f: 1600, d: .3, v: .4 }); s.connect(revIn); reap(Math.max(0, t - now()) + .9, d, w, s);
    },
    claxon(kind) {   // claxon del coche (B): el tipo se elige en el taller ('auto': el de la clase)
      if (kind === 'auto' || !kind) kind = VEH_HORN[vehOf(carCfg)] || CLASS_HORN[carCfg && carCfg.clase] || 'doble';
      const t = now();
      if (kind === 'pato') { for (const dt of [0, .22]) { const f = F('bandpass', 900, 3); f.connect(carIn); reap(1, f); tone(f, t + dt, { type: 'sawtooth', f: 560, f2: 330, d: .16, v: .5, a: .01 }); nz(f, t + dt, { f: 1400, Q: 4, d: .1, v: .15 }); } return; }
      if (kind === 'barco') { const f = F('lowpass', 900, .8); f.connect(carIn); reap(2.2, f); for (const fr of [147, 185, 220]) tone(f, t, { type: 'sawtooth', f: fr, d: .3, v: .3, a: .06, h: .9 }); return; }
      if (kind === 'cucaracha') { const f = F('bandpass', 700, 1.1); f.connect(carIn); reap(2.2, f); [[392, 0], [392, .12], [392, .24], [523, .38], [659, .62], [392, .9], [392, 1.02], [392, 1.14], [523, 1.28], [659, 1.52]].forEach(([fr, dt]) => tone(f, t + dt, { type: 'square', f: fr, d: .1, v: .22, a: .005, h: .06 })); return; }
      const f = F('bandpass', kind === 'bocinita' ? 1100 : 620, 1.1); f.connect(carIn); reap(1.5, f);
      const N = { doble: [[415, 0, .32], [525, 0, .32]], triple: [[311, 0, .5], [392, 0, .5], [466, 0, .5]], bocinita: [[740, 0, .08], [740, .16, .08]], melodia: [[392, 0, .08], [392, .14, .08], [392, .28, .08], [523, .42, .22], [659, .74, .26]] }[kind] || [[415, 0, .32], [525, 0, .32]];
      for (const [fr, dt, d] of N) tone(f, t + dt, { type: 'sawtooth', f: fr, d: .12, v: .32, a: .01, h: d });
    },
    pass(side, k = .5) { const t = now(), p = ac.createStereoPanner(), g = G(1); p.pan.setValueAtTime(side * -.35, t); p.pan.linearRampToValueAtTime(side * -.95, t + .22); chain(g, p, fxV); nz(g, t, { buf: PINK, f: 900 + k * 500, f2: 260, Q: .8, d: .24, v: .5 * k, a: .035 }); reap(.8, g, p); },   // algo pasa rozando a un lado (farola, muro, pilar)
    bov() { const t = now(); nz(carIn, t, { type: 'bandpass', f: 4200, f2: 1400, Q: 1.5, d: .35, v: .7, a: .01, h: .05 }); },   // válvula de descarga: psssh
    shift(up) { const t = now(); modal(carIn, t, [[210, .06, .5], [530, .05, .3]], .22); if (up) nz(carIn, t, { type: 'bandpass', f: 3000, f2: 1600, Q: 1.5, d: .12, v: .08 }); },   // clonc de la caja
    hand() { const t = now(); for (let i = 0; i < 3; i++) nz(carIn, t + i * .022, { f: 2600, Q: 3, d: .025, v: .9 }); modal(carIn, t + .07, [[480, .06, .5], [1210, .04, .3]], .25); },   // trinquete del freno de mano
    // ---- mundo ----
    smash(kind, x, y, z, k = 1) {
      const at = [x, y, z], o = out(at, 1, .3), t = now();
      if (kind === 'tree') { nz(o, t, { f: 1400, Q: 1.2, d: .12, v: .9 }); nz(o, t + .03, { f: 900, Q: 2, d: .2, v: .7 }); thump(o, t, 120, 50, .25, .6); nz(o, t + .02, { buf: PINK, type: 'highpass', f: 1500, d: .9, v: .45, a: .02 }); for (let i = 0; i < 4; i++) nz(o, t + .08 + i * rnd(.03, .07), { f: rnd(1000, 2400), Q: 3, d: .04, v: .4 }); }   // tronco que cruje + hojas
      else if (kind === 'bush') { nz(o, t, { buf: PINK, type: 'highpass', f: 1200, d: .5, v: .7, a: .01 }); for (let i = 0; i < 5; i++) nz(o, t + i * .04, { f: rnd(1800, 3500), Q: 2, d: .03, v: .35 }); }   // ramas finas
      else if (kind === 'lamp') { modal(o, t, [[311, 1.2, .6], [847, .9, .45], [1623, .6, .3], [2690, .4, .2]], .7); for (let i = 0; i < 14; i++) tone(o, t + .02 + Math.random() * .3, { f: rnd(3000, 8000), d: rnd(.04, .12), v: .18 }); nz(o, t, { type: 'highpass', f: 4000, d: .35, v: .5 }); }   // poste que resuena + bombilla
      else if (kind === 'crate') { thump(o, t, 160, 70, .12, .7); for (let i = 0; i < 5; i++) nz(o, t + i * rnd(.015, .04), { f: rnd(600, 1600), Q: 2.5, d: .06, v: .7 }); nz(o, t, { buf: BROWN, type: 'lowpass', f: 700, d: .2, v: .5 }); }   // tablones que se astillan
      else if (kind === 'drum') { modal(o, t, [[146, .7, .8], [239, .5, .5], [417, .35, .35], [693, .2, .25]], .8); thump(o, t, 110, 50, .2, .6); nz(o, t + .25, { f: 900, Q: 3, d: .2, v: .2 }); }   // bidón hueco
      else if (kind === 'glass') { nz(o, t, { type: 'highpass', f: 3500, d: .3, v: .8 }); modal(o, t, [[1870, .5, .45], [3130, .4, .3], [4720, .3, .2]], .45); for (let i = 0; i < 10; i++) tone(o, t + .01 + Math.random() * .35, { f: rnd(2600, 9000), d: rnd(.03, .1), v: .15 }); }   // cristal que estalla + esquirlas
      else if (kind === 'concrete') { thump(o, t, 95, 38, .45, .95); nz(o, t, { buf: BROWN, type: 'lowpass', f: 500, d: .9, v: .8, a: .005 }); nz(o, t + .02, { buf: PINK, type: 'bandpass', f: 900, Q: .8, d: .6, v: .55 }); for (let i = 0; i < 8; i++) nz(o, t + .05 + i * rnd(.03, .08), { f: rnd(500, 1600), Q: 3, d: .05, v: rnd(.3, .55) }); for (let i = 0; i < 6; i++) tone(o, t + .04 + Math.random() * .4, { f: rnd(2600, 7000), d: rnd(.03, .09), v: .12 }); }   // hormigón que revienta + cascotes + cristales
      else if (kind === 'metal') { modal(o, t, [[188, .9, .7], [433, .6, .5], [921, .45, .35], [1544, .3, .25]], .75, 1.4); thump(o, t, 130, 55, .18, .7); nz(o, t, { type: 'bandpass', f: 2400, Q: 1.5, d: .35, v: .5 }); for (let i = 0; i < 5; i++) nz(o, t + .05 + i * rnd(.04, .09), { f: rnd(1800, 4200), Q: 5, d: .06, v: .3 }); }   // chapa que se arruga
      else if (kind === 'boom') { thump(o, t, 70, 24, .9, 1); nz(o, t, { buf: BROWN, type: 'lowpass', f: 260, d: 1.6, v: .9, a: .01 }); nz(o, t + .05, { buf: PINK, type: 'lowpass', f: 1200, d: 1.2, v: .45, a: .05 }); }   // golpe grave de fondo (derrumbes, impactos gordos)
      else if (kind === 'spark') { for (let i = 0; i < 10; i++) tone(o, t + Math.random() * .25, { type: 'square', f: rnd(3000, 9000), d: rnd(.01, .04), v: .1 }); nz(o, t, { type: 'highpass', f: 5000, d: .2, v: .35 }); }   // chispas de metal
      else if (kind === 'cone') { thump(o, t, 260, 120, .07, .6); nz(o, t, { f: 1100, Q: 2.5, d: .08, v: .6 }); tone(o, t, { type: 'triangle', f: 410, f2: 300, d: .12, v: .2 }); }   // plástico
      // lluvia de vóxeles: piezas que repiquetean al caer
      for (let i = 0; i < 6 * k; i++) { const dt = rnd(.35, .9); nz(o, t + dt, { f: rnd(1500, 4000), Q: 4, d: .025, v: rnd(.1, .25) }); }
    },
    boom(x, y, z) { SFX.smash('boom', x, y, z, .6); },   // golpe grave aparte (no se lo come la separación mínima de 'smash')
    honk(x, y, z, cls) { const H = HONK_CLS[cls] || HONK_CLS.x, o = out([x, y, z], 1, .25, 1.2), t = now(), f = F('bandpass', H.bp, 1.2); f.connect(o); reap(1.2, f); for (const fr of H.f) tone(f, t, { type: H.w, f: fr, d: H.d, v: .35, a: .01, h: .3 }); },   // claxon de dos tonos (el de cada clase en los coches de calle)
    bumper(x, y, z) { const o = out([x, y, z], 1, .3, 1.0), t = now(); for (const [f, v] of [[1320, .3], [1980, .16], [2640, .08]]) tone(o, t, { type: 'square', f, d: .2, v, lp: 5000 }); thump(o, t, 170, 80, .08, .4); },   // campana de pinball
    bell(x, y, z) { const o = out([x, y, z, 30], 1, .5, 3.0), t = now(); for (let k = 0; k < 4; k++) modal(o, t + k * .45, [[880, .6, .5], [2210, .4, .3], [3520, .25, .2]], .35); },   // campana del puente levadizo
    whale(x, y, z) { const o = out([x, y, z, 40], 1, .9, 4.2), t = now(); tone(o, t, { f: 210, f2: 95, d: 1.6, v: .5, a: .25, h: .6, sweep: 1.8 }); tone(o, t + .1, { type: 'triangle', f: 420, f2: 190, d: 1.4, v: .12, a: .3, h: .5, sweep: 1.6 }); nz(o, t, { buf: PINK, type: 'lowpass', f: 900, f2: 200, d: .8, v: .35 }); },   // canto + chapoteo
    spout(x, y, z) { const o = out([x, y, z, 20], 1, .4, 2.5), t = now(); nz(o, t, { buf: PINK, type: 'bandpass', f: 600, f2: 3200, Q: .7, d: .9, v: .7, a: .05, h: .3 }); nz(o, t, { type: 'highpass', f: 4000, d: .7, v: .3, a: .1 }); },   // chorro de la ballena
    horn(x, y, z) { const o = out([x, y, z, 30], 1, .5, 2.6), t = now(), f = F('bandpass', 700, 1.4); f.connect(o); reap(2.6, f); for (const fr of [311, 392, 466]) tone(f, t, { type: 'sawtooth', f: fr, d: .9, v: .3, a: .04, h: .5 }); },   // bocina del monorraíl
    siren(x, y, z) { const o = out([x, y, z, 40], 1, .4, 2.6), t = now(), f = F('bandpass', 1100, 1); f.connect(o); reap(2.6, f); for (let k = 0; k < 4; k++) tone(f, t + k * .56, { type: 'square', f: k & 1 ? 660 : 880, d: .5, v: .16, a: .02, h: .45, lp: 3200 }); },   // sirena de bomberos (emergencia del aeropuerto)
    bend(x, y, z) { const o = out([x, y, z, 40], 1, .7, 3.6), t = now(), w = G(1), ws = sat(3); chain(w, ws, o); const s = ac.createOscillator(); s.type = 'sawtooth'; s.frequency.setValueAtTime(38, t); s.frequency.linearRampToValueAtTime(52, t + .6); s.frequency.linearRampToValueAtTime(31, t + 1.5); const f = F('bandpass', 140, 6), g = G(0); g.gain.linearRampToValueAtTime(.7, t + .2); g.gain.setTargetAtTime(0, t + 1.2, .3); chain(s, f, g, w); s.start(t); s.stop(t + 2.5); reap(3.6, w, ws, s, f, g);
      for (let i = 0; i < 9; i++) nz(w, t + rnd(0, 1.3), { f: rnd(400, 1200), Q: 12, d: rnd(.08, .2), v: .4 });   // crujidos de acero
      nz(o, t, { buf: BROWN, type: 'lowpass', f: 160, d: 1.8, v: 1.1, a: .2 }); },
    // ---- saltos de fe (src/leap.js): un sonido por circuito ----
    dragon(x, y, z) { const o = out([x, y, z, 60], 1, .9, 2.8), t = now(), w = G(1), ws = sat(4); chain(w, ws, o); reap(2.8, w, ws); tone(w, t, { type: 'sawtooth', f: 120, f2: 52, d: 1.7, v: .55, a: .08, h: .45 }); tone(w, t + .05, { type: 'square', f: 61, f2: 38, d: 1.6, v: .35, a: .12 }); nz(o, t, { buf: PINK, type: 'bandpass', f: 900, f2: 280, Q: 1.1, d: 1.5, v: .8, a: .1 }); },   // rugido del dragón (Gran Muralla)
    trumpet(x, y, z) {   // barrito del elefante (Sabana): trompa con vibrato que sube y se quiebra
      const o = out([x, y, z, 60], 1, .7, 2.6), t = now(), w = G(1), ws = sat(3), f = F('bandpass', 900, 1.6); chain(w, ws, f, o); reap(2.6, w, ws, f);
      const s = tone(w, t, { type: 'sawtooth', f: 260, f2: 720, d: .9, v: .5, a: .05, h: .5, sweep: .35 }), vib = ac.createOscillator(), vg = G(28); vib.frequency.value = 17; chain(vib, vg, s.frequency); vib.start(t); vib.stop(t + 1.6); reap(1.8, vib, vg);
      tone(w, t + .02, { type: 'square', f: 520, f2: 1300, d: .7, v: .18, a: .06, h: .35, sweep: .4 }); nz(o, t, { buf: PINK, f: 1200, Q: 1, d: .8, v: .3, a: .05 });
    },
    stampede(x, y, z) { const o = out([x, y, z, 50], 1, .4, 2.4), t = now(); for (let i = 0; i < 16; i++) thump(o, t + i * .075 + rnd(0, .03), rnd(60, 95), 35, .12, rnd(.35, .6)); nz(o, t, { buf: BROWN, type: 'lowpass', f: 400, d: 1.4, v: .6, a: .1, h: .5 }); },   // ñus a la carrera
    claw(x, y, z) {   // máquina de gancho (Tokio): cancioncilla de recreativa y zumbido del motor
      const o = out([x, y, z, 60], 1, .5, 2.4), t = now();
      [784, 988, 1175, 1568, 1175, 1568].forEach((f, i) => tone(o, t + i * .085, { type: 'square', f, d: .09, v: .16, lp: 4000 }));
      nz(o, t, { type: 'bandpass', f: 300, f2: 520, Q: 4, d: 1.2, v: .35, a: .05, h: .4 }); modal(o, t, [[620, .3, .6], [1480, .2, .3]], .35);
    },
    clawDrop(x, y, z) { const o = out([x, y, z, 50], 1, .4, 1.6), t = now(); modal(o, t, [[880, .25, .5], [2100, .15, .3]], .4); [1568, 1175, 784, 523].forEach((f, i) => tone(o, t + .05 + i * .07, { type: 'square', f, d: .08, v: .12, lp: 3500 })); },   // se abre la garra
    samba(x, y, z) {   // golpe de surdo y silbato (Río)
      const o = out([x, y, z, 50], 1, .5, 2.2), t = now();
      thump(o, t, 95, 48, .35, .9); thump(o, t + .18, 120, 60, .15, .45); for (let i = 0; i < 6; i++) nz(o, t + i * .06, { type: 'highpass', f: 6000, d: .04, v: .2 });
      for (let i = 0; i < 3; i++) tone(o, t + .02 + i * .11, { f: 2900, f2: 2600, d: .07, v: .18, a: .005 });
    },
    burner(x, y, z) { const o = out([x, y, z, 50], 1, .5, 2.8), t = now(); nz(o, t, { buf: PINK, type: 'bandpass', f: 380, Q: .7, d: 1.4, v: 1, a: .08, h: .7 }); nz(o, t, { buf: BROWN, type: 'lowpass', f: 180, d: 1.6, v: .8, a: .1, h: .6 }); thump(o, t, 70, 40, .3, .5); },   // quemador del globo (Capadocia)
    puff(x, y, z) { const o = out([x, y, z, 40], 1, .3, 1.2), t = now(); thump(o, t, 160, 70, .18, .7); nz(o, t, { buf: PINK, type: 'lowpass', f: 900, f2: 300, d: .3, v: .5 }); tone(o, t + .04, { type: 'triangle', f: 190, f2: 330, d: .25, v: .3 }); },   // bote en la lona de un globo
    toucan(x, y, z) { const o = out([x, y, z, 40], 1, .4, 1.4), t = now(), f = F('bandpass', 1300, 3); f.connect(o); reap(1.4, f); for (let i = 0; i < 3; i++) tone(f, t + i * .13, { type: 'sawtooth', f: 900, f2: 520, d: .09, v: .45, a: .005 }); },   // graznido de tucán (Yucatán)
    leaf(x, y, z) { const o = out([x, y, z, 40], 1, .3, 1.2), t = now(); thump(o, t, 130, 60, .15, .6); nz(o, t, { buf: PINK, type: 'highpass', f: 1400, d: .5, v: .5, a: .01 }); for (let i = 0; i < 5; i++) nz(o, t + i * rnd(.03, .06), { f: rnd(1800, 3800), Q: 2, d: .03, v: .3 }); tone(o, t, { type: 'triangle', f: 150, f2: 420, d: .25, v: .3 }); },   // hoja gigante que hace de cama elástica
    hop(x, y, z) { const o = out([x, y, z, 40], 1, .3, 1.2), t = now(); thump(o, t, 80, 40, .25, .9); nz(o, t, { buf: BROWN, type: 'lowpass', f: 600, d: .3, v: .6 }); tone(o, t + .05, { type: 'triangle', f: 120, f2: 380, d: .3, v: .35 }); },   // salto del canguro (Sídney)
    yeti(x, y, z) { const o = out([x, y, z, 60], 1, .8, 3.0), t = now(), w = G(1), ws = sat(5); chain(w, ws, o); reap(3, w, ws); tone(w, t, { type: 'sawtooth', f: 90, f2: 160, d: .6, v: .5, a: .1, h: .3, sweep: .4 }); tone(w, t + .55, { type: 'sawtooth', f: 160, f2: 60, d: 1, v: .45, h: .2 }); nz(o, t, { buf: PINK, f: 600, f2: 1400, Q: 1.2, d: 1.4, v: .6, a: .1 }); },   // el yeti grita (Everest)
    snow(x, y, z) { const o = out([x, y, z, 50], 1, .5, 2.0), t = now(); thump(o, t, 90, 35, .4, .9); nz(o, t, { buf: PINK, type: 'lowpass', f: 2400, f2: 400, d: .9, v: .9, a: .005 }); nz(o, t, { type: 'highpass', f: 5000, d: .6, v: .3 }); },   // bola de nieve que revienta
    whoosh(x, y, z) { const o = out([x, y, z, 50], 1, .4, 1.8), t = now(); nz(o, t, { buf: PINK, f: 300, f2: 2400, Q: .9, d: .9, v: .8, a: .15 }); },   // lanzamiento
    cork(x, y, z) { const o = out([x, y, z, 50], 1, .5, 2.2), t = now(); thump(o, t, 420, 160, .06, 1); nz(o, t, { type: 'bandpass', f: 1800, Q: 2, d: .05, v: .9 }); nz(o, t + .05, { type: 'highpass', f: 4500, d: 1.2, v: .35, a: .05, h: .3 }); for (let i = 0; i < 12; i++) tone(o, t + .1 + Math.random() * .9, { f: rnd(2500, 6000), d: .03, v: .08 }); },   // ¡pop! del corcho de champán y la espuma (Costa Azul)
    squeak(x, y, z) { const o = out([x, y, z, 40], 1, .3, 1.2), t = now(), f = F('bandpass', 700, 2); f.connect(o); reap(1.2, f); tone(f, t, { type: 'sawtooth', f: 340, f2: 620, d: .22, v: .5, a: .01 }); thump(o, t, 140, 70, .15, .5); },   // flotador hinchable que chirría
    boing(x, y, z) { const o = out([x, y, z, 30], 1, .4, 1.2), t = now(); tone(o, t, { type: 'triangle', f: 140, f2: 460, d: .3, v: .5 }); tone(o, t + .16, { type: 'triangle', f: 460, f2: 120, d: .45, v: .4 }); thump(o, t, 120, 60, .12, .5); },   // muelle de dibujos (salto de fe fallado)
    fire(x, y, z) { const o = out([x, y, z, 40], 1, .6, 1.8), t = now(); nz(o, t, { buf: PINK, type: 'lowpass', f: 500, f2: 2600, d: 1.1, v: .95, a: .04 }); nz(o, t, { buf: BROWN, type: 'lowpass', f: 220, d: 1.2, v: .7, a: .06 }); thump(o, t, 80, 40, .3, .6); },   // llamarada
    magGrab(x, y, z) { const o = out([x, y, z, 25], 1, .4, 2.0), t = now(); modal(o, t, [[160, .5, .8], [410, .4, .6], [890, .3, .4]], .9); thump(o, t, 70, 35, .3, .9); const b = G(1), bp = F('bandpass', 400, 2); chain(b, bp, o); reap(2.0, b, bp); tone(b, t, { type: 'sawtooth', f: 100, d: .6, v: .5, h: .3 }); },   // clonc + zumbido del electroimán
    catapult(x, y, z) { const o = out([x, y, z, 25], 1, .5, 2.8), t = now(); tone(o, t, { type: 'sawtooth', f: 60, f2: 25, d: .5, v: .5, lp: 400 }); modal(o, t, [[98, 1.4, .8], [196.5, 1, .5], [393, .6, .3]], .6); nz(carIn, t, { buf: PINK, f: 300, f2: 3500, Q: .8, d: 1.2, v: .7, a: .05 }); },   // cable que se suelta + muelle
    bossStep(x, y, z, k) { const o = out([x, y, z, 30], 1, .6, 2.0), t = now(); thump(o, t, 55, 22, .7, 1.2); nz(o, t, { buf: BROWN, type: 'lowpass', f: 300, d: .6, v: 1 }); nz(o, t + .03, { f: 700, Q: 1, d: .25, v: .2 }); },   // pisada del gigante
    roar(x, y, z) { const o = out([x, y, z, 40], 1, .7, 3.6), t = now(), d = G(1), ws = sat(4); chain(d, ws, o); const s = ac.createOscillator(); s.type = 'sawtooth'; s.frequency.setValueAtTime(55, t); s.frequency.linearRampToValueAtTime(85, t + .5); s.frequency.linearRampToValueAtTime(40, t + 2); const vib = ac.createOscillator(), vg = G(7); vib.frequency.value = 13; chain(vib, vg, s.frequency); vib.start(t); vib.stop(t + 2.4);
      const g = G(0); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.9, t + .25); g.gain.setTargetAtTime(0, t + 1.5, .25); const f1 = F('bandpass', 500, 5), f2 = F('bandpass', 1100, 6); s.connect(f1); s.connect(f2); f1.connect(g); f2.connect(g); g.connect(d); s.start(t); s.stop(t + 2.4); reap(3.6, d, ws, s, vib, vg, g, f1, f2);
      nz(d, t, { buf: PINK, f: 800, Q: 1.5, d: 1.6, v: .5, a: .3 }); },   // rugido
    shove(x, y, z) { this.crash(1); this.roar(x, y, z); },
    splash() { const t = now(); splashUntil = t + 1.4; world.frequency.cancelScheduledValues(t); world.frequency.setValueAtTime(500, t); world.frequency.setTargetAtTime(20000, t + .6, .3); const o = out(null, 1, .5, 2.6);
      nz(o, t, { buf: BROWN, type: 'lowpass', f: 1500, f2: 300, d: .6, v: 1.3 }); nz(o, t, { buf: WHITE, type: 'highpass', f: 1500, d: .9, v: .5, a: .01 }); thump(o, t, 90, 35, .3, .8);
      for (let i = 0; i < 16; i++) { const tt = t + rnd(.1, 1.1), f0 = rnd(300, 900); tone(o, tt, { f: f0, f2: f0 * rnd(1.6, 2.6), d: rnd(.03, .07), v: .15 }); } },   // zambullida + burbujas, bajo el agua
    holoZap(x, y, z) { const o = out([x, y, z], 1, .3, 1.2), t = now(), d = G(1), ws = sat(6); chain(d, ws, o); reap(1.2, d, ws); tone(d, t, { type: 'sawtooth', f: 1400, f2: 90, d: .35, v: .4 }); nz(d, t, { type: 'highpass', f: 3000, d: .3, v: .5 }); for (let i = 0; i < 6; i++) nz(d, t + rnd(0, .3), { f: rnd(2000, 6000), Q: 8, d: .02, v: .5 }); },   // descarga eléctrica
    thunder(strength = 1) {   // trueno lejano: chasquido agudo inicial + retumbo grave que rueda entre las nubes
      if (!ac || (ac.state !== 'running' && (muted || document.hidden))) return;
      const k = clamp(strength, .15, 1.5), t = now(), dur = rnd(2.4, 3.8);
      const o = G(k), p = ac.createStereoPanner(), rv = G(.85); p.pan.value = rnd(-.45, .45);
      chain(o, p, sceneB); p.connect(rv); rv.connect(sceneRv); reap(dur * 1.7 + 1.5, o, p, rv);
      nz(o, t, { buf: PINK, type: 'bandpass', f: rnd(820, 1020), Q: 1.1, d: .14, v: .55 * clamp(k, .2, 1), a: .006 });
      nz(o, t + .03, { buf: BROWN, type: 'bandpass', f: rnd(250, 350), Q: .8, d: .45, v: .5, a: .02 });
      nz(o, t + .04, { buf: BROWN, type: 'lowpass', f: 160, f2: 45, sweep: dur, Q: .9, d: dur, v: 1.2, a: .15, h: .22 });
      for (let i = 0; i < 3; i++) {
        const dt = .45 + i * rnd(.45, .85), sd = rnd(1.0, 1.7);
        nz(o, t + dt, { buf: BROWN, type: 'lowpass', f: rnd(130, 175) - i * 18, f2: rnd(38, 52), sweep: sd, Q: 1.1, d: sd, v: rnd(.5, .85) * (1 - i * .18), a: rnd(.18, .35), h: .12 });
      }
    },
    letra() { const t = now(), s = G(.5); s.connect(revIn); reap(2.6, s); stab(t, [12, 19, 24], { d: .4, v: .055, cut: 4600, gap: .05 }); nz(uiB, t, { buf: PINK, f: 700, f2: 6000, Q: 1, d: .6, v: .28, a: .02 }); for (let i = 0; i < 9; i++) tone(s, t + .06 + i * .05, { f: 1500 + i * 260 + rnd(-60, 60), d: .12, v: .09, a: .003 }); },   // coger una letra: acorde, aire que sube y chispas
    letraIn(k = 0, full = false) { const t = now(), f = MUS.root * 4 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 24][Math.min(9, Math.round(k * 9))] / 12); thump(uiB, t, 150, 52, .2, .55); modal(uiB, t, [[f, .5, .5], [f * 2.76, .25, .25], [f * 5.4, .12, .12]], .4); if (!full) tone(uiB, t + .07, { type: 'triangle', f: f * 1.5, d: .35, v: .12, a: .004 }); },   // encaja en la palabra: más aguda cuantas más tienes
    letraFull() { this.medal(1); },
    barrio() {   // barrio descubierto: escáner que se aleja, acorde ancho y golpe al salir el nombre
      const t = now(), s = G(.6); s.connect(revIn); reap(5, s); MUS.duck(.45, 1.8); for (const o of [uiB, s]) nz(o, t, { buf: PINK, f: 300, f2: 4200, Q: 1.6, d: 2.2, sweep: 2.2, v: .3, a: .15 });
      stab(t + .05, [0, 7, 12, 16, 19], { d: 1.5, v: .06, cut: 3400, gap: .11, rv: .7 }); thump(uiB, t + .1, 110, 34, .6, .75); for (let i = 0; i < 14; i++) tone(s, t + .2 + i * .12, { f: rnd(1800, 4200), d: .07, v: .06, a: .003 }); },
    sitio(n = 0) { const t = now(), s = G(.5); s.connect(revIn); reap(3, s); const f = MUS.root * 2 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19][n % 9] / 12); thump(uiB, t, 130, 44, .3, .55); nz(uiB, t, { buf: PINK, f: 3800, f2: 500, Q: 1.2, d: .4, v: .3 }); for (const o of [uiB, s]) modal(o, t + .02, [[f, .8, .5], [f * 2, .5, .3], [f * 3.01, .3, .15]], .4); stab(t, [[0, 7], [2, 9], [4, 11], [7, 14], [9, 16], [12, 19], [14, 21], [16, 23], [19, 26]][n % 9], { d: .45, v: .05, cut: 3000 }); },   // un circuito más en el globo: la escala sube
    // ---- interfaz / Taller / repetición ----
    ui(kind) {
      const t = now(), o = uiB;
      if (kind === 'part') { modal(o, t, [[620, .1, .5], [1430, .08, .3]], .5); nz(o, t, { f: 3000, Q: 2, d: .02, v: .6 }); for (let i = 0; i < 3; i++) nz(o, t + .04 + i * .035, { f: 2200, Q: 4, d: .018, v: .45 }); }   // pieza encaja + carraca
      else if (kind === 'rnd') { for (let i = 0; i < 8; i++) nz(o, t + i * .035, { f: rnd(1500, 3500), Q: 4, d: .02, v: .18 }); modal(o, t + .3, [[520, .15, .5], [1250, .1, .3]], .2); }
      else if (kind === 'save') { nz(o, t, { f: 2500, Q: 2, d: .02, v: .7 }); nz(o, t + .07, { f: 1800, Q: 2, d: .05, v: .55 }); nz(o, t + .03, { type: 'highpass', f: 5000, d: .06, v: .3 }); }   // obturador de foto
      else if (kind === 'del') { nz(o, t, { buf: PINK, f: 1200, f2: 400, d: .15, v: .25 }); }
      else if (kind === 'mute') { nz(o, t, { f: 2800, Q: 3, d: .015, v: 3 }); tone(o, t, { f: 1200, d: .03, v: .2 }); }
      else if (kind === 'open' || kind === 'close') { const up = kind === 'open'; nz(o, t, { f: 2800, Q: 3, d: .015, v: 3 }); nz(o, t, { buf: PINK, f: up ? 700 : 2200, f2: up ? 2200 : 700, Q: 1.5, d: .12, v: .6 }); }   // panel: clic + barrido (sube al abrir, baja al cerrar)
      else { nz(o, t, { f: 2800, Q: 3, d: .015, v: 3 }); nz(o, t + .025, { f: 1700, Q: 3, d: .012, v: 1.6 }); modal(o, t, [[260, .035, .6], [1450, .018, .3]], .5); if (kind === 'go') { thump(o, t, 170, 58, .2, .5); modal(o, t + .045, [[620, .09, .5], [1430, .07, .3]], .35); } }   // clic mecánico con cuerpo; 'go': el cerrojo de «a jugar»
    },
    // moverse por los menús: muescas de una rueda mecánica. p: sentido (move: 1 | -1) o posición 0..1 (slide)
    tick(kind, p = 0) {
      const t = now(), o = uiB, L = { hover: .3, move: .85, slide: .5 }[kind] || .85, k = (kind === 'hover' ? 1.3 : kind === 'slide' ? .8 + p * .55 : p < 0 ? .9 : 1.04) * rnd(.975, 1.025);
      nz(o, t, { f: 3400 * k, Q: 2, d: .008, v: 2.6 * L }); modal(o, t, [[1750 * k, .024, .5], [2900 * k, .015, .3], [4600 * k, .009, .15]], .6 * L);
      if (kind !== 'hover') modal(o, t, [[330 * k, .032, .6]], .6 * L);   // el «toc» de debajo
      if (kind === 'move') nz(o, t + .032, { f: 2100 * k, Q: 3, d: .009, v: 1 * L });   // y la muesca que vuelve
    },
    garageIn() { const t = now(), o = uiB; tone(o, t, { type: 'sawtooth', f: 70, f2: 120, d: .9, v: .12, lp: 500, a: .1 }); nz(o, t, { type: 'highpass', f: 2500, d: .7, v: .12, a: .1 }); modal(o, t + .8, [[180, .2, .5], [420, .15, .3]], .25); },   // elevador hidráulico
    replayIn() { const t = now(), o = uiB; nz(o, t, { buf: PINK, f: 4000, f2: 300, Q: 2, d: .5, v: .35 }); tone(o, t, { type: 'sawtooth', f: 900, f2: 120, d: .45, v: .06, lp: 2500 }); },   // rebobinado de cinta
    replayOut() { const t = now(), o = uiB; nz(o, t, { buf: PINK, f: 300, f2: 3000, Q: 2, d: .3, v: .7 }); },
  };
  // un sonido puntual: suena ya y se apunta para la repetición
  let clock = () => 0;
  // separación mínima entre dos disparos del mismo sonido: evita que se apilen (choques en cadena, rompibles en racimo, claxon mantenido…)
  const GAP = { pass: .16, crowd: 1, rivalGrind: .15, rivalLand: .15, crash: .08, land: .1, badLand: .25, smash: .03, honk: .4, grindOn: .08, grindOff: .08, wallOn: .15, wallJump: .1, sky: .4, turbo: .15, turboReady: .2, bank: .15, lose: .3, clean: .15, holoZap: .15, bumper: .08, magGrab: .3, catapult: .3, roar: .6, fire: .25, boing: .2, dragon: .6, trumpet: .6, stampede: .4, claw: .5, clawDrop: .3, samba: .15, burner: .5, puff: .12, toucan: .3, leaf: .12, hop: .12, yeti: .6, snow: .3, whoosh: .2, cork: .4, squeak: .12, claxon: .15, trick: .08, jump: .08, draftGo: .5, lip: .2, manual: .2, chute: .3, splash: .5, bell: 1, horn: 1, thunder: 1, ui: .03, tick: .028, count: .2 }, lastAt = {};
  const NOREC = ['letraIn', 'letraFull', 'barrio', 'sitio', 'ui', 'tick', 'dive', 'garageIn', 'replayIn', 'replayOut', 'start', 'travel'];
  A.sfx = (name, ...args) => {
    if (!ac || !SFX[name]) return;   // suena aunque esté en mute (master a 0): así la repetición y el vídeo exportado tienen audio
    const pt = performance.now() / 1000; if (GAP[name] && pt - (lastAt[name] ?? -9) < GAP[name]) return; lastAt[name] = pt;
    if (!replay && !NOREC.includes(name)) AEV.push([clock(), name, args]);
    if (name === 'ui' || name === 'tick') A.uiAt = pt;   // para no doblar el clic de un botón que ya suena por su cuenta (game.js)
    if (ac.state !== 'running' && (muted || document.hidden)) return;   // reloj parado (iOS, segundo plano, mute): se graba pero no se programa (si no, todo sonaría de golpe al volver)
    try { SFX[name](...args); } catch (e) { /* un sonido nunca debe parar el juego */ }
  };
  A.setClock = f => { clock = f; };

  // ---- coche: modelo de marchas, rpm y capas continuas ----
  // voz del motor: la elegida en el taller o la que pide el escape; silbido de turbo y petardeo se pueden forzar
  const ESC_VOICE = { takeyari: 'zoomies', titanio: 'doble' };
  let carCfg = null;
  function setEngine(key) {
    engKey = ENGINES[key] ? key : 'doble'; engProf = { ...ENGINES[engKey] };
    const c = carCfg; if (c) { if (c.turbo === 'si') engProf.turbo = Math.max(1, engProf.turbo); else if (c.turbo === 'no') engProf.turbo = 0; const pk = { suave: .3, fuerte: 1.6, no: 0 }[c.petardeo]; if (pk !== undefined) engProf.crackle = pk; }
    if (engNode && engNode.port) engNode.port.postMessage(engProf);
  }
  A.setCar = cfg => { carCfg = cfg || null; setEngine(cfg && (cfg.motor && cfg.motor !== 'auto' ? cfg.motor : VEH_VOICE[vehOf(cfg)] || ESC_VOICE[cfg.escape] || CLASS_VOICE[cfg.clase] || cfg.escape)); A.knobby = cfg && cfg.ruedas === 'tacos'; };
  function carState(c, dt, { wet = 0, surf = 0, cov = 0, wall = 0 }) {   // de los datos del juego a parámetros de sonido (se graba para la repetición)
    const P = engProf, red = P.red, idle = P.idle, spd = c.spd;
    let target;
    if (c.garage) target = idle + c.spin / 60 * (red - idle) * .95;
    else {
      const free = !c.grounded || c.grind || c.wall || c.slipping || c.neutral, air = !c.grounded || c.grind;   // ruedas libres, patinando o en punto muerto (semáforo): el motor sube con el pedal (en el aire y en la barra no llega al corte: cansaría)
      if (st.cut > 0) st.cut -= dt;
      let wr = Math.abs(c.vf) * GEARS[st.gear] + idle * .6;
      if (c.grounded && !c.grind && st.cut <= 0) {
        if (wr > red * .93 && c.thr && st.gear < GEARS.length - 1) { st.gear++; st.cut = .13; st.sh = .32; A.sfx('shift', true); if (st.tp > .5 && P.turbo) A.sfx('bov'); }
        else if (wr < red * .36 && st.gear > 0) { let g = st.gear; while (g > 0 && Math.abs(c.vf) * GEARS[g] + idle * .6 < red * .36) g--; st.gear = g; st.cut = .08; if (spd > 3) A.sfx('shift', false); }   // reduce de golpe a la marcha que toca (un solo clonc tras un choque o una parada)
        wr = Math.abs(c.vf) * GEARS[st.gear] + idle * .6;
      }
      target = free ? (c.thr ? Math.max(air ? 0 : wr, red * (air ? .62 : c.slipping ? .78 : .72)) : air ? idle * 1.5 : Math.max(idle, wr)) : Math.max(idle, wr);
      if (c.boost > 0) target += 500;
    }
    target = Math.min(target, P.red + 80);
    const up = target > st.rpm; st.sh -= dt; st.rpm += (target - st.rpm) * Math.min(1, dt * (up ? (c.grounded && !c.garage ? 8 : 12) : st.sh > 0 ? 16 : 3.5));
    if (st.cut > 0) st.rpm -= 1800 * dt;
    // corte de inyección al tope: el motor rebota
    st.lim -= dt; let load = c.thr ? 1 : .05; if (c.thr && st.rpm > P.red - 60) { if (st.lim <= 0) { st.lim = .07; st.rpm -= 380; } load = st.lim > .035 ? 0 : 1; }
    if (st.cut > 0) load = 0;
    if (c.boost > 0) load = 1.3;
    st.load += (load - st.load) * Math.min(1, dt * 25);
    // turbo: presión que se carga con carga y vueltas; al soltar, válvula y petardeo
    st.tp = clamp(st.tp + (c.thr ? (st.rpm / P.red) * dt * 1.5 : -dt * 4), 0, 1);
    if (st.thrP && !c.thr && !c.garage && !c.paused) { if (st.tp > .45 && P.turbo) A.sfx('bov'); }   // el petardeo en retención lo hace el propio motor (audio-dsp.js)
    st.thrP = c.thr;
    // a velocidad de crucero el motor se aparta poco a poco (deja sitio a la música); vuelve entero al cambiar, soltar gas o tirar de turbo
    st.calm = c.thr && c.grounded && !c.slipping && !c.garage && st.cut <= 0 && c.boost <= 0 ? Math.min(1, st.calm + dt / 5) : Math.max(0, st.calm - dt * 2.5);
    const slip = c.skid, roll = c.grounded && !c.grind ? clamp(spd / 40, 0, 1.4) : 0;
    return [st.rpm, st.load, st.tp, roll, slip, c.grind ? 1 : 0, c.gMat, c.gSpd || 0, c.gSlide ? 1 : 0, c.wallSpd || 0, c.rot || 0, c.boost > 0 ? 1 : 0, spd, c.air ? 1 : 0, c.balT || 0, c.draft || 0, st.gear, st.calm, wet, surf, cov, wall];
  }
  function carRender(v) {
    const [rpm, load, tp, roll, slip, grind, gMat, gSpd, gSlide, wallSpd, rot, boost, spd, air, balT, draft = 0, gear = 0, calm = 0, wet = 0, surf = 0, cov = 0, wall = 0] = v, P = engProf, r = rpm / P.red, t = now();
    const par = (n, o) => { for (const k in o) n.parameters.get(k).setTargetAtTime(o[k], t, .015); };
    if (engNode) par(engNode, { rpm: rpm * CAR.dop * slowK, load });
    ramp(engG.gain, ENG_VOL * P.vol * (.62 + .38 * Math.min(1, load)) * (1 - .38 * calm) * (grind || air ? .6 : 1) * (boost ? 1.12 : 1) * (inGarage ? .6 : 1), .06);
    ramp(LOOP.whist.gain, P.turbo * tp * tp * (.03 + .13 * Math.min(1, load)) * (1 - .4 * calm), .08); ramp(LOOP.whistF.frequency, 2200 + tp * 3600 + r * 900, .08);
    ramp(LOOP.gear.gain, roll > 0 && P.gear ? P.gear * .02 * (.3 + load) * (1 - .6 * calm) : 0, .06); ramp(LOOP.gearO.frequency, 180 + rpm * .19 + gear * 40, .03);   // dientes rectos: silban con las vueltas
    // neumáticos: resbalan en el suelo o contra la pared; en mojado, tierra o nieve cambian de voz
    if (tireNode) par(tireNode, { slip: wallSpd ? .42 : slip, v: wallSpd || spd, roll: wallSpd ? .8 : clamp(roll, 0, 1) * (A.knobby ? 1.5 : 1) * .8, wet: wallSpd ? 0 : wet, surf: wallSpd ? 0 : surf });
    if (grindNode) par(grindNode, { on: grind, v: gSpd, slide: gSlide, bal: balT }), grind && grindNode.parameters.get('mat').setValueAtTime(gMat, t);
    ramp(LOOP.burn.gain, boost ? .2 : 0, boost ? .05 : .2);
    ramp(LOOP.wall.gain, wallSpd ? .8 : 0, .05); ramp(LOOP.wallF.frequency, 120 + wallSpd * 3, .05);
    ramp(LOOP.whoosh.gain, rot * .55, .04); ramp(LOOP.whooshF.frequency, 380 + rot * 1300, .05);
    const wk = clamp((spd - 14) / 48, 0, 1.3); ramp(LOOP.wind.gain, wk * wk * .55 + air * .12 + boost * .16 + draft * 1.1, .15); ramp(LOOP.windF.frequency, 320 + wk * 700 + air * 250 + draft * 1300, .15);   // en la estela de un rival el viento silba más agudo
    // el sitio: en un túnel el coche retumba; entre paredes, rebota más que en campo abierto
    ramp(tunS.gain, cov * (.22 + .3 * wall), .12); ramp(cityS.gain, .05 + wall * .16 + (surf === 0 && !cov ? .03 : 0), .25);
  }

  // ---- por fotograma ----
  // c: estado del coche (lo arma game.js); env: oyente, barrio, emisores; t: reloj de juego (o de la repetición)
  A.update = (dt, c, env, t) => {
    if (!ac) return;
    L.x = env.lx; L.y = env.ly; L.z = env.lz; const fl = Math.hypot(env.lfx, env.lfz) || 1; L.fx = env.lfx / fl; L.fz = env.lfz / fl;
    // el coche, como fuente: panorama + distancia + Doppler (en la repetición la cámara no le sigue)
    const q = place(env.cx, env.cy, env.cz, 10); CAR.pd = CAR.d; CAR.d = q.d; const cut = env.replay !== replay || env.garage || dt > .1, vr = dt > 0 && !cut ? (CAR.d - CAR.pd) / dt : 0; CAR.dop = clamp(343 / (343 + clamp(vr, -60, 60)), .85, 1.2);
    ramp(carG.gain, q.g, .03); ramp(carPan.pan, q.pan, .03);
    let v;
    if (env.replay) {
      if (!replay || t < rpT) { if (!replay) ramp(revG.gain, .9, .3); cutScene(); replay = true; rpI = 0; while (rpI < AEV.length && AEV.at(rpI)[0] < t) rpI++; }   // entra o vuelve a empezar: salta lo anterior
      while (rpI < AEV.length && AEV.at(rpI)[0] <= t) { const e = AEV.at(rpI++); try { SFX[e[1]](...e[2]); } catch (er) {} }
      if (t < rpT || rpJ >= AREC.length) rpJ = 0; rpT = t; let j = rpJ; while (j < AREC.length - 1 && AREC.at(j + 1)[0] <= t) j++; rpJ = j; v = AREC.length ? AREC.at(j).slice(1) : null;
      if (!v) return;
    } else {
      if (replay) { replay = false; ramp(revG.gain, .55, .3); cutScene(); }
      v = carState(c, dt, env);
      if (!env.frozen) { AREC.push([t, ...v]); AREC.dropWhile(r => r[0] < t - 10.5); AEV.dropWhile(e => e[0] < t - 10.5); }
    }
    slowK += ((env.slow ? .62 : 1) - slowK) * Math.min(1, dt * 9);   // cámara lenta: el motor baja de tono y el mundo se apaga
    inGarage = !!env.garage; carRender(v);
    if (env.pass && !env.replay && c.spd > 17 && !c.garage) A.sfx('pass', env.pass, clamp((c.spd - 12) / 34, .2, 1));
    // modo: jugando o en pausa (mapa, ajustes, foto): en pausa el juego se apaga y se amortigua, la música baja
    const paused = !!env.paused || !!env.hold; if (mode !== (paused ? 'pause' : 'play')) mode = paused ? 'pause' : 'play';
    ramp(play.gain, paused ? 0 : 1, paused ? .06 : .12);   // en pausa el juego calla del todo; la música sigue, baja y como detrás de una puerta (audio-music.js)
    // ambiente por barrio (se funde al cruzar) + altura + mar · circuitos y aeropuerto con su propio paisaje sonoro (AMB_MAP)
    const AM = AMB_MAP[env.ambId] || (env.ambId ? AMB_DEF : null), d = AM ? AM.ev : env.dist, up = clamp((env.ly - 18) / 25, 0, 1), low = 1 - up;
    const w = AM || { city: d === 'centro' ? .25 : .1, leaves: d === 'parque' ? .35 : .03, ind: d === 'poligono' ? .06 : 0 };
    const ngt = 1 - .45 * (env.night || 0); ramp(LOOP.city.gain, (w.city || 0) * low * ngt, .8); ramp(LOOP.leaves.gain, (w.leaves || 0) * low * (.7 + .3 * Math.sin(now() * .4)), .5);
    ramp(LOOP.ind.gain, (w.ind || 0) * low, .8);
    ramp(LOOP.sea.gain, clamp((env.sea || 0) + (w.sea || 0), 0, 1) * (.45 + .3 * Math.sin(now() * .9) * Math.sin(now() * .37)) * low, .3);
    ramp(LOOP.alt.gain, up * .35 + (env.ring ? .1 : 0) + (w.wind || 0) * (.65 + .35 * Math.sin(now() * .23) * Math.sin(now() * .61)), .5); ramp(LOOP.altF.frequency, 250 + up * 300 + (w.wind || 0) * 200, .5);
    const cov = env.cov || 0; ramp(LOOP.rain.gain, clamp(env.rain || 0, 0, 1) * .2 * (1 - .72 * cov), .5); ramp(LOOP.rainF.frequency, cov ? 1400 : 9000, .25);   // la lluvia, la que se ve; bajo techo suena fuera
    ramp(LOOP.jet.gain, ((w.jet || 0) * .7 * low + (env.jet || 0) * .55) * .6, .5);   // env.jet: reactor cercano (aviones que ruedan, aterrizan o despegan); se oye también desde la torre
    ramp(LOOP.jetO.frequency, 3150 + Math.sin(now() * .17) * 40, .5);
    ramp(ambB.gain, env.garage ? .25 : .8, .3);
    if (now() > splashUntil) ramp(world.frequency, paused ? 700 : env.slow ? 1100 : env.garage ? 6000 : env.replay ? 14000 : 20000, .3);
    const live = ac.state === 'running' || (!muted && !document.hidden);
    if (live && !paused) ambEvents(dt, d, up, env.night || 0);
    // muro del límite (no existe en los circuitos: se apaga)
    if (env.holo) { const h = env.holo, k = clamp(1 - h.d / 34, 0, 1), q2 = place(h.x, h.y, h.z, 10); ramp(LOOP.holo.gain, k * k * .22, .1); ramp(LOOP.holoP.pan, q2.pan, .1); } else ramp(LOOP.holo.gain, 0, .1);
    // emisores del mundo
    for (const e of EM.v) e.used = false;
    const tr = (env.traffic || []).map(o => [o, (o.x - L.x) ** 2 + (o.z - L.z) ** 2]).sort((a, b) => a[1] - b[1]).slice(0, 3);
    for (let i = 0; i < 3; i++) if (!tr.some(q => q[0].id === EM.v[i].id)) EM.v[i].id = -1;   // cada coche conserva su voz mientras siga cerca
    tr.forEach(([o]) => { const e = EM.v.find(q => q.kind === 'traffic' && q.id === o.id) || EM.v.find(q => q.kind === 'traffic' && q.id === -1), rc = !!env.race;   // en carrera son rivales: motor de competición (más agudo y abierto) en vez del diésel del tráfico
      EM.set(e, o.x, (o.y ?? 0) + 1, o.z, rc ? .09 : o.tow ? .4 : .3, rc ? 9 : 10);
      const d = Math.hypot(o.x - L.x, o.z - L.z), same = e.id === o.id && dt > 0 && dt < .1, dop = same ? clamp(343 / (343 + clamp((d - e.d) / dt, -70, 70)), .8, 1.25) : 1; e.id = o.id; e.d = d;   // Doppler: se nota al adelantar y al cruzarse
      const gb = Math.max(0, o.v) / 11, fr = rc ? 95 + (gb < 1 ? gb * 85 : 40 + (gb % 1) * 45) + o.v * .7 : 32 + o.v * 3 + (o.tow ? -6 : 0);   // rivales: el tono sube y cae con cada marcha
      ramp(e.o.frequency, fr * dop, rc ? .05 : .2); ramp(e.o2.frequency, fr * .5 * dop, rc ? .05 : .2); ramp(e.f.frequency, rc ? 700 + o.v * 34 : 180 + o.v * 25, .2); });
    if (env.crane) { const c2 = env.crane; EM.set(EM.crane, c2.x, c2.y, c2.z, c2.ready ? .25 : .08, 12); ramp(EM.crane.motor.g.gain, c2.swing ? .5 : 0, .1); ramp(EM.crane.motor.o.frequency, 70 + c2.swing * 60, .1); }
    if (env.boss) { const b = env.boss, bt = now(); EM.set(EM.boss, b.x, 14, b.z, .9, 20); ramp(EM.boss.breath.gain, .6 * Math.max(0, Math.sin(bt * 1.4)) ** 2, .1); ramp(EM.boss.growl.frequency, 38 + Math.sin(bt * .7) * 6, .3); }
    if (env.ringPos) { const r = env.ringPos; EM.set(EM.ring, r.x, r.y, r.z, .25 + (env.ring ? .25 : 0), 20); }
    if (env.apex) { const a = env.apex, f0 = 92 + (a.riding ? 68 : a.ready ? 18 : 0); EM.set(EM.apex, a.x, a.y, a.z, a.riding ? .42 : a.ready ? .22 : .06, 18); ramp(EM.apex.o1.frequency, f0, .12); ramp(EM.apex.o2.frequency, f0 * 1.5, .12); ramp(EM.apex.f.frequency, a.riding ? 920 : a.ready ? 520 : 340, .15); }
    else if (EM.apex) ramp(EM.apex.g.gain, 0, .15);
    for (const e of EM.v) if (!e.used) ramp(e.g.gain, 0, .15);
    MUS.tick(dt, { scene: env.race ? 'race' : env.intro || 'city', hush: !!env.hush, on: !!env.music && live, id: env.ambId || 'ciudad', day: env.day, mult: env.mult || 0, spd: v[12], finalLap: !!env.finalLap, paused, garage: !!env.garage, replay: !!env.replay });
  };
  // corta en seco los sonidos del mundo que aún suenan (colas largas: puente, ballena, rugido…) al cambiar de mapa o entrar/salir de la repetición
  function cutScene() {
    if (!ac) return; const t = now(), ob = sceneB, orv = sceneRv;
    for (const n of [ob, orv]) { n.gain.cancelScheduledValues(t); n.gain.setTargetAtTime(0, t, .03); }
    setTimeout(() => { try { ob.disconnect(); orv.disconnect(); } catch (e) {} }, 400);
    sceneB = G(1); sceneB.connect(sfxB); sceneRv = G(1); sceneRv.connect(revIn);
  }
  // teletransporte (respawn, salida de carrera): motor en primera y al ralentí, sin petardeos ni turbo pendientes
  A.teleport = () => { Object.assign(st, { gear: 0, cut: 0, tp: 0, pops: 0, lim: 0, thrP: false }); st.rpm = engProf.idle; CAR.d = CAR.pd = 8; };
  // cambio de mapa / circuito: además se olvida lo grabado (la repetición no debe traer sonidos del mapa anterior) y se callan emisores y colas
  A.reset = () => {
    A.teleport(); AREC.clear(); AEV.clear(); rpI = rpJ = 0; rpT = -1; AMB.t = 2;
    if (!ac) return; cutScene(); const t = now();
    for (const e of EM.v) { e.g.gain.cancelScheduledValues(t); e.g.gain.setTargetAtTime(0, t, .02); e.g.gain._v = 0; }
    if (EM.apex) { ramp(EM.apex.o1.frequency, 92, .05); ramp(EM.apex.o2.frequency, 138, .05); ramp(EM.apex.f.frequency, 380, .05); }
    for (const k of ['holo', 'wall', 'whoosh', 'wind', 'whist', 'gear', 'burn']) { const g = LOOP[k].gain; g.cancelScheduledValues(t); g.setTargetAtTime(0, t, .02); g._v = 0; }
    if (tireNode) for (const [n, k] of [[tireNode, 'slip'], [tireNode, 'roll'], [grindNode, 'on']]) { const q = n.parameters.get(k); q.cancelScheduledValues(t); q.setValueAtTime(0, t); }
    splashUntil = 0;
  };
  // fuera del juego (selector de mapas, pantalla de inicio): el mundo y el coche callan y suena la música del menú
  // dest: sitio ya elegido que espera el clic de empezar ({ scene, on, day }): suena su música, no la del menú
  A.idle = (dt = .016, dest = null) => {
    if (!ac) return; mode = 'menu';
    ramp(play.gain, 0, .15);
    const live = ac.state === 'running' || (!muted && !document.hidden);
    MUS.tick(dt, dest ? { ...dest, on: dest.on && live } : { scene: 'menu', on: live });
  };
  // ---- sucesos de ambiente al azar (lejanos, con mucha reverb) ----
  const AMB = { t: 2 };
  function ambEvents(dt, d, up, night = 0) {
    AMB.t -= dt; if (AMB.t > 0) return; AMB.t = rnd(2.5, 7); if ((d === 'taller' || d === 'muelle') && Math.random() < .35) d = 'aero';
    const t = now(), a = rnd(0, TAU), far = [L.x + Math.cos(a) * rnd(60, 160), L.y + rnd(5, 20), L.z + Math.sin(a) * rnd(60, 160), 25];
    if (d === 'parque') {
      if (night >= .45) {
        const o = out([L.x + Math.cos(a) * rnd(12, 38), L.y + rnd(1, 6), L.z + Math.sin(a) * rnd(12, 38), 22], .9, .45, 3.0);
        const f = rnd(4100, 4800), bp = F('bandpass', f, 12); bp.connect(o); reap(3.0, bp);
        const bursts = 2 + (Math.random() * 2 | 0);
        for (let b = 0; b < bursts; b++) { const bt = t + b * rnd(.42, .62); for (let i = 0; i < 3; i++) tone(bp, bt + i * .052, { type: i === 1 ? 'triangle' : 'sine', f: f * rnd(.995, 1.005), d: .032, v: rnd(.04, .06), a: .004 }); }
      } else {
        const o = out([L.x + Math.cos(a) * rnd(15, 45), L.y + rnd(4, 10), L.z + Math.sin(a) * rnd(15, 45), 20], .5, .3, 1.8); const n = 3 + Math.random() * 5 | 0, base = rnd(2600, 4200); for (let i = 0; i < n; i++) { const tt = t + i * rnd(.08, .16), f = base * rnd(.9, 1.15); tone(o, tt, { f, f2: f * rnd(1.15, 1.5), d: rnd(.05, .09), v: .12, sweep: .05 }); }
      }
    }   // grillos nocturnos o pájaros de día
    else if (d === 'puerto') { if (Math.random() < .75) { const o = out(far, .9, .4, 2.6); const n = 2 + Math.random() * 3 | 0; for (let i = 0; i < n; i++) { const tt = t + i * rnd(.28, .4), f = rnd(1100, 1400); const b = F('bandpass', 1600, 2.5); b.connect(o); reap(2.6, b); tone(b, tt, { type: 'sawtooth', f, f2: f * .62, d: .3, v: .4, sweep: .28, a: .03 }); } }   // gaviotas
      else { const o = out(far, 1.4, 1.2, 4.5), lp = F('lowpass', 380, 1); lp.connect(o); reap(4.5, lp); for (const f of [69, 69 * 1.26]) tone(lp, t, { type: 'sawtooth', f, d: 1.2, v: .5, a: .3, h: 1.8 }); } }   // sirena de barco
    else if (d === 'poligono') { const o = out(far, .9, .8, 3.2); if (Math.random() < .6) modal(o, t, pick([[[233, 1.2, .6], [587, .8, .4], [1043, .5, .3]], [[180, 1.5, .7], [452, 1, .4], [990, .6, .25]]]), .7); else nz(o, t, { type: 'highpass', f: 2500, d: 1, v: .5, a: .05, h: .4 }); }   // golpes de chapa / aire comprimido
    else if (d === 'taller') { const o = out(far, .8, .9, 3.2);   // hangares: pistola neumática o llave que cae
      if (Math.random() < .55) { const n = 9 + Math.random() * 8 | 0; for (let i = 0; i < n; i++) nz(o, t + i * .055, { type: 'bandpass', f: rnd(1700, 2100), Q: 3, d: .035, v: .5 }); modal(o, t + n * .055, [[1240, .3, .3], [2310, .2, .2]], .3); }
      else for (let i = 0; i < 3; i++) modal(o, t + i * rnd(.13, .2), [[1870, .5, .4], [3120, .35, .25], [4630, .2, .15]], .4 / (i + 1)); }
    else if (d === 'muelle') { const o = out(far, .7, .7, 4.2);   // carga: pitido de marcha atrás o contenedor que se posa
      if (Math.random() < .55) for (let i = 0; i < 5; i++) tone(o, t + i * .7, { type: 'square', f: 1180, d: .3, v: .05, a: .01, h: .2 }); else { thump(o, t, 90, 40, .4, .9); modal(o, t + .02, [[128, 1.1, .6], [311, .7, .35], [742, .4, .2]], .7); } }
    else if (d === 'aero') { if (Math.random() < .45) { const o = out(far, .7, .8, 3.2); for (const [f, dl] of [[659.25, 0], [523.25, .45], [392, .9]]) { tone(o, t + dl, { type: 'triangle', f, d: 1.1, v: .2, a: .005 }); tone(o, t + dl, { f: f * 2.76, d: .4, v: .03 }); } }   // megafonía: ding-dang-dong
      else { const o = out(far, 1.2, 1, 7), lp = F('lowpass', 900, .7); lp.connect(o); reap(7, lp); nz(lp, t, { buf: PINK, type: 'bandpass', f: 300, f2: 1400, Q: .5, d: 3, v: .8, a: 1.5, h: 1.2, sweep: 3.5 }); nz(lp, t, { buf: BROWN, type: 'lowpass', f: 200, d: 3, v: .8, a: 1.5, h: 1.5 }); AMB.t += 4; } }   // avión que despega a lo lejos
    else if (d === 'monte') { if (Math.random() < .7) { const o = out(far, 1, .4, 6); nz(o, t, { buf: PINK, f: 380, f2: rnd(700, 1100), Q: 1.6, d: 2.2, v: .8, a: 1.1, h: .4, sweep: 1.6 }); }   // racha de viento entre peñas
      else { const o = out(far, .7, .9, 3); for (let i = 0; i < 2; i++) { const f = rnd(2300, 2700); tone(o, t + i * .55, { type: 'triangle', f, f2: f * .7, d: .5, v: .12, a: .04, sweep: .45 }); } } }   // águila
    else if (d === 'none') return;
    else if (up < .5) { const o = out(far, .8, .9, 4.5); if (Math.random() < .7) { const b = F('bandpass', 480, 1.5); b.connect(o); reap(1.6, b); for (const f of [pick([400, 440]), pick([500, 550])]) tone(b, t, { type: 'sawtooth', f, d: .25, v: .25, a: .01, h: rnd(.1, .5) }); }   // claxon lejano
      else { const s = ac.createOscillator(); s.type = 'triangle'; const g = G(0), lp = F('lowpass', 1800); chain(s, lp, g, o); for (let k = 0; k < 8; k++) s.frequency.setValueAtTime(k % 2 ? 870 : 650, t + k * .5); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + 1.5); g.gain.linearRampToValueAtTime(0, t + 4); s.start(t); s.stop(t + 4.1); reap(4.3, s, lp, g); } }   // sirena a lo lejos
  }

  const wake = () => { if (ac && (!muted || recDst) && ac.state !== 'running' && ac.state !== 'closed') ac.resume().then(() => MUS.wake()).catch(() => {}); };
  const sleep = () => { if (ac && muted && !recDst && ac.state === 'running') { MUS.sleep(); ac.suspend().catch(() => {}); } };
  A.init = () => {
    if (ac) { wake(); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); } catch (e) { return; }
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}   // iOS: que el interruptor de silencio no apague el juego
    build(); applyVol(); if (muted) sleep(); else wake();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); else if (ac.state === 'running') { MUS.sleep(); ac.suspend().catch(() => {}); } });   // segundo plano: el motor no sigue rugiendo con la pestaña oculta · vuelta / llamada: se reanuda
    for (const ev of ['pointerdown', 'keydown', 'touchend']) addEventListener(ev, () => { wake(); if (!muted) MUS.prime(); }, { passive: true });   // iOS solo reanuda dentro de un gesto
  };
  A.blocked = () => !!ac && !muted && ac.state === 'suspended';   // el navegador aún no deja sonar (el mando no cuenta como gesto)
  A.toggle = () => { muted = !muted; if (ac) { master.gain.setTargetAtTime(muted ? 0 : .9 * VOL.gen, ac.currentTime, .05); if (!muted) { wake(); SFX.ui('mute'); } else setTimeout(sleep, 150); } return muted; };
  A.setMuted = m => { muted = m; if (master) master.gain.value = muted ? 0 : .9 * VOL.gen; };
  function applyVol() { if (!ac) return; const t = ac.currentTime; master.gain.setTargetAtTime(muted ? 0 : .9 * VOL.gen, t, .05); engV.gain.setTargetAtTime(VOL.eng, t, .05); A._cfx.gain.setTargetAtTime(VOL.sfx, t, .05); fxV.gain.setTargetAtTime(VOL.sfx, t, .05); uiB.gain.setTargetAtTime(.7 * VOL.sfx, t, .05); ambV.gain.setTargetAtTime(VOL.amb, t, .05); musB.gain.setTargetAtTime(MUS_VOL * VOL.mus, t, .05); if (recDst) recDst.g.gain.setTargetAtTime(.9 * VOL.gen, t, .05); }
  A.setVol = v => { Object.assign(VOL, v); applyVol(); };
  // grabación: toma la mezcla antes del volumen/silencio (se graba con sonido aunque esté en mute)
  A.recStream = () => { if (!ac) return null; ac.resume().catch(() => {}); if (!recDst) { const g = G(.9 * VOL.gen), d = ac.createMediaStreamDestination(); lim.connect(g); g.connect(d); recDst = { g, d }; } return recDst.d.stream; };
  A._ready = () => ready; A.duckMusic = (k, d) => MUS.duck(k, d); A.musicReady = () => MUS.ready(); A.musicDrop = left => MUS.drop(left); A.SFX = SFX; A.ENGINES = ENGINES; A._st = st; A._tap = () => master; A._dbg = () => ({ LOOP, EM, MUS, engLP, revG, carPan, world, play, ambB, sfxB, musB, uiB });
  return A;
}
