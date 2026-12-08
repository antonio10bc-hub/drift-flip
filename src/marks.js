// Drift Flip · Maqueta Pop-Up Extraíble para cada sitio del globo:
// - En reposo (no elegido): anillo pintado en los vóxeles del globo + rombo de luz pequeño (beacon).
// - Al elegirlo: la maqueta (bloque geológico en capas, monumento, mini-circuito y cochecito) se proyecta como holograma (src/holo.js).
import * as THREE from 'three';

const TAU = Math.PI * 2;
// tema geológico de cada maqueta: [superficie, acento, subsuelo, roca, agua (si tiene bahía/costa/cenote)]
export const THEME = {
  ciudad:    [0x76b85c, 0xf2c230, 0x6e5a44, 0x3c3a44, 0x3a98c8],
  costa:     [0xe8d8a0, 0x2a90c8, 0xb89a74, 0x6a5e54, 0x2a9ad0],
  alpes:     [0xf2f6fc, 0xff8a70, 0x808898, 0x4a505e, null],
  capadocia: [0xe6c496, 0xd83a4a, 0xb8865c, 0x6e4e3c, null],
  sabana:    [0xd6b45c, 0xe8902e, 0x9c7240, 0x5c4632, 0x4a94a8],
  muralla:   [0x72a25a, 0xc8342a, 0x6e5e4a, 0x44403e, null],
  tokio:     [0x363848, 0xff3ab8, 0x262836, 0x1a1c28, 0x1d4a7c],
  sidney:    [0x88b070, 0x2a7ab8, 0x8e7256, 0x4e4846, 0x2682be],
  yucatan:   [0x3d8a3a, 0x3ad08a, 0x685038, 0x423a34, 0x28b8b0],
  rio:       [0x5e9c4a, 0xf2c230, 0x7c6448, 0x464442, 0x2a86b8],
};

const mixC = (a, b, t) => { const r = (a >> 16 & 255) + ((b >> 16 & 255) - (a >> 16 & 255)) * t, g = (a >> 8 & 255) + ((b >> 8 & 255) - (a >> 8 & 255)) * t, c = (a & 255) + ((b & 255) - (a & 255)) * t; return (r << 16) | (g << 8) | c; };

