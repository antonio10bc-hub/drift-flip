// Drift Flip · Hologramas de un duelo o del reto del día (DISENO.md §24): el muro que cierra el barrio, el siguiente elemento del recorrido
// (su rampa, su barra…) duplicado en grande como holograma con una columna encima, la flecha 3D que te lleva y el marcador que enseña dónde está el jefe. Todo es holograma: nada choca, y se ve a través de los edificios lo que hay que encontrar.
import * as THREE from 'three';
import { t } from '../i18n.js';

const OUT = .66, H = 80, YEL = 0xffd21f;   // el muro va algo por fuera de las casillas del barrio (en fracción de casilla): la calle de alrededor es tuya
const tag = o => { o.traverse(m => { m.userData.dyn = m.userData.noMini = true; m.frustumCulled = false; }); return o; };

// etiqueta que mide lo mismo de cerca que de lejos y se ve a través de todo. Escribe su profundidad (AlwaysDepth: siempre pasa) para que el contorno de tinta de lo que hay detrás no se dibuje encima
export const BUB = [640, 400];   // lienzo del bocadillo: caben cuatro líneas y la chapa del nombre
export function label(group, w = 256, h = 160, size = .13) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.NoColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthFunc: THREE.AlwaysDepth, depthWrite: true, alphaTest: .5, sizeAttenuation: false, fog: false })); s.scale.set(size * w / h, size, 1); s.center.set(.5, 0); s.renderOrder = 30; s.visible = false; group.add(tag(s));
  let key = ''; return { s, draw(k, fn) { if (k === key) return; key = k; const x = cv.getContext('2d'); x.clearRect(0, 0, w, h); fn(x, w, h); tex.needsUpdate = true; } };
}
const FONT = px => px + "px 'Dela Gothic One', sans-serif";
function sign(x, w, h, txt, bg, fg) {   // chapa con pico hacia abajo
  x.font = FONT(46); const tw = Math.min(w - 12, x.measureText(t(txt)).width + 36), a = (w - tw) / 2, b = h - 92;
  x.lineJoin = 'round'; x.lineWidth = 12; x.strokeStyle = '#111'; x.beginPath(); x.moveTo(a, b); x.lineTo(a + tw, b); x.lineTo(a + tw, b + 60); x.lineTo(w / 2 + 20, b + 60); x.lineTo(w / 2, b + 84); x.lineTo(w / 2 - 20, b + 60); x.lineTo(a, b + 60); x.closePath(); x.stroke(); x.fillStyle = bg; x.fill();
  x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, w / 2, b + 32, w - 30);
}

export function bubble(x, w, h, txt, name, color, k) {   // bocadillo de cómic: papel blanco, borde de tinta, pico hacia el coche y el nombre en una chapa
  const L = t(txt).split(' '), rows = ['']; x.font = FONT(50); for (const p of L) { const n = rows.at(-1) ? rows.at(-1) + ' ' + p : p; if (x.measureText(n).width > w - 110 && rows.at(-1)) rows.push(p); else rows[rows.length - 1] = n; }
  const tw = Math.max(260, ...rows.map(r => x.measureText(r).width)) + 64, bh = 44 + rows.length * 58, b = h - 62, a = (w - tw) / 2, y = b - bh, c = w / 2;
  x.translate(c, h); x.scale(k, k); x.translate(-c, -h); x.lineJoin = 'round'; x.beginPath(); x.moveTo(a + 14, y); x.lineTo(a + tw, y + 6); x.lineTo(a + tw - 12, b); x.lineTo(c + 44, b); x.lineTo(c, h - 8); x.lineTo(c - 4, b); x.lineTo(a, b - 4); x.closePath();
  x.save(); x.translate(8, 8); x.fillStyle = '#111'; x.fill(); x.restore(); x.lineWidth = 16; x.strokeStyle = '#111'; x.stroke(); x.fillStyle = '#fff'; x.fill();
  x.fillStyle = '#111'; x.textAlign = 'center'; x.textBaseline = 'middle'; rows.forEach((r, i) => x.fillText(r, c, y + 54 + i * 58, w - 60));
  if (!name) return; x.font = FONT(34); const nw = x.measureText(t(name)).width + 34; x.fillStyle = '#111'; x.fillRect(a + 14, y - 40, nw + 12, 54); x.fillStyle = color; x.fillRect(a + 20, y - 34, nw, 42); x.fillStyle = '#111'; x.fillText(name, a + 20 + nw / 2, y - 12);
}

