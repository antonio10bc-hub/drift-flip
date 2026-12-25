// Drift Flip · AMBIENTE DE LOS CIRCUITOS (DISENO.md §17.7). Lo que hizo la ciudad más viva y creíble, llevado a los nueve circuitos y
// configurado en cada uno con def.env: suelo con manchas y detalle (como el césped y las plazas por distrito), nubes de vóxeles que pasan,
// bandadas en lo alto y pájaros posados junto a la pista que se espantan al pasar un coche (las gaviotas y palomas de la ciudad),
// partículas del sitio alrededor de la cámara (polvo, nieve, pétalos, luciérnagas, vapor de neón), barcos que cruzan el agua
// y público en una tribuna junto a la recta de meta.
// Todo es decorado sin colisiones y sale de su propio generador (createRng): no cambia el azar del circuito, del relleno ni de los rivales.
import * as THREE from 'three';
import { createRng } from '../city/map-kit.js';
import { bake } from '../core/bake.js';
import { LOD } from '../core/boxes.js';
import { TAU } from '../core/math.js';

const hashStr = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const SKIN = [0xf0c8a0, 0xd8a078, 0xa87050, 0x7a4a30, 0xf4d8b8];

// X: ayudantes de buildRace (src/race/race.js)
export function buildEnv(def, X) {
  const E = def.env; if (!E) return;
  const { box, K, R, group, part, ownM, grad } = X, HWS = R.HWS;
  const { rnd, next } = createRng(hashStr(def.id + ':ambiente')), pick = a => a[next() * a.length | 0];
  const kept = (x, z, m = 0) => R.keep.some(([kx, kz, r]) => Math.hypot(x - kx, z - kz) < r + m);
  const free = (x, z, m) => !R.water(x, z) && K.dist(x, z)[0] > HWS + m && !kept(x, z);
  const solidAt = (x, z, m = .5) => R.solid.some(b => Math.abs(x - b.x) < b.hw + m && Math.abs(z - b.z) < b.hd + m);
  const cars = [];   // posiciones de los coches este fotograma (el tuyo y los rivales)

  // ---------- suelo: manchas de otro tono y detalle suelto (matas, piedras, flores…) ----------
  if (E.ground) {
    const G = E.ground;
    for (let i = 0; i < (G.n ?? 260); i++) {
      const x = rnd(-300, 300), z = rnd(-300, 300), w = rnd(5, 18), d = rnd(5, 18);
      if (free(x, z, 3 + Math.max(w, d) * .72)) box(w, .04, d, pick(G.patch), x, .02 + (i % 7) * .004, z, false, rnd(0, TAU));
    }
    if (G.bits) for (let i = 0; i < (G.nb ?? 600); i++) {
      const x = rnd(-290, 290), z = rnd(-290, 290); if (!free(x, z, 2.5) || solidAt(x, z)) continue;
      const [s0, s1] = G.size ?? [.3, .9], s = rnd(s0, s1), h = s * rnd(.5, 1.5);
      box(s, h, s * rnd(.6, 1.2), pick(G.bits), x, h / 2, z, false, rnd(0, TAU));
    }
  }

  // ---------- nubes de vóxeles: un solo grupo que gira despacio alrededor del circuito ----------
  if (E.clouds) {
    const C = E.clouds, g = K.dyn(), [y0, y1] = C.y ?? [80, 130];
    for (let i = 0; i < (C.n ?? 14); i++) {
      const a = rnd(0, TAU), r = rnd(120, 430), x = Math.cos(a) * r, z = Math.sin(a) * r, y = rnd(y0, y1), s = rnd(.7, 1.4), n = 3 + (next() * 4 | 0);
      for (let k = 0; k < n; k++) part(g, rnd(14, 30) * s, rnd(4, 8) * s, rnd(10, 22) * s, k % 2 ? C.col : (C.col2 ?? C.col), x + rnd(-16, 16) * s, y + rnd(-1, 4) * s, z + rnd(-9, 9) * s, false);
    }
    bake(g, {}); K.anim(t => { g.rotation.y = t * (C.v ?? .004); });
  }

  // ---------- pájaros: bandadas en lo alto y grupos posados junto a la pista que se espantan con los coches ----------
  if (E.birds) {
    const B = E.birds, sz = B.size ?? 1, birds = [];
    const [h0, h1] = B.h ?? [28, 60];
    for (let f = 0; f < (B.flocks ?? 3); f++) {
      const cx = rnd(-200, 200), cz = rnd(-200, 200), r = rnd(25, 70), h = rnd(h0, h1), v = rnd(.12, .25) * (next() < .5 ? -1 : 1), n = 4 + (next() * 5 | 0);
      for (let k = 0; k < n; k++) birds.push({ m: 0, cx, cz, r: r + rnd(-7, 7), h: h + rnd(-3, 3), v, ph: k * .09 * Math.sign(v) * -1 + rnd(-.03, .03), fp: rnd(0, TAU), p: new THREE.Vector3() });
    }
    for (let q = 0, tries = 0; q < (B.ground ?? 0) && tries < 60; tries++) {
      const sd = next() < .5 ? 1 : -1, s = rnd(0, R.L), p = K.P(s, sd * (HWS + rnd(4, 8)));
      if (p.y > .3 || !free(p.x, p.z, 2.5) || solidAt(p.x, p.z, 1.5) || Math.abs(s - R.startS) < 60) continue;
      q++; R.envKeep.push([p.x, p.z, 5]);   // el decorado detallado (src/deco) no pone nada encima
      const n = 4 + (next() * 5 | 0);
      for (let k = 0; k < n; k++) { const hx = p.x + rnd(-2.5, 2.5), hz = p.z + rnd(-2.5, 2.5); birds.push({ m: 1, st: 0, hx, hz, yaw: rnd(0, TAU), fp: rnd(0, TAU), t: 0, p: new THREE.Vector3(hx, 0, hz), v: new THREE.Vector3() }); }
    }
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), ownM(new THREE.MeshToonMaterial({ gradientMap: grad })), birds.length * 3);
    im.frustumCulled = false; group.add(im);
    const cB = new THREE.Color(B.col[0]), cW = new THREE.Color(B.col[1] ?? B.col[0]);
    birds.forEach((_, i) => { im.setColorAt(i * 3, cB); im.setColorAt(i * 3 + 1, cW); im.setColorAt(i * 3 + 2, cW); });
    const base = new THREE.Matrix4(), out = new THREE.Matrix4(), T1 = new THREE.Matrix4(), Rz = new THREE.Matrix4(), T2 = new THREE.Matrix4(), Sm = new THREE.Matrix4(), Rx = new THREE.Matrix4();
    const put = (i, b, yaw, flap, pitch = 0) => {
      base.makeRotationY(yaw).multiply(Rx.makeRotationX(pitch)).setPosition(b.p);
      im.setMatrixAt(i * 3, out.copy(base).multiply(Sm.makeScale(.32 * sz, .28 * sz, .85 * sz)));
      for (const sd of [-1, 1]) {
        T1.makeTranslation(sd * .14 * sz, .05 * sz, 0); Rz.makeRotationZ(sd * flap); T2.makeTranslation(sd * .5 * sz, 0, 0); Sm.makeScale(1 * sz, .06 * sz, .42 * sz);
        im.setMatrixAt(i * 3 + (sd > 0 ? 1 : 2), out.copy(base).multiply(T1).multiply(Rz).multiply(T2).multiply(Sm));
      }
    };
    K.anim((t, dt) => {
      for (let i = 0; i < birds.length; i++) {
        const b = birds[i];
        if (b.m === 0) {   // bandada: vuelta lenta, aleteo a ratos y planeo
          const a = t * b.v + b.ph, sg = Math.sign(b.v);
          b.p.set(b.cx + Math.cos(a) * b.r, b.h + Math.sin(t * .6 + b.fp) * 1.5, b.cz + Math.sin(a) * b.r);
          put(i, b, Math.atan2(-Math.sin(a) * sg, Math.cos(a) * sg), Math.sin(t * 10 + b.fp) * .7 * (Math.sin(t * .9 + b.fp) > -.2 ? 1 : .1));
          continue;
        }
        if (b.st === 0) {   // posado: picotea; si se acerca un coche, sale volando lejos de él
          let near = null; for (const c of cars) if (Math.hypot(c.x - b.hx, c.z - b.hz) < 22) { near = c; break; }
          if (near) { const dx = b.hx - near.x, dz = b.hz - near.z, l = Math.hypot(dx, dz) || 1; b.st = 1; b.t = 0; b.v.set(dx / l * rnd(7, 11) + rnd(-2, 2), rnd(5, 8), dz / l * rnd(7, 11) + rnd(-2, 2)); }
          b.p.set(b.hx, .15 * sz + Math.max(0, Math.sin(t * 3 + b.fp * 5)) * .06, b.hz);
          put(i, b, b.yaw + Math.sin(t * .5 + b.fp) * .6, -.15, Math.max(0, Math.sin(t * 2.3 + b.fp)) * .5);
          continue;
        }
        b.t += dt;
        if (b.st === 1) { b.v.y += (2 - b.v.y) * Math.min(1, dt * .8); b.p.addScaledVector(b.v, dt); if (b.t > 9) b.st = 2; }
        else {   // vuelve a su sitio y se posa
          const dx = b.hx - b.p.x, dz = b.hz - b.p.z, dy = .15 * sz - b.p.y, l = Math.hypot(dx, dz, dy);
          if (l < .8) { b.st = 0; continue; }
          const sp = Math.min(9, l * 1.5); b.v.set(dx / l * sp, dy / l * sp + (l > 6 ? 1.5 : 0), dz / l * sp); b.p.addScaledVector(b.v, dt);
        }
        put(i, b, Math.atan2(b.v.x, b.v.z), Math.sin(t * 15 + b.fp) * .8);
      }
      im.instanceMatrix.needsUpdate = true;
    });
  }

  // ---------- partículas del sitio alrededor de la cámara (se recolocan al salir de su caja) ----------
  if (E.motes) {
    const Mo = E.motes, n = Mo.n ?? 160, A = Mo.box ?? 70, H = Mo.hh ?? 30, kind = Mo.kind;
    const mat = Mo.glow ? new THREE.MeshBasicMaterial({ color: 0xffffff }) : new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: Mo.op ?? .85, depthWrite: false });
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), ownM(mat), n); im.frustumCulled = false; im.renderOrder = 6; group.add(im);
    const P = [], col = new THREE.Color(), [s0, s1] = Mo.size ?? [.1, .2];
    for (let i = 0; i < n; i++) { P.push({ x: rnd(-A, A) / 2, y: rnd(0, H), z: rnd(-A, A) / 2, s: rnd(s0, s1), ph: rnd(0, TAU), v: rnd(.6, 1.4) }); im.setColorAt(i, col.setHex(pick(Mo.col))); }
    const o = new THREE.Object3D(), wrap = (v, c, a) => c + (((v - c + a / 2) % a) + a) % a - a / 2, [wx, wz] = Mo.wind ?? [1, .4];
    K.anim((t, dt, riv, S, cam) => {
      const c = cam ? cam.position : S; if (!c) return;
      const n = im.count = Math.round(P.length * (LOD.px > 1.5 ? .4 : LOD.px > 1 ? .7 : 1));   // menos en calidad media y baja
      for (let i = 0; i < n; i++) {
        const q = P[i]; let sc = q.s, rx = 0, ry = 0;
        if (kind === 'nieve') { q.x += (wx + Math.sin(t * .8 + q.ph) * .8) * dt; q.z += wz * dt; q.y -= (1.6 + q.v) * dt; }
        else if (kind === 'petalos') { q.x += (wx * 1.3 + Math.sin(t + q.ph) * .9) * dt; q.z += wz * dt; q.y -= (.5 + q.v * .5) * dt; rx = t * 2 * q.v + q.ph; ry = t * 1.3 + q.ph; }
        else if (kind === 'polvo') { q.x += wx * 2.5 * q.v * dt; q.z += wz * 2.5 * q.v * dt; q.y += Math.sin(t * .7 + q.ph) * .3 * dt; }
        else if (kind === 'luciernagas') { q.x += Math.sin(t * .6 + q.ph) * dt; q.z += Math.cos(t * .5 + q.ph * 2) * dt; q.y += Math.sin(t * 1.1 + q.ph) * .4 * dt; sc *= Math.sin(t * 2.4 * q.v + q.ph) > .2 ? 1 : .15; }
        else if (kind === 'vapor') { q.x += wx * .4 * dt; q.y += (.6 + q.v * .8) * dt; sc *= .8 + .2 * Math.sin(t * 3 + q.ph); }
        q.x = wrap(q.x, c.x, A); q.z = wrap(q.z, c.z, A);
        q.y = Mo.ground ? (((q.y % H) + H) % H) : wrap(q.y, c.y + H * .2, H);   // ground: a ras de suelo (0..H), si no alrededor de la cámara
        o.position.set(q.x, Mo.ground ? q.y + .3 : q.y, q.z); o.rotation.set(rx, ry, 0); o.scale.set(sc * (kind === 'petalos' ? 1.6 : 1), sc * (kind === 'petalos' ? .3 : 1), sc); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
    });
  }

  // ---------- barcos que cruzan el agua por carriles (lejos de la pista) ----------
  for (const L of E.boats || []) {
    for (let i = 0; i < L.n; i++) {
      const g = K.dyn(), kind = L.kind[i % L.kind.length], hull = pick(L.col ?? [0xf4f4f0]);
      if (kind === 'vela') { part(g, 2.4, 1, 7, hull, 0, .4, 0); part(g, 2, .5, 3, 0xc8a070, 0, 1, -.6, false); part(g, .2, 9, .2, 0xe8e8e0, 0, 5.4, .6, false); for (let k = 0; k < 4; k++) part(g, .1, 2, 4 - k * .9, 0xffffff, 0, 1.8 + k * 2, -.6 + k * .45, false); }
      else if (kind === 'ferry') { part(g, 6, 2, 20, 0x2a7a4a, 0, .6, 0); part(g, 5.4, 1.8, 14, 0xf2d040, 0, 2.5, 0); part(g, 4.6, 1.4, 8, 0xf4f4f0, 0, 4, 0); part(g, 1, 2, 1, 0xd83a3a, 0, 5.6, -2, false); }
      else if (kind === 'lancha') { part(g, 2.2, .9, 6, hull, 0, .35, 0); part(g, 1.8, .8, 2, 0x2a3a5a, 0, 1.1, -.4); part(g, 2.6, .1, 4, 0xffffff, 0, -.05, -5, false); }
      else { part(g, 9, 4, 52, hull, 0, 1.2, 0); part(g, 8, .4, 50, 0xb83a3a, 0, -.8, 0, false); for (let k = 0; k < 6; k++) part(g, 7.6, 2.4 + (k % 3), 5.4, pick([0xd83a3a, 0x3a7ad8, 0xf2c230, 0x3ab85a, 0xe8823a]), 0, 4.3, -16 + k * 6.2); part(g, 8, 7, 6, 0xf4f4f0, 0, 6.5, 22); part(g, 2, 3, 2, 0xd83a3a, 0, 11.5, 23, false); }
      bake(g, {});
      const lane = rnd(L.at[0], L.at[1]), len = L.to - L.from, v = (L.v ?? 4) * rnd(.6, 1.3) * (next() < .5 ? 1 : -1), off = rnd(0, len), bob = rnd(0, TAU);
      K.anim(t => {
        const u = L.from + (((off + t * v) % len) + len) % len;
        if (L.axis === 'z') g.position.set(lane, 0, u); else g.position.set(u, 0, lane);
        g.rotation.y = (L.axis === 'z' ? 0 : Math.PI / 2) + (v < 0 ? Math.PI : 0); g.rotation.z = Math.sin(t * 1.1 + bob) * .03; g.position.y = Math.sin(t * .9 + bob) * .15;
      });
    }
  }

  // ---------- público: tribuna por fuera de la recta de meta, en el lado que esté libre ----------
  if (E.crowd !== false) {
    const Cw = E.crowd || {}, s0 = R.startS, U = 22, rows = 4;
    const okSide = sd => {
      for (let u = -U - 2; u <= U + 2; u += 3) for (const off of [HWS + 1.5, HWS + 5, HWS + 9, HWS + 12]) {
        const p = K.P(s0 + u, sd * off); if (p.y > .5 || Math.abs(p.k) > .01 || R.water(p.x, p.z) || solidAt(p.x, p.z) || kept(p.x, p.z, 2) || K.dist(p.x, p.z)[0] < off - 2) return false;
      }
      return !R.opens.some(([a, b, s]) => s === sd && b > s0 - U - 6 && a < s0 + U + 6);
    };
    const sd = [-1, 1].find(okSide);
    if (sd) {
      const at = (u, off) => K.P(s0 + u, sd * off), c = at(0, 0), yaw = c.h, tier = 1.8;
      for (let u = -U; u <= U; u += 8) { const q = at(u, HWS + 7); R.envKeep.push([q.x, q.z, 9]); }   // sitio de la tribuna: el decorado detallado lo deja libre
      for (let k = 0; k < rows; k++) { const p = at(0, HWS + 3.2 + k * tier), h = .9 + k * .9; box(tier, h, U * 2, 0x9a9ea8, p.x, h / 2, p.z, true, yaw); }
      const wall = at(0, HWS + 2.1); box(.4, 1.3, U * 2, 0xf4f4f0, wall.x, .65, wall.z, true, yaw);
      const SP = Cw.cols ?? [0xd83a4a, 0x2a2a36, 0xf2c230, 0x3a7ad8];
      for (let u = -U + 2.5, k = 0; u < U; u += 5, k++) { const p = at(u, HWS + 1.85); box(.06, .9, 4.4, SP[k % SP.length], p.x, .7, p.z, false, yaw); }   // carteles en el murete
      const back = HWS + 3.2 + rows * tier;
      for (let u = -U; u <= U; u += 11) { const p = at(u, back); box(.4, 6.4, .4, 0x5a5e66, p.x, 3.2, p.z, true, yaw); }
      const roof = at(0, HWS + 3 + rows * tier / 2); box(rows * tier + 2.4, .4, U * 2 + 2, Cw.roof ?? 0xd83a4a, roof.x, 6.5, roof.z, true, yaw);
      const crowd = [K.dyn(), K.dyn()], shirts = Cw.shirts ?? [0xd83a4a, 0xf4f4f0, 0x3a7ad8, 0xf2c230, 0x2a2a36, 0x5ad06a, 0xff8a30];
      for (let k = 0; k < rows; k++) for (let u = -U + .6; u < U; u += 1.05) {
        if (next() < .1) continue;
        const p = at(u + rnd(-.15, .15), HWS + 3.2 + k * tier + rnd(-.2, .2)), y = .9 + k * .9, g = crowd[next() < .5 ? 0 : 1];
        part(g, .55, .8, .45, pick(shirts), p.x, y + .4, p.z, false); part(g, .36, .36, .36, pick(SKIN), p.x, y + .98, p.z, false);
        if (next() < .08) { part(g, .05, 1.3, .05, 0x3a3a3a, p.x, y + 1.3, p.z, false); part(g, .04, .5, .8, pick(SP), p.x, y + 1.75, p.z, false).rotation.y = yaw; }
      }
      for (const g of crowd) bake(g, {});
      K.anim(t => { crowd[0].position.y = Math.max(0, Math.sin(t * 5)) * .12; crowd[1].position.y = Math.max(0, Math.sin(t * 5 + 2)) * .12; });
    }
  }

  // los coches de este fotograma, para los pájaros (se rellena antes que el resto de K.anim del ambiente)
  R.anim.unshift((t, dt, riv, S) => { cars.length = 0; if (S) cars.push(S); if (riv) for (const r of riv) cars.push(r); });
}
