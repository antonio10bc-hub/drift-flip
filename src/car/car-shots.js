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

  // una vuelta entera alrededor de un coche, en n fotogramas sin fondo: more() dibuja el siguiente que falte; at[f], los ya hechos
  function spinCar(cfg, n) {
    let c = makeCar(part, { cfg, persist: false }); const at = [], up = new THREE.Vector3(0, 1, 0), stop = () => { c?.dispose(); c = null; };
    return { w: TW, h: TH, n, at, stop, more() {
      if (!c) return; const v = Object.assign(document.createElement('canvas'), { width: TW, height: TH }); v.getContext('2d').drawImage(snapObj(c.car, { clear: true, raw: true, dir: TDIR.clone().applyAxisAngle(up, at.length / n * Math.PI * 2) }), 0, 0);
      if (at.push(v) >= n) stop();
    } };
  }

  return { snapCar, snapObj, spinCar };
}
