// Drift Flip · un coche en 3D, vivo, dentro de un panel del HUD (DISENO.md §25.12): el de CHISPA en su diálogo y el del jefe en la ficha de viajar. Es el coche del juego
// con su tinta, no una foto: ralentí, ruedas que giran y un vaivén, y la carrocería y los faros se mueven con la voz. Solo se dibuja mientras se ve.
// Se pinta aparte y se lee sin esperar a la gráfica (un búfer que se recoge al fotograma siguiente): si el navegador no puede, se queda la imagen fija de debajo.
import * as THREE from 'three';
import { makeCar } from './car.js';

const YAW = Math.atan2(-5, 8), DIST = .55, SS = 2, NEAR = 4, FAR = 60;   // YAW: casi de frente, con el morro hacia el texto · DIST: encuadre · SS: se pinta al doble y se reduce, para que no salgan dientes
const calm = matchMedia('(prefers-reduced-motion: reduce)');

export function createLiveCars({ gl, part, touch }) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(23, 2, NEAR, FAR), hold = new THREE.Group(); scene.add(hold);
  { const l = new THREE.DirectionalLight(0xfff6e8, 2.2); l.position.set(-60, 120, 80); scene.add(l, new THREE.HemisphereLight(0xe6eeff, 0x5a4aa8, 1.25)); }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 4.7), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .42, depthWrite: false })); floor.rotation.x = -Math.PI / 2; floor.position.y = .01; hold.add(floor);   // su sombra
  const big = new THREE.WebGLRenderTarget(2, 2, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); big.depthTexture = new THREE.DepthTexture(2, 2);
  const out = new THREE.WebGLRenderTarget(2, 2, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
  // reduce, pone la tinta donde un canto tapa algo más lejano y el contorno, y lo da ya del derecho para el lienzo
  const ink = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending,
    uniforms: { tC: { value: big.texture }, tD: { value: big.depthTexture }, uT: { value: new THREE.Vector2() }, uR: { value: 3 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = vec2(uv.x, 1. - uv.y); gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform sampler2D tC, tD; uniform vec2 uT; uniform float uR; varying vec2 vUv;
      float dist(vec2 u){ float z = texture2D(tD, u).r; return z >= .99999 ? 1e3 : 2. * ${FAR}. * ${NEAR}. / (${FAR + NEAR}. - (z * 2. - 1.) * ${FAR - NEAR}.); }
      void main(){ vec3 c = vec3(0.); float n = 0., sh = 0., e = 0., edge = 0.;
        for (int j = 0; j < ${SS}; j++) for (int i = 0; i < ${SS}; i++) { vec2 u = vUv + (vec2(float(i), float(j)) - ${(SS - 1) / 2}) * uT; vec4 t = texture2D(tC, u); float d = dist(u);
          if (d > 900.) { sh += t.a; continue; } c += t.rgb; n++;
          vec2 o = uT * uR * .5; float l = min(dist(u + vec2(o.x, 0.)) - d, .6) + min(dist(u - vec2(o.x, 0.)) - d, .6) + min(dist(u + vec2(0., o.y)) - d, .6) + min(dist(u - vec2(0., o.y)) - d, .6); e += smoothstep(.12, .26, l); }
        float cov = n / ${SS * SS}.; if (n > 0.) { c /= n; e /= n; }
        for (int i = 0; i < 20; i++) { float a = float(i) * .31416; vec2 o = vec2(cos(a), sin(a)) * uT * uR; edge = max(edge, step(dist(vUv + o), 900.)); edge = max(edge, step(dist(vUv + o * .5), 900.)); }
        float g = dot(c, vec3(.299, .587, .114)); c = clamp(mix(vec3(g), c, 1.06), 0., 1.); c = mix(c, c * c * (3. - 2. * c), .18);
        vec3 k = vec3(.067); c = mix(c, k, e * .85); float a = max(cov, edge); sh /= ${SS * SS}.;
        gl_FragColor = a > 0. ? vec4(mix(k, c, cov), a) : vec4(0., 0., 0., sh); }` });
  const Q = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), ink); quad.frustumCulled = false; Q.add(quad);
  const box = new THREE.Box3(), mid = new THREE.Vector3(), size = new THREE.Vector3(), cc = new THREE.Color(), G = gl.getContext(); let dead = !G.fenceSync;

  // un hueco del HUD · talk(): si está hablando · los estilos, en .c3d (src/styles.css)
  function slot(talk) {
    const cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.className = 'c3d'; cv.setAttribute('aria-hidden', 'true');
    let car = null, t = 0, v = 0, hop = 1, was = false, sync = null, pbo = null, r = 1, once = false, img = null, gen = 0, g0 = 0; const c0 = new THREE.Vector3();
    const s = {
      cv, set(cfg) {   // null: lo suelta
        car?.dispose(); car = null; gen++; cv.classList.remove('on'); once = false; t = 0; if (!cfg || dead) return;
        car = makeCar(part, { cfg, persist: false }); car.car.updateMatrixWorld(true); box.setFromObject(car.car); box.getCenter(mid); box.getSize(size); c0.copy(mid); r = Math.max(size.length() * .5, 2.4);
      },
      step(dt) {
        if (!car || dead || !cv.isConnected || !cv.offsetWidth || getComputedStyle(cv).visibility === 'hidden') return;
        t += dt; const on = !!talk(); if (on && !was) hop = 0; was = on; v += ((on ? 1 : 0) - v) * Math.min(1, dt * 9); hop = Math.min(1, hop + dt * 2.6);
        if (sync) {   // ¿ya ha llegado el anterior?
          const w = G.clientWaitSync(sync, 0, 0); if (w === G.TIMEOUT_EXPIRED) return; G.deleteSync(sync); sync = null; if (w === G.WAIT_FAILED) { dead = true; cv.classList.remove('on'); return; }
          if (g0 === gen) { G.bindBuffer(G.PIXEL_PACK_BUFFER, pbo); G.getBufferSubData(G.PIXEL_PACK_BUFFER, 0, img.data); G.bindBuffer(G.PIXEL_PACK_BUFFER, null); x.putImageData(img, 0, 0); once = true; cv.classList.add('on'); }
        }
        if (calm.matches && once) return;
        const dpr = Math.min(devicePixelRatio || 1, touch ? 1.5 : 2), W = Math.round(cv.offsetWidth * dpr), H = Math.round(W / 2);
        if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; img = x.createImageData(W, H); pbo ??= G.createBuffer(); G.bindBuffer(G.PIXEL_PACK_BUFFER, pbo); G.bufferData(G.PIXEL_PACK_BUFFER, W * H * 4, G.STREAM_READ); G.bindBuffer(G.PIXEL_PACK_BUFFER, null); }
        const m = calm.matches ? 0 : 1, buzz = Math.sin(t * 47) * .006 + Math.abs(Math.sin(t * 15) * Math.sin(t * 6.1)) * .05 * v, up = Math.sin(hop * Math.PI) * .16;
        car.body.position.y = (buzz + up) * m; car.body.rotation.set((Math.sin(t * 13) * .012 * v - up * .28) * m, 0, (Math.sin(t * 2.1) * .012 + Math.sin(t * 11) * .014 * v) * m);
        car.wheels.forEach(w => { w.sp.rotation.x = t * 3.2 * m; if (w.front) w.piv.rotation.y = Math.sin(t * .9) * .3 * m; });
        car.headM.color.setHex(0xfff2b0).multiplyScalar(1 - v * .32 * (Math.sin(t * 19) > .2 ? 1 : 0) * m);
        const a = YAW + Math.sin(t * .75) * .17 * m, d = r / Math.sin(THREE.MathUtils.degToRad(11.5)) * DIST; cam.position.set(c0.x + Math.sin(a) * d, c0.y + d * .125, c0.z + Math.cos(a) * d); cam.lookAt(c0);
        const w2 = W * SS, h2 = H * SS; if (big.width !== w2 || big.height !== h2) { big.setSize(w2, h2); out.setSize(W, H); ink.uniforms.uT.value.set(1 / w2, 1 / h2); } ink.uniforms.uR.value = 2.6 * dpr * SS;
        const prev = gl.getRenderTarget(), ca = gl.getClearAlpha(); gl.getClearColor(cc); gl.setClearColor(0, 0); hold.add(car.car);
        gl.setRenderTarget(big); gl.clear(); gl.render(scene, cam); gl.setRenderTarget(out); gl.render(Q, qc);
        G.bindBuffer(G.PIXEL_PACK_BUFFER, pbo); G.readPixels(0, 0, W, H, G.RGBA, G.UNSIGNED_BYTE, 0); G.bindBuffer(G.PIXEL_PACK_BUFFER, null); sync = G.fenceSync(G.SYNC_GPU_COMMANDS_COMPLETE, 0); G.flush(); g0 = gen;
        hold.remove(car.car); gl.setRenderTarget(prev); gl.setClearColor(cc, ca);
      },
    };
    list.push(s); return s;
  }
  const list = [];
  return { slot, step(dt) { for (const s of list) s.step(dt); } };
}
