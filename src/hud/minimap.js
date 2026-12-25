// Drift Flip · minimapa: foto aérea real del mundo 3D (render ortográfico desde arriba, horneado una vez por mapa a 2 px/m)
// que se recorta girado bajo el coche; encima van la pieza siguiente, letras, objetivos y el coche (drawMini, en minimap-view.js).
import { NORTH_LIMIT } from '../city/city-grid.js';
import * as THREE from 'three';

const PPM = 2;

export function createMinimap(D) {
  // D: { gl, scene, car, S, boxes, pieces() }
  let bk = null, bkKey = '';
  const bounds = () => {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const b of D.boxes) { if (b.dyn || b.hw > 400) continue; x0 = Math.min(x0, b.x - b.hw); x1 = Math.max(x1, b.x + b.hw); z0 = Math.min(z0, b.z - b.hd); z1 = Math.max(z1, b.z + b.hd); }
    for (const p of D.pieces()) { x0 = Math.min(x0, p.cx - 60); x1 = Math.max(x1, p.cx + 60); z0 = Math.min(z0, p.cz - 60); z1 = Math.max(z1, p.cz + 60); }
    x0 = Math.max(x0, -700); x1 = Math.min(x1, 700); z0 = Math.max(z0, -800); z1 = NORTH_LIMIT;
    x0 = Math.min(x0, -472); x1 = Math.max(x1, 472);   // también los alrededores: el mapa del TAB llena la ventana (2048 px de ancho a 2 px/m, sin perder detalle)
    return { x0: x0 - 40, z0: z0 - 40, W: Math.ceil((x1 - x0 + 80) * PPM), H: Math.ceil((z1 - z0 + 80) * PPM) };
  };

  function bakePhoto(B) {   // render ortográfico desde arriba, siempre con luz diurna limpia y sin niebla ni coche
    const { gl, scene, car } = D, W = Math.min(B.W, 2048), H = Math.min(B.H, gl.capabilities.maxTextureSize, 4096), sx = W / B.W, sz = H / B.H;
    const wW = B.W / PPM, wH = B.H / PPM, cx = B.x0 + wW / 2, cz = B.z0 + wH / 2;
    const cam = new THREE.OrthographicCamera(-wW / 2, wW / 2, wH / 2, -wH / 2, 1, 2000); cam.position.set(cx, 900, cz); cam.up.set(0, 0, -1); cam.lookAt(cx, 0, cz);
    const rt = new THREE.WebGLRenderTarget(W, H, { stencilBuffer: true }), px = new Uint8Array(W * H * 4), prev = gl.getRenderTarget(), fn = scene.fog && scene.fog.near, ff = scene.fog && scene.fog.far, cv = car.visible, lv = D.stand?.visible;
    const restoreLight = D.daylightBake ? D.daylightBake() : null;
    const hid = []; scene.traverse(o => { if (o.userData?.noMini && o.visible) { o.visible = false; hid.push(o); } });
    if (scene.fog) { scene.fog.near = 1e5; scene.fog.far = 2e5; } car.visible = false; if (D.stand) D.stand.visible = cv;   // sin coche no hay faro: su suplente evita recompilar los sombreadores de toda la ciudad
    gl.setRenderTarget(rt); gl.render(scene, cam); gl.readRenderTargetPixels(rt, 0, 0, W, H, px); gl.setRenderTarget(prev); rt.dispose();
    if (restoreLight) restoreLight();
    if (scene.fog) { scene.fog.near = fn; scene.fog.far = ff; } car.visible = cv; if (D.stand) D.stand.visible = lv;
    for (const o of hid) o.visible = true;
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), im = x.createImageData(W, H);
    for (let y = 0; y < H; y++) im.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);   // filas de abajo arriba
    x.putImageData(im, 0, 0);
    c.ppmX = PPM * sx; c.ppmZ = PPM * sz; return c;
  }

  function photo() {   // la foto aérea horneada (se rehace al cambiar de mapa); la usa también el mapa completo (Tab)
    const key = 'c' + D.pieces().length;
    if (key !== bkKey) { const B = bounds(); bk = { B, c: bakePhoto(B) }; bkKey = key; }
    return bk;
  }
  function base(x, MMS, R0) {
    photo();
    const { S } = D, s = MMS / (2 * R0), fx = Math.sin(S.yaw), fz = Math.cos(S.yaw), o = MMS / 2, B = bk.B, pX = bk.c.ppmX || PPM, pZ = bk.c.ppmZ || PPM;
    x.fillStyle = '#18181b'; x.fillRect(0, 0, MMS, MMS);
    x.save(); x.imageSmoothingEnabled = true;
    x.setTransform(-fz * s / pX, -fx * s / pX, fx * s / pZ, -fz * s / pZ, o + s * (-fz * (B.x0 - S.x) + fx * (B.z0 - S.z)), o + s * (-fx * (B.x0 - S.x) - fz * (B.z0 - S.z)));
    x.drawImage(bk.c, 0, 0); x.restore();
  }
  return { base, photo, R0: 95 };
}
