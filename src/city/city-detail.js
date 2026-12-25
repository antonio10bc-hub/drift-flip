// Drift Flip · Detalle fino de la ciudad: lo que hace que las torres parezcan habitadas. Se carga aparte y se monta sobre la ciudad ya
// hecha: lee dónde han quedado torres, barras y rampas, así que sigue al mapa si este cambia, y no gasta su azar.
// - Fachadas: balcones con barandilla, plantas, ropa tendida y gente; aires acondicionados; jardines verticales y murales de píxel
//   (los murales van donde de noche se enciende la pantalla LED: de día arte, de noche neón)
// - Vida que reacciona: los vecinos saltan y levantan los brazos cuando pasas derrapando, grindando o con un combo
// Todo queda por encima de MIN_Y, donde ya no se hace wallride, y lejos de las barras: no choca ni tapa líneas.
import * as THREE from 'three';
import { skinMat } from '../render/floor.js';
import { createRng } from './map-kit.js';
import { Bat, hp, shade, TAU } from '../race/deco/kit.js';

const MIN_Y = 13, FLOOR = 4.5, CH = 136;
const GREEN = [0x4f9a4a, 0x67b85a, 0x3f8a4a, 0x86c860];
const CLOTH = [0xd83a4a, 0xf4f4ec, 0x3a8ae8, 0xf2c230, 0x5ad0a0, 0xe87aa8];
const SKIN = [0xf0c8a0, 0xd8a078, 0xa87050, 0x7a4a30, 0xf4d8b8];

export const barrioOf = (x, z) => z < -100 ? 'mar' : z > 100 ? 'norte' : x < 0 ? 'oeste' : 'este';
const PAL = {   // fondo, claro, medio, vivo, oscuro
  oeste: [0xf4dcb4, 0xfff6e2, 0xe88a5a, 0xd8423a, 0x6a3a3a], mar: [0xbfe6ee, 0xffffff, 0x4aa8c4, 0xf2c230, 0x1e4a78],
  norte: [0xcfc4f0, 0xfdf4ff, 0x8a78d0, 0xff6ab0, 0x352e68], este: [0xe4f0cc, 0xfffff0, 0x6ab070, 0xf09a3a, 0x2c5a44],
};

// ---------- murales: color por celda (u de izquierda a derecha, v de abajo arriba, en celdas; n × m) ----------
const CAT = ['..#......#..', '.###....###.', '.##########.', '############', '##o##..##o##', '##o##..##o##', '#####vv#####', '.####..####.', '..########..', '.##########.', '.###cccc###.', '.##cccccc##.'];
const CAR = ['.....######.....', '....#oo##oo#....', '...##oo##oo##...', '################', '#v############c#', '################', '..www######www..', '...w........w...'];
const art = (A, u, v, ox, oy) => { const r = A[A.length - 1 - (v - oy)]; return r ? r[u - ox] : undefined; };
const MURAL = {
  sol: (P, n, m) => { const cx = (n - 1) / 2, cy = m * .58, r = n * .36; return (u, v) => {
    const d = Math.hypot(u - cx, v - cy); if (d < r) return v < cy && (Math.round(cy - v) % 3 === 2) ? P[0] : v > cy + r * .3 ? P[3] : P[2];
    if (v < m * .3) return (v + (u + (v & 1)) % 5) % 3 ? P[4] : P[2]; return v < m * .3 + 2 + 2 * Math.sin(u * .9) ? P[1] : P[0]; }; },
  ola: (P, n, m) => (u, v) => { const k = v + Math.sin(u * .55) * 2.4 + u * .35, b = Math.floor(k / 4) % 4, f = ((k % 4) + 4) % 4; if (v > m * .72) return Math.hypot(u - n * .72, v - m * .86) < 2.2 ? P[3] : P[0]; return f > 3 ? P[1] : b % 2 ? P[2] : P[4]; },
  meta: (P, n) => (u, v) => { const k = Math.floor((u + v * .6) / 3); const s = ((u + v) % 18 + 18) % 18; return s < 5 ? P[3] : s < 7 ? P[1] : k % 2 === (Math.floor(v / 3) % 2) ? P[4] : P[0]; },
  gato: (P, n, m) => { const ox = (n - 12) >> 1, oy = (m - 12) >> 1; return (u, v) => { const c = art(CAT, u, v, ox, oy); return c === '#' ? P[4] : c === 'o' ? P[3] : c === 'v' ? P[2] : c === 'c' ? P[1] : c === '.' && v - oy < 7 && v - oy > 3 ? P[4] : Math.hypot(u - (n - 1) / 2, v - m / 2) < n * .52 ? P[2] : (u + v) % 6 < 3 ? P[0] : P[1]; }; },
  coche: (P, n, m) => { const oy = Math.round(m * .34), ox = (n - 16) >> 1; return (u, v) => { const c = art(CAR, u, v, ox, oy); if (c && c !== '.') return c === '#' ? P[3] : c === 'o' ? P[4] : c === 'v' ? 0xfff0a0 : c === 'c' ? 0xff5040 : 0x1a1a24; if (v < oy) return v === oy - 3 && u % 5 < 3 ? P[1] : P[4]; return Math.hypot(u - n * .5, v - oy - 7) < 6 ? P[1] : (v - oy) % 5 === 4 ? P[2] : P[0]; }; },
};
const KINDS = Object.keys(MURAL);

