// Drift Flip · LOS BICHOS GRANDES: el dibujo del estegosaurio del parque y de las ballenas (la del canal y la de mar adentro).
// Aquí solo está la forma: cómo se mueven, sus barras y sus suelos siguen en game.js (BOSS), locuras2.js (WHALE) y sea.js.
// loft() esculpe un cuerpo a rodajas de sección redondeada: así son de bloques pero con curvas, y no una pila de cajas.
import * as THREE from 'three';

const lerp = (P, z) => { for (let i = 1; i < P.length; i++) if (z <= P[i][0]) { const a = P[i - 1], b = P[i], t = Math.max(0, (z - a[0]) / (b[0] - a[0])); return a.map((v, k) => v + (b[k] - v) * t); } return P.at(-1); };
const grp = (p, x, y, z) => { const o = new THREE.Group(); o.position.set(x, y, z); o.userData.dyn = true; p.add(o); return o; };
// P: [z, medio ancho, alto de arriba, alto de abajo] de atrás adelante · cut: [hasta qué altura (0–1), ancho] · col(z, f, y, capa): color
const ROUND = [[.1, .56], [.24, .82], [.44, .97], [.68, 1.03], [.86, .97], [1, .84]];
function loft(part, g, P, col, { dz = 1, cut = ROUND, q = .25 } = {}) {   // sin contorno por rodaja (parecían ladrillos): la silueta la entinta el post-proceso
  const Q = v => Math.round(v / q) * q, z0 = P[0][0], n = Math.round((P.at(-1)[0] - z0) / dz);
  for (let i = 0; i < n; i++) {
    const z = z0 + (i + .5) * dz, s = lerp(P, z), w = s[1], top = Q(s[2]), bot = Q(s[3]), H = top - bot; let f0 = 0;
    for (const [j, [f, k]] of cut.entries()) { const y = bot + H * (f0 + f) / 2, c = col(z, (f0 + f) / 2, y, j); part(g, Q(w * k) * 2, H * (f - f0) + .02, dz + .02, c, 0, y, z, false); f0 = f; }
  }
}

