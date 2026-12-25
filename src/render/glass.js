// Drift Flip · CRISTAL DE LOS EDIFICIOS: refleja la ciudad y el cielo de verdad en vez de ser un color liso con brillos pintados.
// · Qué caja es cristal lo dice Batch.pane() (map-kit.js). boxGeo (boxes.js) lo guarda en bytes del vértice que iban vacíos: ni una caja más.
//   Las ventanas sueltas se reconocen por su color (WINDOWS): una ventana nueva con uno de esos colores ya sale de cristal.
// · El reflejo sale de un cubo con la ciudad vista desde el parque central, que se repinta a trozos cuando cambian la hora o el clima.
// · Cada paño va un pelo torcido, así que el reflejo se rompe de uno a otro, como en un muro cortina.
// Es opaco: detrás no hay interior. Para comparar: ?cristal=0, las fachadas de antes; ?cristal=1, sin el toque de dibujo; ?cristal=2, el espejo entero.
import * as THREE from 'three';
import { LOD } from '../core/boxes.js';

export const REAL_GLASS = !/[?&]cristal=0/.test(globalThis.location?.search || '');
const FULL = /[?&]cristal=2/.test(globalThis.location?.search || '') ? 1 : 0;   // 0: cristal suave, del color del barrio · 1: espejo
const TOON = /[?&]cristal=1/.test(globalThis.location?.search || '') ? 0 : 1;   // 1: reflejo en bloques y brillo de dibujo
const EYE = new THREE.Vector3(0, 30, 0), SIZE = 256;
const U = { uGlEnv: { value: null }, uGlEye: { value: EYE }, uGlSun: { value: 0 }, uGlFull: { value: FULL }, uGlToon: { value: TOON }, uGlDay: { value: 1 } };

