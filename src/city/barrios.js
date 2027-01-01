// Drift Flip · BARRIOS POR DESCUBRIR (DISENO.md §26): el MAPA del TAB empieza tapado y cada barrio se destapa al entrar en él conduciendo. La primera
// vez, el barrio se escanea en holograma desde el coche hacia fuera (lo pinta el sombreador final, src/render/render.js: ni recompila nada ni suma dibujos),
// una cortina de luz sube por su frontera y sale su nombre en grande. Ni la cámara ni el coche se enteran.
import * as THREE from 'three';
import { wallGeo } from '../rivals/course-fx.js';
import { emblemSvg } from '../rivals/rivals-data.js';
import { icon } from '../hud/icons.js';
import { t } from '../i18n.js';

const FRESH = 'driftflip.estreno', KEY = 'driftflip.barrios', T = 4.4, LEAD = 1.7, TAIL = 1.9, H = 70, BAND = 50, STAY = .4, CALM = 1.3;   // T: lo que dura · LEAD: lo que tarda el frente en cubrir el barrio · TAIL: cuándo empieza a volver a su sitio, también desde el coche · STAY: hay que estar dentro, no rozarlo · CALM: respiro al empezar a conducir
const flat = matchMedia('(prefers-reduced-motion: reduce)');

// D: { zones(), own(i, j): zona de una casilla, cells(z): casillas con pieza, known(z): ya se jugó antes ahí, color, name, boss(z): { id, name, cfg } de su jefe, snap(cfg): su coche en una imagen, front(cfg): casi de frente, sign(figure, id, cfg): el coche en 3D del cartel, cell, group, post, el, sfx }
export function createBarrios(D) {
  let L = null; try { L = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  const first = !Array.isArray(L), got = new Set(first ? D.zones().filter(D.known) : L);   // quien ya jugaba conserva los barrios donde tiene récord o rival vencido
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify([...got])); } catch (e) {} };
  if (first && got.size) save();
  // descubiertos que el mapa del TAB aún no ha estrenado (src/menu/map-reveal.js)
  let fr = []; try { fr = JSON.parse(localStorage.getItem(FRESH)) || []; } catch (e) {} const saveFr = () => { try { localStorage.setItem(FRESH, JSON.stringify(fr)); } catch (e) {} };

  // casillas del barrio, en una textura diminuta que lee el sombreador
  const X0 = -5, Z0 = -7, W = 11, N = 26, mask = new Uint8Array(W * N), tex = new THREE.DataTexture(mask, W, N, THREE.RedFormat); tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.unpackAlignment = 1; tex.needsUpdate = true;
  const u = D.post.uniforms; u.tZone.value = tex; u.uZm.value.set(X0, Z0, W, N); u.uZcell.value = D.cell;

  const cu = { uC: { value: new THREE.Color() }, uT: { value: 0 }, uUp: { value: 0 }, uA: { value: 0 } };
  const mat = new THREE.ShaderMaterial({ uniforms: cu, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute float along; varying float vA, vY; void main(){ vA = along; vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 uC; uniform float uT, uUp, uA; varying float vA, vY;
      void main(){ float h = vY / ${H}.; if (h > uUp) discard; float px = clamp(fwidth(vA) / 4., 0., 1.);
        vec2 f = fract(vec2(vA, vY) / 8.); float g = mix(max(step(.95, f.x), step(.95, f.y)), .1, px), s = smoothstep(.9, 1., fract(vY / 30. - uT * .9)), top = smoothstep(.05, 0., uUp - h);
        float a = ((.16 + g * .5 + s * .35) * pow(max(0., 1. - h), 1.4) + top * .8 * step(.02, 1. - uUp)) * uA; gl_FragColor = vec4(mix(uC, vec3(1.), clamp(g * .3 + top * .6, 0., 1.)) * a, a); }` });
  const wall = new THREE.Mesh(new THREE.BufferGeometry(), mat); wall.visible = wall.frustumCulled = false; wall.renderOrder = 11; wall.userData.dyn = wall.userData.noMini = true; D.group.add(wall);

  const pics = new Map(), pic = z => { const r = D.boss(z); if (r && !pics.has(z)) pics.set(z, D.snap(r.cfg)); return pics.get(z); }; let warmT = 0;   // el coche del jefe: se dibuja antes de salir a conducir
  const fronts = new Map(), front = z => { if (!fronts.has(z)) fronts.set(z, D.front(D.boss(z).cfg)); return fronts.get(z); };   // y casi de frente, para la ficha de viajar
  let fx = null, calm = 0, stay = 0, cand = null, tm = 0;
  function banner(z) {
    const n = t(D.name(z)), r = D.boss(z), el = D.el, all = got.size === D.zones().length; clearTimeout(tm); el.hidden = true; el.className = 'hud win ok';   // el mismo cartel que al acabar una carrera (src/hud/result.js), en el color del barrio
    el.style.setProperty('--c', D.color(z)); el.style.setProperty('--k', D.color(z)); el.style.setProperty('--n', Math.max(6, n.length)); el.style.setProperty('--w', Math.max(5, ...n.split(' ').map(w => w.length)));
    el.innerHTML = `<b>${n}</b><figure></figure><div><small><i>${r ? emblemSvg(r.id) : icon('map', 'em')}</i><span>BARRIO DESCUBIERTO</span></small>${r ? `<p><u>${r.name}</u><span>ES EL JEFE DEL BARRIO</span></p>` : ''}</div><ul><li>${got.size}/${D.zones().length}</li><li>${all ? 'MAPA COMPLETO' : 'VIAJA AQUÍ DESDE EL MAPA'}</li></ul>`;
    if (r) D.sign(el.querySelector('figure'), r.id, r.cfg); void el.offsetWidth; el.hidden = false;
    tm = setTimeout(() => { el.classList.add('out'); tm = setTimeout(() => { el.hidden = true; }, 420); }, 5600);
  }
  function reveal(z, x, y, zz) {
    got.add(z); save(); if (!fr.includes(z)) { fr.push(z); saveFr(); } const cells = new Set(D.cells(z).map(c => c.join())); mask.fill(0); let far = 0; for (const [a, b] of D.cells(z)) far = Math.max(far, Math.hypot(a * D.cell - x, b * D.cell - zz));
    for (let j = 0; j < N; j++) for (let i = 0; i < W; i++) if (D.own(i + X0, j + Z0) === z) mask[j * W + i] = 255;
    tex.needsUpdate = true; banner(z); D.sfx('barrio');
    if (flat.matches) return;
    wall.geometry.dispose(); wall.geometry = wallGeo(cells, D.cell, H, .5); wall.visible = true; cu.uC.value.set(D.color(z));
    u.uZc.value.set(D.color(z)); u.uZo.value.set(x, y, zz); fx = { t: 0, R: Math.min(far + D.cell * .7, 420) + BAND };
  }
  const off = () => { fx = null; u.uZr.value = 0; wall.visible = false; };
  return {
    has: z => got.has(z), pic, front, fresh: () => { const l = flat.matches ? [] : fr.filter(z => got.has(z)); if (fr.length) { fr = []; saveFr(); } return l; }, get count() { return got.size; }, get on() { return !!fx; }, get title() { return !D.el.hidden; }, reveal, all: () => { D.zones().forEach(z => got.add(z)); save(); },
    // z: barrio en el que conduces ahora, o null si no cuenta (menús, duelos, carreras, repetición…). true si acaba de descubrirse
    step(dt, z, S) {
      if (!z) { calm = stay = 0; cand = null; return false; }
      calm += dt; if (z !== cand) { cand = z; stay = 0; } stay += dt;
      if (got.has(z) || !D.zones().includes(z) || calm < CALM || stay < STAY || (fx && fx.t < T * .7)) return false;
      reveal(z, S.x, S.y, S.z); return true;
    },
    // cada fotograma: car, dónde está el coche (a su alrededor no se pinta: se conduce igual de bien)
    draw(dt, car, show) {
      if (!fx) return; if (!show) { u.uZr.value = 0; wall.visible = false; return; }
      fx.t += dt; const k = fx.t / T; if (k >= 1) { off(); return; }
      wall.visible = true; const r = 6 + fx.R * Math.pow(Math.min(1, fx.t / LEAD), 1.7), back = fx.R * Math.pow(Math.max(0, fx.t - TAIL) / (T - TAIL), 1.8);
      u.uZr.value = r; u.uZk.value.copy(car); u.uZb.value = Math.max(1, r - back + 24); u.uZa.value = Math.min(1, (1 - k) * 5);
      cu.uT.value = fx.t; cu.uUp.value = 1 - (1 - Math.min(1, k * 1.7)) ** 3; cu.uA.value = Math.min(1, (1 - k) * 2.6);
    },
    warm(dt) { if ((warmT += dt) < .25) return; warmT = 0; const z = D.zones().find(z => !got.has(z) && D.boss(z) && !(pics.has(z) && fronts.has(z))); if (z) if (pics.has(z)) front(z); else pic(z); },   // en los menús, uno cada cuarto de segundo
    off, hide() { clearTimeout(tm); D.el.hidden = true; }, mesh: wall,
  };
}
