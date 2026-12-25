// Drift Flip · muros del límite: invisibles salvo cerca del coche, donde aparece una rejilla holográfica de vóxeles.
import * as THREE from 'three';
import { NORTH_LIMIT } from './city-grid.js';
import { WORLD } from '../game/constants.js';
import { LIVE } from '../game/state.js';

export function createBorderWall({ scene }) {
  // muros del límite: invisibles salvo cerca del coche, donde aparece una rejilla holográfica de vóxeles (cian, rosa al chocar)
  const BWALL = (() => {
    const u = { uCar: { value: new THREE.Vector3() }, uT: { value: 0 }, uHit: { value: 0 } };
    const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
      vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform vec3 uCar; uniform float uT, uHit; varying vec3 vW;
      float hs(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){
        float d = distance(vW, uCar), a = 1. - smoothstep(5., 34. + uHit * 20., d); if (a <= 0.) discard;
        vec2 uv = vec2(vW.x + vW.z, vW.y) / 2.; vec2 c = floor(uv), f = fract(uv);
        float e = step(.88, max(f.x, f.y)), fill = step(hs(c + floor(uT * 5.)), a * .7) * .3, scan = step(.92, fract(vW.y * .08 - uT * .6)) * .35;
        float k = smoothstep(14., 4., d), al = a * (e * .85 + fill + scan) + uHit * a * .4;
        gl_FragColor = vec4(mix(vec3(.54, .85, .94), vec3(.85, .23, .29), max(k * .6, uHit)), clamp(al, 0., .9)); }` });
    const g = new THREE.Group(), H = 260, z0 = -470, zL = NORTH_LIMIT - z0;
    for (const [w, x, z, ry] of [[zL, WORLD, (NORTH_LIMIT + z0) / 2, Math.PI / 2], [zL, -WORLD, (NORTH_LIMIT + z0) / 2, Math.PI / 2], [WORLD * 2, 0, NORTH_LIMIT, 0], [WORLD * 2, 0, z0, 0]]) {
      const o = new THREE.Mesh(new THREE.PlaneGeometry(w, H), m); o.position.set(x, H / 2 - 2, z); o.rotation.y = ry; o.renderOrder = 10; o.frustumCulled = false; g.add(o); }
    scene.add(g); LIVE.HOLO_M = m; LIVE.BWALL_G = g; return u;
  })();

  return { BWALL };
}
