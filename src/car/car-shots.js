// Drift Flip · miniaturas: se monta un coche aparte y se renderiza a una textura pequeña.
import * as THREE from 'three';
import { makeCar } from './car.js';

export function createCarShots({ gl, part }) {
  // miniaturas de MIS COCHES: se monta un coche aparte y se renderiza a una textura pequeña
  const TW = 240, TH = 150, TW_TH = [TW, TH], thumbRT = new THREE.WebGLRenderTarget(TW, TH), thumbScene = new THREE.Scene(), thumbCam = new THREE.PerspectiveCamera(23, TW / TH, .1, 60);
  thumbScene.background = new THREE.Color(0x2a2a40); { const l = new THREE.DirectionalLight(0xfff6e8, 2.2); l.position.set(-60, 120, 80); thumbScene.add(l, new THREE.HemisphereLight(0xe6eeff, 0x5a4aa8, 1.25)); }
  thumbCam.position.set(6.2, 3.3, 7.2); thumbCam.lookAt(0, .65, 0);
  const thumbCv = document.createElement('canvas'); thumbCv.width = TW; thumbCv.height = TH;
  const _tb = new THREE.Box3(), _tc = new THREE.Vector3(), _ts = new THREE.Vector3(), TDIR = new THREE.Vector3(6.2, 2.9, 7.2).normalize(), RDIR = new THREE.Vector3(-6.2, 2.9, 7.2).normalize();
  function snapCar(cfg, o = {}) { const c = makeCar(part, { cfg, persist: false }); const url = snapObj(c.car, o, c); c.dispose(); return url; }
  function snapObj(obj, o = {}, c = obj) {   // o.clear: sin fondo (PNG transparente) · o.dir: desde dónde se mira · o.right: con el morro a la derecha, hacia el texto que lleva al lado · o.k: encuadre (más bajo = más cerca) · o.px: [ancho, alto] si no vale el de siempre · o.trim: recortado al coche, sin aire alrededor · o.raw: el lienzo, sin pasarlo a imagen · c: lo que recibe o.pose
    const [TW, TH] = o.px || TW_TH; if (o.px) { thumbRT.setSize(TW, TH); thumbCam.aspect = TW / TH; thumbCam.updateProjectionMatrix(); }
    thumbScene.add(obj);
    obj.updateMatrixWorld(true); _tb.setFromObject(obj); _tb.getCenter(_tc); _tb.getSize(_ts);   // encuadre a la medida: el truck es más alto, el clásico más largo
    const r = Math.max(_ts.length() * .5, 2.4); thumbCam.position.copy(_tc).addScaledVector(o.dir || (o.right ? RDIR : TDIR), r / Math.sin(THREE.MathUtils.degToRad(thumbCam.fov * .5)) * (o.k || .62)); thumbCam.lookAt(_tc);
    if (o.at) { thumbCam.position.copy(o.at).addScaledVector(o.dir, o.dist); thumbCam.lookAt(o.at); }   // encuadre ya calculado (spinCar)
    const px = new Uint8Array(TW * TH * 4), prev = gl.getRenderTarget(), bg = thumbScene.background, cc = gl.getClearColor(new THREE.Color()), ca = gl.getClearAlpha();
    if (o.clear) { thumbScene.background = null; gl.setClearColor(0, 0); }
    const N = o.frames || 1, cv = N > 1 || o.px ? Object.assign(document.createElement('canvas'), { width: TW * N, height: TH }) : thumbCv, cx = cv.getContext('2d'), img = cx.createImageData(TW, TH);
    for (let f = 0; f < N; f++) {   // o.frames: tira de fotogramas en fila (o.pose(coche, f) coloca cada uno: ruedas, carrocería)
      o.pose?.(c, f, N); obj.updateMatrixWorld(true);
      gl.setRenderTarget(thumbRT); gl.clear(); gl.render(thumbScene, thumbCam); gl.readRenderTargetPixels(thumbRT, 0, 0, TW, TH, px);
      for (let y = 0; y < TH; y++) img.data.set(px.subarray((TH - 1 - y) * TW * 4, (TH - y) * TW * 4), y * TW * 4);   // WebGL lee de abajo arriba
      cx.putImageData(img, f * TW, 0);
    }
    gl.setRenderTarget(prev);
    if (o.clear) { thumbScene.background = bg; gl.setClearColor(cc, ca); }
    thumbScene.remove(obj); if (o.px) { thumbRT.setSize(...TW_TH); thumbCam.aspect = TW_TH[0] / TW_TH[1]; thumbCam.updateProjectionMatrix(); }
    if (o.trim) {
      let a = TW, b = 0, c = TH, d = 0; for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) if (px[(y * TW + x) * 4 + 3]) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, TH - 1 - y); d = Math.max(d, TH - 1 - y); }
      if (b > a && d > c) { const v = Object.assign(document.createElement('canvas'), { width: b - a + 1, height: d - c + 1 }); v.getContext('2d').drawImage(cv, -a, -c); return v.toDataURL(); }
    }
    return o.raw ? cv : cv.toDataURL();
  }

  // encuadre de una vuelta entera: mide los vértices del coche desde todos los lados y lo deja centrado a lo alto y entero, sea bajo o un camión.
  // g: a qué altura del cuadro queda el suelo (0 arriba, 1 abajo) · r: cuánto mide, en altos del cuadro, un círculo en el suelo que lo rodea
  const SPIN = 24, FITY = .8, FITX = .92;
  function fitSpin(obj) {
    obj.updateMatrixWorld(true); const P = [], v = new THREE.Vector3(), box = new THREE.Box3();
    obj.traverseVisible(m => { const a = m.isMesh && m.geometry.attributes.position; if (a) for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld); box.expandByPoint(v); P.push(v.x, v.y, v.z); } });
    const c = box.getCenter(new THREE.Vector3()), ty = Math.tan(THREE.MathUtils.degToRad(thumbCam.fov / 2)), tx = ty * TW / TH, se = TDIR.y, ce = Math.hypot(TDIR.x, TDIR.z), a0 = Math.atan2(TDIR.x, TDIR.z); let D = 20, R = 0;
    for (let i = 0; i < P.length; i += 3) R = Math.max(R, Math.hypot(P[i] - c.x, P[i + 2] - c.z));
    for (let n = 0; n < 8; n++) {
      let lo = 1e9, hi = -1e9, w = 0;
      for (let k = 0; k < SPIN; k++) { const a = a0 + k / SPIN * Math.PI * 2, s = Math.sin(a), o = Math.cos(a); for (let i = 0; i < P.length; i += 3) { const x = P[i] - c.x, y = P[i + 1] - c.y, z = P[i + 2] - c.z, f = x * s + z * o, d = D - f * ce - y * se, h = (y * ce - f * se) / d; if (h < lo) lo = h; if (h > hi) hi = h; w = Math.max(w, Math.abs(x * o - z * s) / d); } }
      c.y += (lo + hi) / 2 * D / ce; D *= Math.max((hi - lo) / 2 / (ty * FITY), w / (tx * FITX));
    }
    const y = box.min.y - c.y; return { at: c, dist: D, g: .5 - y * ce / (D - y * se) / ty / 2, r: R / (D - y * se) / ty };
  }

  // una vuelta entera alrededor de un coche, en n fotogramas sin fondo: more() dibuja el siguiente que falte; at[f], los ya hechos
  function spinCar(cfg, n) {
    let c = makeCar(part, { cfg, persist: false }); const F = fitSpin(c.car), at = [], up = new THREE.Vector3(0, 1, 0), stop = () => { c?.dispose(); c = null; };
    return { w: TW, h: TH, g: F.g, r: F.r, n, at, stop, more() {
      if (!c) return; const v = Object.assign(document.createElement('canvas'), { width: TW, height: TH }); v.getContext('2d').drawImage(snapObj(c.car, { clear: true, raw: true, at: F.at, dist: F.dist, dir: TDIR.clone().applyAxisAngle(up, at.length / n * Math.PI * 2) }), 0, 0);
      if (at.push(v) >= n) stop();
    } };
  }

  return { snapCar, snapObj, spinCar };
}
