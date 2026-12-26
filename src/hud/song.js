// Drift Flip · qué suena: al entrar un tema en la ciudad, su título unos segundos, como en la radio de un juego de coches (DISENO.md §28).
// Los circuitos y los duelos no lo sacan: ahí la pantalla es de la carrera.
import { LIVE } from '../game/state.js';
const NAMES = { asfalto: 'ASFALTO', neon: 'NEÓN', meta: 'BANDERA', medianoche: 'MEDIANOCHE', peralte: 'PERALTE', hormigon: 'HORMIGÓN', ronda: 'RONDA', nocturna: 'NOCTURNA', derrape: 'CONTRAVOLANTE', neblina: 'NEBLINA', autopista: 'CARRIL RÁPIDO', horizonte: 'HORIZONTE', turbo: 'A FONDO', alba: 'ALBA', ocaso: 'OCASO', embarque: 'EMBARQUE' };
export function createSong({ AU }) {
  const el = document.createElement('div'); el.id = 'song'; el.className = 'hud'; el.hidden = true; el.innerHTML = '<i><s></s><s></s><s></s></i><b></b>'; document.body.append(el);
  let was = null, t = 0;
  return {
    step(dt, free) {   // free: conduciendo por la ciudad, sin menús, duelos ni reto
      if (t > 0 && ((t -= dt) <= .4 || !free)) { el.classList.add('out'); if (t <= 0 || !free) { el.hidden = true; t = 0; } }
      const n = AU.song; if (n === was || !free || !LIVE.running) return; was = n; if (!NAMES[n] || AU.muted) return;
      el.lastChild.textContent = NAMES[n]; el.classList.remove('out'); el.hidden = true; void el.offsetWidth; el.hidden = false; t = 4.4;
    },
  };
}
