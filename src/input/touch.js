// Controles táctiles. Cada control simula su tecla (keydown/keyup) para reutilizar toda la entrada de teclado.
// Móvil en vertical (src/input/mobile.js): un solo dedo. Mantener = acelerar; arrastrar = joystick (abajo frena);
// deslizar rápido ↖ ↗ = salto con giro (girando antes: helicóptero / sacacorchos), ↙ ↘ = front / back flip;
// doble toque y mantener (o un segundo dedo) = freno de mano. Mantener el botón del mapa = reiniciar.
// Tableta u otra pantalla táctil grande: botones redondos.
import { MOB, JOY } from './mobile.js';
import { icon } from '../hud/icons.js';
import { $ } from '../core/dom.js';
import { RACE } from '../game/state.js';
const key = (type, code) => dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true }));
const vib = ms => { try { navigator.vibrate?.(ms); } catch {} };

if (MOB) mobile();
else if (matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window) buttons();
if (MOB || document.body.classList.contains('touch')) blockGestures();

function mobile() {
  document.body.classList.add('touch', 'mob');
  const rot = document.createElement('div'); rot.id = 'rot'; rot.textContent = 'GIRA EL MÓVIL EN VERTICAL'; document.body.append(rot);
  if (matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches) try { screen.orientation?.lock?.('portrait')?.catch(() => {}); } catch {}   // instalado como app: se queda en vertical
  const R = 105, DEAD = 14, CURVE = 1.8, SWT = 160, BRK = 46;   // px de giro completo, zona muerta, curva de respuesta (suave cerca del centro), ventana del deslizamiento (ms), tirar hacia abajo para frenar
  const FLICK = [110, 52];   // volando: ventana del gesto (ms) y px hacia un lado. Girar normal es más lento y no llega
  const SW = () => Math.max(120, innerWidth * .32);   // deslizamiento mínimo: un gesto exagerado (un tercio de pantalla en SWT ms) para no saltar sin querer al conducir
  const ring = document.createElement('div'); ring.id = 'joy'; ring.innerHTML = '<i></i>'; ring.hidden = true; document.body.append(ring);
  const knob = ring.firstChild;
  const held = {}, hold = (code, on) => { if (!!held[code] === on) return; held[code] = on; key(on ? 'keydown' : 'keyup', code); };
  // solo se conduce sin menús abiertos (taller, mapa, ajustes, foto, repetición, selector…)
  const free = () => ['start', 'sel', 'selopt', 'garage', 'map', 'set', 'ph'].every(i => !$(i) || $(i).hidden) && !document.body.classList.contains('replay');
  let id = null, ox = 0, oy = 0, cx = 0, cy = 0, pts = [], cool = 0, upT = -1e9, upX = 0, upY = 0, hb2 = null;
  const show = () => { ring.style.transform = `translate(${ox}px,${oy}px)`; const k = 56 / R; knob.style.transform = `translate(${Math.max(-R, Math.min(R, cx - ox)) * k}px,${Math.max(-R, Math.min(R, cy - oy)) * k}px)`;   /* la bola no se sale del aro */ };
  const release = () => { id = null; JOY.on = false; JOY.x = 0; for (const c in held) hold(c, false); ring.hidden = true; pts = []; };
  const steer = () => {
    let dx = cx - ox, dy = cy - oy;
    if (Math.abs(dx) > R) { ox = cx - Math.sign(dx) * R; dx = cx - ox; }   // joystick flotante: el centro sigue al dedo si se pasa
    if (dy > R * 1.4) { oy = cy - R * 1.4; dy = cy - oy; } else if (dy < -R) { oy = cy + R; dy = cy - oy; }
    const lin = Math.abs(dx) < DEAD ? 0 : Math.min(1, (Math.abs(dx) - DEAD) / (R - DEAD));
    JOY.x = Math.sign(dx) * lin ** CURVE;   // curva: los movimientos pequeños corrigen poco (sin eses); a fondo, giro completo
    hold('KeyA', JOY.x < -.5); hold('KeyD', JOY.x > .5);   // A/D también como teclas: trucos y transfer en barras las leen
    const brake = dy > BRK; hold('KeyS', brake); hold('KeyW', !brake);
    show();
  };
  addEventListener('pointerdown', e => {
    if (e.target !== $('c')) return;
    if (id !== null) { if (hb2 === null && e.pointerId !== id) { hb2 = e.pointerId; hold('Space', true); } return; }   // segundo dedo: freno de mano
    if (!free()) return;
    const t = e.timeStamp;
    id = e.pointerId; ox = cx = e.clientX; oy = cy = e.clientY; pts = [{ x: cx, y: cy, t, jx: 0 }]; JOY.on = true; JOY.x = 0; JOY.trick = null;
    if (t - upT < 300 && Math.hypot(cx - upX, cy - upY) < 90) hold('Space', true);   // doble toque y mantener: freno de mano / derrape
    steer(); ring.hidden = false;
  });
  addEventListener('pointermove', e => {
    if (e.pointerId !== id) return;
    const t = e.timeStamp; cx = e.clientX; cy = e.clientY;
    pts.push({ x: cx, y: cy, t, jx: JOY.x }); while (pts.length > 1 && t - pts[0].t > SWT) pts.shift();   // solo cuenta lo recorrido en los últimos SWT ms
    const fly = document.body.classList.contains('dron'); if (fly) while (pts.length > 1 && t - pts[0].t > FLICK[0]) pts.shift();
    const p0 = pts[0], dx = cx - p0.x, dy = cy - p0.y;
    if (fly) {   // volando, el tonel es un toque rápido hacia ese lado: corto y en horizontal también vale
      if (t > cool && Math.abs(dx) > FLICK[1] && Math.abs(dx) > Math.abs(dy) * .6) { JOY.trick = dx < 0 ? 'barrelL' : 'barrelR'; cool = t + 320; vib(12); ox = cx; oy = cy; pts = [{ x: cx, y: cy, t, jx: 0 }]; ring.classList.remove('fl'); void ring.offsetWidth; ring.classList.add('fl'); }
    } else if (t > cool && Math.hypot(dx, dy) > SW() && Math.abs(dy) > Math.abs(dx) * .5 && Math.abs(dy) > 70) {   // deslizamiento rápido en diagonal: truco
      const L = dx < 0, px = p0.jx;   // el giro de antes del gesto elige helicóptero o sacacorchos
      JOY.trick = dy < 0 ? (L ? (px < -.5 ? 'heliL' : px > .5 ? 'corkL' : 'barrelL') : (px > .5 ? 'heliR' : px < -.5 ? 'corkR' : 'barrelR')) : (L ? 'front' : 'back');
      cool = t + 260; vib(12);
      ox = cx - Math.sign(px) * (Math.abs(px) ** (1 / CURVE) * (R - DEAD) + DEAD); oy = cy; pts = [{ x: cx, y: cy, t, jx: px }];   // el joystick sigue donde estaba antes del gesto
      ring.classList.remove('fl'); void ring.offsetWidth; ring.classList.add('fl');
    }
    steer();
  });
  const up = e => {
    if (e.pointerId === hb2) { hb2 = null; hold('Space', false); return; }
    if (e.pointerId !== id) return;
    upT = e.timeStamp; upX = cx; upY = cy; release(); hb2 = null;
  };
  for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, up);
  addEventListener('blur', release);
  // mantener el botón del mapa: reiniciar (en carrera, volver a la pista)
  const mb = document.querySelector('#qk [data-key="KeyZ"]');
  let lpT = 0, lpDone = false;
  mb?.addEventListener('pointerdown', () => { lpDone = false; mb.classList.add('lp'); lpT = setTimeout(() => { lpDone = true; mb.classList.remove('lp'); vib(30); if (RACE.on) RACE.again = true; else { key('keydown', 'KeyP'); key('keyup', 'KeyP'); } }, 600); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) mb?.addEventListener(ev, () => { clearTimeout(lpT); mb.classList.remove('lp'); });
  // en carrera, un botón a la vista para reiniciar: se mantiene, como la P (en la parrilla basta un toque)
  const rb = document.querySelector('#qk [data-key="KeyP"]');
  if (rb) {
    let dn = false; const off = () => { if (dn) { dn = false; key('keyup', 'KeyP'); } };
    rb.addEventListener('pointerdown', e => { e.preventDefault(); dn = true; key('keydown', 'KeyP'); rb.setPointerCapture?.(e.pointerId); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) rb.addEventListener(ev, off);
    rb.addEventListener('click', e => e.stopImmediatePropagation());
  }
  $('qk')?.addEventListener('click', e => { if (lpDone && e.target.closest('[data-key="KeyZ"]')) { lpDone = false; e.stopImmediatePropagation(); } }, true);
  // pantalla de inicio: los gestos en vez de las teclas
  const st = $('start')?.firstElementChild;
  if (st) {
    const sw = a => icon('swipe', 'ic', '', `rotate:${a}deg`);   // hacia dónde se desliza el dedo
    st.querySelector('.grid').innerHTML = '<section class="mh"><h2>CONTROLES</h2><ul>'
      + [[icon('hold'), 'MANTÉN EL DEDO: ACELERA'], [sw(-90) + sw(90), 'ARRÁSTRALO: GIRA · ABAJO: FRENA'], [sw(-45) + sw(45), 'DESLIZA: SALTO Y GIRO'], [sw(-135) + sw(135), 'DESLIZA: FRONT FLIP · BACK FLIP'], [sw(90) + sw(45), 'GIRA Y DESLIZA: HELICÓPTERO · SACACORCHOS'], [icon('hold') + icon('hold'), 'DOBLE TOQUE Y MANTÉN: DERRAPE'], ['MAPA', 'MANTÉN EL BOTÓN: REINICIAR']]
        .map(([k, v]) => `<li><b>${k}</b><span>${v}</span></li>`).join('') + '</ul></section>';
    const go = st.querySelector('.go'); if (go) go.textContent = 'TOCA PARA CONDUCIR';
  }
}

function buttons() {
  const B = [['l', 'KeyA', icon('arrow-left')], ['r', 'KeyD', icon('arrow-right')], ['q', 'KeyQ', 'Q'], ['e', 'KeyE', 'E'], ['h', 'Space', 'DERR'], ['b', 'KeyS', 'FRENO'], ['g', 'KeyW', 'GAS'], ['p', 'KeyP', icon('restart')], ['w', 'KeyG', icon('workshop')], ['m', 'Tab', icon('map')], ['f', 'KeyF', icon('photo')], ['x', 'KeyX', icon('dron')]];
  const box = document.createElement('div'); box.id = 'tc';
  for (const [id, code, txt] of B) {
    const b = document.createElement('button'); b.className = 't' + id; b.innerHTML = txt; b.setAttribute('aria-label', code); let on = false;
    const up = () => { if (on) { on = false; b.classList.remove('on'); key('keyup', code); } };
    // foto, taller y mapa: un toque (no se mantienen pulsados)
    b.addEventListener('pointerdown', e => { e.preventDefault(); if ('fwmx'.includes(id)) { key('keydown', code); key('keyup', code); return; } b.setPointerCapture?.(e.pointerId); if (!on) { on = true; b.classList.add('on'); key('keydown', code); } });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, up);
    box.append(b);
  }
  document.body.append(box); document.body.classList.add('touch');
  box.addEventListener('contextmenu', e => e.preventDefault());
}

function blockGestures() {
  // bloquear gestos nativos de iOS: pellizco de zoom (gesture*), zoom por doble toque y menú contextual
  for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, e => e.preventDefault(), { passive: false });
  document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
  let lastEnd = 0;
  document.addEventListener('touchend', e => {   // dos toques seguidos fuera de botones y campos: no dejar que Safari haga zoom
    const now = performance.now(); if (now - lastEnd < 350 && !e.target.closest('button,input,select,a,label,[data-pick],[data-z],#dlg,#jdlg')) e.preventDefault(); lastEnd = now;
  }, { passive: false });
  document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });
  addEventListener('contextmenu', e => { if (!e.target.closest('input')) e.preventDefault(); });
}
