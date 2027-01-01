// Drift Flip · HITOS DE PUNTOS (DISENO.md §29.7): al llegar a una cifra redonda de puntos históricos sale el cartel grande (src/hud/result.js) con tu coche
// y tu puesto en el ranking mundial. Espera su turno: solo sale conduciendo libre por la ciudad y con la pantalla limpia de avisos.
import { fmt } from '../core/dom.js';

const M = 1e6, STEPS = [1e5, 5e5, ...[1, 2, 3, 4, 5, 10, 20, 30, 40, 50, 75, 100, 200, 500, 1000, 2000, 5000, 10000].map(n => n * M)];
const KEY = 'driftflip.puntos', CALM = 1.2, WAIT = 4, OLD = 60;   // CALM: s seguidos sin ningún aviso · WAIT: s que se espera al servidor; si no llega, sale sin puesto · OLD: s que vale un puesto ya pedido
// lo que también anuncia algo: con cualquiera a la vista, el hito espera
const OTHERS = ['#trick', '#combo', '#pop', '#res', '#bnew', '#wfx', '#din', '#fin', '#ctip', '#riv', '#duel', '#song', '#clsban', '#dlg', '#rts', '#zn.on'].join();
const seen = e => { if (e.hidden) return false; const c = getComputedStyle(e); return c.display !== 'none' && c.visibility !== 'hidden' && +c.opacity > .05 && !!e.textContent.trim(); };
const title = n => n < M ? `¡${n / 1000}.000!` : n === M ? '¡1 MILLÓN!' : `¡${n / M} MILLONES!`;

// pts(): puntos históricos · rank(): promesa con la respuesta del ranking · show(datos del cartel) · up(): el cartel sigue puesto · sfx · track
export function createMilestone({ pts, rank, show, up, sfx, track }) {
  const top = () => { const p = pts(); return STEPS.findLast(n => n <= p) || 0; };
  let done = null; try { done = JSON.parse(localStorage.getItem(KEY)); } catch {}
  const save = n => { done = n; try { localStorage.setItem(KEY, n); } catch {} };
  if (!Number.isFinite(done)) save(top());   // quien ya jugaba: lo que tenía no se celebra ahora, el siguiente sí
  let calm = 0, look = 0, mine = false, ask = null;   // ask: { t, pos, ok } la pregunta al servidor
  return {
    get on() { return mine && up(); },
    step(dt, free) {   // conduciendo · free: libre por la ciudad, sin duelos, guía ni barrios nuevos
      if (mine && !up()) mine = false; if (ask) ask.t += dt;
      const n = top(); if (n <= done) return;
      if (!free) { calm = 0; return; }
      if ((look -= dt) <= 0) { look = .1; if ([...document.querySelectorAll(OTHERS)].some(seen)) calm = 0; else calm += .1; }
      if (!calm) return;
      if (!ask || ask.t > OLD) { const a = ask = { t: 0, pos: 0, ok: false }; rank().then(r => { a.pos = r?.yo?.n || 0; }, () => {}).finally(() => { a.ok = true; }); }
      if (calm < CALM || !ask.ok && ask.t < WAIT) return;
      const pos = ask.pos; save(n); ask = null; calm = 0; mine = true; sfx();
      show({ kind: 'win', ok: true, title: title(n), top: '¡WOW, VAYA PUNTOS!', ic: 'trophies', color: '#ffd21f', name: pos ? 'Nº ' + fmt(pos) : '', say: pos ? 'DEL MUNDO' : '' }); track(n, pos);
    },
  };
}
