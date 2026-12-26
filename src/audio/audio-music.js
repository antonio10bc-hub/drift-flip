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
import duelo from '../music/duelo.mp3?url';   // y estos cuatro, scripts/compone-duelos.mjs
import revancha from '../music/revancha.mp3?url';
import cero from '../music/cero.mp3?url';
import embarque from '../music/embarque.mp3?url';

// root: nota de cada tema (Hz); los acordes de trucos y premios (audio.js: stab) suenan en su tono
const TRACKS = {
  garaje: { url: garaje, root: 164.81 },
  // ciudad y aeropuerto
  asfalto: { url: asfalto, root: 164.81 }, neon: { url: neon, root: 196 }, meta: { url: meta, root: 146.83 },
  medianoche: { url: medianoche, root: 130.81 }, peralte: { url: peralte, root: 174.61 }, hormigon: { url: hormigon, root: 233.08 }, ronda: { url: ronda, root: 146.83 },
  // duelos con los jefes y reto del día, CERO, y el aeropuerto
  duelo: { url: duelo, root: 174.61 }, revancha: { url: revancha, root: 146.83 }, cero: { url: cero, root: 155.56 }, embarque: { url: embarque, root: 196 },
  // ciudad en calma: amanecer y atardecer
  alba: { url: alba, root: 246.94 }, ocaso: { url: ocaso, root: 220 },
  // primera partida: el yermo y la ciudad que se genera (su golpe cae en GENESIS_T)
  yermo: { url: yermo, root: 164.81 }, genesis: { url: genesis, root: 164.81 },
  // circuitos (capadocia está en mi hijaz: los acordes menores de los premios le encajan desde la)
  costa: { url: costa, root: 220 }, tokio: { url: tokio, root: 246.94 }, sabana: { url: sabana, root: 185 }, rio: { url: rio, root: 196 }, capadocia: { url: capadocia, root: 220 },
  yucatan: { url: yucatan, root: 146.83 }, sidney: { url: sidney, root: 164.81 }, everest: { url: everest, root: 130.81 }, muralla: { url: muralla, root: 220 },
};
const CITY = ['asfalto', 'neon', 'meta', 'medianoche', 'peralte', 'hormigon', 'ronda'];
const RACES = { costa: 'costa', tokio: 'tokio', sabana: 'sabana', rio: 'rio', capadocia: 'capadocia', yucatan: 'yucatan', sidney: 'sidney', alpes: 'everest', muralla: 'muralla' };   // cada circuito, su tema
const FADE = 2.2, GENESIS_T = 11.6;
const CERO_T = [0, 8 * 240 / 172, 32 * 240 / 172];   // CERO (compases de scripts/compone-duelos.mjs): dónde rompe el tema al salir en cada fase

