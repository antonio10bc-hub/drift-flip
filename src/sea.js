// Drift Flip · EL MAR (DISENO.md §17.4): el agua de la ciudad y de los circuitos, en bloques del mundo como el suelo y los edificios.
// · seaMat: oleaje en bloques que suben y bajan por escalones, con canto claro y sombra, crestas de espuma, espuma viva en orillas y cascos,
//   reguero del sol o de la luna, neones de la ciudad reflejados y plancton que brilla de noche. Todo en el sombreador: ni una llamada más.
// · shoreTex: a qué distancia queda cada punto del agua de lo que la toca (muelles, cascos, pilares): de ahí sale la espuma.
// · seaLife: una manada de delfines y una ballena, mar adentro. Solo se ven: no chocan ni dan puntos.
// Solo dibujo: dónde hay agua lo siguen diciendo LOC.water y RACE.T.water. Los reflejos de barcos y grúas van en el post-proceso (render.js).
import * as THREE from 'three';
import { FLOOR } from './floor.js';
import { boxGeo } from './boxes.js';

const C = h => ({ value: new THREE.Color(h) });
// los comparten todas las aguas; los pone game.js con la luz de cada clima
export const SEA = {
  uTime: { value: 0 }, uDeep: C(0x1f5f92), uMid: C(0x2f7eb2), uLight: C(0x52a6d4), uFoam: C(0xdaf2ff),
  uFogColor: C(0xbfe6f4), uFogNear: { value: 150 }, uFogFar: { value: 700 },
  uSunDir: { value: new THREE.Vector3(-.45, .38, .8).normalize() }, uMoonDir: { value: new THREE.Vector3(.3, .5, -.8).normalize() },
  uSunCol: C(0xfff4d0), uNight: { value: 0 }, uCityCol: C(0x40e0ff), uSkyA: C(0xbfe6f4), uSkyB: C(0x4a9ad8),
  uStorm: { value: 0 }, uRain: { value: 0 }, uFlW: FLOOR.uFlW, uFlLow: FLOOR.uFlLow,
};

