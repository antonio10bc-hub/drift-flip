// Drift Flip · acabados especiales de la carrocería (cromo, LEDs, iridiscente, lava…): el material toon del coche con un trozo de sombreador propio.
// Un material por acabado y color; al fusionar las cajas (bake.js) quedan en uno solo por acabado, con el color en el vértice (userData.merged).
// La posición es la del coche (no la del mundo): el dibujo va pegado a la chapa y sigue de una pieza a otra.
import * as THREE from 'three';

const U = { uFxT: { value: 0 }, uFxK: { value: .3 } };   // reloj (s) y energía del coche (0-1: velocidad, derrape, turbo), comunes a todos
export function finishTick(t, k) { U.uFxT.value = t % 3600; if (k !== undefined) U.uFxK.value += (k - U.uFxK.value) * .12; }

const COMMON = `
uniform float uFxT, uFxK; varying vec3 vFxP, vFxN, vFxW, vFxV;
float fxH(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float fxN(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(fxH(i), fxH(i + vec3(1,0,0)), f.x), mix(fxH(i + vec3(0,1,0)), fxH(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(fxH(i + vec3(0,0,1)), fxH(i + vec3(1,0,1)), f.x), mix(fxH(i + vec3(0,1,1)), fxH(i + vec3(1,1,1)), f.x), f.y), f.z); }
vec3 fxHue(float h){ return clamp(abs(fract(h + vec3(0., .6667, .3333)) * 6. - 3.) - 1., 0., 1.); }
vec3 fxWave(float h){ return .5 + .5 * cos(6.2832 * (h + vec3(0., .33, .67))); }
vec2 fxUv(vec3 p, vec3 n){ vec3 a = abs(n); return a.y > .5 ? p.zx : a.x > .5 ? p.zy : p.xy; }   // la cara en 2D: x a lo largo, y a lo alto (o a lo ancho)
// cielo inventado para los reflejos: horizonte claro con una franja de suelo oscura debajo, teñido por la luz de la escena
vec3 fxSky(vec3 r, vec3 up, vec3 dn){
  float h = r.y + .035 * sin(r.x * 9.) + .03 * sin(r.z * 7. + 1.);
  vec3 c = h > 0. ? mix(mix(vec3(1.08), up, .4), up * vec3(.42, .6, .92), smoothstep(.02, .75, h)) : mix(vec3(.13, .13, .19), mix(vec3(dot(dn, vec3(.33))), dn, .45) * .75 + .34, smoothstep(-.02, -.26, h));
  return c + step(.80, h) * step(h, .9) * .5;   // foco del cielo: una banda que barre la chapa al girar
}`;

