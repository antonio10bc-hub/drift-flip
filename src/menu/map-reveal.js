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

export function shake({ cv, SH, z, at, w, end }) {   // la silueta de un barrio oculto dice que no
  const v = layer(cv, 'mshk'); SH.draw(v.getContext('2d'), z, ...at, w); setTimeout(() => { if (v.isConnected) { v.remove(); end(); } }, 450);
}
