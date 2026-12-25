// Drift Flip · Lo que envuelve a cada jefe (DISENO.md §20.10): su firma en holograma, su dibujo en el suelo, su estela y su momento cumbre.
// Cada firma está en src/rivals/rival-signs.js. Se mueve con la postura y el reloj que recibe, así que sale igual jugando, en pausa y en la repetición.
import * as THREE from 'three';
import { SIGN, hash } from './rival-signs.js';
import { RIVAL } from './rivals-data.js';
import { createMultiverse, HOLE, NU, LOW } from './cero-hole.js';

const N = 220, SEG = 60, CYCLE = 6, FLAT = matchMedia('(prefers-reduced-motion: reduce)').matches;   // cajas y tramos de estela por jefe · segundos entre cumbres
const PI = Math.PI, sin = Math.sin, cos = Math.cos, fr = v => v - Math.floor(v), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), _w = new THREE.Color(1, 1, 1), _a = new THREE.Vector3(), _z = new THREE.Vector3(0, 0, 1), BOX = new THREE.BoxGeometry(1, 1, 1);
const IDS = Object.keys(SIGN);   // el orden es el de los dibujos del suelo (DF)

// caja de holograma: canto encendido, relleno translúcido con líneas de barrido y saltos de señal
const BV = `uniform float uT, uOff, uGl; uniform vec2 uSee; varying vec3 vP, vS, vC; varying float vY, vF, vA; float h(float n){ return fract(sin(n * 127.1) * 43758.5453); }
  void main(){ vP = position; vS = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vC = instanceColor; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vY = w.y; vec3 n = normalize(mat3(modelMatrix * instanceMatrix) * (normal / vS)); 
    vec4 p = viewMatrix * w; vF = abs(dot(normalize(p.xyz), normalize(mat3(viewMatrix) * n))); float q = floor(uT * 13.), b = floor(w.y * 2.2); p.x += uOff + ${FLAT ? '0.' : '1.'} * step(1. - .035 - uGl * .1, h(b + q * 7.)) * (h(b + q) - .5) * (.45 + uGl * .15); vA = uSee.x * (uSee.y > 0. ? smoothstep(uSee.y * .45, uSee.y, -p.z) : 1.); gl_Position = projectionMatrix * p; }`;
const BF = `uniform float uT, uOff, uGl; varying vec3 vP, vS, vC; varying float vY, vF, vA; float h(float n){ return fract(sin(n * 127.1) * 43758.5453); }
  void main(){ if (vA < .02) discard; vec3 d = (.5 - abs(vP)) * vS; float a = min(d.x, min(d.y, d.z)), c = max(d.x, max(d.y, d.z)), m = d.x + d.y + d.z - a - c, th = clamp(min(vS.x, min(vS.y, vS.z)) * .16, .018, .07), e = 1. - smoothstep(th, th * 1.7, m), g = exp(-m * 7.) * .3;
    float s = .72 + .28 * step(.45, fract(vY * 7. - uT * 2.4)), fl = .9 + .1 * h(floor(uT * 24.));
    if (abs(uOff) > 0.) { float k = e * .34 * fl * vA; if (k < .02) discard; gl_FragColor = vec4(uOff > 0. ? vec3(1., .15, .75) : vec3(.1, .75, 1.), k); return; }
    vec3 col = mix(vC * (.72 + .4 * s), mix(vC, vec3(1.), .34), e) + vC * g * .5; float al = max(e, (.4 + .22 * (1. - vF) + g + uGl * .2) * s) * fl; gl_FragColor = vec4(col, al * vA); }`;

