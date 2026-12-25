// Drift Flip · Textos temporales y HUD de acción: truco, combo, derrape y avisos.
// - Un solo mensaje protagonista (#trick: truco, combo cobrado o combo perdido), a la izquierda, fuera de la trazada.
//   Su color es la dificultad (blanco, amarillo, rojo, negro con rayas) y crece con el combo.
// - Debajo, el combo en marcha (#combo): multiplicador en un estallido, puntos, frase según lo largo que va, últimos trucos y la
//   barra de lo que falta para cobrarlo. Y el derrape (#drift).
// - Los avisos (#pop) van en una cinta pequeña arriba. Entran de uno en uno: el nuevo sustituye al anterior.
// Las animaciones son de transform/opacity (Web Animations): no fuerzan recálculos de estilo en cada fotograma.

import { $, fmt, setTxt, setSty } from '../core/dom.js';
import { clamp } from '../core/math.js';
export const RANKS = [[3, '¡FINO!'], [5, '¡BRUTAL!'], [8, '¡SALVAJE!'], [12, '¡DE LOCOS!'], [17, '¡LEYENDA!']];
const TIER_C = ['#fff', '#fff', '#f2c230', '#ff1f3d', '#fff'];   // para el HUD de vídeo del modo creador
const TRICK_T = 1.3, BANK_T = 1.9, POP_T = 1.6, OUT = .22;

const tierOf = pts => pts >= 700 ? 4 : pts >= 350 ? 3 : pts >= 200 ? 2 : 1;
export const rankOf = mult => { let k = 0; while (k < RANKS.length && mult >= RANKS[k][0]) k++; return k; };

// los tres últimos trucos distintos, con los repetidos agrupados: «… WALLRIDE + GRIND ×4»
function lastItems(items) {
  const n = new Map(); for (const i of items) { const k = (n.get(i) || 0) + 1; n.delete(i); n.set(i, k); }
  const l = [...n].map(([i, k]) => k > 1 ? i + ' ×' + k : i);
  return (l.length > 3 ? '… ' : '') + l.slice(-3).join(' + ');
}

