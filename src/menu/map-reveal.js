// Drift Flip · lo que se mueve en el MAPA del TAB (DISENO.md §17.7): el estreno de un barrio recién descubierto (su frontera a trazos se cierra, el coche del
// jefe coge color y la niebla se va) y la sacudida de la silueta al tocar uno oculto. Van en un lienzo encima del mapa y no quitan los mandos.
const T = 1.5, WAIT = 500, clamp = v => Math.max(0, Math.min(1, v)), ease = v => v * v * (3 - 2 * v);   // WAIT: ms que se espera a la imagen del jefe

function layer(cv, cls) { const v = document.createElement('canvas'); v.width = cv.width; v.height = cv.height; v.className = cls; cv.after(v); return v; }

// cv: el mapa ya destapado · snap: el mismo con zs aún tapados · area(x, z): casillas para recortar · edge(x, z): su frontera · mid(z), color(z) · w: ancho de la silueta · dash: [trazo, hueco] · line: grosor
export function premiere({ cv, snap, zs, SH, area, edge, mid, color, w, dash, line, end }) {
  const v = layer(cv, 'es'), x = v.getContext('2d'), t0 = performance.now(); let s0 = 0;
  const frame = now => {
    if (!v.isConnected) return; if (!s0 && (zs.every(SH.has) || now - t0 > WAIT)) s0 = now;
    const t = s0 ? (now - s0) / 1000 : 0; if (t >= T) { v.remove(); return end(); }
    const k = ease(clamp((t - .2) / .5)), out = 1 - ease(clamp((t - 1) / .5)); x.clearRect(0, 0, v.width, v.height);
    x.save(); x.beginPath(); for (const z of zs) area(x, z); x.clip(); x.globalAlpha = out; x.drawImage(snap, 0, 0); x.restore();
    for (const z of zs) {
      x.save(); x.lineCap = 'butt'; x.lineWidth = line; x.setLineDash([dash[0] + dash[1] * k, dash[1] * (1 - k)]); x.beginPath(); edge(x, z);
      x.globalAlpha = out; x.strokeStyle = '#5c5c70'; x.stroke(); x.globalAlpha = out * k; x.strokeStyle = color(z); x.stroke(); x.restore();
      x.save(); x.globalAlpha = out; SH.draw(x, z, ...mid(z), w * (1 + .25 * k), k); x.restore();
    }
    requestAnimationFrame(frame);
  };
  frame(t0);
}

// barrio ganado (la primera vez, con CHISPA contándolo): tu rojo lo inunda desde el jefe y su emblema cae de golpe y queda tachado
// at: dónde está el emblema · r: su radio · reach: hasta dónde llega el rojo · coin(x, a, b, r, rojo, k): el emblema, con k (0..1) de tachadura · hit(n): 0 inunda, 1 golpe, 2 tachado
export function conquer({ cv, z, area, edge, at: [a, b], r, reach, from, to, line, coin, hit, end }) {
  const v = layer(cv, 'es'), x = v.getContext('2d'), t0 = performance.now(), W = .35, F = .9, C = W + F, X = C + .4, END = X + .75; let n = 0;
  const frame = now => {
    if (!v.isConnected) return; const t = (now - t0) / 1000; if (t >= END) { v.remove(); return end(); }
    if (n < 3 && t >= [W, C + .16, X][n]) hit(n++);
    const k = ease(clamp((t - W) / F)); x.clearRect(0, 0, v.width, v.height);
    if (k > 0) {
      x.save(); x.beginPath(); area(x, z); x.clip(); x.beginPath(); x.arc(a, b, reach * k, 0, 7); x.fillStyle = to; x.globalAlpha = .55 - .27 * clamp((t - C) / .6); x.fill(); x.globalAlpha = 1 - clamp((t - C) / .2); x.lineWidth = line * 1.6; x.strokeStyle = '#fff'; x.stroke(); x.restore();
      x.save(); x.beginPath(); x.arc(a, b, reach * k, 0, 7); x.clip(); x.beginPath(); edge(x, z); x.lineCap = 'square'; x.lineWidth = line * 2.2; x.strokeStyle = '#111'; x.stroke(); x.lineWidth = line; x.strokeStyle = to; x.stroke(); x.restore();
    }
    const s = clamp((t - C) / .16), big = r * 1.7, q = clamp((t - C - .16) / .45);
    if (q > 0 && q < 1) { x.save(); x.globalAlpha = 1 - q; x.lineWidth = line * 1.5; x.strokeStyle = '#fff'; x.beginPath(); x.arc(a, b, big * (1.2 + 1.6 * ease(q)), 0, 7); x.stroke(); x.restore(); }
    if (t < C) coin(x, a, b, r * (1 + .1 * Math.sin(t * 12)), from, 0); else { const j = q > 0 && q < .5 ? Math.sin(t * 90) * r * .12 * (1 - q * 2) : 0; coin(x, a + j, b, big * (2.2 - 1.2 * s) * (1 - .41 * ease(clamp((t - END + .3) / .3))), to, ease(clamp((t - X) / .18))); }
    requestAnimationFrame(frame);
  };
  frame(t0);
}

export function shake({ cv, SH, z, at, w, end }) {   // la silueta de un barrio oculto dice que no
  const v = layer(cv, 'mshk'); SH.draw(v.getContext('2d'), z, ...at, w); setTimeout(() => { if (v.isConnected) { v.remove(); end(); } }, 450);
}
