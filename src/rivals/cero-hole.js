// Drift Flip · EL AGUJERO NEGRO DE CERO (DISENO.md §20.8): va dentro del cero, dobla la luz de verdad y se traga a los jefes vencidos.
// En las películas abre otro universo: cambian la calle y el cielo unos segundos. En marcha lo hace src/rivals/universe.js, que deja ver la barra.
import * as THREE from 'three';
export const HOLE = [0, 4.75, -1.4], RS = .5, NU = 5, LOW = matchMedia('(pointer: coarse)').matches;   // sitio en el coche · radio del horizonte (m) · universos · móvil: la mitad de pasos
// un cielo por universo: 0 negativo · 1 carmesí · 2 violeta · 3 verde · 4 oro
export const SKY = `float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  vec3 pA(float i){ return i < .5 ? vec3(.9, .91, .95) : i < 1.5 ? vec3(.2, .0, .05) : i < 2.5 ? vec3(.1, .02, .28) : i < 3.5 ? vec3(.0, .13, .1) : vec3(.2, .1, .0); }
  vec3 pB(float i){ return i < .5 ? vec3(.05, .05, .09) : i < 1.5 ? vec3(1., .16, .28) : i < 2.5 ? vec3(.3, .85, 1.) : i < 3.5 ? vec3(.3, 1., .62) : vec3(1., .74, .2); }
  vec3 sky(vec3 d, float i, float t){ float n = .5 + .5 * sin(d.x * 5. + 2. * sin(d.y * 6. + t * .4) + d.z * 4.), b = smoothstep(.55, 1., n); vec3 q = floor(d * 26.), f = fract(d * 26.) - .5; float s = step(.93, h3(q)) * step(length(f), .16 + .12 * h3(q + 3.));
    vec3 c = mix(pA(i), pB(i), b * (i < .5 ? .16 : .4)); return mix(c, i < .5 ? pB(i) : vec3(1.), s); }`;
const WV = 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';

// luz que se dobla de verdad: cada rayo da pasos alrededor del agujero y suma el disco cada vez que lo cruza
const HF = `uniform vec3 uH; uniform float uT, uU, uInv, uB, uA; varying vec3 vW; ${SKY}
  void main(){ const float RB = 9.; float s = ${RS.toFixed(2)} * (1. + uB * .35); vec3 ro = (cameraPosition - uH) / s, rd = normalize(vW - cameraPosition); float tc = -dot(ro, rd), b2 = dot(ro, ro) - tc * tc; if (b2 > RB * RB) discard;
    vec3 p = ro + rd * (tc - sqrt(RB * RB - b2)), v = rd, n = normalize(vec3(.22 * sin(uT * .5), 1., .3 * cos(uT * .37))), L = cross(p, v); float h2 = dot(L, L), a = 0., near = 1e3; vec3 c = vec3(0.); bool in_ = false;
    vec3 e1 = normalize(cross(n, vec3(1., 0., 0.))), e2 = cross(n, e1);
    for (int i = 0; i < ${LOW ? 38 : 72}; i++) { float r = length(p); near = min(near, r); if (r < 1.) { in_ = true; break; } if (r > RB + .2 && dot(p, v) > 0.) break; float dt = clamp(r * ${LOW ? '.27, .1, 1.2' : '.14, .06, .7'}); v -= 1.5 * h2 * p / pow(r, 5.) * dt; vec3 o = p + v * dt; float d0 = dot(p, n), d1 = dot(o, n);
      if (d0 * d1 < 0. && a < .97) { vec3 q = mix(p, o, d0 / (d0 - d1)); float R = length(q); if (R > 2.3 && R < 6.6) { float an = atan(dot(q, e1), dot(q, e2)), w = an / 6.28318 * 3. + 5. / R - uT * .5, k = .5 + .5 * sin(R * 9. + 3. * sin(w * 6.28318)), g = .45 + .55 * step(.35, fract(w * 2.)); float dop = 1. + .65 * dot(normalize(cross(n, q)), -rd), al = smoothstep(6.6, 4.6, R) * smoothstep(2.3, 2.6, R) * (.45 + .55 * k * g);
        vec3 hot = mix(vec3(1.), pB(uU < .5 ? 2. : uU), smoothstep(2.9, 6., R) * .85); hot = mix(hot, vec3(.04, .04, .08), uInv); c += (1. - a) * al * hot * mix(dop, 1., uInv); a += (1. - a) * al; } }
      p = o; }
    float edge = smoothstep(RB, RB * .55, sqrt(b2));
    if (in_) { a = 1.; } else { float ph = smoothstep(.22, .0, abs(near - 1.52)) ; vec3 k = sky(normalize(v), uU < .5 ? 2. : uU, uT) * 1.25; float al = edge * .8 * (1. - uInv); c += (1. - a) * al * k; a += (1. - a) * al; c += ph * mix(vec3(1.), vec3(0.), uInv); a = max(a, ph); }
    c /= max(a, .001); a = min(a, 1.) * smoothstep(3., 8., length(cameraPosition - uH)); if (a < .02) discard; gl_FragColor = vec4(c, a * uA); }`;
