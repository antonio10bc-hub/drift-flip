// Drift Flip · Lluvia en 3D: gotas que caen alrededor de la cámara (todo en la GPU, 1 llamada) y salpicaduras de píxel donde
// tocan el suelo (1 llamada). Los charcos y sus reflejos van en el post-proceso (src/render.js).
import * as THREE from 'three';

const TAU = Math.PI * 2;

export function createRain({ scene, camera, groundH, touch = false }) {
  const N = touch ? 700 : 1700, NS = touch ? 60 : 150;
  const root = new THREE.Group(); root.userData.dyn = true; root.userData.noMini = true; root.visible = false; scene.add(root);

  // ---------- gotas ----------
  const quad = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry();
  g.index = quad.index; g.setAttribute('position', quad.attributes.position);
  const seed = new Float32Array(N * 4); for (let i = 0; i < seed.length; i++) seed[i] = (Math.sin((i + 1) * 127.1) * 43758.5453 % 1 + 1) % 1;   // azar propio: no gasta el de la ciudad
  g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4)); g.instanceCount = 0;
  const u = { uT: { value: 0 }, uVel: { value: new THREE.Vector3() }, uDrop: { value: new THREE.Vector3(2, -26, 1) }, uOff: { value: new THREE.Vector3() }, uCol: { value: new THREE.Color(0xb8d4ea) }, uA: { value: 0 } };
  const drops = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    vertexShader: `attribute vec4 aSeed; uniform vec3 uVel, uDrop, uOff; varying float vA; varying float vY;
    const vec3 BX = vec3(46., 28., 46.);
    void main(){
      vec3 p = mod(aSeed.xyz * BX + uOff * (.85 + .3 * aSeed.w) - cameraPosition, BX) - BX * .5;   // siempre alrededor de la cámara
      vec3 w = cameraPosition + p, dir = normalize(uDrop - uVel * .45);   // con velocidad, la lluvia viene de cara
      float dist = length(p), len = mix(.55, 1.25, aSeed.w) * (1. + min(length(uVel), 60.) * .012);
      vec3 side = normalize(cross(dir, p + vec3(1e-4)));
      float wd = max(.016, dist * .0017) * mix(.8, 1.3, aSeed.w);
      w += dir * position.y * len + side * position.x * wd;
      vY = position.y + .5;
      vA = smoothstep(1.2, 4., dist) * (1. - smoothstep(13., 22., dist)) * mix(.45, 1., aSeed.w);
      gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
    }`,
    fragmentShader: `uniform vec3 uCol; uniform float uA; varying float vA, vY; void main(){ gl_FragColor = vec4(uCol, vA * uA * (.25 + .75 * vY)); }`,
  }));
  drops.frustumCulled = false; drops.renderOrder = 6; root.add(drops);

  // ---------- salpicaduras: corona de píxeles que se abre donde cae la gota ----------
  const sg = new THREE.InstancedBufferGeometry(), sp = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  sg.index = sp.index; sg.setAttribute('position', sp.attributes.position); sg.setAttribute('uv', sp.attributes.uv);
  const sd = new Float32Array(NS * 4).fill(-9), sa = new THREE.InstancedBufferAttribute(sd, 4); sa.setUsage(THREE.DynamicDrawUsage);
  sg.setAttribute('aS', sa); sg.instanceCount = NS;
  const splash = new THREE.Mesh(sg, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8,
    vertexShader: `attribute vec4 aS; uniform float uT; varying float vK; varying vec2 vU;
    void main(){ vK = (uT - aS.w) / .38; vU = uv; float s = vK < 0. || vK > 1. ? 0. : .5;
      gl_Position = projectionMatrix * viewMatrix * vec4(aS.xyz + position * s, 1.); }`,
    fragmentShader: `uniform vec3 uCol; uniform float uA; varying float vK; varying vec2 vU;
    void main(){ vec2 q = (floor(vU * 9.) + .5) / 9. - .5; float r = length(q) * 2., k = vK * .9 + .08;   // aro en píxeles
      float a = step(abs(r - k), .13) * (1. - vK); if (a < .02) discard; gl_FragColor = vec4(uCol * 1.1, a * min(1., uA * 1.5)); }`,
  }));
  splash.frustumCulled = false; splash.renderOrder = 3; root.add(splash);

  const last = new THREE.Vector3(), vel = new THREE.Vector3(), fwd = new THREE.Vector3(), _d = new THREE.Vector3();
  let T = 0, acc = 0, si = 0, ok = false;
  // amt: 0–1 · y: altura a la que rueda el coche (las gotas caen en la calle, el puente o la azotea donde estés)
  // q: nivel de calidad (0 completa, 1 media, 2 baja)
  function step(dt, amt, look, y = 0, q = 0) {
    root.visible = amt > .01; if (!root.visible) { ok = false; return; }
    T = (T + dt) % 3600; u.uT.value = T;
    if (ok && dt > 0) { _d.copy(camera.position).sub(last).divideScalar(dt); if (_d.length() > 120) _d.set(0, 0, 0); vel.lerp(_d, 1 - Math.exp(-dt * 6)); }
    last.copy(camera.position); ok = true;
    u.uVel.value.copy(vel);
    const gust = Math.sin(T * .37) * 1.6 + Math.sin(T * 1.13) * .7;   // rachas suaves
    u.uDrop.value.set(2.6 + gust, -27, 1.4 + gust * .4); u.uOff.value.addScaledVector(u.uDrop.value, dt);
    const n = look?.night ?? 1; u.uCol.value.setRGB(.86 - .2 * n, .93 - .14 * n, 1);
    u.uA.value = Math.min(1, amt) * (.5 - .08 * n) * (1 + (look?.flash || 0));
    g.instanceCount = Math.round(N * Math.min(1, amt * 1.05) * [1, .6, .35][q]);
    camera.getWorldDirection(fwd); const yaw = Math.atan2(fwd.x, fwd.z);
    acc = Math.min(acc + dt * NS / .38 * amt * [1, .6, .3][q], 12);
    if (acc >= 1) {
      for (; acc >= 1; acc--) {
        const a = yaw + (Math.random() - .5) * 1.7, r = 3 + Math.pow(Math.random(), .7) * 26, x = camera.position.x + Math.sin(a) * r, z = camera.position.z + Math.cos(a) * r;
        sd[si * 4] = x; sd[si * 4 + 1] = (groundH(x, z, y + 1.5) || 0) + .07; sd[si * 4 + 2] = z; sd[si * 4 + 3] = T; si = (si + 1) % NS;
      }
      sa.needsUpdate = true;
    }
  }
  return { step, root };
}