const FRAG = `
  uniform float uTime, uFogNear, uFogFar, uNight, uStorm, uRain, uFlLow; uniform vec4 uFlW, uBox; uniform sampler2D uShore;
  uniform vec3 uDeep, uMid, uLight, uFoam, uFogColor, uSunDir, uMoonDir, uSunCol, uCityCol, uSkyA, uSkyB; varying vec3 vW;
  float H(vec2 p){ p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13 + p.y); }
  float V2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(H(i), H(i + vec2(1., 0.)), f.x), mix(H(i + vec2(0., 1.)), H(i + 1.), f.x), f.y); }
  // altura del agua, más o menos de -1 a 1: mar de fondo, ola cruzada y rizado
  float wave(vec2 q){
    #ifdef CALM
      return (V2(q * .7 + uTime * vec2(.35, .2)) + V2(q * 1.3 - uTime * vec2(.25, .4)) - 1.) * .75;
    #else
      float bend = V2(q * .021) * 6.;
      return sin(dot(q, vec2(.052, .148)) + bend + uTime * .95) * .42 + sin(dot(q, vec2(-.17, .21)) + bend * .6 + uTime * 1.35) * .22 + (V2(q * .3 + uTime * vec2(.22, .4)) - .5) * .95;
    #endif
  }
  float shoreD(vec2 q){
    vec2 u = (q - uBox.xy) / (uBox.zw - uBox.xy); float d = 16.;
    if (u.x > 0. && u.x < 1. && u.y > 0. && u.y < 1.) d = texture2D(uShore, u).r * 16.;
    #ifdef QUAY
      d = min(d, abs(q.y + 283.));
    #endif
    return d;
  }
  void main(){
    vec3 Vd = cameraPosition - vW; float d = length(Vd); Vd /= d;
    // el bloque crece con la distancia para que nunca mida menos que un píxel
    vec2 dx = dFdx(vW.xz), dy = dFdy(vW.xz); float a = length(dx), b = length(dy), s = exp2(ceil(log2(max(BLOCK, sqrt(max(a, b) * sqrt(a * b)) * 1.6))));
    vec2 id = floor(vW.xz / s), q = (id + .5) * s, f = fract(vW.xz / s), sg = vec2(Vd.x > 0. ? 1. : -1., Vd.z > 0. ? 1. : -1.);
    float amp = 1. + uStorm * .35, h = wave(q) * amp, hx = wave(q + vec2(sg.x * s, 0.)) * amp, hz = wave(q + vec2(0., sg.y * s)) * amp, r = H(id + 3.);
    float N6 = 6., l = floor((h * .5 + .5) * N6 + (r - .5) * .12), lx = floor((hx * .5 + .5) * N6 + (H(id + vec2(sg.x, 0.) + 3.) - .5) * .12), lz = floor((hz * .5 + .5) * N6 + (H(id + vec2(0., sg.y) + 3.) - .5) * .12);
    float hbx = floor((wave(q - vec2(sg.x * s, 0.)) * amp * .5 + .5) * N6 + (H(id - vec2(sg.x, 0.) + 3.) - .5) * .12), hbz = floor((wave(q - vec2(0., sg.y * s)) * amp * .5 + .5) * N6 + (H(id - vec2(0., sg.y) + 3.) - .5) * .12);
    float k = clamp((l + .5) / N6, 0., 1.), near = 1. - smoothstep(.12, .45, max(a, b) / s);
    vec3 col = k < .5 ? mix(uDeep, uMid, k * 2.) : mix(uMid, uLight, k * 2. - 1.);
    col *= 1. + (r - .5) * .045;
    #ifndef CALM
      float cur = V2(q * .011 + uTime * .012) * .65 + V2(q * vec2(.012, .05) + 9.) * .35;   // corrientes: grandes zonas más claras o más hondas
      col = mix(col, uDeep * .82, step(.56, cur) * .3); col = mix(col, uLight, step(cur, .36) * .16);
    #endif
    // cantos: la cara que mira a la cámara, en sombra; el borde alto de la contraria, con luz
    vec2 e = vec2(sg.x > 0. ? 1. - f.x : f.x, sg.y > 0. ? 1. - f.y : f.y), o = 1. - e;
    float side = max(step(e.x, .16) * step(lx + .5, l), step(e.y, .2) * step(lz + .5, l)), rim = max(step(o.x, .1) * step(hbx + .5, l), step(o.y, .12) * step(hbz + .5, l)) * (1. - side);
    col *= 1. - side * .24 * near; col += uLight * rim * .13 * near;

    // reflejo del cielo, y reguero de sol o luna roto en bloques
    vec3 N = normalize(vec3((h - hx) * sg.x * .16 + (r - .5) * .05, 1., (h - hz) * sg.y * .16 + (H(id + 8.) - .5) * .05)), R = reflect(-Vd, N); R.y = abs(R.y);
    float fr = pow(1. - max(dot(N, Vd), 0.), 4.);
    col = mix(col, mix(uSkyA, uSkyB, smoothstep(0., .5, R.y)), fr * .5);
    float tw = .5 + .5 * sin(uTime * (2. + r * 3.) + r * 60.), sunW = (1. - uNight) * smoothstep(.02, .14, uSunDir.y) * (1. - uStorm * .7), moonW = uNight * smoothstep(.02, .16, uMoonDir.y) * (1. - uStorm * .7);
    float sp = max(dot(R, uSunDir), 0.) + (r - .5) * .035, mp = max(dot(R, uMoonDir), 0.) + (r - .5) * .03;
    col = mix(col, mix(uSunCol, vec3(1.), .25), (step(.968, sp) * .22 + step(.988, sp + tw * .008) * .45) * sunW);
    col = mix(col, vec3(.75, .88, 1.), (step(.96, mp) * .22 + step(.984, mp + tw * .008) * .5) * moonW);
    col += vec3(1., .98, .9) * step(.988, H(id + floor(uTime * 1.6 + r * 7.) * 1.7)) * step(.45, k) * near * (.3 * sunW + .12 * moonW) * (1. - uFlLow);   // chispas

    // la ciudad de noche: columnas de neón, cada bloque donde caería su reflejo
    #ifdef QUAY
      if (uNight > .1 && R.z > .03) {
        float t = (-262. - q.y) / R.z, xh = q.x + R.x * t, yh = R.y * t, c = floor(xh / 7.), hc = H(vec2(c, 5.));
        vec3 nc = hc < .3 ? mix(vec3(.2, .88, 1.), uCityCol, .4) : hc < .55 ? vec3(1., .24, .62) : hc < .75 ? vec3(1., .74, .26) : vec3(.55, .35, 1.);
        float on = step(.35, H(vec2(c, 11.))) * step(yh, 26. + 70. * H(vec2(c, 2.))) * smoothstep(420., 250., abs(xh)) * step(.3, H(vec2(c, floor(yh / 4.))));
        col += nc * on * (.16 + .34 * fr) * smoothstep(.1, .65, uNight) * (.75 + .25 * tw);
      }
    #endif

    // espuma: en las crestas y donde el agua toca algo, en tandas que llegan y se retiran
    float n = V2(q * .55 + uTime * vec2(.1, .16)), foam = 0., sd = shoreD(q);
    #ifndef CALM
      float gust = V2(q * .025 - uTime * .03);
      foam = step(1.02 - uStorm * .28, h * .78 + gust * .62 + (n - .5) * .35) * .85;
      foam = max(foam, step(.92 - uStorm * .2, h * .6 + gust * .7) * step(.62, n) * .32);   // la estela que deja la cresta al romper
      float push = sin(uTime * .8 + V2(q * .06) * 7.) * .9;
      foam = max(foam, step(sd, .7 + push * .7 + n * 1.7) * .95);
      foam = max(foam, step(.6, sin(sd * 1.25 + uTime * 1.5 + V2(q * .12) * 5.) * .5 + .5 - (1. - n) * .28) * step(sd, 9.) * (1. - sd / 10.) * .5);
    #else
      foam = step(sd, .45 + n * .7) * .55;
    #endif
    vec3 fc = uFoam;
    #ifndef CALM
      // plancton: de noche la espuma brilla en turquesa junto a la orilla y en las crestas
      float bio = smoothstep(.55, 1., uNight) * (1. - uStorm * .6), pl = bio * max(1. - smoothstep(3., 11., sd), .35 * step(.6, V2(q * .02 + 40.)));
      fc = mix(fc, vec3(.1, .62, .8) * (.75 + .5 * n), pl * .85); foam *= 1. - pl * .3;
      col += vec3(.05, .6, .75) * pl * step(.93, H(id + 21.)) * tw * near * .8;
    #endif
    col = mix(col, fc, foam * (1. - side * .3 * near));
    if (uRain > .01) col = mix(col, uFoam, step(1. - uRain * .035, H(id + floor(uTime * 7. + r * 5.) * 3.1)) * near * .45);   // gotas
    if (uFlW.w > .01) col = mix(col, vec3(.72, .64, .46), uFlW.w * (.16 + .1 * step(.5, V2(q * vec2(.03, .11) + uTime * .03))));   // calima: polvo flotando a vetas

    gl_FragColor = vec4(mix(col, uFogColor, clamp((d - uFogNear) / max(1., uFogFar - uFogNear), 0., 1.)), 1.);
  }`;

