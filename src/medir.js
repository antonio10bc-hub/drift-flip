// Drift Flip · Medición mínima (Vercel Web Analytics). El plan gratuito no guarda eventos propios, pero sí páginas vistas: cada hito se cuenta
// como una página inventada, /juego/<hito>, una sola vez por navegador. Sin datos personales: ni nombre, ni coche, ni puntos.
// Se ve en Vercel → Analytics → Pages. Hitos: primer-truco, 3-minutos, duelo-empieza, duelo-gana, duelo-pierde, ciudad-completa, reto-empieza, reto-gana, amigo-empieza, amigo-gana, comparte-reto, comparte-coche y
// vuelve-1-dia / vuelve (otro día distinto al de la primera visita; este último, una vez por día).
const HOST = 'drift-flip.vercel.app', KEY = 'driftflip.hitos';
export function createMeter() {
  const on = location.hostname === HOST && !navigator.globalPrivacyControl && !/[?&](autotest|debug|piezas)/.test(location.search);
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, M = read();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(M)); return true; } catch { return false; } };
  const send = k => { if (!on) return; window.va ||= function () { (window.vaq ||= []).push(arguments); }; window.va('pageview', { path: '/juego/' + k, route: '/juego/' + k }); };
  const once = k => { if (M[k]) return; M[k] = 1; if (save()) send(k); };   // si no se puede apuntar, no se envía: contaría en cada visita
  const day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
  let secs = 0;
  if (M.d0 === undefined) { M.d0 = M.d = day; save(); }
  else if (M.d !== day) { const n = day - M.d0; M.d = day; if (save()) send(n === 1 ? 'vuelve-1-dia' : 'vuelve'); }
  return { once, drive(dt) { if (secs < 180 && (secs += dt) >= 180) once('3-minutos'); } };
}
