// ---------- Drift Flip · música ----------
// Temas originales en src/music (se cargan al primer uso, nunca en silencio) encadenados con fundido. La música acompaña:
// se abre con la velocidad y el combo, se queda «detrás de una puerta» en pausa y en el taller, y se aparta en premios y golpes grandes.
import asfalto from '../music/asfalto.mp3?url';
import neon from '../music/neon.mp3?url';
import meta from '../music/meta.mp3?url';
import garaje from '../music/garaje.mp3?url';
import costa from '../music/costa.mp3?url';
import tokio from '../music/tokio.mp3?url';
import sabana from '../music/sabana.mp3?url';
import rio from '../music/rio.mp3?url';
import capadocia from '../music/capadocia.mp3?url';
import yucatan from '../music/yucatan.mp3?url';
import sidney from '../music/sidney.mp3?url';
import everest from '../music/everest.mp3?url';
import muralla from '../music/muralla.mp3?url';
import medianoche from '../music/medianoche.mp3?url';
import peralte from '../music/peralte.mp3?url';
import hormigon from '../music/hormigon.mp3?url';
import ronda from '../music/ronda.mp3?url';
import alba from '../music/alba.mp3?url';
import ocaso from '../music/ocaso.mp3?url';
import yermo from '../music/yermo.m4a?url';   // estos dos los compone scripts/compone-intro.mjs
import genesis from '../music/genesis.m4a?url';
import cero from '../music/cero.mp3?url';   // estos dos, scripts/compone-duelos.mjs
import embarque from '../music/embarque.mp3?url';
import callejero from '../music/callejero.mp3?url';   // los de los jefes, scripts/compone-jefes.mjs
import electrico from '../music/electrico.mp3?url';
import pesado from '../music/pesado.mp3?url';
import oriental from '../music/oriental.mp3?url';
import aereo from '../music/aereo.mp3?url';
import nocturna from '../music/nocturna.mp3?url';   // y los nuevos de la ciudad, scripts/compone-ciudad.mjs
import derrape from '../music/derrape.mp3?url';
import neblina from '../music/neblina.mp3?url';
import autopista from '../music/autopista.mp3?url';
import horizonte from '../music/horizonte.mp3?url';
import turbo from '../music/turbo.mp3?url';

