// Drift Flip · TECLAS HOLOGRÁFICAS que flotan alrededor del coche y enseñan los mandos: la primera partida (src/start/inicio.js) y el primer vuelo (src/drone/fly-guide.js).
// Giradas con la cámara, para leerse siempre del derecho. La que se pulsa se queda al 10 %.
import * as THREE from 'three';
import { t as tr } from '../i18n.js';
import { clamp, TAU } from '../core/math.js';

const CY = 0x35d8ff;
const ARROW = { up: 0, right: 1, down: 2, left: 3, ur: .5, ul: -.5 };
function paintKey(cv, g, cap) {   // rojo: la letra · verde: su borde
  const x = cv.getContext('2d'), w = cv.width, n = cv.height; x.globalCompositeOperation = 'source-over'; x.fillStyle = '#000'; x.fillRect(0, 0, w, n); x.globalCompositeOperation = 'lighter'; x.lineJoin = 'round'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const draw = f => {
    if (ARROW[g] !== undefined) {
      x.save(); x.translate(w / 2, n * .42); x.rotate(ARROW[g] * Math.PI / 2); x.beginPath(); for (const [a, b] of [[0, -.27], [.27, .04], [.11, .04], [.11, .26], [-.11, .26], [-.11, .04], [-.27, .04]]) x.lineTo(a * n, b * n); x.closePath(); f(null); x.restore();
    } else if (g === 'hold') { x.beginPath(); x.arc(w / 2, n * .41, n * .12, 0, TAU); f(null); x.save(); x.lineWidth += n * .05; x.beginPath(); x.arc(w / 2, n * .41, n * .235, 0, TAU); if (x.strokeStyle === '#00ff00') x.lineWidth = n * .12; else { x.strokeStyle = '#f00'; x.lineWidth = n * .06; } x.stroke(); x.restore();
    } else { const z = n * (g.length > 1 ? .42 : .62); x.font = `${z | 0}px "Dela Gothic One", sans-serif`; x.font = `${z * Math.min(1, w * .84 / x.measureText(g).width) | 0}px "Dela Gothic One", sans-serif`; f(g, w / 2, n * .43); }
    x.font = `${n * .16 | 0}px "Dela Gothic One", sans-serif`; x.font = `${n * .16 * Math.min(1, w * .8 / x.measureText(cap).width) | 0}px "Dela Gothic One", sans-serif`; f(cap, w / 2, n * .86);
  };
  x.strokeStyle = '#0f0'; x.lineWidth = n * .05; draw((s, a, b) => s ? x.strokeText(s, a, b) : x.stroke());
  x.strokeStyle = '#000'; x.fillStyle = '#f00'; draw((s, a, b) => s ? x.fillText(s, a, b) : x.fill());
}
const capGeo = (() => { const g = new THREE.BoxGeometry(2, .7, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * .84); p.setZ(i, p.getZ(i) * .84); } g.computeVertexNormals(); return g; })();
const VERT = `varying vec2 vU; varying vec3 vP; varying float vTop; void main(){ vU = uv; vP = position; vTop = step(.5, normal.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
export const holoM = (tex, col, wide = 1) => new THREE.ShaderMaterial({
  uniforms: { uTx: { value: tex }, uC: { value: new THREE.Color(col) }, uA: { value: 0 }, uF: { value: 0 }, uT: { value: 0 }, uRev: { value: 0 }, uHas: { value: tex ? 1 : 0 }, uW: { value: wide } },
  transparent: true, depthWrite: false, fog: false, vertexShader: VERT,
  fragmentShader: `uniform sampler2D uTx; uniform vec3 uC; uniform float uA, uF, uT, uRev, uHas, uW; varying vec2 vU; varying vec3 vP; varying float vTop;
    void main(){
      float h = (vP.y + .35) / .7 * .35 + (1. - (vP.z + 1.) * .5) * .65, rv = uRev * 1.25; if (h > rv) discard;   // aparece de delante atrás
      vec2 e = abs(vU - .5); e.x = .5 - (.5 - e.x) * uW; float ed = step(.455, max(e.x, e.y)), scan = step(.5, fract(vP.z * 5. + vP.y * 5. - uT * 1.1));
      vec3 c = uC * mix(mix(.38, .62, vTop), 1., 1. - uHas) * (.9 + .1 * scan); float a = mix(.7, .78, vTop);
      c = mix(c, uC * .6 + .4, ed); a = mix(a, 1., ed);
      if (vTop > .5 && uHas > .5) { vec2 m = texture2D(uTx, vU).rg; c = mix(c, vec3(.02, .07, .12), step(.4, m.g)); a = max(a, step(.4, m.g)); c = mix(c, vec3(1.), step(.5, m.r)); a = max(a, step(.5, m.r)); }
      c += (1. - smoothstep(0., .16, rv - h)) * step(rv, 1.2) + uF;
      a *= .93 + .07 * sin(uT * 31.) * sin(uT * 11.);
      gl_FragColor = vec4(c, clamp(a * uA + uF * .4 * uA, 0., 1.)); }` });
const coneGeo = new THREE.CylinderGeometry(1.25, .35, 1, 4, 1, true).rotateY(Math.PI / 4).translate(0, .5, 0);
const coneM = col => new THREE.ShaderMaterial({ uniforms: { uC: { value: new THREE.Color(col) }, uA: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
  vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `uniform vec3 uC; uniform float uA; varying vec2 vU; void main(){ gl_FragColor = vec4(uC, (1. - vU.y) * .42 * uA); }` });

// defs: { id, txt, at: [derecha, alto, hacia la cámara], sc, tilt, wide: cuántas teclas de ancho, cone: false = sin haz } · glyph: { key, touch, pad }: qué lleva pintado cada una · burst(x, y, z, color, n)
export function createHoloKeys({ parent, camera, touch, defs, glyph, sfx, burst }) {
  const keyG = new THREE.Group(), _p = new THREE.Vector3(); parent.add(keyG); let mode = '', clock = 0;
  const keys = defs.map((k, i) => {
    const W = k.wide || 1, cv = document.createElement('canvas'); cv.width = 256 * W; cv.height = 256; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 4;
    const g = new THREE.Group(), m = holoM(tex, CY, W), cap = new THREE.Mesh(capGeo, m), cm = coneM(CY), cone = new THREE.Mesh(coneGeo, cm);
    g.position.set(k.at[0], 0, k.at[2]); cap.rotation.x = k.tilt || .82; cap.renderOrder = 12; cone.renderOrder = 11; cone.visible = k.cone !== false; g.add(cap, cone); g.visible = false; keyG.add(g);
    return { ...k, cv, tex, g, m, cap, cm, cone, i, show: false, t: 0, done: false, a: 0, push: 0, dn: false };
  });
  function glyphs() {
    const md = document.body.classList.contains('pad') ? 'pad' : touch ? 'touch' : 'key'; if (md === mode) return; mode = md;
    for (const k of keys) { paintKey(k.cv, tr(glyph[md][k.id]), tr(k.txt)); k.tex.needsUpdate = true; }
  }
  glyphs(); document.fonts?.load('20px "Dela Gothic One"').then(() => { mode = ''; glyphs(); }).catch(() => {});
  return {
    group: keyG, keys,
    show(ids) { let n = 0; for (const k of keys) if (ids.includes(k.id)) { k.show = true; k.t = -.13 * n++; k.done = false; } },
    hide() { for (const k of keys) k.show = false; },
    done: ids => keys.every(k => !ids.includes(k.id) || k.done),
    hit(k) {
      k.push = 1; if (!k.show || k.t < .2 || k.done) return;
      k.done = true; k.m.uniforms.uF.value = 1; sfx('turboReady', 1); k.cap.getWorldPosition(_p); burst(_p.x, _p.y, _p.z, CY, 10);
    },
    draw(dt, x, y, z, yaw) {   // cada fotograma, alrededor de ese punto y mirando hacia yaw
      clock += dt; keyG.position.set(x, y, z); keyG.rotation.y = yaw + Math.PI; const nar = camera.aspect < 1 ? clamp(.45 + camera.aspect * .55, .62, 1) : 1;   // en vertical se juntan para caber
      glyphs();
      for (const k of keys) {
        if (k.show) k.t += dt; k.push = Math.max(k.dn ? 1 : 0, k.push - dt * 6);
        const tg = !k.show || k.t < 0 ? 0 : k.done ? .1 : 1; k.a += (tg - k.a) * Math.min(1, dt * (tg ? 9 : 5)); const u = k.m.uniforms;
        k.g.position.x = k.at[0] * nar; k.g.visible = k.a > .01; if (!k.g.visible) { u.uRev.value = 0; continue; }
        u.uT.value = clock; u.uA.value = k.a; u.uRev.value = clamp(k.t / .55, 0, 1); u.uF.value = Math.max(0, u.uF.value - dt * 4.5); k.cm.uniforms.uA.value = k.a * u.uRev.value;
        const pop = k.t < .6 ? 1 + .18 * Math.sin(clamp(k.t / .6, 0, 1) * Math.PI) : 1; k.cap.scale.setScalar(pop * (k.sc || 1)); k.cap.scale.x *= k.wide || 1; k.cap.scale.y *= 1 - .45 * k.push;
        k.cap.position.y = k.at[1] + Math.sin(clock * 2 + k.i) * .06 - k.push * .16; k.cone.scale.y = Math.max(.02, k.cap.position.y - .25);
      }
    },
    dispose() { parent.remove(keyG); for (const k of keys) { k.tex.dispose(); k.m.dispose(); k.cm.dispose(); } },
  };
}
