// Drift Flip · barras: tubos, franjas negras y tramos de nitro en mallas instanciadas (compatibles con destrucción masiva).
import * as THREE from 'three';
import { onRoad } from './city-grid.js';
import { RAIL } from '../render/looks.js';
import { clamp } from '../core/math.js';
import { LIVE } from '../game/state.js';

export function createRailMeshes({ BOX, HULL, RAILM, mat, part, cityWorld, rails, taperRail, railAt, LATE }) {
  // barras: los tubos, franjas negras y tramos discontinuos de nitro azul eléctrico van en mallas instanciadas (compatibles con destrucción masiva)
  const _rE = new THREE.Euler(0, 0, 0, 'YXZ'), _rQ = new THREE.Quaternion(), _rP = new THREE.Vector3(), _rS = new THREE.Vector3();
  const BOOST_CORE_M = new THREE.MeshBasicMaterial({ color: 0x0b162a });
  const BOOST_M_A = new THREE.MeshBasicMaterial({ color: 0x00d8ff, fog: false });
  const BOOST_M_B = new THREE.MeshBasicMaterial({ color: 0x62f4ff, fog: false });
  const _bc1 = new THREE.Color(0x00b4ff), _bc2 = new THREE.Color(0x7af8ff);

  function assignRailBoosts(r) {
    if (r.boosts || r.own || !r.segs.length || r.len < 8) return;
    if (r.label === '¡TIROLINA APEX!') return;   // tirolina descendente desde azotea de Apex
    let hMin = r.segs[0].ah, hMax = hMin, maxAbsDh = 0, steepIdx = -1, total3D = 0;
    for (let i = 0; i < r.segs.length; i++) {
      const g = r.segs[i], h1 = g.ah + g.dh * g.len, ad = Math.abs(g.dh);
      hMin = Math.min(hMin, g.ah, h1); hMax = Math.max(hMax, g.ah, h1);
      total3D += g.len * Math.hypot(1, g.dh);
      if (ad > maxAbsDh) { maxAbsDh = ad; steepIdx = i; }
    }
    const spanH = hMax - hMin;
    // 1. Grandes ascensos verticales (Sky-Rails, Galería Hongyadong, subidas a la Barra Infinita): 2 tramos discontinuos azul eléctrico
    if (r.label === '¡ASCENSO SKYLINE!' || r.label === '¡GALERÍA HONGYADONG!' || r.link) {
      r.boosts = [{ a: r.len * .10, b: r.len * .38 }, { a: r.len * .55, b: r.len * .82 }];
      return;
    }
    // 2. Caída Skyline: 1 tramo en la parte baja-media para poder subirla en sentido inverso o rematar la caída
    if (r.label === '¡CAÍDA SKYLINE!') {
      r.boosts = [{ a: r.len * .58, b: r.len * .84 }];
      return;
    }
    // 3. Cualquier barra con pendiente vertical / ascendente apreciable (|dh| >= 0.28 y desnivel >= 4.0 m)
    if (spanH >= 4.0 && maxAbsDh >= .28 && steepIdx >= 0) {
      const sg = r.segs[steepIdx];
      const center = sg.s0 + sg.len * .5;
      const target3D = clamp(total3D * .32, 7.2, 16.5);
      const halfS = clamp((target3D / Math.hypot(1, sg.dh)) * .5, 2.2, r.len * .34);
      const a = clamp(center - halfS, r.len * .06, Math.max(r.len * .06, r.len * .94 - halfS * 2));
      const b = clamp(a + halfS * 2, a + 2.4, r.len * .94);
      r.boosts = [{ a, b }];
      return;
    }
    // 4. Pocos tramos extra en barras largas planas (anillo del monorraíl + ~1 de cada 6 barras largas de >= 42 m)
    if (r.closed && r.len > 400) {
      r.boosts = [.15, .48, .82].map(f => ({ a: r.len * f, b: r.len * f + 15 }));
      return;
    }
    if (!r.closed && r.len >= 42) {
      const g0 = r.segs[0];
      const h = Math.abs(Math.round(g0.ax * 13.7 + g0.az * 29.3 + r.len * 7.1)) % 6;
      if (h === 0) {
        const mid = r.len * .5, half = clamp(r.len * .13, 5.5, 7.5);
        r.boosts = [{ a: mid - half, b: mid + half }];
      }
    }
  }

  function buildRails() {   // se construyen al final para que los postes bajen hasta el suelo real
    const tubes = [], bands = [], boostCores = [], dashA = [], dashB = [];
    for (const r of rails) {
      taperRail(r);
      if (r.own) continue;   // la barra infinita y las del jefe se dibujan aparte
      assignRailBoosts(r);
      const inBoost = s => !!(r.boosts && r.boosts.some(b => s >= b.a && s <= b.b));
      r.vis = [];
      for (const g of r.segs) {
        const L = g.len * Math.sqrt(1 + g.dh * g.dh), n = Math.max(1, Math.ceil(L / 3));
        _rQ.setFromEuler(_rE.set(-Math.atan(g.dh), Math.atan2(g.dx, g.dz), 0));
        for (let k = 0; k < n; k++) {
          const sA = g.s0 + k / n * g.len, sB = g.s0 + (k + 1) / n * g.len, sMid = (sA + sB) * .5;
          const t = (k + .5) / n * g.len, len = L / n + (k === 0 || k === n - 1 ? .06 : .01);
          const isB = inBoost(sMid);
          const th = isB ? .20 : .26;
          const m = new THREE.Matrix4().compose(_rP.set(g.ax + g.dx * t, g.ah + g.dh * t, g.az + g.dz * t), _rQ, _rS.set(th, th, len));
          if (isB) {
            const e = { m, i: boostCores.length, s0: sA, s1: sB, len, q: _rQ.toArray(), x: _rP.x, y: _rP.y, z: _rP.z, core: true };
            boostCores.push(e); r.vis.push(e);
          } else {
            const e = { m, i: tubes.length, s0: sA, s1: sB, len, q: _rQ.toArray(), x: _rP.x, y: _rP.y, z: _rP.z };
            tubes.push(e); r.vis.push(e);
          }
        }
      }
      // Líneas discontinuas azul eléctrico sobre cada tramo nitro (espaciado uniforme en 3D incluso en subidas casi verticales)
      if (r.boosts) {
        const step3D = 1.48, dashLen = .90;
        for (const bz of r.boosts) {
          let s = bz.a, di = 0;
          while (s <= bz.b) {
            const p = railAt(r, s);
            const slopeK = Math.hypot(1, p.dh);
            const ds = step3D / slopeK;
            const sC = s + ds * .42;
            if (sC > bz.b) break;
            const pc = railAt(r, sC);
            _rQ.setFromEuler(_rE.set(-Math.atan(pc.dh), Math.atan2(pc.dx, pc.dz), 0));
            const m = new THREE.Matrix4().compose(_rP.set(pc.x, pc.h + .01, pc.z), _rQ, _rS.set(.35, .35, dashLen));
            const list = (di & 1) ? dashB : dashA;
            const e = { m, i: list.length, s0: Math.max(bz.a, sC - dashLen * .5 / slopeK), s1: Math.min(bz.b, sC + dashLen * .5 / slopeK), dash: (di & 1) ? 2 : 1 };
            list.push(e); r.vis.push(e);
            s += ds; di++;
          }
        }
      }
      for (let s = .3; s < r.len; s += 4) {
        const p = railAt(r, s), gh = LATE.groundH(p.x, p.z, p.h), ph = p.h - gh;
        const hd = r.hub ? Math.hypot(p.x - r.hub.x, p.z - r.hub.z) : 1e9;
        if (hd < r.hub?.r) {   // barra pegada a una torre: ménsula horizontal hasta la fachada (los postes al suelo harían una jaula que tapa la barra)
          const L = hd - r.hub.hw, br = new THREE.Group(); br.position.set(p.x, p.h - .25, p.z); br.rotation.y = Math.atan2(r.hub.x - p.x, r.hub.z - p.z); LIVE.world.add(br);
          part(br, .2, .2, L, 0x4a4a56, 0, 0, L / 2);
        } else if (ph > .15 && !r.np && !(r.hub && (Math.round((s - .3) / 4) % 3 || hd < r.hub.r + 6)) && !(LIVE.world === cityWorld && onRoad(p.x, p.z))) part(LIVE.world, .16, ph, .16, 0x4a4a56, p.x, gh + ph / 2, p.z);
        if (inBoost(s + 2)) continue;   // en tramos de nitro azul eléctrico no tapamos las rayas con franjas negras
        _rQ.setFromEuler(_rE.set(-Math.atan(p.dh), Math.atan2(p.dx, p.dz), 0)); _rP.set(0, 0, 2).applyQuaternion(_rQ).add(_rS.set(p.x, p.h + .01, p.z));   // franjas negras de aviso
        const e = { m: new THREE.Matrix4().compose(_rP, _rQ, _rS.set(.31, .31, .5)), i: bands.length, s0: s + 1.75, s1: s + 2.25, band: true }; bands.push(e); r.vis.push(e);
      }
    }
    if (!tubes.length && !boostCores.length) return;
    const mk = (list, m, grow = 0) => { const o = new THREE.InstancedMesh(BOX, m, list.length); const M = new THREE.Matrix4(), q = new THREE.Quaternion(), pp = new THREE.Vector3(), sc = new THREE.Vector3(); list.forEach((e, i) => { if (grow) { e.m.decompose(pp, q, sc); sc.addScalar(grow); M.compose(pp, q, sc); o.setMatrixAt(i, M); } else o.setMatrixAt(i, e.m); }); o.computeBoundingSphere(); LIVE.world.add(o); return o; };
    const set = {
      tube: tubes.length ? mk(tubes, RAILM) : null,
      hull: tubes.length ? mk(tubes, HULL, .09) : null,
      band: bands.length ? mk(bands, mat(0x2a2a36)) : null,
      core: boostCores.length ? mk(boostCores, BOOST_CORE_M) : null,
      coreHull: boostCores.length ? mk(boostCores, HULL, .08) : null,
      dashA: dashA.length ? mk(dashA, BOOST_M_A) : null,
      dashB: dashB.length ? mk(dashB, BOOST_M_B) : null,
    };
    for (const r of rails) if (r.vis) r.visSet = set;
  }
  // barra rota (destrucción masiva): esconde o repone los tramos de [a, b]
  const _Z = new THREE.Matrix4().makeScale(0, 0, 0), _Mh = new THREE.Matrix4(), _hq = new THREE.Quaternion(), _hp = new THREE.Vector3(), _hs = new THREE.Vector3();
  function railShow(r, a, b, on) {
    const S2 = r.visSet, out = []; if (!S2) return out;
    let dirtyT = false, dirtyC = false, dirtyA = false, dirtyB = false;
    for (const e of r.vis) {
      if (e.s1 < a || e.s0 > b) continue;
      if (e.band) { if (S2.band) { S2.band.setMatrixAt(e.i, on ? e.m : _Z); S2.band.instanceMatrix.needsUpdate = true; } continue; }
      if (e.dash === 1) { if (S2.dashA) { S2.dashA.setMatrixAt(e.i, on ? e.m : _Z); dirtyA = true; } continue; }
      if (e.dash === 2) { if (S2.dashB) { S2.dashB.setMatrixAt(e.i, on ? e.m : _Z); dirtyB = true; } continue; }
      if (e.core) {
        if (S2.core) { S2.core.setMatrixAt(e.i, on ? e.m : _Z); dirtyC = true; }
        if (S2.coreHull) { if (on) { e.m.decompose(_hp, _hq, _hs); _hs.addScalar(.08); _Mh.compose(_hp, _hq, _hs); } S2.coreHull.setMatrixAt(e.i, on ? _Mh : _Z); }
        out.push({ w: .26, h: .26, d: e.len, c: 0x00d8ff, x: e.x, y: e.y, z: e.z, q: e.q });
        continue;
      }
      if (S2.tube) { S2.tube.setMatrixAt(e.i, on ? e.m : _Z); dirtyT = true; }
      if (S2.hull) { if (on) { e.m.decompose(_hp, _hq, _hs); _hs.addScalar(.09); _Mh.compose(_hp, _hq, _hs); } S2.hull.setMatrixAt(e.i, on ? _Mh : _Z); }
      out.push({ w: .26, h: .26, d: e.len, c: RAIL, x: e.x, y: e.y, z: e.z, q: e.q });
    }
    if (dirtyT) { if (S2.tube) S2.tube.instanceMatrix.needsUpdate = true; if (S2.hull) S2.hull.instanceMatrix.needsUpdate = true; }
    if (dirtyC) { if (S2.core) S2.core.instanceMatrix.needsUpdate = true; if (S2.coreHull) S2.coreHull.instanceMatrix.needsUpdate = true; }
    if (dirtyA && S2.dashA) S2.dashA.instanceMatrix.needsUpdate = true;
    if (dirtyB && S2.dashB) S2.dashB.instanceMatrix.needsUpdate = true;
    return out;
  }

  return { BOOST_M_A, BOOST_M_B, _bc1, _bc2, buildRails, railShow };
}