const WINDOWS = new Set([
  0x44607a, 0x7ab0c8, 0x3a6a92, 0x7ab8d8, 0x9ad4e4, 0x8ecce4, 0x6ab0d0, 0xb8e4f4, 0x8ec8dc, 0x2a3a5a, 0x3a6a8a, 0xb8e4e4, 0xcaf0ee, 0xdcf8f4,   // aeropuerto y barrio del nudo
  0x283e54, 0x264c76, 0x224a78, 0x22466c, 0x284c74, 0x2a4e78, 0x283e58, 0xa8c2dc, 0xd2e2f0, 0xc8daea, 0xb4c8da, 0xb0bac6, 0xc2cacd, 0xaac4ca,   // ciudad y remates de las torres
  0xa8e0f4, 0x9ae8f2, 0x9fd8f0, 0xb8d0ea, 0x3a6aa4, 0x4476b0, 0xd8b45a,   // torres singulares y barrio chino
]);
// marca de cristal las ventanas de un lote que no lo estén ya (las llama Batch.statMeshes)
export function markWindows(list) {
  if (REAL_GLASS) for (const e of list) if (!e.pane && WINDOWS.has(e[3]) && e[1] > .5 && e[1] < 10.4 && Math.max(e[0], e[2]) > .6) e.pane = [Math.max(1, Math.round(e[0] / 2.4)), Math.max(1, Math.round(e[2] / 2.4)), 0];
}
// lo que ve cada cristal. Entra con: n paños en la cara, id y f (qué paño y por dónde), w (píxel en paños), hy (0 abajo y 1 arriba del piso), sd (azar del paño), cover (cuánto es cristal)
const LOOK = `
    float h1 = flH(sd), h2 = flH(sd + 41.), h3 = flH(sd + 87.), toon = uGlToon * (1. - uGlFull);
    float near = 1. - smoothstep(.25, .9, w);   // de lejos, paños de menos de un píxel: sin torcer, para que no parpadeen
    vec3 M = normalize(N + near * mix(.5, 1., uGlFull) * (T * ((h1 - .5) * .05 + (f - .5) * .018 * (1. - toon)) + vec3(0., (h2 - .5) * .045 + (hy - .5) * .014 * (1. - toon), 0.)));
    // dibujo: el reflejo va en bloques de medio metro, como el resto del mundo
    float al = dot(vFlP, T); vec2 bq = (floor(vec2(al, vFlP.y) * 2. + .01) + .5) * .5; vec3 Q = mix(vFlP, vFlP + T * (bq.x - al) + vec3(0., bq.y - vFlP.y, 0.), toon * near), VQ = normalize(Q - cameraPosition);
    vec3 R = reflect(VQ, M), P = Q - uGlEye, t3 = (sign(R) * 300. - P) / (abs(R) + 1e-4) * sign(R); float t = max(0., min(t3.x, t3.z));
    vec3 dir = mix(normalize(P + R * min(t, 600.)), R, smoothstep(230., 300., max(abs(P.x), abs(P.z))));   // fuera de la ciudad (aeropuerto, horizonte), el reflejo es el de lejos
    vec3 env = textureCube(uGlEnv, dir, mix(2., 0., uGlFull)).rgb;   // suave: reflejo desenfocado, solo manchas grandes
    float el = dot(env, vec3(.299, .587, .114)); env = mix(env, env * (floor(el * 5. + .5) / 5. + .04) / max(el, .04), .7 * toon);   // y en pocos tonos
    float down = smoothstep(.02, -.4, R.y), fr = (.36 + .64 * pow(1. - clamp(dot(-V, M), 0., 1.), 4.)) * (1. - .6 * down);   // mirando desde arriba refleja el suelo: manda el color del barrio
    fr *= mix(.62, 1., uGlFull);
    env = mix(env, vec3(dot(env, vec3(.299, .587, .114))), .5 * down);
    vec3 tint = glC / max(max(glC.r, max(glC.g, glC.b)), .05); float warm = smoothstep(.02, .2, tint.r - tint.b); tint = mix(vec3(1.), tint * tint, mix(mix(.45, .75, toon), .6, uGlFull));
    vec3 body = outgoingLight * tint * mix(.8 + .08 * h3 + .06 * down, .4 + .16 * h3 + .2 * down, uGlFull);   // lo que se ve a través: oscuro y del color del barrio
    body *= 1. + .8 * toon * (1. - smoothstep(.12, .4, dot(glC, vec3(.299, .587, .114))));   // los vidrios casi negros se aclaran: si no, parecen huecos
    body *= 1. - mix(.14, .3, uGlFull) * hy;                              // sombra del forjado
    body *= mix(mix(vec3(.80, .97, 1.10), vec3(1.), warm), vec3(1.), uGlFull);   // matiz frío de vidrio, también en las torres neutras
    vec3 g = mix(body, mix(max(env * tint, body * .75), env * tint, uGlFull), fr);   // suave: lo oscuro del reflejo no ensucia
    g *= mix(vec3(1.), mix(vec3(.98, 1.03, 1.06), vec3(1.03), warm), toon * uGlDay);   // más limpio y fresco: las torres neutras no se quedan grises
    // brillo de dibujo: dos franjas en diagonal, una ancha y otra fina, que cruzan la torre entera y se deslizan al moverte
    float sl = fract((bq.x + bq.y * .6 + dot(cameraPosition, T) * .35) / 38. + flH(floor(N.xz * 3. + .5))), sh = max(step(sl, .15), step(.2, sl) * step(sl, .235));
    g += (vec3(1.) - min(g, 1.)) * sh * toon * uGlDay * .2 * (.8 + .4 * h3);
    g += vec3(1., .93, .78) * pow(max(dot(R, normalize(uFlSun)), 0.), 700.) * uGlSun * mix(.7, 1.6, uGlFull);   // el sol, en el paño que lo pilla
    g *= 1. - mix(.2, .45, uGlFull) * step(min(f, 1. - f), .018) * (1. - smoothstep(.02, .09, w));            // junta
    outgoingLight = mix(outgoingLight, g, cover);
`;
const BASE = 'vec3 N = normalize(vec3(vFlN.x, 0., vFlN.z)), V = normalize(vFlP - cameraPosition), T = vec3(N.z, 0., -N.x);';
// cajas marcadas con pane()
const FRAG = `
  if (vGls.x > -.5 && abs(vFlN.y) < .5) {
    ${BASE}
    float hy = vGls.x, cover = 1., n = max(1., floor(vGls.z / max(1. - hy, .004) + .5)), p = (vGls.w * .5 + .5) * n, w = fwidth(p), id = clamp(floor(p), 0., n - 1.), f = clamp(p - id, 0., 1.);
    vec2 sd = vec2(id * 3.7 + floor(dot(vFlP, N) + .5) * 1.3, floor((vFlP.y - vGls.y) * 2. + .5));
    ${LOOK}
  }
`;
// edificios del horizonte, que son una caja lisa: las plantas y los paños se dibujan aquí. Los de ladrillo llevan ventanas sueltas
const FRAG_FAR = `
  if (vGlS.y > 7. && min(vGlS.x, vGlS.z) > 5. && abs(vGlN.y) < .5) {
    ${BASE}
    bool side = abs(vGlN.x) > .5; float len = side ? vGlS.z : vGlS.x, n = max(1., floor(len / 3. + .5)), p = ((side ? vGls.z : vGls.x) / len + .5) * n, w = fwidth(p), id = clamp(floor(p), 0., n - 1.), f = clamp(p - id, 0., 1.);
    float fl = max(1., floor(vGlS.y / 4. + .5)), y = (vGls.y / vGlS.y + .5) * fl, wy = fwidth(y), k = floor(y), hy = clamp((y - k - .2) / .66, 0., 1.);
    float cover = mix(step(.2, y - k) * step(y - k, .86), .66, smoothstep(.3, .8, wy)) * step(1., y) * (1. - smoothstep(fl - .3, fl - .29, y));
    cover *= mix(1., mix(step(abs(f - .5), .3), .6, smoothstep(.3, .8, w)), step(.1, glC.r - glC.b));
    vec2 sd = vec2(id * 3.7 + floor(dot(vFlP, N) + .5) * 1.3, k);
    ${LOOK}
  }
`;
// se pone encima de skinMat (usa sus variables). far: copias quietas del horizonte
export function glassMat(m, { far = false } = {}) {
  if (!REAL_GLASS) return m;
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey(), VAR = 'varying vec4 vGls;' + (far ? ' varying vec3 vGlS, vGlN;' : '');
  m.onBeforeCompile = (s, r) => {
    prev.call(m, s, r); Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + (far ? '' : 'attribute vec4 aPane; ') + VAR).replace('#include <project_vertex>', far ? `
      vGlS = vec3(length(instanceMatrix[0]), length(instanceMatrix[1]), length(instanceMatrix[2])); vGls = vec4(position * vGlS, 0.); vGlN = normal;\n#include <project_vertex>` : `{
      float a = floor(color.a * 255. + .5), u = aPane.w * 1.27;   // abajo, nº de paños; arriba, alto de la caja; 255, no es cristal
      vGls = a > 254.5 ? vec4(-9.) : a < 127.5 ? vec4(0., 0., a, u) : vec4(1., (a - 128.) / 12., 0., u); }\n#include <project_vertex>`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + VAR + ' uniform samplerCube uGlEnv; uniform vec3 uGlEye; uniform float uGlSun, uGlDay, uGlFull, uGlToon;')
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 glC = diffuseColor.rgb;').replace('#include <opaque_fragment>', (far ? FRAG_FAR : FRAG) + '#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => (far ? 'glassfar|' : 'glass|') + key;
  return m;
}

