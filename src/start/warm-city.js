// Drift Flip · preparar la ciudad a trocitos mientras se conduce por el yermo.
import * as THREE from 'three';
import { depthTex } from '../render/floor.js';

export function createWarm({ gl, scene, camera, cityWorld, STAND, WATER }) {
  // la ciudad se prepara mientras conduces por el yermo, a trocitos: primero lo que ya se ve ahí, luego sus sombreadores (los compila el
  // navegador en segundo plano) y al final sus mallas, unas pocas por fotograma. Hacerlo de golpe paraba el juego varias décimas.
  const WARM = (() => {
    let rt = null, ready = false, kids = null, progs = null, n = 0, wait = 0; const cam = new THREE.PerspectiveCamera(100, 1, 1, 9000); cam.position.set(0, 2600, 0); cam.up.set(0, 0, 1); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
    function shot(list) {   // dibuja a 1×1 solo esas mallas, con el mismo formato que la pantalla (si no, la tarjeta las prepara otra vez)
      if (!rt) { rt = new THREE.WebGLRenderTarget(1, 1, { stencilBuffer: true }); rt.depthTexture = depthTex(); }
      const old = gl.getRenderTarget(), hid = [], roots = [cityWorld, WATER], vis = roots.map(o => o.visible);
      const hide = (o, keep) => { if (o.visible && !o.isLight && !keep) { o.visible = false; hid.push(o); } };
      for (const o of scene.children) hide(o, roots.includes(o)); if (list) for (const o of cityWorld.children) hide(o, list.has(o));
      STAND.visible = true; for (const o of roots) o.visible = true; gl.setRenderTarget(rt); gl.render(scene, cam); gl.setRenderTarget(old); STAND.visible = false;
      roots.forEach((o, i) => { o.visible = vis[i]; }); for (const o of hid) o.visible = true;
    }
    return {
      start(first) {
        ready = false; kids = progs = null; n = 0; const comp = o => gl.compileAsync(o, camera, scene).catch(() => {});
        const K = [...cityWorld.children], next = () => { if (!K.length) { ready = true; return; } Promise.all(K.splice(0, 12).map(comp)).then(() => setTimeout(next, 30)); };   // por tandas: solo preparar los textos de todos ya paraba el juego
        comp(first).then(() => comp(WATER)).then(next);
      },
      step(dt) {   // un trocito
        if (!ready || (wait -= dt) > 0) return; progs ||= [...gl.info.programs];
        if (progs.length) { const p = progs.pop(); p.getUniforms(); p.getAttributes(); return; }
        kids ||= cityWorld.children.filter(o => o.visible); if (n >= kids.length) return;
        shot(new Set(kids.slice(n, n + 6))); n += 6; wait = .05;
      },
      get left() { return !ready ? -1 : (progs?.length ?? 99) + (kids ? Math.max(0, kids.length - n) : 99); },
      all() { shot(null); rt.dispose(); rt = null; },   // lo que falte, con el cartel puesto
    };
  })();

  return { WARM };
}
