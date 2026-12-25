// Drift Flip · la llamada al menú y al globo (DISENO.md §17.7): cuando ya se ha presentado el taller, el botón TAB proyecta los circuitos en holograma. Al abrir
// el menú, la llamada pasa al icono de MUNDO, con el mismo holograma pequeño, hasta que se use. No quita los mandos. Lo que se abra antes no cuenta.
// 'driftflip.llamaMundo': 'nuevo' = aún no toca · 'pide' = llama TAB · 'globo' = llama MUNDO · 'hecho'. ?globo la fuerza. Lo que se ve es CSS (body.mcall, body.mcta).
// Las maquetas de /icons/circuitos.webp son las del globo (src/menu/marks.js), en el orden de ISLANDS: un circuito nuevo pide rehacer la tira.
import { LIVE } from '../game/state.js';

const KEY = 'driftflip.llamaMundo', AFTER = 8;   // s conduciendo tras salir del taller
const FILM = 'driftflip.globo';   // de src/menu/world-select.js: '1' = ya vio los circuitos añadirse al globo

export function createGlobeCall({ sfx, track, raced }) {
  const put = v => { st = v; try { localStorage.setItem(KEY, v); } catch {} };
  const force = /[?&]globo/.test(location.search); let st = null, left = AFTER, old = null; try { st = localStorage.getItem(KEY); old = localStorage.getItem(FILM); } catch {}
  if (!st && /^(nuevo|pide|globo|hecho)$/.test(old)) put(old);   // el 25-12-2026 se guardó unas horas en la clave de la película
  if (force) st = 'pide'; else if (st !== 'hecho' && (old === '1' || raced())) put('hecho');   // ya ha visto el globo con sus circuitos, o los ha corrido
  const known = () => { if (LIVE.globeSeen && !force && st !== 'hecho') { put('hecho'); cls('mcall', false); cls('mcta', false); } };   // lo acaba de ver: si MUNDO llama es que no se ha ido nunca
  const cls = (c, v) => document.body.classList.toggle(c, v);
  return {
    step(dt, section, ready) {   // ready: ya se ha entrado en el taller después de CHISPA
      known(); if (st === 'hecho' || st === 'globo') return;
      if (!ready && st !== 'pide') { if (st !== 'nuevo') put('nuevo'); left = AFTER; return; }
      const free = section === 'ciudad'; if (free && left > 0) left = st === 'pide' ? 0 : left - dt;
      if (free && left <= 0 && st !== 'pide') { put('pide'); sfx('pieza', 4); track('menu_call'); }
      cls('mcall', free && st === 'pide' && !document.body.classList.contains('gcall'));   // nunca con la del taller
    },
    open(on, race, busy) {   // se abre o se cierra el menú · busy: el mapa está enseñando a viajar, y MUNDO espera (salvo si se viene de la llamada del TAB)
      if (!on) return cls('mcta', false); if (race) return;
      const now = st === 'pide'; if (now) { put('globo'); track('menu_opened', { con_llamada: true }); cls('mcall', false); }
      if (st === 'globo' && (now || !busy)) cls('mcta', true);
    },
    used() { if (st === 'globo') { put('hecho'); track('globe_opened'); } cls('mcta', false); },
    get state() { return st; },
  };
}