// ---------- EL GRAN BICHO ----------
// Lo que se toca no cambia: lomo plano a 16 m sobre las caderas, patas en su sitio y hueco para las dos barras.
export function makeStego({ part, glow, grad, g, top }) {
  const G1 = 0x2c7a68, G2 = 0x3f9a72, G3 = 0x62b878, G4 = 0x98d088, ST = 0x1f5a58, BE = 0xf2dfae, BE2 = 0xdcc48c, BN = 0xfff4dc, DK = 0x16202c, CO = 0xe8573c, MO = 0xb83a5a;
  const eye = glow(0xffc838), white = glow(0xffffff);
  // piel: del lomo oscuro a la tripa clara, con rayas en punta que caen desde la espina
  const skin = (z, f) => { const s = Math.abs(((z + 60) % 5.2) - 2.6) / 2.6; return f < .2 ? BE : f > .5 && s < (f - .42) * .85 ? ST : f > .86 ? G1 : f > .5 ? G2 : f > .3 ? G3 : G4; };
  const body = [[-15, 4], [-12, 4.9], [-8, 5.2], [1, 5.3], [6, 5.2], [10, 4.9], [13, 3.4]].map(([z, w]) => [z, w, top(z), z < -9 ? 8 + (-9 - z) * .25 : z < 4 ? 7.2 : 6.5 + Math.max(0, z - 9) * .25]);
  loft(part, g, body, skin);
  // cuello
  loft(part, g, [[13, 3.1, 11.1, 7.4], [15, 2.5, 10.1, 6.6], [17, 2.1, 9.1, 5.8], [19, 1.9, 8.6, 5.3]], skin);
  // cola: baja hasta el suelo, con cuatro púas en la punta
  const tail = [[-37, .55, 1.9, .9], [-35, .8, 2.9, 1.3], [-32, 1.05, 4.2, 2.1], [-29, 1.35, 5.9, 3.2], [-26, 1.75, 7.9, 4.4], [-23, 2.15, 10.1, 5.8], [-20, 2.7, 12.3, 7], [-17, 3.4, 14, 8], [-15, 4, 14.3, 8.6]];
  loft(part, g, tail, skin);
  for (const sx of [-1, 1]) for (const [z, a, h] of [[-32.6, .95, 5], [-35.4, .7, 4.2]]) { const sp = grp(g, sx * .7, 2.7, z); sp.rotation.set(-.5, 0, -sx * a); const n = 5; for (let i = 0; i < n; i++) { const w = 1 - i * .18; part(sp, w, h / n + .02, w, i > 2 ? BN : i > 1 ? BE : BE2, 0, (i + .5) * h / n, 0); } }
  // placas en forma de hoja: borde coral, corazón que de noche se enciende
  const heart = new THREE.MeshToonMaterial({ color: 0xffb648, gradientMap: grad, emissive: 0xff7a28, emissiveIntensity: 0 });
  const LEAF = [.5, .82, 1, .94, .76, .52, .26];
  const plate = (x, y0, z, h, sx, tilt) => { const p = grp(g, x, y0 - .15, z); p.rotation.set(tilt, 0, -sx * .16); const n = LEAF.length, W = h * .74;
    LEAF.forEach((k, i) => { const y = (i + .5) * h / n; part(p, .46, h / n + .02, W * k, i > 4 ? 0xf58a4a : CO, 0, y, i * h * .012); if (i && i < 5 && h > 2.2) { const m = part(p, .62, h / n + .03, W * k * .5, 0xffb648, 0, y, i * h * .012, false, heart); m.userData.dyn = true; } }); };
  for (let z = -30, i = 0; z <= 15.5; z += 2.6, i++) {
    const y0 = z < -15 ? lerp(tail, z)[2] : z > 13 ? 10.7 : top(z), k = 1 - Math.min(1, Math.abs(z + 4) / 30), h = 1.5 + 6.4 * k * k, sx = i % 2 ? 1 : -1, tilt = Math.max(-.3, Math.min(.3, (z + 4) * .014));
    if (z > -10 && z < 2) for (const s of [-1, 1]) plate(s * .7, y0, z + s * .5, h, s, tilt); else plate(sx * .5, y0, z, h, sx, tilt);
  }
  // cabeza: gira y mira. Morro de pico, mofletes, ceja y ojos grandes con brillo; los párpados se cierran
  const head = grp(g, 0, 7, 18.6), HC = (z, f) => f < .3 ? G4 : f > .8 ? G1 : f > .55 ? G2 : G3;
  loft(part, head, [[0, 2, 1.8, -1.6], [1.5, 2.6, 2.6, -1.3], [3.5, 2.7, 2.6, -1], [4.5, 2.45, 1.9, -.9], [5.5, 2.1, 1.35, -.9], [7, 1.8, 1, -.9]], HC, { dz: .75, cut: [[.3, .94], [.75, 1], [1, .84]] });
  part(head, 3, 1.35, .8, BE2, 0, -.25, 7.3); part(head, 2.2, 1, .5, BE, 0, -.4, 7.85);   // pico
  for (const sx of [-1, 1]) {
    part(head, .36, .36, .3, DK, sx * .7, .62, 7.05, false);
    part(head, .5, 1.5, 1.5, BN, sx * 2.55, 1.15, 3.1, true); part(head, .3, 1.15, 1.1, 0, sx * 2.72, 1.1, 3.25, false, eye); part(head, .2, .85, .5, DK, sx * 2.83, 1.1, 3.35, false); part(head, .12, .28, .26, 0, sx * 2.92, 1.34, 3.5, false, white);
    const br = grp(head, sx * 2.6, 2.1, 3.1); br.rotation.x = .16; part(br, .75, .34, 1.9, G1, 0, 0, 0);   // ceja
    part(head, .3, .7, 1, 0xf09a7a, sx * 2.62, -.3, 2.2, false);                                             // moflete
  }
  const lids = [-1, 1].map(sx => { const l = grp(head, sx * 2.75, 1.15, 3.1); part(l, .62, 1.56, 1.56, G2, 0, 0, 0, false); part(l, .7, .16, 1.5, ST, 0, -.55, 0, false); l.visible = false; return l; });
  const jaw = grp(head, 0, -1.1, 1); [[1.2, 4.2, 2.2], [3.3, 3.9, 2.1], [5, 3.4, 1.5], [6.1, 2.6, .8]].forEach(([z, w, d], i) => part(jaw, w, 1.05 - i * .08, d, i > 2 ? BE2 : i ? G4 : G3, 0, -.5, z));
  part(jaw, 2.9, .25, 4.6, MO, 0, .08, 3.1, false); part(jaw, 1.7, .22, 3.2, 0xf07a8a, 0, .22, 3.3, false);
  for (let z = 1.8; z <= 5.2; z += .8) for (const sx of [-1, 1]) part(jaw, .3, .45, .42, BN, sx * 1.45, .2, z, false);
  // patas: muslo ancho, rodilla fina y pie de elefante con uñas
  const legs = [[-4.4, -5, 8, 0], [4.4, -5, 8, Math.PI], [-4, 9, 6.8, Math.PI], [4, 9, 6.8, 0]].map(([x, z, h, off]) => {
    const lg = grp(g, x, h, z), bk = z < 0, sx = Math.sign(x);
    const L = bk ? [[2.2, .9, 2.6, 3.6, G2], [1.2, 1.3, 3.2, 5, G2], [0, 1.4, 3.5, 5.2, G3], [-1.4, 1.5, 3.3, 4.4, G3], [-2.8, 1.4, 2.9, 3.4, G3], [-4.2, 1.5, 2.5, 2.7, G4], [-5.6, 1.4, 2.6, 2.8, G4]] : [[1.4, 1, 2.6, 3, G2], [.3, 1.3, 3, 3.8, G3], [-1, 1.4, 2.9, 3.6, G3], [-2.3, 1.4, 2.5, 2.9, G3], [-3.6, 1.4, 2.3, 2.5, G4], [-4.8, 1.2, 2.4, 2.6, G4]];
    for (const [y, hh, w, d, c] of L) part(lg, w, hh + .02, d, c, 0, y, (w - 2.4) * -.25);
    part(lg, .3, 1.2, 1.6, ST, sx * (bk ? 1.72 : 1.45), bk ? .2 : -.4, .4, false); part(lg, .3, .9, 1, ST, sx * (bk ? 1.6 : 1.35), bk ? -1.6 : -1.6, -.3, false);   // rayas del muslo
    part(lg, 3.2, .8, 3.4, G3, 0, -h + 1.15, .25); part(lg, 3.6, .8, 4, G2, 0, -h + .4, .4);
    for (const k of [-1.15, 0, 1.15]) part(lg, .82, .62, .7, BN, k, -h + .34, 2.5 - Math.abs(k) * .14);
    return { lg, x, z, h, off };
  });
  return { legs, head, jaw, lids, heart };
}

