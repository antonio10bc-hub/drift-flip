// Drift Flip · Repetición (últimos 10 s con cámaras de cine, L) y exportación a vídeo (V).
export function createReplay({ REC, FXL, canvas, camera, sky, post, pressed, V, clamp, rnd, TAU, groundH, camNear, segHit, pullIn, clearParts, spawn, frac, skSet, ZERO, getBrk, worldSnap, applyWorld, getCarNodes, tailSet, TAIL_BRK, chuteVis, getS, getSimT, addSimT, AU, homeLook, setLook, resetFilt, syncPrevPose, $ }) {
  let RP = null, VREC = null;

  function fxPlay(e, on = true) {
    if (e[1] === 'p') { if (on) spawn(e[2], e[3], e[4].clone(), e[5], e[6], e[7]); }
    else if (e[1] === 'd') { if (on) frac(e[2], e[3], { ...e[4], rec: false }); }   // trozos rígidos (misma semilla: salen igual)
    else if (e[1] === 's') skSet(e[2], on ? e[3] : ZERO);
    else if (e[1] === 'c' || e[1] === 'C') { const b = (e[1] === 'c') === on; e[2].broken = b; e[2].g.visible = !b; }
    else {
      const BK = getBrk();
      if (e[1] === 'B') { if (on) BK.fix(e[2]); else BK.smash(e[2]); }
      else if (on) BK.smash(e[2]); else BK.fix(e[2]);
    }
  }
  function fxRewind() { clearParts(); for (let i = FXL.length - 1; i >= 0; i--) fxPlay(FXL.at(i), false); RP.fi = 0; }
  function fxTo(t) { while (RP.fi < FXL.length && FXL.at(RP.fi)[0] <= t) fxPlay(FXL.at(RP.fi++)); }

  function record(dt) {
    const simT = addSimT(dt);
    const { car, tilt, body, wheels, tailM } = getCarNodes();
    const S = getS(), fw = wheels.find(w => w.front);
    REC.push([simT, car.position.x, car.position.y, car.position.z, car.rotation.y, tilt.rotation.x, tilt.rotation.y, tilt.rotation.z, body.scale.x, body.scale.y, body.scale.z, body.position.y, wheels[0].sp.rotation.x, fw ? fw.piv.rotation.y : 0, tailM.color.getHex(), worldSnap(), S.chK, S.chute ? S.chute.t : 0]);
    REC.dropWhile(r => r[0] < simT - 10);
    const t0 = REC.first()[0];
    FXL.dropWhile(e => e[0] < t0);
  }

  function applyRec(f) {
    applyWorld(f[15]);
    const { car, tilt, body, wheels, shadow } = getCarNodes();
    car.position.set(f[1], f[2], f[3]); car.rotation.y = f[4]; tilt.rotation.set(f[5], f[6], f[7]);
    body.scale.set(f[8], f[9], f[10]); body.position.y = f[11];
    for (const w of wheels) { w.sp.rotation.x = f[12]; if (w.front) w.piv.rotation.y = f[13]; }
    tailSet(f[14] === TAIL_BRK); chuteVis(f[16] || 0, f[17] || 0);
    const sh = groundH(f[1], f[3], f[2] + .6);
    shadow.position.set(f[1], sh + .05, f[3]); shadow.rotation.z = f[4];
    const hk = clamp(1 - (f[2] - sh) / 12, .3, 1); shadow.scale.setScalar(.7 + hk * .3); shadow.material.opacity = .32 * hk;
  }

  function anchorAt() {
    let j = RP.i; while (j < REC.length - 1 && REC.at(j)[0] < RP.t + 1.3) j++;
    const f = REC.at(j), c = Math.cos(f[4]), s = Math.sin(f[4]);
    RP.anchor = V(f[1] - c * 7 * RP.side, f[2] + 1.6, f[3] + s * 7 * RP.side);
    RP.aimP = V(f[1], f[2] + .8, f[3]);
  }
  function shotCam(f) {
    const p = V(f[1], f[2] + .8, f[3]), fx = Math.sin(f[4]), fz = Math.cos(f[4]);
    let cp, fov = 55, k = 1;
    if (RP.shot === 0) { cp = RP.anchor.clone(); fov = 45; }
    else if (RP.shot === 1) { const up = f[2] - groundH(f[1], f[3], f[2] + .6) > .6 ? 1 : 0; cp = p.clone().add(V(-fx * 5 - fz * 1.4 * RP.side, -.3 + up, -fz * 5 + fx * 1.4 * RP.side)); fov = 78; k = RP.dt * 6; }
    else if (RP.shot === 2) { const a = RP.a + RP.st * .7; cp = p.clone().add(V(Math.sin(a) * 8, 2.2, Math.cos(a) * 8)); }
    else if (RP.shot === 3) { cp = p.clone().add(V(-fz * 3 * RP.side, 16, -fx * 3 - fz * 4)); fov = 50; k = RP.dt * 4; }
    else { cp = p.clone().add(V(-fz * 6 * RP.side + fx * 2, .2, fx * 6 * RP.side + fz * 2)); fov = 60; k = RP.dt * 5; }
    return { p, cp, fov, k };
  }
  function newShot() {
    RP.shot = (RP.shot + 1 + (Math.random() < .3 ? 1 : 0)) % 5; RP.st = 0;
    RP.side = Math.random() < .5 ? -1 : 1; RP.a = rnd(0, TAU); RP.cut = true;
    anchorAt();
    for (let n = 0; n < 2; n++) {
      const { p, cp } = shotCam(REC.at(RP.i)); camNear(p.x, p.z, 26);
      if (segHit(p, cp) >= 1 && (RP.shot !== 0 || segHit(RP.aimP, RP.anchor) >= 1)) return;
      if (n === 0) { RP.side *= -1; RP.a += Math.PI; anchorAt(); } else RP.shot = 3;
    }
  }
  // pausa (ESPACIO) y fotograma a fotograma (← →): para elegir el momento y sacar la foto (F)
  function setPause(on = !RP.pause) { if (!RP || VREC) return; RP.pause = on; rpLabel(); }
  function stepBy(d) {
    if (!RP || VREC) return; RP.pause = true;
    const t = clamp(RP.t + d, REC.first()[0], REC.last()[0]);
    if (t < RP.t) { RP.i = 0; fxRewind(); }
    RP.t = t; RP.cut = true; rpLabel();
  }
  function replayStep(dt) {
    if (RP.pause) dt = 0;
    RP.t += dt; RP.st += dt; RP.dt = dt;
    if (VREC) { if (RP.t > VREC.end) stopVideo(false); else rpLabel(); }
    if (RP.t > REC.last()[0]) { RP.t = REC.first()[0]; RP.i = 0; fxRewind(); newShot(); }
    fxTo(RP.t);
    while (RP.i < REC.length - 1 && REC.at(RP.i + 1)[0] <= RP.t) RP.i++;
    if (RP.st > 2.6) newShot();
    const f = REC.at(RP.i); applyRec(f);
    let { p, cp, fov, k } = shotCam(f);
    if (RP.cut) { k = 1; RP.cut = false; }
    camera.position.lerp(cp, Math.min(1, k));
    camera.position.y = Math.max(camera.position.y, groundH(camera.position.x, camera.position.z, camera.position.y) + .4);
    camNear(p.x, p.z, camera.position.distanceTo(p) + 2); pullIn(p, camera.position);
    camera.lookAt(p); camera.fov = fov; camera.updateProjectionMatrix();
    sky.position.copy(camera.position); post.uniforms.uVig.value = .35;
  }

  function rpLabel() {
    $('rpl').textContent = VREC ? '● GRABANDO ' + Math.round(clamp((RP.t - REC.first()[0]) / (VREC.end - REC.first()[0]), 0, 1) * 100) + '%' : RP && RP.pause ? '❚❚ PAUSA · ' + (RP.t - REC.first()[0]).toFixed(2) + ' S' : '● REPETICIÓN';
    $('rpl').classList.toggle('on', !!(RP && RP.pause));
    $('rpx').innerHTML = VREC ? 'L · CANCELAR' : 'ESPACIO · PAUSA &nbsp; ← → · FOTOGRAMA &nbsp; F · FOTO &nbsp; T · FILTRO &nbsp; V · VÍDEO &nbsp; L · SALIR';
    $('rpc').hidden = !!VREC; $('rpc').querySelector('[data-a="p"]').textContent = RP && RP.pause ? '▶ SEGUIR' : '❚❚ PAUSA';
  }
  function recVideo() {
    if (!RP || VREC) return;
    if (!window.MediaRecorder || !canvas.captureStream) { $('rpl').textContent = '● TU NAVEGADOR NO PUEDE GRABAR'; return; }
    AU.init();
    const vs = canvas.captureStream(30), as = AU.recStream(), st = new MediaStream([...vs.getVideoTracks(), ...(as ? as.getAudioTracks() : [])]);
    const mt = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m));
    let mr; try { mr = new MediaRecorder(st, mt ? { mimeType: mt, videoBitsPerSecond: 8e6 } : {}); } catch (e) { $('rpl').textContent = '● NO SE PUDO GRABAR'; return; }
    const ch = [], rec = VREC = { mr, end: REC.last()[0], cancel: false };
    mr.ondataavailable = e => { if (e.data.size) ch.push(e.data); };
    mr.onstop = () => {
      vs.getTracks().forEach(t => t.stop());
      if (rec.cancel || !ch.length) return;
      const type = (mr.mimeType || mt || 'video/webm').split(';')[0], ext = type.includes('mp4') ? 'mp4' : 'webm', d = new Date(), p2 = n => String(n).padStart(2, '0');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(ch, { type }));
      a.download = `drift-flip-${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}.${ext}`;
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    };
    RP.t = REC.first()[0]; RP.i = 0; RP.shot = -1; RP.pause = false; fxRewind(); newShot();
    mr.start(250); AU.sfx('ui', 'save'); rpLabel();
  }
  function stopVideo(cancel) {
    if (!VREC) return;
    VREC.cancel = cancel;
    if (VREC.mr.state !== 'inactive') VREC.mr.stop();
    VREC = null;
    if (RP) rpLabel();
  }
  function toggleReplay() {
    if (RP) {
      stopVideo(true); clearParts();
      for (let i = RP.fi; i < FXL.length; i++) if (FXL.at(i)[1] !== 'p' && FXL.at(i)[1] !== 'd') fxPlay(FXL.at(i));
      RP = null; resetFilt(); setLook(homeLook()); AU.sfx('replayOut');
      document.body.classList.remove('replay'); $('rp').hidden = true;
      for (const k in pressed) pressed[k] = false;
      if (REC.length) applyRec(REC.last());
      syncPrevPose();
      return;
    }
    if (REC.length < 30) return;
    RP = { t: REC.first()[0], i: 0, shot: -1, st: 0, dt: 0, fi: 0, pause: false };
    fxRewind(); newShot(); document.body.classList.add('replay'); $('rp').hidden = false;
    rpLabel(); resetFilt(); setLook(homeLook()); AU.sfx('replayIn');
  }

  return {
    get state() { return RP; },
    record, replayStep, toggleReplay, recVideo, stopVideo, rpLabel, setPause, stepBy,
  };
}
