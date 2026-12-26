// Drift Flip · teclas de menús y modos, y clics de los menús.
import { $ } from '../core/dom.js';
import { S, RACE, GR, LIVE } from '../game/state.js';

export function bindMenuInput({ mapEl, setEl, start, resize, toggleLines, nextFilt, CAR, garageEl, isRP, AU, pop, AUTO, MENU, toggleSet, sndLabel, engineStart, LATE }) {
  for (const n of ['pointerup', 'keydown']) addEventListener(n, () => AU.init(), { once: true });
  $('selM').addEventListener('click', e => { e.stopPropagation(); e.currentTarget.blur(); dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyM', key: 'm' })); });
  addEventListener('keydown', e => {
    if (LIVE.PHOTO?.ph) return;
    if (LIVE.running && !LATE.SEL.on && garageEl.hidden && !GR.on && mapEl.hidden && setEl.hidden && e.target.tagName !== 'INPUT') {   // modo creador (J): sus teclas van primero
      if (e.code === 'KeyJ' && !e.repeat) { LATE.openCreator(); return; }
      if (LIVE.CREATOR?.on && LIVE.CREATOR.key(e)) { e.preventDefault(); return; }
    }
    if (e.code === 'KeyC' && e.target.tagName !== 'INPUT' && garageEl.hidden && !GR.on && mapEl.hidden) { toggleSet(); return; }
    if (!setEl.hidden) { if (e.code === 'Escape') toggleSet(false); if (e.code !== 'KeyM') { e.stopImmediatePropagation(); return; } }   // con ajustes abiertos solo vale M (sonido): nada llega al menú de detrás
    if (isRP() && !LIVE.PHOTO?.ph && !LIVE.PHOTO?.fly && e.target.tagName !== 'INPUT') {   // repetición: pausa y fotograma a fotograma
      if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) LIVE.REPLAY.setPause(); return; }
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { e.preventDefault(); LIVE.REPLAY.stepBy((e.code === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? .5 : 1 / 30)); return; }
    }
    if (e.code === 'KeyV' && isRP() && !LIVE.PHOTO?.ph) { LIVE.REPLAY.recVideo(); return; }
    if (e.code === 'KeyT' && isRP() && !LIVE.PHOTO?.ph) { nextFilt(); return; }
    if (e.code === 'KeyG' && !LIVE.running && !LATE.SEL.on) start.click();   // abrir el taller también arranca el juego
    if (e.code === 'KeyB' && !e.repeat && LIVE.running && !isRP() && e.target.tagName !== 'INPUT') { AU.sfx('claxon', CAR.cfg.claxon); if (!RACE.on) LIVE.CITYFX?.scarePigeons(S.x, S.z, 36); }   // sin autorrepetición: mantener B no apila bocinazos   // claxon elegido en el taller
    if (e.code === 'KeyM' && !e.repeat) { AU.init(); const muted = AU.toggle(); try { localStorage.setItem('driftflip.sonido', muted ? '0' : '1'); } catch (er) {} sndLabel(); if (!muted && LIVE.running) engineStart(); }
    if (e.code === 'F9' && RACE.on && LIVE.running) { e.preventDefault(); if (AUTO.on) AUTO.stop(); else AUTO.start(); pop(AUTO.on ? 'PILOTO AUTOMÁTICO' : 'PILOTO MANUAL', '#fff'); return; }
    if (e.code === 'Enter' && !e.repeat && RACE.on && RACE.done && LIVE.running && !isRP() && !LIVE.PHOTO?.ph && !LIVE.PHOTO?.fly && mapEl.hidden && document.activeElement?.tagName !== 'BUTTON') { LATE.goNext(); return; }   // en la meta: al siguiente circuito
    if (e.code === 'KeyK') toggleLines();
    if ((e.code === 'KeyL' || (e.code === 'Escape' && isRP())) && LIVE.running && !LIVE.PHOTO?.fly && !LIVE.PHOTO?.ph && garageEl.hidden && !GR.on) LIVE.REPLAY.toggleReplay();
    if (!LIVE.running && !LATE.SEL.on && !start.hidden && (e.code === 'KeyW' || e.code === 'Space')) start.click();
    if (e.code === 'KeyZ' && LIVE.running && !LIVE.PHOTO?.ph && !LIVE.PHOTO?.fly && !isRP() && garageEl.hidden && !GR.on && mapEl.hidden) { if (RACE.on) LATE.openSel(true); else MENU.toggle(true, 'mapa'); }   // el mapa de la ciudad; en carrera, el globo, que es donde se eligen los circuitos
  });
  addEventListener('resize', resize); resize();
  // voz del motor del coche montado (el taller la cambia con carChanged)
  AU.setCar(CAR.cfg); AU.setClock(() => LIVE.simT);
  for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => { if (!AU.muted) AU.init(); }, { once: true, passive: true });   // con el sonido encendido de otras veces, la música del menú entra con el primer gesto
  // ---- clics de los menús: muesca al pasar por encima de un botón (o al llegar con el tabulador), al arrastrar un deslizador, y clic en todo botón que no traiga ya su sonido.
  // Los botones .hud (salvo los paneles del taller, circuitos y meta) y los táctiles son mandos de juego, no menús: se quedan fuera, salvo la muesca del ratón en los de la esquina
  {
    const btnOf = e => { const b = e.target.closest?.('button, input[type=range], [role=button]'); return b && !b.disabled && !b.closest('.hud:not(#garage, #mycars, #rend), #tc') ? b : null; };
    const keyOf = b => b.id + JSON.stringify(b.dataset) + (b.getAttribute('aria-label') || '') + b.textContent;   // el taller repinta sus botones a cada cambio: el mismo botón repintado bajo el ratón no vuelve a sonar (ni el que llega solo, con el ratón quieto)
    let over = null, px = -1, py = -1;
    addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; }, { capture: true, passive: true });
    addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const b = btnOf(e) || e.target.closest?.('#qk button, #skyc'), k = b && keyOf(b); if (k && k !== over && !e.buttons && (e.clientX !== px || e.clientY !== py)) AU.sfx('tick', 'hover'); over = k; }, { capture: true, passive: true });
    addEventListener('focusin', e => { const b = btnOf(e); if (b && b.matches(':focus-visible')) AU.sfx('tick', 'move', 1); });
    addEventListener('input', e => { const i = e.target; if (i.type === 'range') AU.sfx('tick', 'slide', (i.value - i.min) / (i.max - i.min || 1)); }, true);
    addEventListener('click', e => { if (!btnOf(e) || e.target.type === 'range') return; const t = performance.now() / 1000; setTimeout(() => { if (!((AU.uiAt || 0) >= t)) AU.sfx('ui', 'click'); }); }, true);
  }
}
