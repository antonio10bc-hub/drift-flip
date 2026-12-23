// Drift Flip · Hologramas de un duelo o del reto del día (DISENO.md §24): el muro que cierra el barrio, el siguiente elemento del recorrido
// (su rampa, su barra…) duplicado en grande como holograma con una columna encima, la flecha 3D que te lleva y el marcador que enseña dónde está el jefe. Todo es holograma: nada choca, y se ve a través de los edificios lo que hay que encontrar.
import * as THREE from 'three';

const OUT = .66, H = 80, YEL = 0xffd21f;   // el muro va algo por fuera de las casillas del barrio (en fracción de casilla): la calle de alrededor es tuya
const tag = o => { o.traverse(m => { m.userData.dyn = m.userData.noMini = true; m.frustumCulled = false; }); return o; };

// etiqueta que mide lo mismo de cerca que de lejos y se ve a través de todo
function label(group, w = 256, h = 160, size = .13) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.NoColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, sizeAttenuation: false, fog: false })); s.scale.set(size * w / h, size, 1); s.center.set(.5, 0); s.renderOrder = 30; s.visible = false; group.add(tag(s));
  let key = ''; return { s, draw(k, fn) { if (k === key) return; key = k; const x = cv.getContext('2d'); x.clearRect(0, 0, w, h); fn(x, w, h); tex.needsUpdate = true; } };
}
const FONT = px => px + "px 'Dela Gothic One', sans-serif";
function sign(x, w, h, txt, bg, fg) {   // chapa con pico hacia abajo
  x.font = FONT(46); const tw = Math.min(w - 12, x.measureText(txt).width + 36), a = (w - tw) / 2, b = h - 92;
  x.lineJoin = 'round'; x.lineWidth = 12; x.strokeStyle = '#111'; x.beginPath(); x.moveTo(a, b); x.lineTo(a + tw, b); x.lineTo(a + tw, b + 60); x.lineTo(w / 2 + 20, b + 60); x.lineTo(w / 2, b + 84); x.lineTo(w / 2 - 20, b + 60); x.lineTo(a, b + 60); x.closePath(); x.stroke(); x.fillStyle = bg; x.fill();
  x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, w / 2, b + 32, w - 30);
}

