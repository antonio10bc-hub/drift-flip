// Drift Flip · ¿es la primera partida? (DISENO.md §25). Va aparte de src/start/inicio.js, que solo se carga si hace falta.
// 'driftflip.inicio': 'en curso' desde que se entra al yermo · 'hecho' cuando la ciudad empieza a generarse.
// ?primera la fuerza (para verla otra vez) y ?primera=0 la quita.
const KEY = 'driftflip.inicio', q = new URLSearchParams(location.search);
export function isFirst() {
  if (q.has('autotest') || q.has('piezas')) return false;
  if (q.has('primera')) return q.get('primera') !== '0';
  try {
    const L = localStorage, v = L.getItem(KEY);
    if (v) return v !== 'hecho';
    // quien ya jugaba antes de que existiera esto: tiene mapa elegido o puntos (driftflip.best se guarda al salir aunque valga 0)
    const best = JSON.parse(L.getItem('driftflip.best') || '{}');
    return !L.getItem('driftflip.mundo') && !(best.score > 0);
  } catch (e) { return false; }   // sin almacenamiento no se podría recordar: saldría siempre
}
export function markFirst(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
