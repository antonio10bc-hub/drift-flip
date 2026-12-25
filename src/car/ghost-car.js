// Drift Flip · un coche fantasma: cuerpo translúcido y contorno blanco, sin sombra ni choques. Lo usan el reto del día y los circuitos.
import * as THREE from 'three';
import { makeCar } from './car.js';
import { rig } from '../core/rig.js';

const BODY = .42, LINE = .8;
export function ghostCar(group, part, cfg) {
  const fill = new THREE.MeshBasicMaterial({ color: 0xbfe6ff, vertexColors: true, transparent: true, opacity: BODY, depthWrite: false }), flat = new THREE.MeshBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: BODY, depthWrite: false }), line = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.BackSide, transparent: true, opacity: LINE, depthWrite: false });
  const c = makeCar(part, { persist: false, cfg: cfg || {} }); c.car.userData.dyn = c.car.userData.noMini = true; group.add(c.car); const ms = rig([c.car]);
  for (const m of ms) { m.material = m.material.side === THREE.BackSide ? line : m.geometry.attributes.color ? fill : flat; m.renderOrder = 4; m.castShadow = false; }
  c.car.traverse(o => { if (o.isSprite) o.visible = false; }); c.car.visible = false;
  return {
    c,
    put(q) { c.car.position.set(q[0], q[1], q[2]); c.car.rotation.y = q[3]; c.tilt.rotation.set(q[4], q[5], q[6]); },   // [x, y, z, giro, inclinaciones…]
    roll(d) { for (const h of c.wheels) h.sp.rotation.x += d / .36; },
    fade(k) { fill.opacity = flat.opacity = BODY * k; line.opacity = LINE * k; },
    drop() { c.car.removeFromParent(); for (const m of ms) m.geometry.dispose(); for (const m of [fill, flat, line]) m.dispose(); },
  };
}
