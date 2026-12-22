// Drift Flip · huellas especiales de las ruedas (taller › RUEDAS › HUELLAS): fuego, ácido, electricidad, hielo, lava, neón y arcoíris.
// Cada tramo es una instancia (de dónde a dónde va, cuándo nació y de qué es) y todo lo demás lo dibuja el sombreador a partir de su edad:
// una sola llamada de dibujo y nada que actualizar por fotograma. La goma normal sigue en particles.js.
import * as THREE from 'three';

const N = 2600;
export const TRAILS = { fuego: 1, acido: 2, rayo: 3, hielo: 4, lava: 5, neon: 6, arcoiris: 7 };
const LIFE = [0, 3.6, 7, 2.2, 7, 7, 3.2, 5];   // segundos que dura cada una

export function createTrails({ scene, isReplay, getSimT, onFx }) {
  const geo = new THREE.InstancedBufferGeometry();
  // por tramo: una tira en el suelo (z = 0) y una lámina de pie (z = 1): llama, arco, cristal o pared de luz
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0, -1, 0, 1, 1, 0, 1, 1, 1, 1, -1, 1, 1]), 3));
  geo.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
  const mk = n => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(n, a); return a; };
  const A = [mk('aA'), mk('aB'), mk('aC')];   // aA: inicio + clase · aB: final + nacimiento · aC: color + distancia recorrida
  geo.instanceCount = N;
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uNow: { value: 0 } }, fog: true,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -24,   // por delante del asfalto de los circuitos, como la sombra
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,   // color ya multiplicado: con alfa tapa, sin alfa suma luz
    vertexShader: `
      attribute vec4 aA, aB, aC; uniform float uNow;
      varying vec2 vP; varying vec3 vC; varying float vK, vG, vU, vUp, vS, vF;   // vP: a lo ancho / a lo alto (o a lo largo) en metros · vU: edad 0-1
      float life(float k){ return ${LIFE.map((l, i) => i ? `k < ${i}.5 ? ${l.toFixed(2)} : ` : '').join('')}1.; }
      void main(){
        float k = aA.w, age = uNow - aB.w, L = life(k); vec3 d = aB.xyz - aA.xyz; float len = length(d);
        gl_Position = vec4(2., 2., 2., 1.); vK = k; vC = aC.rgb; vG = age; vU = age / L; vUp = position.z; vS = 0.; vF = 0.; vP = vec2(0.);
        if (k < .5 || age < 0. || age > L || len < 1e-4) return;
        d /= len; vec3 s = normalize(vec3(d.z, 0., -d.x)); vec3 p; float dist = aC.w;
        if (position.z < .5) {
          float w = k < 1.5 ? .34 : k < 2.5 ? .46 : k < 3.5 ? .34 : k < 4.5 ? .5 : k < 5.5 ? .46 : k < 6.5 ? .2 : .36;
          p = mix(aA.xyz - d * .015, aB.xyz + d * .015, position.y) + s * position.x * w; p.y += .07; vP = vec2(position.x * w, dist + position.y * len);
        } else if (k > 5.5 && k < 6.5) {   // neón: pared de luz seguida a lo largo de la huella
          p = mix(aA.xyz, aB.xyz, position.y); float h = .75 * (1. - vU) * min(1., age * 6.); p.y += .07 + (position.x * .5 + .5) * h; vP = vec2(dist + position.y * len, position.x * .5 + .5);
        } else {   // láminas de pie, una cada cierta distancia, de cara a la cámara
          float st = k < 1.5 ? .42 : k < 3.5 ? .8 : .62; float c0 = floor(dist / st), c1 = floor((dist + len) / st);
          if (c1 <= c0 || (k > 1.5 && k < 2.5) || k > 4.5) return;
          vS = fract(sin(c1 * 12.9898 + aA.x * .37) * 43758.5453);
          vec3 m = mix(aA.xyz, aB.xyz, .5) + s * (vS - .5) * .3, c = cameraPosition - m; vec3 r = normalize(vec3(c.z, 0., -c.x) + 1e-5);
          float w = k < 1.5 ? .42 : k < 3.5 ? .42 : .2, h = k < 1.5 ? (1.15 + .7 * vS) * (1. - vU * vU) : k < 3.5 ? .55 + .5 * vS : (.3 + .5 * vS) * min(1., age * 5.) * (1. - smoothstep(.75, 1., vU));
          p = m + r * position.x * w; p.y += .05 + position.y * h; vP = vec2(position.x, position.y);
        }
        vec4 mv = viewMatrix * vec4(p, 1.); vF = -mv.z; gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float uNow; uniform float fogNear, fogFar; varying vec2 vP; varying vec3 vC; varying float vK, vG, vU, vUp, vS, vF;
      float h2(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 97.); }
      float n2(vec2 x){ vec2 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1,0)), f.x), mix(h2(i + vec2(0,1)), h2(i + vec2(1,1)), f.x), f.y); }
      vec3 hue(float h){ return clamp(abs(fract(h + vec3(0., .6667, .3333)) * 6. - 3.) - 1., 0., 1.); }
      vec3 fire(float t){ return t > .78 ? vec3(1., .96, .66) : t > .52 ? vec3(1., .74, .16) : t > .3 ? vec3(1., .42, .06) : vec3(.82, .14, .04); }
      void main(){
        vec3 c = vec3(0.); float a = 0., out1 = 1. - smoothstep(.65, 1., vU); vec2 q = floor(vP / .06) * .06 + .03;   // en cuadraditos, como el resto del juego
        if (vUp > .5) {
          if (vK < 1.5) {   // llama
            vec2 g = vec2(floor(vP.x * 5.) / 5. + .1, floor(vP.y * 9.) / 9.); float n = n2(vec2(g.x * 2.2 + vS * 40., g.y * 3. - uNow * 5. - vS * 9.));
            float w = (1. - g.y) * (.55 + .75 * n) - abs(g.x + (n - .5) * .5 * g.y); if (w < .05) discard;
            c = fire(clamp(w * 1.25 + .12 - vU * .35, 0., 1.)); a = .8;
          } else if (vK < 3.5) {   // arco eléctrico: cambia de forma doce veces por segundo
            float f = floor(uNow * 14.) + vS * 50.; if (h2(vec2(f, 3.)) > .5 * (1. - vU) + .08) discard;
            float y = floor(vP.y * 10.), x = (h2(vec2(y, f)) - .5) * 1.1 * (1. - vP.y * .4), x1 = (h2(vec2(y + 1., f)) - .5) * 1.1 * (1. - vP.y * .4); float d = abs(vP.x - mix(x, x1, fract(vP.y * 10.)));
            if (d > .30) discard; c = d < .11 ? vec3(.92, .97, 1.) : vec3(.12, .34, 1.) * (1. - d / .30); a = d < .11 ? .95 : .75 * (1. - d / .30);
          } else if (vK < 4.5) {   // cristal de hielo
            float w = 1. - vP.y; if (abs(vP.x) > w * .9) discard; c = vP.x < -.1 * w ? vec3(.93, .99, 1.) : vec3(.5, .8, .96); a = .85; c *= a;
          } else { float y = vP.y; c = mix(vC, vec3(1.), .75 * smoothstep(.86, .97, y)) * (.22 + .3 * step(.5, fract(vP.x * 2.)) * (1. - y) + .9 * smoothstep(.86, .9, y)) * out1; a = (.3 + .5 * smoothstep(.86, .9, y)) * out1; }
        } else if (vK < 1.5) {   // brasas
          float n = n2(q * vec2(9., 5.) + vec2(0., uNow * .7)), e = 1. - abs(q.x) / .34, t = e * 1.1 + n * .7 - .45 - vU * .95; float s = step(.18, e + n * .4 - .2);
          c = t > 0. ? fire(t) : vec3(.07, .05, .06) * s; a = (t > 0. ? .9 : .6 * s) * out1; c *= out1;
        } else if (vK < 2.5) {   // ácido: charco verde con borde y burbujas que revientan
          float n = n2(q * 4.5), e = 1. - abs(q.x) / .46 - n * .45; if (e < .02) discard; vec2 b = floor(q / .24); float r = fract(uNow * (.5 + h2(b)) + h2(b + 7.) * 5.), d = length(q - (b + .5) * .24);
          c = e < .14 ? vec3(.12, .34, .04) : e < .24 ? vec3(.86, 1., .3) : mix(vec3(.36, .86, .08), vec3(.56, 1., .16), step(.5, n2(q * 7. + vec2(uNow * .6, -uNow * .4))));
          if (e > .24 && h2(b + 2.) > .55 && d < r * .12) c = d > r * .12 - .045 ? vec3(.93, 1., .62) : vec3(.2, .6, .05);
          a = .9 * out1; c *= a;
        } else if (vK < 3.5) {   // electricidad: hilos que saltan sobre un rastro azul
          float f = floor(uNow * 14.), z = vP.y * 3.2, i = floor(z), u = fract(z); float d = 9.;
          for (int j = 0; j < 2; j++) { float s = float(j) * 17. + f * 3.1; d = min(d, abs(vP.x - mix(h2(vec2(i, s)) - .5, h2(vec2(i + 1., s)) - .5, u) * .5)); }
          c = d < .028 ? vec3(.95, .98, 1.) : vec3(.2, .45, 1.) * (.5 * smoothstep(.17, 0., d)); float e = 1. - abs(q.x) / .34; c += vec3(.03, .09, .42) * step(.15, e); a = d < .028 ? .95 : .62 * step(.15, e); c *= out1; a *= out1;
        } else if (vK < 4.5) {   // hielo: escarcha que crece hacia los lados y grietas claras
          float n = n2(q * 6.), e = min(1., vG * 4.) - abs(q.x) / .5 - n * .5; if (e < 0.) discard; float k = abs(n2(q * 3.1 + 5.) - .5);
          c = e < .1 ? vec3(.96, 1., 1.) : k < .04 ? vec3(.98) : mix(vec3(.55, .82, .95), vec3(.76, .93, 1.), step(.5, n)); c += step(.985, h2(floor(q / .06) + floor(uNow * 3.))) * .5; a = .82 * out1; c *= a;
        } else if (vK < 5.5) {   // lava: se enfría de los bordes al centro
          float n = n2(q * vec2(5., 3.5) + vec2(0., uNow * .25)), n3 = n2(q * 8. - uNow * .2), e = 1. - abs(q.x) / .46 - n * .3; if (e < .03) discard;
          float t = e * 1.25 + n3 * .45 - .1 - vU * 1.15; c = t > .12 ? fire(min(t, .95)) : mix(vec3(.13, .09, .1), vec3(.22, .15, .15), step(.55, n3)); a = .95 * out1; c *= a;
        } else if (vK < 6.5) { float e = 1. - abs(vP.x) / .2; c = mix(vC * .8, mix(vC, vec3(1.), .7), step(.6, e)) * out1; a = .85 * out1; }
        else {   // arcoíris: seis franjas con destellos que corren
          float b = floor((q.x / .36 * .5 + .5) * 6.); c = hue(b / 6.6); c = mix(c, vec3(1.), .12 + .5 * step(.93, h2(floor(vec2(b, vP.y * 5. - uNow * 6.))))); a = .85 * out1; c *= a;
        }
        float fg = 1. - smoothstep(fogNear, fogFar, vF); gl_FragColor = vec4(c * fg, a * fg);
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 1; scene.add(mesh);

  let I = 0, lo = Infinity, hi = -1, any = false; const last = [null, null], dist = [0, 0];
  function set(i, d) {   // d: los 12 números del tramo, o null para borrarlo
    for (let j = 0; j < 3; j++) for (let q = 0; q < 4; q++) A[j].array[i * 4 + q] = d ? d[j * 4 + q] : 0;
    if (i < lo) lo = i; if (i > hi) hi = i; if (d) any = true;
  }
  // tramo nuevo de la rueda k hasta p; rec = false: de muestra (taller), no se graba en la repetición
  function seg(k, p, kind, col, rec = true) {
    const l = last[k]; if (l && Math.hypot(p.x - l.x, p.z - l.z) < .06) return;   // casi parado: se acumula hasta que dé para un tramo
    last[k] = p.clone(); if (!l) return;
    const len = p.distanceTo(l); if (len > 3 || Math.abs(p.y - l.y) > .8) return;
    const d = [l.x, l.y, l.z, TRAILS[kind], p.x, p.y, p.z, getSimT(), col.r, col.g, col.b, dist[k]]; dist[k] = (dist[k] + len) % 840;
    set(I, d); if (rec && !isReplay()) onFx([getSimT(), 'h', I, d]); I = (I + 1) % N;
  }
  const lift = k => { last[k] = null; };   // la rueda se levanta: el siguiente tramo no se une al anterior
  function clear() { if (any) for (let i = 0; i < N; i++) set(i, null); any = false; last[0] = last[1] = null; }
  function flush(now) {
    mesh.visible = any; mat.uniforms.uNow.value = now; if (!any || hi < 0) return;   // oculta no se sube nada: lo pendiente (p. ej. un borrado) espera a que se vuelva a ver
    for (const a of A) { a.clearUpdateRanges(); if (hi - lo < N - 1) a.addUpdateRange(lo * 4, (hi - lo + 1) * 4); a.needsUpdate = true; } lo = Infinity; hi = -1;
  }
  return { seg, set, lift, clear, flush };
}

// partículas que suelta cada huella al hacerse: [color(es), subida, vida, tamaño, opciones, probabilidad por fotograma]
export const TRAIL_FX = {
  fuego: { c: [0xffe070, 0xff8a20, 0xff4a10], v: [1.5, 4], l: [.35, .7], s: [.12, .26], o: { basic: true, g: -2 }, p: .8 },
  acido: { c: [0x8aff20, 0xc8ff50, 0x4ac810], v: [1.5, 4.5], l: [.35, .6], s: [.08, .18], o: { basic: true, g: 13 }, p: .55 },
  rayo: { c: [0xffffff, 0x8ac8ff, 0x3a7aff], v: [2, 7], l: [.12, .3], s: [.05, .12], o: { basic: true, g: 18 }, p: .8 },
  hielo: { c: [0xffffff, 0xc8f0ff, 0x8ad0f0], v: [1, 3.2], l: [.4, .7], s: [.07, .16], o: { g: 9 }, p: .55 },
  lava: { c: [0xffd050, 0xff6a10, 0x3a2422], v: [2, 5.5], l: [.4, .7], s: [.1, .2], o: { basic: true, g: 16 }, p: .5 },
  neon: null, arcoiris: null,
};