// las paredes que rodean un grupo de casillas (Set de «i,j»), out por fuera de su centro en fracción de casilla. along: metros a lo largo del muro
export function wallGeo(cells, C, H, out) {
  const has = (i, j) => cells.has(i + ',' + j), pos = [], al = [], ix = []; let run = 0;
  const quad = (x0, z0, x1, z1) => { const n = pos.length / 3, l = Math.hypot(x1 - x0, z1 - z0) * C; for (const [x, z, a] of [[x0, z0, run], [x1, z1, run + l]]) for (const y of [-4, H]) { pos.push(x * C, y, z * C); al.push(a); } ix.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); run += l; };
  for (const c of cells) {
    const [i, j] = c.split(',').map(Number), e = (a, b, d) => has(a, b) ? (has(d[0], d[1]) ? 1 - out : .5) : out;   // hasta dónde llega el lado: esquina hacia fuera, recta o esquina hacia dentro
    for (const s of [1, -1]) {
      if (!has(i + s, j)) quad(i + s * out, j - e(i, j - 1, [i + s, j - 1]), i + s * out, j + e(i, j + 1, [i + s, j + 1]));
      if (!has(i, j + s)) quad(i - e(i - 1, j, [i - 1, j + s]), j + s * out, i + e(i + 1, j, [i + 1, j + s]), j + s * out);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('along', new THREE.Float32BufferAttribute(al, 1)); g.setIndex(ix); return g;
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
  function inside(x, z, o = OUT, cs = cells) {   // ¿dentro del barrio, contando la calle de alrededor?
    const u = x / C, v = z / C; for (let i = Math.round(u) - 1; i <= Math.round(u) + 1; i++) for (let j = Math.round(v) - 1; j <= Math.round(v) + 1; j++) if (cs.has(i + ',' + j) && Math.abs(u - i) <= o && Math.abs(v - j) <= o) return true;
    return false;
  }
  function build() {
    const g = wallGeo(cells, C, H, OUT);
    wall = tag(new THREE.Mesh(g, wallM)); wall.renderOrder = 11; G.add(wall);
  }

  // ---------- el siguiente elemento ----------
  const holo = (color, opacity, test = true, extra) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, depthTest: test, fog: false, side: THREE.DoubleSide, ...extra });
  const HU = { uT: U.uT, uC: { value: new THREE.Color() }, uA: { value: 1 } };
  const holoM = (a, test, side = THREE.DoubleSide, glow = 0) => new THREE.ShaderMaterial({ uniforms: { ...HU, uK: { value: a }, uB: { value: glow } }, transparent: true, depthWrite: false, depthTest: test, fog: false, side,
    vertexShader: 'attribute vec2 way; varying vec2 vS; varying vec3 vW; void main(){ vS = way; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform vec3 uC; uniform float uT, uA, uK, uB; varying vec2 vS; varying vec3 vW;
      void main(){ vec3 n = normalize(cross(dFdx(vW), dFdy(vW))); float lit = .72 + .28 * abs(n.y), l = step(.55, fract(vW.y * 1.1)), f = fract((vS.x + abs(vS.y) * .7) * .125 - uT * 1.6), b = smoothstep(.56, .62, f) * uB;   // galones que corren de la entrada a la salida: una V por cada 8 m
       
        gl_FragColor = vec4(mix(uC * lit * vec3(1., .88, .7), vec3(1., 1., .86), b), clamp(smoothstep(9., 24., distance(vW, cameraPosition)) * (.6 + l * .12 + b * .45) * uK * uA, 0., .95)); }` });
  const rimM = holoM(1.300, true, THREE.BackSide), fillM = holoM(1, true, THREE.DoubleSide, 1), ghostM = holoM(.42, false, THREE.DoubleSide, .6), next = new THREE.Group(), GEO0 = new THREE.BufferGeometry();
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
    const q = { x: p.cell[0] * C, z: p.cell[1] * C };
    const cell = (x, z) => Math.abs(x - p.cell[0] * C) < C * .5 && Math.abs(z - p.cell[1] * C) < C * .5;
    const S = D.surfs.filter(f => !f.dyn && !f.off && cell(f.x + f.s * f.end / 2, f.z + f.c * f.end / 2)), R = D.rails.slice(p.r0, p.r1).filter(r => r && !r.own && !r.off && r.segs?.length);
    const onS = f => way.some(q => { const dx = q[0] - f.x, dz = q[2] - f.z, u = dx * f.s + dz * f.c, v = dx * f.c - dz * f.s; return u > -2 && u < f.end + 1 && Math.abs(v) < f.w / 2 + 2; });
    const onR = r => { for (let k = 0; k <= r.len; k += 2) { const a = D.railAt(r, k); if (way.some(q => Math.hypot(q[0] - a.x, q[2] - a.z) < 5 && Math.abs(q[1] - a.h) < 6)) return true; } return false; };
    const B = D.boxes.filter(b => b.floor && !b.dyn && b.h > .3 && b.h < 14 && b.hw < 22 && b.hd < 22 && cell(b.x, b.z) && way.some(q => Math.abs(q[0] - b.x) < b.hw && Math.abs(q[2] - b.z) < b.hd && Math.abs(q[1] - b.h) < 1.500));
    const s1 = S.filter(onS), r1 = R.filter(onR); if (s1.length + r1.length + B.length) return { S: s1, R: r1, B, fit: true }; if (p.bare) return { S: [], R: [], B, fit: false };
    // nada suyo por donde se pasa: la barra de la calle que lleva hasta ella o, si no, lo que tenga a mano. Nunca lo de lejos ni lo que sube a otro sitio (la rampa de la autopista)
    const inW = D.rails.filter(r => r && !r.own && !r.off && !r.dyn && r.segs?.length && r.len < 60 && r.minx < q.x + 40 && r.maxx > q.x - 40 && r.minz < q.z + 40 && r.maxz > q.z - 40).filter(onR);
    const by = (x, y, z) => way.some(a => Math.hypot(a[0] - x, a[2] - z) < 14 && Math.abs(a[1] - y) < 8), top = f => (f.b || 0) + (f.k === 'q' ? f.Hc : f.H);
    return inW.length ? { S: [], R: inW, B, fit: true } : { S: S.filter(f => by(f.x + f.s * f.end / 2, top(f), f.z + f.c * f.end / 2)), R: R.filter(r => { const a = D.railAt(r, r.len / 2); return by(a.x, a.h, a.z); }), B, fit: false };
  }
  function build2(p, q, T, s) {
    const L = parts(p, T, s), W = []; for (let k = -48; k <= 48; k += 1.5) if (T.closed || (s + k >= 0 && s + k <= T.L)) W.push({ k, ...pt(T, s + k) });
    const by = (x, z) => W.reduce((a, b) => (b.x - x) ** 2 + (b.z - z) ** 2 < (a.x - x) ** 2 + (a.z - z) ** 2 ? b : a);   // el recorrido a su paso por ahí: dice en qué sentido se hace cada rampa o barra
    const mk = e => {   // way: por cada vértice, metros a lo largo de su pieza en el sentido de la marcha y cuánto se aparta del centro
      const o = [], way = [], add = (solid, f, ax) => { const n = o.length; solid(o, f, e); for (let i = n; i < o.length; i += 3) way.push(...ax(o[i], o[i + 2])); };
      for (const f of L.S) { const m = by(f.x + f.s * f.end / 2, f.z + f.c * f.end / 2), g = Math.sin(m.h) * f.s + Math.cos(m.h) * f.c < 0 ? -1 : 1; add(solidSurf, f, (x, z) => [g * ((x - f.x) * f.s + (z - f.z) * f.c), (x - f.x) * f.c - (z - f.z) * f.s]); }
      for (const f of L.R) {
        const c = D.railAt(f, f.len / 2), m = by(c.x, c.z), g = Math.sin(m.h) * c.dx + Math.cos(m.h) * c.dz < 0 ? -1 : 1;
        add(solidRail, f, (x, z) => { let bd = 1e9, u = 0; for (const a of f.segs) { const t = Math.max(0, Math.min(a.len, (x - a.ax) * a.dx + (z - a.az) * a.dz)), d = Math.hypot(a.ax + a.dx * t - x, a.az + a.dz * t - z); if (d < bd) { bd = d; u = a.s0 + t; } } return [g * u, 0]; });
      }
      const box = b => { const m = by(b.x, b.z), a = Math.round(m.h / (Math.PI / 2)) * Math.PI / 2, sn = Math.sin(a), cs = Math.cos(a); add(solidBox, b, (x, z) => [(x - b.x) * sn + (z - b.z) * cs, (x - b.x) * cs - (z - b.z) * sn]); };
      for (const b of L.B) box(b); if (!o.length) box({ x: q.x, z: q.z, hw: 7, hd: 7, h: q.y + .3, y0: q.y });
      for (let i = 0; i < o.length; i += 3) { o[i] -= q.x; o[i + 1] -= q.y; o[i + 2] -= q.z; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o, 3)); g.setAttribute('way', new THREE.Float32BufferAttribute(way, 2)); return g;
    };
    wipe(); rim.geometry = mk(.85); fill.geometry = ghost.geometry = mk(.45); next.position.set(q.x, q.y, q.z); next.visible = true;
  }
  const wipe = () => { for (const m of [rim, fill]) if (m.geometry !== GEO0) { m.geometry.dispose(); m.geometry = GEO0; } ghost.geometry = GEO0; next.visible = false; };
  let cur = null, clock = 0, pulse = 0, away = 0;

  // ---------- al completar un elemento, su holograma estalla en trozos ----------
  const NB = 120, bits = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: YEL, fog: false, toneMapped: false }), NB), BV = [], _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(); let bt = 0;
  bits.visible = false; G.add(tag(bits));
  function hit(S) {   // al pasar el punto que tocaba, antes de que salga el siguiente
    const P = fill.geometry.attributes.position; if (!P) return; const n = P.count / 3, ar = [], A = new THREE.Vector3(), B = new THREE.Vector3(), Q = new THREE.Vector3(); let sum = 0;
    for (let i = 0; i < n; i++) { A.fromBufferAttribute(P, i * 3); B.fromBufferAttribute(P, i * 3 + 1).sub(A); Q.fromBufferAttribute(P, i * 3 + 2).sub(A); ar.push(sum += B.cross(Q).length()); }
    BV.length = 0; for (let k = 0; k < NB; k++) {
      const r = Math.random() * sum; let i = 0; while (i < n - 1 && ar[i] < r) i++; let u = Math.random(), v = Math.random(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
      A.fromBufferAttribute(P, i * 3); B.fromBufferAttribute(P, i * 3 + 1).sub(A); Q.fromBufferAttribute(P, i * 3 + 2).sub(A); A.addScaledVector(B, u).addScaledVector(Q, v); const h = Math.hypot(A.x, A.z) || 1, f = 3 + Math.random() * 7;
      BV.push({ x: A.x + next.position.x, y: A.y + next.position.y, z: A.z + next.position.z, vx: A.x / h * f + S.vx * .35, vy: 5 + Math.random() * 9, vz: A.z / h * f + S.vz * .35, r: Math.random() * 6, w: 4 + Math.random() * 8, s: .22 + Math.random() * .4 });
    }
    bt = .9; bits.visible = true; tick(0);
  }
  function tick(dt) {   // en cada fotograma: sigue aunque la carrera haya acabado
    if (bt <= 0) return; bt -= dt; if (bt <= 0) { bits.visible = false; return; } const k = Math.min(1, bt / .5);
    BV.forEach((b, i) => { b.vy -= 22 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.r += b.w * dt; bits.setMatrixAt(i, _m.compose(_p.set(b.x, b.y, b.z), _q.setFromEuler(_e.set(b.r, b.r * .7, 0)), _s.setScalar(b.s * k))); }); bits.instanceMatrix.needsUpdate = true;
  }
  const idx = (T, s) => { let a = 0, b = T.s.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (T.s[m] <= s) a = m; else b = m; } return a; };
  const wrap = (T, s) => T.closed ? ((s % T.L) + T.L) % T.L : Math.max(0, Math.min(T.L, s));
  const pt = (T, s) => { const i = idx(T, wrap(T, s)), n = T.P.length, a = T.P[Math.max(0, i - 3)], b = T.P[Math.min(n - 1, i + 3)], p = T.P[i]; return { x: p[0], y: p[1], z: p[2], h: Math.atan2(b[0] - a[0], b[2] - a[2]) }; };

  // o: { T, gates, ss, s0, color, x, z }: empieza una carrera por ese recorrido
  function open(o) {
    close(); away = 0; api.bad = false; cur = { ...o, g: -1, q: o.ss.map(s => pt(o.T, s)) }; const z = o.gates[0].zone; cells = new Set(D.pieces().filter(p => p.zone === z).map(p => p.cell.join()));
    const need = (x, y) => { if (!inside(x, y, OUT - .08)) cells.add(Math.round(x / C) + ',' + Math.round(y / C)); };   // si el recorrido o tú estáis fuera, esa casilla también es barrio
    need(o.x, o.z); for (let s = o.s0; s < o.ss.at(-1); s += 3) { const p = o.T.P[idx(o.T, wrap(o.T, s))]; need(p[0], p[2]); }
    for (const g of o.gates) if (g.bare) for (const p of g.via) for (const e of [-18, 18]) { need(p[0] + e, p[2] ?? p[1]); need(p[0], (p[2] ?? p[1]) + e); }   // la calle de vuelta (src/airport/air-arenas.js) va por el borde: sitio para abrirse en la curva
    U.uCol.value.set(o.color); up = 0; build();
  }
  function close() { if (wall) { wall.geometry.dispose(); wall.removeFromParent(); wall = null; } cur = null; api.bad = false; wipe(); }
  // en cada paso: g, el punto que toca. Devuelve false si has cruzado el muro; aim queda con el sitio al que apunta la flecha (un poco por delante, siguiendo el recorrido)
  function step(dt, S, g) {
    if (!cur) return true; clock += dt; up = Math.min(1, up + dt * 1.100); U.uUp.value = 1 - (1 - up) ** 3 + .002; U.uT.value = clock; U.uCar.value.set(S.x, S.y, S.z);
    const n = cur.q.length, q = cur.q[g], end = g === n - 1, d = Math.hypot(S.x - q.x, S.z - q.z);
    if (g !== cur.g) { cur.g = g; pulse = 1; build2(cur.gates[g], q, cur.T, cur.ss[g]); const c = end ? 0xffffff : YEL; HU.uC.value.setHex(YEL); for (const m of [colA.material, colB.material]) m.color.setHex(c); }
    pulse = Math.max(0, pulse - dt * 2.200); next.scale.setScalar(1 + pulse * pulse * .35); const near = Math.max(.3, Math.min(1, (d - 6) / 16));   // aparece en grande y encaja; al llegar se apaga (y lo pegado a la cámara, siempre): que no tape
    HU.uA.value = near * (.86 + .14 * Math.sin(clock * 5)); colA.material.opacity = .34 * near; colB.material.opacity = .16 * near;
    const T = cur.T, a = g ? cur.ss[g - 1] : cur.s0, b = cur.ss[g]; let bs = a, bd = 1e9; for (let s = a - 12; s <= b; s += 4) { const p = T.P[idx(T, wrap(T, s))], e = Math.hypot(p[0] - S.x, p[2] - S.z); if (e < bd) { bd = e; bs = s; } }
    const p = T.P[idx(T, wrap(T, Math.min(b, bs + 30)))]; api.aim = d < 30 || bs + 30 >= b ? q : { x: p[0], y: p[1], z: p[2] };
    const ax = api.aim.x - S.x, az = api.aim.z - S.z, ad = Math.hypot(ax, az) || 1, vv = (S.vx * ax + S.vz * az) / ad;   // a qué velocidad te acercas a donde toca ir
    if (bs > cur.bs) away = 0; cur.bs = bs;   // si avanzas por el recorrido vas bien, aunque una curva te aleje un momento
    away = d > 24 && vv < -4 ? Math.min(1.300, away + dt) : Math.max(0, away - dt * (vv > 2 ? 5 : 1)); api.bad = away > 1 || (api.bad && away > .4);   // un segundo alejándote: vas mal; en cuanto corriges, se quita
    return inside(S.x, S.z);
  }

  // ---------- el barrio cerrado: el parque, hasta que corres contra su jefe (DISENO.md §25). El mismo muro, pero de verdad: no se cruza ----------
  const EDGE = OUT - 1.6 / C, JUMP = 9; let shut = null, sUp = 0, px = 0, pz = 0;   // EDGE: el morro no asoma por el otro lado · JUMP: más metros que eso en un paso es que te han llevado a otro sitio, no que lo cruces
  // on: sigue cerrado · o: { zone, P: su recorrido, color }. Devuelve con qué fuerza has chocado
  function fence(dt, on, S, o) {
    if (on && !shut) {
      const cs = new Set(D.pieces().filter(p => p.zone === o.zone).map(p => p.cell.join())); for (const p of o.P) if (!inside(p[0], p[2], OUT - .08, cs)) cs.add(Math.round(p[0] / C) + ',' + Math.round(p[2] / C));
      const m = tag(new THREE.Mesh(wallGeo(cs, C, H, OUT), wallM)); m.renderOrder = 11; G.add(m); shut = { cs, m, col: new THREE.Color(o.color) }; sUp = 0; px = S.x; pz = S.z;
    }
    if (!shut) { api.out = false; return 0; } sUp = Math.max(0, Math.min(1, sUp + dt * (on ? 1.1 : -.9)));
    if (!on && !sUp) { shut.m.geometry.dispose(); shut.m.removeFromParent(); shut = null; return 0; }
    shut.m.visible = !cur; if (!cur) { clock += dt; U.uUp.value = 1 - (1 - sUp) ** 3 + .002; U.uT.value = clock; U.uCar.value.set(S.x, S.y, S.z); U.uCol.value.copy(shut.col); }   // con el duelo en marcha ya está el suyo
    const ok = (x, z) => inside(x, z, EDGE, shut.cs); let hit = 0;
    if (on && !ok(S.x, S.z) && ok(px, pz) && Math.hypot(S.x - px, S.z - pz) < JUMP) {
      const kx = ok(S.x, pz), kz = !kx && ok(px, S.z); if (!kx) { hit = Math.abs(S.vx); S.x = px; S.vx *= -.4; } if (!kz) { hit = Math.max(hit, Math.abs(S.vz)); S.z = pz; S.vz *= -.4; }
      if (S.grind) { S.skipRail = S.grind.r || null; S.railCd = .5; } S.grind = S.wall = S.lip = S.mag = null;
    }
    px = S.x; pz = S.z; api.out = on && !ok(px, pz); return hit;
  }

  // ---------- dónde está el jefe ----------
  const mk = label(G, 256, 256, .13), colM = holo(0xffffff, .3), colM2 = holo(0xffffff, .1, false), cols = new THREE.Group(); for (const m of [colM, colM2]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(1.500, 1.500, 110, 12, 1, true), m); c.position.y = 55; c.renderOrder = 12; cols.add(c); } cols.visible = false; G.add(tag(cols));
  const bub = label(G, ...BUB, .2); bub.s.renderOrder = 32; let bubT = 0, bubS = '';
  function boss(r, S, color, racing, say, soft, mute) {   // r: { x, y, z_, def } o null · say: lo que te dice, en un bocadillo · soft: más pequeño, sin la insistencia del primero · mute: hay un cartel grande en pantalla, así que ni el bocadillo ni su nombre
    const sp = r && say ? say : ''; if (sp !== bubS) { bubS = sp; bubT = 0; } bub.s.visible = !!sp;
    if (sp) {
      bubT += 1 / 60; const e = Math.min(1, bubT / .22), k = Math.round((e < 1 ? e * (1.500 - .5 * e) : 1) * 20) / 20, d = Math.hypot(r.x - S.x, r.z_ - S.z), z = (D.portrait?.() ? .15 : .26) * (soft ? .77 : 1);
      bub.draw(sp + k, (x, w, h) => { x.save(); bubble(x, w, h, sp, r.def.name, color, k); x.restore(); }); bub.s.scale.set(z * BUB[0] / 300, z * BUB[1] / 300, 1); bub.s.position.set(r.x, r.y + 2.300 + d * .012, r.z_);
    }
    mk.s.visible = !!r && !sp && !mute; cols.visible = !!r && !racing; if (!r) return; const d = Math.hypot(r.x - S.x, r.z_ - S.z), m = d < 20 ? 0 : Math.round(d / 5) * 5;
    mk.s.position.set(r.x, r.y + 3.200 + d * .02, r.z_); mk.s.scale.setScalar(racing ? .09 : .13); cols.position.set(r.x, r.y + 5, r.z_); colM.color.set(color); colM2.color.set(color); colM.opacity = .3 * Math.min(1, d / 40); colM2.opacity = .12 * Math.min(1, d / 40);
    mk.draw(r.def.id + color + m, (x, w, h) => { D.drawEmblem(x, r.def.id, w / 2, 84, 62, color); sign(x, w, h, r.def.name + (m ? ' ' + m + ' M' : ''), '#111', '#fff'); });
  }
  const grow = dt => { if (!cur) return; clock += dt; up = Math.min(1, up + dt * .7); U.uUp.value = 1 - (1 - up) ** 3 + .002; U.uT.value = clock; };   // el muro sube también mientras se presenta el duelo
  const api = { mark: mk.s, grow, fence, open, close, step, boss, inside, parts, hit, tick, bad: false, out: false, aim: null, get on() { return !!cur; }, get cells() { return cells; }, show(on) { G.visible = on; } };
  return api;
}

// ---------- la flecha: un galón de holograma, grueso, flotando sobre el coche y paralela a él. Solo gira a los lados: nunca se inclina para señalar ----------
export function createArrow(scene) {
  const make = e => {   // un galón macizo: dos brazos con las puntas cortadas rectas, alargado porque la cámara va baja y lo aplasta. e: cuánto engorda (el contorno)
    const W = 1.400 + e, H = .35 + e, M = 2.300, T = 2.700, k = e * Math.hypot(1, M), out = x => T + k - x * M, inn = x => T - 2.100 - k - x * M, o = [];
    const quad = (a, b, c, d) => o.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (const m of [1, -1]) {   // cada brazo; el espejo invierte el orden para que las caras miren hacia fuera
      const q = (...p) => { const v = p.map(([x, y, z]) => [x * m, y, z]); quad(...(m > 0 ? v : v.reverse())); }, A = y => [0, y, out(0)], B = y => [W, y, out(W)], C = y => [W, y, inn(W) + e * (M * 2 - 1.200)], D = y => [0, y, inn(0)];
      q(A(H), B(H), C(H), D(H)); q(D(-H), C(-H), B(-H), A(-H)); q(A(-H), B(-H), B(H), A(H)); q(B(-H), C(-H), C(H), B(H)); q(C(-H), D(-H), D(H), C(H));
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o, 3)); g.computeVertexNormals(); return g;
  };
  // cuerpo de luz con los cantos encendidos, líneas de barrido en los costados y un galón claro que corre hacia la punta
  const UA = { uC: { value: new THREE.Color() }, uT: { value: 0 } }, body = new THREE.ShaderMaterial({ uniforms: UA, transparent: true, fog: false, toneMapped: false,
    vertexShader: 'varying vec3 vP, vN; void main(){ vP = position; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 uC; uniform float uT; varying vec3 vP, vN;
      void main(){
        float k = (2.7 - vP.z - abs(vP.x) * 2.3) / 2.1, top = step(.5, abs(vN.y));                             // k: 0 en el filo de delante, 1 en el de detrás
        float edge = mix(step(.25, abs(vP.y)), max(step(.4, abs(k - .5)), step(1.28, abs(vP.x))), top);
        float run = step(.68, fract(k * .9 + uT * 1.1)) * top, scan = step(.5, fract(vP.y / .175 - uT * .9)) * (1. - top);
        vec3 c = mix(uC * mix(.8 + scan * .2, 1., top), vec3(1., 1., .88), max(edge * .6, run * .45));
        gl_FragColor = vec4(c, clamp(.6 + edge * .35 + run * .2 + scan * .25, 0., .95)); }` });
  const g = new THREE.Group(), sd = new THREE.Mesh(make(0), body), o = new THREE.Mesh(make(.07), new THREE.MeshBasicMaterial({ color: 0x111111, side: THREE.BackSide, fog: false, transparent: true, opacity: .8 })); sd.renderOrder = 20; o.renderOrder = 21; g.add(sd, o); g.visible = false;   // el cuerpo primero: escribe profundidad y el contorno de tinta solo asoma por fuera, sin oscurecerlo
  tag(g); scene.add(g);
  const E = new THREE.Euler(0, 0, 0, 'YXZ'), base = new THREE.Quaternion(), q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), wrap = v => Math.atan2(Math.sin(v), Math.cos(v)); let rel = null, a = 0, t = 0, px = 0, pz = 0, red = 0; const OK = new THREE.Color(1, .8, .05), BAD = new THREE.Color(1, .12, .25);
  return {
    g,
    draw(dt, on, car, S, to, bad) {   // car: el coche ya interpolado · S: su estado (cuesta bajo las ruedas) · to: { x, z } · bad: te estás alejando
      a += ((on ? 1 : 0) - a) * Math.min(1, dt * 9); if (a < .03) { g.visible = false; rel = null; return; } t += dt; const P = car.position, k = Math.min(1, dt * 10);
      if (to) { const w = wrap(Math.atan2(to.x - P.x, to.z - P.z) - car.rotation.y); rel = rel === null ? w : rel + wrap(w - rel) * k; }
      px += ((S.grounded ? -S.surfP || 0 : 0) - px) * k; pz += ((S.grounded ? S.surfR || 0 : 0) - pz) * k;   // paralela al suelo del coche; los trucos no la mueven
      base.setFromEuler(E.set(px, car.rotation.y, pz)); g.quaternion.copy(base).multiply(q.setFromAxisAngle(UP, rel || 0)); g.position.set(P.x, P.y + 2.1 + Math.sin(t * 4) * .07, P.z); red += ((bad ? 1 : 0) - red) * Math.min(1, dt * 12); UA.uC.value.lerpColors(OK, BAD, red); UA.uT.value = t; g.scale.setScalar(a * (.75 + red * .16 * Math.max(0, Math.sin(t * 11))));   // roja y con latido si te alejas
      g.visible = true;
    },
    hide() { g.visible = false; a = red = 0; rel = null; },
  };
}