// el otro universo ocupa el suelo y el cielo durante el momento cumbre; el borde entra a bloques, con el color partido
const FF = `uniform float uT, uU, uG; uniform vec3 uO; varying vec3 vW; ${SKY}
  void main(){ vec2 d = vW.xz - uO.xz, b = floor(vW.xz * 1.2); float r = length(d) + (h3(vec3(b, floor(uT * 9.))) - .5) * 2.2, R = uG * 46., k = R - r; if (k < 0. || uG < .001) discard;
    vec2 g = abs(fract(vW.xz / 4.) - .5); float w = .012 + length(d) * .0012, l = step(.5 - w, max(g.x, g.y)), ring = step(abs(fract(length(d) / 7. - uT * .5) - .5), .03); vec3 c = mix(pA(uU) * (uU < .5 ? .94 : .8), pB(uU), max(l * .8, ring * .55)); c = mix(c, sky(normalize(vec3(d.x, 9., d.y)), uU, uT), smoothstep(14., 40., length(d)));
    if (k < .7) c = uU < .5 ? pB(uU) : vec3(1.); gl_FragColor = vec4(c, 1.); }`;
const DM = `uniform float uT, uU, uG; uniform vec3 uO; varying vec3 vW; ${SKY}
  void main(){ vec3 d = normalize(vW - uO); float k = (uG - .55) * 3. - d.y + (h3(floor(d * 22.) + floor(uT * 9.)) - .5) * .12; if (k < 0. || uG < .5) discard; vec3 c = sky(d, uU, uT); if (k < .03) c = uU < .5 ? pB(uU) : vec3(1.); gl_FragColor = vec4(c, 1.); }`;
export function createMultiverse(add) {
  const U = { uT: { value: 0 }, uU: { value: 0 }, uInv: { value: 0 }, uB: { value: 0 }, uG: { value: 0 }, uA: { value: 1 }, uH: { value: new THREE.Vector3() }, uO: { value: new THREE.Vector3() } }, M = (v, f, o) => new THREE.ShaderMaterial({ uniforms: U, vertexShader: v, fragmentShader: f, ...o });
  const Q = RS * 9 * 1.45, put = (g, m, order) => { const o = add(new THREE.Mesh(g, m)); o.renderOrder = order; return o; };
  const floor = put(new THREE.PlaneGeometry(92, 92).rotateX(-Math.PI / 2), M(WV, FF, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }), -2), dome = put(new THREE.SphereGeometry(46, 32, 24), M(WV, DM, { side: THREE.BackSide }), -2);
  const hole = put(new THREE.PlaneGeometry(2 * Q, 2 * Q), M(WV, HF, { transparent: true, depthWrite: false }), 1), core = put(new THREE.SphereGeometry(RS * 2.4, 20, 14), new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true }), 2);
  hole.onBeforeRender = (r, s, cam) => { hole.quaternion.copy(cam.quaternion); hole.updateMatrixWorld(); hole.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse, hole.matrixWorld); };
  return { U, see(a, on) { U.uA.value = a; core.visible = on && a > .9; },   // el del jugador, conduciendo: translúcido y sin tapar lo de detrás
    move(t, x, y, zz, yaw, ground, B, g, u) {
    U.uT.value = t; U.uU.value = u; U.uB.value = B; U.uG.value = g; U.uInv.value = u === 0 && g > .6 ? 1 : 0; U.uO.value.set(x, y, zz); const s = Math.sin(yaw), k = Math.cos(yaw); U.uH.value.set(x + HOLE[2] * s, y + HOLE[1], zz + HOLE[2] * k); hole.position.copy(U.uH.value); core.position.copy(U.uH.value);
    floor.position.set(x, ground + .12, zz); dome.position.set(x, y, zz); floor.visible = g > .001; dome.visible = g > .5;
  } };
}
