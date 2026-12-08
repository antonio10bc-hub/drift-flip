// Drift Flip · hologramas del menú del globo: al elegir un sitio, su maqueta (src/marks.js) se proyecta flotando encima del terreno.
// Tres variantes para comparar (botón HOLO del menú, ?holo=1|2|3 o tecla H):
//  1 PROYECCIÓN   holograma clásico: translúcido, teñido del color del sitio, líneas de barrido, cono de luz desde el suelo y giro lento.
//  2 CASI REAL    la maqueta con sus colores y luz de verdad; solo delatan el holograma un borde de color, una franja que sube y la aparición disuelta.
//  3 MATERIALIZA  primero un plano de rejilla luminosa que se dibuja de abajo arriba y después se rellena con la maqueta real.
import * as THREE from 'three';

export const HOLO_NAMES = ['PROYECCIÓN', 'CASI REAL', 'MATERIALIZA'];
const SUN = new THREE.Vector3(-60, 120, 80).normalize();

const VERT = `
uniform vec3 uO, uUp, uX, uZ;
varying vec3 vC, vN, vW, vL;
void main(){
  vec4 w = modelMatrix * vec4(position, 1.);
  vW = w.xyz; vec3 d = w.xyz - uO; vL = vec3(dot(d, uX), dot(d, uUp), dot(d, uZ));
#ifdef USE_COLOR
  vC = color;
#else
  vC = vec3(1.);
#endif
  vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const HEAD = `
