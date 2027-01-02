// Drift Flip · MENÚ DE HISTORIA (solo en el servidor de desarrollo, ver vite.config.js) · parte que va antes que el juego.
// Con ?escena=… la partida es de prueba: lo guardado de verdad se lee, pero lo que se cambie vive solo en memoria. Al salir, el progreso está como estaba.
// La columna de botones y lo que hace cada uno, en story-menu.js. Es un script suelto (sin imports) para llegar antes que cualquier módulo que lea lo guardado.
(() => {
  const q = new URLSearchParams(location.search), id = q.get('escena'), JEFES = ['parque', 'centro', 'poligono', 'puerto', 'nudo', 'terminal', 'llegadas', 'hangares', 'pistas', 'carga', 'hoteles', 'mercado', 'runway', 'nave', 'cintas'];
  const H = window.__historia = { id, JEFES, pulsa: null, ir(e) { const u = new URL(location.href); u.hash = ''; for (const k of ['primera', 'mundo', 'escena']) u.searchParams.delete(k); if (e) u.searchParams.set('escena', e); location.href = u; } };
  // los clics de la columna no llegan al juego: ni saltan una película ni pasan una frase
  for (const n of ['pointerdown', 'pointerup', 'mousedown', 'click', 'touchstart', 'touchend']) addEventListener(n, e => {
    const b = e.target.closest?.('#hist'); if (!b) return; e.stopImmediatePropagation(); if (n === 'mousedown' || n === 'click') e.preventDefault(); if (n === 'click') H.pulsa?.(e.target.closest('button'));
  }, { capture: true, passive: false });
  if (!id) return;

  const k = JEFES.indexOf(id), won = n => ({ v: 2, n, ...Object.fromEntries(JEFES.slice(0, n).map(z => [z, 1])) }), all = { ...won(JEFES.length), lib: 1 }, nuevo = ['tuto', 'intro', 'parque', 'guia'].includes(id);
  const P = { inicio: id === 'tuto' || id === 'intro' ? 'en curso' : 'hecho', mundo: 'ciudad', estreno: null, vuelo: id === 'dron' ? null : 'hecho', globo: nuevo || id === 'mundo' ? null : '1', viajar: nuevo || id === 'barrio' ? null : 'hecho' };
  for (const x of ['taller', 'tallerIntro', 'llamaMundo']) P[x] = nuevo ? 'nuevo' : 'hecho';
  P.barrios = nuevo || id === 'barrio' ? ['parque'] : JEFES;
  P.rivales = nuevo ? { v: 2 } : id === 'barrio' ? won(1) : k > 0 ? won(k) : { ...all, ...(id === 'cero2' ? { f2: 1 } : /^(dron|pelea|gigante)$/.test(id) ? { cero: 1, regalo: 1 } : {}) };
  const M = new Map(Object.entries(P).map(([n, v]) => ['driftflip.' + n, v === null || typeof v === 'string' ? v : JSON.stringify(v)])), T = Storage.prototype, { getItem, setItem, removeItem } = T, mine = (s, n) => s === localStorage && String(n).startsWith('driftflip.');
  T.getItem = function (n) { return mine(this, n) && M.has(String(n)) ? M.get(String(n)) : getItem.call(this, n); };
  T.setItem = function (n, v) { if (mine(this, n)) M.set(String(n), String(v)); else setItem.call(this, n, v); };
  T.removeItem = function (n) { if (mine(this, n)) M.set(String(n), null); else removeItem.call(this, n); };
})();
