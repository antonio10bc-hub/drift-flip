// Drift Flip · Mando (Gamepad API, disposición estándar: Xbox, PlayStation, Switch Pro). DISENO.md §23.
// Igual que el táctil: cada botón simula su tecla (así nada del juego distingue quién conduce) y los sticks usan JOY (src/input/mobile.js):
// giro analógico y truco directo. En los menús, la cruceta o el stick izquierdo mueven un foco por lo que se puede pulsar.
import { JOY } from './mobile.js';
import { $ } from '../core/dom.js';
import { LIVE } from '../game/state.js';
const key = (type, code) => dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true }));
const tap = code => { key('keydown', code); key('keyup', code); };
const DEAD = .16, CURVE = 1.4, TRIG = .15, FLICK = .72, REARM = .4;   // zona muerta y curva del giro; gatillo; stick derecho: truco al pasar de FLICK, y otro solo si antes vuelve de REARM
const TRICKS = ['barrelR', 'heliR', 'front', 'heliL', 'barrelL', 'corkL', 'back', 'corkR'];   // stick derecho, de 45 en 45 grados desde la derecha y en contra del reloj
const [A, B, X, Y, LB, RB, LT, RT, VIEW, MENU, , , UP, DOWN, LEFT, RIGHT] = Array.from({ length: 16 }, (_, i) => i);
export const R3 = 11;   // pulsar el stick derecho: el modo dron
const NAMES = {
  xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'VISTA', 'MENÚ', 'LS', 'RS'],
  ps: ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'SHARE', 'OPTIONS', 'L3', 'R3'],
  nin: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '+', 'L', 'R'],
};
const kind = id => /054c|playstation|dualsense|dualshock|^wireless controller/i.test(id) ? 'ps' : /057e|switch|joy-con|pro controller/i.test(id) ? 'nin' : 'xbox';

