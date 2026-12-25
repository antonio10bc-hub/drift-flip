// Drift Flip · el trazo de luz de las presentaciones (duel-film.js y final-film.js): una cinta ancha con galones que corren hacia la meta y una punta blanca; se ve a través de los edificios.
import * as THREE from 'three';

export function createFilmLine(group, color) {
  const mat = new THREE.ShaderMaterial({ uniforms: { uK: { value: 0 }, uT: { value: 0 }, uC: { value: new THREE.Color(color) }, uA: { value: 1 } }, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, fog: false,
    vertexShader: 'attribute vec2 way; varying vec2 vW; void main(){ vW = way; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uK, uT, uA; uniform vec3 uC; varying vec2 vW;
      void main(){ if (vW.x > uK) discard; float v = abs(vW.y), ch = step(.6, fract(vW.x / 16. + v * .3 - uT * 1.4)), hot = smoothstep(26., 0., uK - vW.x);
        vec3 c = mix(uC, vec3(1.), max(ch * .55, hot)); gl_FragColor = vec4(mix(c, vec3(.066), step(.7, v)), uA); }` });
  const line = new THREE.Mesh(new THREE.BufferGeometry(), mat); line.renderOrder = 40; line.frustumCulled = false; group.add(line);
  return {
    mesh: line, u: mat.uniforms,
    build(P, w = 3.6) {   // P: puntos [x, y, z] cada 3 m
      const pos = [], way = [], ix = [];
      P.forEach((p, i) => { const a = P[Math.max(0, i - 2)], b = P[Math.min(P.length - 1, i + 2)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, nx = (b[2] - a[2]) / l * w, nz = -(b[0] - a[0]) / l * w; for (const m of [-1, 1]) { pos.push(p[0] + nx * m, p[1] + 1, p[2] + nz * m); way.push(i * 3, m); } if (i) { const n = i * 2; ix.push(n - 2, n - 1, n, n - 1, n + 1, n); } });
      line.geometry.dispose(); const g = line.geometry = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('way', new THREE.Float32BufferAttribute(way, 2)); g.setIndex(ix); mat.uniforms.uK.value = 0;
    },
  };
}