export function createCityDetail({ world, M, grad, fx, boxes, rails, railNear, surfs }) {
  const chunks = new Map(), people = [];
  const chunk = (x, z) => { const i = Math.floor(x / CH), j = Math.floor(z / CH), k = i + ',' + j; let c = chunks.get(k); if (!c) chunks.set(k, c = { B: new Bat(), x: (i + .5) * CH, z: (j + .5) * CH, g: new THREE.Group(), geo: [] }); return c.B; };
  const clear = (x, y, z, r = 3.6, dy = 5) => {
    for (const k of rails) { if (k.own || k.moving) continue; const n = railNear(k, x, z); if (n && n.d < r && Math.abs(n.h - y) < dy) return false; }
    for (const s of surfs) if (s.b + s.H > y - dy && Math.hypot(s.x - x, s.z - z) < (s.L || s.R || 0) + r) return false;
    return true;
  };
  const inOther = (x, z, y, me) => boxes.some(b => b !== me && b.h > y && !(b.y0 > y) && Math.abs(x - b.x) < b.hw + .3 && Math.abs(z - b.z) < b.hd + .3);

  // una torre: cuerpo bajo (0 → h1) y cuerpo alto (h1 → h), cada uno con sus cuatro caras
  const towers = [];
  for (const t of fx.rooftops) {
    if (!t.h1) continue;
    const lo = boxes.find(b => b.top && Math.abs(b.x - t.bx) < .1 && Math.abs(b.z - t.bz) < .1 && Math.abs(b.h - t.h1) < .1);
    if (lo) towers.push({ t, tiers: [{ b: lo, x: lo.x, z: lo.z, hw: lo.hw, hd: lo.hd, y0: MIN_Y, y1: t.h1 }, { b: null, x: t.x, z: t.z, hw: t.hw, hd: t.hd, y0: t.h1 + (t.h - t.h1) * .66, y1: t.h }] });
  }
  // escaparates: toldo de rayas, zócalo, puerta y género, todo rasante (≤ 0,24 m) porque ahí abajo se hace wallride. De noche se recortan sobre la luz
  function shops(T, R, P) {
    for (const [sx, sz] of SIDES) {
      const L = (sx ? T.hd : T.hw) * 2; if (L < 5.5) continue;
      const ry = Math.atan2(sx, sz), cs = Math.cos(ry), sn = Math.sin(ry), X0 = T.x + sx * T.hw, Z0 = T.z + sz * T.hd, bays = Math.max(1, Math.min(4, Math.floor((L - 1.6) / 5.2))), bw = (L - 1.8) / bays, pW = bw - .88; if (pW < 1.6) continue;
      const B = chunk(X0, Z0), bx = (w, h, d, c, u, y, o) => B.box(w, h, d, c, X0 + cs * u + sn * o, y, Z0 - sn * u + cs * o, ry, false);
      for (let i = 0; i < bays; i++) {
        const u = ((i + .5) / bays - .5) * (L - 1.8), c1 = R.pick([P[2], P[3], P[4], ...CLOTH.slice(0, 1)]), n = Math.max(3, Math.round(pW / .62)), k = R.next();
        if (k < .7) for (let j = 0; j < n; j++) bx(pW / n, .62 - (j % 2) * .06, .1, j % 2 ? 0xfaf6ec : c1, u + (j + .5) * pW / n - pW / 2, 3.12, .18);
        bx(pW + .1, .42, .1, shade(c1, .72), u, .62, .16); for (const e of [-.5, .5]) bx(.14, 2.75, .1, 0x2a2e3c, u + e * pW, 2.02, .16);
        const door = (R.next() - .5) * (pW - 1.5); bx(.1, 2.3, .08, 0x2a2e3c, u + door - .55, 1.6, .17); bx(.1, 2.3, .08, 0x2a2e3c, u + door + .55, 1.6, .17); bx(.08, .5, .08, 0xf2c230, u + door + .38, 1.5, .18);
        for (let j = 0; j < 4; j++) { const g = (j + .5) / 4 * pW - pW / 2; if (Math.abs(g - door) < .8) continue; const h = .35 + R.next() * .8; bx(.34 + R.next() * .3, h, .06, R.pick([...CLOTH, 0x4a3a4a]), u + g, .85 + h / 2, .16); }
      }
    }
  }
  const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const ledAt = (tier, sx, sz) => fx.ledFacades.find(f => Math.abs(f.x - (tier.x + sx * tier.hw)) < 1 + (sx ? 0 : tier.hw * .4) && Math.abs(f.z - (tier.z + sz * tier.hd)) < 1 + (sz ? 0 : tier.hd * .4) && f.y > tier.y0 - MIN_Y && f.y < tier.y1);

  let nMural = 0;
  for (const { t, tiers } of towers) {
    const R = createRng(Math.floor(hp(t.x, t.z, 5) * 1e9)), bar = barrioOf(t.x, t.z), P = PAL[bar], accent = R.pick([P[2], P[3], P[4]]);
    const live = bar === 'norte' ? .7 : bar === 'mar' ? .7 : .9;   // norte y mar, más oficinas; oeste y este, más viviendas
    let mural = R.next() < .6; const pat = R.next() * 3 | 0;   // reparto de balcones: por columnas, al tresbolillo o casi todos
    shops(tiers[0], R, P);
    tiers.forEach((T, ti) => {
      for (const [sx, sz] of SIDES) {
        const span = (sx ? T.hd : T.hw) * 2, H = T.y1 - T.y0; if (span < 6 || H < 6) continue;
        const ry = Math.atan2(sx, sz), cs = Math.cos(ry), sn = Math.sin(ry), fx0 = T.x + sx * T.hw, fz0 = T.z + sz * T.hd;
        const at = (u, o) => [fx0 + cs * u + sn * o, fz0 - sn * u + cs * o];   // u: a lo largo de la cara · o: hacia fuera
        const B = chunk(fx0, fz0), bx = (w, h, d, c, u, y, o, hull = false) => { const [X, Z] = at(u, o); B.box(w, h, d, c, X, y, Z, ry, hull); };
        const led = ledAt(T, sx, sz);
        if (led) {   // de día, mural; de noche lo tapa la pantalla
          if (!mural || ti || led.w < 9 || inOther(...at(0, 1.5), 20, T.b)) continue;
          mural = false; const n = led.w > 14 ? 18 : 16, s = (led.w - .8) / n, yb = Math.max(MIN_Y - 4, led.y - led.h / 2 + 1), m = Math.min(30, Math.floor((led.y + led.h / 2 - 1 - yb) / s)); if (m < 14) continue;
          const f = MURAL[KINDS[nMural++ % KINDS.length]](P, n, m);
          for (let v = 0; v < m; v++) for (let u = 0; u < n;) { const c = f(u, v); let e = u + 1; while (e < n && f(e, v) === c) e++; bx((e - u) * s, s, .1, c, ((u + e) / 2 - n / 2) * s, yb + (v + .5) * s, .17); u = e; }
          bx(n * s + .3, .22, .16, P[4], 0, yb - .1, .15); bx(n * s + .3, .22, .16, P[4], 0, yb + m * s + .1, .15);
          continue;
        }
        const kind = R.next(), cols = Math.max(1, Math.floor((span - 1.4) / 4.4)), cw = (span - 1.4) / cols, off = R.next() * 2 | 0;
        if (kind > live + .22) continue;                                                               // cara limpia: la vista descansa
        if (kind < live * .72) {   // balcones
          for (let y = Math.ceil((T.y0 - 5) / FLOOR) * FLOOR + 5; y < T.y1 - 3; y += FLOOR) for (let c = 0; c < cols; c++) {
            const u = (c - (cols - 1) / 2) * cw, fl = Math.round((y - 5) / FLOOR); if (pat === 0 ? (c + off) % 2 && cols > 1 : pat === 1 ? (c + fl + off) % 2 : R.next() < .3) continue;
            const [X, Z] = at(u, .8); if (!clear(X, y, Z) || inOther(X, Z, y, T.b)) continue;
            const w = Math.min(3.2, cw - .7), yb = y - 1.25, q = R.next();
            bx(w, .2, 1.25, shade(P[1], .94), u, yb, .7, true); bx(w, .1, .1, accent, u, yb + 1.05, 1.28); bx(w - .1, .68, .06, q < .5 ? accent : shade(P[0], .9), u, yb + .55, 1.27);
            for (const k of [-1, 1]) bx(.08, .95, 1.1, shade(P[1], .8), u + k * (w / 2 - .04), yb + .55, .7);
            if (q < .4) for (const k of [-1, 0, 1]) { const g = GREEN[(fl + k + 4) % 4]; bx(.55, .5 + R.next() * .3, .4, g, u + k * w * .28, yb + 1.15, 1.3); if (R.next() < .5) bx(.2, .2, .2, R.pick([0xff7898, 0xfff088, 0xffffff]), u + k * w * .28, yb + 1.5, 1.45); }
            else if (q < .58) { bx(w - .3, .04, .04, 0x3a3a46, u, yb + 1.9, 1.15); for (let k = 0; k < 3; k++) bx(.5, .7, .05, CLOTH[(fl * 3 + k + c) % 6], u + (k - 1) * w * .27, yb + 1.52, 1.15); }
            else if (q < .7) { bx(w + .2, .1, 1.5, k2(fl, c) ? accent : P[1], u, yb + 2.5, .8); }                                                                                 // toldo
            if (q > .7 || (q < .4 && R.next() < .35)) { const [PX, PZ] = at(u + (R.next() - .5) * w * .4, .75); people.push({ x: PX, y: yb + .1, z: PZ, ry, c: R.pick(CLOTH), s: R.pick(SKIN), ph: R.next() * TAU }); }
          }
        } else if (kind < live) {   // jardín vertical: dos o tres columnas de verde que caen desde arriba
          for (let c = 0; c < cols; c++) { if ((c + off) % 2) continue; const u = (c - (cols - 1) / 2) * cw; let y = T.y1 - .8; const end = T.y1 - H * (.45 + .5 * R.next());
            while (y > end) { const h = 1.4 + R.next() * 1.8, [X, Z] = at(u, .5); if (clear(X, y, Z, 2.6)) bx(1.3 + R.next() * 1.3, h, .35 + R.next() * .3, R.pick(GREEN), u + (R.next() - .5) * .5, y - h / 2, .3); y -= h * .9; } }
        } else {   // aires acondicionados con su tubería
          for (let c = 0; c < cols; c++) { const u = (c - .5 - (cols - 1) / 2) * cw + .3; if (c === 0 || R.next() < .35) continue; bx(.14, H - 2, .14, 0x9aa2ae, u + .75, T.y0 + H / 2, .22);
            for (let y = Math.ceil((T.y0 - 5) / FLOOR) * FLOOR + 5; y < T.y1 - 3; y += FLOOR) if (R.next() < .62) { bx(1.15, .85, .6, 0xe6eaf0, u, y - 1.2, .42, true); bx(.6, .6, .06, 0x5a6472, u - .14, y - 1.2, .74); } }
        }
      }
      if (!ti) {   // terraza intermedia: arbustos pegados al pretil, donde no llega ninguna barra
        for (const [sx, sz] of SIDES) { const L = (sx ? T.hd : T.hw) * 2, n = Math.floor(L / 2.2); for (let k = 0; k < n; k++) {
          const u = (k + .5) / n * L - L / 2, X = T.x + (sx ? sx * (T.hw - .75) : u), Z = T.z + (sz ? sz * (T.hd - .75) : u); if (R.next() < .45 || !clear(X, T.y1, Z, 6, 7)) continue;
          if (Math.abs(X - t.x) < t.hw + .6 && Math.abs(Z - t.z) < t.hd + .6) continue;
          const g = R.pick(GREEN), h = .5 + R.next() * .5; chunk(X, Z).box(1.2, .35, .8, shade(P[1], .8), X, T.y1 + .2, Z, sx ? Math.PI / 2 : 0, false); chunk(X, Z).box(1.1, h, .75, g, X, T.y1 + .35 + h / 2, Z, sx ? Math.PI / 2 : 0, false); } }
      }
    });
  }
  function k2(a, b) { return (a + b) % 4 < 2; }

  const root = new THREE.Group(); root.userData.noMini = true; world.add(root);
  let nBox = 0;
  const skin = skinMat(M.toon.clone());   // la misma textura que el edificio (src/render/floor.js)
  for (const c of chunks.values()) {
    c.g.userData.noMini = true; root.add(c.g);
    for (const [list, m, col] of [[c.B.b, skin, true], [c.B.h, M.hull, false]]) if (list.length) {
      const geo = Bat.geo(list, col), o = new THREE.Mesh(geo, m); o.userData.noMini = true; c.g.add(o); c.geo.push({ list, geo, off: new Map() }); nBox += list.length; }
  }

  // ---------- vecinos: un cuerpo con brazos por persona; la animación va en la GPU ----------
  const U = { uT: { value: 0 }, uP: { value: new THREE.Vector3(0, -99, 0) }, uE: { value: 0 } };
  const crowd = new THREE.Group(); crowd.userData.dyn = true; crowd.userData.noMini = true; root.add(crowd);
  const manM = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad });
  manM.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT, uE; uniform vec3 uP; attribute float aPh; attribute float aArm;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 ip = instanceMatrix[3].xyz; float e = uE * (1. - smoothstep(35., 95., distance(ip, uP)));
      transformed.y += abs(sin(uT * 8. + aPh)) * .32 * e + sin(uT * 1.5 + aPh) * .02;
      transformed.y += aArm * e * (.5 + .12 * sin(uT * 13. + aPh)); transformed.x += (1. - e) * sin(uT * .7 + aPh) * .04;`);
  };
  const G = (list, arm) => { const g = Bat.geo(list, false), n = g.attributes.position.count, a = new Float32Array(n); if (arm) for (let i = arm * 24; i < n; i++) a[i] = 1; g.setAttribute('aArm', new THREE.BufferAttribute(a, 1)); return g; };
  const bodyG = G([[.5, .75, .32, 0, 0, .95, 0, 0], [.44, .6, .28, 0, 0, .3, 0, 0], [.14, .6, .16, 0, -.33, .95, 0, 0], [.14, .6, .16, 0, .33, .95, 0, 0]], 2), headG = G([[.36, .38, .36, 0, 0, 1.54, 0, 0]]);
  const _m = new THREE.Matrix4(), _c = new THREE.Color(), men = [];
  if (people.length) for (const [g, k] of [[bodyG, 'c'], [headG, 's']]) {
    g.setAttribute('aPh', new THREE.InstancedBufferAttribute(new Float32Array(people.map(p => p.ph)), 1));
    const im = new THREE.InstancedMesh(g, manM, people.length); im.frustumCulled = false; im.userData.noMini = true;
    people.forEach((p, i) => { im.setMatrixAt(i, _m.makeRotationY(p.ry).setPosition(p.x, p.y, p.z)); im.setColorAt(i, _c.setHex(p[k])); }); crowd.add(im); men.push(im);
  }

  // ---------- por fotograma ----------
  let cullT = 0;
  function update(dt, S, live, cam, q = 0) {
    U.uT.value += dt;
    let want = 0;
    if (S) { U.uP.value.set(S.x, S.y, S.z); if (live) { const v = Math.hypot(S.vx, S.vz); want = S.combo ? Math.min(1, .55 + S.combo.mult * .08) : S.grind || (S.drifting && v > 9) || (!S.grounded && S.y > 5) ? .7 : 0; } }
    U.uE.value += (want - U.uE.value) * (1 - Math.exp(-dt * (want > U.uE.value ? 5 : 1.2)));
    if ((cullT -= dt) > 0) return; cullT = .25;
    const far = [380, 250, 150][q]; crowd.visible = q < 2;
    for (const c of chunks.values()) c.g.visible = Math.hypot(c.x - cam.x, c.z - cam.z) < far + CH * .7;
  }

  // ---------- destrucción masiva: lo que cuelga de un trozo roto desaparece con él y vuelve con él ----------
  const inside = (R, x, y, z, m) => x > R[0] - m && x < R[3] + m && y > R[1] - m && y < R[4] + m && z > R[2] - m && z < R[5] + m;
  function damage(R) {
    for (const c of chunks.values()) { if (Math.abs(c.x - (R[0] + R[3]) / 2) > CH || Math.abs(c.z - (R[2] + R[5]) / 2) > CH) continue;
      for (const g of c.geo) { const a = g.geo.attributes.position; let hit = false; g.list.forEach((b, i) => { if (g.off.has(i) || !inside(R, b[4], b[5], b[6], 1.4)) return; g.off.set(i, a.array.slice(i * 72, i * 72 + 72)); a.array.fill(0, i * 72, i * 72 + 72); hit = true; }); if (hit) a.needsUpdate = true; } }
    people.forEach((p, i) => { if (!p.off && inside(R, p.x, p.y, p.z, 1.4)) { p.off = true; for (const im of men) { im.setMatrixAt(i, _m.makeScale(0, 0, 0)); im.instanceMatrix.needsUpdate = true; } } });
  }
  function restore(R) {   // sin R: todo
    for (const c of chunks.values()) for (const g of c.geo) { if (!g.off.size) continue; const a = g.geo.attributes.position; for (const [i, v] of g.off) { const b = g.list[i]; if (R && !inside(R, b[4], b[5], b[6], 1.8)) continue; a.array.set(v, i * 72); g.off.delete(i); } a.needsUpdate = true; }
    people.forEach((p, i) => { if (p.off && (!R || inside(R, p.x, p.y, p.z, 1.8))) { p.off = false; for (const im of men) { im.setMatrixAt(i, _m.makeRotationY(p.ry).setPosition(p.x, p.y, p.z)); im.instanceMatrix.needsUpdate = true; } } });
  }
  return { update, damage, restore, stats: { torres: towers.length, cajas: nBox, vecinos: people.length, murales: nMural } };
}

// ventanas que se encienden una a una al anochecer: cada caja del lote de luces lleva su momento
export function windowsByDusk(win) {
  const n = win.geometry.attributes.position.count, a = new Float32Array(n), u = { value: 1 };
  for (let i = 0; i < n; i += 24) a.fill(.02 + .96 * hp(i, 3.7, 1), i, i + 24);
  win.geometry.setAttribute('aOn', new THREE.BufferAttribute(a, 1));
  win.material.onBeforeCompile = sh => { sh.uniforms.uOn = u; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aOn; uniform float uOn;').replace('#include <project_vertex>', '#include <project_vertex>\nif (aOn > uOn) gl_Position = vec4(2., 2., 2., 1.);'); };
  win.material.needsUpdate = true;
  return k => { u.value = k; };
}