// ---------- BALLENA ----------
// Lomo a 2,5 m sobre su centro de z = -8 a 8 (ahí va la barra) y espiráculo en z = 5. tail, fluke y fins se mueven con pose().
export function makeWhale({ part, g }) {
  const B1 = 0x2a3462, B2 = 0x3c4d86, B3 = 0x5f78b0, W1 = 0xf0f4f0, W2 = 0xa8c4d4, DK = 0x101826, PK = 0xe88a94;
  const lip = z => z < 5 ? -.9 : -.9 + Math.min(1, (z - 5) / 5) * 1.75 - Math.max(0, z - 12) * .14;   // la sonrisa: sube hacia el ojo y cae en el morro
  const col = (z, f, y, j) => y < lip(z) ? (z > 1 && j % 2 ? W2 : W1) : f > .86 ? B1 : f > .6 ? B2 : B3;
  const cut = [[.1, .5], [.22, .76], [.34, .92], [.46, 1], [.58, 1.02], [.7, 1], [.82, .93], [.92, .82], [1, .7]];
  loft(part, g, [[-9, 2.1, 2.3, -1.3], [-7, 2.6, 2.5, -1.8], [-3, 3.4, 2.5, -2.6], [2, 3.9, 2.5, -3.1], [7, 3.9, 2.5, -3], [10, 3.6, 2.25, -2.6], [12, 3.1, 1.75, -2.1], [14, 2.3, 1.1, -1.5], [15, 1.6, .6, -1]], col, { cut });
  part(g, 1.5, .3, 1.7, B2, 0, 2.6, 5); part(g, .28, .34, .9, DK, -.3, 2.66, 5, false); part(g, .28, .34, .9, DK, .3, 2.66, 5, false);   // espiráculo
  for (const sx of [-1, 1]) {
    part(g, .4, 1.15, 1.25, W1, sx * 3.55, .98, 9.4); part(g, .3, .9, .85, DK, sx * 3.7, .95, 9.55, false); part(g, .14, .32, .3, W1, sx * 3.84, 1.2, 9.75, false); part(g, .5, .28, 1.6, B1, sx * 3.6, 1.62, 9.35, false);
    part(g, .2, .45, .8, PK, sx * 3.86, .55, 7.7, false);   // moflete
    for (const [z, y, s, x] of [[13.4, .95, .34, 2.45], [12.4, 1.4, .3, 2.7], [11.5, 1.75, .36, 2.8], [6.2, 1.5, .4, 3.72], [3.4, 1.2, .55, 3.92], [2.5, 1.6, .3, 3.72], [-1.2, 1.1, .45, 3.62], [-4.2, 1.3, .32, 3.12]]) part(g, .2, s, s, z > 11 ? W2 : B3, sx * x, y, z, false);   // verrugas y pecas
  }
  const fins = [-1, 1].map(sx => { const f = grp(g, sx * 3.4, -.7, 5.2); [[.9, 2.6, 0, B1], [2.3, 2.3, -.5, B1], [3.7, 1.9, -1.2, B2], [5, 1.4, -2, B2], [6, .9, -2.7, W1]].forEach(([x, d, z, c], i) => part(f, 1.5, .5 - i * .05, d, c, sx * x, 0, z)); return { f, sx }; });
  const tail = grp(g, 0, 0, -9);
  loft(part, tail, [[-7, .75, .95, -.35], [-4, 1.25, 1.5, -.7], [0, 2.1, 2.3, -1.3]], (z, f) => f < .3 ? W1 : f > .8 ? B1 : f > .5 ? B2 : B3);
  part(tail, .5, .7, 1.6, B1, 0, 2.2, -2.2); part(tail, .4, .6, .9, B1, 0, 2.7, -2.6);   // aleta del lomo
  const fluke = grp(tail, 0, .3, -7);
  part(fluke, 1.5, .7, 1.8, B1, 0, 0, -.5);
  for (const sx of [-1, 1]) for (const [x, d, z, c] of [[1.2, 2.4, -1.1, B1], [2.4, 2.4, -1.6, B1], [3.6, 2, -2.2, B2], [4.7, 1.5, -2.9, B2], [5.6, .9, -3.5, W1]]) part(fluke, 1.3, .46, d, c, sx * x, .02 * x, z);
  return { tail, fluke, fins,
    pose(t, k = 1) { tail.rotation.x = Math.sin(t * 2.2) * .2 * k; fluke.rotation.x = Math.sin(t * 2.2 - .9) * .42 * k; for (const { f, sx } of fins) { f.rotation.z = -sx * (.12 + Math.sin(t * 1.1) * .22 * k); f.rotation.y = sx * Math.sin(t * 1.1 + 1) * .12; } } };
}
