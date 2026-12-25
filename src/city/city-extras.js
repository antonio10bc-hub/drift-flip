// Drift Flip · extras de la ciudad: dónde van las rampas hidráulicas, los carteles y las letras D-R-I-F-T-F-L-I-P.
import { onRoad, districtOf } from './city-grid.js';
import { createWordFx } from '../hud/word-fx.js';
import { FIX } from '../fixed.js';
import { followRamp } from './flow-fixes.js';
import { INK, RAIL } from '../render/looks.js';
import { $, fmt } from '../core/dom.js';
import { seedAt } from '../core/seed.js';
import { AIR, LIVE } from '../game/state.js';

export function extrasReset() { if (!LIVE.EX) return; for (const s of [...LIVE.EX.signs, ...AIR.signs]) if (s.broken) { s.broken = false; s.g.visible = true; } }

export function createCityExtras({ part, boxes, surfs, rails, kicker, railAt, railNear, groundH, RING, CITY, CRANE, AU, makeSign }) {
  seedAt('g:ex'); LIVE.EX = (() => {
    const busy = (x, z, r) => boxes.some(b => Math.abs(b.x - x) < b.hw + r && Math.abs(b.z - z) < b.hd + r)
      || surfs.some(s => Math.hypot(s.x - x, s.z - z) < r + 10) || rails.some(q => { const n = railNear(q, x, z); return n && n.d < r; }) || onRoad(x, z);
    const spread = (cands, n, seed = []) => {   // muestreo del punto más lejano: reparte por toda la ciudad
      const out = [...seed]; cands = cands.slice();
      while (out.length < n && cands.length) {
        let bi = 0, bd = -1;
        cands.forEach((c, i) => { const d = out.length ? Math.min(...out.map(o => Math.hypot(o.x - c.x, o.z - c.z))) : 1e9; if (d > bd) { bd = d; bi = i; } });
        out.push(cands.splice(bi, 1)[0]);
      }
      return out;
    };
    // ---- rampas hidráulicas: planas en la calle; se levantan cuando te acercas ----
    const cand = [];
    for (const c of [-120, -40, 40, 120]) for (let t = -168; t <= 168; t += 12) {
      if (Math.abs(Math.abs(t) - 40) < 18) continue;
      const dir = (t / 12 | 0) % 2 ? 1 : -1;
      if (!busy(c, t, 7)) cand.push({ x: c, z: t, yaw: dir > 0 ? 0 : Math.PI });
      if (!busy(t, c, 7)) cand.push({ x: t, z: c, yaw: dir > 0 ? Math.PI / 2 : -Math.PI / 2 });
    }
    const L = 8, H = 2.8;
    const pops = (FIX.pops?.map(([x, z, yaw]) => ({ x, z, yaw })) || spread(cand, 6)).map(p => {   // sitios congelados en src/fixed.js
      const sx = Math.sin(p.yaw), cz = Math.cos(p.yaw);
      kicker(p.x - sx * L / 2, p.z - cz * L / 2, p.yaw, 6, L, H);
      const s = surfs.at(-1), g = LIVE.world.children.at(-1); s.pop = true; g.userData.dyn = true;
      // franjas de aviso amarillas y negras en el suelo, alrededor de la plataforma
      for (let i = -2; i <= 2; i++) part(LIVE.world, 1, .04, .5, i % 2 ? INK : RAIL, p.x + Math.cos(p.yaw) * i * 1.2 - sx * (L / 2 + .6), .02, p.z - Math.sin(p.yaw) * i * 1.2 - cz * (L / 2 + .6), false);
      const o = { ...p, s, g, k: .05, up: false }; s.H = H * o.k; g.scale.y = o.k; return o;
    });
    // ---- carteles en el aire, al final de los saltos (rampas con hueco delante) ----
    const SC = [[0xd83a4a, 0xf4f4e8], [0x3a8ae8, 0xf2c230], [0x5ad06a, 0x0f0f1b], [0xe86a8a, 0xf4f4e8], [0xf2c230, 0x0f0f1b]];
    const sc = [];
    for (const s of surfs) {
      if (s.k !== 'k') continue; const top = s.b + (s.pop ? H : s.H); if (top - s.b < 1.8) continue;
      const ex = s.x + s.s * s.L, ez = s.z + s.c * s.L; if (groundH(ex + s.s * 2.5, ez + s.c * 2.5) > top - 1) continue;   // rampa que sube a otro nivel, no salto
      const d = 7 + (top - s.b) * .3, x = ex + s.s * d, z = ez + s.c * d, y = top + 1.3;   // donde pasa el coche a velocidad normal
      if (groundH(x, z) > y - 3.2 || boxes.some(b => b.h > y - 3 && Math.abs(b.x - x) < b.hw + 4 && Math.abs(b.z - z) < b.hd + 4)) continue;
      sc.push({ x, z, y, yaw: s.yaw });
    }
    // carteles gigantes que pide una pieza (sitio fijo); los normales no se ponen cerca
    const big = CITY.anchors.filter(a => a.type === 'bigsign').map(a => ({ x: a.x, z: a.z, y: a.y, yaw: a.yaw, sc: 2.6, col: a.col }));
    const magA = CITY.anchors.find(a => a.type === 'crane'), clear = c => !big.some(b => Math.hypot(b.x - c.x, b.z - c.z) < 20) && !(magA && Math.hypot(magA.gx - c.x, magA.gz - c.z) < 16);   // ni junto al gigante ni bajo el imán
    const free = FIX.signs?.map(([x, y, z, yaw, ci]) => followRamp({ x, y, z, yaw, ci })) || spread(sc.filter(clear), 22).map((p, i) => ({ ...p, ci: (i + big.length) % SC.length }));   // congelados en src/fixed.js
    const signs = [...big, ...free].map((p, i) => makeSign(p, i, LIVE.world));
    // ---- letras: D R I F T F L I P sobre barras repartidas por la ciudad (la primera, en la barra infinita) ----
    const WORD = 'DRIFTFLIP';
    const word = (w, key, css, prize) => { let got = new Set(); try { got = new Set(JSON.parse(localStorage.getItem(key)) || []); } catch (e) {} return { w, key, css, prize, got }; };
    const W = word(WORD, 'driftflip.letras', '#ff1f3d', 10000), WA = word('AEROPUERTO', 'driftflip.letras.aeropuerto', '#18b8e8', 15000);   // la del norte se coloca al montar el aeropuerto (airLetters)
    const rc = rails.filter(r => !r.own && !r.moving && !r.boss && r.len > 6).map(r => { const m = railAt(r, r.len / 2); return { x: m.x, z: m.z, h: m.h }; });
    const sk = railAt(RING, RING.len * .37), spots = FIX.letters?.map(([x, z, h]) => ({ x, z, h })) || spread(rc, WORD.length, [{ x: sk.x, z: sk.z, h: sk.h }]);   // congeladas en src/fixed.js
    // una I va en el aire, en el vuelo de la catapulta de la grúa imán (la del polígono, si cayó allí; si no, la segunda)
    const catI = CRANE ? ([2, 7].find(i => districtOf(spots[i].x, spots[i].z) === 'poligono') ?? 7) : -1;
    const letters = spots.map((p, i) => {
      return { ...p, i, W, ch: WORD[i], col: 0xff2f55, a: W.got.has(i) ? 0 : 1, y: p.h + 1.9, cat: i === catI, up: i === catI ? 0 : undefined, key: -1 };
    });
    // aviso para quien edita el mapa: carteles congelados sin su rampa debajo y letras sin su barra (pasa si se cambia una pieza)
    for (const s of free) if (!sc.some(c => Math.hypot(c.x - s.x, c.z - s.z) < 3)) console.warn('Drift Flip: cartel congelado sin su rampa en', s.x.toFixed(1), s.z.toFixed(1), '(src/fixed.js)');
    letters.forEach(L => { if (!L.cat && L.i && !rails.some(r => { const n = railNear(r, L.x, L.z); return n && n.d < 1.5 && Math.abs(n.h - L.h) < 1.5; })) console.warn('Drift Flip: letra', WORD[L.i], 'congelada sin su barra en', L.x.toFixed(1), L.z.toFixed(1), '(src/fixed.js)'); });
    const word_ = createWordFx($('wfx'), { sfx: (...a) => AU.sfx(...a), fmt });   // la palabra solo sale unos segundos, al coger una letra (entera, en TROFEOS)
    return { pops, signs, letters, word: word_, W, WA };
  })();
}
