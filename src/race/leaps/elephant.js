// Drift Flip · salto de fe de la SABANA (src/race/leap.js, DISENO.md §18.5): caes en el lomo de un ELEFANTE gigante con manta de safari, que te
// levanta con la trompa y te lanza por encima de su cabeza a la de una JIRAFA de cuello larguísimo; bajas resbalando por el cuello, caes
// sobre una ESTAMPIDA de ñus que te lleva a la carrera y te deja en la pista.
import * as THREE from 'three';
import { rootOf, piece, Bat, wobble, faceRamp, clamp, smooth, yawOf } from './lib.js';

const GREY = 0x8a8a92, GREY2 = 0x74747c, PINKE = 0xd89a9a, IVORY = 0xf4ecd8, INK = 0x15151f, RED = 0xc8302a, GOLD = 0xf2c230;
const GIR = 0xe8b040, GIR2 = 0x8a4a1a, GNU = 0x4a4440, GNU2 = 0x2e2a28;
const NH = 18;

export function build({ M, group, lp, C, groundH }) {
  const root = rootOf(group), K = C.K, A = K[0];
  // ---- elefante: el lomo (con la manta) a la altura de la diana ----
  const gA = groundH(A[0], A[2]), sc = Math.max(.8, (A[1] - .35 - gA) / 3.3), ele = new THREE.Group(); root.add(ele);
  ele.position.set(A[0] - lp.lip.dx * .6, gA, A[2] - lp.lip.dz * .6); ele.rotation.y = faceRamp(lp); ele.scale.setScalar(sc);
  const legs = [];
  for (const [x, z] of [[-.8, 1.3], [.8, 1.3], [-.8, -1.3], [.8, -1.3]]) { const g = piece(ele, M, B => { B.box(.95, 1.5, .95, GREY, 0, -.75, 0); B.box(1.0, .2, 1.0, IVORY, 0, -1.45, .05, 0, false); }); g.position.set(x, 1.5, z); legs.push(g); }
  piece(ele, M, B => {
    B.box(2.5, 1.9, 4.2, GREY, 0, 2.35, 0); B.box(2.2, .4, 3.6, GREY2, 0, 1.35, 0, 0, false);
    B.box(2.7, .16, 2.4, RED, 0, 3.32, -.1); for (const sd of [-1, 1]) { B.box(.12, 1.1, 2.4, RED, sd * 1.32, 2.8, -.1, 0, false); B.box(.14, .18, 2.4, GOLD, sd * 1.34, 2.25, -.1, 0, false); }   // manta
    B.box(2.8, .1, .18, GOLD, 0, 3.42, 1.1, 0, false); B.box(2.8, .1, .18, GOLD, 0, 3.42, -1.3, 0, false);
    B.box(1.9, 1.8, 1.5, GREY, 0, 2.9, 2.6); B.box(1.5, .6, .6, GREY2, 0, 3.6, 2.4, 0, false);   // cabeza
    for (const sd of [-1, 1]) { B.box(.3, .28, .1, INK, sd * .62, 3.1, 3.36, 0, false); B.box(.18, .18, 1.4, IVORY, sd * .5, 2.15, 3.55, 0, true, -.55); }   // ojos y colmillos
    B.box(.2, .9, .2, GREY2, 0, 2.0, -2.15, 0, false, .4); B.box(.35, .35, .35, INK, 0, 1.6, -2.35, 0, false);   // cola
  });
  const ears = [-1, 1].map(sd => { const e = piece(ele, M, B => { B.box(.2, 2.0, 1.8, GREY, 0, 0, -.9); B.box(.1, 1.5, 1.3, PINKE, sd * -.08, -.05, -.85, 0, false); }); e.position.set(sd * 1.0, 3.0, 2.3); e.userData.sd = sd; return e; });
  // trompa: seis piezas encadenadas que se curvan
  const trunk = []; { let par = ele; for (let j = 0; j < 6; j++) { const g = new THREE.Group(); g.position.set(0, j ? -.62 : 2.45, j ? 0 : 3.3); par.add(g); piece(g, M, B => B.box(.62 - j * .05, .66, .62 - j * .05, GREY, 0, -.31, 0)); trunk.push(g); par = g; } }
  // ---- jirafa: la cabeza en el punto 2 (donde caes), el cuello baja hasta el lomo en el punto 3 ----
  const H2 = K[2], H3 = K[3], gy3 = groundH(H3[0], H3[2]), gir = new THREE.Group(); root.add(gir);
  { const yaw = yawOf(H3, H2), bodyTop = H3[1] - .35, leg = Math.max(1.5, bodyTop - 1.6 - gy3);
    gir.position.set(H3[0], gy3, H3[2]); gir.rotation.y = yaw;
    piece(gir, M, B => {
      for (const [x, z] of [[-.6, 1.1], [.6, 1.1], [-.6, -1.1], [.6, -1.1]]) { B.box(.42, leg, .42, GIR, x, leg / 2, z); B.box(.5, .3, .5, GIR2, x, .15, z, 0, false); }
      B.box(1.7, 1.6, 3.4, GIR, 0, leg + .8, -.4); B.box(.25, 1.2, .25, GIR, 0, leg + .5, -2.2, 0, false, .5);
      for (let k = 0; k < 7; k++) B.box(.5, .5, .06, GIR2, (k % 2 ? .87 : -.87), leg + .6 + (k % 3) * .35, -1.7 + k * .45, Math.PI / 2, false);   // manchas
      const hy = H2[1] - gy3 - .8, dy = hy - (leg + 1.4), dz = Math.hypot(H2[0] - H3[0], H2[2] - H3[2]) - .6, L = Math.hypot(dy, dz);
      for (let s = 0; s < L; s += .9) { const t = s / L, y = leg + 1.4 + dy * t, z = .6 + dz * t; B.box(.9 - t * .25, 1.0, .9 - t * .25, GIR, 0, y, z); if ((s / .9 | 0) % 2) B.box(.08, .45, .45, GIR2, .42 - t * .12, y, z, 0, false); }   // cuello
      for (let s = 0; s < L; s += 1.3) B.box(.12, .5, .4, GIR2, 0, leg + 1.9 + dy * s / L, .4 + dz * s / L, 0, false);   // crin
      const hz = .6 + dz + .2;
      B.box(1.0, .9, 1.7, GIR, 0, hy, hz); B.box(.8, .6, .7, 0xd89a50, 0, hy - .2, hz + 1.0);
      for (const sd of [-1, 1]) { B.box(.16, .6, .16, GIR2, sd * .3, hy + .75, hz - .4); B.box(.26, .26, .26, INK, sd * .3, hy + 1.1, hz - .4, 0, false); B.box(.12, .2, .1, INK, sd * .52, hy + .15, hz + .4, 0, false); B.box(.5, .2, .3, GIR, sd * .7, hy + .25, hz - .5, 0, false); }
    });
  }
  // ---- estampida: ñus instanciados (pastan junto a su tramo; corren contigo al caerles encima) ----
  const gnu = new Bat();
  for (const [x, z] of [[-.35, .7], [.35, .7], [-.35, -.7], [.35, -.7]]) gnu.box(.24, .95, .24, GNU2, x, .48, z);
  gnu.box(1.1, 1.0, 2.2, GNU, 0, 1.4, 0); gnu.box(.6, .5, 1.0, GNU2, 0, 1.95, .5, 0, false);   // cuerpo y crin
  gnu.box(.55, .65, 1.0, GNU, 0, 1.6, 1.5, 0, true, .5); gnu.box(1.1, .14, .16, 0xc8c0b0, 0, 2.0, 1.25, 0, false); gnu.box(.3, .4, .25, 0xe8e0d0, 0, 1.05, 1.75, 0, false);   // cabeza, cuernos y barba
  gnu.box(.15, .7, .15, GNU2, 0, 1.3, -1.2, 0, false, .5);
  const herd = []; for (const [list, mat, col] of [[gnu.b, M.toon, true], [gnu.h, M.hull, false]]) { const m = new THREE.InstancedMesh(Bat.geo(list, col), mat, NH); m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); root.add(m); herd.push(m); }
  const H4 = K[4], H5 = K[5], ry = yawOf(H4, H5), rL = Math.hypot(H5[0] - H4[0], H5[2] - H4[2]), rx = Math.sin(ry), rz = Math.cos(ry);
  const G = Array.from({ length: NH }, (_, i) => { const r1 = Math.sin(i * 12.9898) * 43758.5453 % 1, r2 = Math.sin(i * 78.233) * 43758.5453 % 1; return { off: i < 4 ? (i - 1.5) * .035 : (Math.abs(r1) - .5) * .22, lat: i < 4 ? (i % 2 ? .6 : -.6) : (r2 > 0 ? 1 : -1) * (2.2 + Math.abs(r2) * 4.5), gz: Math.abs(r1) * .3, yaw: r2 * 6 }; });
  const _o = new THREE.Object3D();
  const putG = (i, x, z, yaw, s, bob, pitch) => { _o.position.set(x, groundH(x, z) + bob, z); _o.rotation.set(pitch, yaw, 0); _o.scale.setScalar(s); _o.updateMatrix(); for (const m of herd) m.setMatrixAt(i, _o.matrix); };
  return {
    pose(o) {
      const c = o.clk, m = o.mode, seg = m === 'carry' ? o.seg : -1;
      // elefante: orejas, trompa (se balancea; te levanta y luego te lanza de un latigazo)
      for (const e of ears) e.rotation.y = e.userData.sd * (.25 + Math.sin(c * 2.4) * .25);
      const s0 = m === 'carry' ? o.t : null, sq = s0 != null && s0 < 1 ? wobble(s0, 10, 5) * .06 : 0; ele.scale.set(sc, sc * (1 + sq), sc);
      trunk.forEach((g, j) => {
        let a = .12 + Math.sin(c * 1.4 - j * .6) * .12;
        if (seg === 0) a = -.42 * smooth(o.u);
        else if (seg === 1) a = -.42 + .6 * smooth(clamp(o.u * 3, 0, 1));
        g.rotation.x = a; g.rotation.z = seg < 0 ? Math.sin(c * 1.1 - j * .5) * .1 : 0;
      });
      legs.forEach((g, j) => { g.rotation.x = Math.sin(c * 1.5 + j * Math.PI / 2) * .03; });
      // ñus
      const g4 = C.segs[4], ride = m === 'carry' && seg >= 4, runT = m === 'carry' && seg > 4 ? o.t - g4.t0 - g4.T : m === 'exit' ? (o.t + (C.segs[5]?.T ?? 0)) : null;
      const fade = m === 'exit' ? 1 - smooth(clamp(o.t / 1.2, 0, 1)) : m === 'back' ? smooth(clamp(o.t / 1.1, 0, 1)) : 1;
      G.forEach((q, i) => {
        if (ride || runT != null) {
          const v = ride && seg === 4 ? o.u + q.off : 1 + q.off + (runT * 30) / rL, x = H4[0] + rx * rL * v - rz * q.lat, z = H4[2] + rz * rL * v + rx * q.lat;
          putG(i, x, z, ry, runT != null ? fade : 1, Math.abs(Math.sin((o.t + q.gz) * 13)) * .35, -.08 + Math.sin((o.t + q.gz) * 13) * .08);
        } else {   // pastando al principio de su tramo
          const v = .05 + q.gz + q.off, x = H4[0] + rx * rL * v - rz * q.lat * 1.3, z = H4[2] + rz * rL * v + rx * q.lat * 1.3;
          putG(i, x, z, ry + q.yaw * .4, fade, 0, .25 + Math.sin(c * .8 + i) * .08);
        }
      });
      for (const mm of herd) mm.instanceMatrix.needsUpdate = true;
    },
  };
}
