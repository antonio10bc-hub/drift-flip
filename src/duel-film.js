// Drift Flip · La presentación de un duelo (DISENO.md §20.2): tras el choque la cámara sube sobre el barrio, el recorrido se dibuja de la salida a la meta
// y baja al coche con 3, 2, 1. Si ya has corrido contra ese rival, solo la cuenta atrás. Mientras dura, el mundo espera: aquí no se simula nada.
import * as THREE from 'three';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = t => t * t * (3 - 2 * t), mix = (a, b, k) => a + (b - a) * k, TAU = Math.PI * 2;
const FLAT = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LEAD = .42, UP = 1.500, DRAW0 = .9, DRAW = 2.300, HOLD = .5, BEAT = .5, DOWN = 1.500;   // s: el choque a cámara lenta, subir, cuándo empieza el trazo, cuánto tarda, un respiro con la meta puesta, cada número y bajar
const DRIVE = /^(Key[WASDM]|Arrow(Up|Down|Left|Right))$/, SKIP = /^(Space|Enter|Escape)$/;
const FONT = px => px + "px 'Dela Gothic One', sans-serif", YEL = 0xffd21f, NMAX = 26;

// H: { scene, camera, sky, S(), pressed, near(v), grid(h), sfx, holo(dt), emblem(id) }
export function createDuelFilm(H) {
  const { camera, sfx } = H, G = new THREE.Group(); G.visible = false; G.userData.dyn = G.userData.noMini = true; H.scene.add(G);
  const el = document.createElement('div'); el.id = 'din'; el.hidden = true; el.innerHTML = '<div class="vs"><i></i><span><small></small><b></b><em></em></span></div><p></p><strong></strong><u></u>'; document.body.append(el);
  const [vs, info, num, hint] = el.children, tx = { ico: vs.children[0], top: vs.querySelector('small'), name: vs.querySelector('b'), say: vs.querySelector('em') };

  // el trazo: una cinta ancha con galones que corren hacia la meta y una punta de luz; se ve a través de los edificios
  const lineM = new THREE.ShaderMaterial({ uniforms: { uK: { value: 0 }, uT: { value: 0 }, uC: { value: new THREE.Color(YEL) }, uA: { value: 1 } }, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, fog: false,
    vertexShader: 'attribute vec2 way; varying vec2 vW; void main(){ vW = way; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uK, uT, uA; uniform vec3 uC; varying vec2 vW;
      void main(){ if (vW.x > uK) discard; float v = abs(vW.y), ch = step(.6, fract(vW.x / 16. + v * .3 - uT * 1.4)), hot = smoothstep(26., 0., uK - vW.x);
        vec3 c = mix(uC, vec3(1.), max(ch * .55, hot)); gl_FragColor = vec4(mix(c, vec3(.066), step(.7, v)), uA); }` });
  const line = new THREE.Mesh(new THREE.BufferGeometry(), lineM); line.renderOrder = 40; line.frustumCulled = false; G.add(line);
  const pins = [];   // chapas numeradas de cada pieza y la bandera de la meta; miden lo mismo de cerca que de lejos
  function pin(i) {
    if (pins[i]) return pins[i]; const cv = document.createElement('canvas'); cv.width = cv.height = 128; const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.NoColorSpace; map.generateMipmaps = false; map.minFilter = THREE.LinearFilter;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, sizeAttenuation: false, fog: false })); s.renderOrder = 41; G.add(s); return pins[i] = { s, cv, map, key: '' };
  }
  function paint(p, txt) {   // txt: número, o '' para la meta
    if (p.key === (txt || 'meta')) return; p.key = txt || 'meta'; const x = p.cv.getContext('2d'); x.clearRect(0, 0, 128, 128);
    if (txt) { x.fillStyle = '#111'; x.beginPath(); x.arc(64, 64, 60, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(64, 64, 48, 0, TAU); x.fill(); x.fillStyle = '#111'; x.font = FONT(txt.length > 1 ? 50 : 62); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 64, 67); }
    else { x.fillStyle = '#111'; x.fillRect(14, 4, 12, 122); x.fillRect(14, 4, 110, 78); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#111' : '#fff'; x.fillRect(22 + i * 16, 11 + j * 16, 16, 16); } }
    p.map.needsUpdate = true;
  }

  let f = null, fov = 62, ya = 0;
  const at = (T, s) => { const w = T.closed ? ((s % T.L) + T.L) % T.L : clamp(s, 0, T.L); let a = 0, b = T.s.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (T.s[m] <= w) a = m; else b = m; } return T.P[a]; };
  // o: { T, ss, s0, h, color, id, name, say, top, info, full }
  function start(o) {
    stop(); const { T } = o, lap = T.closed ? Math.min(o.ss.at(-1) - o.s0, T.L) : o.ss.at(-1) - o.s0, S = H.S();
    f = { ...o, t: -LEAD, full: o.full, put: false, n: 4, shown: 0, lap }; fov = camera.fov;
    f.end = (f.full ? DRAW0 + DRAW + HOLD : 0) + BEAT * 3; f.back = f.end - (f.full ? DOWN : BEAT * 3);
    if (f.full) {
      const pos = [], way = [], ix = [], P = []; for (let s = 0; s <= lap; s += 3) P.push(at(T, o.s0 + s));
      P.forEach((p, i) => { const a = P[Math.max(0, i - 2)], b = P[Math.min(P.length - 1, i + 2)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, nx = (b[2] - a[2]) / l * 3.6, nz = -(b[0] - a[0]) / l * 3.6; for (const m of [-1, 1]) { pos.push(p[0] + nx * m, p[1] + 1, p[2] + nz * m); way.push(i * 3, m); } if (i) { const n = i * 2; ix.push(n - 2, n - 1, n, n - 1, n + 1, n); } });
      line.geometry.dispose(); const g = line.geometry = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('way', new THREE.Float32BufferAttribute(way, 2)); g.setIndex(ix);
      let x0 = S.x, x1 = S.x, z0 = S.z, z1 = S.z, y = 0; for (const p of P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[2]); z1 = Math.max(z1, p[2]); y += p[1] / P.length; }
      f.c = new THREE.Vector3((x0 + x1) / 2, y, (z0 + z1) / 2); f.R = Math.max(60, Math.hypot(x1 - x0, z1 - z0) / 2); f.D = f.R * 2.500;
      const n = Math.max(1, Math.floor(P.length / 40)); f.fit = P.filter((_, i) => i % n === 0 || i === P.length - 1).map(p => new THREE.Vector3(p[0], p[1] + 2, p[2]));
      f.marks = o.ss.map((s, i) => ({ d: s - o.s0, end: i === o.ss.length - 1, n: String(i + 1) })).filter(m => m.end || m.d < lap - 4).slice(-NMAX).map((m, i) => { const p = pin(i), q = at(T, o.s0 + m.d); paint(p, m.end ? '' : m.n); p.s.position.set(q[0], q[1] + 2, q[2]); p.s.center.set(m.end ? .16 : .5, m.end ? 0 : .5); p.s.visible = false; return { ...m, d: Math.min(m.d, lap), p, t: 0 }; });
      pins.forEach((p, i) => { if (i >= f.marks.length) p.s.visible = false; }); lineM.uniforms.uK.value = 0;
    }
    el.style.setProperty('--c', o.color); tx.ico.innerHTML = H.emblem(o.id); tx.top.textContent = o.top; tx.name.textContent = o.name; tx.say.textContent = o.say; info.innerHTML = ''; for (const s of o.info) { const b = document.createElement('span'); b.textContent = s; info.append(b); }
    hint.textContent = H.touch ? 'TOCA PARA SALTAR' : 'ESPACIO: SALTAR'; num.textContent = '';
  }
  function stop() { if (!f) return; f = null; G.visible = false; el.hidden = true; el.className = ''; document.body.classList.remove('dinc'); H.near(.3); camera.fov = fov; camera.updateProjectionMatrix(); }
  const skip = () => { if (f && f.full && f.put && f.t > .3 && f.t < f.back) f.t = f.back; };   // a la cuenta atrás, que esa no se salta: es la salida
  addEventListener('pointerdown', skip);

  // el recorrido, siempre en el centro de la pantalla: mirando hacia (az, ph), mueve el centro f.c y la distancia f.D hasta que lo que ocupa, visto en perspectiva, queda centrado y cabe en BOX
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), q0 = new THREE.Vector3();
  function frame(az, ph, asp, n) {
    const ty = Math.tan(55 * Math.PI / 360), tx = ty * asp, bx = asp < 1 ? .8 : .72, by = asp < 1 ? .5 : .56;
    Z.set(Math.sin(az) * Math.cos(ph), Math.sin(ph), Math.cos(az) * Math.cos(ph)); X.set(Math.cos(az), 0, -Math.sin(az)); Y.crossVectors(Z, X);
    while (n--) {
      let l = 1e9, r = -1e9, d = 1e9, u = -1e9; for (const p of f.fit) { q0.subVectors(p, f.c); const w = Math.max(1, f.D - q0.dot(Z)), x = q0.dot(X) / w / tx, y = q0.dot(Y) / w / ty; l = Math.min(l, x); r = Math.max(r, x); d = Math.min(d, y); u = Math.max(u, y); }
      f.c.addScaledVector(X, (l + r) / 2 * f.D * tx).addScaledVector(Y, (d + u) / 2 * f.D * ty); f.D = Math.max(110, f.D * Math.max((r - l) / 2 / bx, (u - d) / 2 / by));
    }
  }
  const b = new THREE.Vector3(), l = new THREE.Vector3(), o = new THREE.Vector3(), c = new THREE.Vector3();
  function step(dt) {   // cada fotograma, con la cámara del juego ya puesta detrás del coche: se parte de ella y se vuelve a ella
    if (!f) return; const t0 = f.t; f.t += dt; if (f.t < 0) return;
    if (!f.put) { f.put = true; f.from = { p: camera.position.clone(), l: camera.getWorldDirection(new THREE.Vector3()) }; H.grid(f.h); el.hidden = false; void el.offsetWidth; el.className = f.full ? 'in full' : 'in'; document.body.classList.add('dinc'); if (f.full) { G.visible = true; sfx('sky'); } H.duck(.45, f.end); return; }
    for (const k in H.pressed) H.pressed[k] = false; H.holo(dt);
    const S = H.S(), t = f.t, asp = camera.aspect; b.copy(camera.position); camera.getWorldDirection(l);
    if (t < .5) { const k = ease(t / .5); b.lerpVectors(f.from.p, b.clone(), k); l.lerpVectors(f.from.l, l.clone(), k).normalize(); }
    if (f.full) {
      const u = clamp(t / UP, 0, 1), v = clamp((t - f.back) / DOWN, 0, 1), k = v > 0 ? 1 - v : u, kh = ease(clamp(k * 1.35, 0, 1)), kv = ease(1 - (1 - k) ** 1.6);   // primero hacia arriba y luego hacia el centro: así no atraviesa edificios
      const az = f.h + Math.PI + (FLAT ? 0 : .5 * ease(clamp(t / f.end, 0, 1))), ph = 1.02; frame(az, ph, asp, f.fitted ? 2 : 24); f.fitted = true; c.copy(f.c); o.copy(c).addScaledVector(Z, f.D);
      l.multiplyScalar(12).add(b); const far = mix(12, b.distanceTo(c), kh); camera.position.set(mix(b.x, o.x, kh ** 1.5), mix(b.y, o.y, kv), mix(b.z, o.z, kh ** 1.5)); l.lerp(c, kh); if (far > 0) camera.lookAt(l);
      camera.fov = mix(fov, 55, kh); H.near(clamp((camera.position.y - S.y) * .03, .3, 8));
      const q = ease(clamp((t - DRAW0) / DRAW, 0, 1)) * (f.lap + 1), sz = asp < 1 ? .045 : .062; lineM.uniforms.uK.value = q; lineM.uniforms.uT.value = t; lineM.uniforms.uA.value = 1 - ease(clamp(v * 1.6, 0, 1));
      for (const m of f.marks) { if (!m.t && q >= m.d && t > DRAW0) { m.p.s.visible = true; sfx(m.end ? 'turboReady' : 'pieza', m.end ? 2 : f.shown++); } if (m.p.s.visible) { m.t += dt; const e = Math.min(1, m.t / .22), z = sz * (m.end ? 1.900 : 1) * (e < 1 ? e * (1.700 - .7 * e) : 1) * (1 - ease(clamp(v * 1.6, 0, 1))); m.p.s.scale.set(z, z, 1); } }
    } else {   // corta: medio giro bajo alrededor del coche
      const k = FLAT ? 0 : 1 - ease(clamp(t / f.end, 0, 1)), dx = b.x - S.x, dz = b.z - S.z, a = Math.atan2(dx, dz) + k * .8, r = Math.hypot(dx, dz) * (1 - .15 * k); l.multiplyScalar(12).add(b); camera.position.set(S.x + Math.sin(a) * r, mix(b.y, Math.max(b.y - 1, S.y + 1.300), k), S.z + Math.cos(a) * r); l.lerp(c.set(S.x, S.y + 1, S.z), k); camera.lookAt(l);
    }
    camera.updateProjectionMatrix(); H.sky.position.copy(camera.position);
    const n = Math.ceil((f.end - t) / BEAT); if (n < f.n && n <= 3) { f.n = n; if (n > 0) { num.textContent = n; num.className = ''; void num.offsetWidth; num.className = 'on'; el.classList.add('cnt'); sfx('count', n); } }
    if (t >= f.end) { const h = f.h; stop(); H.go(h); sfx('count', 0); el.hidden = false; el.className = 'ya'; num.textContent = '¡YA!'; num.className = ''; void num.offsetWidth; num.className = 'on'; clearTimeout(ya); ya = setTimeout(() => { if (!f) { el.hidden = true; el.className = ''; } }, 700); }
  }
  return {
    start, step, stop, skip, get on() { return !!f?.put; }, get busy() { return !!f; }, get t() { return f ? f.t : null; },
    key(e) {   // solo pasan las de conducir (lo que lleves pulsado vale al arrancar) y el sonido
      if (!f?.put || e.type !== 'keydown' || DRIVE.test(e.code) || e.metaKey || e.ctrlKey) return;
      e.stopImmediatePropagation(); e.preventDefault(); if (SKIP.test(e.code) && !e.repeat) skip();
    },
  };
}
