// Drift Flip · la primera vez en el taller (DISENO.md §17.11): sin mandos durante unos segundos, se enciende en holograma el botón de cada clase y, en la
// plataforma, pasan sus coches a toda velocidad. Al acabar vuelve tu coche y ALEATORIO se queda llamando (body.gcta) hasta que se use.
// 'driftflip.tallerIntro': 'nuevo' = aún no ha corrido contra CHISPA (entrar antes no la gasta) · 'intro' = a medias · 'llama' = falta usar ALEATORIO · 'hecho'. ?taller la fuerza. Lo que se ve en pantalla es CSS (#gintro).
import * as THREE from 'three';
import { CLASES, CLS_KEYS, CLS_TAG, FACTORY } from './classes.js';
import { createHoloBeam } from './holo-beam.js';
import { LOCK } from '../input/keys.js';
import { K, S, GR } from '../game/state.js';

const KEY = 'driftflip.tallerIntro', EACH = 1.2, SWAP = .15, WAIT = .75, END = .35;   // s por clase · s por coche · s hasta empezar (la cámara gira) · s al final

export function createGarageIntro({ scene, camera, gl, CAR, garageEl, sfx }) {
  const get = k => { try { return localStorage.getItem(k); } catch { return null; } }, put = v => { st = v; try { localStorage.setItem(KEY, v); } catch {} };
  let st = get(KEY), run = null, early = false; const force = /[?&]taller/.test(location.search);
  if (force) st = ''; else if (!st && (get('driftflip.taller') === 'hecho' || (get('driftflip.presets') || '[]') !== '[]')) st = 'hecho';   // ya conoce el taller
  const LIST = CLS_KEYS.map(c => FACTORY.filter(f => f.cfg.clase === c).map(f => f.cfg));
  const el = document.createElement('div'); el.id = 'gintro'; el.hidden = true; el.innerHTML = '<p><b></b><span></span></p>'; document.body.append(el);
  const beam = createHoloBeam(el), box = el.lastChild, name = box.firstChild, tag = box.lastChild;
  for (const t of ['pointerdown', 'wheel', 'click']) el.addEventListener(t, e => { e.stopPropagation(); if (e.cancelable) e.preventDefault(); }, { passive: false });
  LOCK.push(() => !!run); garageEl.addEventListener('click', e => { if (run) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);   // el mando pulsa los botones con click()

  // el proyector: columna de luz con rayas alrededor del coche y un anillo que lo recorre en cada cambio
  const U = { uT: { value: 0 }, uK: { value: 0 }, uF: { value: 0 } };
  const col = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 2.5, 5.4, 36, 1, true), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uT, uK, uF; varying vec2 vU; void main(){ float bar = step(.9, fract(vU.x * 36.)), scan = step(.6, fract(vU.y * 26. - uT * 2.)), ring = smoothstep(.07, 0., abs(vU.y - (1. - uF)));
      float a = ((1. - vU.y) * (.1 + bar * .3 + scan * .1) + ring * .9 * step(.01, uF) * step(uF, .99)) * uK; gl_FragColor = vec4(mix(vec3(.21, .85, 1.), vec3(1.), ring * .6) * a, a); }` }));
  col.visible = false; col.renderOrder = 12; scene.add(col); col.visible = true; gl.compile(col, camera, scene); col.visible = false;

  const btn = c => garageEl.querySelector(`.cl [data-cl="${c}"]`), clear = () => garageEl.querySelectorAll('.cl .hi').forEach(b => b.classList.remove('hi'));
  const call = v => document.body.classList.toggle('gcta', v);
  function stop() { if (!run) return; CAR.load(run.was, true); run = null; el.hidden = true; col.visible = false; document.body.classList.remove('gintro'); clear(); }
  const _v = new THREE.Vector3();
  function step(dt) {   // cada fotograma con el taller abierto
    if (!run) return; run.t += dt; U.uT.value += dt; for (const k in K) K[k] = false;
    const t = run.t - WAIT, i = Math.floor(t / EACH), tot = EACH * CLS_KEYS.length; col.position.set(S.x, S.y + GR.lift + .4, S.z);
    U.uK.value = Math.max(0, Math.min(1, t / .25, (tot + END - t) / END)); if (t < 0) return;
    if (t >= tot) {
      if (run.i !== 99) { run.i = 99; CAR.load(run.was, true); clear(); box.className = ''; beam.clear(); sfx('letraFull'); run.f = 0; }
      U.uF.value = Math.min(1, (t - tot) / END); if (t >= tot + END) { stop(); put('llama'); call(true); } return;
    }
    const u = t - i * EACH, n = Math.floor(u / SWAP), c = CLS_KEYS[i], b = btn(c);
    if (run.i !== i) { run.i = i; run.n = -1; clear(); b?.classList.add('hi'); name.textContent = CLASES[c].label; tag.textContent = CLS_TAG[c]; box.className = ''; void box.offsetWidth; box.className = 'go'; sfx('letraIn', (i + 1) / CLS_KEYS.length); }
    if (run.n !== n) { run.n = n; CAR.load(LIST[i][n % LIST[i].length], true); if (n) sfx('tick', 'move', 1); }
    U.uF.value = (u % (SWAP * 2)) / (SWAP * 2);
    if (b) {   // del botón al coche, y desde cero en cada clase
      const r = b.getBoundingClientRect(), D = camera.position.distanceTo(_v.set(S.x, S.y + GR.lift + .7, S.z)), px = innerHeight / 2 / (D * Math.tan(camera.fov * Math.PI / 360)), p = _v.project(camera);
      beam.draw(run.t, { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width / 2, h: r.height / 2 }, { x: (p.x * .5 + .5) * innerWidth, y: (.5 - p.y * .5) * innerHeight, w: 2.55 * px, h: 1.55 * px }, Math.min(1, u / .22));
    }
  }
  return {
    open() { if (st === 'llama') call(true); if (early || st && st !== 'intro' && st !== 'nuevo') return; put('intro'); run = { t: 0, i: -1, n: -1, was: { ...CAR.cfg } }; beam.clear(); box.className = ''; el.hidden = false; col.visible = true; document.body.classList.add('gintro'); },
    rookie(v) { early = v && !force; if (early && st !== 'nuevo' && !run) put('nuevo'); },   // sin haber ganado aún a CHISPA
    close() { stop(); call(false); }, step,
    used() { if (st === 'llama') { put('hecho'); call(false); } },
    get on() { return !!run; }, get state() { return st; },
  };
}