// keep: lo único que sale en el reflejo (ciudad, suelo, mar, cielo). El cubo se pinta en uno mientras se enseña el otro
export function createGlassEnv({ gl, scene, sky, sun, keep, stand }) {   // stand: el suplente del faro del coche, que aquí se esconde
  const mk = () => new THREE.WebGLCubeRenderTarget(SIZE, { stencilBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  let show = mk(), draw = mk(), face = 0, wait = 0;
  const cam = new THREE.CubeCamera(1, 1400, draw); cam.position.copy(EYE); cam.coordinateSystem = gl.coordinateSystem; cam.updateCoordinateSystem(); cam.updateMatrixWorld(true);
  const sk = sky.material.uniforms, seen = new THREE.Vector4(9, 9, 9, 9), next = new THREE.Vector4(), now = new THREE.Vector4(), pos = new THREE.Vector3();
  U.uGlEnv.value = show.texture;
  const mood = v => v.set(sk.uHor.value.x, sk.uHor.value.y, sk.uHor.value.z, sk.uNight.value);
  function paint(k, fresh = false) {   // una cara · fresh: con las matrices sin calcular todavía (al arrancar); si no, valen las del fotograma
    const hid = []; for (const o of scene.children) if (o.visible && !o.isLight && o !== sky && !keep.includes(o)) { o.visible = false; hid.push(o); }
    const sv = stand?.visible; if (stand) stand.visible = true;
    const rt = gl.getRenderTarget(); pos.copy(sky.position); sky.position.copy(EYE); sky.updateMatrixWorld();
    const { lines, px } = LOD; LOD.lines = SIZE; LOD.px = 1.5;   // en el reflejo, las cajas menudas no se notan
    scene.matrixWorldAutoUpdate = fresh; gl.setRenderTarget(draw, k); gl.render(scene, cam.children[k]); gl.setRenderTarget(rt); scene.matrixWorldAutoUpdate = true; LOD.lines = lines; LOD.px = px;
    sky.position.copy(pos); sky.updateMatrixWorld(); for (const o of hid) o.visible = true; if (stand) stand.visible = sv;
  }
  const swap = () => { [show, draw] = [draw, show]; U.uGlEnv.value = show.texture; face = 0; };
  function refresh() { for (let k = 0; k < 6; k++) paint(k, true); swap(); mood(seen); }
  return {
    refresh, U,
    // una cara por fotograma como mucho, y solo si la luz ha cambiado: con el cielo quieto no cuesta nada
    tick(dt) {
      U.uGlSun.value = Math.min(1, sun.intensity / 2) * (1 - sk.uNight.value) * (1 - sk.uStorm.value);
      U.uGlDay.value = 1 - .75 * sk.uNight.value;
      const far = mood(now).sub(seen).length(); wait -= dt;
      if (!face) { if (far < .03) return; mood(next); }
      if (far < .35 && wait > 0) return;   // cambio de estilo de golpe: sin espera
      wait = .5; paint(face); if (++face > 5) { swap(); seen.copy(next); }
    },
  };
}