// root: nota de cada tema (Hz); los acordes de trucos y premios (audio.js: stab) suenan en su tono · g: dB para que todos suenen igual de fuerte (medido: -9 LUFS)
// bpm: todos los temas son un número entero de compases, de punta a punta: con él, el siguiente entra en el primer golpe del último compás (rio no lo lleva: su compás no está claro)
// mot: compases del tema que dejan hueco para que el jefe meta su melodía (places.js: JEFES)
const TRACKS = {
  garaje: { url: garaje, root: 164.81, bpm: 90, g: .3 },
  // ciudad y aeropuerto
  asfalto: { url: asfalto, root: 164.81, bpm: 126, g: -.3 }, neon: { url: neon, root: 196, bpm: 145 }, meta: { url: meta, root: 146.83, bpm: 150, g: -.3 },
  medianoche: { url: medianoche, root: 130.81, bpm: 147, g: -.8 }, peralte: { url: peralte, root: 174.61, bpm: 132, g: -.2 }, hormigon: { url: hormigon, root: 233.08, bpm: 130, g: -.6 }, ronda: { url: ronda, root: 146.83, bpm: 122, g: -.5 },
  nocturna: { url: nocturna, root: 138.59, bpm: 132 }, derrape: { url: derrape, root: 196, bpm: 142 }, neblina: { url: neblina, root: 220, bpm: 130, g: .3 }, autopista: { url: autopista, root: 185, bpm: 174 }, horizonte: { url: horizonte, root: 130.81, bpm: 172 }, turbo: { url: turbo, root: 207.65, bpm: 176 },
  // duelos con los jefes (uno por carácter) y reto del día, CERO, y el aeropuerto
  callejero: { url: callejero, root: 174.61, bpm: 148, mot: [9, 19, 21, 45] }, electrico: { url: electrico, root: 220, bpm: 160, mot: [9, 21, 37, 41] }, pesado: { url: pesado, root: 146.83, bpm: 132, mot: [2, 6, 18, 41] },
  oriental: { url: oriental, root: 164.81, bpm: 150, mot: [9, 19, 21, 45] }, aereo: { url: aereo, root: 246.94, bpm: 174, mot: [9, 30, 31, 55] },
  cero: { url: cero, root: 155.56, g: .4 }, embarque: { url: embarque, root: 196, bpm: 112 },
  // ciudad en calma: amanecer y atardecer
  alba: { url: alba, root: 246.94, bpm: 84 }, ocaso: { url: ocaso, root: 220, bpm: 76 },
  // primera partida: el yermo y la ciudad que se genera (su golpe cae en GENESIS_T)
  yermo: { url: yermo, root: 164.81 }, genesis: { url: genesis, root: 164.81 },
  // circuitos (capadocia está en mi hijaz: los acordes menores de los premios le encajan desde la)
  costa: { url: costa, root: 220, bpm: 160, g: -.5 }, tokio: { url: tokio, root: 246.94, bpm: 156, g: -1.1 }, sabana: { url: sabana, root: 185, bpm: 134 }, rio: { url: rio, root: 196, g: -.6 }, capadocia: { url: capadocia, root: 220, bpm: 130, g: -.6 },
  yucatan: { url: yucatan, root: 146.83, bpm: 83 }, sidney: { url: sidney, root: 164.81, bpm: 164, g: -.5 }, everest: { url: everest, root: 130.81, bpm: 148, g: -.4 }, muralla: { url: muralla, root: 220, bpm: 144, g: -.2 },
};
const CITY = ['asfalto', 'neon', 'meta', 'medianoche', 'peralte', 'hormigon', 'ronda', 'nocturna', 'derrape', 'neblina', 'autopista', 'horizonte', 'turbo'];
const NOCHE = ['nocturna', 'neblina', 'medianoche', 'derrape'], PRISA = ['turbo', 'autopista', 'horizonte', 'asfalto'];   // con quién sigue la baraja de noche, y cuando llevas un rato a fondo
const FAM = { callejero: ['chispa', 'brasa'], electrico: ['neon', 'rayo', 'pixel'], pesado: ['oxido', 'titan', 'iman'], oriental: ['cobra', 'menta', 'farol'], aereo: ['marea', 'ciclon', 'turbina', 'helice'] }, DUELOS = Object.keys(FAM);   // cada jefe, el tema de su carácter
const themeOf = id => DUELOS.find(k => FAM[k].includes(id));
const RACES = { costa: 'costa', tokio: 'tokio', sabana: 'sabana', rio: 'rio', capadocia: 'capadocia', yucatan: 'yucatan', sidney: 'sidney', alpes: 'everest', muralla: 'muralla' };   // cada circuito, su tema
const FADE = 2.2, GENESIS_T = 11.6;
const CERO_T = [0, 8 * 240 / 172, 32 * 240 / 172];   // CERO (compases de scripts/compone-duelos.mjs): dónde rompe el tema al salir en cada fase