const NONE = new THREE.DataTexture(new Uint8Array([255]), 1, 1, THREE.RedFormat); NONE.needsUpdate = true;
// calm: charcas y ríos (rizado en vez de olas) · quay: el borde del muelle de la ciudad · tint: color propio (circuitos) · offset: polygonOffset
export function seaMat({ calm = false, quay = false, tint = null, offset = 4, shore = null } = {}) {
  const u = { ...SEA, uShore: { value: NONE }, uBox: { value: new THREE.Vector4(0, 0, 1, 1) } };
  if (tint != null) for (const k of ['uDeep', 'uMid', 'uLight', 'uFoam']) u[k] = { value: new THREE.Color() };
  const m = new THREE.ShaderMaterial({
    uniforms: u, defines: { BLOCK: calm ? '.5' : '1.', ...(calm && { CALM: '' }), ...(quay && { QUAY: '' }) },
    polygonOffset: true, polygonOffsetFactor: -offset, polygonOffsetUnits: -offset * 4,
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: FRAG,
  });
  if (shore) setShore(m, shore);
  if (tint != null) {   // el color del sitio, con la luz del momento
    const T = new THREE.Color(tint), sky = new THREE.Color();
    m.userData.light = () => {
      const n = SEA.uNight.value, k = 1 - n * .45; sky.copy(SEA.uSkyA.value);
      u.uMid.value.copy(T).multiplyScalar(k); u.uDeep.value.copy(T).multiplyScalar(k * .7); u.uLight.value.copy(T).multiplyScalar(k).lerp(sky, .3); u.uFoam.value.copy(SEA.uFoam.value);
    };
  }
  return m;
}
export const setShore = (m, s) => { m.uniforms.uShore.value = s.tex; m.uniforms.uBox.value.set(...s.box); };
// la malla del agua coge la niebla que haya en la escena al dibujarse
export const seaMesh = (geo, m) => {
  const o = new THREE.Mesh(geo, m);
  o.onBeforeRender = (r, scene) => { const f = scene.fog; if (f) { SEA.uFogColor.value.copy(f.color); SEA.uFogNear.value = f.near; SEA.uFogFar.value = f.far; } m.userData.light?.(); m.uniformsNeedUpdate = true; };
  return o;
};

