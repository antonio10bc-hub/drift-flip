// Drift Flip · LETRAS HOLOGRAMA (DRIFTFLIP en la ciudad, AEROPUERTO al norte). Cada letra es un bloque con volumen hecho de capas, con halo, rayos que
// giran por detrás, haz de luz que sale de la barra, columna al cielo que la señala de lejos, aros (uno de pie, como un giroscopio) y chispas que suben.
// Siempre mira a la cámara con un balanceo suave, así que se lee desde cualquier lado. Al cogerla (a baja de 1 a 0): salta, gira, los aros salen
// como una onda, las chispas estallan y la letra se estira en un hilo de luz hacia arriba (de ahí la recoge la palabra en pantalla, src/hud/word-fx.js).
// Todas van en una sola malla instanciada: una llamada de dibujo para las dos palabras.
import * as THREE from 'three';

const COLS = 8, CELL = 128, LAYERS = 8, FAR = 700, SIZE = 1.5, SPARKS = 12;
export const LET_UP = (SIZE - 1) * 1.9, LET_T = 1.8, LET_FLY = .66;   // cuánto se levanta para que el haz siga saliendo de la barra · lo que dura cogerla (s) · en qué punto se vuelve hilo de luz

export function makeHoloLetters(world, letters, fonts) {   // letters: [{ ch, col, x, y, z, a }]; a = 1 entera, de 1 a 0 la animación de cogerla, 0 no se dibuja; up: cuánto se dibuja por encima de su punto
  const chars = [...new Set(letters.map(l => l.ch))], rows = Math.ceil(chars.length / COLS), n = letters.length;
  // atlas: rojo = relleno de la letra, verde = letra con su contorno
  const cv = document.createElement('canvas'); cv.width = COLS * CELL; cv.height = rows * CELL;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 4;
  const draw = () => {
    const x = cv.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.fillStyle = '#000'; x.fillRect(0, 0, cv.width, cv.height); x.globalCompositeOperation = 'lighter';
    x.font = "84px 'Dela Gothic One', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 16; x.strokeStyle = x.fillStyle = '#0f0';
    chars.forEach((c, i) => { const u = (i % COLS + .5) * CELL, v = ((i / COLS | 0) + .53) * CELL; x.fillStyle = '#0f0'; x.strokeText(c, u, v); x.fillText(c, u, v); x.fillStyle = '#f00'; x.fillText(c, u, v); });
    tex.needsUpdate = true;
  };
  draw(); fonts?.then(draw);
  // piezas de una letra, de atrás hacia delante. k: 0 haz, 1 halo, 2 aro, 3 capa interior, 4 cara, 5 columna al cielo, 6 rayos, 7 chispa (z = su número), 8 aro de pie
  const pos = [], uv = [], kind = [], idx = [], quad = (p, k) => { const b = pos.length / 3; p.forEach(q => pos.push(...q)); uv.push(0, 0, 1, 0, 1, 1, 0, 1); for (let i = 0; i < 4; i++) kind.push(k); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  const face = (s, z, k) => quad([[-s, -s, z], [s, -s, z], [s, s, z], [-s, s, z]], k), ring = (s, y) => quad([[-s, y, -s], [s, y, -s], [s, y, s], [-s, y, s]], 2);
  quad([[-.5, -1.9, 0], [.5, -1.9, 0], [.5, 15, 0], [-.5, 15, 0]], 5); quad([[-.35, -1.9, 0], [.35, -1.9, 0], [1.15, -.4, 0], [-1.15, -.4, 0]], 0); face(2.5, -.5, 6); face(2.1, -.4, 1); ring(1.5, -1.05); ring(.95, -1.5); face(1.75, 0, 8);
  for (let i = 0; i < LAYERS; i++) face(1.5, -.34 + i * .68 / LAYERS, 3); face(1.5, .34, 4);
  for (let i = 0; i < SPARKS; i++) face(.075, i, 7);
  const g = new THREE.InstancedBufferGeometry(); g.instanceCount = n;
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('kind', new THREE.Float32BufferAttribute(kind, 1)); g.setIndex(idx);
  const at = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), cell = new Float32Array(n * 3), col = new Float32Array(n * 3);
  at.setUsage(THREE.DynamicDrawUsage);
  letters.forEach((l, i) => { const q = chars.indexOf(l.ch); cell.set([q % COLS, rows - 1 - (q / COLS | 0), i * 1.7], i * 3); col.set([(l.col >> 16 & 255) / 255, (l.col >> 8 & 255) / 255, (l.col & 255) / 255], i * 3); });
  g.setAttribute('at', at); g.setAttribute('cell', new THREE.InstancedBufferAttribute(cell, 3)); g.setAttribute('col', new THREE.InstancedBufferAttribute(col, 3));
  const U = { uT: { value: 0 }, uM: { value: tex }, uG: { value: new THREE.Vector2(1 / COLS, 1 / rows) } };
  const m = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,   // alfa premultiplicado: la luz suma y la tinta tapa
    vertexShader: `
attribute float kind; attribute vec4 at; attribute vec3 cell, col; uniform float uT; uniform vec2 uG;
varying vec2 vU, vC; varying vec3 vCol; varying float vK, vA, vP, vZ, vT, vD;
void main(){
  vec3 d = cameraPosition - at.xyz; float D = length(d), t = clamp(1. - at.w, 0., 1.), pick = step(.0001, t);
  float s = at.w <= 0. || D > ${FAR}. ? 0. : ${SIZE.toFixed(2)} * (1. + .9 * smoothstep(50., 320., D));
  float pop = 1. + .22 * smoothstep(0., .16, t) * (1. - .5 * smoothstep(.16, .5, t)), e = smoothstep(${LET_FLY}, 1., t), out_ = 1. - pow(1. - t, 3.);
  float face = atan(d.x, d.z), ry = face; vec3 p = position;
  if (kind < .5) p.xz *= 1. - e;                                                   // haz
  else if (kind < 1.5) p.xy *= 1. + 1.2 * out_;                                      // halo: fogonazo
  else if (kind < 2.5) { ry = 0.; p.xz *= 1. + out_ * 5.; }                          // aros del suelo: onda
  else if (kind < 4.5) { ry += sin(uT * .9 + cell.z) * .5 * (1. - pick) + smoothstep(0., ${LET_FLY}, t) * 12.5664; p *= pop; p.xz *= mix(1., .03, e); p.y = p.y * mix(1., 3.2, e) + e * 3.; }   // la letra: dos vueltas y se va en un hilo de luz
  else if (kind < 5.5) p.x *= 1. + 2.5 * t;                                          // columna
  else if (kind < 6.5) p.xy *= 1. + .8 * out_;                                       // rayos
  else if (kind < 7.5) {                                                             // chispas: suben en espiral; al cogerla, estallan
    float id = p.z, k = fract(id * .381 + uT * .32), w = id * 2.4 + uT * 1.7, r = 1.25 + .35 * sin(id * 5.) + out_ * 4.5, z = (1. - abs(k - .5) * 1.6) * (1. - t);
    vec2 q = p.xy * z * 1.6; float c0 = cos(face), n0 = sin(face);
    p = vec3(cos(w) * r + q.x * c0, k * 3.6 - 1.7 + q.y + out_ * (id * .4 - 1.2), sin(w) * r - q.x * n0); ry = 0.; }
  else { ry = uT * 1.5 + cell.z + t * 9.; p *= 1. + out_ * 1.6; }                    // aro de pie
  p *= s; float c = cos(ry), n = sin(ry);
  p = vec3(p.x * c + p.z * n, p.y, p.z * c - p.x * n);
  if (kind > .5 && kind < 4.5 && (kind < 1.5 || kind > 2.5) || kind > 5.5) p.y += sin(uT * 1.8 + cell.z) * .16 * s;   // flota (el haz y la columna no)
  vU = uv; vC = cell.xy * uG; vCol = col; vK = kind; vA = 1. - smoothstep(${FAR - 200}., ${FAR}., D); vP = cell.z; vZ = position.z; vT = t; vD = D;
  gl_Position = projectionMatrix * viewMatrix * vec4(at.xyz + p, 1.);
}`,
    fragmentShader: `
uniform float uT; uniform vec2 uG; uniform sampler2D uM; varying vec2 vU, vC; varying vec3 vCol; varying float vK, vA, vP, vZ, vT, vD;
float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
vec2 tx(vec2 u){ u = clamp(u, .02, .98); return texture2D(uM, vC + u * uG).rg; }
void main(){
  float scan = .9 + .1 * step(.5, fract(vU.y * 26. - uT * 1.4)), fl = .93 + .07 * sin(uT * 31. + vP) * sin(uT * 11.);
  vec3 c = vec3(0.); float a = 0.;
  float gone = 1. - smoothstep(.25, .95, vT), ring = 1. - smoothstep(.2, .8, vT);
  if (vK < .5) { float e = 1. - abs(vU.x - .5) * 2.; c = vCol * e * (.4 + .6 * vU.y) * (.7 + .3 * step(.5, fract(vU.y * 9. - uT * 2.))); a = e * .4; c *= gone; a *= gone; }
  else if (vK < 1.5) { float r = length(vU - .5) * 2.; float w = pow(max(0., 1. - r), 1.6), f = smoothstep(.0, .08, vT) * (1. - smoothstep(.08, .5, vT)); c = mix(vCol, vec3(1.), f * .7) * w * (.8 + f * 1.6); a = w * .5; c *= gone; a *= gone; }
  else if (vK < 2.5 || vK > 7.5) { vec2 q = vU - .5; float r = length(q) * 2., w = atan(q.y, q.x) / 6.2832;
    float o = smoothstep(.05, .02, abs(r - .92)) * step(.35, fract(w * 3. + uT * .25)), i = smoothstep(.04, .015, abs(r - .74)) * step(.5, fract(w * 12. - uT * .4));
    if (vK > 7.5) { o = smoothstep(.035, .012, abs(r - .95)) * step(.18, fract(w * 2. - uT * .5)); i = smoothstep(.07, .03, abs(r - .95)) * step(.94, fract(w * 2. - uT * .5)); }
    c = (vCol * o + vec3(1.) * i * .7); a = max(o, i); c *= ring; a *= ring; }
  else if (vK > 4.5 && vK < 5.5) { float x = abs(vU.x - .5) * 2., y = vU.y, far = smoothstep(14., 60., vD), f = max(0., 1. - x * 1.6), core = smoothstep(.28, .0, x);   // columna: de cerca casi no está, para no tapar
    float v = (1. - y) * (1. - y) * (.25 + .75 * far) * (.75 + .25 * step(.5, fract(y * 24. - uT * 1.1))) + smoothstep(0., .1, vT) * (1. - smoothstep(.3, .9, vT)) * (1. - y) * .9;
    c = (vCol * f * .55 + vec3(1.) * core * .4) * v; a = f * v * .25; c *= gone; }
  else if (vK > 5.5 && vK < 6.5) { vec2 q = vU - .5; float r = length(q) * 2., w = atan(q.y, q.x), y = pow(.5 + .5 * sin(w * 7. + uT * .7), 6.) + .6 * pow(.5 + .5 * sin(w * 5. - uT * .45 + 1.), 8.);
    float f = max(0., 1. - r) * smoothstep(.1, .45, r) * y; c = mix(vCol, vec3(1.), .25) * f * (.75 + 2. * smoothstep(0., .1, vT)); a = f * .3; c *= gone; a *= gone; }
  else if (vK > 6.5) { c = mix(vCol, vec3(1.), .55); a = 1.; }
  else {
    float row = floor(vU.y * 16.), k = floor(uT * 9.); vec2 u = vU; u.x += step(.965, h(vec2(row, k + vP))) * (h(vec2(k, row)) - .5) * .16;   // interferencia
    if (vK < 3.5) { float f = tx(u).g; a = f * .8; c = vCol * f * (.3 + .45 * smoothstep(-.4, .3, vZ)); }
    else { vec2 t = tx(u); float l = tx(u - vec2(.018, 0.)).r, r = tx(u + vec2(.018, 0.)).r, f = t.r, sw = smoothstep(.12, 0., abs(fract(uT * .22 + vP * .13) * 1.8 - .4 - (vU.y + vU.x * .3)));
      vec3 b = mix(vCol * 1.15, vec3(1.), .08 + .8 * smoothstep(.42, .72, vU.y)) * scan + sw * .7;
      c = vCol * .16 * t.g; a = .9 * t.g;                                       // contorno de tinta
      c = mix(c, b, f); a = max(a, f * .94);
      c += (vec3(1., .1, .35) * max(0., l - f) + vec3(.1, .9, 1.) * max(0., r - f)) * .9; }   // borde partido en dos colores
  }
  if (vK > 2.5 && vK < 4.5 && vT > 0.) { float w = smoothstep(.45, .8, vT); c = mix(c, vec3(1.) * a, w * .85); float g = 1. - smoothstep(.86, 1., vT); c *= g; a *= g; }   // al irse se pone blanca
  if (vT > 0. && (vK < 2.5 || vK > 4.5 && vK < 6.5)) { float nr = clamp(vD / 26., .14, 1.); c *= nr; a *= nr; }   // cogida junto a la cámara, la luz no tapa la carretera
  c *= fl * vA; a *= vA; if (a + c.r + c.g + c.b < .01) discard;
  gl_FragColor = vec4(c, a);
}`,
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.userData.dyn = mesh.userData.noMini = true; world.add(mesh);
  return { mesh, update(t) { U.uT.value = t % 1000; const A = at.array; letters.forEach((l, i) => { A[i * 4] = l.x; A[i * 4 + 1] = l.y + (l.up ?? LET_UP); A[i * 4 + 2] = l.z; A[i * 4 + 3] = l.a; }); at.needsUpdate = true; } };
}