export function createHudFx() {
  const eT = $('trick'), eP = $('pop'), eC = $('combo'), eL = $('comboL'), eN = $('comboN'), eM = $('mult'), eR = $('comboR'), eB = $('comboB'), eD = $('drift');
  const eTn = eT.querySelector('b'), eTs = eT.querySelector('small');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const anim = (el, frames, ms, easing = 'cubic-bezier(.2, 1.5, .4, 1)') => { if (!calm.matches) el.animate(frames, { duration: ms, easing }); };
  const letter = () => document.body.classList.contains('letra');
  const setCls = (el, c) => { if (el._c !== c) { el._c = c; el.className = c; } };
  let trickT = 0, popT = 0, late = false, mult = 0, rank = 0, grow = 1, tier = 1, items = null, nItems = -1, col = '#fff';

  function hero(name, sub, cls, t, k) {
    setTxt(eTn, name); setTxt(eTs, sub); setCls(eT, 'hud ' + cls); trickT = t;
    setSty(eT, 'scale', k.toFixed(2)); setSty(eT, 'opacity', '1');
  }
  const slam = (from, ms) => anim(eTn, [{ scale: from, rotate: '-7deg', opacity: 0 }, { scale: .94, rotate: '1deg', opacity: 1, offset: .55 }, { scale: 1, rotate: '0deg' }], ms);

  return {
    trick(name, pts) {
      const rep = name.endsWith(' ↓');   // repetido en el mismo combo: vale menos
      tier = rep ? 1 : tierOf(pts);
      hero(rep ? name.slice(0, -2) : name, pts == null ? '' : '+' + fmt(pts) + (rep ? ' · REPETIDO' : ''), 't' + tier + (rep ? ' rep' : ''), TRICK_T, grow);
      slam(rep ? 1.15 : 1.35 + tier * .2, 240);
    },
    bank(total, m, rec, turbo) {
      const k = rankOf(m); tier = rec ? 4 : total >= 3000 ? 3 : total >= 800 ? 2 : 1;
      hero('+' + fmt(total), [rec ? '¡RÉCORD!' : k ? RANKS[k - 1][1] : '', m > 1 ? 'COMBO ×' + m : '', turbo ? 'TURBO' : ''].filter(Boolean).join(' · ') || 'COMBO', 'bank t' + tier, BANK_T, clamp(1.05 + total / 12000, 1.05, 1.45));
      slam(1.9, 320);
    },
    lose(pts) {
      tier = 1; hero('¡COMBO PERDIDO!', '−' + fmt(pts), 'lose', BANK_T, 1);
      anim(eT, [{ translate: '0 0', rotate: '0deg' }, { translate: '-9px 0' }, { translate: '8px 0' }, { translate: '-5px 0' }, { translate: '0 0' }], 300, 'linear');
    },
    pop(text, color = '#fff') {
      setTxt(eP, text); if (col !== color) { col = color; eP.style.setProperty('--c', color); }; popT = POP_T; late = letter(); setSty(eP, 'opacity', '1');
      anim(eP, [{ translate: '0 -14px', scale: '.8 1.25', opacity: 0 }, { translate: '0 0', scale: 1, opacity: 1 }], 180);
    },
    // cada fotograma: c = combo en marcha, bank = 0..1 de lo que falta para cobrarlo, drift = puntos del derrape (o null), lvl = nivel de turbo
    step(dt, c, bank, drift, lvl) {
      if (trickT > 0) { trickT -= dt; if (trickT < OUT) setSty(eT, 'opacity', String(+clamp(trickT / OUT, 0, 1).toFixed(2))); }
      if (popT > 0 && !(late && letter())) { popT -= dt;   // el aviso que llega mientras sale la palabra de las letras espera a que se vaya
        if (popT < OUT) setSty(eP, 'opacity', String(+clamp(popT / OUT, 0, 1).toFixed(2))); }
      if (eC.hidden !== !c) eC.hidden = !c;
      if (c) {
        if (c.items !== items) { items = c.items; nItems = -1; mult = 0; rank = 0; }
        if (nItems !== items.length) { nItems = items.length; setTxt(eL, lastItems(items)); }
        if (mult !== c.mult) {
          mult = c.mult; grow = 1 + Math.min(mult, 14) * .025; setTxt(eM, '×' + mult); setSty(eC, 'scale', grow.toFixed(3));
          anim(eM, [{ scale: 1.7, rotate: '-14deg' }, { scale: 1, rotate: '0deg' }], 260);
          const k = rankOf(mult);
          setCls(eC, 'hud r' + k); setTxt(eR, k ? RANKS[k - 1][1] : 'COMBO');
          if (k > rank) anim(eR, [{ scale: 2.2, opacity: 0 }, { scale: .9, opacity: 1, offset: .6 }, { scale: 1 }], 340);
          rank = k;
        }
        setTxt(eN, fmt(c.pts)); setSty(eB, 'transform', `scaleX(${(1 - bank).toFixed(2)})`);
      } else if (items) { items = null; grow = 1; }
      setTxt(eD, drift === null ? '' : 'DRIFT ' + fmt(drift)); setCls(eD, 'hud' + (lvl ? ' l' + lvl : ''));
    },
    clear() { trickT = popT = 0; setSty(eT, 'opacity', '0'); setSty(eP, 'opacity', '0'); setTxt(eD, ''); eC.hidden = true; },
    // lo mismo, para dibujarlo en el lienzo del modo creador
    video: () => ({
      drift: eD._t ? [eD._t, eD._c?.endsWith('l2') ? '#ff1f3d' : eD._c?.endsWith('l1') ? '#ff8a9a' : '#fff'] : null,
      pop: popT > 0 ? { t: eP._t, c: col, o: clamp(popT / OUT, 0, 1), k: 1 + Math.max(0, popT - POP_T + .15) * 1.5, dy: 0 } : null,
      trick: trickT > 0 ? { t: eTn._t, s: eTs._t, c: TIER_C[tier], o: clamp(trickT / OUT, 0, 1), k: +(eT._s.scale || 1) } : null,
      combo: eC.hidden ? null : { r: rank ? RANKS[rank - 1][1] : '', l: eL._t || '', n: eN._t || '', m: eM._t || '' },
    }),
  };
}
