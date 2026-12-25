// Drift Flip · EL MUNDO SE ABRE (DISENO.md §16.12): la segunda vez que se va al mundo, los circuitos se añaden uno a uno al globo. Un arco de luz sale del
// sitio anterior, cae en el nuevo con un haz, una onda de bloques holograma levanta el terreno a su paso, su maqueta se enciende en holograma y sale su nombre. Al final la cámara se aleja y se ven todos.
// Solo dice qué toca en cada momento y pone las luces; el globo, los sitios y la cámara son de src/menu/selector.js.
import * as THREE from 'three';

const IN = 1.5, FLY = .42, EACH = 1.22, LAST = .6, END = 3.6;   // presentación · lo que tarda el arco · cada circuito · respiro tras el último · plano final (s)
const ease = t => t * t * (3 - 2 * t), cl = v => v < 0 ? 0 : v > 1 ? 1 : v;

// D: { globe, spots: direcciones, sites: grupos de cada sitio (y = normal), acc: color de cada sitio, R: radio del globo, cb(paso, k, n) }
export function createGlobeFilm(D) {
  const G = new THREE.Group(); D.globe.add(G); const n = D.spots.length, U = [], arcs = [];
  const add = (geo, frag, c, un = {}) => { const u = { uC: { value: new THREE.Color(c) }, uK: { value: 0 }, uA: { value: 0 }, uT: { value: 0 }, ...un }, m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 uC; uniform float uK, uA, uT; varying vec2 vU; ' + frag })); m.frustumCulled = false; m.renderOrder = 4; m.visible = false; U.push(u); return m; };
  for (let k = 1; k < n; k++) {   // arco por encima del globo: más alto cuanto más lejos
    const a = D.spots[k - 1], b = D.spots[k], w = a.angleTo(b), P = []; for (let i = 0; i <= 40; i++) { const t = i / 40, s = Math.sin(w) || 1, v = a.clone().multiplyScalar(Math.sin((1 - t) * w) / s).addScaledVector(b, Math.sin(t * w) / s); P.push(v.multiplyScalar(D.R + 1 + Math.sin(t * Math.PI) * (3 + w * 11))); }
    const m = add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 64, .24, 4), 'void main(){ if (vU.x > uK || fract(vU.x * 34. - uT * 2.5) < .35) discard; float h = step(uK - .12, vU.x) * step(uK, 1.02); gl_FragColor = vec4(mix(uC, vec3(1.), max(h, .25)), uA); }', D.acc[k]);
    G.add(m); arcs.push(m);
  }
  // haz: columna cuadrada de rejilla, como las torres del barrio en holograma
  const beam = add(new THREE.CylinderGeometry(1, 1, 60, 4, 1, true).rotateY(Math.PI / 4), `void main(){ vec2 g = fract(vec2(vU.x * 4., vU.y * 40. + uT * 5.)); float l = max(step(.9, max(g.x, 1. - g.x)), step(.86, g.y)), s = step(.8, fract(vU.y * 5. + uT * 3.));
    if (vU.y > .12 + uA * .9) discard; gl_FragColor = vec4(mix(uC * .8, vec3(1.), max(l * .85, s * .5)), (.5 + l * .5 + s * .25) * min(1., uA * 3.)); }`, 0xffffff);
  beam.position.y = 30;
  // onda: bloques pegados a la curva del globo que saltan al pasar el frente y se deshacen a trozos detrás. Una sola llamada de dibujo; escriben profundidad, así que llevan el contorno de tinta del juego
  const Q = [], CELL = 1.05, FAR = 17; for (let x = -FAR; x <= FAR; x += CELL) for (let z = -FAR; z <= FAR; z += CELL) { const d = Math.hypot(x, z); if (d > 3.6 && d < FAR) Q.push(x, z); }
  const bg = new THREE.InstancedBufferGeometry().copy(new THREE.BoxGeometry(CELL * .94, 1, CELL * .94).translate(0, .5, 0)); bg.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(Q), 2)); bg.instanceCount = Q.length / 2;
  const wu = { uC: { value: new THREE.Color() }, uK: { value: 0 }, uA: { value: 0 }, uT: { value: 0 } }; U.push(wu);
  const wave = new THREE.Mesh(bg, new THREE.ShaderMaterial({ uniforms: wu, transparent: true, fog: false,
    vertexShader: `attribute vec2 at; uniform float uK; varying vec2 vU; varying vec3 vN; varying float vD, vR, vY, vH;
      void main(){ float r = length(at), hs = fract(sin(dot(floor(at * 3.), vec2(41.3, 289.1))) * 43758.5), d = uK * ${FAR + 5}. - r, a = r / ${D.R.toFixed(2)};
        float h = smoothstep(0., .7, d) * (.35 + 2.6 * exp(-d * .75) * (.7 + .6 * hs)); if (d < 0. || d > 5. + hs * 4.) h = 0.;
        vec3 up = vec3(at.x / r * sin(a), cos(a), at.y / r * sin(a)), tx = normalize(vec3(up.y, -up.x, 0.)), tz = cross(tx, up);
        float y = position.y > .5 ? .55 + h : -.8; vec3 p = up * (${D.R.toFixed(2)} + y) + tx * position.x + tz * position.z; p.y -= ${D.R.toFixed(2)};
        vU = uv; vN = normal; vD = d; vR = hs; vY = y; vH = h; gl_Position = h <= 0. ? vec4(2., 2., 2., 1.) : projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    fragmentShader: `uniform vec3 uC; uniform float uA, uT; varying vec2 vU; varying vec3 vN; varying float vD, vR, vY, vH;
      void main(){ vec2 e = min(vU, 1. - vU); float top = step(.5, vN.y), l = top > .5 ? step(min(e.x, e.y), .1) : max(step(e.x, .1), step(1. - vU.y, .12)), fr = step(vD, 1.3), sc = step(.5, fract(vY * 3. - uT * 2.));
        if (vR > uA * 1.6) discard;
        vec3 c = uC * (top > .5 ? .7 : abs(vN.x) > .5 ? .34 : .48) * (.85 + .15 * sc); c = mix(c, mix(uC, vec3(1.), .55), l); c = mix(c, vec3(1.), fr * .8);
        gl_FragColor = vec4(c, .56 + .44 * max(l, fr)); }` }));
  wave.frustumCulled = false; wave.renderOrder = 2; D.sites[0].add(beam, wave);
  let t = 0, k = 0, hit = 0, ended = false, since = 9;
  const T1 = IN + (n - 1) * EACH + LAST, api = {
    n, k: 0, seen: i => i <= hit, wide: 0, kick: 0, spin: 0, done: false,
    step(dt) {   // devuelve el sitio que tiene que quedar delante
      t += dt; since += dt; for (const u of U) u.uT.value = t;
      const s = t - IN, i = s < 0 ? 0 : Math.min(n - 1, 1 + Math.floor(s / EACH)), f = s < 0 ? 0 : s - (i - 1) * EACH;
      if (i !== k) { k = i; D.cb('fly', k, n); }
      arcs.forEach((m, j) => { const q = j + 1; m.visible = q <= k; if (m.visible) { const u = m.material.uniforms; u.uK.value = q < k ? 1.2 : cl(f / FLY) * 1.2; u.uA.value = (q < k ? .55 : 1) * cl((T1 + END - .2 - t) * 1.4); } });
      if (k > hit && f >= FLY) { hit = k; since = 0; D.sites[k].add(beam, wave); for (const m of [beam, wave]) m.material.uniforms.uC.value.setHex(D.acc[k]); D.cb('hit', k, n); }
      beam.visible = wave.visible = since < 1 || !hit; if (!hit) beam.material.uniforms.uA.value = -1;   // en la presentación van vacíos: así se compilan antes del primer golpe
      else if (beam.visible) { beam.material.uniforms.uA.value = 1 - ease(cl(since / .65)); beam.scale.set(1.1 - since * .8, 1, 1.1 - since * .8); wu.uK.value = 1 - (1 - cl(since / .95)) ** 1.8; wu.uA.value = cl((1 - since) * 4); }
      if (t > T1 && !ended) { ended = true; D.cb('all', n - 1, n); }
      api.k = k; api.kick = Math.max(0, 1 - since * 2.6); api.wide = t < IN ? 1 - ease(cl(t / IN)) * .75 : ended ? .25 + ease(cl((t - T1) / 1.1)) * .75 : .25;
      api.spin = ease(cl((t - T1) / (END - .5))) * Math.PI * 2;   // al final el globo da una vuelta entera y se ven todos encendidos
      if (t > T1 + END) api.done = true; return k;
    },
    dispose() { for (const m of [...arcs, beam, wave]) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } G.removeFromParent(); },
  };
  return api;
}
