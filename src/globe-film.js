// Drift Flip · EL MUNDO SE ABRE (DISENO.md §16.12): la segunda vez que se va al mundo, los circuitos se añaden uno a uno al globo. Un arco de luz sale del
// sitio anterior, cae en el nuevo con un haz y una onda, su maqueta se enciende en holograma y sale su nombre. Al final la cámara se aleja y se ven todos.
// Solo dice qué toca en cada momento y pone las luces; el globo, los sitios y la cámara son de src/selector.js.
import * as THREE from 'three';

const IN = 1.5, FLY = .42, EACH = 1.22, LAST = .6, END = 3.6;   // presentación · lo que tarda el arco · cada circuito · respiro tras el último · plano final (s)
const ease = t => t * t * (3 - 2 * t), cl = v => v < 0 ? 0 : v > 1 ? 1 : v;

// D: { globe, spots: direcciones, sites: grupos de cada sitio (y = normal), acc: color de cada sitio, R: radio del globo, cb(paso, k, n) }
export function createGlobeFilm(D) {
  const G = new THREE.Group(); D.globe.add(G); const n = D.spots.length, U = [], arcs = [];
  const add = (geo, frag, c, un = {}) => { const u = { uC: { value: new THREE.Color(c) }, uK: { value: 0 }, uA: { value: 0 }, uT: { value: 0 }, ...un }, m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 uC; uniform float uK, uA, uT; varying vec2 vU; ' + frag })); m.frustumCulled = false; m.renderOrder = 4; m.visible = false; U.push(u); return m; };
  for (let k = 1; k < n; k++) {   // arco por encima del globo: más alto cuanto más lejos
    const a = D.spots[k - 1], b = D.spots[k], w = a.angleTo(b), P = []; for (let i = 0; i <= 40; i++) { const t = i / 40, s = Math.sin(w) || 1, v = a.clone().multiplyScalar(Math.sin((1 - t) * w) / s).addScaledVector(b, Math.sin(t * w) / s); P.push(v.multiplyScalar(D.R + 1 + Math.sin(t * Math.PI) * (3 + w * 11))); }
    const m = add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 64, .2, 5), 'void main(){ if (vU.x > uK) discard; float h = smoothstep(uK - .22, uK, vU.x) * step(uK, 1.02), d = step(.35, fract(vU.x * 34. - uT * 2.5)); gl_FragColor = vec4(mix(uC, vec3(1.), h * .8), (.22 + d * .45 + h) * uA); }', D.acc[k]);
    G.add(m); arcs.push(m);
  }
  const beam = add(new THREE.CylinderGeometry(.55, .55, 60, 14, 1, true), 'void main(){ gl_FragColor = vec4(mix(uC, vec3(1.), .45), (1. - vU.y) * (.55 + .45 * step(.5, fract(vU.y * 30. + uT * 4.))) * uA); }', 0xffffff);
  const wave = add(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), 'void main(){ vec2 q = vU - .5; float r = length(q) * 2., o = smoothstep(.12, 0., abs(r - uK * .9)) + .6 * smoothstep(.05, 0., abs(r - uK * .62)), w = atan(q.y, q.x) / 6.2832; o += step(.5, fract(w * 24.)) * smoothstep(.1, 0., abs(r - uK * .78)) * .5; gl_FragColor = vec4(mix(uC, vec3(1.), .3), o * uA); }', 0xffffff);
  beam.position.y = 30; wave.position.y = 1.2; wave.scale.setScalar(13);
  let t = 0, k = 0, hit = 0, ended = false, since = 9;
  const T1 = IN + (n - 1) * EACH + LAST, api = {
    n, k: 0, seen: i => i <= hit, wide: 0, kick: 0, spin: 0, done: false,
    step(dt) {   // devuelve el sitio que tiene que quedar delante
      t += dt; since += dt; for (const u of U) u.uT.value = t;
      const s = t - IN, i = s < 0 ? 0 : Math.min(n - 1, 1 + Math.floor(s / EACH)), f = s < 0 ? 0 : s - (i - 1) * EACH;
      if (i !== k) { k = i; D.cb('fly', k, n); }
      arcs.forEach((m, j) => { const q = j + 1; m.visible = q <= k; if (m.visible) { const u = m.material.uniforms; u.uK.value = q < k ? 1.2 : cl(f / FLY) * 1.2; u.uA.value = (q < k ? .55 : 1) * cl((T1 + END - .2 - t) * 1.4); } });
      if (k > hit && f >= FLY) { hit = k; since = 0; D.sites[k].add(beam, wave); for (const m of [beam, wave]) m.material.uniforms.uC.value.setHex(D.acc[k]); D.cb('hit', k, n); }
      beam.visible = wave.visible = since < 1; if (beam.visible) { beam.material.uniforms.uA.value = (1 - ease(cl(since / .6))) * .95; beam.scale.set(1 + since * 2.2, 1, 1 + since * 2.2); wave.material.uniforms.uK.value = 1 - (1 - cl(since / .8)) ** 3; wave.material.uniforms.uA.value = (1 - cl(since / .85)) * .95; }
      if (t > T1 && !ended) { ended = true; D.cb('all', n - 1, n); }
      api.k = k; api.kick = Math.max(0, 1 - since * 2.6); api.wide = t < IN ? 1 - ease(cl(t / IN)) * .75 : ended ? .25 + ease(cl((t - T1) / 1.1)) * .75 : .25;
      api.spin = ease(cl((t - T1) / (END - .5))) * Math.PI * 2;   // al final el globo da una vuelta entera y se ven todos encendidos
      if (t > T1 + END) api.done = true; return k;
    },
    dispose() { for (const m of [...arcs, beam, wave]) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } G.removeFromParent(); },
  };
  return api;
}