const RV = `attribute vec2 aB; uniform float uT; varying vec3 vB; varying vec2 vU; void main(){ vB = vec3(aB, uT); vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const H2 = `float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`;
const RF = `uniform vec3 uC; uniform vec2 uSee; uniform float uK, uWall; varying vec3 vB; varying vec2 vU; ${H2}
  void main(){ float g = 1. - (vB.z - vB.x) / 2.1; if (g <= 0.) discard; float y = vU.y, m = vB.y, a = 0.; vec3 c = uC; g = min(g, 1.);
    if (uWall > .5) { float br = .55 + .45 * h(vec2(floor(m * 1.6), 3.)); a = pow(max(0., 1. - y / br), 1.6) * .6 * (.6 + .4 * step(.5, fract(y * 9. + vB.z * 1.5))) + step(y, .05) + step(abs(y - br * g), .025) * .9 * step(.4, h(vec2(floor(m * 1.6), 5.))); c = mix(uC, vec3(1.), step(y, .05) * .7); a *= g; if (a < .03) discard; gl_FragColor = vec4(c, a * .85 * uSee.x); return; }
    if (uK < 1.5) { for (int i = 0; i < 2; i++) { float z = abs(fract(m * (.22 + float(i) * .13) + float(i) * .4) - .5) * 1.4 + .15; a = max(a, step(abs(y - z), .09 * g + .02)); c = mix(c, vec3(1.), step(abs(y - z), .035)); } }
    else if (uK < 2.5) { a = .22 + step(abs(y - .5), .05) + .6 * step(.82, fract(m * .5)) + .4 * step(.9, fract(y * 5.)); c = mix(uC, vec3(1.), step(abs(y - .5), .05)); }
    else if (uK < 3.5) { float n = h(floor(vec2(m * 2.4, y * 9.))); a = step(1. - g * (1. - abs(y - .5) * 1.2), n * .9 + .14); c = mix(uC, vec3(1., .88, .45), step(.7, n) * step(.4, g)); }
    else if (uK < 4.5) { float e = abs(y - .5) * 2.; a = max(step(.8, e + .14 * sin(m * 3.)), .5 * step(.6, fract(m * .35 + e * .8 + vB.z))); c = mix(uC, vec3(1.), step(.85, e)); }
    else if (uK < 5.5) { vec2 q = floor(vec2(m * 1.6, y * 6.)), f = fract(vec2(m * 1.6, y * 6.)); a = step(h(q), g * .9) * (.35 + .65 * step(.32, max(abs(f.x - .5), abs(f.y - .5)))); c = mix(uC, vec3(1.), step(.72, h(q + 3.))); }
    else { float w = .5 + .22 * sin(m * .9), d = abs(y - w); a = step(d, .24 * g + .05) * (.4 + .6 * step(.5, fract(m * .9 + d * 3.))) + step(abs(d - .24 * g - .05), .02); }
    a *= min(1., g * 1.6); if (a < .03) discard; gl_FragColor = vec4(c, min(1., a) * .92 * uSee.x); }`;
// el dibujo del suelo: uno por jefe
const DF = `uniform vec3 uC; uniform vec2 uSee; uniform float uT, uI, uB; varying vec2 vU; ${H2}
  #define ON(i) (abs(uI - i) < .5)
  float ln(float d, float w){ return 1. - smoothstep(w * .6, w, abs(d)); }
  float bx(vec2 p){ return max(abs(p.x), abs(p.y)); }
  void main(){ vec2 q = (vU - .5) * 2.; float r = length(q), an = atan(q.x, q.y), T = 6.28318, a = 0.; vec3 c = uC; if (r > 1.) discard; float ph = 1. - uB;
    a += ln(r - .94, .012) + ln(r - .9, .006) * .8; float tk = fract(an / T * 48. + uT * .8); a += step(.9, r) * step(r, .94) * step(tk, .35) * .8;
    a += ln(r - ph * 1.05, .035) * uB * 1.6;
    if (ON(0.)) { float z = abs(fract(an / T * 8. + uT * .2) - .5), R = .5 + z * .5; a += ln(r - R, .022) + ln(r - R * .72, .012); a += step(.94, h(vec2(floor(an / T * 24.), floor(uT * 14.)))) * step(.3, r) * step(r, .88) * .7; }
    else if (ON(1.)) { float f = fract(r * 6. - uT * 1.4); vec2 g = abs(fract(q * 7.) - .5); a += step(.44, max(g.x, g.y)) * .55 * smoothstep(.95, .3, r) + step(.86, f) * .5; c = mix(vec3(.2, .94, 1.), vec3(1., .3, .94), step(.5, fract(r * 3. - uT * .7))); }
    else if (ON(2.)) { float n = h(vec2(floor(an / T * 40.), floor(r * 14. - uT * 5.))); a += step(.35 + r * .6, n) * .85; c = mix(uC, vec3(1., .85, .35), step(.8, n)); a += ln(r - .6 - .08 * sin(an * 9. + uT * 5.), .02); }
    else if (ON(3.)) { float w = r + .02 * sin(an * 8. + uT * 3.) ; a += ln(fract(w * 5. - uT * .9) - .5, .1) * (1. - r * .6) + ln(fract(length(q - vec2(.2, .3)) * 7. - uT) - .5, .07) * .4 * step(r, .9); }
    else if (ON(4.)) { float w = an + .5 * (h(vec2(floor(r * 11.), floor(uT * 9.))) - .5), f = abs(fract(w / T * 9.) - .5); a += step(f, .035 / max(r, .2)) * step(r, .9) + ln(r - .55, .012); c = mix(uC, vec3(1.), step(f, .015)); }
    else if (ON(5.)) { vec2 p = floor(q * 11.) / 11., f = abs(fract(q * 11.) - .5); float d = bx(p + .045), k = step(.5, fract(d * 4. - floor(uT * 6.) / 6.)); a += k * step(h(p + floor(uT * 5.)), .75) * step(max(f.x, f.y), .42) * .7 * step(r, .88); c = mix(uC, vec3(.3, .91, 1.), step(.6, h(p))); }
    else if (ON(6.)) { vec2 p = vec2(an / T * 26., r * 9. - uT * .5); p.x += .5 * mod(floor(p.y), 2.); vec2 f = fract(p) - .5; a += ln(length(vec2(f.x, f.y * .8 + .3)) - .48, .09) * step(.25, r) * step(r, .88) * .85 + .16; }
    else if (ON(7.)) { float w = floor(uT * 4.) * .16 + min(1., fract(uT * 4.) * 3.) * .16, t = step(.5, fract((an + w) / T * 16.)), R = .7 + t * .12; a += ln(r - R, .018) + step(r, R) * .16 + ln(r - .48, .02) + step(abs(sin((an + w) * 3.)), .1) * step(.2, r) * step(r, .48); a += step(.68, r) * step(r, .84) * step(min(fract((an + w) / T * 16.), abs(fract((an + w) / T * 16.) - .5)), .05); }
    else if (ON(8.)) { float s = fract(an / T * 4. + r * 2.2 - uT * 1.5); a += step(.72, s) * (1. - r * .4) * step(r, .9) * .9; c = mix(vec3(1.), vec3(1., .23, .29), step(.9, s) * step(.5, fract(an / T * 2. + r * 1.1 - uT * .75))); }
    else if (ON(9.)) { float d = bx(q); a += ln(fract(d * 5. - uT * 1.6) - .5, .13) * step(r, .9) * (1. - d * .5); float st = step(.5, fract((q.x + q.y) * 7. + uT)); a += step(.76, r) * step(r, .89) * st * .9; float cr = abs(fract(an / T * 7. + .06 * sin(r * 30.)) - .5); a += step(cr, .018) * step(r, .75); }
    else if (ON(10.)) { for (int i = 0; i < 3; i++) { float s = float(i), w = an + (s - 1.) * uT * .3 + s, R = (.42 + s * .2) * (.55 + .45 * abs(cos(w * (4. + s)))) ; a += ln(r - R, .016); a += step(r, R) * .1; } }
    else if (ON(11.)) { float p = abs(fract(an / T * 12. + uT * .05) - .5); a += ln(r - .4 - p * .3, .014) + ln(r - .75 + p * .22, .014) + step(length(vec2((fract(an / T * 12. + .5 + uT * .05) - .5) * r * 3., (r - .8) * 6.)), .3) + smoothstep(.8, 0., r) * .3 * (.8 + .2 * h(vec2(floor(uT * 12.)))); }
    else if (ON(12.)) { float s = fract(an / T * 14. + uT * 1.2 + r * .6); a += step(s, .5) * smoothstep(.95, .3, r) * .55 * step(.22, r) + ln(r - .5, .012) + ln(r - .22, .02); a += step(abs(q.x), .02) * step(.75, fract(q.y * 5. + uT * 3.)); }
    else if (ON(13.)) { float w = an - uT * 5.; a += (1. - fract(w / T * 3.)) * .4 * step(r, .86) + ln(r - .6, .01) + ln(r - .3, .01); a += step(abs(q.x), .008) * .8 + step(abs(q.y), .008) * .8; float k = step(fract(an / T * 36.), .12); a += k * step(.78, r) * step(r, .88); }
    else if (ON(14.)) { float d1 = length(q - vec2(0., .42)), d2 = length(q + vec2(0., .42)), f = atan(q.x, q.y - .42) - atan(q.x, q.y + .42); a += ln(fract(f / T * 14.) - .5, .09) * step(r, .9) + step(d1, .09) + step(d2, .09) + ln(fract(min(d1, d2) * 6. + uT) - .5, .06) * .5 * step(r, .9); c = mix(vec3(1., .3, .5), vec3(.4, .55, 1.), smoothstep(-.3, .3, q.y)); }
    else { float w = fract(an / T * 3. + 1.6 / (r + .25) - uT * .6); if (r < .5) { c = vec3(.03, .03, .06); a += .85; } a += step(.5, r) * step(.65, w) * step(r, .9) * .85; if (abs(r - .5) < .02) { c = vec3(1.); a = 1.; } }
    a = max(a * (.75 + .25 * step(.4, fract(vU.y * 90. + uT * 2.))), smoothstep(1., .1, r) * .22); if (a < .02) discard; gl_FragColor = vec4(mix(c, vec3(1.), clamp(a - .9, 0., .35)), min(a, 1.) * .9 * uSee.x); }`;

// el coche de un jefe, en holograma: opaco, con las líneas de barrido encendidas (si se recortan, el contorno de tinta marca cada una y parece un palé)
const echoMat = c => new THREE.ShaderMaterial({ uniforms: { uC: { value: new THREE.Color(c) }, uT: { value: 0 } },
  vertexShader: 'attribute float aL; varying float vL; varying vec3 vN, vV, vW; void main(){ vL = aL; vec4 w = modelMatrix * vec4(position, 1.), p = viewMatrix * w; vW = w.xyz; vN = mat3(modelMatrix) * normal; vV = normalize(mat3(viewMatrix) * vN) * vec3(1.) ; gl_Position = projectionMatrix * p; }',
  fragmentShader: 'uniform vec3 uC; uniform float uT; varying float vL; varying vec3 vN, vV, vW; void main(){ float k = step(.42, fract(vW.y * 5. - uT * 1.6)); vec3 n = normalize(vN); float l = .32 + .45 * max(n.y, 0.) + .28 * abs(n.x), f = 1. - abs(vV.z); gl_FragColor = vec4(mix(uC * l, vec3(1.), f * f * .3) * mix(.22, 1., vL) + uC * mix(.06, .24, k), 1.); }' });
function shape(makeCar, part, cfg) {   // un coche entero en una sola malla · aL: 0 en lo oscuro (cristales y ruedas), para que se reconozca
  const C = makeCar(part, { persist: false, cfg }), P = [], Q = [], I = [], L = [], n = new THREE.Matrix3(); C.car.updateMatrixWorld(true);
  C.car.traverseVisible(o => { const g = o.geometry; if (!o.isMesh || !g.attributes.normal || o.material.side === THREE.BackSide) return; const p = g.attributes.position, q = g.attributes.normal, v0 = P.length / 3, m = [o.material].flat()[0].color, vc = g.attributes.color; n.getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < p.count; i++) { _p.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); P.push(_p.x, _p.y, _p.z); _p.fromBufferAttribute(q, i).applyMatrix3(n).normalize(); Q.push(_p.x, _p.y, _p.z); _c.copy(m || _w); if (vc) _c.setRGB(_c.r * vc.getX(i), _c.g * vc.getY(i), _c.b * vc.getZ(i)); L.push(Math.max(_c.r, _c.g, _c.b) > .45 ? 1 : 0); }
    if (g.index) for (let i = 0; i < g.index.count; i++) I.push(v0 + g.index.getX(i)); else for (let i = 0; i < p.count; i++) I.push(v0 + i); });
  C.dispose(); const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(Q, 3)); G.setAttribute('aL', new THREE.Float32BufferAttribute(L, 1)); G.setIndex(I); return G;
}

// kit: { makeCar, part }, para los coches de luz de FAROL y CERO · def: otro dibujo (src/car/holo-signs.js), con su suelo en floor
export function createAura(group, id, kit) {
  const D = kit.def || SIGN[id], col = new THREE.Color(D.c), T = { value: 0 }, G = { value: 0 }, SEE = { value: new THREE.Vector2(1, 0) }, all = [], add = o => { o.userData.dyn = o.userData.noMini = o.userData.noRig = true; o.frustumCulled = false; o.visible = false; all.push(o); group.add(o); return o; };
  const bm = (off, add) => new THREE.ShaderMaterial({ uniforms: { uT: T, uGl: G, uSee: SEE, uOff: { value: off } }, vertexShader: BV, fragmentShader: BF, transparent: true, depthWrite: false, side: off ? THREE.FrontSide : THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
  const im = add(new THREE.InstancedMesh(BOX, bm(0), N)); im.setColorAt(0, col); im.renderOrder = 3; const sp = (LOW ? [] : [-.06, .06]).map(o => { const m = add(new THREE.InstancedMesh(BOX, bm(o, true), N)); m.instanceMatrix = im.instanceMatrix; m.instanceColor = im.instanceColor; m.renderOrder = 2; return m; });
  const flat = (vs, fs, u) => new THREE.ShaderMaterial({ uniforms: { uC: { value: col }, uT: T, uB: G, uSee: SEE, ...u }, vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -16 });
  const disc = add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), flat('varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', DF, { uI: { value: D.floor ?? IDS.indexOf(id) } })));
  const strip = (x0, y0, x1, y1, wall) => { const g = new THREE.BufferGeometry(), pos = new Float32Array(SEG * 6), ab = new Float32Array(SEG * 4), uv = new Float32Array(SEG * 4), ix = []; for (let i = 0; i < SEG; i++) { uv[i * 4 + 3] = 1; if (i < SEG - 1) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aB', new THREE.BufferAttribute(ab, 2)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(ix); const m = add(new THREE.Mesh(g, flat(RV, RF, { uK: { value: D.trail }, uWall: { value: wall } }))); return { m, g, pos, ab, x0, y0, x1, y1 }; };
  const tall = D.trail === 2 ? 1.9 : 1.15, R = [strip(-1.5, .1, 1.5, .1, 0), strip(-1.55, .08, -1.7, tall, 1), strip(1.55, .08, 1.7, tall, 1)], pts = [], X = { decoy: 0, inv: 0 }, CZ = id === 'cero', MV = CZ && createMultiverse(add), echo = [];
  const todo = CZ ? Object.values(RIVAL) : id === 'farol' ? [0, 1].map(() => Object.values(RIVAL).find(r => r.id === id)) : [];   // se montan de uno en uno, para no dar un tirón
  let uni = -1, w0 = -99, ph = 0, on = false;
  let n = 0, last = 0, t = hash(id.length, id.charCodeAt(0)) * 9, way = 0, V = 0, lx = 0, lz = 0, b0 = t - 2;
  const box = (x, y, z, w, h, l, c, ry = 0, rx = 0, rz = 0) => { if (n >= N || !(w * h * l)) return; im.setMatrixAt(n, _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(Math.abs(w), Math.abs(h), Math.abs(l)))); im.setColorAt(n++, _c.setHex(c)); };
  const bar = (a, b, w, c) => { if (n >= N || w < .004) return; _a.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = _a.length() || .01; im.setMatrixAt(n, _m.compose(_p.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), _q.setFromUnitVectors(_z, _a.divideScalar(l)), _s.set(w, w, l + w * .5))); im.setColorAt(n++, _c.setHex(c)); };
  const zig = (k, A, Bp, amp, seed, w, c) => { let a = A; for (let i = 1; i <= k; i++) { const u = i / k, b = i === k ? Bp : [0, 1, 2].map(j => A[j] + (Bp[j] - A[j]) * u + (hash(seed, i * 3 + j) - .5) * amp); bar(a, b, w, c); a = b; } };
  return {
    parts: all,
    show(v) { if (v === on) return; on = v; for (const o of all) o.visible = v; pts.length = 0; last = 0; if (!v) w0 = -99; },
    see(a, near, trail = true) { SEE.value.set(a, near); for (const s of R) s.m.visible = on && trail; if (!trail) pts.length = 0; if (MV) MV.see(a, on); },   // cuánto se ve y desde qué distancia a la cámara se desvanece (el del jugador)
    boom() { b0 = t; },   // momento cumbre ya
    world(v) { if (!v) w0 = -99; else if (MV && !FLAT) { w0 = b0 = t; uni = (uni + 1) % NU; } },   // CERO, en sus películas: tres segundos en otro universo
    move(x, y, z, yaw, ground, now, auto = true) {   // auto: con su momento cumbre cada CYCLE
      const dt = last ? Math.max(0, Math.min(.05, now - last)) : 0; last = now; t += dt; if (!on) return; if (auto && t - b0 > CYCLE) b0 = t; const B = Math.max(0, 1 - (t - b0) / 1.3) ** 1.6 * Math.min(1, (t - b0) / .09); T.value = t; G.value = FLAT ? 0 : B;
      const d = Math.hypot(x - lx, z - lz); if (d > 14) pts.length = 0; else if (dt) V += (Math.min(40, d / dt) - V) * Math.min(1, dt * 6); lx = x; lz = z;
      const g = Math.min(cl((t - w0) / .7) ** 1.5, cl((3 - t + w0) / .6)); if (MV) { X.inv = uni === 0 && g > .6; MV.move(t, x, y, z, yaw, ground, B, g, uni < 0 ? 2 : uni); }
      n = 0; D.f(t, V, B, box, bar, zig, X); for (const m of [im, ...sp]) { m.count = n; m.position.set(x, y, z); m.rotation.y = yaw; } im.instanceMatrix.needsUpdate = im.instanceColor.needsUpdate = true;
      disc.position.set(x, ground + .06, z); disc.rotation.y = yaw; const k = Math.max(0, 1 - (y - ground) / 9); disc.visible = k > 0; disc.scale.set(13 * k + .01, 1, 13 * k + .01);
      if (todo.length) { const r = todo.shift(), last = echo[0]; echo.push(add(new THREE.Mesh(id === 'farol' && last ? last.geometry : shape(kit.makeCar, kit.part, r.cfg), echoMat(SIGN[r.id].c)))); }
      for (const o of echo) o.material.uniforms.uT.value = t;
      if (CZ) { ph += dt * (.085 + g * .3 + B * .06); echo.forEach((E, i) => {   // los jefes vencidos, pequeños: caen en espiral, se estiran hacia el agujero y desaparecen dentro
        const at = u => { const r = 6.2 * (1 - u) ** .75, a = i * 2.4 + 2 + u * 3.5 + 6 * u ** 4, X0 = sin(a) * r, Z0 = cos(a) * r + HOLE[2], Y0 = HOLE[1] - 1.9 * (1 - u) ** 1.2 + sin(i * 1.9) * .7 * (1 - u); return _p.set(x + X0 * cos(yaw) + Z0 * sin(yaw), y + Y0, z - X0 * sin(yaw) + Z0 * cos(yaw)); };
        const u = fr(ph + i / 15), s = .4 * Math.min(1, u * 9) * (1 - u ** 5), st = 1 + 2.2 * u ** 5; E.visible = s > .01 && SEE.value.x > .9; if (!E.visible) return;
        E.position.copy(at(u)); E.lookAt(at(Math.min(.9999, u + .012))); E.scale.set(s / Math.sqrt(st), s / Math.sqrt(st), s * st); }); }
      else echo.forEach((E, i) => { const o = (i ? -1 : 1) * X.decoy, b = -1.5; E.visible = SEE.value.x > .9; E.position.set(x + o * cos(yaw) + b * sin(yaw), y, z - o * sin(yaw) + b * cos(yaw)); E.rotation.y = yaw; });
      const p = pts[0]; if (!p || Math.hypot(x - p[0], y - p[1], z - p[2]) > .8) { if (p) way += Math.hypot(x - p[0], z - p[2]); pts.unshift([x, y, z, t, way]); if (pts.length > SEG - 1) pts.pop(); }
      const L = [[x, y, z, t, way + Math.hypot(x - pts[0][0], z - pts[0][2])], ...pts]; let nx = cos(yaw), nz = -sin(yaw);
      for (let i = 0; i < SEG; i++) { const a = L[Math.min(i, L.length - 1)], b = L[Math.min(i + 1, L.length - 1)], dx = a[0] - b[0], dz = a[2] - b[2], l = Math.hypot(dx, dz); if (l > .2) { nx = dz / l; nz = -dx / l; } for (const s of R) { const j = i * 6, P = s.pos; P[j] = a[0] + nx * s.x0; P[j + 1] = a[1] + s.y0; P[j + 2] = a[2] + nz * s.x0; P[j + 3] = a[0] + nx * s.x1; P[j + 4] = a[1] + s.y1; P[j + 5] = a[2] + nz * s.x1; s.ab[i * 4] = s.ab[i * 4 + 2] = a[3]; s.ab[i * 4 + 1] = s.ab[i * 4 + 3] = a[4]; } }
      for (const s of R) s.g.attributes.position.needsUpdate = s.g.attributes.aB.needsUpdate = true;
    },
  };
}
