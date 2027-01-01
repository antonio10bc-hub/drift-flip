// Drift Flip · pose interpolada: la física va a pasos fijos y aquí se dibuja el punto intermedio entre el paso anterior y el actual.
import { clamp, rnd, angDiff } from '../core/math.js';
import { S, LIVE } from '../game/state.js';
import { SET } from '../game/saved.js';

export function createPose({ camera, sky, car, shadow, camPos, camLook }) {
  const prevP = { ok: false, x: 0, y: 0, z: 0, yaw: 0, cx: 0, cy: 0, cz: 0, lx: 0, ly: 0, lz: 0, rollZ: 0 };
  const curP = { x: 0, y: 0, z: 0, yaw: 0, cx: 0, cy: 0, cz: 0, lx: 0, ly: 0, lz: 0, rollZ: 0 };
  function syncPrevPose() {
    LIVE.physAcc = 0; prevP.ok = true;
    prevP.x = curP.x = S.x; prevP.y = curP.y = S.y + S.manK * .42; prevP.z = curP.z = S.z; prevP.yaw = curP.yaw = S.yaw;
    prevP.cx = curP.cx = camPos.x; prevP.cy = curP.cy = camPos.y; prevP.cz = curP.cz = camPos.z;
    prevP.lx = curP.lx = camLook.x; prevP.ly = curP.ly = camLook.y; prevP.lz = curP.lz = camLook.z;
    prevP.rollZ = curP.rollZ = 0;
  }
  function savePrevPose() {
    if (!prevP.ok) { syncPrevPose(); return; }
    prevP.x = curP.x; prevP.y = curP.y; prevP.z = curP.z; prevP.yaw = curP.yaw;
    prevP.cx = curP.cx; prevP.cy = curP.cy; prevP.cz = curP.cz;
    prevP.lx = curP.lx; prevP.ly = curP.ly; prevP.lz = curP.lz;
    prevP.rollZ = curP.rollZ;
  }
  function snapCurPose() {
    curP.x = S.x; curP.y = S.y + S.manK * .42; curP.z = S.z; curP.yaw = S.yaw;
    curP.cx = camPos.x; curP.cy = camPos.y; curP.cz = camPos.z;
    curP.lx = camLook.x; curP.ly = camLook.y; curP.lz = camLook.z;
    curP.rollZ = S.trick && S.trick.T.roll && !S.trick.done ? -S.trick.T.roll * Math.sin(Math.PI * clamp(S.trick.t / S.trick.T.dur, 0, 1)) * .08 : LIVE.DRONE?.bank || 0;
  }
  function interpPose(a) {
    if (!prevP.ok) return;
    const x = prevP.x + (curP.x - prevP.x) * a, y = prevP.y + (curP.y - prevP.y) * a, z = prevP.z + (curP.z - prevP.z) * a;
    const yaw = prevP.yaw + angDiff(curP.yaw, prevP.yaw) * a;
    car.position.set(x, y, z); car.rotation.y = yaw;
    shadow.position.x = x; shadow.position.z = z; shadow.rotation.z = yaw;
    const cx = prevP.cx + (curP.cx - prevP.cx) * a, cy = prevP.cy + (curP.cy - prevP.cy) * a, cz = prevP.cz + (curP.cz - prevP.cz) * a;
    const lx = prevP.lx + (curP.lx - prevP.lx) * a, ly = prevP.ly + (curP.ly - prevP.ly) * a, lz = prevP.lz + (curP.lz - prevP.lz) * a;
    const tr = S.trauma * S.trauma * SET.shake / 100;
    camera.position.set(cx + rnd(-1, 1) * tr * .6, cy + rnd(-1, 1) * tr * .6, cz + rnd(-1, 1) * tr * .6);
    camera.lookAt(lx, ly, lz);
    camera.rotateZ(rnd(-1, 1) * tr * .05 + prevP.rollZ + (curP.rollZ - prevP.rollZ) * a);
    sky.position.copy(camera.position);
  }

  return { prevP, syncPrevPose, savePrevPose, snapCurPose, interpPose };
}
