// Drift Flip · contenidos de minimapa en prueba (?mm=1..5). El marco no cambia: solo lo que se dibuja dentro.
// Cada estilo hornea una vez el mapa entero en un lienzo (2 px/m) y en cada fotograma se recorta girado bajo el coche;
// encima van la ruta, la pieza siguiente, letras, objetivos y el coche.
//  1 GTA: calles, manzanas por barrio, edificios, agua y ruta GPS
//  2 RELIEVE: plano cenital con la altura en grises y sombra (dónde puedes subir)
//  3 FOTO: vista aérea real del mundo 3D renderizada desde arriba
//  4 ICONOS: solo lo jugable (rampas con flecha, cuartos de tubo, plataformas, barras con su entrada)
//  5 CIRCUITO: las piezas de cada zona numeradas y unidas como un trazado de carreras
import * as THREE from 'three';

const TAU = Math.PI * 2, PPM = 2;
const ZG = { parque: '#3f6b45', centro: '#34373e', poligono: '#45403a', puerto: '#3a4250' };   // manzanas estilo GTA (por barrio)

export function createMiniAlt(st, D) {
  // D: { gl, scene, car, S, N, rails, boxes, surfs, AIR, IN, CELL, SOUTH_LIMIT, districtOf, pieces(), pieceAt }
  let bk = null, bkKey = '';
  const bounds = () => {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const b of D.boxes) { if (b.dyn || b.hw > 400) continue; x0 = Math.min(x0, b.x - b.hw); x1 = Math.max(x1, b.x + b.hw); z0 = Math.min(z0, b.z - b.hd); z1 = Math.max(z1, b.z + b.hd); }
    for (const p of D.pieces()) { x0 = Math.min(x0, p.cx - 60); x1 = Math.max(x1, p.cx + 60); z0 = Math.min(z0, p.cz - 60); z1 = Math.max(z1, p.cz + 60); }
    x0 = Math.max(x0, -700); x1 = Math.min(x1, 700); z0 = Math.max(z0, -800); z1 = Math.min(z1, 700);
    return { x0: x0 - 40, z0: z0 - 40, W: Math.ceil((x1 - x0 + 80) * PPM), H: Math.ceil((z1 - z0 + 80) * PPM) };
  };
  // superficies (rampas y cuartos de tubo) en coordenadas del mundo: eje u = hacia donde sube
  const surfQuad = (x, s, u0, u1) => { const ux = s.s, uz = s.c, vx = s.c, vz = -s.s, h = s.w / 2; x.beginPath(); x.moveTo(s.x + ux * u0 - vx * h, s.z + uz * u0 - vz * h); x.lineTo(s.x + ux * u0 + vx * h, s.z + uz * u0 + vz * h); x.lineTo(s.x + ux * u1 + vx * h, s.z + uz * u1 + vz * h); x.lineTo(s.x + ux * u1 - vx * h, s.z + uz * u1 - vz * h); x.closePath(); };
  const railLine = (x, r) => { x.beginPath(); r.segs.forEach((g, k) => { k ? x.lineTo(g.ax, g.az) : x.moveTo(g.ax, g.az); x.lineTo(g.ax + g.dx * g.len, g.az + g.dz * g.len); }); };
  const statics = () => ({ bx: D.boxes.filter(b => !b.dyn && b.hw < 400 && b.h > .25), sf: D.surfs.filter(s => !s.dyn && !s.off), rl: D.rails.filter(r => !r.own && !r.moving) });

  function bakeVector(B) {
    const c = document.createElement('canvas'); c.width = B.W; c.height = B.H; const x = c.getContext('2d');
    x.setTransform(PPM, 0, 0, PPM, -B.x0 * PPM, -B.z0 * PPM);   // dibujar en metros del mundo
    const { bx, sf, rl } = statics(), CELL = D.CELL, IN = D.IN, wx0 = B.x0, wz0 = B.z0, wx1 = B.x0 + B.W / PPM, wz1 = B.z0 + B.H / PPM;
    const sea = !D.AIR.on ? -D.SOUTH_LIMIT : null;
    x.lineCap = x.lineJoin = 'round';
    if (st === 1) {   // GTA
      x.fillStyle = '#1f2226'; x.fillRect(wx0, wz0, wx1 - wx0, wz1 - wz0);
      for (let i = Math.floor(wx0 / CELL); i <= Math.ceil(wx1 / CELL); i++) for (let j = Math.floor(wz0 / CELL); j <= Math.ceil(wz1 / CELL); j++) {
        const cx = i * CELL, cz = j * CELL; x.fillStyle = D.AIR.on ? '#33373c' : ZG[D.districtOf(cx, cz)] || '#34373e'; x.fillRect(cx - CELL / 2 + 9, cz - CELL / 2 + 9, CELL - 18, CELL - 18);
      }
      x.strokeStyle = '#8b9097'; x.lineWidth = 7;   // calles por el margen de las celdas
      for (let i = Math.floor(wx0 / CELL); i <= Math.ceil(wx1 / CELL); i++) { const X = (i + .5) * CELL; x.beginPath(); x.moveTo(X, wz0); x.lineTo(X, sea ?? wz1); x.stroke(); }
      for (let j = Math.floor(wz0 / CELL); j <= Math.ceil(wz1 / CELL); j++) { const Z = (j + .5) * CELL; if (sea != null && Z < sea) continue; x.beginPath(); x.moveTo(wx0, Z); x.lineTo(wx1, Z); x.stroke(); }
      if (sea != null) { x.fillStyle = '#3d6f86'; x.fillRect(wx0, wz0, wx1 - wx0, sea - wz0); }
      for (const b of bx) { x.fillStyle = b.floor ? '#6b7079' : b.h > 6 ? '#575c64' : '#4a4e55'; x.fillRect(b.x - b.hw, b.z - b.hd, b.hw * 2, b.hd * 2); }
      x.fillStyle = '#7d828a'; for (const s of sf) { surfQuad(x, s, 0, s.k === 'k' ? s.L : s.dm); x.fill(); }
      x.strokeStyle = 'rgba(242,194,48,.55)'; x.lineWidth = .8; for (const r of rl) { if (r.sky) continue; railLine(x, r); x.stroke(); }
    } else if (st === 2) {   // RELIEVE
      x.fillStyle = '#ecebe4'; x.fillRect(wx0, wz0, wx1 - wx0, wz1 - wz0);
      if (sea != null) { x.fillStyle = '#c9d3d8'; x.fillRect(wx0, wz0, wx1 - wx0, sea - wz0); x.strokeStyle = 'rgba(17,17,17,.18)'; x.lineWidth = .6; for (let k = wx0 - 800; k < wx1; k += 3) { x.beginPath(); x.moveTo(k, sea); x.lineTo(k + (sea - wz0), wz0); x.stroke(); } }
      const sh = (h) => Math.min(12, h * .35);   // sombra hacia abajo-derecha según la altura
      const sorted = [...bx].sort((a, b) => a.h - b.h);
      x.fillStyle = 'rgba(17,17,17,.18)'; for (const b of sorted) x.fillRect(b.x - b.hw + sh(b.h), b.z - b.hd + sh(b.h), b.hw * 2, b.hd * 2);
      for (const b of sorted) { const k = Math.min(1, b.h / 30), g = Math.round(200 - k * 175); x.fillStyle = `rgb(${g},${g},${g + 4})`; x.fillRect(b.x - b.hw, b.z - b.hd, b.hw * 2, b.hd * 2); }
      for (const s of sf) {   // rampa: degradado de claro (abajo) a oscuro (arriba)
        const L = s.k === 'k' ? s.L : s.dm, g = x.createLinearGradient(s.x, s.z, s.x + s.s * L, s.z + s.c * L); g.addColorStop(0, '#d6d6d0'); g.addColorStop(1, s.k === 'q' ? '#222' : '#6a6a6a');
        surfQuad(x, s, 0, L); x.fillStyle = g; x.fill(); x.strokeStyle = 'rgba(17,17,17,.5)'; x.lineWidth = .4; x.stroke();
      }
      x.strokeStyle = '#ff1f3d'; x.lineWidth = .9; for (const r of rl) { if (r.sky) continue; railLine(x, r); x.stroke(); }
    } else if (st === 4) {   // ICONOS
      x.fillStyle = '#141416'; x.fillRect(wx0, wz0, wx1 - wx0, wz1 - wz0);
      if (sea != null) { x.fillStyle = '#1d2a33'; x.fillRect(wx0, wz0, wx1 - wx0, sea - wz0); }
      x.strokeStyle = 'rgba(255,255,255,.13)'; x.lineWidth = .6; for (const b of bx) if (!b.floor) x.strokeRect(b.x - b.hw, b.z - b.hd, b.hw * 2, b.hd * 2);
      x.strokeStyle = '#fff'; x.lineWidth = 1.1; for (const b of bx) if (b.floor) { x.strokeRect(b.x - b.hw, b.z - b.hd, b.hw * 2, b.hd * 2); }
      for (const s of sf) {
        const L = s.k === 'k' ? s.L : s.dm, ux = s.s, uz = s.c, vx = s.c, vz = -s.s, h = Math.min(s.w / 2, 3.2);
        if (s.k === 'k') {   // flecha ^ en el sentido del salto
          x.strokeStyle = s.H > 2.2 ? '#ff1f3d' : '#fff'; x.lineWidth = 1.6;
          for (const f of [.35, .8]) { const mx = s.x + ux * L * f, mz = s.z + uz * L * f; x.beginPath(); x.moveTo(mx - vx * h - ux * 2.2, mz - vz * h - uz * 2.2); x.lineTo(mx, mz); x.lineTo(mx + vx * h - ux * 2.2, mz + vz * h - uz * 2.2); x.stroke(); }
        } else { surfQuad(x, s, L * .55, L); x.fillStyle = 'rgba(255,31,61,.85)'; x.fill(); }   // cuarto de tubo: pared roja
      }
      for (const r of rl) { if (r.sky) continue; x.strokeStyle = '#f2c230'; x.lineWidth = 1.1; railLine(x, r); x.stroke(); const g = r.segs[0]; if (g) { x.fillStyle = '#f2c230'; x.beginPath(); x.arc(g.ax, g.az, 1.6, 0, TAU); x.fill(); } }
    } else {   // CIRCUITO
      x.fillStyle = '#18181b'; x.fillRect(wx0, wz0, wx1 - wx0, wz1 - wz0);
      if (sea != null) { x.fillStyle = '#1e2530'; x.fillRect(wx0, wz0, wx1 - wx0, sea - wz0); }
      x.fillStyle = 'rgba(255,255,255,.06)'; for (const b of bx) x.fillRect(b.x - b.hw, b.z - b.hd, b.hw * 2, b.hd * 2);
      x.strokeStyle = 'rgba(255,255,255,.12)'; x.lineWidth = .6; for (const r of rl) { railLine(x, r); x.stroke(); }
      // trazado: entrada → centro → entrada de la siguiente, como una pista
      const P = D.pieces(), path = p => { x.moveTo(p.entry.x, p.entry.z); x.lineTo(p.cx, p.cz); if (p.next && p.next.zone === p.zone) x.lineTo(p.next.entry.x, p.next.entry.z); else x.lineTo(p.cx + p.dout[0] * IN, p.cz + p.dout[1] * IN); };
      x.strokeStyle = '#111'; x.lineWidth = 9; x.beginPath(); P.forEach(path); x.stroke();
      x.strokeStyle = '#e8e8e8'; x.lineWidth = 6; x.beginPath(); P.forEach(path); x.stroke();
      x.strokeStyle = '#111'; x.lineWidth = .8; x.setLineDash([3, 3]); x.beginPath(); P.forEach(path); x.stroke(); x.setLineDash([]);
    }
    return c;
  }

  function bakePhoto(B) {   // render ortográfico desde arriba, sin niebla ni coche
    const { gl, scene, car } = D, W = Math.min(B.W, 2048), H = Math.min(B.H, 2048), sx = W / B.W, sz = H / B.H;
    const wW = B.W / PPM, wH = B.H / PPM, cx = B.x0 + wW / 2, cz = B.z0 + wH / 2;
    const cam = new THREE.OrthographicCamera(-wW / 2, wW / 2, wH / 2, -wH / 2, 1, 2000); cam.position.set(cx, 900, cz); cam.up.set(0, 0, -1); cam.lookAt(cx, 0, cz);
    const rt = new THREE.WebGLRenderTarget(W, H), px = new Uint8Array(W * H * 4), prev = gl.getRenderTarget(), fn = scene.fog && scene.fog.near, ff = scene.fog && scene.fog.far, cv = car.visible;
    if (scene.fog) { scene.fog.near = 1e5; scene.fog.far = 2e5; } car.visible = false;
    gl.setRenderTarget(rt); gl.render(scene, cam); gl.readRenderTargetPixels(rt, 0, 0, W, H, px); gl.setRenderTarget(prev); rt.dispose();
    if (scene.fog) { scene.fog.near = fn; scene.fog.far = ff; } car.visible = cv;
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), im = x.createImageData(W, H);
    for (let y = 0; y < H; y++) im.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);   // filas de abajo arriba
    x.putImageData(im, 0, 0);
    c.ppmX = PPM * sx; c.ppmZ = PPM * sz; return c;
  }

  function base(x, MMS, R0) {
    const key = (D.AIR.on ? 'a' : 'c') + D.pieces().length;
    if (key !== bkKey) { const B = bounds(); bk = { B, c: st === 3 ? bakePhoto(B) : bakeVector(B) }; bkKey = key; }
    const { S } = D, s = MMS / (2 * R0), fx = Math.sin(S.yaw), fz = Math.cos(S.yaw), o = MMS / 2, B = bk.B, pX = bk.c.ppmX || PPM, pZ = bk.c.ppmZ || PPM;
    x.fillStyle = st === 2 ? '#ecebe4' : '#18181b'; x.fillRect(0, 0, MMS, MMS);
    x.save(); x.imageSmoothingEnabled = true;
    x.setTransform(-fz * s / pX, -fx * s / pX, fx * s / pZ, -fz * s / pZ, o + s * (-fz * (B.x0 - S.x) + fx * (B.z0 - S.z)), o + s * (-fx * (B.x0 - S.x) - fz * (B.z0 - S.z)));
    x.drawImage(bk.c, 0, 0); x.restore();
  }
  return { base, R0: st === 5 ? 130 : st === 1 ? 110 : 95, light: st === 2 };
}
