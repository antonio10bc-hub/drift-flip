// Drift Flip · CIUDAD / CENTRO estilo Chongqing: megaciudad vertical, terrazas Hongyadong, skybridges, estaciones Liziba y neones.
// programas LED de las torres genéricas: 0..10 clásicos y 12..31 paneles pixel-art (src/city/led-panels/); el 11 es el de combo
const LED_POOL = [...Array(11).keys(), ...Array.from({ length: 20 }, (_, k) => 12 + k)];
import { REAL_GLASS } from '../render/glass.js';
export function createChongqing(ctx) {
  const {
    B, BR, WB, boxes, surfs, rails, anchors, fx, pieces,
    setT, getT, getK, setK, W, Wr, WY, getPF,
    solid, decoR, deco, shadow, lanternLine, ramp, rail, arc, platform, brk, tree, bush, lamp, crate, crates, drums, cone, litBand, corner,
    GR, DK, CONT, BCOL, BTHEME, SIGN_COLS, WINC, INK, IN, CELL, TAU,
    rnd, pick, clamp, rngOf, shade, createRng, footBusy, laneNear, nearLink, ring, railNear, districtOf, CANAL,
  } = ctx;

  // Helpers seguros para el lote nocturno WB (solo WB.g se renderiza en M.win → glow=true siempre)
  const wbBox = (w, h, d, c, x, y, z, ry = 0) => WB.box(w, h, d, c, x, y, z, ry, false, true);
  const wbDecoR = (w, h, d, c, x, y, z, ry = 0) => { const [X, Z] = W(x, z); WB.box(w, h, d, c, X, y, Z, WY(ry), false, true); };
  const wbDeco = (w, h, d, c, x, y, z, ry = 0) => { const K = getK(); wbDecoR(w * K, h, d * K, c, x, y, z, ry); };

  // Helper para rampas elevadas sobre cubiertas (sin columnas hasta y=0; hang:true permite paso libre por debajo)
  const skyRamp = (x, z, yaw, w, L, H, b, cols = [0x3c4658, 0x4d596e], lipCol = 0x38e8ff) => {
    const K = getK();
    const [X, Z] = W(x, z), Y = WY(yaw);
    const ww = w * K, LL = L * K;
    const s = { k: 'k', x: X, z: Z, yaw: Y, w: ww, L: LL, H, b, end: LL, s: Math.sin(Y), c: Math.cos(Y), hang: true };
    surfs.push(s);
    const n = Math.max(8, Math.round(LL / 1.0));
    for (let i = 0; i < n; i++) {
      const dh = (i + .6) / n * H + .16, u = (i + .5) * LL / n;
      B.box(ww, dh, LL / n + .03, cols[i % cols.length], X + s.s * u, b + dh / 2, Z + s.c * u, Y);
    }
    B.box(ww + .22, .24, .34, lipCol, X + s.s * (LL - .16), b + H, Z + s.c * (LL - .16), Y, false, true);
    wbBox(ww + .26, .28, .38, lipCol, X + s.s * (LL - .16), b + H, Z + s.c * (LL - .16), Y);
    return s;
  };

  // Paleta luminosa realista de rascacielos modernos de muro cortina de vidrio y aluminio (4 variantes arquitectónicas)
  const CQ_THEMES = [
    // 0: Crystal Silver-Ice Glass
    {
      name: 'silverIce',
      body: 0xc8d5e0, top: 0xd5e0ea, spandrel: 0x9aa6b4, mullion: 0xeef3f8,
      trim: 0xb2beca, glass: 0xb4c8da, glint: 0xf4faff, parapet: 0xdbe6f0,
      accent: 0x28d8f8, neon: 0x38e8ff, neon2: 0xffc848,
    },
    // 1: Pearl Light-Grey Glass
    {
      name: 'pearlGrey',
      body: 0xc2c9d2, top: 0xcfd6de, spandrel: 0x8e96a2, mullion: 0xe8ecf2,
      trim: 0xa6aeb8, glass: 0xb0bac6, glint: 0xf2f6fa, parapet: 0xd4dae2,
      accent: 0x42e4f8, neon: 0x62f0ff, neon2: 0xff428a,
    },
    // 2: Champagne Ivory Glass
    {
      name: 'champagne',
      body: 0xd6d0c4, top: 0xe0dbd0, spandrel: 0x9e968a, mullion: 0xf4f0e8,
      trim: 0xbab2a6, glass: 0xc2cacd, glint: 0xfffdf4, parapet: 0xe4dfd4,
      accent: 0xe8b44c, neon: 0xffcc52, neon2: 0x42e2ff,
    },
    // 3: Pale Mist-Steel Glass
    {
      name: 'paleSteel',
      body: 0xc0d2d6, top: 0xcedee2, spandrel: 0x8e9fa6, mullion: 0xecf4f6,
      trim: 0xa6b6bc, glass: 0xaac4ca, glint: 0xf2fcff, parapet: 0xd4e6ea,
      accent: 0xf03878, neon: 0x38e8ff, neon2: 0xff3a88,
    },
  ];
  // cada barrio, su paleta (DISENO.md §2.7): se sabe dónde estás de un vistazo. Mismo azar por posición que CQ_THEMES: solo cambian los colores
  const mix = (a, b, t) => [16, 8, 0].reduce((c, k) => c | Math.round((a >> k & 255) * (1 - t) + (b >> k & 255) * t) << k, 0);
  const tone = (name, body, spandrel, mullion, glass, neon, neon2) => ({ name, band: mix(body, 0x3f6c90, .42), body, top: shade(body, 1.06), spandrel, mullion, trim: shade(spandrel, 1.18), glass, glint: 0xf6fbff, parapet: shade(body, 1.08), accent: neon, neon, neon2 });
  const BARRIO = {
    oeste: [tone('terracota', 0xdc9a78, 0xa8604a, 0xf8e8d4, 0xe8b494, 0xff9a4a, 0xffd24a), tone('crema', 0xecd6ae, 0xb48a5c, 0xfff6e2, 0xd8c8a8, 0xffc24a, 0xff6a5a), tone('rosa', 0xe0a8a0, 0xa86470, 0xfae8e4, 0xe8c0b8, 0xff6a8a, 0xffb84a), CQ_THEMES[2]],
    mar: [tone('mar', 0xe6eeee, 0x4a9cb0, 0xffffff, 0xa8d4e0, 0x38e8ff, 0x4a9aff), tone('azulon', 0x86b4d6, 0x3e6c9c, 0xe8f4fc, 0xa4cce6, 0x4ab8ff, 0xffffff), tone('espuma', 0xd6e8e2, 0x6aaca4, 0xf8fffc, 0xb8dcd8, 0x4affd8, 0x38b8ff), CQ_THEMES[0]],
    norte: [tone('lila', 0xbcb2de, 0x7a6cae, 0xf0ecff, 0xc4c4ec, 0xc06aff, 0x38e8ff), tone('indigo', 0x8e9cd2, 0x4e5a96, 0xe8ecff, 0xa8b8e4, 0x6a8aff, 0xff4ad0), tone('orquidea', 0xdcb6d2, 0x9a6a94, 0xfceefa, 0xe0c8e0, 0xff5ac8, 0x8a8aff), CQ_THEMES[1]],
    este: [tone('menta', 0xb0d4b8, 0x6a9c78, 0xf0fcf0, 0xc0dcc8, 0x5affa0, 0xffe04a), tone('salvia', 0xdcdcba, 0x8e9a66, 0xfcfcec, 0xccd8b8, 0xc8ff5a, 0x4affd0), tone('arena', 0xe8dcc2, 0x7fa084, 0xfffaf0, 0xd0dcc8, 0xffd86a, 0x5affa0), CQ_THEMES[3]],
  };
  const barrioThemes = (x, z) => z < -100 ? BARRIO.mar : z > 100 ? BARRIO.norte : x < 0 ? BARRIO.oeste : BARRIO.este;
  const CQ_NEON = [0xe82e3c, 0xf5b82e, 0x28d8f8, 0xf03890, 0xff7828, 0x40e8b8];
  let ledTowerCount = 0;

  // Helper reutilizable: Skybridge elevado estilo Raffles City entre dos torres (sin colisión baja, solo visual)
  const skybridge = (x1, x2, z, y, width = 4.4, glowCol = 0x38e8ff) => {
    const K = getK();
    const cx = (x1 + x2) / 2, span = Math.abs(x2 - x1), spanW = span * K, Wd = width;
    if (spanW < 4) return;
    // viga cajón inferior + cuerpo acristalado panorámico + cubierta metálica
    decoR(spanW + .6, .65, Wd + .3, 0x343c4c, cx, y - 1.15, z, 0, true);
    decoR(spanW + .4, 2.0, Wd, 0xb0c8dc, cx, y + .15, z, 0, false); if (REAL_GLASS) B.pane(Math.round(spanW / 1.6), 2);
    decoR(spanW + .45, .42, Wd + .12, 0xf0f8ff, cx, y + .55, z, 0, false);
    decoR(spanW + .7, .48, Wd + .45, 0x626e80, cx, y + 1.38, z, 0, true);
    decoR(spanW + .8, .22, Wd + .52, 0xd8a83c, cx, y + 1.66, z, 0, false);
    // costillas verticales de acero y costillas luminosas inferiores/interiores de noche
    const nRibs = Math.max(3, Math.floor(spanW / 4.2));
    for (let i = 0; i <= nRibs; i++) {
      const lx = x1 + (x2 - x1) * (i / nRibs);
      decoR(.26, 2.75, Wd + .42, 0x465264, lx, y + .12, z, 0, false);
      if (i > 0 && i < nRibs) wbDecoR(.24, .22, Wd + .5, glowCol, lx, y - 1.48, z, 0);
    }
    wbDecoR(spanW - .4, .24, Wd + .22, glowCol, cx, y - .95, z, 0);
    wbDecoR(spanW - .8, 1.1, Wd + .08, glowCol === 0x38e8ff ? 0xa8f2ff : 0xffe090, cx, y + .15, z, 0);
  };

  // Helper reutilizable: Portal cibernético de neón en arco (pilares fuera del paso, viga alta luminosa)
  const neonArch = (x, z, span, yTop, ry = 0, col1 = 0xff3878, col2 = 0x38e8ff) => {
    const K = getK(), cs = Math.cos(ry), sn = Math.sin(ry), half = span / 2;
    const ox = cs * half, oz = -sn * half;
    for (const s of [-1, 1]) {
      const px = x + s * ox, pz = z + s * oz;
      decoR(.62, yTop, .62, 0x222632, px, yTop / 2, pz, ry, true);
      decoR(.72, 1.2, .72, 0x383e4e, px, .6, pz, ry, false);
      wbDecoR(.22, yTop - 1.4, .7, col1, px, yTop / 2 + .3, pz, ry);
    }
    const Wspan = span * K + 1.2;
    decoR(Wspan, 1.05, .82, 0x1c202c, x, yTop + .42, z, ry, true);
    decoR(Wspan + .3, .26, .96, col1, x, yTop + .95, z, ry, false);
    decoR(Wspan - .8, .28, .9, col2, x, yTop - .05, z, ry, false);
    wbDecoR(Wspan + .15, .3, 1.02, col1, x, yTop + .95, z, ry);
    wbDecoR(Wspan - .6, .34, .96, col2, x, yTop - .05, z, ry);
  };

  // Helper reutilizable: Farolillo rojo Hongyadong colgante (día + brillo nocturno)
  const redLantern = (x, y, z, s = 1) => {
    decoR(.06, .32 * s, .06, 0x1e202c, x, y + .42 * s, z, 0, false);
    decoR(.42 * s, .1 * s, .42 * s, 0x22222c, x, y + .26 * s, z, 0, false);
    decoR(.56 * s, .66 * s, .56 * s, 0xe0323a, x, y - .1 * s, z, 0, false);
    decoR(.42 * s, .1 * s, .42 * s, 0xf0be44, x, y - .46 * s, z, 0, false);
    wbDecoR(.62 * s, .56 * s, .62 * s, 0xff5442, x, y - .1 * s, z, 0);
  };

  // ==================== 1. GENERADOR VERTICAL DE RASCACIELOS DE CRISTAL DE CHONGQING ====================
  // Ventanas nocturnas deterministas (NO consume Math.random global; usada por denseTower)
  const litBandDet = (x, z, w, d, y, R) => {
    const K = getK(), T = getT();
    if (R.next() < .3) return;
    for (const [fx0, fz0, len, ax] of [[0, d / 2, w, 1], [0, -d / 2, w, 1], [w / 2, 0, d, 0], [-w / 2, 0, d, 0]]) {
      const n = Math.max(1, Math.floor(len * K / 3.2));
      for (let i = 0; i < n; i++) if (R.next() < .42) {
        const a = (i + .5) / n * len - len / 2;
        const off = .085 / K;
        const [X, Z] = W(ax ? x + a : x + fx0 + Math.sign(fx0) * off, ax ? z + fz0 + Math.sign(fz0) * off : z + a);
        WB.box(ax ? Math.min(1.9, len * K / n * .68) : .06, 1.05, ax ? .06 : Math.min(1.9, len * K / n * .68), R.pick(WINC), X, y, Z, T.rho, false, true);
      }
    }
  };

  const buildSingleSkyscraper = (x, z, w, d, hRaw, useGlobalRng) => {
    const K = getK(), T = getT();
    // Escala de alturas monumentales: mínimo 50 m (mitad de Apex 108 m / Hongyadong 90 m) hasta 86 m
    const h = Math.max(50, Math.min(86, 36 + hRaw * .62));
    const [BX, BZ] = W(x, z);
    const R = rngOf(BX, BZ, h);
    let h1;
    if (useGlobalRng) {
      pick(BCOL); h1 = h * rnd(.45, .75);   // preserva el consumo exacto de Math.random global
    } else {
      h1 = h * R.rnd(.48, .72);             // 100% determinista sin tocar Math.random global
    }
    const th = R.pick(barrioThemes(BX, BZ));
    const W1 = w * K, D1 = d * K;
    const plinthC = shade(th.spandrel, .72), roofDeckC = shade(th.spandrel, .64);

    // Base sólida acristalada (pared de wallride: salientes ≤ 0.24 m por debajo de y = 5 m; azotea transitable)
    solid(w, h1, d, th.body, x, z, 0, true, true);
    boxes.at(-1).top = true;
    decoR(W1 + .86, .03, D1 + .86, 0x3e4452, x, .025, z, 0, false);
    decoR(W1 + .22, .62, D1 + .22, plinthC, x, .31, z, 0, false);
    decoR(W1 + .38, .32, D1 + .38, th.trim, x, 4.42, z, 0, false);

    // Vestíbulos acristalados de doble altura a pie de calle (rasantes ≤ 0.24 m para wallride suave)
    const shopC = R.pick(CQ_NEON);
    for (const [fx0, fz0, len, ax] of [[0, d / 2, w, 1], [0, -d / 2, w, 1], [w / 2, 0, d, 0], [-w / 2, 0, d, 0]]) {
      const L = len * K; if (L < 5.5) continue;
      const bays = Math.max(1, Math.min(4, Math.floor((L - 1.6) / 5.2)));
      const bayW = (L - 1.8) / bays;
      for (let i = 0; i < bays; i++) {
        const u = ((i + .5) / bays - .5) * (L - 1.8) / K;
        const pW = bayW - .88; if (pW < 1.6) continue;
        const ox1 = ax ? x + u : x + fx0 + Math.sign(fx0) * (.06 / K), oz1 = ax ? z + fz0 + Math.sign(fz0) * (.06 / K) : z + u;
        decoR(ax ? pW : .08, 2.75, ax ? .08 : pW, 0x3e5c74, ox1, 2.02, oz1, 0, false); if (REAL_GLASS) B.pane(3);
        const gx1 = ax ? x + u - pW * .22 / K : x + fx0 + Math.sign(fx0) * (.10 / K), gz1 = ax ? z + fz0 + Math.sign(fz0) * (.10 / K) : z + u - pW * .22 / K;
        if (!REAL_GLASS) decoR(ax ? pW * .24 : .04, 2.1, ax ? .04 : pW * .24, th.glint, gx1, 2.12, gz1, 0, false);
        const [LX, LZ] = W(ax ? x + u : x + fx0 + Math.sign(fx0) * (.10 / K), ax ? z + fz0 + Math.sign(fz0) * (.10 / K) : z + u);
        wbBox(ax ? pW * .82 : .05, 2.05, ax ? .05 : pW * .82, i % 2 ? 0xd8f4ff : 0xffe4a4, LX, 1.95, LZ, T.rho);
        const sx1 = ax ? x + u : x + fx0 + Math.sign(fx0) * (.12 / K), sz1 = ax ? z + fz0 + Math.sign(fz0) * (.12 / K) : z + u;
        decoR(ax ? pW + .28 : .12, .44, ax ? .12 : pW + .28, i === 0 ? shopC : th.spandrel, sx1, 3.72, sz1, 0, false);
        const cx1 = ax ? x + u : x + fx0 + Math.sign(fx0) * (.15 / K), cz1 = ax ? z + fz0 + Math.sign(fz0) * (.15 / K) : z + u;
        decoR(ax ? pW + .4 : .16, .14, ax ? .16 : pW + .4, th.mullion, cx1, 3.44, cz1, 0, false);
      }
    }

    // Helper para registrar fachadas LED animadas de cuerpo entero con normal exacta vía 2 puntos W()
    const pushLedFacade = (cx, cz, tw, td, faceX, side, yBot, yTop, variant, phase) => {
      const span = (faceX ? td : tw) * K;
      const fh = yTop - yBot;
      if (span < 6.5 || fh < 7.0) return false;
      const off = (faceX ? tw / 2 : td / 2) + .24 / K;
      const lx = faceX ? cx + side * off : cx;
      const lz = faceX ? cz : cz + side * off;
      const [FX, FZ] = W(lx, lz);
      const [NX, NZ] = W(lx + (faceX ? side : 0), lz + (faceX ? 0 : side));
      const yaw = Math.atan2(NX - FX, NZ - FZ);
      fx.ledFacades.push({ x: FX, y: (yBot + yTop) / 2, z: FZ, yaw, w: Math.max(4.0, span - .14), h: fh, variant, phase });
      return true;
    };

    const dressGlassTier = (tx, tz, tw, td, yStart, yTop, yBase, tierGlass) => {
      const TW = tw * K, TD = td * K, H = yTop - yBase;
      const spandrelH = .76, bandStep = 4.5, bays = L => 2 * (Math.max(0, Math.floor((L - 1.8) / (th.name === 'paleSteel' ? 3.5 : 3.8))) + 1);   // dos paños entre montante y montante
      let floorIdx = 0;
      for (let y = yStart; y < yTop - (yBase === 0 ? 1.8 : 2.2); y += bandStep) {
        // Banda horizontal de forjado / spandrel metálico + cristal arquitectónico claro
        decoR(TW + .14, spandrelH, TD + .14, th.spandrel, tx, y - 1.6, tz, 0, false);
        if (REAL_GLASS) { decoR(TW + .06, 3.66, TD + .06, th.band || tierGlass, tx, y + .62, tz, 0, false); B.pane(bays(TW), bays(TD), 1.4); }   // de forjado a forjado
        else decoR(TW + .06, 2.65, TD + .06, shade(th.band || tierGlass, floorIdx % 2 ? 1.04 : .96), tx, y + .15, tz, 0, false);
        // Destellos diagonales luminosos de cielo reflejado sobre el muro cortina
        if (!REAL_GLASS) for (const [fx0, fz0, len, ax] of [[0, td / 2, tw, 1], [0, -td / 2, tw, 1], [tw / 2, 0, td, 0], [-tw / 2, 0, td, 0]]) {   // el cristal de verdad ya refleja
          const L = len * K; if (L < 5.5) continue;
          const diagShift = (((floorIdx * .19 + (yBase > 0 ? .37 : .11)) % 1) - .5) * (L - 3.0);
          const gw = Math.min(2.8, L * .22);
          const rx = ax ? tx + diagShift / K : tx + fx0 + Math.sign(fx0) * (.08 / K);
          const rz = ax ? tz + fz0 + Math.sign(fz0) * (.08 / K) : tz + diagShift / K;
          decoR(ax ? gw : .05, 1.95, ax ? .05 : gw, th.glint, rx, y + .2, rz, 0, false);
        }
        if (useGlobalRng) litBand(tx, tz, tw, td, y);   // conserva intacta la secuencia global de Math.random
        else litBandDet(tx, tz, tw, td, y, R);
        floorIdx++;
      }

      // Montantes verticales de aluminio (curtain-wall mullions) y aletas luminosas en esquinas
      const colY0 = yBase === 0 ? 4.5 : yBase, colH = yTop - colY0;
      if (colH > 3) {
        const cw = .56;
        const cOffX = tw / 2 - (cw * .22) / K, cOffZ = td / 2 - (cw * .22) / K;
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          decoR(cw, colH, cw, th.trim, tx + sx * cOffX, colY0 + colH / 2, tz + sz * cOffZ, 0, false);
          if (colH > 7) {
            const extra = yBase > 0 ? 1.2 : .2;
            const finH = colH + extra, finY = colY0 + finH / 2;
            decoR(.26, finH, .26, th.mullion, tx + sx * (tw / 2 + .08 / K), finY, tz + sz * (td / 2 + .08 / K), 0, false);
            wbDecoR(.2, finH - .8, .2, th.neon, tx + sx * (tw / 2 + .14 / K), finY, tz + sz * (td / 2 + .14 / K), 0);
          }
        }
        const step = th.name === 'paleSteel' ? 3.5 : 3.8;
        for (const [fx0, fz0, len, ax] of [[0, td / 2, tw, 1], [0, -td / 2, tw, 1], [tw / 2, 0, td, 0], [-tw / 2, 0, td, 0]]) {
          const L = len * K, n = Math.floor((L - 1.8) / step);
          for (let i = 1; i <= n; i++) {
            const u = (i / (n + 1) - .5) * (L - 1.4) / K;
            const mx = ax ? tx + u : tx + fx0 + Math.sign(fx0) * (.05 / K);
            const mz = ax ? tz + fz0 + Math.sign(fz0) * (.05 / K) : tz + u;
            decoR(ax ? .2 : .18, colH, ax ? .18 : .2, th.mullion, mx, colY0 + colH / 2, mz, 0, false);
          }
        }
      }

      // Corona arquitectónica de aluminio + bandas LED + pretil acristalado limpio rodeando la azotea transitable
      decoR(TW + .34, .4, TD + .34, th.trim, tx, yTop - .2, tz, 0, false);
      if (H > 8) {
        wbDecoR(TW + .44, .22, TD + .44, th.neon, tx, yTop - .22, tz, 0);
        if (yBase > 0 || H > 18) wbDecoR(TW + .42, .18, TD + .42, th.neon2, tx, yTop - .72, tz, 0);
      }
      if (TW > 3 && TD > 3) {
        const pw = .24, ph = .66;
        decoR(TW - .48, .08, TD - .48, roofDeckC, tx, yTop + .04, tz, 0, false);
        for (const s of [-1, 1]) {
          decoR(TW, ph, pw, th.parapet, tx, yTop + ph / 2, tz + s * (td / 2 - pw / 2 / K), 0, false);
          decoR(TW + .06, .12, pw + .08, th.mullion, tx, yTop + ph + .05, tz + s * (td / 2 - pw / 2 / K), 0, false);
          decoR(pw, ph, TD - pw * 2, th.parapet, tx + s * (tw / 2 - pw / 2 / K), yTop + ph / 2, tz, 0, false);
          decoR(pw + .08, .12, TD - pw * 2, th.mullion, tx + s * (tw / 2 - pw / 2 / K), yTop + ph + .05, tz, 0, false);
        }
      }
    };

    dressGlassTier(x, z, w, d, 5, h1, 0, th.body);

    // Segundo cuerpo retranqueado acristalado, robusto y cuadradote (exacto consumo de Math.random global solo si useGlobalRng)
    let w2, d2, ox, oz;
    if (useGlobalRng) {
      const rw = rnd(.55, .85), rd = rnd(.55, .85), rxF = rnd(-1, 1), rzF = rnd(-1, 1);
      pick(BCOL);
      w2 = w * (.72 + (rw - .55) * .6);
      d2 = d * (.72 + (rd - .55) * .6);
      ox = (w - w2) / 2 * rxF;
      oz = (d - d2) / 2 * rzF;
    } else {
      w2 = w * R.rnd(.72, .90); d2 = d * R.rnd(.72, .90); ox = (w - w2) / 2 * R.rnd(-1, 1); oz = (d - d2) / 2 * R.rnd(-1, 1);
    }
    const minTop = Math.min(10.0 / K, Math.min(w, d) * .94);
    w2 = Math.max(w2, Math.min(w * .94, minTop));
    d2 = Math.max(d2, Math.min(d * .94, minTop));
    if (w2 > d2 * 1.38) w2 = Math.max(d2 * 1.38, minTop);
    if (d2 > w2 * 1.38) d2 = Math.max(w2 * 1.38, minTop);
    ox = clamp(ox, -(w - w2) / 2, (w - w2) / 2);
    oz = clamp(oz, -(d - d2) / 2, (d - d2) / 2);
    solid(w2, h - h1, d2, th.top, x + ox, z + oz, h1, true, true);
    boxes.at(-1).top = true;
    dressGlassTier(x + ox, z + oz, w2, d2, h1 + 3, h, h1, th.top);

    // Hombro arquitectónico escalonado (3er volumen) en torres gordas (>= 15.5 m) para romper el bloque simple de 2 cajas
    if ((W1 >= 15.5 || D1 >= 15.5) && h - h1 >= 14 && R.next() < .64) {
      const alongW = W1 >= D1;
      const sideS = alongW ? (ox >= 0 ? -1 : 1) : (oz >= 0 ? -1 : 1);
      const sw = alongW ? Math.max(w * .34, (w - w2) * .72 + w * .14) : w * R.rnd(.48, .72);
      const sd = alongW ? d * R.rnd(.48, .72) : Math.max(d * .34, (d - d2) * .72 + d * .14);
      const sx = alongW ? x + sideS * (w / 2 - sw / 2 - .15 / K) : x + (R.next() < .5 ? 1 : -1) * (w - sw) * .36;
      const sz = alongW ? z + (R.next() < .5 ? 1 : -1) * (d - sd) * .36 : z + sideS * (d / 2 - sd / 2 - .15 / K);
      const sh = (h - h1) * R.rnd(.38, .62);
      const SW = sw * K, SD = sd * K, yMid = h1 + sh;
      if (SW >= 4.5 && SD >= 4.5 && sh >= 6.5) {
        decoR(SW, sh, SD, shade(th.body, 1.03), sx, h1 + sh / 2, sz, 0, true);
        for (let y = h1 + 3.2; y < yMid - 1.5; y += 4.5) {
          decoR(SW + .14, .7, SD + .14, th.spandrel, sx, y - 1.4, sz, 0, false);
          decoR(SW + .06, 2.4, SD + .06, th.glass, sx, y + .2, sz, 0, false); if (REAL_GLASS) B.pane(Math.round(SW / 1.9), Math.round(SD / 1.9));
        }
        decoR(SW + .3, .38, SD + .3, th.trim, sx, yMid - .18, sz, 0, false);
        wbDecoR(SW + .38, .22, SD + .38, th.neon2, sx, yMid - .2, sz, 0);
      }
    }

    const W2 = w2 * K, D2 = d2 * K, rx = x + ox, rz = z + oz;

    // Registrar TODA azotea superior transitable en fx.rooftops para los circuitos sky-rail
    {
      const [RX, RZ] = W(rx, rz);
      fx.rooftops.push({ x: RX, z: RZ, hw: (T.odd ? D2 : W2) / 2, hd: (T.odd ? W2 : D2) / 2, h, w: W2, d: D2, bx: BX, bz: BZ, h1 });
    }

    // Pantallas gigantes en directo estilo Jiefangbei / Shibuya (hasta 6 bien repartidas por Chongqing)
    let screenFace = null;
    if (useGlobalRng && h1 >= 16 && fx.screens.length < 6 && Math.hypot(BX, BZ) > 72 && Math.hypot(BX, BZ) < 245 && !fx.screens.some(sc => Math.hypot(sc.x - BX, sc.z - BZ) < 110)) {
      const faceX = Math.abs(x) >= Math.abs(z);
      const span = faceX ? D1 : W1;
      if (span >= 12.2) {
        const side = faceX ? (x >= 0 ? -1 : 1) : (z >= 0 ? -1 : 1);
        const lx = faceX ? x + side * (w / 2 + .28 / K) : x;
        const lz = faceX ? z : z + side * (d / 2 + .28 / K);
        const [SX, SZ] = W(lx, lz), [NX, NZ] = W(lx + (faceX ? side : 0), lz + (faceX ? 0 : side));
        const yaw = Math.atan2(NX - SX, NZ - SZ);
        const sw = Math.min(11.4, span - 2.6), sh = sw * .54, sy = Math.min(h1 - sh / 2 - 1.4, 14.8);
        if (sy - sh / 2 >= 8.4) {
          const bx = faceX ? x + side * (w / 2 + .12 / K) : x, bz = faceX ? z : z + side * (d / 2 + .12 / K);
          decoR(faceX ? .34 : sw + .8, sh + .8, faceX ? sw + .8 : .34, 0x181a24, bx, sy, bz, 0, true);
          wbDecoR(faceX ? .38 : sw + 1.0, .24, faceX ? sw + 1.0 : .38, th.neon, bx, sy + sh / 2 + .46, bz, 0);
          wbDecoR(faceX ? .38 : sw + 1.0, .24, faceX ? sw + 1.0 : .38, th.neon2, bx, sy - sh / 2 - .46, bz, 0);
          fx.screens.push({ x: SX, y: sy, z: SZ, yaw, w: sw, h: sh });
          screenFace = { faceX, side };
        }
      }
    }

    // Fachadas LED animadas de pixel-art chino de cuerpo entero (hasta 120 torres, 12 programas 0..11, 2-3 caras + ambos cuerpos)
    const ledFaces = [];
    if ((h1 >= 12.0 || h >= 22.0) && ledTowerCount < 120) {
      const preferX = Math.abs(x) >= Math.abs(z);
      const sX = x >= 0 ? -1 : 1, sZ = z >= 0 ? -1 : 1;
      const candidates = [
        [preferX, preferX ? sX : sZ],
        [!preferX, !preferX ? sX : sZ],
        [preferX, preferX ? -sX : -sZ],
        [!preferX, !preferX ? -sX : -sZ],
      ];
      const maxFaces = h >= 46 ? 3 : 2;
      // un 1/12 son pantallas de combo (11) como siempre; el resto reparte los 11 programas clásicos y los 20 paneles pixel-art,
      // saltando los que ya luce alguna torre a menos de 140 m (sin azar: no cambia nada más del mapa)
      const hv = ledTowerCount * 5 + Math.abs(Math.round(BX * .13 + BZ * .29));
      let variant = 11;
      if (hv % 12 !== 11) {
        const near = new Set();
        for (const f of fx.ledFacades) if (Math.abs(f.x - BX) < 140 && Math.abs(f.z - BZ) < 140 && Math.hypot(f.x - BX, f.z - BZ) < 140) near.add(f.variant);
        const i0 = (hv * 7 + (hv / 12 | 0)) % LED_POOL.length;
        variant = LED_POOL[i0];
        for (let k = 0; k < LED_POOL.length; k++) { const v = LED_POOL[(i0 + k * 13) % LED_POOL.length]; if (!near.has(v)) { variant = v; break; } }
      }
      const phase = ((ledTowerCount * .37 + Math.abs(BX * .017 + BZ * .023)) % 1);
      let facesPlaced = 0;
      for (const [faceX, side] of candidates) {
        if (facesPlaced >= maxFaces) break;
        if (screenFace && screenFace.faceX === faceX && screenFace.side === side) continue;
        let placedThisFace = false;
        // Cuerpo inferior casi de borde a borde y de zócalo a cornisa (y = 4.6 .. h1 - 0.32)
        if (pushLedFacade(x, z, w, d, faceX, side, 4.6, h1 - .32, variant, phase)) {
          placedThisFace = true;
        }
        // Cuerpo superior retranqueado con el MISMO variant y phase para que el edificio entero sea una sola mega-pantalla
        if ((h - .32) - (h1 + .35) >= 7.5) {
          if (pushLedFacade(rx, rz, w2, d2, faceX, side, h1 + .35, h - .32, variant, phase)) {
            placedThisFace = true;
          }
        }
        if (placedThisFace) {
          ledFaces.push({ faceX, side });
          facesPlaced++;
        }
      }
      if (facesPlaced > 0) ledTowerCount++;
    }

    // Carteles verticales de neón Chongqing multicapa (evitando tapar cualquier cara con ledFacade o screen)
    const isBusyFace = (fxFlag, sd) =>
      (screenFace && screenFace.faceX === fxFlag && screenFace.side === sd) ||
      ledFaces.some(f => f.faceX === fxFlag && f.side === sd);
    if (h1 > 13.5 && R.next() < .72) {
      const nSigns = h1 > 21 && R.next() < .52 ? 2 : 1;
      const alongX0 = W1 >= D1;
      for (let si = 0; si < nSigns; si++) {
        const alongX = si === 0 ? alongX0 : !alongX0;
        const sh = Math.min(12.2, h1 - 9.0);
        if (sh < 4.2) continue;
        const sy = 8.4 + sh / 2;
        let side = (si === 0 ? (R.next() < .5 ? 1 : -1) : (R.next() < .5 ? -1 : 1));
        if (isBusyFace(alongX, side)) side = -side;
        if (isBusyFace(alongX, side)) continue;
        const offFrac = (R.next() < .5 ? 1 : -1) * .28;
        const sx = alongX ? x + side * (w / 2 + .72 / K) : x + offFrac * w;
        const sz = alongX ? z + offFrac * d : z + side * (d / 2 + .72 / K);
        const bx = alongX ? x + side * (w / 2 + .34 / K) : sx, bz = alongX ? sz : z + side * (d / 2 + .34 / K);
        const sc = R.pick(CQ_NEON), sc2 = R.pick(CQ_NEON);
        for (const dy of [-sh * .34, 0, sh * .34]) decoR(alongX ? .72 : .18, .18, alongX ? .18 : .72, 0x262836, bx, sy + dy, bz, 0, false);
        decoR(alongX ? .96 : .3, sh, alongX ? .3 : .96, INK, sx, sy, sz, 0, true);
        decoR(alongX ? .82 : .34, sh - .36, alongX ? .34 : .82, sc, sx, sy, sz, 0, false);
        const nGlyph = Math.max(3, Math.floor(sh / 1.75));
        for (let g = 0; g < nGlyph; g++) {
          const gy = sy - sh * .37 + (g / Math.max(1, nGlyph - 1)) * sh * .74;
          const gw = g % 2 ? .52 : .42;
          decoR(alongX ? gw : .38, .68, alongX ? .38 : gw, 0xf8f6ee, sx, gy, sz, 0, false);
        }
        const [SX, SZ] = W(sx, sz);
        wbBox(alongX ? .86 : .4, sh - .26, alongX ? .4 : .86, sc, SX, sy, SZ, T.rho);
        for (const dy of [-sh / 2 - .12, sh / 2 + .12]) wbBox(alongX ? 1.04 : .44, .22, alongX ? .44 : 1.04, sc2, SX, sy + dy, SZ, T.rho);
      }
    }

    // Valla luminosa horizontal en la terraza intermedia (retranqueo de h1 + 2 m)
    if (h1 > 15 && W1 > 8.5 && D1 > 8.5 && R.next() < .48) {
      const alongX = W1 >= D1;
      const side = (alongX ? (oz >= 0 ? -1 : 1) : (ox >= 0 ? -1 : 1));
      const bw = Math.min(alongX ? W1 * .58 : D1 * .58, 9.2), bh = 2.2;
      const bx = alongX ? x : x + side * (w / 2 - .6 / K);
      const bz = alongX ? z + side * (d / 2 - .6 / K) : z;
      const bc = R.pick(CQ_NEON);
      for (const s of [-.35, .35]) {
        const lx = alongX ? bx + s * bw / K : bx, lz = alongX ? bz : bz + s * bw / K;
        decoR(.2, 1.4, .2, 0x262a36, lx, h1 + .7, lz, 0, false);
      }
      decoR(alongX ? bw : .32, bh, alongX ? .32 : bw, INK, bx, h1 + 2.0, bz, 0, true);
      decoR(alongX ? bw - .28 : .36, bh - .28, alongX ? .36 : bw - .28, bc, bx, h1 + 2.0, bz, 0, false);
      wbDecoR(alongX ? bw - .18 : .4, bh - .18, alongX ? .4 : bw - .18, bc, bx, h1 + 2.0, bz, 0);
      for (let g = -2; g <= 2; g++) {
        const gx = alongX ? bx + g * (bw * .16) / K : bx, gz = alongX ? bz : bz + g * (bw * .16) / K;
        decoR(alongX ? .72 : .42, 1.1, alongX ? .42 : .72, 0xf8f6ee, gx, h1 + 2.0, gz, 0, false);
      }
    }

    // 8 remates arquitectónicos variados de azotea (solo ~13 % helipuerto; el resto coronas escultóricas, cuñas, arcos, jardines, cúpulas y halos)
    const roofType = R.next();
    const minTopW = Math.min(W2, D2);
    if (roofType < .13 && W2 >= 7.6 && D2 >= 7.6) {
      // 1. Helipuerto urbano rasante iluminado (proporcional al ancho de la torre)
      const hp = clamp(minTopW * .6, 6.4, 11.4);
      const hpIn = hp * .86;
      const hBar = hp * .5, hOff = hp * .17;
      decoR(hp, .12, hp, 0x2b3342, rx, h + .08, rz, 0, false);
      decoR(hpIn, .14, hpIn, 0x3b4556, rx, h + .1, rz, 0, false);
      for (const s of [-1, 1]) decoR(hp * .08, .16, hBar, 0xf4f4ec, rx + s * (hOff / K), h + .14, rz, 0, false);
      decoR(hOff * 2, .16, hp * .08, 0xf4f4ec, rx, h + .14, rz, 0, false);
      wbDecoR(hp - .2, .12, .22, th.neon, rx, h + .18, rz + (hp * .45) / K, 0);
      wbDecoR(hp - .2, .12, .22, th.neon, rx, h + .18, rz - (hp * .45) / K, 0);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) decoR(.34, .22, .34, 0x38e8ff, rx + sx * (hp * .44 / K), h + .18, rz + sz * (hp * .44 / K), 0, false, true);
    } else if (roofType < .28) {
      // 2. Corona piramidal escalonada (estilo Zigurat Art-Déco / Jin Mao con 3 cuerpos concéntricos + aguja)
      let cy = h;
      const tiers = [[.74, R.rnd(2.6, 3.8)], [.50, R.rnd(2.6, 3.8)], [.28, R.rnd(2.8, 4.2)]];
      tiers.forEach(([frac, thH], ti) => {
        const tw = Math.max(2.6, W2 * frac), td = Math.max(2.6, D2 * frac);
        decoR(tw, thH, td, ti % 2 ? th.glass : th.top, rx, cy + thH / 2, rz, 0, true);
        decoR(tw + .26, .34, td + .26, th.trim, rx, cy + thH - .14, rz, 0, false);
        wbDecoR(tw + .34, .24, td + .34, ti === 1 ? th.neon2 : th.neon, rx, cy + thH - .12, rz, 0);
        cy += thH;
      });
      const ah = R.rnd(8.0, 14.0);
      decoR(.36, ah, .36, th.mullion, rx, cy + ah / 2, rz, 0, false);
      wbDecoR(.24, ah * .86, .24, th.neon, rx, cy + ah / 2, rz, 0);
      const [AX, AZ] = W(rx, rz);
      fx.beacons.push([AX, cy + ah + .35, AZ]);
    } else if (roofType < .43) {
      // 3. Corona biselada / cuña inclinada acristalada (estilo Citigroup / hoja de cristal en diagonal)
      const alongX = R.next() < .5;
      const dir = R.next() < .5 ? 1 : -1;
      const slices = 7;
      const peakH = clamp(minTopW * .65, 7.2, 12.6);
      const spanW = alongX ? W2 * .86 : D2 * .86;
      const crossW = alongX ? D2 * .86 : W2 * .86;
      const stepW = spanW / slices;
      for (let i = 0; i < slices; i++) {
        const f = (i + 1) / slices;
        const sh = peakH * (.18 + .82 * f);
        const u = (((i + .5) / slices) - .5) * spanW * dir;
        const sx = alongX ? rx + u / K : rx, sz = alongX ? rz : rz + u / K;
        const bw = alongX ? stepW + .08 : crossW, bd = alongX ? crossW : stepW + .08;
        decoR(bw, sh, bd, i % 2 ? th.top : th.glass, sx, h + sh / 2, sz, 0, i === slices - 1);
        decoR(bw + .14, .24, bd + .14, th.mullion, sx, h + sh + .06, sz, 0, false);
        if (i === slices - 1 || i === Math.floor(slices / 2)) {
          wbDecoR(bw + .2, .22, bd + .2, i === slices - 1 ? th.neon : th.neon2, sx, h + sh + .04, sz, 0);
        }
      }
      // Cresta luminosa en el borde alto de la cuña
      const topU = (spanW * .5 - stepW * .35) * dir;
      const tx = alongX ? rx + topU / K : rx, tz = alongX ? rz : rz + topU / K;
      wbDecoR(alongX ? .32 : crossW + .3, .36, alongX ? crossW + .3 : .32, th.neon, tx, h + peakH + .28, tz, 0);
      const [AX, AZ] = W(tx, tz);
      fx.beacons.push([AX, h + peakH + .8, AZ]);
    } else if (roofType < .58) {
      // 4. Gran Arco Portal Aéreo ("Abrebotellas" / Chongqing Sky-Gate): dos pilonos laterales + puente corona hueco
      const alongX = W2 >= D2;
      const archH = clamp(minTopW * .66, 8.2, 13.5);
      const span = alongX ? W2 : D2, depth = alongX ? D2 : W2;
      const pilT = clamp(span * .21, 2.0, 4.0);
      const pilD = depth * .82;
      const off = (span / 2 - pilT / 2 - .35) / K;
      for (const s of [-1, 1]) {
        const px = alongX ? rx + s * off : rx, pz = alongX ? rz : rz + s * off;
        decoR(alongX ? pilT : pilD, archH, alongX ? pilD : pilT, th.top, px, h + archH / 2, pz, 0, true);
        decoR(alongX ? pilT + .16 : pilD + .16, .35, alongX ? pilD + .16 : pilT + .16, th.spandrel, px, h + archH * .5, pz, 0, false);
        wbDecoR(alongX ? .26 : pilD + .22, archH - .8, alongX ? pilD + .22 : .26, th.neon, px, h + archH / 2, pz, 0);
      }
      // Viga-corona superior uniendo ambos pilonos (deja un portal abierto en el centro)
      const beamH = clamp(archH * .24, 2.2, 3.4);
      const beamY = h + archH + beamH / 2 - .2;
      decoR(alongX ? span * .96 : pilD + .4, beamH, alongX ? pilD + .4 : span * .96, th.trim, rx, beamY, rz, 0, true);
      decoR(alongX ? span * .98 : pilD + .56, .34, alongX ? pilD + .56 : span * .98, th.mullion, rx, beamY + beamH / 2 + .12, rz, 0, false);
      wbDecoR(alongX ? span * .92 : pilD + .5, .28, alongX ? pilD + .5 : span * .92, th.neon2, rx, beamY - beamH / 2 - .06, rz, 0);
      wbDecoR(alongX ? span * .98 : pilD + .56, .24, alongX ? pilD + .56 : span * .98, th.neon, rx, beamY + beamH / 2 + .06, rz, 0);
      const [AX, AZ] = W(rx, rz);
      fx.beacons.push([AX, beamY + beamH / 2 + .6, AZ]);
    } else if (roofType < .70) {
      // 5. Jardín de Altura (Sky-Garden Chongqing): jardineras, arbolado voxel en cubierta, pérgola cálida y pabellón linterna
      const gW = W2 * .78, gD = D2 * .78;
      decoR(gW, .22, gD, 0x3b5c42, rx, h + .14, rz, 0, false);
      decoR(gW + .36, .38, .42, 0x464e5c, rx, h + .22, rz + (gD / 2) / K, 0, false);
      decoR(gW + .36, .38, .42, 0x464e5c, rx, h + .22, rz - (gD / 2) / K, 0, false);
      // Pabellón acristalado cálido en una esquina de la azotea
      const pw = clamp(W2 * .38, 3.6, 6.8), pd = clamp(D2 * .38, 3.6, 6.8), ph = 3.2;
      const px = rx - (W2 * .22) / K, pz = rz - (D2 * .22) / K;
      decoR(pw, ph, pd, th.glass, px, h + ph / 2, pz, 0, true);
      decoR(pw + .65, .36, pd + .65, 0x2c3240, px, h + ph + .16, pz, 0, true);
      wbDecoR(pw - .2, ph * .62, pd - .2, 0xffd878, px, h + ph * .52, pz, 0);
      wbDecoR(pw + .72, .2, pd + .72, th.neon2, px, h + ph + .08, pz, 0);
      // Árboles voxel iluminados en la terraza opuesta
      const treeCols = [0x3ca85c, 0x4ec26e, 0x2f8e52];
      const spots = [[.24, .22], [.26, -.16], [-.12, .25], [.04, .24]];
      const nT = minTopW >= 13 ? 4 : 3;
      for (let i = 0; i < nT; i++) {
        const [fx2, fz2] = spots[i];
        const tx = rx + (W2 * fx2) / K, tz = rz + (D2 * fz2) / K;
        decoR(.42, 1.5, .42, 0x6e4e38, tx, h + .85, tz, 0, false);
        decoR(2.1, 1.9, 2.1, treeCols[i % 3], tx, h + 2.3, tz, 0, false);
        decoR(1.3, 1.1, 1.3, 0x66d482, tx, h + 3.4, tz, 0, false);
      }
    } else if (roofType < .82) {
      // 6. Tambor octogonal / cruciforme con Halo Neón flotante y aguja monumental
      const core = clamp(minTopW * .48, 4.2, 8.8);
      const cH = R.rnd(3.8, 5.8);
      decoR(core, cH, core * .62, th.top, rx, h + cH / 2, rz, 0, true);
      decoR(core * .62, cH, core, th.top, rx, h + cH / 2, rz, 0, true);
      wbDecoR(core + .16, cH * .65, core * .64, th.neon, rx, h + cH * .52, rz, 0);
      wbDecoR(core * .64, cH * .65, core + .16, th.neon, rx, h + cH * .52, rz, 0);
      // Halo luminoso flotante sobre 4 pilares esbeltos
      const haloW = clamp(W2 * .74, 6.0, 14.0), haloD = clamp(D2 * .74, 6.0, 14.0), haloY = h + cH + 2.4;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        decoR(.32, cH + 2.4, .32, th.mullion, rx + sx * (haloW * .46 / K), h + (cH + 2.4) / 2, rz + sz * (haloD * .46 / K), 0, false);
      }
      for (const s of [-1, 1]) {
        decoR(haloW, .46, .55, th.trim, rx, haloY, rz + s * (haloD / 2 / K), 0, false);
        wbDecoR(haloW + .12, .34, .62, th.neon2, rx, haloY, rz + s * (haloD / 2 / K), 0);
        decoR(.55, .46, haloD, th.trim, rx + s * (haloW / 2 / K), haloY, rz, 0, false);
        wbDecoR(.62, .34, haloD + .12, th.neon2, rx + s * (haloW / 2 / K), haloY, rz, 0);
      }
      const ah = R.rnd(10.5, 16.5);
      decoR(.34, ah, .34, th.mullion, rx, h + cH + ah / 2, rz, 0, false);
      wbDecoR(.22, ah * .88, .22, th.neon, rx, h + cH + ah / 2, rz, 0);
      const [AX, AZ] = W(rx, rz);
      fx.beacons.push([AX, h + cH + ah + .35, AZ]);
    } else if (roofType < .91) {
      // 7. Doble Ático Escalonado Asimétrico + Gran Marco Luminoso en Azotea + pérgola metálica
      const p1w = clamp(W2 * .44, 3.8, 7.6), p1d = clamp(D2 * .44, 3.8, 7.6), p1h = R.rnd(2.8, 4.0);
      const p2w = clamp(W2 * .40, 3.6, 7.0), p2d = clamp(D2 * .38, 3.4, 6.6), p2h = p1h + R.rnd(2.6, 4.2);
      const x1 = rx - (W2 * .21) / K, z1 = rz + (D2 * .21) / K;
      const x2 = rx + (W2 * .22) / K, z2 = rz - (D2 * .22) / K;
      decoR(p1w, p1h, p1d, th.spandrel, x1, h + p1h / 2, z1, 0, true);
      decoR(p1w + .24, .28, p1d + .24, th.trim, x1, h + p1h + .1, z1, 0, false);
      wbDecoR(p1w + .26, .2, p1d + .26, th.neon2, x1, h + p1h - .1, z1, 0);
      decoR(p2w, p2h, p2d, th.top, x2, h + p2h / 2, z2, 0, true);
      decoR(p2w + .24, .3, p2d + .24, th.mullion, x2, h + p2h + .12, z2, 0, false);
      wbDecoR(p2w + .28, .24, p2d + .28, th.neon, x2, h + p2h + .04, z2, 0);
      // Marco de neón corporativo coronando el ático alto
      const signW = clamp(p2w * .95, 3.4, 6.8), signH = 2.6;
      const sy = h + p2h + signH / 2 + .6;
      decoR(signW, signH, .34, 0x1a1e2a, x2, sy, z2, 0, true);
      wbDecoR(signW - .32, signH - .36, .42, R.pick(CQ_NEON), x2, sy, z2, 0);
      const [AX, AZ] = W(x2, z2);
      fx.beacons.push([AX, sy + signH / 2 + .4, AZ]);
    } else {
      // 8. Atrio / Cúpula Acristalada con costillas de titanio oscuro (invernadero luminoso nocturno)
      const domeH = clamp(minTopW * .42, 4.6, 8.2);
      const steps = 4;
      let cy = h;
      const dW0 = W2 * .76, dD0 = D2 * .76;
      for (let i = 0; i < steps; i++) {
        const f = Math.cos((i / steps) * (Math.PI * .44));
        const sh = domeH / steps;
        const tw = Math.max(2.4, dW0 * f), td = Math.max(2.4, dD0 * f);
        decoR(tw, sh, td, th.glass, rx, cy + sh / 2, rz, 0, i === 0);
        wbDecoR(tw - .22, sh * .72, td - .22, i % 2 ? 0x8ef2ff : 0xffe49c, rx, cy + sh / 2, rz, 0);
        // Costillas externas de titanio oscuro envolviendo la cúpula
        decoR(tw + .28, .24, td + .28, 0x343c4c, rx, cy + sh, rz, 0, false);
        cy += sh;
      }
      // Arcos cruzados de remate sobre la cúpula
      decoR(dW0 + .4, .34, .42, 0x343c4c, rx, h + domeH + .14, rz, 0, false);
      decoR(.42, .34, dD0 + .4, 0x343c4c, rx, h + domeH + .14, rz, 0, false);
      wbDecoR(dW0 * .48, .28, dD0 * .48, th.neon, rx, h + domeH + .18, rz, 0);
      const [AX, AZ] = W(rx, rz);
      fx.beacons.push([AX, h + domeH + .65, AZ]);
    }
  };

  // Wrapper inteligente: divide cualquier bloque demasiado fino y alargado en 2 rascacielos cuadradotes independientes
  const buildSkyscraper = (x, z, w, d, h, useGlobalRng) => {
    const K = getK();
    const Ww = w * K, Dw = d * K;
    const longW = Math.max(Ww, Dw), shortW = Math.min(Ww, Dw);
    if (longW >= 20 && longW / Math.max(1, shortW) > 1.65) {
      const gap = 3.6 / K;
      const [BX, BZ] = W(x, z);
      const Rsp = rngOf(BX, BZ, w * 13 + d * 29 + h);
      const h2 = clamp(h + Rsp.rnd(-14, 16), 24, 82);
      if (w >= d) {
        const subW = (w - gap) / 2;
        const off = subW / 2 + gap / 2;
        buildSingleSkyscraper(x - off, z, subW, d, h, useGlobalRng);
        buildSingleSkyscraper(x + off, z, subW, d, h2, false);
      } else {
        const subD = (d - gap) / 2;
        const off = subD / 2 + gap / 2;
        buildSingleSkyscraper(x, z - off, w, subD, h, useGlobalRng);
        buildSingleSkyscraper(x, z + off, w, subD, h2, false);
      }
      return;
    }
    buildSingleSkyscraper(x, z, w, d, h, useGlobalRng);
  };

  const building = (x, z, w, d, h) => buildSkyscraper(x, z, w, d, h, true);
  // Rascacielos extra de alta densidad 100% determinista (NUNCA consume Math.random global → SEEDS/FIX intactos)
  const denseTower = (x, z, w, d, hMin, hMax = hMin) => {
    const [BX, BZ] = W(x, z);
    const Rh = rngOf(BX, BZ, w * 17 + d * 31);
    const h = hMax > hMin ? Rh.rnd(hMin, hMax) : hMin;
    buildSkyscraper(x, z, w, d, h, false);
  };

  // ==================== 2. PIEZAS DE CHONGQING (SKYBRIDGES, MERCADO NOCTURNO, ESCALINATAS, GRÚA) ====================
  const C = {
    choque: { t: 'S', f() {
      building(-21.0, 8, 23.0, 30, rnd(32, 72)); building(21.2, -5, 22.6, 30, rnd(32, 72));
      denseTower(-23.0, -20, 19.0, 19, 30, 62); denseTower(23.2, 21, 18.6, 18, 30, 60);
      ramp(0, -26, 0, 8, 10, 3.4); crates(-6, 4, 3); crates(6, 10, 3); crates(0, 18, 2);
      tree(-8, 16); tree(8, 25); lamp(-4, 27); lamp(9, 1);
      // Skybridge iluminado estilo Raffles City cruzando entre ambas torres + farolillos rojos
      skybridge(-16, 18, 6, 16.5, 4.6, 0x38e8ff);
      lanternLine(-16, -12, 18, -12, 11.8, 1.3, 6);
      lanternLine(-16, 20, 18, 20, 12.0, 1.35, 6);
    } },
    pasillo: { t: 'S', f() {
      building(-21.2, -8, 22.6, 30, rnd(32, 75)); building(21.4, 9, 22.2, 29, rnd(32, 75));
      denseTower(-23.0, 19, 19.0, 19, 34, 68); denseTower(23.2, -18, 18.6, 19, 32, 66);
      for (const z of [-12, 2, 16]) lanternLine(-15, z, 16, z, 12.0, 1.3, 6);
      // Doble skybridge escalonado Chongqing (dorado abajo + cian alto) enmarcando el cañón urbano
      skybridge(-15, 16, -6, 15.6, 4.2, 0xffbe42);
      skybridge(-15, 16, 12, 19.8, 4.4, 0x38e8ff);
      ramp(-6, -22, -.35, 6, 7, 2.2); ramp(6, 2, .35, 6, 7, 2.2);
      rail([[0, -14, 1.2], [-2, 6, 1.2], [1, 24, 1.2]]);
      lamp(-12, 26); lamp(12, 26);
    } },
    ese: { t: 'S', f() {
      rail(Array.from({ length: 25 }, (_, i) => { const z = -22 + i * 2; return [Math.sin(z / 9) * 6, z, 1.2 + i / 24 * .8]; }));
      ramp(-.4, -28.7, -.47, 8, 6, 1.6);
      solid(3, 9, 3, 0x424856, -12, -6); solid(3, 9, 3, 0x424856, 12, 8);
      // Pilonos cibernéticos de Chongqing con tiras LED verticales y capitel iluminado
      for (const [px, pz, col] of [[-12, -6, 0x38e8ff], [12, 8, 0xff3a6e]]) {
        deco(3.25, .45, 3.25, 0x242834, px, 4.5, pz, 0, false);
        deco(3.35, .5, 3.35, 0xd8323c, px, 9.15, pz, 0, false);
        wbDeco(3.3, .28, 3.3, col, px, 8.85, pz, 0);
        wbDeco(.34, 6.4, 3.28, col, px, 5.2, pz, 0);
      }
      building(-21.2, 15, 22.6, 28, rnd(28, 66)); building(21.2, -15, 22.6, 28, rnd(28, 66));
      denseTower(-23.5, -16, 18, 23, 30, 58); denseTower(23.5, 16, 18, 23, 32, 60);
      // Pasarela aérea luminosa y pórtico neón cruzando la ese
      skybridge(-19, 19, 1, 13.8, 3.6, 0xffbe42);
      lanternLine(-19, -8, 19, -8, 11.2, 1.3, 6);
      tree(-8, 23); tree(8, -23);
    } },
    subida: { t: 'S', f() {
      building(-18.5, -2, 28, 36, rnd(35, 70)); ramp(0, -28, 0, 5, 6, 1.2);
      denseTower(-23.0, 24.0, 19, 15, 28, 56);
      denseTower(21.5, -14, 22, 26, 34, 66); denseTower(21.5, 16, 22, 24, 30, 60);
      const [ex, ez] = Wr(12, 40), Hr = railNear(ring, ex, ez).h;
      const r = rail([[0, -16, 1.3], [0, 28, Hr - 3], ...arc(12, 28, 12, Math.PI, Math.PI / 2, Hr - 3, Hr, 8).slice(1)], true, true);
      r.link = ring; r.lift = 24;
      for (const z of [-2, 12, 24]) {
        const [X, Z] = Wr(0, z), h = railNear(r, X, Z).h - .6;
        boxes.push({ x: X, z: Z, hw: .35, hd: .35, h, floor: false });
        B.box(.7, h, .7, 0x383e4c, X, h / 2, Z);
        B.box(1.6, .4, 1.6, 0xf2c230, X, h, Z, 0, false);
        wbBox(.82, .26, .82, 0x38e8ff, X, Math.max(2, h - 1.2), Z, 0);
      }
      lamp(7, -10); lamp(7, 10);
    } },
    dobla: { t: 'S', f() {   // [-1,-2] (antes el edificio que se dobla): tres rascacielos genéricos a los lados de la calle
      denseTower(-21.5, -14, 21, 26, 46, 72); denseTower(-21.5, 19, 21, 20, 34, 56);
      denseTower(22, 2, 22, 44, 52, 82);
      ramp(-4, -26, 0, 6, 6, 1.4); lamp(-11, 30); lamp(11, -30);
    } },
    giratoria: { t: 'S', f() {
      const [x, z] = W(-18, 2); anchors.push({ type: 'spin', x, z });
      boxes.push({ x, z, hw: 5.2, hd: 5.2, h: 46, floor: true }, { x, z, hw: 11.5, hd: 11.5, h: 0, floor: false });
      ramp(4, -24, 0, 6, 6, 1.4); lamp(11, 12); lamp(11, -12);
      denseTower(23.2, -14, 18.6, 22, 32, 62); denseTower(23.2, 14, 18.6, 22, 34, 66);
    } },
    pinball: { t: 'T', noScatter: true, f() {
      const Pt = (d, r = 32) => { const a = d * Math.PI / 180; return [32 - r * Math.cos(a), -32 + r * Math.sin(a)]; };
      ramp(0, -26, 0, 7, 6, 1.8);
      rail(corner(19)); rail(corner(45));
      for (const [d, r] of [[22, 38], [33, 26], [47, 37], [60, 27], [72, 38]]) { const [X, Z] = W(...Pt(d, r)); anchors.push({ type: 'bumper', x: X, z: Z }); boxes.push({ x: X, z: Z, hw: 3.2, hd: 3.2, h: 0, floor: false }); }
      { const [X, Z] = W(25, 0); anchors.push({ type: 'flippers', x: X, z: Z, yaw: WY(Math.PI / 2) }); boxes.push({ x: X, z: Z, hw: 7, hd: 7, h: 0, floor: false }); }
      for (let d = 4; d < 90; d += 10) {
        const [x, z] = Pt(d);
        decoR(.8, .05, .8, d % 20 < 10 ? 0xff4fd8 : 0x40e0ff, x, .05, z, 0, false, true);
      }
      // 3 arcos cyber-arcade de neón sobrevolando el recorrido curvo del pinball (pilares fuera de los raíles r=19..45)
      const ARCHS = [[18, 0xff3890, 0x38e8ff], [48, 0x38e8ff, 0xffc838], [76, 0xffc838, 0xff3890]];
      for (const [deg, c1, c2] of ARCHS) {
        const [ax, az] = Pt(deg, 32);
        neonArch(ax, az, 29.5, 8.8, deg * Math.PI / 180, c1, c2);
      }
      building(-18.0, 18.0, 29, 29, rnd(35, 68));
      denseTower(-23.5, -19.5, 18, 20, 32, 60); denseTower(19.5, 23.5, 20, 18, 34, 64);
      // Paneles pixel-neón arcade en las caras interiores de la megatorre de esquina (y >= 8 m)
      for (let k = 0; k < 5; k++) {
        const col = k % 2 ? 0xff3890 : 0x38e8ff;
        decoR(1.9, 1.9, .28, col, -26 + k * 4.4, 9.2 + (k % 2) * 1.8, 3.25, 0, false);
        wbDecoR(1.8, 1.8, .34, col, -26 + k * 4.4, 9.2 + (k % 2) * 1.8, 3.22, 0);
        decoR(.28, 1.9, 1.9, col, -3.25, 9.2 + ((k + 1) % 2) * 1.8, 9 + k * 4.4, 0, false);
        wbDecoR(.34, 1.8, 1.8, col, -3.22, 9.2 + ((k + 1) % 2) * 1.8, 9 + k * 4.4, 0);
      }
    } },
    obras: { t: 'S', f() {
      ramp(-12, -24, 0, 7, 9, 4, 0, GR, false); platform(-12, -6, 10, 18, 4);
      for (const x of [-16.6, -7.4]) {
        deco(.3, .3, 18.4, 0xe8b02e, x, 7, -6, 0, false);
        for (const z of [-14.6, 2.6]) deco(.4, 7, .4, 0xe8b02e, x, 3.5, z, 0, false);
      }
      // Malla verde de seguridad en los laterales altos del andamio (sin invadir la pista)
      deco(.14, 2.5, 17.6, 0x2f9a5a, -16.85, 5.55, -6, 0, false);
      deco(.14, 2.5, 17.6, 0x2f9a5a, -7.15, 5.55, -6, 0, false);
      rail([[-8, 2, 5.1], [6, 8, 5.1], [14, 18, 2.8], [16, 27, 1.2]]);
      ramp(14, -24, 0, 6, 8, 2.6, 0, DK, false); platform(14, -10, 8, 12, 2.6); deco(8.2, .5, 12.2, 0xe8b02e, 14, 2.1, -10, 0, false);
      for (let i = 0; i < 5; i++) cone(4, -18 + i * 5); crates(-24, 18, 3); drums(22, 18);

      // Caseta de obra azul/blanca en esquina despejada (-24, -15)
      shadow(4.6, 7.6, -24, -15);
      solid(4.2, 2.9, 7.2, 0x2c6eb8, -24, -15);
      deco(4.35, .52, 7.35, 0xf2f2ec, -24, 2.68, -15, 0, false);
      deco(4.3, 1.0, 4.4, 0x26486e, -24, 1.55, -15, 0, false);
      wbDeco(4.36, .88, 4.0, 0xffe498, -24, 1.55, -15, 0);

      // Gran Grúa Torre amarilla de megaciudad (42 m) apartada en el costado oeste (-25, 2)
      const cx = -25, cz = 2, MH = 41;
      solid(3.6, 1.8, 3.6, 0x5c626e, cx, cz);
      deco(3.8, .35, 3.8, 0xf2c230, cx, 1.9, cz, 0, false);
      // Mástil de celosía amarilla (4 cordones + anillos horizontales)
      for (const sx of [-.85, .85]) for (const sz of [-.85, .85]) {
        decoR(.28, MH - 1.8, .28, 0xe8b02e, cx + sx, 1.8 + (MH - 1.8) / 2, cz + sz, 0, false);
      }
      for (let y = 4.5; y <= MH; y += 3.8) {
        decoR(1.9, .22, 1.9, 0xd89e22, cx, y, cz, 0, false);
      }
      // Cabina del operador iluminada + contrapeso + gran pluma horizontal cruzando la obra + gancho colgante
      decoR(2.5, 2.3, 2.5, 0xf2f0ea, cx + 1.8, 36.2, cz, 0, true);
      decoR(2.58, 1.15, 2.58, 0x244e78, cx + 1.8, 36.4, cz, 0, false);
      wbDecoR(2.64, .95, 2.2, 0xffe494, cx + 1.8, 36.4, cz, 0);
      // Pluma larga hacia +x (28 m) y contrapluma hacia -x (9 m)
      decoR(38, 1.55, 1.55, 0xe8b02e, cx + 9.5, 38.6, cz, 0, true);
      decoR(38.2, .3, 1.65, 0xc83a2e, cx + 9.5, 39.45, cz, 0, false);
      decoR(4.2, 2.2, 2.1, 0x6c727e, cx - 7.8, 38.4, cz, 0, true);                                   // bloques de contrapeso
      // Cúspide en A + tirantes + carro con cable y gancho
      decoR(1.4, 4.2, 1.4, 0xe8b02e, cx, MH + 1.1, cz, 0, true);
      decoR(22, .16, .16, 0x2c303c, cx + 11, 40.8, cz, 0, false);
      decoR(2.2, .75, 2.0, 0xc83a2e, cx + 17, 37.5, cz, 0, true);                                    // carro de pluma
      decoR(.14, 12.5, .14, 0x222630, cx + 17, 31.0, cz, 0, false);                                  // cable de acero
      decoR(1.4, 1.2, .7, 0xf2c230, cx + 17, 24.6, cz, 0, true);                                     // polipasto / gancho
      const [BX1, BZ1] = W(cx, cz), [BX2, BZ2] = W(cx + 28, cz);
      fx.beacons.push([BX1, MH + 3.5, BZ1], [BX2, 39.8, BZ2]);
      denseTower(25.2, -12, 14.6, 20, 30, 58);
    } },
    parking: { t: 'S', f() {
      const K = getK();
      ramp(-10, -30, 0, 10, 9, 4, 0, GR, false); platform(-10, -1, 16, 40, 4);
      ramp(-10, -9, 0, 8, 9, 4, 4, DK, false); platform(-10, 9, 16, 18, 8);
      for (const y of [1.6, 5.6]) {
        decoR(16 * K + .14, .85, 40 * K + .14, 0x2c3c56, -10, y, -1, 0, false);
        decoR(16 * K + .24, .18, 40 * K + .24, 0xd4d6de, -10, y - .5, -1, 0, false);
      }
      // Tiras de neón codificadas por planta (P1 cian, P2 ámbar) + cables de seguridad metálicos
      wbDecoR(16 * K + .32, .22, 40 * K + .32, 0x38e8ff, -10, 3.88, -1, 0);
      wbDecoR(16 * K + .32, .22, 18 * K + .32, 0xffae28, -10, 7.88, 9, 0);
      for (const z of [-17, -9, -1, 7, 15]) {
        for (const sx of [-1, 1]) decoR(.38, 4, .38, 0xc8cad2, -10 + sx * 8, 2, z, 0, false);
        // Tubos LED interiores bajo la cubierta de P1
        wbDecoR(8.5, .14, .35, 0xd8f4ff, -10, 3.72, z, 0);
      }
      for (const z of [2, 9, 16]) wbDecoR(8.5, .14, .35, 0xffe4a8, -10, 7.72, z, 0);
      // Cables de seguridad de acero en el costado oeste (fuera del raíl y de las rampas)
      for (const dy of [4.65, 5.15]) decoR(.12, .12, 38 * K, 0xb8c0cc, -18, dy, -1, 0, false);
      for (const dy of [8.65, 9.15]) decoR(.12, .12, 16 * K, 0xb8c0cc, -18, dy, 9, 0, false);
      // Barrera de acceso a rayas (levantada para paso libre) y cabina de control junto a la rampa de entrada
      decoR(.75, 1.35, .75, 0xf2c230, -16.4, .68, -26.5, 0, true);
      for (let k = 0; k < 5; k++) decoR(.16, .85, .16, k % 2 ? 0xf4f4ec : 0xd83a4a, -16.4, 1.7 + k * .85, -26.5, 0, false);
      // Letrero luminoso P de azotea estilo parking vertical Chongqing con pilares hasta la losa P1
      for (const sx of [-1.4, 1.4]) decoR(.26, 4.4, .26, 0x262c38, -10 + sx / K, 6.2, -20.9, 0, false);
      decoR(3.6, 2.3, .42, 0x182234, -10, 9.25, -20.9, 0, true);
      decoR(3.1, 1.85, .48, 0x2674e8, -10, 9.25, -20.92, 0, false, true);
      decoR(.85, 1.2, .54, 0xf8f8f4, -10, 9.25, -20.96, 0, false, true);
      wbDecoR(3.3, 2.0, .52, 0x38c8ff, -10, 9.25, -20.94, 0);
      rail([[-2.5, 1, 9.1], [-2.5, 16, 9.1], [4, 24, 5], [6, 30, 1.2]]);
      ramp(-10, 19, 0, 10, 4, 1.4, 4);
      ramp(10, -26, 0, 6, 6, 1.8);
      for (const z of [-14, -6, 2, 10]) {
        const cc = pick(CONT);
        shadow(2.7 * K, 5.1 * K, 10, z);
        solid(2.2, 1.4, 4.6, cc, 10, z);
        deco(2.0, .55, 2.3, 0x283e5e, 10, 1.65, z - .3, 0, false);
        deco(1.6, .12, 2.1, shade(cc, 1.1), 10, 1.96, z - .3, 0, false);
        for (const sx of [-1.05, 1.05]) for (const sz of [-1.4, 1.4]) deco(.28, .65, .65, 0x1a1a24, 10 + sx, .35, z + sz, 0, false);
        deco(1.7, .22, .12, 0xfff0b8, 10, .85, z + 2.34, 0, false, true);
        deco(1.7, .22, .12, 0xd83a4a, 10, .85, z - 2.34, 0, false, true);
      }
      denseTower(23.0, -13, 19.0, 24, 34, 66); denseTower(23.0, 14, 19.0, 24, 30, 62);
      denseTower(-25.8, 2, 13.4, 30, 32, 56);
    } },
    escaleras: { t: 'S', f() {
      platform(0, 4, 30, 16, 2.4); ramp(0, -14, 0, 9, 10, 2.4, 0, GR, false);
      ramp(0, 24, Math.PI, 16, 12, 2.4, 0, [0xb8bac4, 0x8e929e], false);
      for (const x of [-7, 7]) rail([[x, 11, 3.4], [x, 24, 1.1]]);
      for (const sx of [-1, 1]) rail([[sx * 14.2, -3, 3.3], [sx * 14.2, 4, 3.3], [sx * 13.2, 8, 3.3], [sx * 11.4, 11, 3.3]]);   // la punta mete el coche en la escalinata: de frente hay una torre
      // Luces rasantes doradas en los peldaños de la gran escalinata + balaustrada roja/dorada
      for (let i = 0; i < 6; i++) {
        const z = 13.5 + i * 1.9, y = 2.15 - i * .36;
        wbDeco(14.8, .12, .18, 0xffc648, 0, y, z, 0);
      }
      for (const sx of [-1, 1]) {
        deco(10, .28, .4, 0xc82e38, sx * 10, 2.55, -3.8, 0, false);
        wbDeco(9.6, .16, .45, 0xffbe42, sx * 10, 2.48, -3.8, 0);
      }
      // Pedestal + pabellón Hongyadong rojo y dorado enmarcando la escultura (solo columnas esbeltas en sus esquinas)
      solid(3, 4, 3, 0xd8d0c0, -9, 4, 2.4);
      deco(3.5, .4, 3.5, 0xb8b0a0, -9, 2.6, 4, 0, false);
      deco(3.4, .35, 3.4, 0xe8e2d6, -9, 6.45, 4, 0, false);
      deco(1.8, 1.8, 1.8, 0xd84654, -9, 7.6, 4, .4, true);
      wbDeco(1.9, .35, 1.9, 0xffbe42, -9, 6.62, 4, 0);
      for (const sx of [-1.7, 1.7]) for (const sz of [-1.7, 1.7]) decoR(.3, 6.8, .3, 0xc82e38, -9 + sx, 5.8, 4 + sz, 0, false);
      deco(6.4, .42, 6.4, 0x22222c, -9, 9.4, 4, 0, true);
      deco(4.2, .52, 4.2, 0x282834, -9, 9.95, 4, 0, true);
      wbDeco(6.1, .24, 6.1, 0xffbe42, -9, 9.2, 4, 0);
      wbDeco(3.9, .22, 3.9, 0xffd860, -9, 10.22, 4, 0);
      building(-24.0, 4, 17.2, 28, rnd(30, 64)); building(24.0, -2, 17.2, 28, rnd(30, 64));
      denseTower(-24.0, -20, 17.2, 17, 30, 58); denseTower(24.0, 21, 17.2, 17, 30, 58);
      // Gran skybridge iluminado uniendo ambas torres + doble línea de farolillos rojos
      skybridge(-23, 23, 4, 16.8, 4.4, 0xffbe42);
      for (const z of [-10, 12]) lanternLine(-23, z, 23, z, 12.6, 1.5, 7);
      { const [PX, PZ] = W(6, -16); fx.plazas.push([PX, PZ]); }
      lamp(-12, -18); lamp(12, -18);
    } },
    fuente: { t: 'T', f() {
      const K = getK();
      ramp(0, -24, 0, 6, 6, 1.6);
      shadow(6.2 * K, 6.2 * K, 17, -17);
      solid(5, 1, 5, 0x4e5462, 17, -17);
      deco(5.6, .28, 5.6, 0x3a404e, 17, .14, -17, 0, false);
      deco(5.3, .24, 5.3, 0xdcb044, 17, 1.02, -17, 0, false);
      deco(4.3, .2, 4.3, 0x58c2e8, 17, 1.08, -17, 0, false, true);
      wbDeco(5.4, .22, 5.4, 0x48e0ff, 17, .96, -17, 0);
      deco(2.2, .5, 2.2, 0xd8d0c0, 17, 1.35, -17, 0, false);
      deco(1.1, 2.8, 1.1, 0xe4dcd0, 17, 2.6, -17);
      deco(2.4, .32, 2.4, 0xd8d0c0, 17, 3.2, -17, 0, false);
      deco(1.9, .18, 1.9, 0x8ad8f0, 17, 3.4, -17, 0, false, true);
      deco(.45, 1.3, .45, 0xc8f2ff, 17, 4.4, -17, 0, false, true);
      for (const [dx, dz] of [[.7, 0], [-.7, 0], [0, .7], [0, -.7]]) deco(.3, .3, .3, 0xe8faff, 17 + dx, 4.7, -17 + dz, 0, false, true);
      // Focos rasantes de plaza y pilares farol Hongyadong en las esquinas exteriores
      for (const [bx, bz] of [[-12, -12], [24, 14], [10, 22], [-10, 10]]) {
        decoR(.42, .65, .42, 0x2e3442, bx, .32, bz, 0, false);
        wbDecoR(.48, .3, .48, 0xffc450, bx, .52, bz, 0);
      }
      { const [FX, FZ] = W(17, -17); fx.fountains.push([FX, 4.7, FZ]); fx.plazas.push([FX - 4, FZ + 8]); }
      rail([[9.6, -28, 1.1], [9.6, -22, 1.2], ...arc(17, -17, 7.4, Math.PI, Math.PI / 2, 1.3, 1.6, 8), [20, -9.5, 1.4], [22.5, -9.3, 1.1]]); rail(corner(40));   // rodea la fuente y sigue hacia la salida
      building(-17.5, 17.5, 30, 30, rnd(42, 78));
      denseTower(-23.5, -19.5, 18, 20, 32, 62); denseTower(20.5, 23.5, 20, 18, 34, 64);
      lanternLine(-13, 13, 24, -10, 11.4, 1.4, 6);
      tree(-1, 2); tree(6, 12); lamp(26, 12); lamp(-14, -14);
    } },
    mercado: { t: 'T', f() {
      const K = getK();
      const Pt = (d, r = 32) => { const a = d * Math.PI / 180; return [32 - r * Math.cos(a), -32 + r * Math.sin(a)]; };
      const AW = [0xc82e38, 0xdca432, 0xd83a4a, 0xe87a28];
      { const [x, z] = Pt(6); ramp(x, z, 18 * Math.PI / 180, 7, 8, 2.4, 0, GR, false); }
      // Plataformas de mercado nocturno Hongyadong con molduras carmesí y brillo dorado
      [30, 62].forEach((d, k) => {
        const [x, z] = Pt(d); platform(x, z, 9, 9, 2.4);
        deco(9.35, .5, 9.35, AW[k], x, 1.9, z, 0, false);
        for (const s of [-3, 0, 3]) deco(1.4, .54, 9.42, 0xf8e2a8, x + s, 1.9, z, 0, false);
        wbDeco(9.45, .22, 9.45, 0xffbe42, x, 2.12, z, 0);
      });
      rail(arc(32, -32, 32, Math.PI - 36 * Math.PI / 180, Math.PI - 56 * Math.PI / 180, 3.3, 3.3, 8));
      { const [x, z] = Pt(68); ramp(x, z, 82 * Math.PI / 180, 7, 4, 1.2, 2.4); }
      // Puestos de comida callejera del Mercado Nocturno Chongqing (con vapor en fx.steam y farolillos!)
      [15, 45, 75].forEach((d, k) => {
        const [x, z] = Pt(d, 45), ac = AW[(k + 2) % 4];
        shadow(4.8 * K, 3.8 * K, x, z);
        solid(4, 2.6, 3, 0x3b3540, x, z);
        // Mostrador iluminado cálido + alero de teja oscura Hongyadong
        deco(3.7, 1.05, 3.16, 0x2a242c, x, 1.35, z, 0, false);
        wbDeco(3.55, .92, 3.24, 0xffd474, x, 1.38, z, 0);
        deco(4.7, .42, 3.7, ac, x, 2.58, z, 0, false);
        deco(5.1, .34, 4.1, 0x22222c, x, 2.94, z, 0, true);
        wbDeco(4.85, .2, 3.85, 0xffbe42, x, 2.74, z, 0);
        // Farolillos rojos colgando delante del puesto + cartel vertical del puesto
        redLantern(x - 1.5, 2.45, z + 1.8, .72);
        redLantern(x + 1.5, 2.45, z + 1.8, .72);
        decoR(.26, 2.2, .72, ac, x - 2.35, 2.4, z, 0, false);
        wbDecoR(.3, 2.0, .64, 0xffc842, x - 2.35, 2.4, z, 0);
        // Registrar el puesto de comida para vapor ascendente en city-fx.js
        const [SX, SZ] = W(x, z);
        fx.steam.push([SX, 3.2, SZ]);
        crate(x + 3, 0, z);
      });
      // Arco luminoso de entrada al Mercado Nocturno (洪崖洞夜市) sobre el acceso curvo
      {
        const [ax, az] = Pt(14, 32);
        neonArch(ax, az, 16, 8.2, 14 * Math.PI / 180, 0xe82e3c, 0xffbe42);
      }
      building(-17.5, 17.5, 30, 30, rnd(38, 72));
      denseTower(-23.5, -19.5, 18, 20, 30, 58); denseTower(19.5, 23.5, 20, 18, 32, 62);
      lanternLine(-14, 14, 16, -24, 10.6, 1.4, 7, false);
      lanternLine(-14, 20, 24, -14, 10.2, 1.3, 6, false);
      lanternLine(-12, 8, 22, -20, 9.8, 1.25, 6, false);
      { const [PX, PZ] = W(4, 4); fx.plazas.push([PX, PZ]); }
      drums(26, -24);
    } },
    esquina: { t: 'T', f() {
      building(-15.0, 15.0, 35, 35, rnd(48, 85)); building(23.0, -23.0, 19, 19, rnd(24, 48));
      denseTower(-23.5, -20.5, 18, 21, 34, 66); denseTower(20.5, 23.5, 21, 18, 34, 66);
      ramp(-3, -23, .7, 7, 7, 1.8); rail(corner(26)); lamp(6, -6);
      // Pasarela aérea diagonal / arco neón de esquina y guirnalda de farolillos entre las 2 torres
      const K = getK();
      const spanDiag = 42 * K;
      decoR(spanDiag, 1.5, 3.4, 0xb0c8dc, 4, 14.5, -4, Math.PI / 4, true);
      decoR(spanDiag + .4, .42, 3.8, 0x343c4c, 4, 13.6, -4, Math.PI / 4, false);
      decoR(spanDiag + .4, .38, 3.8, 0xd8323c, 4, 15.4, -4, Math.PI / 4, false);
      wbDecoR(spanDiag - .6, .26, 3.9, 0x38e8ff, 4, 13.5, -4, Math.PI / 4);
      wbDecoR(spanDiag - 1.2, .9, 3.55, 0xffe088, 4, 14.5, -4, Math.PI / 4);
      lanternLine(-10, 10, 18, -18, 11.2, 1.5, 6);
    } },
    plaza: { t: 'T', f() {
      platform(-14, 2, 12, 20, 2.4); ramp(-14, -16, 0, 8, 8, 2.4, 0, GR, false);
      rail([[-14, -6.5, 3.5], [-13.6, -3, 3.5], [-12, .6, 3.5], [-9, 3.2, 3.5], [-5, 4.4, 2.9], [4, 4.6, 1.2]]);   // recoge la rampa y gira hacia la salida (de frente solo hay fachada)
      // Balaustradas rojas/doradas y luces rasantes en la terraza escalonada de la plaza
      deco(12.2, .26, .4, 0xc82e38, -14, 2.55, 12, 0, false);
      wbDeco(12.3, .18, 20.3, 0xffbe42, -14, 2.3, 2, 0);
      building(-26.8, -3, 13.2, 17, rnd(25, 60)); building(18.0, 23.5, 29, 18.4, rnd(30, 65));
      denseTower(21.0, -21.0, 23, 23, 32, 62); denseTower(-22.5, 22.5, 20, 20, 36, 68);
      // Arco monumental Chongqing rojo y dorado enmarcando la plaza abierta + farolillos
      neonArch(10, 8, 13, 8.6, Math.PI / 4, 0xe82e3c, 0xffbe42);
      lanternLine(-24, 4, 4, 21, 11.6, 1.4, 6);
      for (const [bx, bz] of [[2, -6], [10, -7], [18, 11]]) {
        decoR(.42, .65, .42, 0x2e3442, bx, .32, bz, 0, false);
        wbDecoR(.48, .28, .48, 0xffc450, bx, .52, bz, 0);
      }
      ramp(0, -24, 0, 8, 9, 2.8);
      tree(4, 6); tree(12, -4); tree(-2, 14); lamp(-4, -6); lamp(16, 8);
      const [PX, PZ] = W(6, 4); fx.plazas.push([PX, PZ]);
    } },

    // ---- HERO PROTAGONIST 1: CHONGQING APEX SPIRE ([0, 2], 108 m Summit Helipad, 124 m Crown) ----
    apex: { t: 'T', noScatter: true, f() {
      const Pt = (d, r = 32) => { const a = d * Math.PI / 180; return [32 - r * Math.cos(a), -32 + r * Math.sin(a)]; };
      // Flujo limpio de curva del circuito centro (escala estándar K = 0.75)
      ramp(3, -26, .42, 7.5, 7, 2.0);   // girada hacia la salida: de frente está la torre
      rail(corner(24));
      for (let d = 10; d <= 82; d += 12) {
        const [gx, gz] = Pt(d, 32);
        decoR(1.1, .04, 1.1, d % 24 < 12 ? 0x38e8ff : 0xffcc48, gx, .045, gz, d * Math.PI / 180, false, true);
      }

      // Medidas exactas en metros reales para el rascacielos más alto de toda la ciudad
      const prevK = getK();
      setK(1);
      const ax = -9, az = 9;
      const [AX, AZ] = W(ax, az);

      // 1. Base Podium cruciforme escalonado en vidrio plata-zafiro y titanio oscuro (22 × 22 m, y = 0..24 m; libre para órbita imán r = 16 m)
      solid(18, 24, 18, 0xbcd0e2, ax, az, 0, true, true); boxes.at(-1).top = true;
      solid(22, 24, 13.5, 0xc8daea, ax, az, 0, true, true); boxes.at(-1).top = true;
      solid(13.5, 24, 22, 0xc8daea, ax, az, 0, true, true); boxes.at(-1).top = true;
      // Zócalo titanio oscuro y vestíbulo acristalado iluminado en cian y oro (salientes ≤ 0.24 m bajo y = 5 m)
      decoR(22.24, .75, 13.74, 0x3a4456, ax, .38, az, 0, false);
      decoR(13.74, .75, 22.24, 0x3a4456, ax, .38, az, 0, false);
      for (const [fw, fd] of [[22.12, 11.4], [11.4, 22.12]]) {
        decoR(fw, 6.2, fd, 0xa8c2dc, ax, 3.8, az, 0, false);
        wbDecoR(fw + .08, 5.4, fd - .4, 0x62ecff, ax, 3.8, az, 0);
      }
      for (const y of [8.2, 12.6, 17.0, 21.4]) {
        decoR(22.26, .62, 13.76, 0x3a4456, ax, y, az, 0, false);
        decoR(13.76, .62, 22.26, 0x3a4456, ax, y, az, 0, false);
        decoR(22.12, 2.2, 13.62, 0xd2e2f0, ax, y + 1.5, az, 0, false);
        decoR(13.62, 2.2, 22.12, 0xd2e2f0, ax, y + 1.5, az, 0, false);
        wbDecoR(22.34, .22, 13.84, y === 21.4 ? 0xffcc48 : 0x38e8ff, ax, y + .28, az, 0);
        wbDecoR(13.84, .22, 22.34, y === 21.4 ? 0xffcc48 : 0x38e8ff, ax, y + .28, az, 0);
      }
      decoR(22.5, .5, 14.0, 0xdce8f4, ax, 24.1, az, 0, false);
      decoR(14.0, .5, 22.5, 0xdce8f4, ax, 24.1, az, 0, false);
      wbDecoR(22.65, .28, 14.15, 0xffcc48, ax, 24.18, az, 0);
      wbDecoR(14.15, .28, 22.65, 0xffcc48, ax, 24.18, az, 0);

      // 2. Fuste central acristalado plata-zafiro luminoso (19 × 19 m, y = 24..72 m) + 4 aletas de esquina luminosas + 4 fachadas LED completas
      solid(19, 48, 19, 0xbcd0e2, ax, az, 24, true, true); boxes.at(-1).top = true;
      for (let y = 26; y < 71; y += 4.0) {
        decoR(19.16, .68, 19.16, 0x3a4456, ax, y, az, 0, false);
        decoR(19.08, 2.55, 19.08, y % 8 === 2 ? 0xd2e2f0 : 0xc8daea, ax, y + 1.65, az, 0, false);
        if (REAL_GLASS) continue;
        // Destellos diagonales cristalinos
        const u = (((y * .37) % 1) - .5) * 14.0;
        decoR(2.6, 2.0, .06, 0xf4faff, ax + u, y + 1.7, az + 9.58, 0, false);
        decoR(2.6, 2.0, .06, 0xf4faff, ax - u, y + 1.7, az - 9.58, 0, false);
        decoR(.06, 2.0, 2.6, 0xf4faff, ax + 9.58, y + 1.7, az + u, 0, false);
        decoR(.06, 2.0, 2.6, 0xf4faff, ax - 9.58, y + 1.7, az - u, 0, false);
      }
      // Montantes de aluminio brillante en las 4 caras del fuste central
      for (let m = -7.2; m <= 7.21; m += 3.6) {
        for (const s of [-1, 1]) {
          decoR(.22, 48, .18, 0xeef5fc, ax + m, 48, az + s * 9.56, 0, false);
          decoR(.18, 48, .22, 0xeef5fc, ax + s * 9.56, 48, az + m, 0, false);
        }
      }
      // 4 grandes aletas estructurales de esquina en titanio oscuro + aluminio brillante + cian/oro (y = 8..106.8 m)
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const fx1 = ax + sx * 9.9, fz1 = az + sz * 9.9;
        decoR(1.0, 98.8, 1.0, 0x3a4456, fx1, 57.4, fz1, 0, true);
        decoR(.52, 99.6, .52, 0xeef5fc, ax + sx * 10.18, 57.8, az + sz * 10.18, 0, false);
        wbDecoR(.38, 98.5, .38, 0x38e8ff, ax + sx * 10.35, 57.5, az + sz * 10.35, 0);
        wbDecoR(.24, 82.0, .24, 0xffcc48, ax + sx * 9.48, 65.5, az + sz * 9.48, 0);
      }
      // 4 fachadas LED heroicas en TODAS las caras: UNA mega-pantalla continua de 82 m (fuste 24.4..71.6 m + corona 72.4..106.2 m)
      const apexFaces = [[0, 1, 0, 0.0], [0, -1, 1, 0.25], [1, 0, 7, 0.5], [-1, 0, 11, 0.75]];
      for (const [nx, nz, variant, phase] of apexFaces) {
        // Fuste central (y = 24.4..71.6 m, w = 18.8 m, tramo inferior UV [0, 0.58])
        const offShaft = 9.5 + .28;
        const [FX1, FZ1] = W(ax + nx * offShaft, az + nz * offShaft);
        const [NX1, NZ1] = W(ax + nx * (offShaft + 1), az + nz * (offShaft + 1));
        const yaw = Math.atan2(NX1 - FX1, NZ1 - FZ1);
        fx.ledFacades.push({ x: FX1, y: 48.0, z: FZ1, yaw, w: 18.8, h: 47.2, variant, phase, uvRange: [0, 0.58] });
        // Corona superior cruciforme (y = 72.4..106.2 m, w = 18.8 m alineada con el fuste, tramo superior UV [0.58, 1.0])
        const offCrown = 11.24;
        const [FX2, FZ2] = W(ax + nx * offCrown, az + nz * offCrown);
        fx.ledFacades.push({ x: FX2, y: 89.3, z: FZ2, yaw, w: 18.8, h: 33.8, variant, phase, uvRange: [0.58, 1.0] });
      }

      // 3. Corona superior ensanchada en voladizo en vidrio plata-zafiro (y = 72..106.8 m; cruciforme 22 × 22 m para mantener libre la órbita imán r = 16 m)
      solid(19.6, 12, 19.6, 0xc2d6e8, ax, az, 72, true, true); boxes.at(-1).top = true;
      solid(20.0, 22.8, 20.0, 0xc8daea, ax, az, 84, true, true); boxes.at(-1).top = true;
      solid(22.0, 22.8, 15.2, 0xd2e2f0, ax, az, 84, true, true); boxes.at(-1).top = true;
      solid(15.2, 22.8, 22.0, 0xd2e2f0, ax, az, 84, true, true); boxes.at(-1).top = true;
      for (let y = 74; y <= 104; y += 4.2) {
        const wT = y < 84 ? 19.8 : 22.24, dT = y < 84 ? 19.8 : 15.44;
        decoR(wT, .65, dT, 0x3a4456, ax, y, az, 0, false);
        if (y >= 84) decoR(dT, .65, wT, 0x3a4456, ax, y, az, 0, false);
        if (y >= 98) {
          wbDecoR(wT + .14, 1.4, dT - 1.2, 0xffd460, ax, y + 1.2, az, 0);
          wbDecoR(dT - 1.2, 1.4, wT + .14, 0xffd460, ax, y + 1.2, az, 0);
        }
      }
      // Ménsulas diagonales de acero sosteniendo el voladizo del helipuerto (y = 104..106.8 m)
      for (const s of [-1, 1]) {
        decoR(20.4, 1.4, 2.2, 0x3a4456, ax, 105.9, az + s * 8.6, 0, false);
        decoR(2.2, 1.4, 20.4, 0x3a4456, ax + s * 8.6, 105.9, az, 0, false);
        wbDecoR(21.0, .32, .36, 0x38e8ff, ax, 106.6, az + s * 10.5, 0);
        wbDecoR(.36, .32, 21.0, 0x38e8ff, ax + s * 10.5, 106.6, az, 0);
      }

      // 4. GRAN HELIPUERTO CUMBRE TRANSITABLE (21,6 × 21,6 m a y = 108.0 m: sus esquinas quedan dentro de la órbita imán r = 18,5 m)
      solid(21.6, 1.2, 21.6, 0x242a36, ax, az, 106.8, true, true);
      boxes.at(-1).top = true;
      boxes.at(-1).y0 = 106.8;
      // Cubierta de acero/asfalto oscuro + borde luminoso cian/oro
      decoR(20.8, .12, 20.8, 0x323a4a, ax, 108.04, az, 0, false);
      decoR(21.8, .34, 21.8, 0x4b5668, ax, 107.88, az, 0, false);
      wbDecoR(21.95, .26, 21.95, 0x38e8ff, ax, 107.92, az, 0);
      // Anillo amarillo de aterrizaje (16 segmentos a r = 7.4 m) + gran H blanca central
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU;
        decoR(3.05, .14, .62, 0xf2c230, ax + Math.sin(a) * 7.4, 108.08, az + Math.cos(a) * 7.4, a, false);
      }
      for (const s of [-1, 1]) decoR(1.25, .16, 7.6, 0xf6f6f0, ax + s * 2.2, 108.1, az, 0, false);
      decoR(4.6, .16, 1.25, 0xf6f6f0, ax, 108.1, az, 0, false);
      // Balizas perimetrales verdes/cian en esquinas y bordes del helipuerto
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        decoR(.62, .45, .62, 0x38ff8a, ax + sx * 10.1, 108.24, az + sz * 10.1, 0, false, true);
        wbDecoR(.74, .52, .74, 0x38ff8a, ax + sx * 10.1, 108.28, az + sz * 10.1, 0);
        const [CX, CZ] = W(ax + sx * 10.1, az + sz * 10.1);
        fx.beacons.push([CX, 108.7, CZ]);
      }
      // 4 rampas de salto BASE-JUMP desde la cumbre de 108 m apuntando N / S / E / O: bajas y pegadas al borde, dejan el centro despejado
      skyRamp(ax, az + 6.4, 0, 5.2, 4.2, 1.4, 108.0, [0x3c485e, 0x4e5d78], 0x38e8ff);
      skyRamp(ax, az - 6.4, Math.PI, 5.2, 4.2, 1.4, 108.0, [0x3c485e, 0x4e5d78], 0x38e8ff);
      skyRamp(ax + 6.4, az, Math.PI / 2, 5.2, 4.2, 1.4, 108.0, [0x3c485e, 0x4e5d78], 0xffcc48);
      skyRamp(ax - 6.4, az, -Math.PI / 2, 5.2, 4.2, 1.4, 108.0, [0x3c485e, 0x4e5d78], 0xffcc48);
      // 4 aros aéreos de combo gigantes alineados con cada rampa base-jump (r = 25 m, fuera de la órbita imán r = 18.5 m)
      for (const [hx0, hz0, hyaw, col] of [
        [ax, az - 25, Math.PI, 0x38e8ff],
        [ax, az + 25, 0, 0xff3890],
        [ax + 25, az, Math.PI / 2, 0xffcc48],
        [ax - 25, az, -Math.PI / 2, 0x42ff9a],
      ]) {
        const [HX, HZ] = W(hx0, hz0);
        anchors.push({ type: 'apexHoop', x: HX, y: 104.5, z: HZ, yaw: WY(hyaw), r: 6.8, col });
      }

      // 5. Bastidor de la corona del ascensor imán: 4 mástiles finos en las aletas de esquina (y = 108..124.6 m), aspa y cubo central.
      //    La corona giratoria y su pluma van encima (y = 126.2 m), así la vista desde el helipuerto queda limpia.
      const CROWN_Y = 126.2, FR = 124.6;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        decoR(.62, FR - 107.6, .62, 0x2a3242, ax + sx * 10.18, (FR + 107.6) / 2, az + sz * 10.18, 0, false);
        wbDecoR(.22, FR - 109, .22, 0x38e8ff, ax + sx * 10.5, (FR + 109) / 2, az + sz * 10.5, 0);
        const [BX, BZ] = W(ax + sx * 10.18, az + sz * 10.18);
        fx.beacons.push([BX, FR + .6, BZ]);
      }
      for (const r of [Math.PI / 4, -Math.PI / 4]) decoR(29.6, .55, .55, 0x2a3242, ax, FR, az, r, false);   // aspa diagonal
      for (const s of [-1, 1]) {
        decoR(20.9, .42, .42, 0x3a4456, ax, FR - .1, az + s * 10.18, 0, false);
        decoR(.42, .42, 20.9, 0x3a4456, ax + s * 10.18, FR - .1, az, 0, false);
      }
      decoR(4.4, 1.4, 4.4, 0x222832, ax, FR + .5, az, 0, true);
      wbDecoR(4.6, .26, 4.6, 0xffcc48, ax, FR + 1.1, az, 0);

      // 6. Anillo luminoso de recogida del ascensor magnético en la plaza (r = 18..19 m)
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * TAU;
        const rx0 = ax + Math.sin(a) * 18.5, rz0 = az + Math.cos(a) * 18.5;
        const col = i % 2 === 0 ? 0x38e8ff : 0xffcc48;
        decoR(2.55, .05, .75, col, rx0, .048, rz0, a, false, true);
        wbDecoR(2.55, .06, .82, col, rx0, .054, rz0, a);
      }
      // Zona destacada de entrada al ascensor imán frente a la plaza abierta (dirección +x, -z)
      for (let k = 0; k < 3; k++) {
        const rIn = 16.7 + k * 1.4;
        const px = ax + rIn * .7071, pz = az - rIn * .7071;
        decoR(3.6 - k * .6, .06, .55, k === 1 ? 0xffcc48 : 0x38e8ff, px, .055, pz, -Math.PI / 4, false, true);
        wbDecoR(3.6 - k * .6, .08, .62, k === 1 ? 0xffcc48 : 0x38e8ff, px, .06, pz, -Math.PI / 4);
      }
      // Registro del ancla exacta del ascensor magnético para locuras2.js
      anchors.push({ type: 'apexMag', x: AX, z: AZ, r: 18.5, y0: 3.4, yTop: 109.4, helipad: [AX, 108.0, AZ], crownY: CROWN_Y });

      // Farolas y plaza registrada
      lamp(17, -17); lamp(-19, -14); lamp(15, 17);
      const [PX, PZ] = W(6, -6); fx.plazas.push([PX, PZ]);
      setK(prevK);
    } },

    // ---- HERO PROTAGONIST 2: HONGYADONG PAGODA MEGATOWER ([-2, 2], 90 m Black-and-Red Imperial Landmark) ----
    hongyadong: { t: 'T', noScatter: true, f() {
      const Pt = (d, r = 32) => { const a = d * Math.PI / 180; return [32 - r * Math.cos(a), -32 + r * Math.sin(a)]; };
      // Flujo limpio de curva del circuito centro (escala estándar K = 0.75)
      ramp(3, -26, .42, 7.5, 7, 2.0);   // girada hacia la salida: de frente está la torre
      rail(arc(32, -32, 24, Math.PI * .97, Math.PI * .65, 1.2, 1.2, 12));   // acaba antes del paso: deja sitio para encarar la rampa de la calle
      for (let d = 10; d <= 82; d += 12) {
        const [gx, gz] = Pt(d, 32);
        decoR(1.1, .04, 1.1, d % 24 < 12 ? 0xd82834 : 0xffbe38, gx, .045, gz, d * Math.PI / 180, false, true);
      }
      // Dos pórticos ceremoniales Hongyadong rojo y oro enmarcando la curva de la plaza
      const pagodaArch = (x, z, span, yTop, ry) => {
        const K = getK(), cs = Math.cos(ry), sn = Math.sin(ry), half = span / 2;
        const ox = cs * half, oz = -sn * half;
        for (const s of [-1, 1]) {
          const px = x + s * ox, pz = z + s * oz;
          decoR(.78, yTop, .78, 0xb81e28, px, yTop / 2, pz, ry, true);
          decoR(1.1, 1.25, 1.1, 0x1b1c24, px, .62, pz, ry, false);
          decoR(.94, .34, .94, 0xe8b43c, px, 4.2, pz, ry, false);
          wbDecoR(.28, yTop - 1.5, .86, 0xffbe38, px, yTop / 2 + .2, pz, ry);
        }
        const Wspan = span * K + 1.8;
        decoR(Wspan, 1.15, 1.05, 0xb81e28, x, yTop + .45, z, ry, true);
        decoR(Wspan + 1.8, .42, 1.75, 0x16171f, x, yTop + 1.18, z, ry, true);
        decoR(Wspan + .4, .36, 1.25, 0x1b1c24, x, yTop + 1.62, z, ry, true);
        wbDecoR(Wspan + 1.4, .26, 1.5, 0xffbe38, x, yTop + .98, z, ry);
        wbDecoR(Wspan - .4, .26, 1.15, 0xff4036, x, yTop - .02, z, ry);
        // Farolillos rojos colgando bajo el dintel ceremonial
        for (const f of [-.34, 0, .34]) {
          redLantern(x + cs * (f * span), yTop - .72, z - sn * (f * span), .9);
        }
      };
      for (const deg of [16, 74]) {
        const [px, pz] = Pt(deg, 32);
        pagodaArch(px, pz, 16, 8.8, deg * Math.PI / 180);
      }

      // Medidas exactas en metros reales para la colosal Pagoda Hongyadong de 90 m
      const prevK = getK();
      setK(1);
      const hx = -10, hz = 10;

      // Helper para los 5 aleros monumentales lacados carmesí con cuernos dorados y farolillos
      const grandEave = (sw, sd, ey, lanternsPerSide = 4) => {
        // Ménsulas carmesí + galería balconada dorada bajo el alero
        decoR(sw + 1.9, .55, sd + 1.9, 0xc4202a, hx, ey - .5, hz, 0, false);
        decoR(sw + 1.4, .28, sd + 1.4, 0xd8a836, hx, ey - .84, hz, 0, false);
        // Gran cubierta volada de teja negra obsidiana en doble escalón
        decoR(sw + 4.4, .46, sd + 4.4, 0x15161e, hx, ey + .06, hz, 0, true);
        decoR(sw + 3.0, .34, sd + 3.0, 0x1e202c, hx, ey + .44, hz, 0, false);
        decoR(sw + 1.8, .26, sd + 1.8, 0x262836, hx, ey + .72, hz, 0, false);
        // Cumbrera LED dorada y resplandor carmesí bajo el alero
        wbDecoR(sw + 4.0, .28, sd + 4.0, 0xffbe38, hx, ey - .16, hz, 0);
        wbDecoR(sw + 2.4, .22, sd + 2.4, 0xff3b30, hx, ey - .54, hz, 0);
        // Cuernos curvos de esquina hacia arriba iluminados en oro
        const cx1 = sw / 2 + 2.1, cz1 = sd / 2 + 2.1;
        const cx2 = sw / 2 + 2.7, cz2 = sd / 2 + 2.7;
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          decoR(1.15, .42, 1.15, 0x15161e, hx + sx * cx1, ey + .38, hz + sz * cz1, 0, false);
          decoR(.82, .48, .82, 0xc4202a, hx + sx * cx2, ey + .76, hz + sz * cz2, 0, false);
          decoR(.52, .32, .52, 0xffcf48, hx + sx * cx2, ey + 1.1, hz + sz * cz2, 0, false, true);
          wbDecoR(.68, .38, .68, 0xffcc42, hx + sx * cx2, ey + .88, hz + sz * cz2, 0);
        }
        // Hileras de farolillos rojos colgantes a lo largo de las 4 caras
        for (let i = 0; i < lanternsPerSide; i++) {
          const frac = lanternsPerSide === 1 ? 0 : (i / (lanternsPerSide - 1) - .5);
          const ux = frac * (sw + 1.6), uz = frac * (sd + 1.6);
          const eoX = sw / 2 + 1.75, eoZ = sd / 2 + 1.75;
          redLantern(hx + ux, ey - .82, hz + eoZ, .95);
          redLantern(hx + ux, ey - .82, hz - eoZ, .95);
          redLantern(hx + eoX, ey - .82, hz + uz, .95);
          redLantern(hx - eoX, ey - .82, hz + uz, .95);
        }
      };

      // Helper para vestir cada cuerpo de la pagoda obsidiana con galerías doradas y pilares carmesí
      const dressPagodaTier = (sw, sd, y0, y1, isBase = false) => {
        const H = y1 - y0;
        solid(sw, H, sd, 0x1b1c24, hx, hz, y0, true, true);
        boxes.at(-1).top = true;
        if (isBase) {
          // Zócalo oscuro rasante y portal ceremonial cálido (saliente ≤ 0.24 m bajo y = 5 m)
          decoR(sw + .22, .75, sd + .22, 0x2c2a34, hx, .38, hz, 0, false);
          for (const [gw, gd] of [[sw + .14, 14], [14, sd + .14]]) {
            decoR(gw, 4.2, gd, 0x321c1e, hx, 2.6, hz, 0, false);
            wbDecoR(gw + .06, 3.2, gd - 1.2, 0xffb848, hx, 2.6, hz, 0);
          }
          decoR(sw + .36, .42, sd + .36, 0xb81e28, hx, 4.75, hz, 0, false);
        }
        // Galerías de madera lacada y ventanales dorados en cada planta del cuerpo
        const startY = isBase ? 7.6 : y0 + 3.2;
        for (let y = startY; y < y1 - 1.8; y += 4.2) {
          // Balcón de madera oscura y barandilla roja/dorada
          decoR(sw + .9, .3, sd + .9, 0x4d281c, hx, y - 1.2, hz, 0, false);
          decoR(sw + .96, .58, sd + .96, 0xb81e28, hx, y - .78, hz, 0, false);
          // Celosía interior iluminada en oro cálido
          decoR(sw + .18, 1.85, sd + .18, 0x2e2024, hx, y + .25, hz, 0, false);
          wbDecoR(sw + .28, 1.45, sd - 1.8, 0xffc654, hx, y + .25, hz, 0);
          wbDecoR(sw - 1.8, 1.45, sd + .28, 0xffc654, hx, y + .25, hz, 0);
        }
        // Pilares lacados carmesí en esquinas y centro de cada fachada (desde y = 5 m en base)
        const pY0 = isBase ? 5.0 : y0, pH = y1 - pY0;
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          decoR(.85, pH, .85, 0xc4202a, hx + sx * (sw / 2 - .12), pY0 + pH / 2, hz + sz * (sd / 2 - .12), 0, false);
          wbDecoR(.24, pH - .6, .24, 0xffbe38, hx + sx * (sw / 2 + .34), pY0 + pH / 2, hz + sz * (sd / 2 + .34), 0);
        }
        for (const s of [-1, 1]) {
          decoR(.56, pH, .48, 0xc4202a, hx, pY0 + pH / 2, hz + s * (sd / 2 + .06), 0, false);
          decoR(.48, pH, .56, 0xc4202a, hx + s * (sw / 2 + .06), pY0 + pH / 2, hz, 0, false);
        }
      };

      // 5 cuerpos escalonados de 0 m a 76 m con sus 5 grandes aleros pagoda (y = 14, 28, 44, 60, 76 m)
      dressPagodaTier(26.0, 26.0, 0, 14, true);   grandEave(26.0, 26.0, 14, 5);
      dressPagodaTier(23.2, 23.2, 14, 28, false); grandEave(23.2, 23.2, 28, 4);
      dressPagodaTier(20.2, 20.2, 28, 44, false); grandEave(20.2, 20.2, 44, 4);
      dressPagodaTier(17.2, 17.2, 44, 60, false); grandEave(17.2, 17.2, 60, 3);
      dressPagodaTier(14.2, 14.2, 60, 76, false); grandEave(14.2, 14.2, 76, 3);

      // Gran estandarte vertical luminoso carmesí/oro en las dos caras hacia la plaza
      for (const [bx, bz, axFlag] of [[hx + 13.5, hz, 0], [hx, hz - 13.5, 1]]) {
        decoR(axFlag ? 2.4 : .45, 22, axFlag ? .45 : 2.4, 0x16171f, bx, 36, bz, 0, true);
        decoR(axFlag ? 2.0 : .5, 21.2, axFlag ? .5 : 2.0, 0xd4222c, bx, 36, bz, 0, false);
        wbDecoR(axFlag ? 2.1 : .54, 20.8, axFlag ? .54 : 2.1, 0xff3c34, bx, 36, bz, 0);
        for (let g = 0; g < 8; g++) {
          decoR(axFlag ? 1.15 : .58, 1.35, axFlag ? .58 : 1.15, 0xffe898, bx, 27.2 + g * 2.5, bz, 0, false);
        }
      }

      // Gran corona pagoda imperial escalonada (y = 76..90 m) + aguja dorada y balizas
      decoR(10.4, 5.2, 10.4, 0xc4202a, hx, 78.6, hz, 0, true);
      decoR(10.6, 2.8, 10.6, 0x241a20, hx, 78.6, hz, 0, false);
      wbDecoR(10.8, 2.4, 10.8, 0xffcc52, hx, 78.6, hz, 0);
      // Tejado piramidal escalonado negro y oro (y = 81.2..86.4 m)
      decoR(15.6, .62, 15.6, 0x15161e, hx, 81.5, hz, 0, true);
      wbDecoR(15.2, .32, 15.2, 0xffbe38, hx, 81.18, hz, 0);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        decoR(.9, .5, .9, 0xc4202a, hx + sx * 8.1, 82.0, hz + sz * 8.1, 0, false);
        wbDecoR(.6, .4, .6, 0xffd44c, hx + sx * 8.1, 82.25, hz + sz * 8.1, 0);
        const [CX, CZ] = W(hx + sx * 9.5, hz + sz * 9.5);
        fx.beacons.push([CX, 77.2, CZ]);
      }
      decoR(11.4, 1.35, 11.4, 0x1b1c24, hx, 82.5, hz, 0, true);
      decoR(8.0, 1.35, 8.0, 0x22232e, hx, 83.85, hz, 0, true);
      decoR(4.6, 1.25, 4.6, 0x1b1c24, hx, 85.15, hz, 0, true);
      wbDecoR(8.2, .26, 8.2, 0xffbe38, hx, 83.4, hz, 0);
      wbDecoR(4.8, .28, 4.8, 0xffd452, hx, 85.7, hz, 0);
      // Aguja imperial dorada hasta 90.8 m + baliza aérea
      decoR(1.6, 1.2, 1.6, 0xdca832, hx, 86.4, hz, 0, true);
      decoR(.52, 4.4, .52, 0xf2c238, hx, 89.0, hz, 0, false);
      wbDecoR(.68, 4.0, .68, 0xffd452, hx, 89.0, hz, 0);
      {
        const [TX, TZ] = W(hx, hz);
        fx.beacons.push([TX, 91.5, TZ]);
      }

      // ---- TERRAZA AÉREA EN VOLADIZO (y = 44.0 m) + GALERÍA ESPIRAL ASCENDENTE DE FAROLILLOS (¡GALERÍA HONGYADONG!) ----
      // 1. Plataforma sky-terrace carmesí y oro en voladizo sobre el patio interior despejado (y0 = 42.6..44.0 m, libre por debajo)
      const tx = hx + 16.0, tz = hz - 6.0, tw = 10.5, td = 11.0;
      solid(tw, 1.4, td, 0x1b1c24, tx, tz, 42.6, true, true);
      boxes.at(-1).y0 = 42.6;
      boxes.at(-1).top = true;
      // Ménsulas estructurales oscuras y doradas anclando el voladizo al 3.er cuerpo de la pagoda
      for (const dz of [-3.6, 0, 3.6]) {
        decoR(tw + 2.4, .75, .7, 0x16171f, tx - .8, 42.15, tz + dz, 0, true);
        decoR(tw + 1.4, .28, .82, 0xc4202a, tx - .5, 42.55, tz + dz, 0, false);
        wbDecoR(tw + 1.0, .2, .86, 0xffbe38, tx - .5, 42.02, tz + dz, 0);
      }
      // Pavimento basalto + franja imperial carmesí/oro guiando hacia la rampa de salto
      decoR(tw - .5, .08, td - .5, 0x2c2a34, tx, 44.04, tz, 0, false);
      decoR(4.2, .1, td - 1.2, 0x6b1822, tx, 44.06, tz, 0, false);
      decoR(tw + .32, .46, td + .32, 0xc4202a, tx, 43.82, tz, 0, false);
      wbDecoR(tw + .46, .24, td + .46, 0xffbe38, tx, 43.92, tz, 0);
      // Balaustradas doradas laterales (dejando 100% libres la entrada -z y la rampa de salida +z) + farolillos en esquinas
      for (const sx of [-1, 1]) {
        const bx = tx + sx * (tw / 2 - .24);
        decoR(.26, .95, td - .6, 0xb81e28, bx, 44.52, tz, 0, false);
        decoR(.36, .16, td - .4, 0xe8b43c, bx, 45.06, tz, 0, false);
        wbDecoR(.22, .16, td - .8, 0xffcc48, bx, 44.96, tz, 0);
        for (const sz of [-1, 1]) {
          const pz = tz + sz * (td / 2 - .35);
          decoR(.48, 2.35, .48, 0xc4202a, bx, 45.22, pz, 0, false);
          decoR(.72, .22, .72, 0x16171f, bx, 46.48, pz, 0, false);
          wbDecoR(.56, .24, .56, 0xffbe38, bx, 46.28, pz, 0);
          redLantern(bx, 45.95, pz, .75);
        }
      }
      // Rampa base-jump / rooftop-hop desde la sky-terrace de 44 m lanzando hacia los rascacielos vecinos
      skyRamp(tx, tz - .4, 0, 5.6, 5.8, 2.6, 44.0, [0x2a1f28, 0x42242c], 0xffbe38);
      for (const sx of [-1, 1]) {
        wbDecoR(.22, .24, 5.4, 0xff3b30, tx + sx * 2.95, 45.25, tz + 2.5, 0);
      }
      {
        const [TX0, TZ0] = W(tx, tz + 5.2);
        fx.beacons.push([TX0, 47.4, TZ0]);
      }

      // 2. Trampolín de entrada en el patio a nivel de calle + marcas guía carmesí/oro
      const kx0 = hx + 15.8, kz0 = hz - 20.4;
      ramp(kx0, kz0, 0, 5.2, 6.2, 2.2, 0, [0x2a1d24, 0x3c2228], true);
      for (const sx of [-1, 1]) {
        decoR(.22, .26, 5.8, 0xc4202a, kx0 + sx * 2.72, 1.12, kz0 + 3.1, 0, false, true);
        wbDecoR(.24, .24, 5.8, 0xffbe38, kx0 + sx * 2.72, 1.18, kz0 + 3.1, 0);
      }
      for (let m = 1; m <= 3; m++) {
        decoR(3.6 - m * .45, .04, .44, m === 2 ? 0xffbe38 : 0xd82834, kx0, .038, kz0 - m * 2.1, 0, false, true);
        wbDecoR(3.6 - m * .45, .05, .44, m === 2 ? 0xffbe38 : 0xd82834, kx0, .044, kz0 - m * 2.1, 0);
      }

      // 3. Raíl en espiral ascendente de la Galería de Farolillos (y = 2.3 → 14 → 28 → 44 m, libre de cajas y carriles)
      const hArc = (cx, cz, r, a0, a1, y0, y1, n = 4) => Array.from({ length: n }, (_, i) => {
        const t = (i + 1) / n, a = a0 + (a1 - a0) * t;
        return [hx + cx + Math.cos(a) * r, hz + cz + Math.sin(a) * r, y0 + (y1 - y0) * t];
      });
      const galleryPts = [
        // Cara +x (subiendo por fuera del 1.er cuerpo hw = 13.0 → offset >= 2.4 m)
        [hx + 15.8, hz - 12.6, 2.3],
        [hx + 15.5, hz - 4.0, 5.2],
        [hx + 15.4, hz + 4.5, 8.2],
        [hx + 15.4, hz + 12.0, 11.0],
        // Esquina (+x, +z) rodeando el 1.er alero (y = 14 m)
        ...hArc(12.0, 12.0, 3.4, 0, Math.PI / 2, 11.0, 13.6, 4),
        // Cara +z (subiendo sobre el 1.er alero y por fuera del 2.º cuerpo hw = 11.6 → offset >= 2.2 m)
        [hx + 4.0, hz + 15.4, 16.4],
        [hx - 4.0, hz + 14.0, 19.3],
        [hx - 10.6, hz + 13.8, 21.8],
        // Esquina (-x, +z) rodeando el 2.º alero (y = 28 m)
        ...hArc(-10.6, 10.6, 3.2, Math.PI / 2, Math.PI, 21.8, 24.4, 4),
        // Cara -x (subiendo sobre el 2.º alero y por fuera del 3.er cuerpo hw = 10.1 → offset >= 2.3 m)
        [hx - 13.8, hz + 2.0, 27.6],
        [hx - 13.8, hz - 4.0, 30.2],
        [hx - 12.4, hz - 9.2, 32.8],
        // Esquina (-x, -z) rodeando el 3.er cuerpo
        ...hArc(-9.2, -9.2, 3.2, Math.PI, Math.PI * 1.5, 32.8, 35.4, 4),
        // Cara -z (ascenso final hacia la sky-terrace de y = 44.0 m)
        [hx - 1.0, hz - 12.4, 38.6],
        [hx + 7.5, hz - 13.2, 41.6],
        [hx + 12.8, hz - 14.2, 43.8],
        // Giro de entrada suave sobre la sky-terrace apuntando recto +z hacia el skyRamp
        ...hArc(12.8, -11.0, 3.2, Math.PI * 1.5, Math.PI * 2, 43.8, 45.15, 4),
        [tx, tz - 1.8, 45.15],
      ];
      const hRail = rail(galleryPts, true, false);
      hRail.lift = 25;
      hRail.metal = true;
      hRail.np = true;
      hRail.label = '¡GALERÍA HONGYADONG!';
      hRail.comboName = 'PAGODA';
      hRail.comboPts = 450;

      // Farolillos y ménsulas luminosas acompañando la galería espiral de Hongyadong
      for (let i = 1; i < galleryPts.length - 2; i += 3) {
        const [gx, gz, gy] = galleryPts[i];
        const dx0 = gx - hx, dz0 = gz - hz, d0 = Math.hypot(dx0, dz0) || 1;
        const ix = gx - (dx0 / d0) * 1.15, iz = gz - (dz0 / d0) * 1.15;
        decoR(.26, .26, .26, 0xc4202a, ix, gy - .45, iz, 0, false);
        wbDecoR(.38, .32, .38, i % 2 ? 0xffbe38 : 0xff4438, ix, gy - .65, iz, 0);
        if (i % 6 === 1) redLantern(ix, gy - 1.15, iz, .72);
      }

      // Guirnaldas de farolillos rojos cruzando desde los aleros de la pagoda sobre la plaza
      lanternLine(hx + 12, hz - 4, 18, -14, 13.4, 1.5, 7, false);
      lanternLine(hx + 4, hz - 12, 14, -20, 13.4, 1.5, 7, false);
      lanternLine(hx + 12, hz + 8, 22, 4, 13.0, 1.4, 6, false);

      lamp(18, -18); lamp(-18, -15); lamp(16, 16);
      const [PX, PZ] = W(8, -8); fx.plazas.push([PX, PZ]);
      setK(prevK);
    } },
  };

  // ==================== 3. SUELO ARQUITECTÓNICO DE BASALTO Y GRANITO DE CHONGQING ====================
  function floorCentro(cx, cz, cols) {
    const S = IN * 2;
    const isApex = cx === 0 && cz === 160;
    const isHongya = cx === -160 && cz === 160;
    // 1. Bordillo exterior de granito basalto oscuro (limpio sobre el asfalto de calles en y = 0.022)
    B.box(S + 1.4, .024, S + 1.4, 0x3e4452, cx, .012, cz, 0, false);
    // 2. Paseo peatonal perimetral en granito pizarra templado
    B.box(S, .026, S, 0x9a9ea6, cx, .013, cz, 0, false);
    // 3. Juntas de adoquín cada 6.5 m en el paseo perimetral
    for (let p = -19.5; p <= 19.51; p += 6.5) {
      B.box(S - .6, .027, .18, 0x727884, cx, .0135, cz + p, 0, false);
      B.box(.18, .027, S - .6, 0x727884, cx + p, .0135, cz, 0, false);
    }
    // 4. Franjas amarillas táctiles de seguridad junto a las esquinas de acera
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      B.box(6.2, .029, .58, 0xdcb848, cx + sx * (S / 2 - 4.2), .0145, cz + sz * (S / 2 - 1.15), 0, false);
      B.box(.58, .029, 6.2, 0xdcb848, cx + sx * (S / 2 - 1.15), .0145, cz + sz * (S / 2 - 4.2), 0, false);
    }
    // 5. Plaza interior en basalto arquitectónico oscuro con marco de piedra clara
    B.box(S - 6.4, .028, S - 6.4, 0x8c929e, cx, .014, cz, 0, false);
    B.box(S - 7.2, .030, S - 7.2, 0x666c78, cx, .015, cz, 0, false);
    // 6. Retícula geométrica y rombo central de piedra clara incrustada
    for (const p of [-11, 0, 11]) {
      B.box(S - 8.0, .0315, .36, 0x8c929e, cx, .01575, cz + p, 0, false);
      B.box(.36, .0315, S - 8.0, 0x8c929e, cx + p, .01575, cz, 0, false);
    }
    B.box(14.4, .0315, 14.4, 0x8c929e, cx, .01575, cz, Math.PI / 4, false);
    B.box(11.8, .0322, 11.8, 0x6e7582, cx, .0161, cz, Math.PI / 4, false);
    // 7. Medallones de esquina en plazas hero (carmesí/oro en Hongyadong, cian/oro en Apex, piedra cálida en centro)
    const medOuter = isHongya ? 0xb8242e : isApex ? 0x268cb8 : 0x7e766e;
    const medInner = (isHongya || isApex) ? 0xe4b43c : 0xa69c8e;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const mx = cx + sx * 19.2, mz = cz + sz * 19.2;
      B.box(4.2, .0326, 4.2, medOuter, mx, .0163, mz, 0, false);
      B.box(2.5, .0332, 2.5, medInner, mx, .0166, mz, Math.PI / 4, false);
    }
  }

  // ==================== 4. ESTACIONES DE MONORRAÍL ESTILO LIZIBA (EL TREN ATRAVIESA EL EDIFICIO) ====================
  function buildMonorailStations(TRK_H) {
    for (const sx of [1, -1]) {
      const x = sx * 123, hP = 7.5;
      if (footBusy(x, -5, 0, 2.5, 22)) continue;
      setT(x, 0, 0, 1, 1, 0);

      // Andén y rampa de entrada EXACTOS (salto directo al techo del monorraíl a 8.5 m intacto)
      platform(0, 6, 4, 20, hP);
      ramp(0, -26, 0, 4, 22, hP, 0, GR, false);

      // Borde luminoso de seguridad del andén junto a la vía + panel trasero acristalado de la estación
      wbDecoR(.22, .12, 19.8, 0xffc838, sx * 1.92, hP + .08, 6, 0);
      decoR(.26, 3.1, 20, 0x262c38, -sx * 1.9, hP + 1.55, 6, 0, false);
      decoR(.3, 1.4, 18.8, 0x245276, -sx * 1.88, hP + 1.85, 6, 0, false);
      decoR(.34, .45, 20.2, 0xd82e3c, -sx * 1.9, hP + 3.15, 6, 0, false);
      wbDecoR(.18, .22, 19.2, 0xffe4a0, -sx * 1.72, hP + 2.85, 6, 0);

      // Pantalla LED de llegadas, reloj de estación, bancos y tornos pegados al fondo (deja >3.2 m libres)
      decoR(.24, .75, 4.4, 0x161a24, -sx * 1.62, hP + 2.35, 1.5, 0, false);
      wbDecoR(.28, .5, 4.0, 0x38e8ff, -sx * 1.6, hP + 2.35, 1.5, 0);
      decoR(.26, 1.0, 1.0, 0x1e222e, -sx * 1.62, hP + 2.4, 8.5, 0, false);
      wbDecoR(.3, .72, .72, 0xfff2d0, -sx * 1.6, hP + 2.4, 8.5, 0);
      for (const bz of [1.5, 11.5]) {
        decoR(.48, .48, 2.8, 0x9c6c42, -sx * 1.52, hP + .24, bz, 0, false);
      }
      for (let gz = -2; gz <= 4; gz += 1.5) {
        decoR(.36, .88, .22, 0xd8323c, -sx * 1.56, hP + .44, gz + 10.5, 0, false);
      }

      // Marquesina elegante sobre el andén (alta a 11.4 m para no estorbar nunca al saltar)
      decoR(4.6, .34, 20.4, 0xc82e38, 0, 11.55, 6, 0, false);
      decoR(4.9, .22, 20.6, 0xf2c230, 0, 11.82, 6, 0, false);
      wbDecoR(3.6, .16, 19.4, 0xfff0c8, 0, 11.34, 6, 0);

      // ---- PORTAL MONUMENTAL LIZIBA: PILARES A AMBOS LADOS DE LA VÍA + MEGABLOQUE RESIDENCIAL ENCIMA (y >= 12.8 m) ----
      // Pilares interiores (detrás del andén en x = sx*120.2, 6.5 m libres del tráfico de 113)
      for (const pz of [-2.4, 14.4]) {
        const ix = -sx * 2.8;
        decoR(1.3, 13.0, 2.2, 0x424856, ix, 6.5, pz, 0, true);
        decoR(1.42, .45, 2.32, 0xd82e3c, ix, 12.1, pz, 0, false);
        boxes.push({ x: x + ix, z: pz, hw: .68, hd: 1.15, h: 13, floor: false });
      }
      // Muro-pilar exterior al otro lado de la vía del monorraíl (x = sx*131.6, >2.2 m libre del tren en 127 y 1.3 m de la manzana en 134)
      const ox = sx * 8.6;
      decoR(2.1, 13.0, 20.4, 0x464e5c, ox, 6.5, 6, 0, true);
      decoR(2.24, .52, 20.6, 0xd82e3c, ox, 12.1, 6, 0, false);
      for (const pz of [-1.5, 6, 13.5]) {
        decoR(2.3, 12.8, 1.35, 0x2e3442, ox, 6.4, pz, 0, false);
        wbDecoR(.24, 9.5, .42, 0xffbe42, ox - sx * 1.08, 6.8, pz, 0);
      }
      boxes.push({ x: x + ox, z: 6, hw: 1.08, hd: 10.3, h: 13, floor: false });

      // Dintel y portal del túnel por donde entra el monorraíl (empieza en y = 12.8 m → 4.3 m sobre el techo del tren!)
      const mx = sx * 3.0;
      decoR(13.6, 1.7, 22.4, 0x2c3240, mx, 13.65, 6, 0, true);
      decoR(13.9, .42, 22.8, 0xd82e3c, mx, 12.95, 6, 0, false);
      decoR(14.1, .28, 23.0, 0xf2c230, mx, 14.52, 6, 0, false);
      // Boca iluminada en ambos extremos del túnel (norte z=-5.2, sur z=17.2)
      for (const ez of [-5.2, 17.2]) {
        wbDecoR(12.8, .28, .35, 0x38e8ff, mx, 12.75, ez, 0);
        wbDecoR(13.4, .24, .35, 0xffbe42, mx, 14.55, ez, 0);
      }

      // Megabloque residencial Liziba elevándose sobre el túnel del monorraíl (y = 14.6 .. 30.8 m, puramente visual sin colisión)
      const BW = 12.6, BD = 21.0, y0 = 14.6, BH = 16.2;
      decoR(BW, BH, BD, 0xb4aba0, mx, y0 + BH / 2, 6, 0, true);
      // Bandas de ventanas residenciales, balcones y retícula cálida nocturna
      for (let fy = y0 + 2.4; fy < y0 + BH - 1.2; fy += 3.2) {
        decoR(BW + .14, 1.35, BD + .14, 0x283e54, mx, fy, 6, 0, false);
        decoR(BW + .32, .22, BD + .32, 0x7a7670, mx, fy - .82, 6, 0, false);
        for (let kz = -7; kz <= 7; kz += 3.5) {
          if ((Math.round(fy) + Math.abs(kz)) % 2 === 0) {
            wbDecoR(BW + .22, 1.05, 1.9, 0xffe096, mx, fy, 6 + kz, 0);
          }
        }
        for (const kx of [-3.5, 0, 3.5]) {
          if ((Math.round(fy) + Math.abs(kx)) % 2 === 1) {
            wbDecoR(2.0, 1.05, BD + .22, 0xffd482, mx + kx, fy, 6, 0);
          }
        }
      }
      // Corona escalonada superior + letrero vertical LIZIBA / 重庆轨道 en ambas bocas
      const yTop = y0 + BH;
      decoR(BW + .7, .65, BD + .7, 0x2c3240, mx, yTop + .2, 6, 0, true);
      wbDecoR(BW + .82, .28, BD + .82, 0xff4438, mx, yTop + .25, 6, 0);
      decoR(7.6, 3.4, 11.4, 0x464e5c, mx, yTop + 2.2, 6, 0, true);
      decoR(8.0, .42, 11.8, 0xd82e3c, mx, yTop + 4.0, 6, 0, false);
      wbDecoR(8.1, .28, 11.9, 0xffbe42, mx, yTop + 4.05, 6, 0);
      // Letreros verticales luminosos "LIZIBA / 重庆轨道" visibles a lo largo de toda la avenida
      for (const [ez, dir] of [[-4.85, -1], [16.85, 1]]) {
        decoR(1.8, 10.5, .45, 0x161a24, mx, 21.8, ez + dir * .22, 0, true);
        decoR(1.45, 10.0, .5, 0xd82e3c, mx, 21.8, ez + dir * .24, 0, false);
        wbDecoR(1.55, 9.8, .54, 0xff3c38, mx, 21.8, ez + dir * .26, 0);
        for (let g = 0; g < 6; g++) {
          decoR(.86, .85, .58, 0xfff6dc, mx, 17.6 + g * 1.68, ez + dir * .28, 0, false);
        }
      }
      // Antena superior + baliza aérea roja parpadeante
      decoR(.34, 5.2, .34, 0x727886, mx, yTop + 6.6, 6, 0, false);
      fx.beacons.push([x + mx, yTop + 9.4, 6]);
    }
  }

  // ==================== 5. INFRAESTRUCTURA UNIFICADA DEL CENTRO DE CHONGQING ====================
  function buildChongqingUnified() {
    setT(0, 0, 0, 1, 1, 0);
    const R = createRng(884201);
    const inCanal = (x, z) => x > CANAL.x0 - 4 && x < CANAL.x1 + 4 && z > CANAL.z0 - 3 && z < CANAL.z1 + 5;

    // ---- A. SEMÁFOROS EN MÉNSULA EN LOS CRUCES DE LOS ANILLOS DE TRÁFICO (registrados en fx.trafficLights) ----
    const ringCrossings = [
      // Anillo exterior (±200)
      [-200, -200], [200, -200], [-200, 200], [200, 200],
      [-200, -120], [-200, -40], [-200, 40], [-200, 120],
      [200, -120],  [200, -40],  [200, 40],  [200, 120],
      [-120, 200],  [-40, 200],  [40, 200],  [120, 200],
      [-120, -200], [40, -200],  [120, -200],
      // Anillo interior (±120)
      [-120, -120], [120, -120], [-120, 120], [120, 120],
      [-120, 40],   [120, -40],  [-40, 120],  [40, -120],
    ];
    let nLights = 0;
    for (let idx = 0; idx < ringCrossings.length && nLights < 20; idx++) {
      const [ix, iz] = ringCrossings[idx];
      if (inCanal(ix, iz)) continue;
      const corners = [[14.2, 14.2], [-14.2, 14.2], [14.2, -14.2], [-14.2, -14.2]];
      let placed = false;
      for (let c = 0; c < 4 && !placed; c++) {
        const [ox, oz] = corners[(idx + c) % 4];
        const px = ix + ox, pz = iz + oz;
        if (Math.abs(px) > 258 || Math.abs(pz) > 258) continue;
        if (laneNear(px, pz, 5) || footBusy(px, pz, 0, .95, .95, .75)) continue;
        // Brazo en ménsula apuntando hacia la calzada del cruce
        const alongX = (idx % 2 === 0);
        const dir = alongX ? -Math.sign(ox) : -Math.sign(oz);
        const armL = 5.2;
        const hx = alongX ? px + dir * (armL - .5) : px;
        const hz = alongX ? pz : pz + dir * (armL - .5);
        const phase = alongX ? 0 : 1;

        // Poste vertical + base + franja reflectante
        B.box(.68, .65, .68, 0x383e4c, px, .32, pz);
        B.box(.32, 6.7, .32, 0x242834, px, 3.35, pz);
        B.box(.38, .48, .38, 0xf2c230, px, 1.55, pz, 0, false);
        // Ménsula horizontal sobre la calzada
        const ax = alongX ? px + dir * (armL / 2) : px;
        const az = alongX ? pz : pz + dir * (armL / 2);
        B.box(alongX ? armL : .26, .26, alongX ? .26 : armL, 0x242834, ax, 6.65, az);
        // Cabeza del semáforo (carcasa oscura + 3 ópticas rojo/ámbar/verde)
        B.box(alongX ? .52 : .64, 1.55, alongX ? .64 : .52, 0x161822, hx, 6.2, hz);
        B.box(alongX ? .56 : .34, .32, alongX ? .34 : .56, 0x5c1820, hx, 6.65, hz, 0, false);
        B.box(alongX ? .56 : .34, .32, alongX ? .34 : .56, 0x5c4414, hx, 6.2, hz, 0, false);
        B.box(alongX ? .56 : .34, .32, alongX ? .34 : .56, 0x165232, hx, 5.75, hz, 0, false);
        // Caja peatonal pequeña en el poste
        B.box(.36, .62, .36, 0x1e222e, px, 3.1, pz, 0, false);
        wbBox(.4, .22, .4, phase ? 0x38e882 : 0xff4048, px, 3.15, pz, 0);

        boxes.push({ x: px, z: pz, hw: .42, hd: .42, h: 6.7, floor: false });
        fx.trafficLights.push([hx, 6.2, hz, phase]);
        nLights++;
        placed = true;
      }
    }

    // ---- B. 4 ACCESOS DE METRO CHONGQING (M / 轨道交通) EN ESQUINAS DESPEJADAS DEL CENTRO ----
    const putRot = (batch, X, Z, ry, w, h, d, c, lx, ly, lz, hull = true, glow = false) => {
      const cs = Math.cos(ry), sn = Math.sin(ry);
      batch.box(w, h, d, c, X + lx * cs + lz * sn, ly, Z - lx * sn + lz * cs, ry, hull, glow);
    };
    const metroZones = [
      // Cuadrante NO, NE, SO, SE del centro Chongqing (amplia lista de esquinas despejadas por cuadrante)
      [[-148, 148], [-174, 148], [-148, 174], [-226, 148], [-148, 68], [-134, 160], [-134, 182], [-182, 134], [-134, 96], [-216, 134], [-186, 160], [-134, 226]],
      [[68, 148],   [94, 148],   [-12, 148],  [14, 148],   [68, 174],  [26, 134],   [54, 134],   [-26, 134],  [106, 160], [106, 182]],
      [[-148, -68], [-174, -68], [-148, -148],[-226, -68], [-148, 12], [-134, -160],[-134, -96], [-186, -160],[-186, -80],[-134, -182],[-216, -134],[-186, -134]],
      [[148, -68],  [174, -68],  [148, -148], [226, -68],  [148, 68],  [134, -160], [134, -96],  [186, -160], [134, 96]],
    ];
    for (const cands of metroZones) {
      let placed = false;
      for (const [mx, mz] of cands) {
        if (placed || districtOf(mx, mz) !== 'centro' || inCanal(mx, mz)) continue;
        for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
          if (laneNear(mx, mz, 5.5) || nearLink(mx, mz, 32, 13) || footBusy(mx, mz, ry, 2.8, 4.4, .9)) continue;
          // Marco de piedra y escalera descendente hacia el metro iluminado
          putRot(B, mx, mz, ry, 4.6, .08, 7.6, 0x4c5260, 0, .04, 0, false);
          for (let s = 0; s < 5; s++) {
            putRot(B, mx, mz, ry, 3.2, .06, .85, shade(0x2c3240, 1 - s * .14), 0, .07, 2.2 - s * .95, false);
          }
          putRot(WB, mx, mz, ry, 2.9, .14, 2.2, 0xffe296, 0, .1, -1.6, false, true);
          // Marquesina inclinada de acero rojo Chongqing y vidrio cian
          for (const sx of [-1.85, 1.85]) {
            putRot(B, mx, mz, ry, .34, 3.8, .34, 0x242834, sx, 1.9, 2.8);
            putRot(B, mx, mz, ry, .34, 2.9, .34, 0x242834, sx, 1.45, 0);
            putRot(B, mx, mz, ry, .34, 2.0, .34, 0x242834, sx, 1.0, -2.8);
            putRot(B, mx, mz, ry, .16, 1.5, 5.8, 0x2d5e82, sx, 1.1, 0, false);
          }
          // Techo inclinado en 3 planos escalonados de cristal + fascia carmesí + iluminación interior
          putRot(B, mx, mz, ry, 4.3, .28, 2.6, 0x2c648a, 0, 3.72, 1.9, true);
          putRot(B, mx, mz, ry, 4.3, .28, 2.6, 0x326e96, 0, 3.05, -.3, true);
          putRot(B, mx, mz, ry, 4.3, .28, 2.4, 0x285a7e, 0, 2.38, -2.4, true);
          putRot(B, mx, mz, ry, 4.5, .42, .42, 0xd82e3c, 0, 3.92, 3.1, false);
          putRot(WB, mx, mz, ry, 4.2, .22, .38, 0xffbe42, 0, 3.92, 3.16, false, true);
          putRot(WB, mx, mz, ry, 3.4, .16, 4.8, 0xfff0c4, 0, 2.88, .3, false, true);
          // Tótem alto "M / 轨道交通" junto a la boca del metro
          putRot(B, mx, mz, ry, .36, 6.2, .36, 0x242834, 2.45, 3.1, 3.1);
          putRot(B, mx, mz, ry, 1.35, 1.45, .42, 0xd82e3c, 2.45, 5.65, 3.1, true);
          putRot(B, mx, mz, ry, .72, .85, .48, 0xf8f8f4, 2.45, 5.65, 3.1, false, true);
          putRot(WB, mx, mz, ry, 1.42, 1.5, .46, 0xff4438, 2.45, 5.65, 3.1, false, true);
          putRot(WB, mx, mz, ry, .26, 3.6, .42, 0x38e8ff, 2.45, 2.8, 3.1, false, true);

          const cs = Math.abs(Math.cos(ry)), sn = Math.abs(Math.sin(ry));
          boxes.push({ x: mx, z: mz, hw: cs * 2.2 + sn * 3.6, hd: sn * 2.2 + cs * 3.6, h: 4.0, floor: false });
          placed = true;
          break;
        }
      }
    }

    // ---- C. MARQUESINAS DE AUTOBÚS ACRISTALADAS (~8 en aceras de los anillos de tráfico) ----
    const busPlaced = [];
    const busCands = [
      // Anillo exterior (x = ±213.5 o ±186.5, z = ±213.5 o ±186.5)
      [-213.5, 160, Math.PI / 2], [-213.5, 80, Math.PI / 2], [-213.5, -80, Math.PI / 2], [-213.5, -160, Math.PI / 2],
      [213.5, 80, -Math.PI / 2],  [213.5, 0, -Math.PI / 2],  [213.5, -80, -Math.PI / 2],  [213.5, -160, -Math.PI / 2],
      [-160, 213.5, Math.PI],     [-80, 213.5, Math.PI],     [0, 213.5, Math.PI],         [80, 213.5, Math.PI],
      [-160, -186.5, 0],          [-80, -186.5, 0],          [80, -186.5, 0],             [160, -186.5, 0],
      // Anillo interior (acera segura en ±133.5 y ±105.5, lejos de ±127 y ±113)
      [-133.5, 80, Math.PI / 2],  [-133.5, -80, Math.PI / 2], [133.5, 80, -Math.PI / 2],  [133.5, -80, -Math.PI / 2],
      [-80, 133.5, Math.PI],      [0, 133.5, Math.PI],        [80, -133.5, 0],            [-80, -133.5, 0],
    ];
    for (const [bx, bz, ry] of busCands) {
      if (busPlaced.length >= 8) break;
      if (inCanal(bx, bz) || districtOf(bx, bz) !== 'centro') continue;
      if (busPlaced.some(([px, pz]) => Math.hypot(px - bx, pz - bz) < 68)) continue;
      if (laneNear(bx, bz, 5.1) || nearLink(bx, bz) || footBusy(bx, bz, ry, 1.5, 3.6, .85)) continue;

      const adCol = R.pick(CQ_NEON);
      // Marco de acero oscuro + fondo acristalado + marquesina superior
      putRot(B, bx, bz, ry, 5.2, .05, 2.2, 0x464c5a, 0, .025, 0, false);
      for (const lx of [-2.3, 0, 2.3]) putRot(B, bx, bz, ry, .18, 2.85, .18, 0x242834, lx, 1.42, -.82);
      putRot(B, bx, bz, ry, 4.5, 2.25, .1, 0x326486, 0, 1.48, -.82, false);
      putRot(B, bx, bz, ry, 1.2, 1.8, .12, 0x8ad8f0, -1.1, 1.55, -.8, false);
      putRot(B, bx, bz, ry, 5.6, .24, 2.2, 0x282e3c, 0, 2.94, -.05, true);
      putRot(B, bx, bz, ry, 5.65, .14, .22, 0xd82e3c, 0, 2.95, 1.02, false);
      putRot(WB, bx, bz, ry, 4.6, .12, .32, 0xfff0c8, 0, 2.78, -.1, false, true);
      // Banco de madera cálida
      putRot(B, bx, bz, ry, 2.9, .14, .58, 0x9c6c42, -.4, .58, -.42, false);
      for (const lx of [-1.6, .8]) putRot(B, bx, bz, ry, .14, .52, .48, 0x262a36, lx, .26, -.42, false);
      // Mupi publicitario luminoso en un extremo
      putRot(B, bx, bz, ry, .44, 2.25, 1.28, 0x1a1e28, 2.38, 1.42, -.15, true);
      putRot(B, bx, bz, ry, .48, 1.85, 1.04, adCol, 2.38, 1.42, -.15, false);
      putRot(WB, bx, bz, ry, .52, 1.8, 1.0, adCol, 2.38, 1.42, -.15, false, true);

      const cs = Math.abs(Math.cos(ry)), sn = Math.abs(Math.sin(ry));
      boxes.push({ x: bx, z: bz, hw: cs * 2.8 + sn * 1.15, hd: sn * 2.8 + cs * 1.15, h: 3.0, floor: false });
      busPlaced.push([bx, bz]);
    }

    // ---- D. PÓRTICOS MONUMENTALES DE ENTRADA A DISTRITOS (PARQUE, POLÍGONO, PUERTO Y CENTRO CHONGQING) ----
    const placePortal = (cands, primaryCol, glowCol, accentCol) => {
      for (const [cx, cz, ry, span] of cands) {
        const cs = Math.cos(ry), sn = Math.sin(ry), half = span / 2;
        const p1x = cx - cs * half, p1z = cz + sn * half;
        const p2x = cx + cs * half, p2z = cz - sn * half;
        if (inCanal(p1x, p1z) || inCanal(p2x, p2z)) continue;
        if (laneNear(p1x, p1z, 5) || laneNear(p2x, p2z, 5)) continue;
        if (footBusy(p1x, p1z, ry, 1.1, 1.1, .6) || footBusy(p2x, p2z, ry, 1.1, 1.1, .6)) continue;

        const H = 10.6;
        for (const [px, pz] of [[p1x, p1z], [p2x, p2z]]) {
          B.box(1.5, H, 1.5, 0x262c38, px, H / 2, pz, ry, true);
          B.box(1.9, 1.3, 1.9, 0x3c4452, px, .65, pz, ry, false);
          B.box(1.62, .55, 1.62, primaryCol, px, 4.2, pz, ry, false);
          B.box(1.62, .55, 1.62, primaryCol, px, 8.2, pz, ry, false);
          B.box(2.2, .45, 2.2, 0x22222c, px, H + .35, pz, ry, true);
          wbBox(.32, 6.2, 1.66, glowCol, px, 5.8, pz, ry);
          wbBox(2.0, .24, 2.0, accentCol, px, H + .12, pz, ry);
          boxes.push({ x: px, z: pz, hw: .85, hd: .85, h: H, floor: false });
        }
        // Dintel doble monumental elevado (libre abajo hasta y = 9.3 m!)
        B.box(span + 2.6, 1.35, 1.45, 0x1e222e, cx, 10.0, cz, ry, true);
        B.box(span + 3.4, .44, 1.85, primaryCol, cx, 10.85, cz, ry, true);
        B.box(span + 1.8, .38, 1.6, 0x22222c, cx, 11.3, cz, ry, true);
        // Franja luminosa principal y retícula neón del nombre de distrito
        wbBox(span + .8, .36, 1.65, glowCol, cx, 10.0, cz, ry);
        wbBox(span + 2.6, .24, 1.92, accentCol, cx, 10.86, cz, ry);
        const nMarks = Math.max(4, Math.floor(span / 3.8));
        for (let k = 0; k < nMarks; k++) {
          const u = ((k + .5) / nMarks - .5) * (span - 4.5);
          putRot(B, cx, cz, ry, 1.5, .72, 1.54, 0xf8f6ee, u, 10.0, 0, false);
        }
        // Farolillos rojos colgando en los extremos del pórtico (altos a y = 8.4 m)
        for (const s of [-1, 1]) {
          const lx = cx + cs * s * (half - 2.2), lz = cz - sn * s * (half - 2.2);
          B.box(.56, .7, .56, 0xe0323a, lx, 8.6, lz, 0, false);
          wbBox(.64, .58, .64, 0xff5242, lx, 8.6, lz, 0);
        }
        return true;
      }
      return false;
    };

    // 1. Pórtico hacia PARQUE (avenida x=40 o x=-40 entrando al parque por z=133.5 / 106.5)
    placePortal([[40, 133.5, 0, 24], [-40, 133.5, 0, 24], [40, 106.5, 0, 24]], 0x2c9e64, 0x48f098, 0xffc842);
    // 2. Pórtico de entrada hacia el sector POLÍGONO (en la avenida de aproximación, bien separado de la puerta industrial)
    placePortal([[200, 98, 0, 26], [98, 200, Math.PI / 2, 26]], 0xe87a24, 0xffae34, 0xf2c230);
    // 3. Pórtico hacia PUERTO (avenida x=40/120 entrando al muelle desde el norte en z=-186.5)
    placePortal([[40, -186.5, 0, 24], [120, -186.5, 0, 24], [-120, -186.5, 0, 24]], 0x2674c8, 0x40e0ff, 0xffc842);
    // 4. Gran Pórtico Imperial de CHONGQING (avenida oeste z=40 en x=-186.5)
    placePortal([[-186.5, 40, Math.PI / 2, 24], [-186.5, -40, Math.PI / 2, 24], [186.5, -40, Math.PI / 2, 24]], 0xd82e3c, 0xff4438, 0xffbe42);

    // ---- E. ANILLO DENSO DE RASCACIELOS DE CRISTAL DEL SKYLINE DE CHONGQING (100% DETERMINISTA) ----
    setT(0, 0, 0, 1, 1, 0);
    const AM = anchors.find(a => a.type === 'apexMag');
    const STREETS = [-200, -120, -40, 40, 120, 200];
    const nearMonorail = (px, pz, m) =>
      (Math.abs(Math.abs(px) - 127) < m && Math.abs(pz) <= 136) ||
      (Math.abs(Math.abs(pz) - 127) < m && Math.abs(px) <= 136);
    const centroPieces = (pieces || []).filter(p => p.zone === 'centro');

    const canPlaceSkyTower = (tx, tz, tw, td) => {
      const hw = tw / 2, hd = td / 2, rad = Math.hypot(hw, hd);
      if (Math.abs(tx) + hw > 265.5 || Math.abs(tz) + hd > 265.5) return false;
      // Todas las esquinas estrictamente dentro del distrito 'centro' y fuera del canal
      for (const sx of [-1, 0, 1]) for (const sz of [-1, 0, 1]) {
        const px = tx + sx * hw, pz = tz + sz * hd;
        if (districtOf(px, pz) !== 'centro' || inCanal(px, pz)) return false;
      }
      // Lejos de los carriles de tráfico (hw + 5) y del monorraíl ±127
      if (laneNear(tx, tz, Math.max(hw, hd) + 5.0)) return false;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        if (laneNear(tx + sx * hw, tz + sz * hd, 5.0)) return false;
      }
      if (nearMonorail(tx, tz, Math.max(hw, hd) + 5.5)) return false;
      // Mantener 100% despejadas todas las avenidas de la cuadrícula (±40, ±120, ±200)
      for (const s of STREETS) {
        if (Math.abs(tx - s) < hw + 14.0 || Math.abs(tz - s) < hd + 14.0) return false;
      }
      // Nunca invadir la órbita del ascensor magnético de Apex Tower (r < 28 + radio)
      if (AM && Math.hypot(tx - AM.x, tz - AM.z) < 28 + rad) return false;
      // Respetar íntegra la plaza monumental de Hongyadong ([-2, 2])
      if (Math.abs(tx + 160) < 34 + hw && Math.abs(tz - 160) < 34 + hd) return false;
      // Respetar anclas especiales (edificio que se dobla, torre giratoria, aparcamientos de clase)
      for (const a of anchors) {
        if (a.type === 'bend' && Math.hypot(tx - a.cx, tz - a.cz) < 34 + rad) return false;
        if (a.type === 'spin' && Math.hypot(tx - a.x, tz - a.z) < 22 + rad) return false;
        if (a.type === 'parking' && Math.hypot(tx - a.x, tz - a.z) < 16 + rad) return false;
      }
      // Respetar entradas, salidas y corredores de marcha de las piezas de centro
      for (const p of centroPieces) {
        if (Math.hypot(tx - p.entry.x, tz - p.entry.z) < 9.5 + rad) return false;
        const ex = p.cx + p.dout[0] * 24, ez = p.cz + p.dout[1] * 24;
        if (Math.hypot(tx - ex, tz - ez) < 9.5 + rad) return false;
        if (Math.abs(tx - p.cx) < 27 && Math.abs(tz - p.cz) < 27) {
          const straight = Math.abs(p.din[0] * p.dout[0] + p.din[1] * p.dout[1]) > 0.5;
          if (straight) {
            const lat = Math.abs((tx - p.cx) * p.din[1] - (tz - p.cz) * p.din[0]);
            const halfLat = Math.abs(p.din[0]) > 0.5 ? hd : hw;
            if (lat < 8.5 + halfLat) return false;
          } else {
            const tcx = p.cx + (p.dout[0] - p.din[0]) * 24;
            const tcz = p.cz + (p.dout[1] - p.din[1]) * 24;
            if (Math.abs(Math.hypot(tx - tcx, tz - tcz) - 24) < 8.0 + rad) return false;
          }
        }
      }
      // Respetar plazas despejadas
      for (const [px, pz] of fx.plazas) {
        if (Math.hypot(tx - px, tz - pz) < 8.5 + rad) return false;
      }
      // Comprobación final contra cajas, rampas, raíles, rompibles y conos existentes
      if (footBusy(tx, tz, 0, hw, hd, 2.0)) return false;
      return true;
    };

    // Recorrer manzanas perimetrales y bolsas despejadas del centro de Chongqing con variedad real de anchura (13.5..26 m)
    const skylineSpecs = [
      // Super-megabloques corporativos (24..26 m) donde haya una esquina despejada
      { dx: -13.2, dz: -13.2, w: 25.4, d: 25.4 },
      { dx:  13.2, dz: -13.2, w: 25.4, d: 25.4 },
      { dx: -13.2, dz:  13.2, w: 25.4, d: 25.4 },
      { dx:  13.2, dz:  13.2, w: 25.4, d: 25.4 },
      // Mega-torres corporativas muy anchas (19..23 m) donde haya bolsillo despejado
      { dx: -14.8, dz: -14.8, w: 22.4, d: 22.4 },
      { dx:  14.8, dz: -14.8, w: 22.4, d: 22.4 },
      { dx: -14.8, dz:  14.8, w: 22.4, d: 22.4 },
      { dx:  14.8, dz:  14.8, w: 22.4, d: 22.4 },
      { dx: -16.0, dz: -16.0, w: 20.0, d: 19.0 },
      { dx:  16.0, dz: -16.0, w: 19.0, d: 20.0 },
      { dx: -16.0, dz:  16.0, w: 19.0, d: 20.0 },
      { dx:  16.0, dz:  16.0, w: 20.0, d: 19.0 },
      { dx: -17.0, dz:   0.0, w: 17.6, d: 22.0 },
      { dx:  17.0, dz:   0.0, w: 17.6, d: 22.0 },
      { dx:   0.0, dz: -17.0, w: 22.0, d: 17.6 },
      { dx:   0.0, dz:  17.0, w: 22.0, d: 17.6 },
      // Torres anchas intermedias (16..18 m)
      { dx: -17.5, dz: -17.5, w: 17.0, d: 17.0 },
      { dx:  17.5, dz: -17.5, w: 17.0, d: 17.0 },
      { dx: -17.5, dz:  17.5, w: 17.0, d: 17.0 },
      { dx:  17.5, dz:  17.5, w: 17.0, d: 17.0 },
      { dx: -18.0, dz:   0.0, w: 15.5, d: 19.0 },
      { dx:  18.0, dz:   0.0, w: 15.5, d: 19.0 },
      { dx:   0.0, dz: -18.0, w: 19.0, d: 15.5 },
      { dx:   0.0, dz:  18.0, w: 19.0, d: 15.5 },
      // Torres cuadradotas estándar (13.5..14.5 m) para huecos perimetrales ajustados
      { dx: -18.8, dz: -18.8, w: 14.2, d: 14.2 },
      { dx:  18.8, dz: -18.8, w: 14.2, d: 14.2 },
      { dx: -18.8, dz:  18.8, w: 14.2, d: 14.2 },
      { dx:  18.8, dz:  18.8, w: 14.2, d: 14.2 },
      { dx: -19.0, dz:  -9.5, w: 13.5, d: 14.5 },
      { dx: -19.0, dz:   9.5, w: 13.5, d: 14.5 },
      { dx:  19.0, dz:  -9.5, w: 13.5, d: 14.5 },
      { dx:  19.0, dz:   9.5, w: 13.5, d: 14.5 },
      { dx:  -9.5, dz:  19.0, w: 14.5, d: 13.5 },
      { dx:   9.5, dz:  19.0, w: 14.5, d: 13.5 },
      { dx:  -9.5, dz: -19.0, w: 14.5, d: 13.5 },
      { dx:   9.5, dz: -19.0, w: 14.5, d: 13.5 },
    ];
    let addedSkyline = 0;
    const MAX_SKYLINE = 44;
    for (const p of centroPieces) {
      if (addedSkyline >= MAX_SKYLINE) break;
      const [ci, cj] = p.cell;
      // Excluir celdas heroicas y la de los tres rascacielos de [-1,-2]
      if ((ci === 0 && cj === 2) || (ci === -2 && cj === 2) || (ci === -1 && cj === -2)) continue;
      if (ctx.skipSky && ctx.skipSky.has(ci + ',' + cj)) continue;   // rascacielos singulares y urbanización: sin relleno de skyline
      const isOuter = Math.abs(ci) === 3 || cj === 3 || cj === -3;
      const maxPerBlock = isOuter ? 3 : 2;
      let placedHere = 0;
      for (const sp of skylineSpecs) {
        if (placedHere >= maxPerBlock || addedSkyline >= MAX_SKYLINE) break;
        const tx = p.cx + sp.dx, tz = p.cz + sp.dz;
        if (!canPlaceSkyTower(tx, tz, sp.w, sp.d)) continue;
        const hLo = isOuter ? 42 : 26;
        const hHi = isOuter ? 78 : 66;
        denseTower(tx, tz, sp.w, sp.d, hLo, hHi);
        placedHere++;
        addedSkyline++;
      }
    }

    // ---- F. TIROLINA AÉREA DESDE LA CUMBRE DE APEX TOWER (¡TIROLINA APEX!) ----
    // Selecciona automáticamente la mejor azotea vecina despejada alineada con uno de los 4 aros base-jump de Apex
    if (AM) {
      setT(0, 0, 0, 1, 1, 0);
      const hoops = anchors.filter(a => a.type === 'apexHoop');
      const smoothstep = t => t * t * (3 - 2 * t);
      const roofEdge = (rf, ux, uz) => Math.min(
        Math.abs(ux) > 1e-4 ? rf.hw / Math.abs(ux) : 1e9,
        Math.abs(uz) > 1e-4 ? rf.hd / Math.abs(uz) : 1e9
      );
      const zipPathClear = (pts, targetRf) => {
        for (let i = 0; i < pts.length - 1; i++) {
          const [ax, az, ay] = pts[i], [bx, bz, by] = pts[i + 1];
          for (let s = 0; s <= 4; s++) {
            const f = s / 4;
            const px = ax + (bx - ax) * f, pz = az + (bz - az) * f, py = ay + (by - ay) * f;
            // Cero intersección con la órbita del ascensor magnético (r = 18.5 ± 3.5 m → exigimos r >= 23.0 m)
            if (Math.hypot(px - AM.x, pz - AM.z) < AM.r + 4.5) return false;
            for (const b of boxes) {
              if (b.dyn) continue;
              const yLo = b.y0 || 0;
              if (py < yLo - 1.4 || py > b.h + 1.4) continue;
              if (Math.abs(b.x - targetRf.x) < targetRf.hw + 2.5 && Math.abs(b.z - targetRf.z) < targetRf.hd + 2.5) {
                if (py >= targetRf.h + 0.2) continue;
              }
              if (Math.abs(px - b.x) < b.hw + 2.0 && Math.abs(pz - b.z) < b.hd + 2.0) return false;
            }
          }
        }
        return true;
      };

      const findBestZipline = (dMin, dMax) => {
        let best = null;
        for (const hp of hoops) {
          const hUx = Math.sin(hp.yaw), hUz = Math.cos(hp.yaw);
          // Inicio justo detrás del aro aéreo a r ≈ 26.2 m (totalmente fuera de la órbita imán) y y = 97.0 m
          const sx = hp.x + hUx * 1.2, sz = hp.z + hUz * 1.2, sy = 97.0;
          for (const rf of fx.rooftops) {
            if (rf.h < 46 || rf.h > 82 || rf.hw < 2.6 || rf.hd < 2.6) continue;
            if (districtOf(rf.x, rf.z) !== 'centro') continue;
            const dist = Math.hypot(rf.x - AM.x, rf.z - AM.z);
            if (dist < dMin || dist > dMax) continue;
            const covered = boxes.some(b =>
              !b.dyn && b.h > rf.h + 2.0 &&
              Math.abs(b.x - rf.x) < b.hw + rf.hw * 0.45 &&
              Math.abs(b.z - rf.z) < b.hd + rf.hd * 0.45
            );
            if (covered) continue;

            const dx = rf.x - sx, dz = rf.z - sz, span = Math.hypot(dx, dz) || 1;
            const ux = dx / span, uz = dz / span;
            const align = ux * hUx + uz * hUz;
            if (align < 0.72) continue;

            const eR = roofEdge(rf, ux, uz);
            const ex = rf.x - ux * Math.max(0.4, eR - 1.6), ez = rf.z - uz * Math.max(0.4, eR - 1.6);
            const ey = rf.h + 1.15;

            // 14 segmentos suaves en caída aérea + tramo corto nivelado sobre la cubierta destino
            const N = 13;
            const pts = [];
            for (let i = 0; i <= N; i++) {
              const t = i / N;
              const px = sx + (ex - sx) * t;
              const pz = sz + (ez - sz) * t;
              const sag = -4.2 * t * (1 - t);
              const py = sy + (ey - sy) * smoothstep(t) + sag;
              pts.push([px, pz, py]);
            }
            const run = Math.min(2.4, Math.max(1.2, eR * 0.65));
            pts.push([ex + ux * run, ez + uz * run, ey]);

            if (!zipPathClear(pts, rf)) continue;

            const score = align * 35 - Math.abs(dist - 82) * 0.25 + (rf.hw + rf.hd) * 1.4 - Math.abs(rf.h - 62) * 0.25;
            if (!best || score > best.score) best = { hp, rf, pts, ux, uz, sx, sz, sy, ex, ez, ey, score };
          }
        }
        return best;
      };

      const zip = findBestZipline(55, 115) || findBestZipline(46, 128);
      if (zip) {
        for (const b of boxes) {
          if (!b.dyn && Math.abs(b.x - zip.rf.x) < 1.6 && Math.abs(b.z - zip.rf.z) < 1.6 && Math.abs(b.h - zip.rf.h) < 1.6) {
            b.top = true;
          }
        }
        const zr = rail(zip.pts, true, true);
        zr.metal = true;
        zr.np = true;
        zr.lift = 28;
        zr.label = '¡TIROLINA APEX!';
        zr.comboName = 'APEX DROP';
        zr.comboPts = 500;

        // Balizas guía luminosas cian/oro flanqueando el arranque de la tirolina justo detrás del aro cumbre
        const zYaw = Math.atan2(zip.ux, zip.uz);
        const rx = Math.cos(zYaw), rz = -Math.sin(zYaw);
        for (let k = 0; k < 3; k++) {
          const [px, pz, py] = zip.pts[k];
          const col = k % 2 === 0 ? 0x38e8ff : 0xffcc48;
          const col2 = k % 2 === 0 ? 0xffcc48 : 0x38e8ff;
          for (const sd of [-1, 1]) {
            const bx = px + rx * sd * 2.6, bz = pz + rz * sd * 2.6;
            if (Math.hypot(bx - AM.x, bz - AM.z) < AM.r + 4.2) continue;
            B.box(.36, 1.8, .36, 0x1e2636, bx, py, bz, zYaw, false);
            B.box(.48, .48, .48, col, bx, py + 1.05, bz, zYaw, false, true);
            wbBox(.56, .56, .56, col, bx, py + 1.05, bz, zYaw);
            B.box(.42, .38, .42, col2, bx, py - 1.0, bz, zYaw, false, true);
            wbBox(.48, .44, .48, col2, bx, py - 1.0, bz, zYaw);
          }
          if (k === 0) {
            fx.beacons.push([px + rx * 2.6, py + 1.4, pz + rz * 2.6], [px - rx * 2.6, py + 1.4, pz - rz * 2.6]);
          }
        }
        // Balizas gemelas de recepción en la azotea destino
        for (const sd of [-1, 1]) {
          const bx = zip.ex + rx * sd * 2.2, bz = zip.ez + rz * sd * 2.2;
          B.box(.38, 2.8, .38, 0x222a3a, bx, zip.rf.h + 1.4, bz, zYaw, true);
          B.box(.54, .46, .54, 0xffcc48, bx, zip.rf.h + 2.9, bz, zYaw, false, true);
          wbBox(.62, .52, .62, 0x38e8ff, bx, zip.rf.h + 2.9, bz, zYaw);
        }
      }
    }
  }

  return { building, denseTower, C, floorCentro, buildMonorailStations, buildChongqingUnified };
}
