// Drift Flip · OTRO UNIVERSO (DISENO.md §20.8): persiguiendo a CERO, cada vez que caes en la barra la ciudad desaparece y estás en otro sitio.
// Quedan la barra, los coches y sus efectos (los de la capa LAYER); lo demás no se dibuja. Solo cambia lo que se ve: la ciudad sigue ahí y se choca igual.
import * as THREE from 'three';
import { SKY } from './cero-hole.js';

export const LAYER = 1;
const ORDER = [2, 1, 3, 4, 0], WAVE = .75, STEP = 2, HW = .3, DEEP = .55;   // orden de los universos (los cielos de cero-hole.js) · segundos que tarda la onda · la barra: metros por tramo, medio ancho y canto
const FLAT = matchMedia('(prefers-reduced-motion: reduce)').matches;
// el cielo entero: un agujero negro gigante delante, su disco, y vetas de luz que corren hacia ti. La onda sale de donde miras y trae el universo nuevo
const DOME = `uniform float uT, uU, uP, uK, uV; uniform vec3 uF; varying vec3 vD; ${SKY}
  vec3 world(vec3 d, float i){ vec3 F = normalize(vec3(uF.x, 0., uF.z)), H = normalize(F + vec3(0., .5, 0.) + vec3(F.z, 0., -F.x) * (i < .5 ? 0. : i < 2.5 ? .45 : -.45)), X = normalize(cross(vec3(0., 1., 0.), H)), Y = cross(H, X); bool neg = i < .5;
    float z = dot(d, H); vec2 p = vec2(dot(d, X), dot(d, Y)) / max(z, .05); float r = z > 0. ? length(p) : 9., bend = .05 / max(r * r, .02); vec3 c = sky(normalize(d - (X * p.x + Y * p.y) * bend), i, uT);
    float an = atan(dot(d, vec3(F.z, 0., -F.x)), d.y), av = an * 70., ca = floor(av), q = acos(clamp(dot(d, F), -1., 1.)), s = step(.8, h3(vec3(ca, 1., i))) * smoothstep(.5, .1, abs(fract(av) - .5)) * smoothstep(.72, 1., fract(h3(vec3(ca, 2., i)) - q * .7 + uT * (.7 + h3(vec3(ca, 3., i))))) * smoothstep(.35, 1.1, q) * uV; c = mix(c, neg ? vec3(.05, .05, .09) : mix(pB(i), vec3(1.), .4), s * .75);
    if (d.y < 0.) { vec2 g = d.xz / max(-d.y, .02); float l = length(g), w = l * 1.6 - uT * .8 + atan(g.y, g.x) * .955; c = mix(c, neg ? vec3(.05, .05, .09) : pB(i), step(.86, fract(w)) * smoothstep(.0, .5, l) * smoothstep(7., 2., l) * .55); }
    vec2 e = vec2(p.x + p.y * .18, (p.y - p.x * .18) * 4.6); float R = length(e), sw = .5 + .5 * sin(R * 34. - uT * 2. + 3. * sin(atan(e.y, e.x) * 2. + R * 9. - uT)), k = smoothstep(1.25, .8, R) * smoothstep(.42, .5, R); vec3 hot = neg ? vec3(.05, .05, .09) : mix(vec3(1.), pB(i), smoothstep(.5, 1.05, R));
    float halo = smoothstep(.62, .33, r) * smoothstep(.29, .33, r); c = mix(c, hot, halo * (.55 + .45 * sw)); if (r < .3) c = neg ? vec3(.0) : vec3(.0); c = mix(c, neg ? vec3(1.) : vec3(1.), smoothstep(.016, .006, abs(r - .31)));
    if (r > .3 || p.y - p.x * .18 < 0.) c = mix(c, hot * (1. + .35 * p.x), k * (.45 + .55 * sw)); return c; }
  void main(){ vec3 d = normalize(vD); float a = acos(clamp(dot(d, normalize(uF)), -1., 1.)) / 3.1416, j = a - uK * 1.15 + .05; vec3 c = j < 0. ? world(d, uU) : uP < -.5 ? vec3(.02, .02, .04) : world(d, uP);
    if (uK < 1.) { vec3 lz = uU < .5 ? vec3(.3, .85, 1.) : pB(uU); c = mix(c, lz, smoothstep(.09, .0, abs(j)) * .9); c = mix(c, vec3(1.), smoothstep(.014, .008, abs(j))); if (j > .014 && j < .045) c *= smoothstep(.014, .045, j); } gl_FragColor = vec4(c, 1.); }`;
