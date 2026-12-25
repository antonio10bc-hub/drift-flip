// Drift Flip · piezas comunes de los personajes de los saltos de fe (src/race/leap.js, DISENO.md §18.5).
// Cada personaje (src/race/leaps/<actor>.js) exporta build({ M, group, lp, C, groundH, water }) → { pose(o) }; pose recibe el estado del salto:
// { vis, clk, mode: idle|carry|exit|back, t, lp, C, car (pose del coche al llevarlo), seg (tramo), u (0..1 del tramo), k (0..1 de todo) }.
// C.K: puntos de la secuencia (C.K[0], la diana; los demás, donde bota el coche); C.segs[i]: tramo de C.K[i] a C.K[i + 1] (t0, T).
// Solo se ve: sin colisiones. Todo sale del tiempo, así que la repetición lo pinta igual.
import * as THREE from 'three';
import { Bat } from '../deco/kit.js';

export { Bat };
export const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, smooth = t => t * t * (3 - 2 * t), lerp = (a, b, t) => a + (b - a) * t;

export function rootOf(group) { const r = new THREE.Group(); r.userData.dyn = true; group.add(r); return r; }
// un Bat dibujado y montado en su propio grupo (para moverlo entero)
export function piece(parent, M, draw) { const g = new THREE.Group(), B = new Bat(); draw(B); B.addTo(g, M); parent.add(g); return g; }
// segundos desde que el coche cayó en el punto i de la secuencia (o null si aún no, o si no hay salto en marcha)
export function since(o, i) {
  if (o.mode !== 'carry' || i < 1) return null;
  const g = o.C.segs[i - 1], tl = g.t0 + g.T; return o.t >= tl ? o.t - tl : null;
}
// rebote amortiguado (para lo que el coche pisa: hojas, toldos, tambores): 0 en reposo, hundido al recibir el golpe
export const wobble = (s, f = 9, d = 4) => s == null || s > 2.5 ? 0 : -Math.cos(s * f) * Math.exp(-s * d);
// esfera de vóxeles «redonda» (geometría con color por vértice para M.toon)
export function ballGeo(r, col, detail = 1) {
  const g = new THREE.IcosahedronGeometry(r, detail), n = g.attributes.position.count, c = new Float32Array(n * 3), C = new THREE.Color(col);
  for (let i = 0; i < n; i++) { c[i * 3] = C.r; c[i * 3 + 1] = C.g; c[i * 3 + 2] = C.b; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}
// rumbo de la diana hacia la rampa (los personajes miran al coche que llega)
export const faceRamp = lp => Math.atan2(-lp.lip.dx, -lp.lip.dz);
export const yawOf = (a, b) => Math.atan2(b[0] - a[0], b[2] - a[2]);
export const angLerp = (a, b, t) => a + ((((b - a + Math.PI) % TAU) + TAU) % TAU - Math.PI) * t;
