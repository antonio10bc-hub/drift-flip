// Drift Flip · la llamada al taller (DISENO.md §17.10): el botón G se convierte en un holograma con coches y una G que late, hasta que se entra
// en el taller por primera vez. Sale al romper la casa de la meta del parque o, si no se pasa por ahí, tras un minuto por la ciudad.
// 'driftflip.taller': 'pide' = ya ha salido · 'hecho' = ya se ha entrado. Todo lo que se ve es CSS (#qk .ho, body.gcall).
const KEY = 'driftflip.taller', WAIT = 60, AFTER = 1.5;   // s por la ciudad sin romper la casa · s desde que se rompe

export function createGarageCall({ sfx, track }) {
  const get = k => { try { return localStorage.getItem(k); } catch { return null; } }, put = v => { try { localStorage.setItem(KEY, v); } catch {} };
  let st = get(KEY), left = st === 'pide' ? 0 : WAIT, on = false, why = st === 'pide' ? 'otra_visita' : 'minuto';
  if (!st && (get('driftflip.presets') || '[]') !== '[]') put(st = 'hecho');   // con coches guardados, ya conoce el taller
  const show = v => { if (on !== v) document.body.classList.toggle('gcall', on = v); };
  return {
    house() { if (st !== 'hecho' && left > AFTER) { left = AFTER; why = 'casa'; } },
    step(dt, section) {   // la sección de usage(): solo cuenta y solo se ve yendo libre por la ciudad
      if (st === 'hecho') return;
      if (section === 'taller') { track('garage_opened', { con_llamada: st === 'pide' }); put(st = 'hecho'); return show(false); }
      if (section !== 'ciudad') return show(false);
      if ((left -= dt) > 0 || on) return;
      show(true); if (st !== 'pide') { put(st = 'pide'); sfx(); track('garage_call', { por: why }); }
    },
  };
}
