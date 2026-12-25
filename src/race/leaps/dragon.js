// Drift Flip · el DRAGÓN del salto de fe de la Gran Muralla (src/race/leap.js, DISENO.md §18.5). Dragón chino de vóxeles: cabeza con mandíbula
// que se abre, cuernos, bigotes, crin y ojos que brillan; cuerpo de segmentos rojos con vientre dorado y aletas que sigue la columna que le da
// src/race/leap.js (en reposo, enroscado bajo la perla; luego te lleva con tirabuzones); patas con garras y llamarada por la boca.
// Solo es lo que se ve: no tiene colisiones. Se carga aparte (import()) la primera vez que se entra en el circuito.
import * as THREE from 'three';
import { Bat } from '../deco/kit.js';

const RED = 0xc8281e, RED2 = 0xa81e18, GOLD = 0xf2c230, GOLD2 = 0xd8a020, TEAL = 0x2a9a7a, WHITE = 0xf4f0e8, INK = 0x15151f;
const NS = 24, GAP = 1.55, S0 = 1.9;

export function build({ M, group }) {
  const root = new THREE.Group(); root.userData.dyn = true; group.add(root);
  const meshes = [];
  const inst = (B, n) => {   // una pieza repetida n veces (segmentos, patas): cuerpo y contorno instanciados
    const out = [];
    for (const [list, mat, col] of [[B.b, M.toon, true], [B.h, M.hull, false], [B.g, M.glow, true]]) {
      if (!list.length) continue;
      const m = new THREE.InstancedMesh(Bat.geo(list, col), mat, n); m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); root.add(m); out.push(m); meshes.push(m);
    }
    return out;
  };
  // segmento del cuerpo: mira hacia +z (hacia la cabeza)
  const seg = new Bat();
  seg.box(1.9, 1.7, 1.75, RED, 0, 0, 0);
  seg.box(1.5, .45, 1.6, GOLD, 0, -.8, 0, 0, false);
  seg.box(2.0, .25, .5, GOLD2, 0, .2, -.55, 0, false);   // escama
  seg.box(.28, .75, .9, TEAL, 0, 1.15, 0, 0, true, -.35);   // aleta
  seg.box(.2, .35, .5, GOLD, 0, 1.55, -.25, 0, false, -.35);
  const SEG = inst(seg, NS);
  // patas con garras (dos pares: cerca del cuello, que sujetan el coche, y a media espalda)
  const leg = new Bat();
  for (const sd of [-1, 1]) {
    leg.box(.55, 1.4, .6, RED2, sd * 1.15, -.9, .1, 0, true, .4, sd * .3);
    leg.box(.7, .35, .8, GOLD, sd * 1.35, -1.6, .45, 0, true);
    for (const c of [-.22, 0, .22]) leg.box(.12, .12, .45, WHITE, sd * 1.35 + c, -1.75, .95, 0, false, .5);
  }
  const LEGS = inst(leg, 2), LEG_AT = [2, 10];
  // cola: penacho de llamas
  const tail = new Bat();
  tail.box(.3, 1.6, 1.4, 0xff6a20, 0, .5, -.6, 0, false, -.5); tail.box(.3, 1.2, 1.1, GOLD, 0, -.3, -.7, 0, false, .6);
  tail.box(1.2, .3, 1.2, 0xff6a20, 0, 0, -.9, 0, false); tail.glow(.2, 1.1, .7, 0xffd040, 0, .6, -.9, 0, -.5);
  const TAIL = new THREE.Group(); root.add(TAIL); tail.addTo(TAIL, M);

  // ---- cabeza: mira hacia +z ----
  const head = new THREE.Group(); root.add(head);
  const hb = new Bat();
  hb.box(2.4, 1.9, 2.4, RED, 0, .1, -.2);   // cráneo
  hb.box(2.0, 1.0, 2.2, RED, 0, .05, 1.9);   // morro
  hb.box(2.1, .3, 2.0, GOLD, 0, -.42, 1.9, 0, false);   // encía
  hb.box(1.4, .4, .5, RED2, 0, .62, 2.85);   // nariz
  for (const sd of [-1, 1]) {
    hb.box(.35, .3, .3, INK, sd * .4, .62, 3.12, 0, false);   // orificios
    hb.box(.75, .65, .3, WHITE, sd * .78, .75, .75, 0, false);   // ojo
    hb.glow(.32, .4, .08, 0xffd040, sd * .82, .75, .92);
    hb.box(.9, .25, .55, GOLD, sd * .78, 1.2, .7, 0, true, 0, sd * -.35);   // ceja
    hb.box(.25, .25, 2.4, GOLD2, sd * .7, 1.55, -1.3, 0, true, -.65);   // cuerno
    hb.box(.2, .2, .9, GOLD2, sd * .7, 2.05, -1.6, 0, true, .4);
    hb.box(.18, .18, 1.0, GOLD2, sd * .7, 1.35, -.95, sd * .6, true, -1.0);
    for (let k = 0; k < 5; k++) hb.box(.12, .12, .9, 0xffa030, sd * (1.0 + k * .55), .2 - k * .22, 2.6 - k * .3, sd * (.9 + k * .15), false, .3 + k * .15);   // bigote
    for (const [y, z] of [[.9, -1.2], [.1, -1.5], [-.6, -1.3]]) hb.box(.5, .7, .9, TEAL, sd * 1.25, y, z, 0, true, .4, sd * .5);   // crin
    for (const z of [1.2, 1.8, 2.4]) hb.box(.15, .3, .15, WHITE, sd * .8, -.65, z, 0, false);   // dientes de arriba
  }
  hb.addTo(head, M);
  const jaw = new THREE.Group(); jaw.position.set(0, -.55, .4); head.add(jaw);
  const jb = new Bat();
  jb.box(1.9, .5, 2.6, RED, 0, -.3, 1.3); jb.box(1.6, .2, 2.2, 0xe84a5a, 0, .02, 1.35, 0, false);   // mandíbula y lengua
  for (const sd of [-1, 1]) for (const z of [1.0, 1.7, 2.3]) jb.box(.15, .3, .15, WHITE, sd * .75, .15, z, 0, false);
  jb.box(.8, .25, 1.2, TEAL, 0, -.6, .8, 0, true, .3);   // barba
  jb.addTo(jaw, M);
  // llamarada: conos que salen de la boca
  const fire = new THREE.Group(); fire.position.set(0, -.3, 3.0); head.add(fire);
  const fm = [0xfff2a0, 0xffb030, 0xff5a1a].map((c, i) => new THREE.MeshBasicMaterial({ color: c, fog: false, transparent: true, opacity: [.95, .8, .55][i], depthWrite: false }));
  const cones = [];
  for (let k = 0; k < 3; k++) { const g = new THREE.ConeGeometry(.9 + k * .7, 9 + k * 3, 10, 1, true).rotateX(Math.PI / 2).translate(0, 0, (9 + k * 3) / 2); const m = new THREE.Mesh(g, fm[k]); m.frustumCulled = false; fire.add(m); cones.push(m); }

  const _o = new THREE.Object3D(), _p = new THREE.Vector3(), _t = new THREE.Vector3();
  const put = (list, i, p, q, s) => { _o.position.set(p[0], p[1], p[2]); _o.lookAt(q[0], q[1], q[2]); _o.scale.setScalar(s); _o.updateMatrix(); for (const m of list) m.setMatrixAt(i, _o.matrix); };
  return {
    pose({ at, vis, open, fire: f, clk }) {
      root.visible = vis; if (!vis) return;
      const h0 = at(0), h1 = at(.9);
      head.position.set(h0[0], h0[1], h0[2]); head.lookAt(_t.set(h0[0] * 2 - h1[0], h0[1] * 2 - h1[1], h0[2] * 2 - h1[2]));
      jaw.rotation.x = open * .65;
      for (let i = 0; i < NS; i++) {
        const s = S0 + i * GAP, p = at(s), q = at(s - .8), k = i / (NS - 1), sc = 1.05 - k * .55;
        put(SEG, i, p, q, sc);
        const li = LEG_AT.indexOf(i); if (li >= 0) put(LEGS, li, p, q, sc);
        if (i === NS - 1) { const e = at(s + 1.1); TAIL.position.set(e[0], e[1], e[2]); TAIL.lookAt(_p.set(p[0], p[1], p[2])); TAIL.scale.setScalar(sc * 1.4); }
      }
      for (const m of meshes) m.instanceMatrix.needsUpdate = true;
      fire.visible = f > .02;
      if (fire.visible) cones.forEach((m, k) => { const fl = 1 + Math.sin(clk * 37 + k * 2) * .12; m.scale.set(f * fl, f * fl, f * (.6 + .4 * f) * (1 + Math.sin(clk * 23 + k) * .08)); });
    },
  };
}
