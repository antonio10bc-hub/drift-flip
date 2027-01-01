// Drift Flip · los jefes te hablan (DISENO.md §20.14): el mismo cuadro que CHISPA, con el coche y el color de cada uno. Es una película más (LIVE.DFILM): mientras dura, el mundo espera.
// ESPACIO, INTRO, un toque o el botón del mando: siguiente frase · ESC o SALTAR: se acaba la conversación.
import { createTalkBox } from '../hud/talk-box.js';

const PASS = /^(Key[WASDM]|Arrow(Up|Down|Left|Right))$/, NEXT = /^(Space|Enter|NumpadEnter)$/;

// H: { AU, LCARS, front, pressed, pad(i): nombre del botón }
export function createBossTalk(H) {
  const { AU } = H, box = createTalkBox({ id: 'jdlg', AU, LCARS: H.LCARS, front: H.front }), { el, busy, mode } = box, cl = document.body.classList;
  let f = null;
  // o: { def, color, lines, delay: s antes de empezar, cine: sin HUD, line(i): al decir cada frase, ask: { code, sel, next }: la última pide esa tecla o ese botón, done(hecho) }
  function start(o) { stop(); f = { ...o, t: -(o.delay || 0), i: -1 }; }
  function stop() { if (!f) return; f = null; cl.remove('dinc'); box.shut(); box.face(null); }
  const asks = () => f.ask && f.i === f.lines.length - 1;
  function end(ok) { const o = f; stop(); o.line?.(-1); o.done?.(!!ok); }
  function next() {
    if (busy()) return box.all(); if (f.i >= 0 && asks()) return box.nope();
    if (++f.i >= f.lines.length) return end(); if (f.i) AU.sfx('ui', 'click'); else AU.sfx('jefe', f.def.id);
    const m = mode(), a = asks() && f.ask.next; box.say(f.lines[f.i], a ? a[m] || H.pad(a.pad) : { key: 'ESPACIO', touch: 'SIGUIENTE' }[m] || H.pad(0), a ? H.pad(a.pad) : ''); f.line?.(f.i);
  }
  const on = () => !!f && f.i >= 0;
  addEventListener('click', e => {
    if (!on()) return; const q = s => e.target.closest?.(s); if (asks() && q(f.ask.sel)) return;   // ese botón manda su tecla
    e.stopImmediatePropagation(); e.preventDefault(); if (q('.sk')) { AU.sfx('ui', 'back'); end(); } else if (asks() && q('.nx') && !busy()) end(true); else next();
  }, true);
  return {
    start, stop, get on() { return on(); }, get busy() { return !!f; }, get t() { return f ? f.t : null; }, get line() { return f ? f.i : -1; }, skip() {},
    step(dt) {
      if (!f) return; f.t += dt; if (f.t < 0) return; for (const k in H.pressed) H.pressed[k] = false;
      if (f.i < 0) { if (f.cine) cl.add('dinc'); box.face(f.def, f.color); next(); } box.step(dt);
    },
    key(e) {
      if (!on() || e.type !== 'keydown' || PASS.test(e.code) || e.metaKey || e.ctrlKey) return;
      e.stopImmediatePropagation(); e.preventDefault(); if (e.repeat) return;
      if (e.code === 'Escape') { AU.sfx('ui', 'back'); end(); } else if (asks() && e.code === f.ask.code) end(true); else if (NEXT.test(e.code)) next();
    },
  };
}
