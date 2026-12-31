// Drift Flip · la llamada al taller (DISENO.md §17.10): el botón G se convierte en un holograma con coches y una G que late, hasta que se entra
// en el taller. Sale siempre al ganar a CHISPA (src/start/chispa-tour.js): lo que se entre antes no cuenta.
// 'driftflip.taller': 'nuevo' = aún no ha ganado a CHISPA · 'pide' = ya ha salido · 'hecho' = ya se ha entrado. Todo lo que se ve es CSS (#qk .ho, body.gcall).
const KEY = 'driftflip.taller', WAIT = 60, AFTER = 1.5;   // s por la ciudad de quien ya había corrido y nunca ha entrado · s desde que acaba el duelo

export function createGarageCall({ sfx, track }) {
  const get = k => { try { return localStorage.getItem(k); } catch { return null; } }, put = v => { st = v; try { localStorage.setItem(KEY, v); } catch {} };
  let st = get(KEY), left = st === 'pide' ? 0 : st === 'nuevo' ? AFTER : WAIT, on = false, why = st === 'pide' ? 'otra_visita' : st === 'nuevo' ? 'chispa' : 'minuto';
  if (!st && (get('driftflip.presets') || '[]') !== '[]') put('hecho');   // con coches guardados, ya conoce el taller
  const show = v => { if (on !== v) document.body.classList.toggle('gcall', on = v); };
  return {
    get done() { return st === 'hecho'; }, now() { left = 0; },   // now: sin esperar más (CHISPA ya lo está pidiendo)
    step(dt, section, rookie) {   // rookie: sin ganar a CHISPA · la sección de usage(): solo cuenta y solo se ve yendo libre por la ciudad
      if (rookie) { if (st !== 'nuevo') put('nuevo'); left = AFTER; why = 'chispa'; return show(false); }
      if (st === 'hecho') return;
      if (section === 'taller') { track('garage_opened', { con_llamada: st === 'pide' }); put('hecho'); return show(false); }
      if (section !== 'ciudad') return show(false);
      if ((left -= dt) > 0 || on) return;
      show(true); if (st !== 'pide') { put('pide'); sfx(); track('garage_call', { por: why }); }
    },
  };
}