// D: { group, cell, pieces(), drawEmblem, surfs, rails, boxes, railAt }
export function createCourseFx(D) {
  const C = D.cell, G = new THREE.Group(); D.group.add(G);
  // ---------- el muro ----------
  const U = { uCar: { value: new THREE.Vector3() }, uT: { value: 0 }, uCol: { value: new THREE.Color() }, uUp: { value: 0 } };
  const wallM = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    vertexShader: 'attribute float along; varying vec3 vW; varying float vA; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vA = along; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform vec3 uCar, uCol; uniform float uT, uUp; varying vec3 vW; varying float vA;
      void main(){
        float h = vW.y / ${H}., top = uUp; if (h > top) discard;
        vec2 f = fract(vec2(vA, vW.y) / 5.); float px = fwidth(vA) / 5., grid = max(step(.95 - px * .5, f.x), step(.95 - fwidth(vW.y) / 10., f.y));
        float far = clamp(px * 1.6, 0., 1.); grid = mix(grid, .12, far);                                      // lejos la rejilla se funde: sin parpadeo
        float band = step(.62, fract((vA + vW.y) / 26. - uT * .22)), scan = smoothstep(.93, 1., fract(vW.y / 34. - uT * .3));
        float near = 1. - smoothstep(6., 45., distance(vW, uCar)), fade = pow(1. - clamp(h, 0., 1.), .8);
        float a = (.16 + grid * .5 + band * .09 + scan * .3) * fade + near * (.18 + grid * .4) + smoothstep(.03, 0., h) * .5 + smoothstep(.025, 0., top - h) * .6 * step(top, .99);
        vec3 c = mix(uCol, vec3(1., .12, .2), near * .8); c = mix(c, vec3(1.), grid * .35 + scan * .3);
        gl_FragColor = vec4(c, clamp(a, 0., .88)); }` });
  let wall = null, cells = null, up = 0;
  const has = (i, j) => cells.has(i + ',' + j);
  function inside(x, z, o = OUT) {   // ¿dentro del barrio, contando la calle de alrededor?
    const u = x / C, v = z / C; for (let i = Math.round(u) - 1; i <= Math.round(u) + 1; i++) for (let j = Math.round(v) - 1; j <= Math.round(v) + 1; j++) if (has(i, j) && Math.abs(u - i) <= o && Math.abs(v - j) <= o) return true;
    return false;
  }
  function build() {
    const pos = [], al = [], ix = []; let run = 0;
    const quad = (x0, z0, x1, z1) => { const n = pos.length / 3, l = Math.hypot(x1 - x0, z1 - z0) * C; for (const [x, z, a] of [[x0, z0, run], [x1, z1, run + l]]) for (const y of [-4, H]) { pos.push(x * C, y, z * C); al.push(a); } ix.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); run += l; };
    for (const c of cells) {
      const [i, j] = c.split(',').map(Number), e = (a, b, d) => has(a, b) ? (has(d[0], d[1]) ? 1 - OUT : .5) : OUT;   // hasta dónde llega el lado: esquina hacia fuera, recta o esquina hacia dentro
      for (const s of [1, -1]) {
        if (!has(i + s, j)) quad(i + s * OUT, j - e(i, j - 1, [i + s, j - 1]), i + s * OUT, j + e(i, j + 1, [i + s, j + 1]));
        if (!has(i, j + s)) quad(i - e(i - 1, j, [i - 1, j + s]), j + s * OUT, i + e(i + 1, j, [i + 1, j + s]), j + s * OUT);
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('along', new THREE.Float32BufferAttribute(al, 1)); g.setIndex(ix);
    wall = tag(new THREE.Mesh(g, wallM)); wall.renderOrder = 11; G.add(wall);
  }

  // ---------- el siguiente elemento ----------
  const holo = (color, opacity, test = true, extra) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, depthTest: test, fog: false, side: THREE.DoubleSide, ...extra });
  const HU = { uT: U.uT, uC: { value: new THREE.Color() }, uA: { value: 1 } };
  const holoM = (a, test, side = THREE.DoubleSide) => new THREE.ShaderMaterial({ uniforms: { ...HU, uK: { value: a } }, transparent: true, depthWrite: false, depthTest: test, fog: false, side,
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform vec3 uC; uniform float uT, uA, uK; varying vec3 vW;
      void main(){ vec3 n = normalize(cross(dFdx(vW), dFdy(vW))); float lit = .72 + .28 * abs(n.y), l = step(.55, fract(vW.y * 1.1 - uT * 1.2)), b = smoothstep(.86, 1., fract((vW.x + vW.z) * .05 - uT * .55));
        gl_FragColor = vec4(mix(uC * lit, vec3(1.), b * .7), clamp(smoothstep(9., 24., distance(vW, cameraPosition)) * (.62 + l * .2 + b * .3) * uK * uA, 0., .95)); }` });
  const rimM = holoM(1.300, true, THREE.BackSide), fillM = holoM(1, true), ghostM = holoM(.42, false), next = new THREE.Group(), GEO0 = new THREE.BufferGeometry();
  const rim = new THREE.Mesh(GEO0, rimM), fill = new THREE.Mesh(GEO0, fillM), ghost = new THREE.Mesh(GEO0, ghostM); ghost.renderOrder = 12; rim.renderOrder = 13; fill.renderOrder = 14;
  const colA = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 120, 12, 1, true), holo(YEL, .22)), colB = new THREE.Mesh(colA.geometry, holo(YEL, .1, false)); for (const m of [colA, colB]) { m.position.y = 60; m.renderOrder = 12; }
  next.add(ghost, rim, fill, colA, colB); next.visible = false; G.add(tag(next));

  // sólidos a base de secciones de 4 esquinas; e: cuánto se hinchan (el contorno, más que el cuerpo)
  function sweep(out, secs) {
    const t = [], q = (a, b, c, d) => t.push(a, b, c, a, c, d); for (let i = 0; i < secs.length - 1; i++) for (let k = 0; k < 4; k++) q(secs[i][k], secs[i][(k + 1) % 4], secs[i + 1][(k + 1) % 4], secs[i + 1][k]);
    const a = secs[0], b = secs.at(-1); q(a[3], a[2], a[1], a[0]); q(b[0], b[1], b[2], b[3]);
    const o = a[0]; let v = 0; for (let i = 0; i < t.length; i += 3) { const [A, B, C] = [t[i], t[i + 1], t[i + 2]].map(p => [p[0] - o[0], p[1] - o[1], p[2] - o[2]]); v += A[0] * (B[1] * C[2] - B[2] * C[1]) - A[1] * (B[0] * C[2] - B[2] * C[0]) + A[2] * (B[0] * C[1] - B[1] * C[0]); }
    for (let i = 0; i < t.length; i += 3) out.push(...t[i], ...(v < 0 ? t[i + 2] : t[i + 1]), ...(v < 0 ? t[i + 1] : t[i + 2]));   // caras siempre hacia fuera
  }
  function solidSurf(out, f, e) {   // rampa o cuarto de tubo
    const st = []; if (f.k === 'q') { for (let i = 0; i <= 10; i++) { const u = f.dm * i / 10; st.push([u, f.R - Math.sqrt(f.R * f.R - u * u)]); } st.push([f.end, f.Hc]); } else st.push([0, f.b || 0], [f.L, (f.b || 0) + f.H]);
    const h = f.w / 2 + e, n = st.length - 1; sweep(out, st.map(([u, y], i) => { u += i === 0 ? -e : i === n ? e : 0; const top = y + .1 + e, lo = f.hang ? y - .7 - e : Math.min(f.b || 0, y) - e; return [[-h, lo], [h, lo], [h, top], [-h, top]].map(([v, Y]) => [f.x + u * f.s + v * f.c, Y, f.z + u * f.c - v * f.s]); }));
  }
  function solidRail(out, r, e) {
    const w = .32 + e, n = r.segs.length; sweep(out, Array.from({ length: n + 1 }, (_, i) => { const g = r.segs[Math.min(i, n - 1)], end = i === n, k = end ? g.len + e : i ? 0 : -e, x = g.ax + g.dx * k, z = g.az + g.dz * k, y = g.ah + (end ? g.dh * g.len : 0), nx = g.dz, nz = -g.dx; return [[-w, -w], [w, -w], [w, w * .8], [-w, w * .8]].map(([v, Y]) => [x + nx * v, y + Y, z + nz * v]); }));
  }
  function solidBox(out, b, e) { const y0 = (b.y0 || 0) - e, y1 = b.h + .1 + e, x0 = b.x - b.hw - e, x1 = b.x + b.hw + e; sweep(out, [b.z - b.hd - e, b.z + b.hd + e].map(z => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]])); }
  // lo que toca hacer en ese punto: rampas, barras y plataformas de la pieza por las que pasa el recorrido (y si no hay, las que tenga la pieza)
  function parts(p, T, s) {
    const way = []; for (let k = -34; k <= 30; k += 2) { if (!T.closed && (s + k < 0 || s + k > T.L)) continue; way.push(T.P[idx(T, wrap(T, s + k))]); }
    const cell = (x, z) => Math.abs(x - p.cell[0] * C) < C * .5 && Math.abs(z - p.cell[1] * C) < C * .5;
    const S = D.surfs.filter(f => !f.dyn && !f.off && cell(f.x + f.s * f.end / 2, f.z + f.c * f.end / 2)), R = D.rails.slice(p.r0, p.r1).filter(r => r && !r.own && !r.off && r.segs?.length);
    const onS = f => way.some(q => { const dx = q[0] - f.x, dz = q[2] - f.z, u = dx * f.s + dz * f.c, v = dx * f.c - dz * f.s; return u > -2 && u < f.end + 1 && Math.abs(v) < f.w / 2 + 2; });
    const onR = r => { for (let k = 0; k <= r.len; k += 2) { const a = D.railAt(r, k); if (way.some(q => Math.hypot(q[0] - a.x, q[2] - a.z) < 5 && Math.abs(q[1] - a.h) < 6)) return true; } return false; };
    const B = D.boxes.filter(b => b.floor && !b.dyn && b.h > .3 && b.h < 14 && b.hw < 22 && b.hd < 22 && cell(b.x, b.z) && way.some(q => Math.abs(q[0] - b.x) < b.hw && Math.abs(q[2] - b.z) < b.hd && Math.abs(q[1] - b.h) < 1.500));
    const s1 = S.filter(onS), r1 = R.filter(onR); return s1.length + r1.length + B.length ? { S: s1, R: r1, B, fit: true } : { S, R, B, fit: false };
  }
  function build2(p, q, T, s) {
    const L = parts(p, T, s), mk = e => { const o = []; for (const f of L.S) solidSurf(o, f, e); for (const r of L.R) solidRail(o, r, e); for (const b of L.B) solidBox(o, b, e); if (!o.length) solidBox(o, { x: q.x, z: q.z, hw: 7, hd: 7, h: q.y + .3, y0: q.y }, e); for (let i = 0; i < o.length; i += 3) { o[i] -= q.x; o[i + 1] -= q.y; o[i + 2] -= q.z; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o, 3)); return g; };
    wipe(); rim.geometry = mk(.85); fill.geometry = ghost.geometry = mk(.45); next.position.set(q.x, q.y, q.z); next.visible = true;
  }
  const wipe = () => { for (const m of [rim, fill]) if (m.geometry !== GEO0) { m.geometry.dispose(); m.geometry = GEO0; } ghost.geometry = GEO0; next.visible = false; };
  let cur = null, clock = 0, pulse = 0;
  const idx = (T, s) => { let a = 0, b = T.s.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (T.s[m] <= s) a = m; else b = m; } return a; };
  const wrap = (T, s) => T.closed ? ((s % T.L) + T.L) % T.L : Math.max(0, Math.min(T.L, s));
  const pt = (T, s) => { const i = idx(T, wrap(T, s)), n = T.P.length, a = T.P[Math.max(0, i - 3)], b = T.P[Math.min(n - 1, i + 3)], p = T.P[i]; return { x: p[0], y: p[1], z: p[2], h: Math.atan2(b[0] - a[0], b[2] - a[2]) }; };

  // o: { T, gates, ss, s0, color, x, z }: empieza una carrera por ese recorrido
  function open(o) {
    close(); cur = { ...o, g: -1, q: o.ss.map(s => pt(o.T, s)) }; const z = o.gates[0].zone; cells = new Set(D.pieces().filter(p => p.zone === z).map(p => p.cell.join()));
    const need = (x, y) => { if (!inside(x, y, OUT - .08)) cells.add(Math.round(x / C) + ',' + Math.round(y / C)); };   // si el recorrido o tú estáis fuera, esa casilla también es barrio
    need(o.x, o.z); for (let s = o.s0; s < o.ss.at(-1); s += 3) { const p = o.T.P[idx(o.T, wrap(o.T, s))]; need(p[0], p[2]); }
    U.uCol.value.set(o.color); up = 0; build();
  }
  function close() { if (wall) { wall.geometry.dispose(); wall.removeFromParent(); wall = null; } cur = null; wipe(); }
  // en cada paso: g, el punto que toca. Devuelve false si has cruzado el muro; aim queda con el sitio al que apunta la flecha (un poco por delante, siguiendo el recorrido)
  function step(dt, S, g) {
    if (!cur) return true; clock += dt; up = Math.min(1, up + dt * 1.100); U.uUp.value = 1 - (1 - up) ** 3 + .002; U.uT.value = clock; U.uCar.value.set(S.x, S.y, S.z);
    const n = cur.q.length, q = cur.q[g], end = g === n - 1, d = Math.hypot(S.x - q.x, S.z - q.z);
    if (g !== cur.g) { cur.g = g; pulse = 1; build2(cur.gates[g], q, cur.T, cur.ss[g]); const c = end ? 0xffffff : YEL; HU.uC.value.setHex(YEL); for (const m of [colA.material, colB.material]) m.color.setHex(c); }
    pulse = Math.max(0, pulse - dt * 2.200); next.scale.setScalar(1 + pulse * pulse * .35); const near = Math.max(.3, Math.min(1, (d - 6) / 16));   // aparece en grande y encaja; al llegar se apaga (y lo pegado a la cámara, siempre): que no tape
    HU.uA.value = near * (.86 + .14 * Math.sin(clock * 5)); colA.material.opacity = .34 * near; colB.material.opacity = .16 * near;
    const T = cur.T, a = g ? cur.ss[g - 1] : cur.s0, b = cur.ss[g]; let bs = a, bd = 1e9; for (let s = a - 12; s <= b; s += 4) { const p = T.P[idx(T, wrap(T, s))], e = Math.hypot(p[0] - S.x, p[2] - S.z); if (e < bd) { bd = e; bs = s; } }
    const p = T.P[idx(T, wrap(T, Math.min(b, bs + 30)))]; api.aim = d < 30 || bs + 30 >= b ? q : { x: p[0], y: p[1], z: p[2] };
    return inside(S.x, S.z);
  }

  // ---------- dónde está el jefe ----------
  const mk = label(G, 256, 256, .13), colM = holo(0xffffff, .3), colM2 = holo(0xffffff, .1, false), cols = new THREE.Group(); for (const m of [colM, colM2]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(1.500, 1.500, 110, 12, 1, true), m); c.position.y = 55; c.renderOrder = 12; cols.add(c); } cols.visible = false; G.add(tag(cols));
  function boss(r, S, color, racing) {   // r: { x, y, z_, def } o null
    mk.s.visible = !!r; cols.visible = !!r && !racing; if (!r) return; const d = Math.hypot(r.x - S.x, r.z_ - S.z), m = d < 20 ? 0 : Math.round(d / 5) * 5;
    mk.s.position.set(r.x, r.y + 3.200 + d * .02, r.z_); mk.s.scale.setScalar(racing ? .09 : .13); cols.position.set(r.x, r.y, r.z_); colM.color.set(color); colM2.color.set(color); colM.opacity = .3 * Math.min(1, d / 40); colM2.opacity = .12 * Math.min(1, d / 40);
    mk.draw(r.def.id + color + m, (x, w, h) => { D.drawEmblem(x, r.def.id, w / 2, 84, 62, color, false); sign(x, w, h, r.def.name + (m ? ' ' + m + ' M' : ''), '#111', '#fff'); });
  }
  const api = { open, close, step, boss, inside, parts, aim: null, get on() { return !!cur; }, get cells() { return cells; }, show(on) { G.visible = on; } };
  return api;
}