// D: { K, S(), sel(), photo(), replay(), running(), auto(), rumble() 0..1, blocked() sonido sin permiso, pop }
export function createPad(D) {
  const cl = document.body.classList, bar = document.createElement('div'); bar.id = 'padh'; bar.hidden = true; document.body.append(bar);
  let gp = null, gi = -1, live = false, N = NAMES.xbox, ctx = '', deaf = 0, steering = false, flick = true, warned = false, tips = 9, ang = 0;
  let foc = null, last = null, rep = null, repT = 0, txt = '';
  let was = [], now = [], lock = new Set();   // lock: lo que ya venía pulsado al cambiar de pantalla no cuenta hasta soltarlo
  const held = {};
  const down = i => now[i] && !lock.has(i), hit = i => now[i] && !was[i] && !lock.has(i);
  const want = W => { for (const c in { ...held, ...W }) { const on = !!W[c]; if (on !== !!held[c]) { held[c] = on; key(on ? 'keydown' : 'keyup', c); } else if (on) D.K[c] = true; } };   // (abrir un panel suelta las teclas: el gatillo que sigue apretado vuelve a contar)
  const letGo = () => { want({}); if (steering) { steering = false; JOY.on = false; JOY.x = 0; } };

  function pick() {
    const L = (navigator.getGamepads?.() || []); let g = null;
    for (const p of L) {
      if (!p || !p.connected) continue; const act = p.buttons.some(b => b.pressed);
      if (p.mapping !== 'standard') { if (act && !warned && !gp) { warned = true; D.pop('MANDO NO COMPATIBLE CON ESTE NAVEGADOR', '#fff'); } continue; }
      if (p.index === gi) g = g && !act ? g : p; else if (act || !g) { if (!L[gi]?.connected || act) g = p; }
    }
    return g;
  }
  const alive = on => { if (on === live) return; live = on; cl.toggle('pad', on); if (!on) { focus(null); paint(''); } };
  addEventListener('keydown', e => { if (e.isTrusted) alive(false); }, true);
  for (const n of ['pointerdown', 'wheel']) addEventListener(n, e => { if (e.isTrusted) alive(false); }, { capture: true, passive: true });
  addEventListener('pointermove', e => { if (e.isTrusted && Math.abs(e.movementX) + Math.abs(e.movementY) > 6) alive(false); }, { capture: true, passive: true });

  // ---------- en qué pantalla estamos: la de más arriba manda ----------
  const vis = id => { const e = $(id); return !!e && !e.hidden; };
  function where() {
    if (vis('inv')) return 'inv'; if (vis('set')) return 'set'; if (vis('crp')) return 'crp'; if (D.photo()) return 'photo'; if (vis('map')) return 'map';
    if (vis('garage') && !$('garage').classList.contains('out')) return 'garage';
    if (D.sel()) return 'sel'; if (!D.running()) return 'start'; if (D.replay()) return 'replay'; if (vis('rend')) return 'rend'; return 'drive';
  }
  const box = () => ({ garage: [$('garage'), $('mycars')] })[ctx] || [$(ctx)];

  // ---------- foco de los menús ----------
  function focus(e) { if (foc === e) return; foc?.classList.remove('pf'); foc = e; if (e) { e.classList.add('pf'); last = e.getBoundingClientRect(); e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); e.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse' })); last = e.getBoundingClientRect(); } }
  const items = () => box().flatMap(r => r && !r.hidden ? [...r.querySelectorAll('button, input, [data-pick], [data-fab]')] : []).filter(e => { if (e.disabled || e.type === 'file') return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; });
  const first = L => (ctx === 'map' && L.find(e => e.matches('[data-s].on'))) || (ctx === 'inv' && L.find(e => e.matches('.red'))) || L[0];
  const mid = r => [(r.left + r.right) / 2, (r.top + r.bottom) / 2];
  function sync() {   // el menú se repinta a cada clic: el foco vuelve a lo que haya en el mismo sitio
    if (foc?.isConnected && foc.getClientRects().length) return true;
    const L = items(); if (!L.length) { foc = null; return false; }
    if (!last) { focus(first(L)); return true; }
    const [x, y] = mid(last); let b = null, bd = 1e9; for (const e of L) { const [a, c] = mid(e.getBoundingClientRect()), d = Math.hypot(a - x, c - y); if (d < bd) { bd = d; b = e; } }
    focus(b); return true;
  }
  const scroll = dy => { for (const r of box()) for (const e of r ? [r, ...r.querySelectorAll('*')] : []) if (e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)) { e.scrollTop += dy; return true; } return false; };
  function move(dx, dy) {
    if (!foc || !sync()) { sync(); return; }
    if (foc.type === 'range' && dx) { const v = +foc.value; foc.value = v + dx * (+foc.step || 1); if (+foc.value !== v) foc.dispatchEvent(new Event('input', { bubbles: true })); return; }
    const r = foc.getBoundingClientRect(), [x, y] = mid(r); let b = null, bs = 1e9;
    for (const e of items()) {
      if (e === foc) continue; const q = e.getBoundingClientRect(), [a, c] = mid(q);
      const along = dx ? (a - x) * dx : (c - y) * dy; if (along < 4) continue;
      const edge = dx ? (dx > 0 ? q.left - r.right : r.left - q.right) : (dy > 0 ? q.top - r.bottom : r.top - q.bottom); if (edge < -Math.min(dx ? r.width : r.height, dx ? q.width : q.height) / 2) continue;
      const gap = dx ? Math.max(0, q.top - r.bottom, r.top - q.bottom) : Math.max(0, q.left - r.right, r.left - q.right), off = dx ? Math.abs(c - y) : Math.abs(a - x);
      const s = Math.max(0, edge) + gap * 3 + off * .3; if (s < bs) { bs = s; b = e; }
    }
    if (b) { focus(b); } else if (dy) scroll(dy * 90);
  }
  function press() {
    if (!sync()) return; const e = foc;
    if (e.type === 'range') return;
    if (e.tagName === 'INPUT') { e.focus(); e.select?.(); return; }
    e.click(); if (!e.isConnected) foc = null;
  }
  const side = (sel, d) => { const L = [...document.querySelectorAll(sel)], i = L.findIndex(e => e.classList.contains('on')); if (L.length) L[(i + d + L.length) % L.length].click(); };

  // cruceta o stick, con repetición al mantener
  function dir(dt, stick = true, ax = 0) {
    const g = gp.axes, x = stick || ax ? g[ax] : 0, y = stick || ax ? g[ax + 1] : 0, dp = ax ? () => false : down;
    let d = dp(LEFT) ? 'l' : dp(RIGHT) ? 'r' : dp(UP) ? 'u' : dp(DOWN) ? 'd' : Math.hypot(x, y) > .55 ? (Math.abs(x) > Math.abs(y) ? (x < 0 ? 'l' : 'r') : (y < 0 ? 'u' : 'd')) : null;
    if (lock.has('st')) { if (d) return null; lock.delete('st'); }
    if (d !== rep) { rep = d; repT = .38; return d; }
    if (d && (repT -= dt) <= 0) { repT = .1; return d; }
    return null;
  }
  const VEC = { l: [-1, 0], r: [1, 0], u: [0, -1], d: [0, 1] }, ARR = { l: 'ArrowLeft', r: 'ArrowRight', u: 'ArrowUp', d: 'ArrowDown' };

  // ---------- la barra de ayuda ----------
  const k = (i, t) => `<span><b>${typeof i === 'number' ? N[i] : i}</b>${t}</span>`;
  function paint(html) { if (html === txt) return; txt = html; bar.innerHTML = html; bar.hidden = !html; }
  const HELP = {
    inv: () => k(A, 'ELEGIR') + k(B, 'CERRAR'), set: () => k(A, 'ELEGIR') + k('◀ ▶', 'CAMBIAR') + k(B, 'CERRAR'), crp: () => k(A, 'ELEGIR') + k(B, 'CERRAR'), rend: () => k(A, 'ELEGIR'),
    map: () => k(A, 'ELEGIR') + k(LB, '') + k(RB, 'SECCIÓN') + k(B, 'VOLVER'),
    garage: () => k('✚', 'PIEZA') + k(LB, '') + k(RB, 'ZONA') + k('RS', 'BOTONES') + k(A, 'PULSAR') + k(Y, 'DESHACER') + k(B, 'SALIR'),
    sel: () => k('◀ ▶', 'ELEGIR') + k(A, 'JUGAR') + k(B, 'VOLVER') + k(MENU, 'AJUSTES'), start: () => k(A, 'JUGAR'),
    photo: () => k(A, 'GUARDAR') + k('LS RS', 'CÁMARA') + k(RT, 'ZOOM') + k(X, 'FILTRO') + k(LB, 'HORA') + k(RB, 'DESENFOQUE') + k(Y, 'ESTUDIO') + k(VIEW, 'CALIDAD') + k(MENU, 'BARRIDO') + k(B, 'SALIR'),
    replay: () => k(A, 'PAUSA') + k('◀ ▶', 'FOTOGRAMA') + k(X, 'FILTRO') + k(B, 'SALIR'),
    drive: () => tips > 0 && !LIVE.DRONE?.on ? k(RT, 'ACELERAR') + k(A, 'DERRAPE') + k('RS', 'SALTO Y TRUCOS') + k(VIEW, 'MENÚ') : '',
  };
  function guide() {   // la chuleta de AJUSTES
    const g = (t, L) => `<div class="kg"><i>${t}</i><div>${L.map(([i, s]) => `<span><b>${typeof i === 'number' ? N[i] : i}</b> ${s}</span>`).join('')}</div></div>`, el = $('padk'); if (!el) return;
    el.innerHTML = g('CONDUCIR', [['LS', 'GIRAR'], [RT, 'ACELERAR'], [LT, 'FRENAR'], [A, 'FRENO DE MANO'], [Y, 'CLAXON'], [RB, 'PARACAÍDAS']])
      + (LIVE.RIV?.ceroDone ? g('MODO DRON', [[R3, 'DRON'], [A, 'SUBIR'], [RB, 'BAJAR'], [`${N[X]} ${N[B]}`, 'TONEL'], [LB, 'MISILES']]) : '')
      + g('TRUCOS CON EL STICK DERECHO', [['← →', 'BARREL ROLL'], ['↑', 'FRONT FLIP'], ['↓', 'BACK FLIP'], ['↖ ↗', 'HELICÓPTERO'], ['↙ ↘', 'SACACORCHOS'], [`${N[X]} ${N[B]}`, 'COMO Q Y E'], [`${N[LT]}+${N[RT]}`, 'MANUAL']])
      + g('MENÚS', [[VIEW, 'MENÚ'], [MENU, 'AJUSTES'], ['✚ ↑', 'FOTO'], ['✚ ↓', 'REINICIAR'], ['✚ ←', 'REINICIAR PIEZA'], ['✚ →', 'REPETICIÓN']]);
  }

  // ---------- vibración: golpes (S.trauma sube) y un zumbido en barras y derrapes ----------
  let env = 0, tr0 = 0, rumT = 0, rumOn = false;
  function rumble(dt) {
    const S = D.S(), v = ctx === 'drive' ? D.rumble() : 0, tr = S?.trauma || 0; if (tr > tr0 + .04) env = Math.max(env, Math.min(1, (tr - tr0) * 1.6)); tr0 = tr; env = Math.max(0, env - dt * 3.2);
    if ((rumT -= dt) > 0) return; const s = env * v, w = Math.max(env * .6, S?.grind ? .22 : S?.wall ? .18 : S?.drifting ? .1 : 0) * v, act = gp.vibrationActuator;
    if (!act?.playEffect || (s < .03 && w < .03 && !rumOn)) return;
    rumOn = s >= .03 || w >= .03; rumT = .09; try { act.playEffect('dual-rumble', { duration: rumOn ? 130 : 1, strongMagnitude: s, weakMagnitude: w })?.catch?.(() => {}); } catch {}
  }

  const flicked = () => { const x = gp.axes[2], y = gp.axes[3], m = Math.hypot(x, y); if (m < REARM) flick = true; if (!flick || m < FLICK) return null; flick = false; return TRICKS[(Math.round(Math.atan2(-y, x) / (Math.PI / 4)) + 8) % 8]; };
  const RUN = {
    drive(dt) {
      const x = gp.axes[0], l = Math.max(0, Math.abs(x) - DEAD) / (1 - DEAD), j = Math.sign(x) * Math.min(1, l) ** CURVE;
      if (j && !D.auto()) { steering = JOY.on = true; JOY.x = j; } else if (steering) { steering = JOY.on = false; JOY.x = 0; }   // con el stick quieto valen las teclas
      const fly = LIVE.DRONE?.on; if (hit(R3)) tap('KeyX');   // volando (§30): A sube, RB baja, LB dispara y X, B o el stick derecho hacen el tonel
      want({ KeyW: gp.buttons[RT].value > TRIG, KeyS: gp.buttons[LT].value > TRIG, KeyA: j < -.5, KeyD: j > .5, Space: down(A) || !fly && down(LB), ShiftLeft: fly && down(RB), KeyR: fly && down(LB), KeyB: down(Y), KeyP: down(DOWN) });   // reiniciar se mantiene: en carrera un toque no basta
      const t = flicked(); if (t) { JOY.trick = t; tips = Math.min(tips, 1.5); }
      if (hit(X)) tap('KeyQ'); if (hit(B)) tap('KeyE'); if (!fly && hit(RB)) tap('Digit1');
      if (hit(UP)) tap('KeyF'); else if (hit(LEFT)) tap('KeyO'); else if (hit(RIGHT)) tap('KeyL');
      else if (hit(VIEW)) tap('Tab'); else if (hit(MENU)) tap('KeyC');
      if (tips > 0) tips -= dt;
    },
    list(dt) { const d = dir(dt); if (d) move(...VEC[d]); else sync(); const y = gp.axes[3]; if (Math.abs(y) > .3) scroll(y * dt * 900); if (hit(A)) press(); },
    back(code) { const a = document.activeElement; if (a?.tagName === 'INPUT' && a.type !== 'range') { a.blur(); return; } tap(code); },
    inv(dt) { RUN.list(dt); if (ctx === 'inv' && hit(B)) tap('Escape'); },
    crp(dt) { RUN.list(dt); if (hit(B)) tap('Escape'); },
    set(dt) { RUN.list(dt); if (hit(B) || hit(MENU)) RUN.back('Escape'); },
    map(dt) { RUN.list(dt); if (hit(B)) RUN.back('Escape'); else if (hit(VIEW)) tap('Tab'); else if (hit(LB) || hit(RB)) { side('#map [data-s]', hit(LB) ? -1 : 1); focus(document.querySelector('#map [data-s].on')); } },
    rend(dt) { RUN.list(dt); if (hit(VIEW)) tap('Tab'); },
    garage(dt) {   // la cruceta edita como las flechas; el stick izquierdo y los gatillos prueban el coche; el derecho recorre los botones
      const x = gp.axes[0]; want({ KeyW: gp.buttons[RT].value > TRIG, KeyS: gp.buttons[LT].value > TRIG, KeyA: x < -.4, KeyD: x > .4, Space: !foc && down(A) });
      const r = Math.hypot(gp.axes[2], gp.axes[3]) > .55, d = dir(dt, false, r ? 2 : 0);
      if (d && r) { if (foc && sync()) move(...VEC[d]); else { const L = items(); focus(L.find(e => e.classList.contains('on')) || L[0]); } } else if (d) { focus(null); tap(ARR[d]); }
      if (foc && !foc.isConnected) sync(); if (foc && hit(A)) press();
      if (hit(LB) || hit(RB)) { focus(null); side('#garage [data-tab]', hit(LB) ? -1 : 1); } if (hit(X)) tap('KeyQ'); if (hit(Y)) tap('KeyZ'); if (hit(B)) RUN.back('KeyG');
    },
    sel(dt) { const d = dir(dt); if (d) tap(ARR[d]); if (hit(A)) tap('Enter'); if (hit(B)) tap('Escape'); if (hit(MENU)) tap('KeyC'); if (hit(VIEW)) tap('Tab'); },
    start() { if (hit(A)) tap('Space'); },
    photo(dt) {
      const [x, , , y] = gp.axes; want({ KeyA: x < -.35, KeyD: x > .35, KeyW: gp.buttons[RT].value > TRIG, KeyS: gp.buttons[LT].value > TRIG, KeyQ: y < -.35, KeyE: y > .35, KeyI: gp.axes[1] < -.4, KeyK: gp.axes[1] > .4, KeyJ: gp.axes[2] < -.4, KeyL: gp.axes[2] > .4, KeyZ: down(10), KeyX: down(11) });
      if (hit(LEFT) || hit(RIGHT)) { ang = (ang + (hit(LEFT) ? 3 : 1)) % 4; tap('Digit' + (ang + 1)); }
      for (const [b, c] of [[A, 'Enter'], [B, 'Escape'], [X, 'KeyT'], [Y, 'KeyG'], [LB, 'KeyH'], [RB, 'KeyB'], [UP, 'KeyO'], [DOWN, 'KeyV'], [VIEW, 'KeyC'], [MENU, 'KeyM']]) if (hit(b)) { tap(c); break; }
    },
    replay(dt) { const d = dir(dt); if (d === 'l' || d === 'r') tap(ARR[d]); if (hit(A)) tap('Space'); else if (hit(X)) tap('KeyT'); else if (hit(B)) tap('KeyL'); else if (hit(UP)) tap('KeyF'); },
  };

  return {
    get on() { return live; }, get ctx() { return ctx; }, name: i => N[i],
    step(dt) {
      const g = document.hasFocus() ? pick() : null;
      if (!g) {
        if (gp) { const gone = !(navigator.getGamepads?.() || [])[gi]?.connected; letGo(); was = []; now = [];
          if (gone) { const d = live && ctx === 'drive'; gp = null; gi = -1; cl.remove('padc'); alive(false); D.pop('MANDO DESCONECTADO', '#fff'); if (d) tap('Tab'); } }   // en plena marcha: pausa con el menú
        return;
      }
      if (g.index !== gi) { letGo(); gi = g.index; N = NAMES[kind(g.id)]; cl.add('padc'); guide(); ctx = ''; if (g.buttons.length) D.pop('MANDO CONECTADO', '#fff'); }
      gp = g; was = now; now = g.buttons.map((b, i) => i === LT || i === RT ? b.value > TRIG : b.pressed);
      for (const i of lock) if (i !== 'st' && !now[i]) lock.delete(i);
      if (!live) { if (now.some(Boolean) || g.axes.some(a => Math.abs(a) > .5)) { alive(true); ctx = ''; } else { if (Object.values(held).some(Boolean) || steering) letGo(); return; } }
      const c = where();
      if (c !== ctx) { const w = ctx; letGo(); focus(null); last = null; rep = null; ctx = c; if (w) { lock = new Set(now.map((v, i) => v ? i : -1).filter(i => i >= 0)); lock.add('st'); deaf = c === 'rend' ? .5 : 0; } else lock.delete('st'); }
      if (deaf > 0) { deaf -= dt; now.forEach((v, i) => v && lock.add(i)); }
      RUN[c](dt); rumble(dt); paint((HELP[c]?.() || '') + (c !== 'drive' && D.blocked() ? `<em>PULSA UNA TECLA PARA ACTIVAR EL SONIDO</em>` : ''));
    },
  };
}