// distancia (0–16 m) a lo que toca el agua, en una textura de 2 m por punto. land(x, z): tierra · boxes: cajas que llegan al agua
export function shoreTex(box, land, boxes = [], step = 2) {
  const [x0, z0, x1, z1] = box, w = Math.ceil((x1 - x0) / step), h = Math.ceil((z1 - z0) / step), D = new Float32Array(w * h).fill(99);
  if (land) for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k++) if (land(x0 + (i + .5) * step, z0 + (j + .5) * step)) D[k] = 0;
  const M = 4;   // cerca de una caja, la distancia exacta; más lejos, por vecinos
  for (const b of boxes) {
    const bx = b.x, bz = b.z, i0 = Math.max(0, Math.floor((bx - b.hw - M - x0) / step)), i1 = Math.min(w - 1, Math.floor((bx + b.hw + M - x0) / step)), j0 = Math.max(0, Math.floor((bz - b.hd - M - z0) / step)), j1 = Math.min(h - 1, Math.floor((bz + b.hd + M - z0) / step));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const ex = Math.max(0, Math.abs(x0 + (i + .5) * step - bx) - b.hw), ez = Math.max(0, Math.abs(z0 + (j + .5) * step - bz) - b.hd), d = Math.hypot(ex, ez), k = j * w + i; if (d < D[k]) D[k] = d;
    }
  }
  const s = step, g = step * Math.SQRT2, at = (k, v) => { if (v < D[k]) D[k] = v; };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = j * w + i; if (i) at(k, D[k - 1] + s); if (j) { at(k, D[k - w] + s); if (i) at(k, D[k - w - 1] + g); if (i < w - 1) at(k, D[k - w + 1] + g); } }
  for (let j = h - 1; j >= 0; j--) for (let i = w - 1; i >= 0; i--) { const k = j * w + i; if (i < w - 1) at(k, D[k + 1] + s); if (j < h - 1) { at(k, D[k + w] + s); if (i < w - 1) at(k, D[k + w + 1] + g); if (i) at(k, D[k + w - 1] + g); } }
  const tex = new THREE.DataTexture(Uint8Array.from(D, v => Math.min(255, v / 16 * 255)), w, h, THREE.RedFormat);
  tex.unpackAlignment = 1; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true;
  return { tex, box: [x0, z0, x0 + w * step, z0 + h * step] };
}

