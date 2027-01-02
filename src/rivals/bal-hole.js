// Drift Flip · segunda fase de CERO: un agujero negro en 3D se traga el indicador de equilibrio (#bal) y se queda en su sitio (DISENO.md §20.8).
// Se pinta encima de la imagen ya acabada y la lee: cada rayo se dobla de verdad, así que deforma lo que tiene detrás, la pista y la propia barrita. Queda un rastro casi invisible.
import * as THREE from 'three';
import { S, LIVE } from '../game/state.js';
import { clamp, smooth } from '../core/math.js';
import { LOW } from './cero-hole.js';

const RS = 11, HALF = 150, BAR = 220, REST = .22;   // px de la interfaz: radio del horizonte y media anchura de lo que se pinta · ancho de la barrita · cuánto se ve el rastro
const CAM = 30, BACK = 12, RB = 9;   // en radios: de la cámara al agujero, del agujero al fondo y hasta dónde dobla
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const FRAG = `uniform sampler2D tC; uniform vec2 uS, uC, uPix; uniform float uK, uG, uE, uA, uBal, uT; varying vec2 vQ;
  // la barrita del HUD, en sus px: colores, borde de tinta y la marca. uE: cuánto se la ha tragado (gira y se va al centro)
  vec4 bar(vec2 p){ float r = length(p), e = uE * uE, a = e * 190. / (r + 24.), c = cos(a), s = sin(a); p = mat2(c, -s, s, c) * p * (r + e * 130.) / max(r, .01);
    float m = uBal * ${BAR / 2 - 3}., dx = abs(p.x - m), dy = abs(p.y); if (dx < 3.5 && dy < 12.) return vec4(dx < 1.5 && dy < 10. ? vec3(.07) : abs(uBal) > .7 ? vec3(.85, .23, .29) : vec3(1.), 1.);
    if (abs(p.x) > ${BAR / 2}. || dy > 7.5) return vec4(0.); if (abs(p.x) > ${BAR / 2 - 3}. || dy > 4.5) return vec4(.07, .07, .1, 1.);
    float x = abs(p.x) / ${BAR / 2}.; return vec4(x > .7 ? vec3(.85, .23, .29) : x > .3 ? vec3(.91, .78, .44) : vec3(.35, .82, .42), 1.); }
  void main(){ vec2 P = (floor(vQ * uK / uPix) + .5) * uPix / uK; float rs = ${RS}. * max(uG, .02), q0 = length(P) / rs, in_ = 0., a = 0., near = 1e3; vec2 B = P; vec3 c = vec3(0.);
    if (q0 < ${RB}.) { vec3 ro = vec3(0., 0., ${CAM}.), rd = normalize(vec3(P / rs, 0.) - ro); float tc = -dot(ro, rd), b2 = dot(ro, ro) - tc * tc;
      vec3 p = ro + rd * (tc - sqrt(max(0., ${RB * RB}. - b2))), v = rd, n = normalize(vec3(.3 + .1 * sin(uT * .6), 1., .3 + .06 * cos(uT * .43))), L = cross(p, v), e1 = normalize(cross(n, vec3(1., 0., 0.))), e2 = cross(n, e1); float h2 = dot(L, L);
      for (int i = 0; i < ${LOW ? 40 : 80}; i++) { float r = length(p); near = min(near, r); if (r < 1.) { in_ = 1.; break; } if (r > ${RB}.2 && dot(p, v) > 0.) break;
        float dt = clamp(r * ${LOW ? '.27, .1, 1.2' : '.13, .05, .7'}); v -= 1.5 * h2 * p / pow(r, 5.) * dt; vec3 o = p + v * dt; float d0 = dot(p, n), d1 = dot(o, n);
        if (d0 * d1 < 0. && a < .97) { vec3 q = mix(p, o, d0 / (d0 - d1)); float R = length(q); if (R > 2.1 && R < 6.8) { float w = atan(dot(q, e1), dot(q, e2)) / 6.28318 * 3. + 5. / R - uT * .8, k = .5 + .5 * sin(R * 9. + 3. * sin(w * 6.28318)), g = .5 + .5 * step(.35, fract(w * 2.));
          float dop = 1. + .6 * dot(normalize(cross(n, q)), -rd), al = smoothstep(6.8, 4.4, R) * smoothstep(2.1, 2.5, R) * (.62 + .38 * k * g); vec3 hot = mix(vec3(1.), mix(vec3(1., .45, .95), vec3(.42, .12, 1.), smoothstep(3.6, 5.6, R)), smoothstep(2.4, 3.8, R)); c += (1. - a) * al * hot * dop; a += (1. - a) * al; } }
        p = o; }
      vec2 h = v.z < -.08 ? (p + v * (-${BACK}. - p.z) / v.z).xy * ${(CAM / (CAM + BACK)).toFixed(4)} * rs : P * -3.; B = mix(P, h, smoothstep(${RB}., ${RB * .6}, q0)); }
    vec3 k = texture2D(tC, clamp(uC + B * uK / uS, vec2(.001), vec2(.999))).rgb; float dk = smoothstep(${RB - .5}, 2.2, q0); k = mix(k, k * vec3(.16, .1, .3), dk * dk * min(1., uG) * .95); vec4 b = bar(B); k = mix(k, b.rgb, b.a * uA);
    k *= 1. - in_; k += smoothstep(.2, 0., abs(near - 1.52)) * (1. - in_) * step(q0, ${RB}.); gl_FragColor = vec4(c + (1. - a) * k, 1.); }`;

