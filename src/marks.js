// Drift Flip · cómo se marca cada sitio en el globo del menú: un monumento pequeño en vóxeles (LM) rodeado por su circuito en miniatura,
// con un cochecito del color del sitio dando vueltas (site). Al elegirlo, encima aparece un holograma sutil con el trazado del circuito,
// que se dibuja solo (outline). Sin peanas: el monumento está plantado en el terreno real del globo.
import * as THREE from 'three';

const TAU = Math.PI * 2;
// color del sitio: [suelo, acento]
const COL = {
  ciudad: [0x9aa0a8, 0xf2c230], costa: [0xe8d8a0, 0x2a90c8], alpes: [0xf4f8fc, 0xff8a70], capadocia: [0xe8c8a0, 0xd83a4a], sabana: [0xd8b860, 0xe8902e],
  muralla: [0x7aa860, 0xc8342a], tokio: [0x3a3a4a, 0xff3ab8], sidney: [0x9ab07a, 0x2a7ab8], yucatan: [0x4a8a3a, 0x3ad08a], rio: [0x6a9a4a, 0xf2c230],
};

export function makeMarks({ bx, dyn, bake, BOX, glow, anim, TRACK }) {
  let seed = 11; const R = () => { seed = seed * 16807 % 2147483647; return (seed - 1) / 2147483646; }, rr = (a, b) => a + R() * (b - a), pk = a => a[R() * a.length | 0];
  const tb = (m, w, h, d, c, x, y, z, ry = 0) => bx(m, w, h, d, c, x, y, z, ry);   // con tinta
  const fl = (m, w, h, d, c, x, y, z, ry = 0) => bx(m, w, h, d, c, x, y, z, ry, false);   // sin tinta (detalles)
  const gl = (m, w, h, d, c, x, y, z, ry = 0) => bx(m, w, h, d, c, x, y, z, ry, false, glow(c));
  // ---------- monumentos: ~3-4 de ancho y 4-6 de alto (1 = un vóxel del globo) ----------
  const LM = {
    ciudad(m) {
      for (const [x, z, w, h, c] of [[-1.2, -.5, .9, 3.4, 0x9aa0ac], [0, -.8, 1.1, 5, 0x8e96a4], [1.1, -.3, .8, 2.8, 0xd8a8b8], [-.4, .7, .8, 2, 0xe8d8b0], [.8, .8, .7, 1.5, 0xa8a49c]]) {
        tb(m, w, h, w, c, x, h / 2, z); for (let y = .6; y < h - .3; y += .6) fl(m, w + .04, .14, w + .04, 0x3a4a6a, x, y, z);
      }
      const ring = dyn(m, 0, 3.2, 0); for (let k = 0; k < 28; k++) { const a = k / 28 * TAU, a2 = (k + 1) / 28 * TAU, R = 2.3; gl(ring, .16, .16, R * (a2 - a) + .03, 0xf2c230, Math.cos(a) * R, Math.sin(a * 3) * .25, Math.sin(a) * R, -a); }
      bake(ring, { geo: BOX }); anim.push(t => { ring.rotation.y = t * .3; });
    },
    costa(m) {
      for (let k = 0; k < 6; k++) tb(m, .8 - k * .05, .6, .8 - k * .05, k % 2 ? 0xd83a4a : 0xf4f4ee, -.6, .3 + k * .6, -.3);
      tb(m, .9, .5, .9, 0x3a3a46, -.6, 3.85, -.3); gl(m, .6, .4, .6, 0xfff0a0, -.6, 3.85, -.3); tb(m, .7, .3, .7, 0xd83a4a, -.6, 4.25, -.3);
      const y = dyn(m, 1.2, 0, .9); tb(y, 2, .45, .7, 0xf4f4f0, 0, .25, 0); tb(y, 1, .35, .5, 0xf4f4f0, -.1, .65, 0); fl(y, .06, 1.6, .06, 0x8a8a90, .2, 1.3, 0); fl(y, 2.02, .1, .72, 0x2a90c8, 0, .12, 0); bake(y, { geo: BOX });
      anim.push(t => { y.position.y = Math.sin(t * 1.6) * .06; y.rotation.z = Math.sin(t * 1.2) * .05; });
      fl(m, 4, .12, 1.6, 0x2a90c8, .6, .06, 1); tb(m, .18, 2, .18, 0x8a6a4a, 1.4, 1, -.8); for (let k = 0; k < 4; k++) fl(m, 1.3, .1, .3, 0x4f9a4a, 1.4, 2, -.8, k * Math.PI / 4);
    },
    alpes(m) {   // el Everest (el circuito de nieve conserva su id): pico nevado, tiendas del campo base y banderas de oración
      [[3.4, 1.2, 0x6a7080], [2.6, 1.3, 0x7a8090], [1.8, 1.2, 0xf4f8fc], [1, 1.1, 0xf4f8fc], [.4, .5, 0xffffff]].reduce((y, [w, h, c]) => { tb(m, w, h, w * .8, c, -.3, y + h / 2, -.4); return y + h; }, 0);
      for (const [x, z, c] of [[1.3, 1.1, 0xff8a30], [.4, 1.5, 0xf2c230], [1.9, .3, 0xd83a4a]]) { tb(m, .7, .3, .6, c, x, .15, z); tb(m, .45, .25, .6, c, x, .42, z); }
      for (let k = 0; k < 7; k++) fl(m, .22, .18, .04, [0x3a7ad8, 0xf4f4f0, 0xd83a4a, 0x3ab85a, 0xf2c230][k % 5], -1.9 + k * .38, 1.3 - k * .1, 1.2);
    },
    capadocia(m) {
      for (const [x, z, h] of [[-1, -.3, 2.6], [.2, -.9, 3.2], [1.1, .2, 2.1], [-.2, .9, 1.6]]) { tb(m, .7, h, .7, 0xe0bc94, x, h / 2, z); tb(m, .9, .5, .9, 0x9a7a5a, x, h + .2, z); }
      const b = dyn(m, .6, 4.6, .3); tb(b, 1.4, 1.2, 1.4, 0xd83a4a, 0, .2, 0); tb(b, 1.1, .5, 1.1, 0xf2c230, 0, .95, 0); tb(b, .9, .5, .9, 0xd83a4a, 0, -.6, 0); fl(b, .06, .7, .06, 0x5a4030, 0, -1.1, 0); tb(b, .45, .35, .45, 0x8a6a4a, 0, -1.55, 0); bake(b, { geo: BOX });
      anim.push(t => { b.position.y = 4.6 + Math.sin(t * .7) * .3; });
    },
    sabana(m) {
      tb(m, .25, 1.8, .25, 0x6a4a30, -.4, .9, -.3); tb(m, 3, .35, 2.2, 0x7a8a3a, -.4, 1.9, -.3); tb(m, 2, .3, 1.5, 0x8a9a48, -.4, 2.2, -.3);
      for (const [x, z, r] of [[1.2, .9, .4], [.3, 1.3, .2], [1.6, -.2, .6]]) { const g = dyn(m, x, 0, z); g.rotation.y = r; tb(g, .9, .45, .4, 0x5a4a40, 0, .5, 0); tb(g, .35, .35, .3, 0x4a3a30, .5, .7, 0); for (const sx of [-.3, .3]) fl(g, .1, .3, .1, 0x3a2a20, sx, .15, 0); bake(g, { geo: BOX }); }
      gl(m, .9, .9, .1, 0xffb050, -1.6, 3.6, -1.2);
    },
    muralla(m) {
      for (let k = 0; k < 6; k++) { const x = -2 + k * .8, y = Math.sin(k * .9) * .3; tb(m, .82, 1 + y, .6, 0xa89880, x, (1 + y) / 2, -.2 + k * .12); if (k % 2) fl(m, .3, .25, .62, 0xa89880, x, 1.1 + y, -.2 + k * .12); }
      tb(m, 1.1, 1.8, 1.1, 0xa89880, .4, .9, .1); tb(m, 1.5, .25, 1.5, 0xc8342a, .4, 1.9, .1); tb(m, .9, .5, .9, 0xc8342a, .4, 2.2, .1); tb(m, 1.2, .2, 1.2, 0x6a3a2a, .4, 2.5, .1);
      gl(m, .2, .3, .2, 0xff4030, -.5, 1.4, .5); gl(m, .2, .3, .2, 0xff4030, 1.3, 1.4, .5);
    },
    tokio(m) {
      for (let k = 0; k < 7; k++) { const w = 1.1 - k * .13; tb(m, w, .8, w, k % 2 ? 0xf4f4f0 : 0xe84a2a, 0, .4 + k * .8, -.3); }
      tb(m, .9, .3, .9, 0xf4f4f0, 0, 2.2, -.3); fl(m, .08, 1, .08, 0xe84a2a, 0, 6.1, -.3); gl(m, .2, .2, .2, 0xff3040, 0, 6.6, -.3);
      for (const [x, z, h, c] of [[-1.4, .6, 1.8, 0xff3ab8], [1.3, .5, 2.4, 0x3ad8ff], [1.2, -1.1, 1.4, 0xb04aff]]) { tb(m, .9, h, .9, 0x2a2a3a, x, h / 2, z); gl(m, .94, .14, .94, c, x, h * .7, z); gl(m, .94, .1, .94, c, x, h * .4, z); }
    },
    sidney(m) {
      tb(m, 2.6, .35, 1.4, 0xe8dcc8, -.4, .18, .3);
      for (const [x, s] of [[-1.3, .7], [-.6, 1], [.2, .85]]) for (const r of [.5, -.2]) { const o = tb(m, .7 * s, 1.8 * s, .9 * s, 0xf8f8f4, x + r * .3, .35 + .7 * s, .3 + r); o.rotation.z = .45; }
      for (let k = 0; k <= 10; k++) { const t = k / 10, x = .6 + t * 2.4; fl(m, .3, .18, .25, 0x8a8a98, x, .5 + Math.sin(t * Math.PI) * 1.6, -1); }
      fl(m, 2.6, .12, .3, 0x6a6a74, 1.8, .7, -1); fl(m, 4, .1, 1.4, 0x2a7ab8, .8, .05, -1);
    },
    yucatan(m) {
      for (let k = 0; k < 5; k++) { const w = 3.2 - k * .6; tb(m, w, .55, w, k % 2 ? 0xb8b0a0 : 0xa8a090, 0, .28 + k * .55, -.2); }
      tb(m, .9, .7, .9, 0xa8a090, 0, 3.1, -.2); fl(m, .5, .4, .02, 0x3a3020, 0, 3, .26); fl(m, .4, 2.75, .02, 0x8a7a6a, 0, 1.4, 1.42);
      for (const [x, z] of [[-1.9, 1.2], [1.9, .9], [1.7, -1.6]]) { tb(m, .2, 1, .2, 0x5a4030, x, .5, z); tb(m, 1, .8, 1, pk([0x2a6a2a, 0x3a7a3a, 0x2a8a3a]), x, 1.3, z); }
    },
    rio(m) {
      for (const [x, z, h, w] of [[-.9, -.4, 3.4, 1.4], [1.1, .4, 2, 1.3]]) for (let k = 0; k < 4; k++) { const ww = w * (1 - k * .2), hh = h / 4; tb(m, ww, hh, ww, k > 2 ? 0x6a7a5a : 0x4f9a4a, x, hh * (k + .5), z); }
      tb(m, .22, 1.2, .22, 0xf4f4ee, -.9, 4, -.4); tb(m, 1, .2, .2, 0xf4f4ee, -.9, 4.35, -.4); tb(m, .3, .3, .3, 0xf4f4ee, -.9, 4.7, -.4);
      fl(m, 4.4, .1, 1.2, 0x2a7aa8, .2, .05, 1.6); fl(m, 4.4, .12, .4, 0xe8d8a0, .2, .08, .9);
    },
  };
  // ---------- trazado del circuito en un plano (x, z) de talla S ----------
  function trace(id, S, cb) {
    if (id === 'ciudad') { const P = []; for (let k = 0; k < 64; k++) { const a = k / 64 * TAU, c = Math.cos(a), s = Math.sin(a); P.push([Math.sign(c) * Math.pow(Math.abs(c), .4) * S / 2, Math.sign(s) * Math.pow(Math.abs(s), .4) * S * .4]); } return P; }
    const CL = TRACK[id].CL; let mx = 1; for (const p of CL) mx = Math.max(mx, Math.abs(p.x), Math.abs(p.z));
    const P = []; for (let i = 0; i < CL.length; i += cb || 6) P.push([CL[i].x / mx * S / 2, CL[i].z / mx * S / 2]); return P;
  }
  const lineOn = (g, P, w, h, c, y = 0, mat) => { const out = []; for (let i = 0; i < P.length; i++) { const [x, z] = P[i], [x2, z2] = P[(i + 1) % P.length]; out.push(bx(g, w, h, Math.hypot(x2 - x, z2 - z) + w * .8, c, (x + x2) / 2, y, (z + z2) / 2, Math.atan2(x2 - x, z2 - z), false, mat)); } return out; };
  const sub = (m, id, s, y = 0) => { const g = new THREE.Group(); g.scale.setScalar(s); g.position.y = y; m.add(g); LM[id](g); return g; };
  // ---------- el sitio: mini circuito con su coche dando vueltas alrededor del monumento ----------
  function site(m, id) {
    const P = trace(id, 7, 6); lineOn(m, P, .55, .1, 0x4a4a56, .06); sub(m, id, .6);
    const car = dyn(m); tb(car, .35, .22, .6, COL[id][1], 0, .25, 0); fl(car, .28, .15, .3, 0x2a3a5a, 0, .42, -.05); bake(car, { geo: BOX });
    anim.push(t => { const f = (t * .08) % 1 * P.length, i = f | 0, e = f - i, [x, z] = P[i], [x2, z2] = P[(i + 1) % P.length]; car.position.set(x + (x2 - x) * e, .08, z + (z2 - z) * e); car.rotation.y = Math.atan2(x2 - x, z2 - z); });
  }
  // ---------- holograma con el trazado (en un plano que mira a cámara): se dibuja tramo a tramo al elegir ----------
  function outline(id) {
    const g = new THREE.Group(), P = trace(id, 7, 4).map(([x, z]) => [x, -z]);
    const segs = []; const mat = glow(0xf2f2c0), ink = new THREE.MeshBasicMaterial({ color: 0x15151f, transparent: true, opacity: .5 });
    for (let i = 0; i < P.length; i++) { const [x, y] = P[i], [x2, y2] = P[(i + 1) % P.length], L = Math.hypot(x2 - x, y2 - y) + .12;
      const s = new THREE.Mesh(BOX, mat); s.scale.set(L, .16, .05); s.position.set((x + x2) / 2, (y + y2) / 2, 0); s.rotation.z = Math.atan2(y2 - y, x2 - x); g.add(s);
      const sh = new THREE.Mesh(BOX, ink); sh.scale.set(L + .1, .32, .04); sh.position.copy(s.position).add(new THREE.Vector3(0, 0, -.05)); sh.rotation.z = s.rotation.z; g.add(sh); segs.push(s, sh); }
    const st = new THREE.Mesh(BOX, glow(0xff3a5a)); st.scale.set(.45, .45, .1); st.position.set(P[0][0], P[0][1], .06); g.add(st);
    g.userData.segs = segs; return g;
  }
  return { site, outline };
}