// ---------- vida: delfines que saltan en fila y una ballena que sale a respirar ----------
export function seaLife({ parent, toon, at = { x: 0, z: -430 }, whale = { x: 150, z: -475 } }) {
  const G = new THREE.Group(); G.userData.dyn = G.userData.noMini = G.userData.car = true; parent.add(G);
  const mesh = L => { const m = new THREE.Mesh(boxGeo(L, true, true), toon); m.userData.dyn = m.userData.car = true; G.add(m); return m; };
  const A = 0x3f6f96, B = 0x5b8fb4, W = 0xe4eef2, K = 0x16202c;   // el morro mira a +z
  const dg = boxGeo([[.72, .7, 1.7, A, 0, 0, 0, 0], [.6, .34, 1.6, W, 0, -.28, .1, 0], [.56, .56, .7, A, 0, 0, 1.1, 0], [.26, .2, .5, B, 0, -.12, 1.62, 0], [.46, .46, .8, A, 0, .02, -1.15, 0], [.26, .28, .6, A, 0, .06, -1.75, 0],
    [1.3, .1, .45, A, 0, .08, -2.15, 0], [.12, .55, .45, A, 0, .55, -.15, 0], [.6, .08, .36, A, .55, -.2, .5, 0], [.6, .08, .36, A, -.55, -.2, .5, 0], [.6, .1, .1, K, 0, .1, 1.15, 0]], true, true);
  const pod = [0, 1, 2, 3, 4].map(i => { const m = new THREE.Mesh(dg, toon); m.userData.dyn = m.userData.car = true; m.frustumCulled = false; G.add(m); return { m, lag: i * .5 + (i % 2) * .25, off: (i % 2 ? 1 : -1) * (1.6 + i * 1.3), up: 0 }; });
  const DB = 0x2c4a68, DW = 0xc8d6dc;
  const wh = mesh([[5, 3, 9, DB, 0, 0, 1], [4.4, 1.4, 8.6, DW, 0, -1.3, 1.2], [4.2, 2.4, 3, DB, 0, -.1, 6.8], [3.6, 2.2, 3.4, DB, 0, .1, -5], [2.2, 1.5, 3.2, DB, 0, .4, -8], [.7, .9, 1.4, DB, 0, 1.8, -3.4], [.5, .3, .8, K, 0, 1.6, 5]].map(b => [...b, 0]));
  const tail = mesh([[1.3, 3.4, .8, DB, 0, 0, 0, 0], [3.4, 1, .7, DB, 1.7, 2, 0, 0], [3.4, 1, .7, DB, -1.7, 2, 0, 0], [1.4, 1, .6, DW, 3.4, 2.5, 0, 0], [1.4, 1, .6, DW, -3.4, 2.5, 0, 0]]);
  wh.frustumCulled = tail.frustumCulled = false;
  // salpicaduras y chorro: un solo lote
  const NP = 90, drops = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), NP), P = [], o = new THREE.Object3D();
  drops.frustumCulled = false; drops.userData.dyn = drops.userData.car = true; drops.count = 0; G.add(drops);
  const splash = (x, y, z, n, v, up, s) => { for (let i = 0; i < n && P.length < NP; i++) { const a = Math.random() * 6.283, q = v * (.4 + Math.random() * .6); P.push({ x, y, z, vx: Math.cos(a) * q, vy: up * (.5 + Math.random() * .5), vz: Math.sin(a) * q, s: s * (.6 + Math.random() * .8), t: 0 }); } };
  let t = 0, blow = 0, dive = false;
  const JUMP = 1.9, GAP = 3.4, CYC = JUMP + GAP, VEL = 7.5, RX = 150, RZ = 26;   // la manada da vueltas a un óvalo mar adentro
  return {
    G, pod, whale: wh,
    update(dt, now, cam, foam) {
      const on = cam.z < -40 || cam.y > 40; G.visible = on; if (!on) { P.length = 0; return; }
      t += dt; drops.material.color.copy(foam);
      for (const p of pod) {
        const T = t - p.lag + 100, u = T * VEL / RX, c = T % CYC, x = at.x + Math.cos(u) * RX, z = at.z + Math.sin(u) * RZ, tx = -Math.sin(u) * RX, tz = Math.cos(u) * RZ, l = Math.hypot(tx, tz), yaw = Math.atan2(tx, tz);
        const k = c / JUMP, air = k < 1, y = air ? -1.1 + 4 * 3.6 * k * (1 - k) : -3, px = x - tz / l * p.off, pz = z + tx / l * p.off;
        p.m.visible = air; if (air) { p.m.position.set(px, y, pz); p.m.rotation.set(-(1 - 2 * k) * .95, yaw, 0, 'YXZ'); }
        const up = air && y > .1 ? 1 : 0; if (up !== p.up) splash(px, .3, pz, up ? 6 : 10, up ? 2.4 : 3.6, up ? 3.6 : 5, .34); p.up = up;
      }
      // ballena: asoma el lomo, resopla tres veces, se hunde y enseña la cola
      const w = t % 46, d = Math.floor(t / 46) % 2 ? -1 : 1, wx = whale.x + (w - 14) * 2.2 * d - (Math.floor(t / 46) % 3) * 90, wz = whale.z, rise = Math.min(1, w / 4) * (1 - Math.min(1, Math.max(0, (w - 20) / 4)));
      wh.visible = w < 25; wh.position.set(wx, -3.6 + rise * 3.7 + Math.sin(t * .9) * .25, wz); wh.rotation.set(w > 19 ? (w - 19) * .09 : Math.sin(t * .7) * .03, d * Math.PI / 2, 0, 'YXZ');
      if (w > 4 && w < 19 && w % 5 < 1.1) { blow += dt * 26; while (blow > 1) { blow--; splash(wx + d * 5, 1.8, wz, 1, .9, 11, .55); } }
      const tw = w - 23; tail.visible = tw > 0 && tw < 5; tail.position.set(wx - d * 9, -4 + Math.sin(Math.min(1, tw / 5) * Math.PI) * 6, wz); tail.rotation.set(-.5 + tw * .28, d * Math.PI / 2, 0, 'YXZ');
      const end = tw > 4.6; if (end && !dive) splash(wx - d * 9, .4, wz, 26, 5, 7, .6); dive = end && tw < 6;
      let n = 0; for (let i = P.length; i--;) { const p = P[i]; p.t += dt; p.vy -= 11 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 0 || p.t > 3) P.splice(i, 1); }
      for (const p of P) { o.position.set(p.x, p.y, p.z); o.scale.setScalar(p.s * Math.max(.25, 1 - p.t * .5)); o.updateMatrix(); drops.setMatrixAt(n++, o.matrix); }
      drops.count = n; drops.instanceMatrix.needsUpdate = true;
    },
    // para capturas: adelanta el reloj
    seek(v) { t = v; },
  };
}
