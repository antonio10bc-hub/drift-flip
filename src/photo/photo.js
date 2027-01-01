// Drift Flip · Modo foto (F: cámara libre + captura PNG nítida) y modo volar de depuración (N).
import { FRAMES, drawFrame, frameFont } from './photo-frames.js';
import { V } from '../core/vec.js';
import { clamp } from '../core/math.js';
import { LIVE } from '../game/state.js';

export function createPhoto({ canvas, phEl, rpfEl, scene, camera, sky, camPos, car, K, pressed, groundH, AU, homeLook, filtLook, setLook, nextFilt, resetFilt, pop, canOpen, isReplay, wheels, post, studio, studioAim, hd, present, stepTime, timeLabel, album, scan, hunt, place, info, lights, recopy, carFx, dropHere }) {
  // album: src/photo/album.js · scan({ frame, fish }): qué cazable sale (src/photo/caza.js) · hunt: la lista · place(): dónde estás
  let PH = null, FLY = null, aimT = 0, last = null, svT = 0;
  const flEl = document.getElementById('flyh'); flEl.addEventListener('click', e => { e.stopPropagation(); const b = e.target.closest('button'); if (!b) return; b.blur(); if (b.dataset.a === 'go') land(); else toggleFly(false); });
  const hitEl = phEl.querySelector('.hit'), svEl = phEl.querySelector('.sv'), frEl = phEl.querySelector('.phfr'), foEl = phEl.querySelector('.phfo'), NAME = Object.fromEntries(hunt.map(c => [c.id, c.name]));
  // extras de la foto: ángulos rápidos, estudio (fondo liso y suelo que refleja), desenfoque y ojo de pez
  const FX = { ang: -1, std: 0, dof: 0, fish: 0, hd: 0, vert: 0, mot: 0, light: 0, frame: 0, grid: 0, foc: null, fov0: 62, steer: [] };   // vert: foto vertical 9:16 (recorte central, para móvil) · hd: sin el píxel gordo · foc: punto tocado para enfocar (0-1)
  const FISH = [['NO', 0, 1], ['SUAVE', 92, .7], ['MEDIO', 118, .5], ['EXTREMO', 140, .36]];   // campo de visión y cuánto se arrima la cámara, como en los vídeos de skate
  const MOT = [['NO', 0], ['SUAVE', .7], ['FUERTE', 2]], LIGHT = ['AUTO', 'SÍ', 'FRENANDO', 'NO'];   // barrido: metros que corre el mundo mientras se abre el obturador
  const ANG = [['3/4 FRONTAL', .62, .16], ['PERFIL', Math.PI / 2, .06], ['TRASERA', Math.PI - .55, .2], ['CENITAL', Math.PI, 1.45]];
  const STD = ['NO', 'BLANCO', 'NEGRO', 'ROJO', 'AZUL', 'MENTA'], DOF = [['NO', 0], ['SUAVE', 3.5], ['FUERTE', 7]];
  const btn = a => phEl.querySelector(`[data-a=${a}]`);
  function fxSync() {
    btn('ang').textContent = 'ÁNGULO · ' + (FX.ang < 0 ? 'LIBRE' : ANG[FX.ang][0]);
    if (btn('time') && timeLabel) btn('time').textContent = 'HORA · ' + timeLabel(); if (btn('time')) btn('time').disabled = FX.std > 0;   // el estudio tiene su propia luz
    btn('std').textContent = 'ESTUDIO · ' + STD[FX.std]; btn('std').classList.toggle('on', FX.std > 0);
    btn('dof').textContent = 'DESENFOQUE · ' + DOF[FX.dof][0]; btn('dof').classList.toggle('on', FX.dof > 0);
    btn('fish').textContent = 'OJO DE PEZ · ' + FISH[FX.fish][0]; btn('fish').classList.toggle('on', !!FX.fish);
    btn('mot').textContent = 'BARRIDO · ' + MOT[FX.mot][0]; btn('mot').classList.toggle('on', FX.mot > 0);
    btn('light').textContent = 'LUCES · ' + LIGHT[FX.light]; btn('light').classList.toggle('on', FX.light > 0);
    btn('frame').textContent = 'MARCO · ' + FRAMES[FX.frame]; btn('frame').classList.toggle('on', FX.frame > 0);
    btn('dron').hidden = !LIVE.DRONE?.shown; btn('dron').textContent = 'DRON · ' + (LIVE.DRONE?.hide ? 'NO' : 'SÍ'); btn('dron').classList.toggle('on', !LIVE.DRONE?.hide);
    btn('grid').textContent = 'GUÍAS · ' + (FX.grid ? 'SÍ' : 'NO'); btn('grid').classList.toggle('on', !!FX.grid); phEl.classList.toggle('grid', !!FX.grid);
    btn('hd').textContent = 'CALIDAD · ' + (FX.hd ? 'HD' : 'PÍXEL'); btn('hd').classList.toggle('on', !!FX.hd);
    btn('fmt').textContent = 'FORMATO · ' + (FX.vert ? 'VERTICAL' : 'HORIZONTAL'); btn('fmt').classList.toggle('on', !!FX.vert); phEl.classList.toggle('vert', !!FX.vert);
    post.uniforms.uDof.value = DOF[FX.dof][1] * (FX.hd ? 1.25 : 1);
    camera.fov = FISH[FX.fish][1] || FX.fov0; camera.updateProjectionMatrix(); hd(FX.hd, FX.fish); carFx(MOT[FX.mot][1]); lights(FX.light); preview();
    post.uniforms.uFocP.value.set(...(FX.foc || [-1, -1]));
  }
  function preview() {   // el marco, en el visor, sobre lo que se va a guardar
    frEl.hidden = !FX.frame; if (!FX.frame) return; const W = innerWidth, H = innerHeight, w = FX.vert ? Math.min(W, H * 9 / 16) : W, r = Math.min(2, devicePixelRatio);
    frEl.width = Math.round(w * r); frEl.height = Math.round(H * r); frEl.style.width = w + 'px'; const draw = () => { const x = frEl.getContext('2d'); x.clearRect(0, 0, frEl.width, frEl.height); drawFrame(x, frEl.width, frEl.height, FX.frame, info()); }; draw(); frameFont()?.then(() => { if (PH && FX.frame) draw(); });
  }
  const center = () => { PH.px = PH.py = PH.roll = 0; FX.foc = null; fxSync(); AU.sfx('ui', 'click'); };
  const bare = on => { phEl.classList.toggle('bare', on); };
  function focusAt(cx, cy) {   // tocar para enfocar; en el coche, todo él nítido
    FX.foc = [cx / innerWidth, 1 - cy / innerHeight]; if (!FX.dof) FX.dof = 1; fxSync(); AU.sfx('ui', 'click');
    foEl.style.left = cx + 'px'; foEl.style.top = cy + 'px'; foEl.classList.remove('go'); void foEl.offsetWidth; foEl.classList.add('go');
  }
  function setAng(i) {   // relativo al coche: el giro lo hace photoCam poco a poco
    FX.ang = i; const [, a, p] = ANG[i]; let y = car.rotation.y + a; y = PH.yaw + Math.atan2(Math.sin(y - PH.yaw), Math.cos(y - PH.yaw));
    PH.to = { yaw: y, pitch: p, dist: i === 3 ? Math.max(9, Math.min(PH.dist, 14)) : Math.min(Math.max(PH.dist, 6), 9) }; fxSync(); AU.sfx('ui', 'click');
  }
  function fxAct(a) {
    if (!PH) return;
    if (a === 'ang') setAng((FX.ang + 1) % ANG.length);
    else if (a === 'time') { if (FX.std) return; stepTime?.(); fxSync(); AU.sfx('ui', 'click'); }
    else if (a === 'std') { FX.std = (FX.std + 1) % STD.length; studio(FX.std - 1); fxSync(); AU.sfx('ui', 'click'); }
    else if (a === 'fmt') { FX.vert = FX.vert ? 0 : 1; fxSync(); AU.sfx('ui', 'click'); }
    else if (a === 'dof') { FX.dof = (FX.dof + 1) % DOF.length; fxSync(); AU.sfx('ui', 'click'); }
    else if (a === 'hd') { FX.hd = FX.hd ? 0 : 1; fxSync(); AU.sfx('ui', 'click'); }
    else if (a === 'mot') { FX.mot = (FX.mot + 1) % MOT.length; fxSync(); AU.sfx('ui', 'click'); }
    else if (a === 'light') { FX.light = (FX.light + 1) % LIGHT.length; fxSync(); AU.sfx('ui', 'click'); }
    else if (a === 'frame') { FX.frame = (FX.frame + 1) % FRAMES.length; fxSync(); AU.sfx('ui', 'click'); }
    else if (a === 'dron') { const D = LIVE.DRONE; if (!D?.shown) return; D.hide = !D.hide; recopy(); fxSync(); AU.sfx('ui', 'click'); }   // el coche solo, flotando
    else if (a === 'grid') { FX.grid = FX.grid ? 0 : 1; fxSync(); AU.sfx('ui', 'click'); }
    else if (a === 'mid') center();
    else if (a === 'hide') { bare(!phEl.classList.contains('bare')); AU.sfx('ui', 'click'); }
    else if (a === 'fish') { const k = FISH[FX.fish][2]; FX.fish = (FX.fish + 1) % FISH.length; PH.to = { yaw: PH.yaw, pitch: PH.pitch, dist: clamp(PH.dist * FISH[FX.fish][2] / k, 2.5, 40) }; fxSync(); AU.sfx('ui', 'click'); }
  }

  function togglePhoto(on = !PH) {
    if (on) {
      if (!canOpen() || FLY) return;
      const dx = camera.position.x - car.position.x, dz = camera.position.z - car.position.z;
      PH = { yaw: Math.atan2(dx, dz), pitch: .22, dist: clamp(Math.hypot(dx, dz), 4, 30), ptr: new Map(), pd: 0, snap: false, to: null, px: 0, py: 0, roll: 0 }; FX.foc = null; bare(false);
      if (document.body.classList.contains('touch')) phEl.querySelector('.ht').textContent = 'UN DEDO: GIRA · DOS DEDOS: ZOOM Y ENCUADRE · TOCA: ENFOCA';
      FX.fov0 = camera.fov; FX.ang = -1;
      FX.steer = wheels.filter(w => w.front).map(w => [w, w.piv.rotation.y]);   // ruedas delanteras giradas: pose de catálogo
      for (const [w, r] of FX.steer) if (Math.abs(r) < .05) w.piv.rotation.y = .3;
      fxSync(); if (FX.std) studio(FX.std - 1);
    } else {
      PH = null; if (LIVE.DRONE) LIVE.DRONE.hide = false; for (const [w, r] of FX.steer) w.piv.rotation.y = r;
      studio(-1); hd(0); lights(0); carFx(0); post.uniforms.uDof.value = 0; camera.fov = FX.fov0; camera.updateProjectionMatrix();
    }
    if (!isReplay()) resetFilt();
    setLook(PH || isReplay() ? filtLook() : homeLook());
    document.body.classList.toggle('photo', !!PH);
    phEl.hidden = !PH; hitEl.hidden = svEl.hidden = true; aimT = 0; last = null;
    for (const k in pressed) pressed[k] = false;
    for (const k in K) K[k] = false;
    AU.sfx('ui', on ? 'open' : 'close');
  }

  function photoCam(dt) {
    const r = dt * 1.6;
    if (PH.to) { const k = Math.min(1, dt * 6), T = PH.to; PH.yaw += (T.yaw - PH.yaw) * k; PH.pitch += (T.pitch - PH.pitch) * k; PH.dist += (T.dist - PH.dist) * k;
      if (Math.abs(T.yaw - PH.yaw) + Math.abs(T.pitch - PH.pitch) + Math.abs(T.dist - PH.dist) < .01) PH.to = null; }
    if (K.ArrowLeft || K.KeyA) PH.yaw -= r;
    if (K.ArrowRight || K.KeyD) PH.yaw += r;
    if (K.ArrowUp || K.KeyW) PH.dist = Math.max(2.5, PH.dist - dt * 8);
    if (K.ArrowDown || K.KeyS) PH.dist = Math.min(40, PH.dist + dt * 8);
    if (K.KeyQ) PH.pitch = Math.min(1.45, PH.pitch + r * .6);
    if (K.KeyE) PH.pitch = Math.max(-.3, PH.pitch - r * .6);
    const t = car.position, cp = Math.cos(PH.pitch), cx = t.x + Math.sin(PH.yaw) * cp * PH.dist, cz = t.z + Math.cos(PH.yaw) * cp * PH.dist;
    camera.position.set(cx, Math.max(groundH(cx, cz, t.y + 1) + .3, t.y + .8 + Math.sin(PH.pitch) * PH.dist), cz);
    camera.lookAt(t.x, t.y + .8, t.z);
    const m = dt * .5 * PH.dist, lim = PH.dist * .8;   // encuadre: la cámara se corre de lado sin girar, así el coche sale del centro
    if (K.KeyJ) PH.px += m; if (K.KeyL) PH.px -= m; if (K.KeyI) PH.py -= m; if (K.KeyK) PH.py += m; if (K.KeyZ) PH.roll += dt * .6; if (K.KeyX) PH.roll -= dt * .6;
    PH.px = clamp(PH.px, -lim, lim); PH.py = clamp(PH.py, -lim, lim); PH.roll = clamp(PH.roll, -.8, .8);
    if (PH.px || PH.py) { camera.translateX(PH.px); camera.translateY(PH.py); const p = camera.position; p.y = Math.max(p.y, groundH(p.x, p.z, t.y + 1) + .3); }
    if (PH.roll) camera.rotateZ(PH.roll);
    sky.position.copy(camera.position); if (FX.std) studioAim(PH.yaw);
    if ((aimT -= dt) <= 0) { aimT = .25; aim(); }
    if (FX.dof) post.uniforms.uFocus.value = 1 / Math.max(1, camera.position.distanceTo(t) - .3);   // enfoca el coche
  }

  // lo cazable que sale ahora en el encuadre (en el estudio no hay mundo)
  const framed = () => FX.std ? [] : scan({ frame: FX.vert ? Math.min(1, canvas.height * 9 / 16 / canvas.width) : 1, fish: +!!FX.fish });
  function aim() {   // en el visor: lo que tienes a tiro y aún no has cazado
    const L = framed().filter(h => !album.hunted.has(h.id)); hitEl.hidden = !L.length; if (L.length) { const s = 'A TIRO · ' + L.map(h => NAME[h.id]).join(' · '); if (hitEl.dataset.s !== s) hitEl.textContent = hitEl.dataset.s = s; }
  }
  function saved(cv, fresh) {   // aviso con la foto recién hecha: al álbum, y a mano para descargarla
    shareBtn(); svEl.hidden = false; svEl.classList.toggle('hunt', fresh.length > 0); void svEl.offsetWidth;
    const m = svEl.querySelector('canvas'); m.height = 90; m.width = Math.round(90 * cv.width / cv.height); m.getContext('2d').drawImage(cv, 0, 0, m.width, m.height);
    svEl.querySelector('b').textContent = fresh.length ? '¡CAZADA! ' + fresh.map(h => NAME[h]).join(' · ') : 'GUARDADA EN EL ÁLBUM';
    svEl.querySelector('small').textContent = 'LA CAZA ' + album.hunted.size + '/' + hunt.length;
    clearTimeout(svT); svT = setTimeout(() => { svEl.hidden = true; }, fresh.length ? 8500 : 7000);
    if (fresh.length) { AU.sfx('ui', 'open'); hitEl.hidden = true; }
  }

  function savePhoto() {
    const hits = framed(), id = Date.now(), at = place();   // lo que sale, en el mismo instante del disparo
    if (FX.hd) { hd(2, FX.fish); present(); }   // HD: se dibuja otra vez, más grande, solo para la foto
    const H = canvas.height, W = FX.vert ? Math.min(canvas.width, Math.round(H * 9 / 16)) : canvas.width, sx = (canvas.width - W) >> 1;   // vertical: el recorte 9:16 del centro (lo que marca el visor)
    const tall = W < H, s = FX.hd ? Math.min(1, (tall ? 1920 : 1440) / H) : Math.max(1, Math.ceil((FX.vert ? 1920 : 1080) / H)), c = document.createElement('canvas');
    c.width = Math.round(W * s); c.height = Math.round(H * s); const k = FX.hd ? c.height / 720 : s;   // k: tamaño de la firma
    const x = c.getContext('2d'); x.imageSmoothingEnabled = !!FX.hd; x.imageSmoothingQuality = 'high'; x.drawImage(canvas, sx, 0, W, H, 0, 0, c.width, c.height);
    if (FX.hd) { hd(1, FX.fish); present(); }
    if (FX.frame) drawFrame(x, c.width, c.height, FX.frame, info());   // el marco ya lleva el nombre del juego
    else {
    x.font = 16 * k + "px 'Dela Gothic One', sans-serif"; x.textAlign = 'right';
    x.fillStyle = '#0f0f1b'; x.fillText('DRIFT FLIP', c.width - 12 * k, c.height - 10 * k);
    x.fillStyle = '#d83a4a'; x.fillText('DRIFT FLIP', c.width - 12 * k, c.height - 12 * k);
    }
    phEl.classList.remove('fl'); void phEl.offsetWidth; phEl.classList.add('fl'); AU.sfx('ui', 'save');
    c.toBlob(async b => {
      if (!b) return; const f = album.file(b, id);
      try { const fresh = await album.add(c, b, { place: at, hits }); last = f; if (PH) saved(c, fresh); }
      catch (e) { album.send(f); pop('NO CABE EN EL ÁLBUM: DESCARGADA', '#fff'); }   // sin sitio o en privado: como siempre, al ordenador
    }, 'image/png');
  }

  // en el móvil, DESCARGAR ya abre la hoja de compartir; en el ordenador, compartir si el navegador sabe y, si no, copiar la imagen
  const canSend = f => !!navigator.canShare?.({ files: [f] }), canCopy = !!(navigator.clipboard?.write && window.ClipboardItem);
  function shareBtn() { const touch = document.body.classList.contains('touch') && canSend(last), s = btn('share'); s.hidden = touch || !(canSend(last) || canCopy); s.textContent = canSend(last) ? 'COMPARTIR' : 'COPIAR'; btn('dl').textContent = touch ? 'COMPARTIR' : 'DESCARGAR'; }
  async function share(b) {
    if (!last) return; clearTimeout(svT); svT = setTimeout(() => { svEl.hidden = true; }, 9000);
    try { if (canSend(last)) await navigator.share({ files: [last] }); else { await navigator.clipboard.write([new ClipboardItem({ 'image/png': last })]); b.textContent = 'COPIADA'; } }
    catch (e) { if (e.name !== 'AbortError') album.send(last); }   // si no se puede, al menos se descarga
  }

  function toggleFly(on = !FLY) {
    if (on) {
      if (!canOpen() || PH) return;
      const d = camera.getWorldDirection(V(0, 0, 0));
      FLY = { yaw: Math.atan2(-d.x, -d.z), pitch: Math.asin(clamp(d.y, -1, 1)), speed: 115 };
      scene.fog.far = 4000; scene.fog.near = 1500; camera.far = 6000; camera.updateProjectionMatrix();
    } else {
      FLY = null;
      if (document.pointerLockElement) document.exitPointerLock();
      camera.far = 2000; camera.updateProjectionMatrix(); setLook(homeLook()); camPos.copy(camera.position);
    }
    flEl.hidden = !on;
    for (const k in pressed) pressed[k] = false;
    for (const k in K) K[k] = false;
    pop(on ? 'MODO VOLAR' : 'MODO VOLAR OFF', '#fff');
  }
  function land() {   // el coche aparece donde está la cámara, mirando a donde miras, y se sigue jugando desde ahí
    if (!FLY || !canOpen()) return; const p = camera.position, at = { x: p.x, y: p.y, z: p.z, yaw: Math.atan2(-Math.sin(FLY.yaw), -Math.cos(FLY.yaw)) };
    if (dropHere(at, () => toggleFly(false))) pop('SIGUES DESDE AQUÍ', '#fff');
  }

  function flyCam(dt) {
    const r = dt * 2.2;
    if (K.ArrowLeft) FLY.yaw += r;
    if (K.ArrowRight) FLY.yaw -= r;
    if (K.ArrowUp) FLY.pitch += r * .75;
    if (K.ArrowDown) FLY.pitch -= r * .75;
    FLY.pitch = clamp(FLY.pitch, -1.55, 1.55);
    const mult = (K.ShiftLeft || K.ShiftRight) ? 4 : (K.AltLeft || K.AltRight) ? .25 : 1;
    const v = FLY.speed * mult * dt, sy = Math.sin(FLY.yaw), cy = Math.cos(FLY.yaw);
    const f = (K.KeyW ? 1 : 0) - (K.KeyS ? 1 : 0), s = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0), u = (K.KeyE || K.Space ? 1 : 0) - (K.KeyQ || K.ControlLeft ? 1 : 0);
    const cp = Math.cos(FLY.pitch), P = camera.position;
    P.x += (-sy * cp * f + cy * s) * v; P.z += (-cy * cp * f - sy * s) * v; P.y += (Math.sin(FLY.pitch) * f + u) * v;
    P.y = Math.max(P.y, groundH(P.x, P.z, P.y) + .5);
    camera.rotation.set(FLY.pitch, FLY.yaw, 0, 'YXZ');
    if (camera.fov !== 62) { camera.fov = 62; camera.updateProjectionMatrix(); }
    sky.position.copy(P);
  }

  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', e => { if (!PH) return; PH.to = null; PH.ptr.set(e.pointerId, [e.clientX, e.clientY]); PH.pan = e.button === 2 || e.shiftKey; PH.tap = PH.ptr.size === 1 && !e.button && !PH.pan ? [e.clientX, e.clientY, performance.now()] : null; canvas.setPointerCapture(e.pointerId); PH.pd = 0; });
  canvas.addEventListener('pointermove', e => {
    if (!PH || !PH.ptr.has(e.pointerId)) return;
    const [px, py] = PH.ptr.get(e.pointerId); PH.ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (PH.tap && Math.hypot(e.clientX - PH.tap[0], e.clientY - PH.tap[1]) > 7) PH.tap = null;
    const mm = Math.tan(camera.fov * Math.PI / 360) * 2 * PH.dist / innerHeight;   // metros por píxel a la altura del coche
    if (PH.ptr.size === 1 && PH.pan) { PH.px -= (e.clientX - px) * mm; PH.py += (e.clientY - py) * mm; return; }
    if (PH.ptr.size === 1) { PH.yaw -= (e.clientX - px) * .008; PH.pitch = clamp(PH.pitch + (e.clientY - py) * .006, -.3, 1.45); return; }
    const [a, b] = [...PH.ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), an = Math.atan2(b[1] - a[1], b[0] - a[0]);   // dos dedos: pellizcar acerca, arrastrar encuadra y girarlos inclina
    if (PH.pd) { PH.dist = clamp(PH.dist * PH.pd / d, 2.5, 40); PH.roll += Math.atan2(Math.sin(an - PH.an), Math.cos(an - PH.an)); PH.px -= (e.clientX - px) * mm / 2; PH.py += (e.clientY - py) * mm / 2; }
    PH.pd = d; PH.an = an;
  });
  canvas.addEventListener('contextmenu', e => { if (PH) e.preventDefault(); });
  canvas.addEventListener('pointerup', e => { const p = PH?.tap; if (!p || performance.now() - p[2] > 350) return; PH.tap = null; if (phEl.classList.contains('bare')) bare(false); else focusAt(e.clientX, e.clientY); });
  addEventListener('resize', () => { if (PH) preview(); });
  for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, e => { if (PH) { PH.ptr.delete(e.pointerId); PH.pd = 0; } });
  canvas.addEventListener('wheel', e => {
    if (PH) PH.dist = clamp(PH.dist * (1 + Math.sign(e.deltaY) * .1), 2.5, 40);
    if (FLY) FLY.speed = clamp(FLY.speed * (e.deltaY < 0 ? 1.25 : 1 / 1.25), 5, 1600);
  }, { passive: true });
  canvas.addEventListener('click', () => { if (FLY && !document.pointerLockElement) canvas.requestPointerLock?.(); });
  addEventListener('mousemove', e => { if (!FLY || document.pointerLockElement !== canvas) return; FLY.yaw -= e.movementX * .0025; FLY.pitch = clamp(FLY.pitch - e.movementY * .0025, -1.55, 1.55); });
  phEl.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a; if (a === 'snap') PH.snap = true; else if (a === 'dl') { if (last) album.send(last); } else if (a === 'share') share(b); else if (a === 'filt') nextFilt(); else if (a === 'x') togglePhoto(false); else fxAct(a); });
  rpfEl?.addEventListener('click', e => { e.stopPropagation(); if (isReplay()) nextFilt(); });
  const KEYS = { KeyM: 'mot', KeyP: 'light', KeyY: 'grid', KeyU: 'hide', KeyR: 'mid', Digit5: 'frame', Digit6: 'dron' };
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    if (PH && e.code === 'KeyT') nextFilt();
    else if (e.code === 'KeyF') togglePhoto();
    else if (PH && e.code === 'Escape') togglePhoto(false);
    else if (PH && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); PH.snap = true; }
    else if (PH && /^Digit[1-4]$/.test(e.code)) setAng(+e.code[5] - 1);
    else if (PH && e.code === 'KeyG') fxAct('std');
    else if (PH && e.code === 'KeyH') fxAct('time');
    else if (PH && e.code === 'KeyB') fxAct('dof');
    else if (PH && e.code === 'KeyO') fxAct('fish');
    else if (PH && e.code === 'KeyC') fxAct('hd');
    else if (PH && e.code === 'KeyV') fxAct('fmt');
    else if (PH && KEYS[e.code]) fxAct(KEYS[e.code]);
    else if (FLY && (e.code === 'Enter' || e.code === 'NumpadEnter')) { e.preventDefault(); if (!e.repeat) land(); }
    else if (e.code === 'KeyN') toggleFly();
    else if (FLY && e.code === 'Escape' && !document.pointerLockElement) toggleFly(false);
  });

  return {
    get ph() { return PH; },
    get fly() { return FLY; },
    get fx() { return FX; },
    togglePhoto, photoCam, savePhoto, toggleFly, flyCam, framed,
  };
}
