// Drift Flip · el cielo del menú del globo cuenta algo del sitio elegido:
// - el cielo toma la luz del circuito (su estilo de src/render/render.js: atardecer, noche de neón, niebla…) y la ciudad la de siempre
// - por el cielo vuelan cosas de cada sitio (globos en Capadocia, dirigible de neón en Tokio, ballena en la ciudad…)
// - un cartel flotante con tu medalla y tu mejor tiempo (o SIN CORRER y el tiempo del oro)
import * as THREE from 'three';
import { LOOKS } from '../render/looks.js';
import { CIRCUITS } from '../race/circuits.js';

const SKY_N = ['uHor', 'uMid', 'uTop', 'uDisc', 'uGlow'];

export function makeSkyFx({ root, bx, dyn, bake, BOX, glow, camera, sky }) {
  const tb = (m, w, h, d, c, x, y, z, ry = 0) => bx(m, w, h, d, c, x, y, z, ry);
  const fl = (m, w, h, d, c, x, y, z, ry = 0) => bx(m, w, h, d, c, x, y, z, ry, false);
  const gl = (m, w, h, d, c, x, y, z, ry = 0) => bx(m, w, h, d, c, x, y, z, ry, false, glow(c));
  const anim = new Map();   // id → [f(t)]
  const add = (id, f) => { if (!anim.has(id)) anim.set(id, []); anim.get(id).push(f); };

  // ---------- piezas ----------
  function balloon(p, a, b) {
    for (const [w, h, y, c] of [[1.1, .4, 2.5, a], [1.8, .7, 3, b], [2.1, .8, 3.75, a], [2, .7, 4.5, b], [1.5, .5, 5.1, a], [.8, .3, 5.45, b]]) tb(p, w, h, w, c, 0, y, 0);
    for (const [x, z] of [[-.3, -.3], [.3, -.3], [-.3, .3], [.3, .3]]) fl(p, .05, .9, .05, 0x5a4030, x, 1.85, z);
    tb(p, .7, .45, .7, 0x8a5a30, 0, 1.25, 0); gl(p, .25, .25, .25, 0xffb040, 0, 2.2, 0);
  }
  function bird(p, c, s = 1) {
    const g = dyn(p); tb(g, .55 * s, .2 * s, .2 * s, c, 0, 0, 0); fl(g, .18 * s, .12 * s, .14 * s, 0xf2c230, .33 * s, 0, 0);
    const w1 = dyn(g), w2 = dyn(g); fl(w1, .3 * s, .06 * s, .5 * s, c, 0, 0, .25 * s); fl(w2, .3 * s, .06 * s, .5 * s, c, 0, 0, -.25 * s);
    bake(w1, { geo: BOX }); bake(w2, { geo: BOX }); bake(g, { geo: BOX });
    return { g, w1, w2 };
  }
  function flock(id, p, n, cols, s, R, sp) {
    const B = []; for (let k = 0; k < n; k++) B.push(bird(p, cols[k % cols.length], s));
    add(id, t => B.forEach((b, k) => {
      const a = t * sp + k * .55; b.g.position.set(Math.cos(a) * R + Math.sin(k * 2.1) * .8, Math.sin(a * 2) * .6 + (k % 3) * .7, Math.sin(a) * R * .4);
      b.g.rotation.y = -a - Math.PI / 2; const f = Math.sin(t * 9 + k) * .6; b.w1.rotation.x = f; b.w2.rotation.x = -f;
    }));
  }
  function plane(id, p, body, banner) {
    const g = dyn(p);
    tb(g, 2.2, .5, .5, body, 0, 0, 0); tb(g, .5, .12, 2.6, body, .2, .05, 0); tb(g, .3, .7, .1, body, -1, .35, 0); tb(g, .3, .1, .9, body, -1, .1, 0); fl(g, .5, .3, .4, 0x2a3a5a, .5, .35, 0);
    const prop = dyn(g, 1.15, 0, 0); fl(prop, .05, 1, .12, 0x3a3a3a, 0, 0, 0); bake(prop, { geo: BOX });
    fl(g, 1, .04, .04, 0xdddddd, -1.6, 0, 0);
    banner.forEach((c, k) => tb(g, .7, .7, .06, c, -2.5 - k * .72, 0, 0));
    bake(g, { geo: BOX });
    add(id, t => { const u = ((t * .09) % 1); g.position.set(-18 + u * 36, 3 + Math.sin(t * .8) * .5, 0); g.rotation.z = Math.sin(t * .8) * .05; prop.rotation.x = t * 30; g.visible = u > .02 && u < .98; });
  }
  function whale(id, p) {
    const g = dyn(p);
    tb(g, 5, 1.6, 1.8, 0x4a6a9a, 0, 0, 0); tb(g, 4, .5, 1.5, 0xd8dce8, .2, -.85, 0); tb(g, 1.2, 1.2, 1.4, 0x4a6a9a, -3, .1, 0); fl(g, .2, .2, .2, 0x15151f, 2, .3, .91); fl(g, .2, .2, .2, 0x15151f, 2, .3, -.91);
    tb(g, .8, .2, 1, 0x4a6a9a, .5, -.6, 1.2); tb(g, .8, .2, 1, 0x4a6a9a, .5, -.6, -1.2);
    const tail = dyn(g, -3.7, .1, 0); tb(tail, .8, .2, 2.6, 0x4a6a9a, -.3, 0, 0); bake(tail, { geo: BOX });
    const spout = dyn(g, 1.2, 1, 0); for (let k = 0; k < 4; k++) fl(spout, .2, .2, .2, 0xe8f6ff, Math.sin(k) * .3, k * .3, Math.cos(k) * .3); bake(spout, { geo: BOX });
    bake(g, { geo: BOX });
    add(id, t => { g.position.set(Math.sin(t * .15) * 9, 4 + Math.sin(t * .6) * .8, 0); g.rotation.y = Math.cos(t * .15) > 0 ? 0 : Math.PI; g.rotation.z = Math.sin(t * .6) * .08; tail.rotation.z = Math.sin(t * 2) * .35; spout.scale.setScalar(.6 + .4 * Math.abs(Math.sin(t * 1.3))); });
  }
  function blimp(id, p) {
    const g = dyn(p);
    for (const [w, h, x] of [[1, 1.2, -3.4], [6, 1.9, 0], [1, 1.3, 3.3], [.6, .8, 3.9]]) tb(g, w, h, h, 0x2a2a3a, x, 0, 0);
    gl(g, 5.4, .3, 1.95, 0xff3ab8, 0, .3, 0); gl(g, 5.4, .2, 1.95, 0x3ad8ff, 0, -.25, 0);
    tb(g, 1.6, .5, .7, 0x3a3a4a, .3, -1.2, 0); gl(g, 1.2, .2, .72, 0xfff0a0, .3, -1.2, 0);
    tb(g, .8, 1.2, .1, 0x2a2a3a, -3.9, .6, 0); tb(g, .8, .1, 1.6, 0x2a2a3a, -3.9, 0, 0);
    bake(g, { geo: BOX });
    add(id, t => { g.position.set(Math.sin(t * .1) * 7, 5 + Math.sin(t * .5) * .4, 0); g.rotation.y = Math.cos(t * .1) > 0 ? 0 : Math.PI; });
  }
  function heli(id, p) {
    const g = dyn(p);
    tb(g, 1.8, 1, 1, 0xd83a4a, 0, 0, 0); fl(g, .7, .6, 1.02, 0x2a3a5a, .6, .15, 0); tb(g, 2.2, .3, .3, 0xd83a4a, -1.9, .2, 0); tb(g, .3, .7, .1, 0xf4f4f0, -3, .4, 0);
    fl(g, 1.6, .08, .08, 0x3a3a3a, 0, -.65, .4); fl(g, 1.6, .08, .08, 0x3a3a3a, 0, -.65, -.4);
    const rot = dyn(g, 0, .65, 0); fl(rot, 3.6, .05, .2, 0x3a3a3a, 0, 0, 0); fl(rot, .2, .05, 3.6, 0x3a3a3a, 0, 0, 0); bake(rot, { geo: BOX });
    bake(g, { geo: BOX });
    add(id, t => { g.position.set(Math.sin(t * .2) * 8, 5 + Math.sin(t * .7) * .6, 0); g.rotation.y = Math.cos(t * .2) > 0 ? 0 : Math.PI; g.rotation.z = -.12; rot.rotation.y = t * 25; });
  }
  function kite(id, p, x, y, c1, c2, ph) {
    const g = dyn(p, x, y, 0);
    const d = tb(g, 1.3, 1.3, .1, c1, 0, 0, 0); d.rotation.z = Math.PI / 4; g.children[g.children.length - 1].rotation.z = Math.PI / 4;
    fl(g, .9, .9, .12, c2, 0, 0, 0).rotation.z = Math.PI / 4;
    const tail = []; for (let k = 0; k < 6; k++) { const s = dyn(g); fl(s, .35, .2, .05, k % 2 ? c1 : c2, 0, 0, 0); bake(s, { geo: BOX }); tail.push(s); }
    bake(g, { geo: BOX });
    add(id, t => { g.position.set(x + Math.sin(t * .7 + ph) * .8, y + Math.sin(t * 1.1 + ph) * .5, 0); g.rotation.z = Math.sin(t * 1.3 + ph) * .2; tail.forEach((s, k) => s.position.set(Math.sin(t * 3 + k * .8 + ph) * .3 * (k + 1) * .3, -1 - k * .45, 0)); });
  }
  function glider(id, p, x, y, c, ph) {
    const g = dyn(p, x, y, 0);
    for (let k = -2; k <= 2; k++) tb(g, .7, .25, .9, k % 2 ? c : 0xf4f4f0, k * .68, 1.6 - Math.abs(k) * .22, 0);
    for (const s of [-1, 1]) fl(g, .04, 1.5, .04, 0x8a8a90, s * .6, .8, 0);
    tb(g, .3, .55, .3, 0x2a3a5a, 0, 0, 0);
    bake(g, { geo: BOX });
    add(id, t => { g.position.set(x + Math.sin(t * .25 + ph) * 6, y + Math.sin(t * .5 + ph) * .7, 0); g.rotation.z = Math.cos(t * .25 + ph) * .2; });
  }

  // ---------- lo que vuela en cada sitio ----------
  const BUILD = {
    ciudad(p, id) { whale(id, p); const f = dyn(p, 6, 9, 0); flock(id, f, 4, [0xf4f4f0], .9, 2.5, .5); },
    costa(p, id) { const f = dyn(p, -4, 8, 0); flock(id, f, 5, [0xf4f4f0, 0xe0e4ec], 1, 3, .6); plane(id, p, 0xf4f4f0, [0x2a90c8, 0xf4f4ee, 0x2a90c8, 0xf4f4ee, 0x2a90c8]); },
    alpes(p, id) { heli(id, p); const f = dyn(p, -6, 10, 0); flock(id, f, 3, [0x2a2a30], 1.3, 3.5, .35); },
    capadocia(p, id) {
      [[-5, 0, 0xd83a4a, 0xf2c230, 0], [1, 5, 0x3a7ad8, 0xf4f4f0, 1.7], [7, 1, 0x3ab85a, 0xff8a30, 3.1], [12, 6, 0xb04aff, 0xf2c230, 4.4]].forEach(([x, y, a, b, ph], k) => {
        const g = dyn(p, x, y, 0); balloon(g, a, b); bake(g, { geo: BOX }); g.scale.setScalar(k % 2 ? .8 : 1);
        add(id, t => { g.position.y = y + Math.sin(t * .5 + ph) * .7; g.position.x = x + Math.sin(t * .12 + ph) * 1.5; });
      });
    },
    sabana(p, id) { const f = dyn(p, 0, 6, 0); flock(id, f, 7, [0xff8aa8, 0xf06a90], 1.2, 6, .3); const b = dyn(p, 10, 2, 0); balloon(b, 0xe8902e, 0xf4e8c8); bake(b, { geo: BOX }); add(id, t => { b.position.y = 2 + Math.sin(t * .5) * .6; }); },
    muralla(p, id) { kite(id, p, -3, 5, 0xc8342a, 0xf2c230, 0); kite(id, p, 4, 8, 0xf2c230, 0xc8342a, 2); kite(id, p, 10, 4, 0x3a7ad8, 0xf4f4f0, 4); },
    tokio(p, id) { blimp(id, p); const f = dyn(p, 8, 10, 0); for (let k = 0; k < 5; k++) gl(f, .3, .4, .3, [0xff3ab8, 0x3ad8ff, 0xffd040][k % 3], k * 1.6 - 3, Math.sin(k) * .8, 0); add(id, t => { f.position.y = 10 + Math.sin(t * .4) * .5; }); },
    sidney(p, id) { plane(id, p, 0xf2c230, [0x2a7ab8, 0xf4f4f0, 0xf2c230, 0xf4f4f0, 0x2a7ab8]); const f = dyn(p, 5, 9, 0); flock(id, f, 4, [0xf4f4f0], 1, 2.5, .55); },
    yucatan(p, id) { const f = dyn(p, 0, 6, 0); flock(id, f, 6, [0xd83a2a, 0x2a6ad8, 0xf2c230], 1.3, 5, .4); },
    rio(p, id) { glider(id, p, -6, 6, 0xf2c230, 0); glider(id, p, 5, 9, 0x3ab85a, 2.2); glider(id, p, 11, 4, 0xd83a4a, 4); },
  };
  const ids = ['ciudad', ...CIRCUITS.map(c => c.id)];
  const flyers = new Map();
  for (const id of ids) { const g = new THREE.Group(); g.visible = false; root.add(g); const p = dyn(g); (BUILD[id] || (() => {}))(p, id); flyers.set(id, { g, a: 0 }); }

  // ---------- cartel del récord ----------
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 192; const cx = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
  const signG = new THREE.Group(); signG.visible = false; root.add(signG);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(12, 4.5), new THREE.MeshBasicMaterial({ map: tex, transparent: true, fog: false, depthWrite: false })); sign.renderOrder = 5; signG.add(sign);
  let signTxt = null, signA = 0;
  function drawSign() {
    if (!signTxt) return;
    const { top, big, sub, col } = signTxt, F = "'Dela Gothic One', system-ui, sans-serif";
    cx.clearRect(0, 0, 512, 192);
    cx.save(); cx.translate(256, 96); cx.transform(1, 0, -.12, 1, 0, 0);
    cx.fillStyle = '#0f0f1b'; cx.fillRect(-236, -76, 480, 160); cx.fillStyle = '#fff'; cx.fillRect(-244, -84, 480, 160);
    cx.fillStyle = col; cx.fillRect(-244, -84, 480, 40); cx.fillStyle = '#0f0f1b'; cx.lineWidth = 6; cx.strokeRect(-244, -84, 480, 160);
    cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.font = `26px ${F}`; cx.fillStyle = '#fff'; cx.fillText(top, -4, -63);
    cx.font = `50px ${F}`; cx.fillStyle = '#0f0f1b'; cx.fillText(big, -4, -8);
    cx.font = `22px ${F}`; cx.fillText(sub, -4, 44);
    cx.restore(); tex.needsUpdate = true;
  }
  document.fonts?.ready.then(drawSign);

  // ---------- cielo de cada sitio ----------
  const lookOf = name => (LOOKS.find(l => l[0] === name) || LOOKS[0])[1];
  const SKY = new Map(ids.map(id => { const c = CIRCUITS.find(c => c.id === id), L = lookOf(c ? c.look : 'ACTUAL'), s = (c && c.tune && c.tune.sky) || L.sky; return [id, { sky: s.map(v => new THREE.Vector3(...v)), sun: new THREE.Vector3(...((c && c.tune && c.tune.sunDir) || L.sunDir)).normalize() }]; }));

  const _p = new THREE.Vector3();
  // cur: id elegido · base: posición del sitio (espacio de root) · nrm: su normal · t, dt: reloj del menú
  function step(cur, base, nrm, t, dt) {
    const k = 1 - Math.exp(-dt * 2.5), T = SKY.get(cur), u = sky.material.uniforms;
    if (T) { SKY_N.forEach((n, j) => u[n].value.lerp(T.sky[j], k)); u.uSun.value.lerp(T.sun, k).normalize(); }
    _p.copy(base).addScaledVector(nrm, 9);
    for (const [id, F] of flyers) {
      const on = id === cur; F.a += ((on ? 1 : 0) - F.a) * Math.min(1, dt * (on ? 2.2 : 6)); if (!on && F.a < .01) F.a = 0;
      F.g.visible = F.a > 0; if (!F.g.visible) continue;
      F.g.position.copy(_p); F.g.quaternion.copy(camera.quaternion); F.g.translateX(3); F.g.scale.setScalar(F.a * F.a * (3 - 2 * F.a));
      for (const f of anim.get(id) || []) f(t);
    }
    signA += ((signTxt ? 1 : 0) - signA) * Math.min(1, dt * 4);
    signG.visible = signA > .01;
    if (signG.visible) { signG.position.copy(_p).addScaledVector(nrm, 3); signG.quaternion.copy(camera.quaternion); signG.translateX(-12); signG.translateY(Math.sin(t * 1.2) * .25); signG.rotateZ(Math.sin(t * .9) * .03); signG.scale.setScalar(signA); }
  }
  return {
    step,
    setSign(s) { signTxt = s; signA = Math.min(signA, .3); drawSign(); },
  };
}