export function makeMusic() {
  const M = { root: 164.81, out: null, now: null }, dk = []; let H = null, cur = null, scene = null, open = 0, asleep = true, tryT = 0;
  M.init = h => {   // dos platos para fundir de un tema a otro
    H = h; const { G, F, chain } = h; M.lp = F('lowpass', 900, .5); M.duckG = G(1); M.out = G(.8); chain(M.lp, M.duckG, M.out, h.out);
    for (let i = 0; i < 2; i++) { const el = new Audio(); el.preload = 'none'; el.playsInline = true; const g = G(0); chain(h.ac.createMediaElementSource(el), g, M.lp); dk.push({ el, g, name: null, off: 0, primed: false }); }
  };
  // ciudad: baraja que no repite tema hasta que han sonado todos (ni el último de una vuelta abre la siguiente)
  let bag = [], last = null;
  const peek = () => {
    if (!bag.length) { bag = [...CITY]; for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } if (bag[0] === last) bag.push(bag.shift()); }
    return bag[0];
  };
  // al salir o ponerse el sol, la ciudad se calma: entra despacio el tema tranquilo de esa hora, suena entero y vuelve la baraja.
  // Una vez por amanecer y por atardecer; con un combo grande en marcha espera a que acabe
  let calm = null;
  const sunAt = t => t == null ? null : t > .07 && t < .17 ? 'alba' : t > .49 && t < .68 ? 'ocaso' : null;
  let heavy = 0, air = 0, flown = false, vs = Math.random() < .5;   // air: segundos seguidos en el aeropuerto · vs: qué tema de duelo toca
  const pick = key => { if (key === 'duelo') return (vs = !vs) ? 'duelo' : 'revancha'; if (key === 'cero') return 'cero'; if (key === 'air' && last !== 'embarque') return last = 'embarque'; if (key === 'air') key = 'city'; if (key === 'menu') return 'garaje'; if (key === 'yermo' || key === 'genesis') return key; if (key !== 'city') return RACES[key.slice(5)] || 'meta'; last = peek(); bag.shift(); return last; };
  const fade = (d, v, tc) => { const p = d.g.gain, t = H.now(); p.cancelScheduledValues(t); p.setTargetAtTime(v, t, tc); };
  const play = d => { const p = d.el.play(); if (p) p.catch(() => {}); };   // sin permiso todavía: se reintenta en el siguiente gesto o segundo
  function start(name, tc) {
    if (cur) { fade(cur, 0, tc); cur.off = H.now() + tc * 5; }
    const d = dk.find(q => q !== cur) || dk[0]; d.name = name; d.off = 0; d.el.src = TRACKS[name].url; d.el.preservesPitch = true; d.el.playbackRate = 1; cur = d; M.now = name; M.root = TRACKS[name].root;
    play(d); fade(d, 1, tc * .6);
  }
  // salida del menú: el tema se frena como un plato y se apaga; lo siguiente que suene entra de nuevas
  let leave = 0;
  M.exit = () => { if (!cur) return; leave = .001; cur.el.preservesPitch = false; fade(cur, 0, .38); H.ramp(M.lp.frequency, 420, .3); };
  // la animación de la primera partida: el tema se carga antes, y se coloca para que el golpe caiga cuando falten `left` segundos
  let soon = null; M.ready = () => { soon ||= Object.assign(new Audio(TRACKS.genesis.url), { preload: 'auto' }); };
  M.drop = left => { if (M.now !== 'genesis') return false; const el = cur.el, go = () => { const to = Math.max(0, GENESIS_T - left); if (Math.abs(el.currentTime - to) > .06) el.currentTime = to; }, t0 = performance.now(); if (el.readyState) go(); else el.addEventListener('loadedmetadata', () => { left -= (performance.now() - t0) / 1000; go(); }, { once: true }); return true; };
  Object.defineProperty(M, 'at', { get: () => cur ? cur.el.currentTime : -1 });
  function stop(tc) { if (cur) { fade(cur, 0, tc); cur.off = H.now() + tc * 5; cur = null; M.now = null; } }
  // s: { scene: 'menu' | 'city' | 'race' | 'yermo' | 'genesis', hush: con el filtro cerrado, id: 'race:<circuito>' en carrera, on, duel: '' | 'duelo' | 'cero', fase: persiguiendo a CERO, 1 o 2, air: en el aeropuerto, day: hora del ciclo 0..1, mult, spd, finalLap, paused, garage, replay }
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
    if (key !== scene) { scene = key; const c = sun && sun !== calm; if (c) calm = sun; start(c ? sun : pick(key === 'city' && air > 4 ? 'air' : key), s.scene === 'race' || key === 'genesis' || key === s.duel ? .05 : .45); }
    else if (cur) {
      const el = cur.el;
      if (el.ended || (el.duration && el.currentTime > el.duration - FADE)) start(pick(scene === 'city' && air > 4 ? 'air' : scene), .5);
      else if (el.paused && (tryT -= dt) <= 0) { tryT = 1; play(cur); }
      const rate = s.finalLap ? 1.05 : key === 'city' && s.mult >= 10 ? 1.04 : 1; if (el.playbackRate !== rate) el.playbackRate = rate;   // última vuelta: aprieta el paso
    }
    if (M.now !== 'cero' || !s.fase) heavy = 0;   // CERO: la entrada suena durante la película y el tema rompe justo en el ¡YA!; en la segunda fase, por la parte más bestia
    else if (cur.el.readyState && (heavy !== s.fase || cur.el.currentTime < CERO_T[1])) { const to = CERO_T[heavy === s.fase ? 1 : s.fase]; heavy = s.fase; if (Math.abs(cur.el.currentTime - to) > .06) cur.el.currentTime = to; }
    if (!air) flown = false; else if (key === 'city' && key === scene && air > 8 && !flown && (s.mult || 0) < 3 && !s.paused && !s.garage && !s.replay) { flown = true; if (last !== 'embarque') start(last = 'embarque', 1.2); }   // recién llegado al aeropuerto: su tema entra despacio, una vez por visita
    if (sun !== calm) { if (!sun) calm = null; else if ((s.mult || 0) < 3 && !s.paused && !s.garage && !s.replay) { calm = sun; start(sun, 1.6); } }
    const chill = M.now === 'alba' || M.now === 'ocaso' || M.now === 'yermo', far = s.paused || s.garage || s.hush, k = key === 'genesis' ? 1 : chill ? .8 : s.scene === 'menu' ? .75 : s.scene === 'race' || s.duel ? 1 : Math.min(1, .35 + (s.spd || 0) / 55 + Math.min(s.mult || 0, 5) * .13);
    open += (k - open) * Math.min(1, dt * (k > open ? 2.5 : .5));
    H.ramp(M.lp.frequency, far ? 620 : 1800 + open * open * 15000, far ? .12 : .25); H.ramp(M.out.gain, far ? .5 : s.replay ? .6 : .62 + open * .38 + (key === 'city' && s.mult >= 10 ? .15 : 0), .25);
  };
  M.duck = (k = .4, dur = 1.2) => { if (!H) return; const g = M.duckG.gain, t = H.now(); g.cancelScheduledValues(t); g.setTargetAtTime(k, t, .03); g.setTargetAtTime(1, t + dur, .5); };
  M.sleep = () => { asleep = true; for (const d of dk) d.el.pause(); };   // silencio o segundo plano: no gasta datos ni batería
  M.wake = () => { if (cur && cur.el.paused) play(cur); };
  M.prime = () => {   // iOS: cada plato necesita sonar una vez dentro de un gesto para poder arrancar luego solo
    for (const d of dk) if (!d.primed) { d.primed = true; if (d !== cur) { if (!d.el.src) d.el.src = TRACKS[peek()].url; const p = d.el.play(); if (p) p.then(() => { if (d !== cur) d.el.pause(); }).catch(() => { d.primed = false; }); } }
  };
  return M;
}
