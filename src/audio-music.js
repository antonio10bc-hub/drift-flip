// ---------- Drift Flip · música ----------
// Temas originales en src/music (se cargan al primer uso, nunca en silencio) encadenados con fundido. La música acompaña:
// se abre con la velocidad y el combo, se queda «detrás de una puerta» en pausa y en el taller, y se aparta en premios y golpes grandes.
import asfalto from './music/asfalto.mp3?url';
import neon from './music/neon.mp3?url';
import meta from './music/meta.mp3?url';
import garaje from './music/garaje.mp3?url';

// root: nota de cada tema (Hz); los acordes de trucos y premios (audio.js: stab) suenan en su tono
const TRACKS = { asfalto: { url: asfalto, root: 164.81 }, neon: { url: neon, root: 196 }, meta: { url: meta, root: 146.83 }, garaje: { url: garaje, root: 164.81 } };
const LISTS = { city: ['asfalto', 'neon'], race: ['meta', 'asfalto'], menu: ['garaje'] };
const FADE = 2.2;

export function makeMusic() {
  const M = { root: 164.81, out: null, now: null }, dk = [], idx = { city: 0, race: 0, menu: 0 }; let H = null, cur = null, scene = null, open = 0, asleep = true, tryT = 0;
  M.init = h => {   // dos platos para fundir de un tema a otro
    H = h; const { G, F, chain } = h; M.lp = F('lowpass', 900, .5); M.duckG = G(1); M.out = G(.8); chain(M.lp, M.duckG, M.out, h.out);
    for (let i = 0; i < 2; i++) { const el = new Audio(); el.preload = 'none'; el.playsInline = true; const g = G(0); chain(h.ac.createMediaElementSource(el), g, M.lp); dk.push({ el, g, name: null, off: 0, primed: false }); }
  };
  const fade = (d, v, tc) => { const p = d.g.gain, t = H.now(); p.cancelScheduledValues(t); p.setTargetAtTime(v, t, tc); };
  const play = d => { const p = d.el.play(); if (p) p.catch(() => {}); };   // sin permiso todavía: se reintenta en el siguiente gesto o segundo
  function start(name, tc) {
    if (cur) { fade(cur, 0, tc); cur.off = H.now() + tc * 5; }
    const d = dk.find(q => q !== cur) || dk[0]; d.name = name; d.off = 0; d.el.src = TRACKS[name].url; d.el.playbackRate = 1; cur = d; M.now = name; M.root = TRACKS[name].root;
    play(d); fade(d, 1, tc * .6);
  }
  function stop(tc) { if (cur) { fade(cur, 0, tc); cur.off = H.now() + tc * 5; cur = null; M.now = null; } }
  // s: { scene: 'menu' | 'city' | 'race', on, mult, spd, finalLap, paused, garage, replay }
  M.tick = (dt, s) => {
    if (!H) return; const t = H.now();
    for (const d of dk) if (d.off && t > d.off) { d.off = 0; d.el.pause(); }
    if (!s.on) { if (cur) stop(.12); scene = null; return; }   // semáforo: silencio; el tema entra con el ¡YA!
    if (asleep) asleep = false;
    if (s.scene !== scene) { scene = s.scene; const L = LISTS[scene]; start(L[idx[scene] % L.length], scene === 'race' ? .05 : .45); }
    else if (cur) {
      const el = cur.el;
      if (el.ended || (el.duration && el.currentTime > el.duration - FADE)) { const L = LISTS[scene]; start(L[++idx[scene] % L.length], .5); }
      else if (el.paused && (tryT -= dt) <= 0) { tryT = 1; play(cur); }
      const rate = s.finalLap ? 1.05 : 1; if (el.playbackRate !== rate) el.playbackRate = rate;   // última vuelta: aprieta el paso
    }
    const far = s.paused || s.garage, k = s.scene === 'menu' ? .75 : s.scene === 'race' ? 1 : Math.min(1, .35 + (s.spd || 0) / 55 + Math.min(s.mult || 0, 5) * .13);
    open += (k - open) * Math.min(1, dt * (k > open ? 2.5 : .5));
    H.ramp(M.lp.frequency, far ? 620 : 1800 + open * open * 15000, far ? .12 : .25); H.ramp(M.out.gain, far ? .5 : s.replay ? .6 : .62 + open * .38, .25);
  };
  M.duck = (k = .4, dur = 1.2) => { if (!H) return; const g = M.duckG.gain, t = H.now(); g.cancelScheduledValues(t); g.setTargetAtTime(k, t, .03); g.setTargetAtTime(1, t + dur, .5); };
  M.sleep = () => { asleep = true; for (const d of dk) d.el.pause(); };   // silencio o segundo plano: no gasta datos ni batería
  M.wake = () => { if (cur && cur.el.paused) play(cur); };
  M.prime = () => {   // iOS: cada plato necesita sonar una vez dentro de un gesto para poder arrancar luego solo
    for (const d of dk) if (!d.primed) { d.primed = true; if (d !== cur) { if (!d.el.src) d.el.src = TRACKS[LISTS.city[0]].url; const p = d.el.play(); if (p) p.then(() => { if (d !== cur) d.el.pause(); }).catch(() => { d.primed = false; }); } }
  };
  return M;
}
