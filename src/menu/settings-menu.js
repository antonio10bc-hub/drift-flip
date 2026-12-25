// Drift Flip · menú de ajustes (C), sonido encendido o apagado y botón de empezar.
import { $ } from '../core/dom.js';
import { K, pressed, LIVE } from '../game/state.js';
import { SET_DEF, SET } from '../game/saved.js';

export function createSettingsMenu({ setEl, start, RND, gl, lookCtl, AU, applySet, METER, ALBUM }) {
  // vista previa del estilo: el fotograma que acaba de pintar el juego (detrás del menú), recortado a 16:9
  const setPvC = $('setPv'), setPvX = setPvC.getContext('2d');
  function setPv() { setTimeout(() => requestAnimationFrame(() => { const c = gl.domElement, W = c.width, H = c.height, h = Math.min(H, W * 9 / 16), w = h * 16 / 9; setPvX.drawImage(c, (W - w) / 2, (H - h) / 2, w, h, 0, 0, setPvC.width, setPvC.height); }), 40); }   // con reloj y no con otro fotograma: el mando abre AJUSTES dentro de frame() y se copiaría antes de pintar
  const fmtSet = (k, v) => k === 'fish' ? (v ? v + '%' : 'NO') : k === 'fov' ? (v > 0 ? '+' : '') + v + '°' : v + '%';
  function setLookLabel() { return RND.cycle.active ? `${lookCtl.name} · ${RND.cycle.phaseName}` : lookCtl.name; }
  const CALS = ['AUTO', 'ALTA', 'MEDIA', 'BAJA'];
  RND.quality.choose(SET.cal);
  // borrar el progreso: el primer toque avisa de lo que se pierde y el segundo borra
  function armReset(on) { $('setZ').classList.toggle('sure', on); $('setZ').textContent = on ? 'SÍ, BORRAR TODO' : 'DEBUG · BORRAR PROGRESO'; $('setWn').hidden = !on; }
  function syncSet() { armReset(false); $('setLook').textContent = setLookLabel(); $('setCal').textContent = 'CALIDAD · ' + CALS[SET.cal]; sndLabel(); setPv(); for (const i of setEl.querySelectorAll('input')) { i.value = SET[i.dataset.k]; i.nextElementSibling.textContent = fmtSet(i.dataset.k, SET[i.dataset.k]); } }
  let setWas = null; const setNow = () => ({ ...SET, sonido: !AU.muted, estilo: lookCtl.name });   // qué se ha tocado, para medirlo al cerrar
  function toggleSet(on = setEl.hidden) { setEl.hidden = !on; if (on) syncSet(); if (on) setWas = setNow(); else if (setWas) { const a = setWas, b = setNow(), cambios = Object.keys(b).filter(k => a[k] !== b[k]); setWas = null; if (cambios.length) METER.track('settings_changed', { cambios, ...Object.fromEntries(cambios.map(k => ['a_' + k, b[k]])) }); } for (const k in pressed) pressed[k] = false; for (const k in K) K[k] = false; AU.sfx('ui', on ? 'open' : 'close'); }
  setEl.addEventListener('input', e => { const k = e.target.dataset.k; if (!k) return; SET[k] = +e.target.value; e.target.nextElementSibling.textContent = fmtSet(k, SET[k]); applySet(); });
  setEl.addEventListener('click', e => { e.stopPropagation(); const sure = $('setZ').classList.contains('sure'); if (e.target.id === 'setZ') { AU.sfx('ui', 'click'); if (sure) import('../share/backup.js').then(m => m.resetProgress(ALBUM)); else armReset(true); return; } if (sure) armReset(false); const cb = e.target.closest('[data-cal]'); if (cb) { SET.cal = (SET.cal + +cb.dataset.cal + CALS.length) % CALS.length; RND.quality.choose(SET.cal); applySet(); syncSet(); AU.sfx('ui', 'click'); return; } const lb = e.target.closest('[data-look]'); if (lb) { lookCtl.step(+lb.dataset.look); $('setLook').textContent = setLookLabel(); setPv(); AU.sfx('ui', 'click'); return; } if (e.target.closest('#setSnd')) { dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyM', key: 'm' })); return; } if (e.target.id === 'setR') { Object.assign(SET, SET_DEF); syncSet(); applySet(); AU.sfx('ui', 'click'); } else if (e.target.id === 'setX' || e.target === setEl) toggleSet(false); });
  start.querySelector('[data-set]')?.addEventListener('click', e => { e.stopPropagation(); toggleSet(true); });
  start.addEventListener('click', () => { start.hidden = true; LIVE.running = true; AU.init(); engineStart(); });
  // sonido: encendido de serie y desde el primer clic o tecla (antes no deja el navegador); la preferencia (M) se recuerda entre visitas; el motor arranca (motor de arranque) la primera vez que se oye en marcha
  function sndLabel() { const b = $('setSnd'); b.lastChild.textContent = AU.muted ? 'SONIDO · NO' : 'SONIDO · SÍ'; b.classList.toggle('on', !AU.muted); const m = $('selM'); m.classList.toggle('off', AU.muted); m.setAttribute('aria-label', AU.muted ? 'ACTIVAR SONIDO' : 'QUITAR SONIDO'); }   // botones de sonido de AJUSTES y del menú (tecla M)
  sndLabel();
  function engineStart() { if (!AU.muted && !AU.started && AU.ctx) { AU.started = true; AU.sfx('start'); } }
  { let on = true; try { on = localStorage.getItem('driftflip.sonido') !== '0'; } catch (e) {} AU.setMuted(!on); sndLabel(); }

  return { toggleSet, sndLabel, engineStart };
}
