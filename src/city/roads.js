// Drift Flip · calles: rayas discontinuas y carreteras asfaltadas por donde va el tráfico.
import * as THREE from 'three';
import { floorMat } from '../render/floor.js';
import { ringPath, pathAt } from './traffic.js';
import { LIVE } from '../game/state.js';

export function buildRoads({ BOX, mat, part }) {
  // rayas de calle discontinuas (evitan los pasos de cebra de cada cruce)
  const ST_CS = [-200, -120, -40, 40, 120, 200];
  const dashes = []; for (const c of ST_CS) for (let t = -268; t < 268; t += 7) {
    if (ST_CS.some(o => Math.abs(t - o) < 15.5)) continue;
    const inParkV = Math.abs(c) < 107 && Math.abs(t) < 107, inParkH = Math.abs(t) < 107 && Math.abs(c) < 107;
    const inIndV = c > 130 && t > 130, inIndH = t > 130 && c > 130;
    if (t >= -206 && !inParkV && !inIndV) dashes.push([c, t, 0]);                                     // no invadir suelos unificados (puerto, parque, polígono)
    if (!inParkH && !inIndH) dashes.push([t, c, 1]);
  }
  const dashM = new THREE.InstancedMesh(BOX, mat(0xe8dca0), dashes.length);
  { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
    dashes.forEach(([a, b, k], i) => { p.set(a, .02, b); q.setFromEuler(new THREE.Euler(0, k ? Math.PI / 2 : 0, 0)); s.set(.35, .04, 3); dashM.setMatrixAt(i, m.compose(p, q, s)); }); }
  LIVE.world.add(dashM);
  // carreteras asfaltadas por donde va el tráfico (cintas continuas sin picos en las curvas): anillo exterior e interior
  {
    const roadRibbon = (h, r, w, y, c) => {
      const P = ringPath(h, 1, r), segs = P.segs, n = segs.length;
      const pos = new Float32Array((n + 1) * 6), nor = new Float32Array((n + 1) * 6), idx = new Uint16Array(n * 6);
      for (let i = 0; i <= n; i++) {
        const a = segs[(i - 1 + n) % n], b = segs[i % n];
        const n1x = -a.dz, n1z = a.dx, n2x = -b.dz, n2z = b.dx;
        let mx = n1x + n2x, mz = n1z + n2z; const ml = Math.hypot(mx, mz) || 1; mx /= ml; mz /= ml;
        const sc = Math.min(1.5, 1 / Math.max(.5, mx * n2x + mz * n2z)) * (w / 2);
        const px = b.ax, pz = b.az, o = i * 6;
        pos[o] = px - mx * sc; pos[o + 1] = y; pos[o + 2] = pz - mz * sc;
        pos[o + 3] = px + mx * sc; pos[o + 4] = y; pos[o + 5] = pz + mz * sc;
        nor[o + 1] = nor[o + 4] = 1;
        if (i < n) { const j = i * 6, v = i * 2; idx[j] = v; idx[j + 1] = v + 1; idx[j + 2] = v + 2; idx[j + 3] = v + 1; idx[j + 4] = v + 3; idx[j + 5] = v + 2; }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      geo.setIndex(new THREE.BufferAttribute(idx, 1));
      const mesh = new THREE.Mesh(geo, floorMat(mat(c).clone())); mesh.userData.dyn = true; LIVE.world.add(mesh);
    };
    for (const [hc, R, W, two] of [[203, 13, 14, true], [113, 9, 8, false]]) {
      roadRibbon(hc, R, W + 1.4, .035, 0xb8bcc6);                                                 // bordillo/arcén continuo
      roadRibbon(hc, R, W, .052, 0x2a2c33);                                                       // asfalto continuo sin cortes en curva
      for (const k of [-1, 1]) roadRibbon(hc + k * (W / 2 - .5), R + k * (W / 2 - .5), .26, .068, 0xf4f4f0);   // bordes blancos
      if (two) { const P = ringPath(hc, 1, R); for (let s0 = 0; s0 < P.len; s0 += 6) { const q = pathAt(P, s0); part(LIVE.world, .25, .012, 3, 0xf4f4f0, q.x, .068, q.z, false).rotation.y = q.yaw; } }
    }
  }
}
