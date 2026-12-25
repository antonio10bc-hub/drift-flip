// Drift Flip · portal del taller (DISENO.md §17.11): lo que quede entre la cámara y el coche se abre en un hueco redondo con el borde de holograma.
// La escena se dibuja otra vez sin lo que hay delante (el plano cercano pasa a ser uno inclinado que corta justo antes del coche) y solo se copia
// dentro del hueco, y encima, el coche. Vale para cualquier material y no toca ninguno. Solo cuesta cuando algo tapa: se pregunta a la tarjeta gráfica.
import * as THREE from 'three';
import { depthTex } from './floor.js';
import { clamp } from '../core/math.js';

const R = 3.7, CUT = 2.7, LEAN = 1, FLOOR = .3;   // radio del hueco (m) · a cuántos m del centro del coche corta · inclinación del corte (deja el suelo) · alto que no se corta

export function createPortal({ gl, scene, camera, target, car }) {
  const T = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, stencilBuffer: true }); T.depthTexture = depthTex();
  const U = { tC: { value: T.texture }, tD: { value: T.depthTexture }, uInv: { value: new THREE.Matrix4() }, uVP: { value: new THREE.Matrix4() }, uInvB: { value: new THREE.Matrix4() },
    uN: { value: new THREE.Vector4() }, uY: { value: 0 }, uC: { value: new THREE.Vector4() }, uT: { value: 0 }, uK: { value: 0 } };   // uC: centro en pantalla, radio y proporción
  const mk = (frag, o) => new THREE.ShaderMaterial({ uniforms: U, depthTest: true, depthWrite: false, fog: false, toneMapped: false,
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform sampler2D tC, tD; uniform mat4 uInv, uVP, uInvB; uniform vec4 uN, uC; uniform float uY, uT, uK; varying vec2 vU;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    float zAt(vec3 p){ vec4 q = uVP * vec4(p, 1.); return clamp(q.z / q.w * .5 + .5, 0., .99999); }
    // profundidad a la que el rayo de este píxel sale de lo que se corta: todo lo pintado más cerca, estorba
    float cutZ(){ vec4 a = uInv * vec4(vU * 2. - 1., -1., 1.), b = uInv * vec4(vU * 2. - 1., 1., 1.); vec3 o = a.xyz / a.w, d = b.xyz / b.w - o;
      float s = dot(uN.xyz, d), t = s > 1e-4 ? -(dot(uN.xyz, o) + uN.w) / s : 1.; if (d.y < 0.) t = min(t, (uY - o.y) / d.y); return zAt(o + d * clamp(t, 0., 1.)); }
    // distancia al borde en radios, por bloques: el hueco se abre a trozos
    float rad(){ vec2 g = vec2(uC.w, 1.) * 84., p = (floor(vU * g) + .5) / g, d = (p - uC.xy) * vec2(uC.w, 1.); return length(d) / uC.z + (h(floor(vU * g / 3.)) - .5) * .05; }
    ` + frag, ...o });
  const test = mk('void main(){ if (length((vU - uC.xy) * vec2(uC.w, 1.)) > uC.z * .55) discard; gl_FragDepth = cutZ(); gl_FragColor = vec4(0.); }', { depthFunc: THREE.GreaterDepth, colorWrite: false });
  const mark = mk('void main(){ if (rad() > uK + .5) discard; gl_FragDepth = cutZ(); gl_FragColor = vec4(0.); }', { depthFunc: THREE.GreaterDepth, colorWrite: false, stencilWrite: true, stencilRef: 2, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp });
  const inside = { stencilWrite: true, stencilRef: 2, stencilFunc: THREE.EqualStencilFunc };
  const hole = mk(`void main(){ if (rad() > uK) discard; float z = texture2D(tD, vU).r; vec4 q = uInvB * vec4(vec3(vU, z) * 2. - 1., 1.); gl_FragDepth = z >= .99999 ? 1. : zAt(q.xyz / q.w); gl_FragColor = vec4(texture2D(tC, vU).rgb, 1.); }`,
    { depthFunc: THREE.AlwaysDepth, depthWrite: true, ...inside });
  const top = mk('void main(){ float z = texture2D(tD, vU).r; if (z >= .99999 || rad() > uK) discard; gl_FragDepth = z; gl_FragColor = vec4(texture2D(tC, vU).rgb, 1.); }', { depthFunc: THREE.AlwaysDepth, depthWrite: true });
  // el borde: canto encendido, dos anillos que salen hacia fuera y rejilla que se apaga sobre lo que se ha abierto
  const edge = mk(`void main(){ float r = rad() - uK, a = 0.; vec3 cy = vec3(.21, .85, 1.), c = cy; vec2 g = vec2(uC.w, 1.) * 84.;
      if (r < -.05) { float i = smoothstep(-.2, -.05, r) * .22 * step(.5, fract(vU.y * 84. - uT * 3.)); if (i < .02) discard; gl_FragDepth = 0.; gl_FragColor = vec4(cy, i); return; }
      float rim = step(abs(r), .035), out_ = smoothstep(.42, 0., r) * step(0., r), ring = step(abs(fract(r * 5. - uT * .9) - .5), .07) * out_;
      vec2 f = abs(fract(floor(vU * g) / 7.) - .5); float grid = step(.42, max(f.x, f.y)) * out_, on = step(h(floor(vU * g / 3.) + floor(uT * 9.)), .93);
      c = mix(cy, vec3(1.), rim * .75); a = max(rim, max(ring * .8, grid * .5) + out_ * .28) * on; if (a < .02) discard; gl_FragDepth = 0.; gl_FragColor = vec4(c, a); }`,
    { depthFunc: THREE.AlwaysDepth, transparent: true, ...inside });
  const Q = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), test); quad.frustumCulled = false; Q.add(quad);
  const draw = m => { quad.material = m; gl.render(Q, qc); };
  for (const m of [test, mark, hole, top, edge]) { quad.material = m; gl.compile(Q, qc); }

  const X = gl.getContext(), query = X.createQuery(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _p = new THREE.Plane(), _q = new THREE.Vector4(), _v = new THREE.Vector4(), P0 = new THREE.Matrix4(), I0 = new THREE.Matrix4();
  let on = false, big = 0, asked = false, hits = 0, free = 0, want = false, k = 0, then = 0;
  // el plano cercano pasa a ser el corte (Lengyel, «Oblique View Frustum Depth Projection and Clipping»)
  function oblique() {
    _p.normal.set(U.uN.value.x, U.uN.value.y, U.uN.value.z); _p.constant = U.uN.value.w; const l = _p.normal.length(); _p.normal.divideScalar(l); _p.constant /= l; _p.applyMatrix4(camera.matrixWorldInverse);
    const e = camera.projectionMatrix.elements; _v.set(_p.normal.x, _p.normal.y, _p.normal.z, _p.constant);
    _q.set((Math.sign(_v.x) + e[8]) / e[0], (Math.sign(_v.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); _v.multiplyScalar(2 / _v.dot(_q));
    e[2] = _v.x; e[6] = _v.y; e[10] = _v.z + 1; e[14] = _v.w; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }
  // justo después de dibujar la escena en `target` y antes del acabado
  function draw3d() {
    const R_ = R * (1 + big * .85), CUT_ = CUT + big * 2;   // eligiendo proyección, el hueco crece hasta que cabe entera
    const now = performance.now() / 1000, dt = Math.min(.05, now - then); then = now;
    if (!on) { k = 0; want = false; hits = 0; return; }
    car.getWorldPosition(_c); _c.y += .5 + big * 1.8; const y0 = car.userData.floor ?? 0, cam = camera.position; _d.set(_c.x - cam.x, 0, _c.z - cam.z); const D = _d.length(); if (D < .5) return; _d.divideScalar(D);
    const far = cam.distanceTo(_c), cut = Math.min(D - .4, D - CUT_ * D / far);   // en horizontal
    U.uN.value.set(_d.x, -LEAN, _d.z, -(_d.x * cam.x + _d.z * cam.z) - cut + LEAN * _c.y); U.uY.value = y0 + FLOOR; U.uT.value = now % 1000;
    U.uVP.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); U.uInv.value.copy(U.uVP.value).invert();
    _c.project(camera); U.uC.value.set(_c.x * .5 + .5, _c.y * .5 + .5, R_ / (far * Math.tan(camera.fov * Math.PI / 360)) / 2, camera.aspect);
    const auto = gl.autoClear; gl.autoClear = false; gl.setRenderTarget(target);
    if (asked && X.getQueryParameter(query, X.QUERY_RESULT_AVAILABLE)) { asked = false; if (X.getQueryParameter(query, X.QUERY_RESULT)) { free = 0; if (++hits > 2) want = true; } else { hits = 0; if (++free > 12) want = false; } }
    if (!asked) { X.beginQuery(X.ANY_SAMPLES_PASSED, query); draw(test); X.endQuery(X.ANY_SAMPLES_PASSED); asked = true; }
    k = clamp(k + (want ? dt / .45 : -dt / .3), 0, 1);
    if (k > 0) {
      const e = 1 - (1 - k) ** 3; U.uK.value = e * (1 + .12 * Math.sin(k * Math.PI));
      if (T.width !== target.width || T.height !== target.height) T.setSize(target.width, target.height);
      draw(mark);
      P0.copy(camera.projectionMatrix); I0.copy(camera.projectionMatrixInverse); oblique(); U.uInvB.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert();
      const mw = scene.matrixWorldAutoUpdate; scene.matrixWorldAutoUpdate = false; gl.setRenderTarget(T); gl.clear(); gl.render(scene, camera);
      camera.projectionMatrix.copy(P0); camera.projectionMatrixInverse.copy(I0);
      gl.setRenderTarget(target); draw(hole);
      const hid = scene.children.filter(o => o !== car && !o.isLight && o.visible && !o.userData.holo); for (const o of hid) o.visible = false;   // el coche, solo y con sus luces: si lo que tapa está pegado a él, también se ve entero
      gl.setRenderTarget(T); gl.clear(false, true, true); gl.render(scene, camera); for (const o of hid) o.visible = true; scene.matrixWorldAutoUpdate = mw;
      gl.setRenderTarget(target); draw(top); draw(edge);
    }
    gl.autoClear = auto;
  }
  return { draw: draw3d, set(v, wide) { on = v; big = +!!wide; }, get k() { return k; }, get want() { return want; } };
}
