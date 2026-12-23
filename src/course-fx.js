// Drift Flip · Hologramas de un duelo o del reto del día (DISENO.md §24): el muro que cierra el barrio, la puerta del siguiente punto (y la de después),
// la flecha 3D que te lleva y el marcador que enseña dónde está el jefe. Todo es holograma: nada choca, y se ve a través de los edificios lo que hay que encontrar.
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

// D: { group, cell, pieces(), t(texto), drawEmblem }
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

  // ---------- las puertas ----------
  const holo = (color, opacity, test = true, extra) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, depthTest: test, fog: false, side: THREE.DoubleSide, ...extra });
  const RG = new THREE.TorusGeometry(9, .55, 6, 36), DG = new THREE.CircleGeometry(8.6, 36), BG = new THREE.CylinderGeometry(1.800, 1.800, 120, 12, 1, true), CH = new THREE.BufferGeometry();
  { const w = 2.600, h = 2.200, t = 1.300, p = []; const tri = (...q) => p.push(...q); for (const s of [-1, 1]) { tri(0, h, 0, s * w, 0, 0, s * w, -t, 0); tri(0, h, 0, s * w, -t, 0, 0, h - t, 0); } CH.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); }
  function gate(main) {
    const g = new THREE.Group(), ms = [], add = (geo, op, test, ry, y = 0) => { const m = new THREE.Mesh(geo, holo(YEL, op, test)); m.position.y = y; m.renderOrder = test ? 12 : 13; g.add(m); ms.push([m, op]); return m; };
    add(RG, main ? .95 : .45, true); add(RG, main ? .5 : .2, false);   // el aro, y su silueta a través de los edificios
    const disc = main && add(DG, .16, true), beam = main && add(BG, .34, true, 0, 60), beam2 = main && add(BG, .13, false, 0, 60), ch = main ? [0, 1, 2].map(k => add(CH, .8, false, 0, 13 + k * 3)) : [];
    for (const c of ch) c.rotation.x = 0; G.add(tag(g)); g.visible = false; return { g, ms, disc, beam, beam2, ch, color(c) { for (const [m] of ms) m.material.color.setHex(c); } };
  }
  const g1 = gate(true), g2 = gate(false), lb = label(G, 320, 128, .075); let cur = null, clock = 0, pulse = 0;
  const put = (o, q) => { o.g.position.set(q.x, q.y + 5, q.z); o.g.rotation.y = q.h; o.g.visible = true; };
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
  function close() { if (wall) { wall.geometry.dispose(); wall.removeFromParent(); wall = null; } cur = null; g1.g.visible = g2.g.visible = lb.s.visible = false; }
  // en cada paso: g, el punto que toca. Devuelve false si has cruzado el muro; aim queda con el sitio al que apunta la flecha (un poco por delante, siguiendo el recorrido)
  function step(dt, S, g) {
    if (!cur) return true; clock += dt; up = Math.min(1, up + dt * 1.100); U.uUp.value = 1 - (1 - up) ** 3 + .002; U.uT.value = clock; U.uCar.value.set(S.x, S.y, S.z);
    const n = cur.q.length, q = cur.q[g], end = g === n - 1, d = Math.hypot(S.x - q.x, S.z - q.z);
    if (g !== cur.g) { cur.g = g; pulse = 1; put(g1, q); g1.color(end ? 0xffffff : YEL); if (g + 1 < n) { put(g2, cur.q[g + 1]); g2.color(g + 1 === n - 1 ? 0xffffff : YEL); } else g2.g.visible = false; }
    pulse = Math.max(0, pulse - dt * 2.500); g1.g.scale.setScalar(1 + pulse * .8); const near = Math.max(.25, Math.min(1, (d - 6) / 26));   // al llegar se apaga un poco: que no tape
    for (const [m, op] of g1.ms) m.material.opacity = op * near; g1.disc.material.opacity *= .8 + .3 * Math.sin(clock * 6); g1.ch.forEach((c, k) => { c.rotation.z = Math.PI; c.position.y = 13 + k * 3 - (clock * 3) % 3; c.material.opacity = .8 * near * Math.min(1, (c.position.y - 10) / 3, (20 - c.position.y) / 3); });
    const m = Math.round(d / 5) * 5; lb.s.visible = d > 14; lb.s.position.set(q.x, q.y + 4 + d * .02, q.z); lb.draw((end ? 'f' : g) + '|' + m, (x, w, h) => sign(x, w, h, (end ? D.t('META') : (g + 1) + '/' + n) + ' · ' + m + ' M', end ? '#fff' : '#ffd21f', '#111'));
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
  const api = { open, close, step, boss, inside, aim: null, get on() { return !!cur; }, get cells() { return cells; }, show(on) { G.visible = on; } };
  return api;
}

