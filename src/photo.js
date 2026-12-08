// Drift Flip · Modo foto (F: cámara libre + captura PNG nítida) y modo volar de depuración (N).
export function createPhoto({ canvas, phEl, rpfEl, scene, camera, sky, camPos, car, K, pressed, V, clamp, groundH, AU, homeLook, filtLook, setLook, nextFilt, resetFilt, pop, canOpen, isReplay }) {
  let PH = null, FLY = null;

  function togglePhoto(on = !PH) {
    if (on) {
      if (!canOpen() || FLY) return;
      const dx = camera.position.x - car.position.x, dz = camera.position.z - car.position.z;
      PH = { yaw: Math.atan2(dx, dz), pitch: .22, dist: clamp(Math.hypot(dx, dz), 4, 30), ptr: new Map(), pd: 0, snap: false };
    } else PH = null;
    if (!isReplay()) resetFilt();
    setLook(PH || isReplay() ? filtLook() : homeLook());
    document.body.classList.toggle('photo', !!PH);
    phEl.hidden = !PH;
    for (const k in pressed) pressed[k] = false;
    for (const k in K) K[k] = false;
    AU.sfx('ui', on ? 'open' : 'close');
  }

  function photoCam(dt) {
    const r = dt * 1.6;
    if (K.ArrowLeft || K.KeyA) PH.yaw -= r;
    if (K.ArrowRight || K.KeyD) PH.yaw += r;
    if (K.ArrowUp || K.KeyW) PH.dist = Math.max(2.5, PH.dist - dt * 8);
    if (K.ArrowDown || K.KeyS) PH.dist = Math.min(40, PH.dist + dt * 8);
    if (K.KeyQ) PH.pitch = Math.min(1.45, PH.pitch + r * .6);
    if (K.KeyE) PH.pitch = Math.max(-.3, PH.pitch - r * .6);
    const t = car.position, cp = Math.cos(PH.pitch), cx = t.x + Math.sin(PH.yaw) * cp * PH.dist, cz = t.z + Math.cos(PH.yaw) * cp * PH.dist;
    camera.position.set(cx, Math.max(groundH(cx, cz, t.y + 1) + .3, t.y + .8 + Math.sin(PH.pitch) * PH.dist), cz);
    camera.lookAt(t.x, t.y + .8, t.z);
    sky.position.copy(camera.position);
  }

  function savePhoto() {
    const k = Math.max(1, Math.ceil(1080 / canvas.height)), c = document.createElement('canvas');
    c.width = canvas.width * k; c.height = canvas.height * k;
    const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(canvas, 0, 0, c.width, c.height);
    x.font = 16 * k + "px 'Dela Gothic One', sans-serif"; x.textAlign = 'right';
    x.fillStyle = '#0f0f1b'; x.fillText('DRIFT FLIP', c.width - 12 * k, c.height - 10 * k);
    x.fillStyle = '#d83a4a'; x.fillText('DRIFT FLIP', c.width - 12 * k, c.height - 12 * k);
    phEl.classList.remove('fl'); void phEl.offsetWidth; phEl.classList.add('fl'); AU.sfx('ui', 'save');
    c.toBlob(b => {
      const name = 'driftflip-' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.png';
      const f = new File([b], name, { type: 'image/png' });
      const dl = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
      if (document.body.classList.contains('touch') && navigator.canShare?.({ files: [f] })) navigator.share({ files: [f] }).catch(e => e.name !== 'AbortError' && dl());
      else dl();
    }, 'image/png');
  }

  function toggleFly(on = !FLY) {
    if (on) {
      if (!canOpen() || PH) return;
      const d = camera.getWorldDirection(V(0, 0, 0));
      FLY = { yaw: Math.atan2(-d.x, -d.z), pitch: Math.asin(clamp(d.y, -1, 1)), speed: 40 };
      scene.fog.far = 4000; scene.fog.near = 1500; camera.far = 6000; camera.updateProjectionMatrix();
    } else {
      FLY = null;
      if (document.pointerLockElement) document.exitPointerLock();
      camera.far = 2000; camera.updateProjectionMatrix(); setLook(homeLook()); camPos.copy(camera.position);
    }
    for (const k in pressed) pressed[k] = false;
    for (const k in K) K[k] = false;
    pop(on ? 'MODO VOLAR · N para salir' : 'MODO VOLAR OFF', '#fff');
  }

  function flyCam(dt) {
    const r = dt * 1.8;
    if (K.ArrowLeft) FLY.yaw += r;
    if (K.ArrowRight) FLY.yaw -= r;
    if (K.ArrowUp) FLY.pitch += r * .7;
    if (K.ArrowDown) FLY.pitch -= r * .7;
    FLY.pitch = clamp(FLY.pitch, -1.55, 1.55);
    const v = FLY.speed * (K.ShiftLeft || K.ShiftRight ? 4 : 1) * dt, sy = Math.sin(FLY.yaw), cy = Math.cos(FLY.yaw);
    const f = (K.KeyW ? 1 : 0) - (K.KeyS ? 1 : 0), s = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0), u = (K.KeyE || K.Space ? 1 : 0) - (K.KeyQ || K.ControlLeft ? 1 : 0);
    const cp = Math.cos(FLY.pitch), P = camera.position;
    P.x += (-sy * cp * f + cy * s) * v; P.z += (-cy * cp * f - sy * s) * v; P.y += (Math.sin(FLY.pitch) * f + u) * v;
    P.y = Math.max(P.y, groundH(P.x, P.z, P.y) + .5);
    camera.rotation.set(FLY.pitch, FLY.yaw, 0, 'YXZ');
    if (camera.fov !== 62) { camera.fov = 62; camera.updateProjectionMatrix(); }
    sky.position.copy(P);
  }

  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', e => { if (!PH) return; PH.ptr.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); PH.pd = 0; });
  canvas.addEventListener('pointermove', e => {
    if (!PH || !PH.ptr.has(e.pointerId)) return;
    const [px, py] = PH.ptr.get(e.pointerId); PH.ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (PH.ptr.size === 1) { PH.yaw -= (e.clientX - px) * .008; PH.pitch = clamp(PH.pitch + (e.clientY - py) * .006, -.3, 1.45); return; }
    const [a, b] = [...PH.ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (PH.pd) PH.dist = clamp(PH.dist * PH.pd / d, 2.5, 40);
    PH.pd = d;
  });
  for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, e => { if (PH) { PH.ptr.delete(e.pointerId); PH.pd = 0; } });
  canvas.addEventListener('wheel', e => {
    if (PH) PH.dist = clamp(PH.dist * (1 + Math.sign(e.deltaY) * .1), 2.5, 40);
    if (FLY) FLY.speed = clamp(FLY.speed * (e.deltaY < 0 ? 1.2 : 1 / 1.2), 2, 600);
  }, { passive: true });
  canvas.addEventListener('click', () => { if (FLY && !document.pointerLockElement) canvas.requestPointerLock?.(); });
  addEventListener('mousemove', e => { if (!FLY || document.pointerLockElement !== canvas) return; FLY.yaw -= e.movementX * .0025; FLY.pitch = clamp(FLY.pitch - e.movementY * .0025, -1.55, 1.55); });
  phEl.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.a === 'snap') PH.snap = true; else if (b.dataset.a === 'filt') nextFilt(); else togglePhoto(false); });
  rpfEl?.addEventListener('click', e => { e.stopPropagation(); if (isReplay()) nextFilt(); });
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    if (PH && e.code === 'KeyT') nextFilt();
    else if (e.code === 'KeyF') togglePhoto();
    else if (PH && e.code === 'Escape') togglePhoto(false);
    else if (PH && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); PH.snap = true; }
    else if (e.code === 'KeyN') toggleFly();
    else if (FLY && e.code === 'Escape' && !document.pointerLockElement) toggleFly(false);
  });

  return {
    get ph() { return PH; },
    get fly() { return FLY; },
    togglePhoto, photoCam, savePhoto, toggleFly, flyCam,
  };
}