// la barra, dibujada otra vez: la de la ciudad va fundida con las casas y desaparece con ellas
const BAR = `uniform float uT; uniform vec3 uC; varying float vS, vN; void main(){ float b = step(.86, fract(vS / 16.)), p = step(.9, fract(vS / 44. - uT * 1.4)); vec3 c = mix(uC * (vN > .5 ? 1. : .62), vec3(.07, .07, .11), b); gl_FragColor = vec4(mix(c, vec3(1.), p * .85), 1.); }`;

// D: { scene, camera, railAt, car(): el coche del jugador, keep(): grupos que se siguen viendo }
export function createUniverse(D) {
  const U = { uT: { value: 0 }, uU: { value: 0 }, uP: { value: -1 }, uK: { value: 1 }, uV: { value: FLAT ? 0 : 1 }, uF: { value: new THREE.Vector3(0, 0, 1) } }, bars = new Map();
  const put = o => { o.userData.dyn = o.userData.noMini = o.userData.noRig = true; o.frustumCulled = false; o.visible = false; o.layers.set(LAYER); D.scene.add(o); return o; };
  const dome = put(new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: false, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); }', fragmentShader: DOME }))); dome.renderOrder = -20;
  let on = false, at = -1, k = 1, last = 0, bar = null;
  function strip(r, color) {
    const n = Math.ceil(r.len / STEP), P = [], T = [], N = [], I = [];
    for (let i = 0; i <= n; i++) { const s = i === n ? (r.closed ? 0 : r.len) : i / n * r.len, q = D.railAt(r, s), x = q.dz * HW, z = -q.dx * HW, h = q.h, b = h - DEEP;
      for (const [sx, y, up] of [[-1, h, 1], [1, h, 1], [1, h, 0], [1, b, 0], [1, b, 0], [-1, b, 0], [-1, b, 0], [-1, h, 0]]) { P.push(q.x + x * sx, y, q.z + z * sx); T.push(i / n * r.len); N.push(up); }
      if (i < n) for (let f = 0; f < 8; f += 2) { const a = i * 8 + f, c = a + 8; I.push(a, a + 1, c, a + 1, c + 1, c); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(T, 1)); g.setAttribute('aN', new THREE.Float32BufferAttribute(N, 1)); g.setIndex(I);
    return put(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT: U.uT, uC: { value: new THREE.Color(color) } }, side: THREE.DoubleSide, vertexShader: 'attribute float aS, aN; varying float vS, vN; void main(){ vS = aS; vN = aN; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: BAR })));
  }
  const see = o => o.traverse(e => e.layers.enable(LAYER));
  return {
    get on() { return on; },
    next(r, color, vx, vz) {   // al caer en la barra r: el universo siguiente. Devuelve cuál es, para su sonido
      if (FLAT) return; for (const o of D.scene.children) if (o.isLight || o.isInstancedMesh) o.layers.enable(LAYER); see(D.car()); for (const o of D.keep()) see(o);
      if (!bars.has(r)) bars.set(r, strip(r, color)); if (bar) bar.visible = false; bar = bars.get(r); bar.visible = dome.visible = true;
      U.uP.value = on ? U.uU.value : -1; at = (at + 1) % ORDER.length; U.uU.value = ORDER[at]; U.uF.value.set(vx, 0, vz).normalize(); k = 0; on = true; D.camera.layers.set(LAYER); return at;
    },
    draw(now) { if (!on) return; const dt = last ? Math.max(0, Math.min(.05, now - last)) : 0; last = now; k = Math.min(1, k + dt / WAVE); U.uK.value = k; U.uT.value = now % 600; },
    stop() { if (!on) return; on = false; last = 0; dome.visible = false; if (bar) bar.visible = false; D.camera.layers.set(0); },
  };
}