// ---------- la flecha: amarilla, con volumen y contorno, flotando sobre el coche. Hacia delante apunta arriba en la pantalla, como un navegador ----------
export function createArrow(scene) {
  const sh = new THREE.Shape(); [[0, 1.700], [1.250, .2], [.5, .2], [.5, -1.400], [-.5, -1.400], [-.5, .2], [-1.250, .2]].forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y)); sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: .5, bevelEnabled: false }); geo.translate(0, 0, -.25); geo.rotateX(Math.PI / 2);   // punta hacia +z, plana
  const n = geo.attributes.normal, c = new Float32Array(n.count * 3), A = new THREE.Color(0xffd21f), B = new THREE.Color(0xc77a00); for (let i = 0; i < n.count; i++) (Math.abs(n.getY(i)) > .5 ? A : B).toArray(c, i * 3); geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const big = new THREE.Shape(); [[0, 2.150], [1.750, .02], [.72, .02], [.72, -1.620], [-.72, -1.620], [-.72, .02], [-1.750, .02]].forEach(([x, y], i) => i ? big.lineTo(x, y) : big.moveTo(x, y)); big.closePath();
  const og = new THREE.ExtrudeGeometry(big, { depth: .62, bevelEnabled: false }); og.translate(0, 0, -.31); og.rotateX(Math.PI / 2);
  const body = new THREE.MeshBasicMaterial({ toneMapped: false, vertexColors: true, transparent: true, opacity: 0, fog: false, depthTest: false, depthWrite: false }), ink = new THREE.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: 0, fog: false, depthTest: false, depthWrite: false });
  const g = new THREE.Group(), o = new THREE.Mesh(og, ink), sd = new THREE.Mesh(geo, body); o.renderOrder = 31; sd.renderOrder = 32; g.add(o, sd); g.visible = false; tag(g); scene.add(g);
  const q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), R = new THREE.Vector3(); let yaw = null, a = 0, t = 0;
  return {
    g,
    draw(dt, on, P, cam, to) {   // P: el coche ya interpolado; to: { x, z }
      a += ((on ? 1 : 0) - a) * Math.min(1, dt * 7); if (a < .02) { g.visible = false; yaw = null; return; } t += dt;
      if (to) { const w = Math.atan2(to.x - P.x, to.z - P.z); yaw = yaw === null ? w : yaw + Math.atan2(Math.sin(w - yaw), Math.cos(w - yaw)) * Math.min(1, dt * 9); }
      R.setFromMatrixColumn(cam.matrixWorld, 0); R.y = 0; R.normalize(); q.setFromAxisAngle(UP, yaw); q2.setFromAxisAngle(R, .85); g.quaternion.copy(q2).multiply(q);
      g.position.set(P.x, P.y + 3.500 + Math.sin(t * 4) * .1, P.z); g.scale.setScalar(.44 * (.8 + .2 * a)); body.opacity = a * (.94 + .05 * Math.sin(t * 9)); ink.opacity = a * .5; g.visible = true;
    },
    hide() { g.visible = false; a = 0; yaw = null; },
  };
}