export function makeMusic() {
  const M = { root: 164.81, out: null, now: null }, dk = []; let H = null, cur = null, scene = null, open = 0, asleep = true, tryT = 0;
  M.init = h => {   // dos platos para fundir de un tema a otro
    H = h; const { G, F, chain } = h; M.lp = F('lowpass', 900, .5); M.duckG = G(1); M.out = G(.8); chain(M.lp, M.duckG, M.out, h.out);
    for (let i = 0; i < 2; i++) { const el = new Audio(); el.preload = 'none'; el.playsInline = true; const g = G(0), f = F('lowpass', 20000, .3); chain(h.ac.createMediaElementSource(el), f, g, M.lp); dk.push({ el, g, f, name: null, off: 0, primed: false }); }
  };
  // ciudad: baraja que no repite tema hasta que han sonado todos (ni el último de una vuelta abre la siguiente)
  let bag = [], last = null, night = false, pace = 0;
  let nx = null;   // el que viene en la ciudad, ya elegido y cargado en el otro plato
  const peek = () => {
    if (nx && bag.includes(nx)) { bag.unshift(...bag.splice(bag.indexOf(nx), 1)); return nx; }
    if (!bag.length) { bag = [...CITY]; for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } if (bag[0] === last) bag.push(bag.shift()); }
    const mood = night ? NOCHE : pace > 27 ? PRISA : null, i = mood ? bag.findIndex(n => mood.includes(n) && n !== last) : -1; if (i > 0) bag.unshift(...bag.splice(i, 1));
    return bag[0];
  };
  // al salir o ponerse el sol, la ciudad se calma: entra despacio el tema tranquilo de esa hora, suena entero y vuelve la baraja.
  // Una vez por amanecer y por atardecer; con un combo grande en marcha espera a que acabe
  let calm = null;
  const sunAt = t => t == null ? null : t > .07 && t < .17 ? 'alba' : t > .49 && t < .68 ? 'ocaso' : null;
  let heavy = 0, air = 0, flown = false, vs = Math.floor(Math.random() * 5), back = null, bar = -1;   // air: segundos seguidos en el aeropuerto · vs: qué tema toca en el reto del día · back: por dónde iba la ciudad al empezar un duelo · bar: compás del tema de un jefe
  const pick = key => { if (key.startsWith('duelo')) return themeOf(key.slice(6)) || DUELOS[vs = (vs + 1) % 5]; if (key === 'cero') return 'cero'; if (key === 'air' && last !== 'embarque') return last = 'embarque'; if (key === 'air') key = 'city'; if (key === 'menu') return 'garaje'; if (key === 'yermo' || key === 'genesis') return key; if (key !== 'city') return RACES[key.slice(5)] || 'meta'; last = peek(); nx = null; bag.shift(); return last; };
  const fade = (d, v, tc) => { const p = d.g.gain, t = H.now(); p.cancelScheduledValues(t); p.setTargetAtTime(v, t, tc); };
  const play = d => { const p = d.el.play(); if (p) p.catch(() => {}); };   // sin permiso todavía: se reintenta en el siguiente gesto o segundo
  const level = d => 10 ** ((TRACKS[d.name].g || 0) / 20);
  function start(name, tc, at = 0, inn = tc * .6) {   // el que sale se va cerrando mientras se apaga, como en una mesa de mezclas; at: por dónde empieza · inn: lo que tarda en entrar
    const t = H.now(); if (cur) { fade(cur, 0, tc); cur.off = t + tc * 5; if (tc > .2) cur.f.frequency.setTargetAtTime(240, t, tc * .7); }
    const d = dk.find(q => q !== cur) || dk[0], el = d.el; const ready = d.name === name && d.set && el.readyState > 0; if (d.name !== name || !d.set) el.src = TRACKS[name].url; d.name = name; d.off = 0; d.set = false; el.preservesPitch = true; el.playbackRate = 1; d.cued = d.due = false; cur = d; M.now = name; M.root = TRACKS[name].root; bar = -1;
    d.f.frequency.cancelScheduledValues(t); d.f.frequency.setValueAtTime(20000, t); if (at) { const go = () => { if (d.name === name && el.duration > at) el.currentTime = at; }; if (ready) go(); else el.addEventListener('loadedmetadata', go, { once: true }); }
    play(d); fade(d, level(d), inn);
  }
  // unos segundos antes de acabar un tema, el siguiente se carga ya en el plato libre, para que entre en el golpe y no cuando llegue de la red
  const cue = name => { const d = dk.find(q => q !== cur); if (!d || d.off || d.set && d.name === name) return; d.name = name; d.set = true; d.el.src = TRACKS[name].url; d.el.preload = 'auto'; };
  const tail = n => TRACKS[n].bpm ? 240 / TRACKS[n].bpm + .03 : FADE;   // lo que dura su último compás
  // el tema de un jefe se pide al acercarte a él, para que entre con el golpe del reto y no medio segundo tarde
  let near = ''; M.near = id => { const n = id && themeOf(id); if (n && n !== near && !asleep) { near = n; Object.assign(new Audio(TRACKS[n].url), { preload: 'auto' }); } };
  M.bossRoot = id => TRACKS[themeOf(id)]?.root; M.onMotif = null;   // onMotif(jefe, dentro de cuántos segundos, cuánto dura una semicorchea)
  // salida del menú: el tema se frena como un plato y se apaga; lo siguiente que suene entra de nuevas
  let leave = 0;
  M.exit = () => { if (!cur) return; leave = .001; cur.el.preservesPitch = false; fade(cur, 0, .38); H.ramp(M.lp.frequency, 420, .3); };
  // la animación de la primera partida: el tema se carga antes, y se coloca para que el golpe caiga cuando falten `left` segundos
  let soon = null; M.ready = () => { soon ||= Object.assign(new Audio(TRACKS.genesis.url), { preload: 'auto' }); };
  M.drop = left => { if (M.now !== 'genesis') return false; const el = cur.el, go = () => { const to = Math.max(0, GENESIS_T - left); if (Math.abs(el.currentTime - to) > .06) el.currentTime = to; }, t0 = performance.now(); if (el.readyState) go(); else el.addEventListener('loadedmetadata', () => { left -= (performance.now() - t0) / 1000; go(); }, { once: true }); return true; };
  Object.defineProperty(M, 'at', { get: () => cur ? cur.el.currentTime : -1 });
  function stop(tc) { if (cur) { fade(cur, 0, tc); cur.off = H.now() + tc * 5; cur = null; M.now = null; } }
  // s: { scene: 'menu' | 'city' | 'race' | 'yermo' | 'genesis', hush: con el filtro cerrado, id: 'race:<circuito>' en carrera, on, duel: '' | 'duelo:<jefe>' (sin jefe en el reto del día) | 'cero', fase: persiguiendo a CERO o contra su dron gigante, 1 o 2, war: su enfado mientras vuelas, 0..6, air: en el aeropuerto, day: hora del ciclo 0..1, mult, spd, finalLap, paused, garage, replay }
  M.tick = (dt, s) => {
    if (!H) return; const t = H.now();
    for (const d of dk) if (d.off && t > d.off) { d.off = 0; d.el.pause(); }
    if (leave) {
      if (s.scene === 'menu' && s.on && leave < 5) { leave += dt; if (cur) cur.el.playbackRate = Math.max(.35, 1 - leave * .75); return; }
      leave = 0; scene = null;
    }
    if (!s.on) { if (cur) stop(.12); scene = null; return; }   // semáforo: silencio; el tema entra con el ¡YA!
    if (asleep) asleep = false;
    let key = s.scene === 'race' ? s.id : s.scene; if (key === 'city' && scene === 'genesis' && cur && !cur.el.ended && !(cur.el.currentTime > cur.el.duration - FADE)) key = 'genesis';   // ya en la ciudad, el tema de la animación suena hasta el final
    // un duelo manda sobre la ciudad y entra de golpe; el aeropuerto tiene el suyo
    air = s.air ? Math.min(20, air + dt) : Math.max(0, air - dt);
    if (key === 'city' && s.duel) key = s.duel;
    const sun = key === 'city' ? sunAt(s.day) : calm;
    night = s.day != null && (s.day > .68 || s.day < .07); pace += ((s.spd || 0) - pace) * Math.min(1, dt / 12); if (key !== 'city' && !s.duel) back = null;
    if (key !== scene && key === s.duel && scene === 'city' && cur) back = { n: M.now, t: cur.el.currentTime, left: cur.el.duration - cur.el.currentTime };
    if (key === 'city' && key !== scene && back) { const b = back; back = null; if (b.left > 24 && CITY.includes(b.n)) { scene = key; start(b.n, 1, Math.max(.01, b.t - .4)); } }   // acaba el duelo: la ciudad sigue por donde iba
    if (key !== scene) { scene = key; const c = sun && sun !== calm; if (c) calm = sun; start(c ? sun : pick(key === 'city' && air > 4 ? 'air' : key), s.scene === 'race' || key === 'genesis' || key === s.duel ? .05 : .45); }
    else if (cur) {
      const el = cur.el;
      const left = el.ended ? 0 : el.duration ? el.duration - el.currentTime : 99, to = scene === 'city' && air > 4 ? 'air' : scene;
      if (left < 14 && !cur.cued) { cur.cued = true; if (to === 'city' || to === 'genesis') cue(nx = peek()); else if (scene !== 'city') cue(cur.name); }
      const go = left - tail(cur.name), d = cur, sc = scene, next = () => { d.due = false; if (cur === d && scene === sc) start(pick(to), .5, 0, TRACKS[d.name].bpm ? .02 : .3); };
      if (go <= 0) next(); else if (go < .35 && !d.due && !el.paused) { d.due = true; setTimeout(() => { if (d.due && !el.paused) next(); d.due = false; }, go * 1000 / el.playbackRate); }   // con reloj propio: el golpe no espera al siguiente fotograma
      else if (el.paused && (tryT -= dt) <= 0) { tryT = 1; play(cur); }
      const rate = s.finalLap ? 1.05 : key === 'city' && s.mult >= 10 || s.war >= 4 ? 1.04 : 1; if (el.playbackRate !== rate) el.playbackRate = rate;   // última vuelta: aprieta el paso
    }
    const T = cur && TRACKS[cur.name]; if (T?.mot && s.duel && !s.paused && !s.replay && M.onMotif) {   // el jefe mete su melodía en los huecos de su tema, a compás
      const B = 240 / T.bpm, x = cur.el.currentTime + .14, b = Math.floor(x / B); if (b !== bar) { if (bar >= 0 && T.mot.includes(b)) M.onMotif(s.duel.slice(6), Math.max(0, (b * B - cur.el.currentTime) / cur.el.playbackRate), B / 16); bar = b; }
    }
    if (M.now !== 'cero' || !s.fase) heavy = 0;   // CERO: la entrada suena durante la película y el tema rompe justo en el ¡YA!; en la segunda fase, por la parte más bestia
    else if (cur.el.readyState && (heavy !== s.fase || cur.el.currentTime < CERO_T[1])) { const to = CERO_T[heavy === s.fase ? 1 : s.fase]; heavy = s.fase; if (Math.abs(cur.el.currentTime - to) > .06) cur.el.currentTime = to; }
    if (!air) flown = false; else if (key === 'city' && key === scene && air > 8 && !flown && (s.mult || 0) < 3 && !s.paused && !s.garage && !s.replay) { flown = true; if (last !== 'embarque') start(last = 'embarque', 1.2); }   // recién llegado al aeropuerto: su tema entra despacio, una vez por visita
    if (sun !== calm) { if (!sun) calm = null; else if ((s.mult || 0) < 3 && !s.paused && !s.garage && !s.replay) { calm = sun; start(sun, 1.6); } }
    const chill = M.now === 'alba' || M.now === 'ocaso' || M.now === 'yermo', far = s.paused || s.garage || s.hush, k = key === 'genesis' ? 1 : chill ? .8 : s.scene === 'menu' ? .75 : s.scene === 'race' || s.duel ? 1 : Math.min(1, .35 + (s.spd || 0) / 55 + Math.min(s.mult || 0, 5) * .13 + (s.war || 0) * .12);   // war: el enfado de CERO la va abriendo
    open += (k - open) * Math.min(1, dt * (k > open ? 2.5 : .5));
    H.ramp(M.lp.frequency, far ? 620 : 1800 + open * open * 15000, far ? .12 : .25); H.ramp(M.out.gain, far ? .5 : s.replay ? .6 : .62 + open * .38 + (key === 'city' ? Math.max(s.mult >= 10 ? .15 : 0, (s.war || 0) * .03) : 0), .25);
  };
  M.duck = (k = .4, dur = 1.2) => { if (!H) return; const g = M.duckG.gain, t = H.now(); g.cancelScheduledValues(t); g.setTargetAtTime(k, t, .03); g.setTargetAtTime(1, t + dur, .5); };
  M.sleep = () => { asleep = true; for (const d of dk) d.el.pause(); };   // silencio o segundo plano: no gasta datos ni batería
  M.wake = () => { if (cur && cur.el.paused) play(cur); };
  M.prime = () => {   // iOS: cada plato necesita sonar una vez dentro de un gesto para poder arrancar luego solo
    for (const d of dk) if (!d.primed) { d.primed = true; if (d !== cur) { if (!d.el.src) d.el.src = TRACKS[peek()].url; const p = d.el.play(); if (p) p.then(() => { if (d !== cur) d.el.pause(); }).catch(() => { d.primed = false; }); } }
  };
  return M;
}
