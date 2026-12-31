// Drift Flip · los brillos del MAPA mientras CHISPA lo cuenta (DISENO.md §25.12): lo que nombra se enciende un momento. Va en un lienzo encima del mapa, a media
// resolución: el mapa no se vuelve a pintar. Lo monta src/menu/menu.js y lo pide src/start/chispa-tour.js.
const COL = '#7fe6ff', B = .16;   // B: ancho de la ola, en anchos de mapa
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// box: la sección · cv(): el lienzo del mapa · zones(): todos · mid(z), area(x, z), edge(x, z): su sitio y su forma · boss(x, z, a, b, k): su jefe, k veces más grande · busca(): barrios con el jefe sin vencer
export function createGlow({ box, cv, zones, mid, area, edge, boss, busca }) {
  let kind = null, el = null, raf = 0, t0 = 0;
  const stop = () => { cancelAnimationFrame(raf); el?.remove(); el = null; };
  function frame(now) {
    const m = cv(); if (!kind || !m?.isConnected || !el?.isConnected || box.closest('[hidden]')) return stop();
    raf = requestAnimationFrame(frame); const w = m.width, h = m.height, t = (now - t0) / 1000, x = el.getContext('2d');
    if (el.width !== w >> 1) { el.width = w >> 1; el.height = h >> 1; } x.setTransform(.5, 0, 0, .5, 0, 0); x.clearRect(0, 0, w, h);
    const lit = (z, k) => { if (k < .02) return; x.globalAlpha = k * .3; x.fillStyle = COL; x.beginPath(); area(x, z); x.fill(); x.globalAlpha = k; x.strokeStyle = COL; x.lineWidth = 7; x.lineCap = 'square'; x.beginPath(); edge(x, z); x.stroke(); };
    if (kind === 'todos') {   // una ola que barre la ciudad de lado a lado
      const p = (t % 2.6) / 1.9 * (1 + B * 4) - B * 2; for (const z of zones()) lit(z, calm.matches ? .6 : Math.exp(-(((mid(z)[0] / w - p) / B) ** 2)));
    } else if (kind === 'jefes') busca().sort((a, b) => mid(a)[0] - mid(b)[0]).forEach((z, i) => {   // cada jefe por descubrir da un brinco, uno detrás de otro
      const u = (t - i * .1) % 2.8, k = calm.matches ? .7 : u > 0 && u < .8 ? Math.sin(u / .8 * Math.PI) : 0; if (k < .02) return; const [a, b] = mid(z); x.globalAlpha = Math.min(1, k * 1.4); boss(x, z, a, b, 1 + k * .28, COL);
    }); else lit(kind, calm.matches ? .6 : .35 + .35 * Math.sin(t * 4));   // un barrio
    x.globalAlpha = 1;
  }
  return { set(k) { kind = k || null; stop(); if (!kind || !cv()) return; el = document.createElement('canvas'); el.className = 'glow'; cv().after(el); t0 = performance.now(); raf = requestAnimationFrame(frame); }, again() { if (kind) this.set(kind); } };
}
