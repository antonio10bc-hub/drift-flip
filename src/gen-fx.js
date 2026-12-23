// Drift Flip · GENERACIÓN HOLOGRÁFICA (DISENO.md §25): lo que aún no existe no se dibuja; al llegar la onda sale primero su rejilla de luz,
// luego se rellena por bloques y al final queda con su color. Se engancha a cualquier material sin saber cuál es: envuelve su main() y saca
// el punto del mundo de la profundidad, así que vale igual para lo fusionado, lo instanciado y los sombreadores propios.
import * as THREE from 'three';

const F = v => ({ value: v });
export const VIEW = { uGinv: F(new THREE.Matrix4()), uGres: F(new THREE.Vector2(1, 1)) };   // de la cámara: la misma para todos
// on: 0 apagado (el material se ve normal) · o: origen de la onda · r: hasta dónde ha llegado (m) · band [m, por metro]: ancho de la franja de holograma
// y: metros de onda que cuesta subir uno · keep: radio alrededor del origen que siempre está entero
export const genU = ({ band = [3, 0], y = 1, keep = 0, col = 0x35d8ff, cell = 1 } = {}) => ({
  uGon: F(0), uGo: F(new THREE.Vector3()), uGr: F(0), uGb: F(new THREE.Vector2(...band)), uGy: F(y), uGkeep: F(keep), uGcol: F(new THREE.Color(col)), uGcell: F(cell) });

const HEAD = `
uniform float uGon, uGr, uGy, uGkeep, uGcell; uniform vec2 uGres, uGb; uniform vec3 uGo, uGcol; uniform mat4 uGinv;
float gnH(vec3 p){ p = fract(p * vec3(.1031, .1130, .0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z * 7.13 + p.x); }
vec3 gnW(){ vec4 q = uGinv * vec4(gl_FragCoord.xy / uGres * 2. - 1., gl_FragCoord.z * 2. - 1., 1.); return q.xyz / q.w; }
`;
const SOLID = `
void main(){
  if (uGon < .5) { genMain(); return; }
  vec3 p = gnW(), n = abs(normalize(cross(dFdx(p), dFdy(p)))); float cd = length(p - cameraPosition), d = length(p.xz - uGo.xz);
  if (length(p - uGo) < uGkeep) { genMain(); return; }
  float band = uGb.x + d * uGb.y, c = uGcell * (cd < 45. ? 1. : cd < 110. ? 2. : cd < 260. ? 4. : 8.), hc = gnH(floor(p / (c * 2.) + .01));
  float a = (uGr - d - p.y * uGy) / band - hc * .55; if (a < 0.) discard;
  vec3 g = abs(fract(p / c + .013) - .5); g = step(.5 - clamp(cd * .0016 / c, .035, .2), g) * step(n, vec3(.7)); float line = max(g.x, max(g.y, g.z));
  if (a < 1. && line < .5 && gnH(floor(p / c * 2. + .01) + 7.) > a * a * 1.1) discard;
  genMain();
  float lum = dot(gl_FragColor.rgb, vec3(.3, .59, .11)), s = smoothstep(.75, 1.7, a);
  vec3 h = uGcol * (.22 + .55 * lum) + (uGcol * .8 + .2) * line * (1. - .5 * s) + vec3(1.) * smoothstep(.22, 0., a) * .8;
  gl_FragColor.rgb = mix(h, gl_FragColor.rgb + uGcol * line * .5 * (1. - s), s);
}`;
// el suelo no desaparece: solo enseña el frente de la onda y la rejilla que deja detrás
const GROUND = `
void main(){
  genMain(); if (uGon < .5) return;
  vec3 p = gnW(); float d = length(p.xz - uGo.xz), band = uGb.x + d * uGb.y, a = (uGr - d) / band, cd = length(p - cameraPosition), c = cd < 60. ? 4. : cd < 200. ? 8. : 16.;
  if (a < 0. || a > 2.5) return;
  vec2 g = step(vec2(.5 - clamp(cd * .0014 / c, .015, .12)), abs(fract(p.xz / c) - .5));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, uGcol, max(g.x, g.y) * .75 * smoothstep(2.5, .6, a)); gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.9, 1., 1.), smoothstep(.14, 0., a) * .9);
}`;

const RE = /void\s+main\s*\(\s*(?:void)?\s*\)/;
export function genMat(m, U, ground = false) {
  if (m.userData.gen || m.isRawShaderMaterial) return m;
  const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey, tag = 'gen' + (ground ? 'g' : '') + '|';
  const own = m.customProgramCacheKey === THREE.Material.prototype.customProgramCacheKey ? prev.toString() : null;   // la clave de serie es el texto del gancho: aquí ya no serviría
  m.onBeforeCompile = function (s, r) {
    prev.call(m, s, r); Object.assign(s.uniforms, VIEW, U);
    s.fragmentShader = s.fragmentShader.replace(RE, HEAD + 'void genMain()') + (ground ? GROUND : SOLID);
  };
  m.customProgramCacheKey = () => tag + (own ?? prevKey.call(m));
  m.userData = { ...m.userData, gen: true }; m.needsUpdate = true; return m;
}
// todo lo que cuelga de root. clone: copia los materiales (piezas sueltas con su propia onda); si no, se tocan los que hay
export function genAll(root, U, clone = false) {
  const done = new Map();
  root.traverse(o => {
    if (!o.material) return;
    const one = m => { if (!clone) return genMat(m, U); let c = done.get(m); if (!c) { c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; done.set(m, genMat(c, U)); } return c; };
    o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material);
  });
  return done;
}
export function genView(camera, target) {   // justo antes de pintar
  camera.updateMatrixWorld(); VIEW.uGinv.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert();
  VIEW.uGres.value.set(target.width, target.height);
}