// L: luz que recibe la chapa · N: normal del mundo abombada (caja plana, reflejo curvo) · V: hacia la cámara · C: color de la caja
const FX = {
  cromo: `vec3 R = reflect(-V, N); vec3 e = fxSky(R, up, dn); float f = pow(1. - max(dot(N, V), 0.), 3.);
    col = e * mix(C, vec3(1.), f * .6) * (.62 + .42 * min(lum, 1.1));`,
  led: `vec2 q = fxUv(vFxP, vFxN) / .13; vec2 k = floor(q), g = abs(fract(q) - .5); float px = max(fwidth(q.x), fwidth(q.y));
    float key = 1. - smoothstep(.36, .36 + max(.05, px), max(g.x, g.y)); key = mix(key, .62, smoothstep(.5, 1.1, px));
    vec3 pc = vFxP; float hu = pc.z * .16 + pc.y * .22 + abs(pc.x) * .1 - uFxT * (.22 + .5 * uFxK);
    vec3 c = fxHue(hu); c = mix(c, vec3(1.), .10 + .22 * (1. - smoothstep(.0, .24, max(g.x, g.y))));
    col = mix(vec3(.035, .035, .05), c * 1.05, key);`,
  pulso: `vec2 q = fxUv(vFxP, vFxN) / .13; vec2 k = floor(q), g = abs(fract(q) - .5); float px = max(fwidth(q.x), fwidth(q.y));
    float key = 1. - smoothstep(.36, .36 + max(.05, px), max(g.x, g.y)); key = mix(key, .62, smoothstep(.5, 1.1, px));
    float bar = .5 + .3 * sin(k.x * 1.7 + uFxT * 5.1) + .28 * sin(k.x * .73 - uFxT * 7.3) + .15 * sin(k.x * 3.1 + uFxT * 11.);
    float lev = (abs(vFxN.y) > .5 ? abs(vFxP.x) : vFxP.y - .25) / .75;   // ecualizador: sube por los costados y se abre desde el centro en capó y techo
    float on = step(lev, bar * (.35 + 1.1 * uFxK) + .08); vec3 c = mix(C, vec3(1.), .55 * on * smoothstep(.55, 1., lev / max(bar, .1)));
    col = mix(vec3(.03, .03, .045), c * mix(.16, 1.1, on), key);`,
  iridis: `float v = max(dot(N, V), 0.); vec3 R = reflect(-V, N);
    vec3 f = fxWave(v * 1.15 + dot(vFxP, vec3(.05, .22, .12)) + R.y * .22); f = mix(f, vec3(1.), .16);
    col = mix(C, f, .82) * (.42 + .62 * L) + pow(max(R.y, 0.), 6.) * .3;`,
  camaleon: `float v = max(dot(N, V), 0.); float s = smoothstep(.25, .85, v + .12 * N.y);
    vec3 a = C, b = C.brg, d = mix(C.gbr, vec3(.9, .7, 1.), .2); vec3 c = mix(b, mix(d, a, smoothstep(.45, 1., s)), smoothstep(0., .5, s));
    vec3 R = reflect(-V, N); col = c * (.4 + .68 * L) + pow(max(R.y, 0.), 8.) * .4;`,
  holo: `vec3 p = vFxP - vFxN * .021; vec3 k = floor(p / .16); float h = fxH(k + 3.), h2 = fxH(k.zxy + 11.);
    vec3 n2 = normalize(N + (vec3(h, h2, fxH(k.yzx + 5.)) - .5) * .16); vec3 R = reflect(-V, n2);
    vec3 c = fxHue(dot(R, vec3(.55, .8, .45)) * .9 + h * .07); c = mix(vec3(.90, .92, .98), c, .5);
    col = c * (.5 + .55 * L) + step(.965, fract(h2 + dot(R, vec3(1.3, .9, 1.1)))) * .5;`,
  galaxia: `vec3 p = floor((vFxP - vFxN * .021) / .055) * .055; float t = uFxT * .06;
    float a = fxN(p * 1.7 + vec3(0., t, t * 1.6)) * .6 + fxN(p * 4.1 - vec3(t, 0., t * 2.)) * .4, b = fxN(p * 2.3 + vec3(9., t * 1.3, 4.));
    vec3 c = mix(vec3(.05, .03, .14), vec3(.28, .1, .52), smoothstep(.3, .62, a)); c = mix(c, vec3(.95, .25, .62), smoothstep(.55, .82, a) * .75); c = mix(c, vec3(.12, .6, .95), smoothstep(.55, .85, b) * .65);
    float s = fxH(floor((vFxP - vFxN * .021) / .055) + 7.); c += step(.972, s) * (.45 + .55 * sin(uFxT * 3. + s * 900.));
    float v = pow(1. - max(dot(N, V), 0.), 3.); col = c * (.75 + .3 * L) + v * vec3(.25, .18, .5);`,
  lava: `vec3 p = floor((vFxP - vFxN * .021) / .06) * .06; float t = uFxT * .11;
    float a = fxN(p * 2.1 + vec3(0., -t, t * .6)), b = fxN(p * 4.6 + vec3(t, 3., -t)); float r = abs(a - .5) * 2. + (b - .5) * .3;
    float hot = 1. - smoothstep(.0, .30 + .16 * uFxK, r); float pul = .85 + .15 * sin(uFxT * 2.2 + p.z * 2.);
    vec3 m = hot > .72 ? vec3(1., .93, .5) : hot > .42 ? vec3(1., .58, .12) : vec3(.88, .2, .05);
    vec3 crust = mix(vec3(.15, .11, .12), vec3(.25, .18, .18), step(.55, b)) * (.45 + .6 * L);
    col = mix(crust, m * pul, step(.14, hot));`,
};
FX.oroliq = FX.cromo.replace('float f =', 'e = mix(vec3(dot(e, vec3(.3, .4, .3))), e, .2); float f =');   // reflejos casi grises: el azul del cielo volvía verde el oro

function patch(m, fx, one) {   // one: caja suelta sin fusionar (la posición va en cubo unidad: se escala a metros)
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFxP, vFxN, vFxW, vFxV;')
      .replace('#include <fog_vertex>', `#include <fog_vertex>
        vFxP = position${one ? ' * vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz))' : ''}; vFxN = normal;
        vec3 fxB = normalize(vec3(vFxP.x * 1.1, (vFxP.y - .55) * 1.4, vFxP.z * .5) + 1e-4);
        vFxW = normalize(mat3(modelMatrix) * normalize(normal + fxB * .55)); vFxV = cameraPosition - (modelMatrix * vec4(position, 1.)).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + COMMON)
      .replace('#include <opaque_fragment>', `{
        vec3 N = normalize(vFxW), V = normalize(vFxV), C = diffuseColor.rgb, up = vec3(1.), dn = vec3(.4);
        vec3 L = clamp(outgoingLight / max(diffuseColor.rgb, vec3(.03)), 0., 1.5); float lum = dot(L, vec3(.3, .59, .11)); L = mix(vec3(lum), L, .5);
        #if NUM_HEMI_LIGHTS > 0
          up = clamp(hemisphereLights[0].skyColor * .75, 0., 1.2); dn = clamp(hemisphereLights[0].groundColor, 0., 1.);
        #endif
        vec3 col; ${FX[fx]}
        outgoingLight = max(col, 0.); }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'fin-' + fx + (one ? '1' : '');
  return m;
}
const merged = new Map();
export function finishMat(fx, color, gradientMap) {
  let g = merged.get(fx); if (!g) merged.set(fx, g = patch(new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true, gradientMap }), fx, false));
  const m = patch(new THREE.MeshToonMaterial({ color, gradientMap }), fx, true); m.userData.merged = g; return m;
}