// ---------- la flecha: maciza, flotando sobre el coche y paralela a él. Solo gira a los lados: nunca se inclina para señalar ----------
export function createArrow(scene) {
  const make = e => {   // punta de cuña (también con altura, para que se lea de lado) y cuerpo
    const o = [], tri = (...p) => o.push(...p.flat()), quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); }, z0 = -2.300 - e, zn = 0 - e, z1 = 2.700 + e * 2.200, w = .46 + e, h = .09 + e, W = 1.450 + e * 2, H = .09 + e;
    const box = (x, y, a, b) => { const p = (i, j, z) => [i * x, j * y, z]; quad(p(-1, 1, a), p(-1, 1, b), p(1, 1, b), p(1, 1, a)); quad(p(-1, -1, a), p(1, -1, a), p(1, -1, b), p(-1, -1, b)); quad(p(1, -1, a), p(1, 1, a), p(1, 1, b), p(1, -1, b)); quad(p(-1, -1, a), p(-1, -1, b), p(-1, 1, b), p(-1, 1, a)); quad(p(-1, -1, a), p(-1, 1, a), p(1, 1, a), p(1, -1, a)); };
    box(w, h, z0, zn + .1); const a = [-W, H, zn], b = [W, H, zn], c = [W, -H, zn], d = [-W, -H, zn], t = .09 + e, A = [0, t, z1], B = [0, -t, z1]; tri(a, A, b); tri(d, c, B); quad(b, A, B, c); quad(a, d, B, A); quad(a, b, c, d);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o, 3)); g.computeVertexNormals(); return g;
  };
  const geo = make(0), n = geo.attributes.normal, col = new Float32Array(n.count * 3), K = [0xffe34d, 0xf2a900, 0xc97a00].map(c => new THREE.Color(c)); for (let i = 0; i < n.count; i++) K[n.getY(i) > .5 ? 0 : n.getZ(i) < -.5 ? 1 : 2].toArray(col, i * 3); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const g = new THREE.Group(), o = new THREE.Mesh(make(.09), new THREE.MeshBasicMaterial({ color: 0x111111, side: THREE.BackSide, fog: false, transparent: true })), sd = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false, transparent: true })); o.renderOrder = 20; sd.renderOrder = 21; g.add(o, sd); g.visible = false;   // por delante de los hologramas
  tag(g); scene.add(g);
  const E = new THREE.Euler(0, 0, 0, 'YXZ'), base = new THREE.Quaternion(), q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), wrap = v => Math.atan2(Math.sin(v), Math.cos(v)); let rel = null, a = 0, t = 0, px = 0, pz = 0;
  return {
    g,
    draw(dt, on, car, S, to) {   // car: el coche ya interpolado · S: su estado (cuesta bajo las ruedas) · to: { x, z }
      a += ((on ? 1 : 0) - a) * Math.min(1, dt * 9); if (a < .03) { g.visible = false; rel = null; return; } t += dt; const P = car.position, k = Math.min(1, dt * 10);
      if (to) { const w = wrap(Math.atan2(to.x - P.x, to.z - P.z) - car.rotation.y); rel = rel === null ? w : rel + wrap(w - rel) * k; }
      px += ((S.grounded ? -S.surfP || 0 : 0) - px) * k; pz += ((S.grounded ? S.surfR || 0 : 0) - pz) * k;   // paralela al suelo del coche; los trucos no la mueven
      base.setFromEuler(E.set(px, car.rotation.y, pz)); g.quaternion.copy(base).multiply(q.setFromAxisAngle(UP, rel || 0)); g.position.set(P.x, P.y + 2 + Math.sin(t * 4) * .07, P.z); g.scale.setScalar(a * .75); g.visible = true;
    },
    hide() { g.visible = false; a = 0; rel = null; },
  };
}