export function createBalHole({ gl, el }) {
  const U = { tC: { value: null }, uS: { value: new THREE.Vector2() }, uC: { value: new THREE.Vector2() }, uPix: { value: new THREE.Vector2() } }; for (const k of ['uK', 'uG', 'uE', 'uA', 'uBal', 'uT']) U[k] = { value: 0 };
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, fragmentShader: FRAG,
    vertexShader: `uniform vec2 uS, uC; uniform float uK; varying vec2 vQ; void main(){ vQ = position.xy * ${HALF}.; gl_Position = vec4((uC + vQ * uK / uS) * 2. - 1., 0., 1.); }` }));
  quad.frustumCulled = false; const scene = new THREE.Scene(), cam = new THREE.Camera(); scene.add(quad);
  let t = 0, up = 0, last = 0;   // s desde que se lo traga · 0..1: aparece al engancharse a la barra
  return {
    draw(tex) {   // tex: la imagen del juego, ya acabada (src/render/render.js)
      const now = performance.now() / 1000, dt = Math.min(.05, now - last); last = now;
      if (!LIVE.blind) { t = up = 0; return; }
      if (el.hidden || !el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) { up = 0; return; }
      if (LIVE.running) { t += dt; up = Math.min(1, up + dt * 4); } const k = calm.matches ? 9 : t, r = el.getBoundingClientRect(), cv = gl.domElement, px = cv.width / innerWidth, img = tex.image;
      U.tC.value = tex; U.uS.value.set(cv.width, cv.height); U.uC.value.set((r.left + r.width / 2) / innerWidth, 1 - (r.top + r.height / 2) / innerHeight); U.uK.value = px * r.width / BAR; U.uPix.value.set(cv.width / img.width, cv.height / img.height);
      U.uG.value = smooth(clamp(k / .7, 0, 1)) * (1 + .4 * smooth(clamp(k / .9, 0, 1)) * (1 - smooth(clamp((k - 1.7) / .5, 0, 1)))) * smooth(up);   // crece de más mientras traga y luego se asienta
      const eat = clamp((k - .5) / 1.3, 0, 1); U.uE.value = k < 2 ? eat : 0; U.uA.value = k < 2 ? 1 - clamp((eat - .9) * 10, 0, 1) : REST * clamp((k - 2) / .6, 0, 1); U.uBal.value = clamp((S.grind || S.manual || S.lip)?.bal || 0, -1, 1); U.uT.value = calm.matches ? 0 : t;
      const auto = gl.autoClear; gl.autoClear = false; gl.render(scene, cam); gl.autoClear = auto;
    },
  };
}