uniform float uT, uRev, uFill, uA, uH0, uH1; uniform vec3 uAcc, uL, uUp, uX, uZ;
varying vec3 vC, vN, vW, vL;
float hash(vec3 p){ return fract(sin(dot(floor(p * 3.), vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
vec3 toon(vec3 c, vec3 n){ float d = max(dot(normalize(n), uL), 0.); return c * (d > .55 ? 1.08 : d > .15 ? .86 : .66); }
float fres(float p){ return pow(1. - abs(dot(normalize(cameraPosition - vW), normalize(vN))), p); }
`;
const FRAG = [
  // 1 · PROYECCIÓN
  HEAD + `void main(){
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
}`,
  // 2 · CASI REAL
  HEAD + `void main(){
  float h = vL.y, front = uRev + (hash(vL) - .5) * .7; if (h > front) discard;
#if defined(HULL)
  vec3 c = vC;
#elif defined(GLOW)
  vec3 c = vC;
#else
  vec3 c = toon(vC, vN) + uAcc * fres(3.) * .4;
#endif
  float sw = uH0 - 1. + mod(uT * 2.4, uH1 - uH0 + 7.);
  c += uAcc * exp(-pow((h - sw) * 2.6, 2.)) * .5;
  c = mix(c, uAcc * 1.3 + .35, smoothstep(.4, 0., front - h));
  c *= .93 + .07 * step(.5, fract(gl_FragCoord.y * .5));
  gl_FragColor = vec4(c, 1.);
}`,
  // 3 · MATERIALIZA
  HEAD + `void main(){
  float h = vL.y; if (h > uRev) discard;
  vec3 ln = abs(vec3(dot(vN, uX), dot(vN, uUp), dot(vN, uZ))), q = abs(fract(vL * 1.6) - .5);
  float line = max(max(smoothstep(.43, .48, q.x) * (1. - ln.x), smoothstep(.43, .48, q.y) * (1. - ln.y)), smoothstep(.43, .48, q.z) * (1. - ln.z));
  bool filled = h < uFill;
  vec3 c;
#if defined(HULL)
  if (!filled) discard;
  c = vC;
#else
  if (!filled) { if (line < .5) discard; c = uAcc * 1.2 + .3; }
  else {
  #ifdef GLOW
    c = vC;
  #else
    c = toon(vC, vN);
  #endif
    c = mix(c, uAcc * 1.2 + .2, line * .22);
  }
#endif
  c = mix(c, vec3(1.), smoothstep(.5, 0., abs(uFill - h)) * .8);
  gl_FragColor = vec4(c, 1.);
}`,
];

// materiales de una variante para un sitio (las tres comparten los uniformes del sitio)
function mats(v, U) {
  const mk = (def, side) => {
    const add = v === 0;
    return new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG[v], defines: def, vertexColors: true, side, fog: false,
      transparent: add, depthWrite: !add || !def.HULL });
  };
  return { front: mk({}, THREE.FrontSide), glow: mk({ GLOW: 1 }, THREE.FrontSide), hull: mk({ HULL: 1 }, THREE.BackSide) };
}

// cono de luz del proyector (variante 1): de la baliza del suelo a la base de la maqueta
const CONE_M = () => new THREE.ShaderMaterial({
  uniforms: { uC: { value: new THREE.Color() }, uA: { value: 0 }, uT: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `uniform vec3 uC; uniform float uA, uT; varying vec2 vU;
    void main(){ float s = .6 + .4 * step(.5, fract(vU.x * 24. + uT * .5)); gl_FragColor = vec4(uC, (1. - vU.y) * .32 * s * uA + smoothstep(.85, 1., vU.y) * .25 * uA); }`,
});

// body: la maqueta ya fusionada (bake) · g: el grupo del sitio en el globo (y = normal) · acc: color del sitio
export function makeHolo(body, g, acc) {
  const U = {
    uO: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3() }, uX: { value: new THREE.Vector3() }, uZ: { value: new THREE.Vector3() },
    uT: { value: 0 }, uRev: { value: -99 }, uFill: { value: -99 }, uA: { value: 0 }, uH0: { value: 0 }, uH1: { value: 10 },
    uAcc: { value: new THREE.Color(acc) }, uL: { value: SUN },
  };
  const M = [0, 1, 2].map(v => mats(v, U));
  const list = [];
  body.traverse(o => { if (o.isMesh) list.push([o, o.material.side === THREE.BackSide ? 'hull' : o.material.isMeshBasicMaterial ? 'glow' : 'front']); });
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(3.3, .3, 1, 28, 1, true), CONE_M()); cone.visible = false; cone.renderOrder = 2; g.add(cone);
  cone.material.uniforms.uC.value.set(acc);
  const S = .74, BOT = -4.2, TOP = 7.6;   // escala de la maqueta y su altura (de la roca a lo más alto de los monumentos)
  let v = -1, lift = 0;
  const q = new THREE.Quaternion();
  function use(nv) { if (nv === v) return; v = nv; for (const [o, k] of list) { o.material = M[v][k]; o.renderOrder = v === 0 ? 3 : 0; } }
  // t: segundos desde que se eligió (≥ 0 si está elegido; < 0 desapareciendo) · vis: 0…1 · time: reloj del menú
  function step(variant, on, t, dt, time) {
    use(variant);
    lift += ((on ? 1 : 0) - lift) * Math.min(1, dt * (on ? 7 : 10)); if (!on && lift < .01) lift = 0;
    const show = lift > 0; body.visible = show; cone.visible = show && v === 0;
    if (!show) return;
    const base = (v === 1 ? .9 : 1.3) - BOT * S;   // el bloque flota sobre la baliza
    body.scale.setScalar(S * (v === 1 ? .9 + .1 * lift : 1));
    body.position.set(0, base + (v === 1 ? Math.sin(time * 1.3) * .12 : Math.sin(time * 1.1) * .2), 0);
    body.rotation.y = v === 0 ? time * .25 : 0;
    // ejes del sitio en el mundo para los sombreadores
    g.getWorldPosition(U.uO.value); g.getWorldQuaternion(q);
    U.uUp.value.set(0, 1, 0).applyQuaternion(q); U.uX.value.set(1, 0, 0).applyQuaternion(q); U.uZ.value.set(0, 0, 1).applyQuaternion(q);
    const h0 = base + BOT * S, h1 = base + TOP * S, H = h1 - h0;
    U.uH0.value = h0; U.uH1.value = h1; U.uT.value = time;
    const tt = on ? t : 0;
    if (v === 2) {   // rejilla primero (0,55 s), relleno después (0,8 s)
      U.uRev.value = on ? h0 + H * 1.1 * Math.min(1, tt / .55) : h0 + (H + 1) * lift;
      U.uFill.value = on ? h0 - .5 + (H + 1.5) * Math.min(1, Math.max(0, tt - .45) / .8) : h0 + (H + 1) * lift;
    } else {
      U.uRev.value = on ? h0 - .5 + (H + 1.5) * Math.min(1, tt / (v === 0 ? .7 : .9)) : h0 + (H + 1) * lift;
    }
    U.uA.value = v === 0 ? (on ? Math.min(1, tt / .15) * (tt < .45 ? .6 + .4 * Math.sin(tt * 70) : 1) : lift) : 1;
    if (v === 0) {   // cono del proyector: de la baliza a la base
      const cm = cone.material.uniforms; cm.uA.value = U.uA.value * .6; cm.uT.value = time;
      cone.scale.set(1, h0, 1); cone.position.set(0, h0 / 2 + .4, 0);
    }
  }
  return { step };
}