export function makeMarks({ bx, dyn, bake, BOX, glow, anim, TRACK }) {
  let seed = 11;
  const R = () => { seed = seed * 16807 % 2147483647; return (seed - 1) / 2147483646; };
  const pk = a => a[R() * a.length | 0];
  const tb = (m, w, h, d, c, x, y, z, ry = 0) => bx(m, w, h, d, c, x, y, z, ry);   // con tinta
  const fl = (m, w, h, d, c, x, y, z, ry = 0) => bx(m, w, h, d, c, x, y, z, ry, false);   // sin tinta
  const gl = (m, w, h, d, c, x, y, z, ry = 0) => bx(m, w, h, d, c, x, y, z, ry, false, glow(c));

  // ---------- monumentos icónicos ----------
  const LM = {
    ciudad(m) {
      for (const [x, z, w, h, c] of [[-1.2, -.5, .9, 3.4, 0x9aa0ac], [0, -.8, 1.1, 5, 0x8e96a4], [1.1, -.3, .8, 2.8, 0xd8a8b8], [-.4, .7, .8, 2, 0xe8d8b0], [.8, .8, .7, 1.5, 0xa8a49c]]) {
        tb(m, w, h, w, c, x, h / 2, z);
        for (let y = .6; y < h - .3; y += .6) fl(m, w + .04, .14, w + .04, 0x3a4a6a, x, y, z);
      }
      const ring = dyn(m, 0, 3.2, 0);
      for (let k = 0; k < 28; k++) { const a = k / 28 * TAU, a2 = (k + 1) / 28 * TAU, Rr = 2.3; gl(ring, .16, .16, Rr * (a2 - a) + .03, 0xf2c230, Math.cos(a) * Rr, Math.sin(a * 3) * .25, Math.sin(a) * Rr, -a); }
      bake(ring, { geo: BOX }); anim.push(t => { ring.rotation.y = t * .35; });
    },
    costa(m) {
      for (let k = 0; k < 6; k++) tb(m, .8 - k * .05, .6, .8 - k * .05, k % 2 ? 0xd83a4a : 0xf4f4ee, -.7, .3 + k * .6, -.5);
      tb(m, .9, .5, .9, 0x3a3a46, -.7, 3.85, -.5); gl(m, .6, .4, .6, 0xfff0a0, -.7, 3.85, -.5); tb(m, .7, .3, .7, 0xd83a4a, -.7, 4.25, -.5);
      const y = dyn(m, 1.1, -.15, 1.5);
      tb(y, 2, .45, .7, 0xf4f4f0, 0, .25, 0); tb(y, 1, .35, .5, 0xf4f4f0, -.1, .65, 0); fl(y, .06, 1.6, .06, 0x8a8a90, .2, 1.3, 0); fl(y, 2.02, .1, .72, 0x2a90c8, 0, .12, 0);
      bake(y, { geo: BOX }); anim.push(t => { y.position.y = -.15 + Math.sin(t * 1.6) * .06; y.rotation.z = Math.sin(t * 1.2) * .05; });
      tb(m, .18, 2, .18, 0x8a6a4a, 1.4, 1, -.9); for (let k = 0; k < 4; k++) fl(m, 1.3, .1, .3, 0x4f9a4a, 1.4, 2, -.9, k * Math.PI / 4);
    },
    alpes(m) {
      [[3.4, 1.2, 0x6a7080], [2.6, 1.3, 0x7a8090], [1.8, 1.2, 0xf4f8fc], [1, 1.1, 0xf4f8fc], [.4, .5, 0xffffff]].reduce((y, [w, h, c]) => { tb(m, w, h, w * .8, c, -.3, y + h / 2, -.4); return y + h; }, 0);
      for (const [x, z, c] of [[1.3, 1.1, 0xff8a30], [.4, 1.5, 0xf2c230], [1.9, .3, 0xd83a4a]]) { tb(m, .7, .3, .6, c, x, .15, z); tb(m, .45, .25, .6, c, x, .42, z); }
      for (let k = 0; k < 7; k++) fl(m, .22, .18, .04, [0x3a7ad8, 0xf4f4f0, 0xd83a4a, 0x3ab85a, 0xf2c230][k % 5], -1.9 + k * .38, 1.3 - k * .1, 1.2);
    },
    capadocia(m) {
      for (const [x, z, h] of [[-1, -.3, 2.6], [.2, -.9, 3.2], [1.1, .2, 2.1], [-.2, .9, 1.6]]) { tb(m, .7, h, .7, 0xe0bc94, x, h / 2, z); tb(m, .9, .5, .9, 0x9a7a5a, x, h + .2, z); }
      const b = dyn(m, .6, 4.6, .3);
      tb(b, 1.4, 1.2, 1.4, 0xd83a4a, 0, .2, 0); tb(b, 1.1, .5, 1.1, 0xf2c230, 0, .95, 0); tb(b, .9, .5, .9, 0xd83a4a, 0, -.6, 0); fl(b, .06, .7, .06, 0x5a4030, 0, -1.1, 0); tb(b, .45, .35, .45, 0x8a6a4a, 0, -1.55, 0);
      bake(b, { geo: BOX }); anim.push(t => { b.position.y = 4.6 + Math.sin(t * .7) * .3; });
    },
    sabana(m) {
      tb(m, .25, 1.8, .25, 0x6a4a30, -.4, .9, -.4); tb(m, 3, .35, 2.2, 0x7a8a3a, -.4, 1.9, -.4); tb(m, 2, .3, 1.5, 0x8a9a48, -.4, 2.2, -.4);
      for (const [x, z, r] of [[1.2, .7, .4], [.3, 1.0, .2], [1.6, -.3, .6]]) { const g = dyn(m, x, 0, z); g.rotation.y = r; tb(g, .9, .45, .4, 0x5a4a40, 0, .5, 0); tb(g, .35, .35, .3, 0x4a3a30, .5, .7, 0); for (const sx of [-.3, .3]) fl(g, .1, .3, .1, 0x3a2a20, sx, .15, 0); bake(g, { geo: BOX }); }
      gl(m, .9, .9, .1, 0xffb050, -1.6, 3.6, -1.2);
    },
    muralla(m) {
      for (let k = 0; k < 6; k++) { const x = -2 + k * .8, y = Math.sin(k * .9) * .3; tb(m, .82, 1 + y, .6, 0xa89880, x, (1 + y) / 2, -.2 + k * .12); if (k % 2) fl(m, .3, .25, .62, 0xa89880, x, 1.1 + y, -.2 + k * .12); }
      tb(m, 1.1, 1.8, 1.1, 0xa89880, .4, .9, .1); tb(m, 1.5, .25, 1.5, 0xc8342a, .4, 1.9, .1); tb(m, .9, .5, .9, 0xc8342a, .4, 2.2, .1); tb(m, 1.2, .2, 1.2, 0x6a3a2a, .4, 2.5, .1);
      gl(m, .2, .3, .2, 0xff4030, -.5, 1.4, .5); gl(m, .2, .3, .2, 0xff4030, 1.3, 1.4, .5);
    },
    tokio(m) {
      for (let k = 0; k < 7; k++) { const w = 1.1 - k * .13; tb(m, w, .8, w, k % 2 ? 0xf4f4f0 : 0xe84a2a, 0, .4 + k * .8, -.5); }
      tb(m, .9, .3, .9, 0xf4f4f0, 0, 2.2, -.5); fl(m, .08, 1, .08, 0xe84a2a, 0, 6.1, -.5); gl(m, .24, .24, .24, 0xff3040, 0, 6.6, -.5);
      for (const [x, z, h, c] of [[-1.4, .3, 2.1, 0xff3ab8], [1.3, .2, 2.6, 0x3ad8ff], [1.2, -1.2, 1.6, 0xb04aff]]) { tb(m, .9, h, .9, 0x2a2a3a, x, h / 2, z); gl(m, .94, .16, .94, c, x, h * .7, z); gl(m, .94, .12, .94, c, x, h * .4, z); }
    },
    sidney(m) {
      tb(m, 2.6, .35, 1.4, 0xe8dcc8, -.5, .18, .1);
      for (const [x, s] of [[-1.4, .7], [-.7, 1], [.1, .85]]) for (const r of [.5, -.2]) { const o = tb(m, .7 * s, 1.8 * s, .9 * s, 0xf8f8f4, x + r * .3, .35 + .7 * s, .1 + r); o.rotation.z = .45; }
      for (let k = 0; k <= 10; k++) { const t = k / 10, x = .5 + t * 2.4; fl(m, .3, .18, .25, 0x8a8a98, x, .5 + Math.sin(t * Math.PI) * 1.6, -1.0); }
      fl(m, 2.6, .12, .3, 0x6a6a74, 1.7, .7, -1.0);
    },
    yucatan(m) {
      for (let k = 0; k < 5; k++) { const w = 3.2 - k * .6; tb(m, w, .55, w, k % 2 ? 0xb8b0a0 : 0xa8a090, 0, .28 + k * .55, -.4); }
      tb(m, .9, .7, .9, 0xa8a090, 0, 3.1, -.4); fl(m, .5, .4, .02, 0x3a3020, 0, 3, .06); fl(m, .4, 2.75, .02, 0x8a7a6a, 0, 1.4, 1.22);
      for (const [x, z] of [[-1.9, .9], [1.9, .7], [1.7, -1.5]]) { tb(m, .2, 1, .2, 0x5a4030, x, .5, z); tb(m, 1, .8, 1, pk([0x2a6a2a, 0x3a7a3a, 0x2a8a3a]), x, 1.3, z); }
    },
    rio(m) {
      for (const [x, z, h, w] of [[-.9, -.6, 3.4, 1.4], [1.1, .1, 2, 1.3]]) for (let k = 0; k < 4; k++) { const ww = w * (1 - k * .2), hh = h / 4; tb(m, ww, hh, ww, k > 2 ? 0x6a7a5a : 0x4f9a4a, x, hh * (k + .5), z); }
      tb(m, .22, 1.2, .22, 0xf4f4ee, -.9, 4, -.6); tb(m, 1, .2, .2, 0xf4f4ee, -.9, 4.35, -.6); tb(m, .3, .3, .3, 0xf4f4ee, -.9, 4.7, -.6);
    },
  };

  function trace(id, S, cb) {
    if (id === 'ciudad') { const P = []; for (let k = 0; k < 64; k++) { const a = k / 64 * TAU, c = Math.cos(a), s = Math.sin(a); P.push([Math.sign(c) * Math.pow(Math.abs(c), .4) * S / 2, Math.sign(s) * Math.pow(Math.abs(s), .4) * S * .4]); } return P; }
    const CL = TRACK[id].CL; let mx = 1; for (const p of CL) mx = Math.max(mx, Math.abs(p.x), Math.abs(p.z));
    const P = []; for (let i = 0; i < CL.length; i += cb || 6) P.push([CL[i].x / mx * S / 2, CL[i].z / mx * S / 2]); return P;
  }
  const lineOn = (g, P, w, h, c, y = 0, mat) => {
    const out = [];
    for (let i = 0; i < P.length; i++) {
      const [x, z] = P[i], [x2, z2] = P[(i + 1) % P.length];
      out.push(bx(g, w, h, Math.hypot(x2 - x, z2 - z) + w * .8, c, (x + x2) / 2, y, (z + z2) / 2, Math.atan2(x2 - x, z2 - z), false, mat));
    }
    return out;
  };
  const sub = (m, id, s, y = 0) => { const g = new THREE.Group(); g.scale.setScalar(s); g.position.y = y; m.add(g); LM[id](g); return g; };

  // ---------- baliza (sitio NO elegido): el anillo va pintado en los propios vóxeles del globo (src/selector.js);
  // aquí solo un rombo de luz pequeño que flota y gira encima, con un hilo de luz hasta el suelo ----------
  function beacon(m, id) {
    const [, acc] = THEME[id];
    const d = dyn(m, 0, 1.5, 0); gl(d, .55, .55, .55, acc, 0, 0, 0); d.children[0].rotation.set(Math.PI / 4, 0, Math.PI / 4); bake(d, { geo: BOX });
    gl(m, .1, 1.1, .1, acc, 0, .55, 0);
    m.userData.gem = d;
  }

  // ---------- maqueta: isla flotante de columnas (contorno irregular, costa, estratos) + monumento + mini-circuito + estela ----------
  function site(m, id) {
    const [top, acc, subC, rock, water] = THEME[id];
    // isla flotante de columnas: contorno irregular, costa con orilla, estratos que se estrechan hacia abajo como un trozo de tierra arrancado
    const C = .6, h = (x, z, k) => Math.sin(x * 1.7 + k) * Math.cos(z * 1.3 - k * .7) + .5 * Math.sin(x * 3.1 - z * 2.3 + k * 1.9);
    const k0 = id.length * 1.37, foam = id === 'tokio' ? 0x4a5064 : 0xf0e4bc;
    const shore = x => 1.7 + .45 * Math.sin(x * .9 + k0) + .25 * Math.sin(x * 2.2 - k0);
    for (let gx = -8; gx <= 8; gx++) for (let gz = -8; gz <= 8; gz++) {
      const x = gx * C, z = gz * C, d = Math.hypot(x, z), a = Math.atan2(z, x);
      const Rn = 4.55 + .3 * Math.sin(a * 3 + k0) + .22 * Math.sin(a * 5 - k0 * 2) + .12 * Math.sin(a * 9 + k0);
      if (d > Rn) continue;
      const e = d / Rn, n = h(x, z, k0), wet = water && z > shore(x), dry = !wet;
      const tY = dry ? .14 + (e > .82 ? -.08 : 0) + (n > .9 && e > .7 ? .12 : 0) : .0;
      const tc = dry ? (z > shore(x) - C && water ? foam : n > .6 ? mixC(top, 0xffffff, .12) : n < -.6 ? mixC(top, 0x000000, .1) : top) : (z > shore(x) + C ? water : mixC(water, 0xffffff, .25));
      fl(m, C, .36, C, tc, x, tY - .18, z);
      const sd = .55 + (1 - e) * .25 + n * .08;   // subsuelo
      fl(m, C, sd, C, e > .9 && n > 0 ? mixC(subC, 0x000000, .15) : subC, x, tY - .36 - sd / 2, z);
      const rd = .3 + (1 - e * e) * 2.3 + (n + 1) * .3;   // roca: más honda en el centro
      fl(m, C * (e > .85 ? .8 : 1), rd, C * (e > .85 ? .8 : 1), n > .3 ? mixC(rock, 0xffffff, .08) : rock, x, tY - .36 - sd - rd / 2, z);
      if (e > .55 && e < .8 && (n * 7.3 % 1 + 1) % 1 < .12) fl(m, .12, .5, .12, rock, x, tY - .36 - sd - rd - .2, z);   // goteos de roca
      if (dry && e > .8) {   // borde: matas, piedras y algún árbol (fuera de la pista)
        const r = (Math.sin(gx * 12.9 + gz * 78.2 + k0) * 43758.5) % 1, u = Math.abs(r);
        if (u < .22) fl(m, .3, .22, .3, mixC(top, 0x000000, .25), x, tY + .11, z);
        else if (u < .32) tb(m, .28, .2, .34, 0x8a8a90, x, tY + .1, z);
        else if (u < .38) { fl(m, .12, .45, .12, 0x6a4a30, x, tY + .22, z); tb(m, .44, .4, .44, mixC(top, 0x1a5a1a, .5), x, tY + .6, z); }
      }
      if (dry && e > .86 && Math.abs(Math.sin(a * 4 + k0)) > .985) gl(m, .18, .18, .18, acc, x, tY - .5, z);   // luces del color del sitio en el canto
    }

    // mini-circuito limpio sobre la maqueta con bordillo del color del sitio
    const P = trace(id, 6.6, 6);
    lineOn(m, P, .62, .12, 0x3b3e4a, .2);
    for (let i = 0; i < P.length; i += 2) { const [x, z] = P[i]; gl(m, .22, .1, .22, acc, x * 1.04, .26, z * 1.04); }

    // monumento protagonista centrado sobre la maqueta
    sub(m, id, .92, .18);

    // cochecito protagonista + estela luminosa de 4 vóxeles detrás
    const car = dyn(m);
    tb(car, .42, .26, .72, acc, 0, .28, 0); fl(car, .32, .18, .36, 0x2a3a5a, 0, .48, -.06);
    bake(car, { geo: BOX });
    const trail = [];
    for (let k = 0; k < 4; k++) {
      const tr = dyn(m);
      const s = .32 - k * .05;
      gl(tr, s, .14, s, acc, 0, .24, 0);
      bake(tr, { geo: BOX });
      trail.push(tr);
    }
    anim.push(t => {
      const n = P.length, f = (t * .1) % 1 * n, i = f | 0, e = f - i;
      const [x, z] = P[i], [x2, z2] = P[(i + 1) % n];
      car.position.set(x + (x2 - x) * e, .2, z + (z2 - z) * e);
      car.rotation.y = Math.atan2(x2 - x, z2 - z);
      for (let k = 0; k < trail.length; k++) {
        const tf = ((f - (k + 1) * .45) % n + n) % n, ti = tf | 0, te = tf - ti;
        const [tx, tz] = P[ti], [tx2, tz2] = P[(ti + 1) % n];
        trail[k].position.set(tx + (tx2 - tx) * te, .22, tz + (tz2 - tz) * te);
      }
    });
  }

  // ---------- holograma con el trazado (mira a cámara, encima de la maqueta elevada) ----------
  function outline(id) {
    const g = new THREE.Group(), P = trace(id, 7.2, 4).map(([x, z]) => [x, -z]);
    const segs = []; const mat = glow(0xf2f2c0), ink = new THREE.MeshBasicMaterial({ color: 0x15151f, transparent: true, opacity: .5 });
    for (let i = 0; i < P.length; i++) {
      const [x, y] = P[i], [x2, y2] = P[(i + 1) % P.length], L = Math.hypot(x2 - x, y2 - y) + .12;
      const s = new THREE.Mesh(BOX, mat); s.scale.set(L, .16, .05); s.position.set((x + x2) / 2, (y + y2) / 2, 0); s.rotation.z = Math.atan2(y2 - y, x2 - x); g.add(s);
      const sh = new THREE.Mesh(BOX, ink); sh.scale.set(L + .1, .32, .04); sh.position.copy(s.position).add(new THREE.Vector3(0, 0, -.05)); sh.rotation.z = s.rotation.z; g.add(sh);
      segs.push(s, sh);
    }
    const st = new THREE.Mesh(BOX, glow(0xff3a5a)); st.scale.set(.45, .45, .1); st.position.set(P[0][0], P[0][1], .06); g.add(st);
    g.userData.segs = segs; return g;
  }

  return { beacon, site, outline };
}
