// Drift Flip · holograma del menú del globo: al elegir un sitio, su maqueta (src/menu/marks.js) se proyecta flotando encima del terreno:
// casi opaca y con luz, algo teñida del color del sitio, con barrido suave, silueta de color, cono de luz desde el suelo y giro lento.
import * as THREE from 'three';

const SUN = new THREE.Vector3(-60, 120, 80).normalize();

const VERT = `
uniform vec3 uO, uUp, uX, uZ;
varying vec3 vC, vN, vW, vL;
void main(){
  vec4 w = modelMatrix * vec4(position, 1.);
  vW = w.xyz; vec3 d = w.xyz - uO; vL = vec3(dot(d, uX), dot(d, uUp), dot(d, uZ));
#ifdef USE_COLOR
  vC = color.rgb;
#else
  vC = vec3(1.);
#endif
  vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const HEAD = `
uniform float uT, uRev, uA; uniform vec3 uAcc, uL;
varying vec3 vC, vN, vW, vL;
vec3 toon(vec3 c, vec3 n){ float d = max(dot(normalize(n), uL), 0.); return c * (d > .55 ? 1.08 : d > .15 ? .86 : .66); }
float fres(float p){ return pow(1. - abs(dot(normalize(cameraPosition - vW), normalize(vN))), p); }
`;
const FRAG = HEAD + `void main(){
  float h = vL.y; if (h > uRev) discard;
  float fr = fres(2.), scan = .82 + .18 * step(.45, fract(h * 7. - uT * 1.6)), edge = smoothstep(.6, 0., uRev - h);
  float flick = .85 + .15 * sin(uT * 37.) * sin(uT * 13.);
#if defined(HULL)
  vec3 c = uAcc * .7; float a = .35 * uA;
#elif defined(GLOW)
  vec3 c = vC; float a = .95 * uA;
#else
  vec3 c = mix(toon(vC, vN), uAcc, .3) + uAcc * fr * .45; float a = (.74 + .26 * fr) * scan * flick * uA;
#endif
  c += vec3(1.) * edge * .5; a += edge * .3 * uA;
  gl_FragColor = vec4(c, clamp(a, 0., 1.));
}`;

// materiales de un sitio (comparten sus uniformes)
function mats(U) {
  const mk = (def, side) => new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, defines: def, vertexColors: true, side, fog: false,
    transparent: true, depthWrite: !def.HULL });
  return { front: mk({}, THREE.FrontSide), glow: mk({ GLOW: 1 }, THREE.FrontSide), hull: mk({ HULL: 1 }, THREE.BackSide) };
}

// cono de luz del proyector: de la baliza del suelo a la base de la maqueta
const CONE_M = () => new THREE.ShaderMaterial({
  uniforms: { uC: { value: new THREE.Color() }, uA: { value: 0 }, uT: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `uniform vec3 uC; uniform float uA, uT; varying vec2 vU;
    void main(){ float s = .6 + .4 * step(.5, fract(vU.x * 24. + uT * .5)); gl_FragColor = vec4(uC, (1. - vU.y) * .32 * s * uA + smoothstep(.85, 1., vU.y) * .25 * uA); }`,
});

// body: la maqueta ya fusionada (bake) · g: el grupo del sitio en el globo (y = normal) · acc: color del sitio
// dims: radio de la isla y alturas de la maqueta (de lo más hondo de la roca a lo más alto), como las devuelve src/menu/marks.js
export function makeHolo(body, g, acc, { R = 4.55, BOT = -4.2, TOP = 7.6 } = {}) {
  const U = {
    uO: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3() }, uX: { value: new THREE.Vector3() }, uZ: { value: new THREE.Vector3() },
    uT: { value: 0 }, uRev: { value: -99 }, uA: { value: 0 },
    uAcc: { value: new THREE.Color(acc) }, uL: { value: SUN },
  };
  const M = mats(U);
  body.traverse(o => { if (o.isMesh) { o.material = M[o.material.side === THREE.BackSide ? 'hull' : o.material.isMeshBasicMaterial ? 'glow' : 'front']; o.renderOrder = 3; } });
  const S = .74;   // escala de la maqueta
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(R * S * .98, .3, 1, 28, 1, true), CONE_M()); cone.visible = false; cone.renderOrder = 2; g.add(cone);
  cone.material.uniforms.uC.value.set(acc);
  let lift = 0;
  const q = new THREE.Quaternion();
  // on: elegido · t: segundos desde que se eligió · time: reloj del menú
  function step(on, t, dt, time) {
    lift += ((on ? 1 : 0) - lift) * Math.min(1, dt * (on ? 7 : 10)); if (!on && lift < .01) lift = 0;
    const show = lift > 0; body.visible = cone.visible = show;
    if (!show) return;
    const base = 1.3 - BOT * S;   // la maqueta flota sobre la baliza
    body.scale.setScalar(S); body.position.set(0, base + Math.sin(time * 1.1) * .2, 0); body.rotation.y = time * .25;
    // ejes del sitio en el mundo para el sombreador
    g.getWorldPosition(U.uO.value); g.getWorldQuaternion(q);
    U.uUp.value.set(0, 1, 0).applyQuaternion(q); U.uX.value.set(1, 0, 0).applyQuaternion(q); U.uZ.value.set(0, 0, 1).applyQuaternion(q);
    const h0 = base + BOT * S, H = (TOP - BOT) * S, tt = on ? t : 0;
    U.uT.value = time;
    U.uRev.value = on ? h0 - .5 + (H + 1.5) * Math.min(1, tt / .7) : h0 + (H + 1) * lift;   // aparece de abajo arriba
    U.uA.value = on ? Math.min(1, tt / .15) * (tt < .45 ? .6 + .4 * Math.sin(tt * 70) : 1) : lift;   // parpadeo al encenderse
    const cm = cone.material.uniforms; cm.uA.value = U.uA.value * .6; cm.uT.value = time;   // cono del proyector: de la baliza a la base
    cone.scale.set(1, h0, 1); cone.position.set(0, h0 / 2 + .4, 0);
  }
  return { step };
}
