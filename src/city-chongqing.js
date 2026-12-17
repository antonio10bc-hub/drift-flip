// Drift Flip · CIUDAD / CENTRO estilo Chongqing: megaciudad vertical, terrazas Hongyadong, skybridges, estaciones Liziba y neones.
export function createChongqing(ctx) {
  const {
    B, BR, WB, boxes, surfs, rails, anchors, fx,
    setT, getT, getK, setK, W, Wr, WY, getPF,
    solid, decoR, deco, shadow, lanternLine, ramp, rail, arc, platform, brk, tree, bush, lamp, crate, crates, drums, cone, litBand, corner,
    GR, DK, CONT, BCOL, BTHEME, SIGN_COLS, WINC, INK, IN, CELL, TAU,
    rnd, pick, clamp, rngOf, shade, createRng, footBusy, laneNear, ring, railNear, districtOf, CANAL,
  } = ctx;

  // Helpers seguros para el lote nocturno WB (solo WB.g se renderiza en M.win → glow=true siempre)
  const wbBox = (w, h, d, c, x, y, z, ry = 0) => WB.box(w, h, d, c, x, y, z, ry, false, true);
  const wbDecoR = (w, h, d, c, x, y, z, ry = 0) => { const [X, Z] = W(x, z); WB.box(w, h, d, c, X, y, Z, WY(ry), false, true); };
  const wbDeco = (w, h, d, c, x, y, z, ry = 0) => { const K = getK(); wbDecoR(w * K, h, d * K, c, x, y, z, ry); };

  // Paleta arquitectónica auténtica de Chongqing (Hongyadong, Jiefangbei Cyber, Bloques Residenciales, Torres Vela tipo Raffles City)
  const CQ_THEMES = [
    { style: 'hongyadong', body: 0x35323d, top: 0x2c2934, trim: 0x7c462e, glass: 0x253244, glint: 0xf0ba66, accent: 0xd63238, neon: 0xffbe42, neon2: 0xff4438 },
    { style: 'hongyadong', body: 0x3f3c48, top: 0x33303b, trim: 0x6b3c28, glass: 0x243b48, glint: 0xe8b660, accent: 0xc82a34, neon: 0xffae38, neon2: 0xe83842 },
    { style: 'cyber',      body: 0x464e5c, top: 0x545d6c, trim: 0x282e3a, glass: 0x1e4a6a, glint: 0x6ce8ff, accent: 0x2ce0f0, neon: 0x38e8ff, neon2: 0xff3a88 },
    { style: 'cyber',      body: 0x3c424e, top: 0x4c5462, trim: 0x242832, glass: 0x22385c, glint: 0x82d0f8, accent: 0xf03878, neon: 0xff3a88, neon2: 0xffc838 },
    { style: 'residential',body: 0xb88668, top: 0xc49476, trim: 0xd4ccc0, glass: 0x2a3a4c, glint: 0x84b8d4, accent: 0xd2443c, neon: 0xffd88a, neon2: 0xff7048 },
    { style: 'residential',body: 0x9aa0a8, top: 0xabaeb6, trim: 0x5a606c, glass: 0x26384a, glint: 0x8ec4dc, accent: 0xc86a42, neon: 0xffe2a0, neon2: 0x48d8f0 },
    { style: 'raffles',    body: 0x8298ae, top: 0x98aec4, trim: 0x4a586a, glass: 0x20547c, glint: 0x9ee4ff, accent: 0x38d8f0, neon: 0x6ce8ff, neon2: 0xffd870 },
    { style: 'raffles',    body: 0xa2a8b2, top: 0xb6bcc6, trim: 0x4a4c56, glass: 0x224c64, glint: 0xa8e0f4, accent: 0xf0bc48, neon: 0xffd870, neon2: 0x48e0ff },
  ];
  const CQ_NEON = [0xe82e3c, 0xf5b82e, 0x28d8f8, 0xf03890, 0xff7828, 0x40e8b8];

  // Helper reutilizable: Skybridge elevado estilo Raffles City entre dos torres (sin colisión baja, solo visual)
  const skybridge = (x1, x2, z, y, width = 4.4, glowCol = 0x38e8ff) => {
    const K = getK();
    const cx = (x1 + x2) / 2, span = Math.abs(x2 - x1), spanW = span * K, Wd = width;
    if (spanW < 4) return;
    // viga cajón inferior + cuerpo acristalado panorámico + cubierta metálica
    decoR(spanW + .6, .65, Wd + .3, 0x262c38, cx, y - 1.15, z, 0, true);
    decoR(spanW + .4, 2.0, Wd, 0x205074, cx, y + .15, z, 0, false);
    decoR(spanW + .45, .42, Wd + .12, 0x8ee4ff, cx, y + .55, z, 0, false);
    decoR(spanW + .7, .48, Wd + .45, 0x4a5464, cx, y + 1.38, z, 0, true);
    decoR(spanW + .8, .22, Wd + .52, 0xd8a83c, cx, y + 1.66, z, 0, false);
    // costillas verticales de acero y costillas luminosas inferiores/interiores de noche
    const nRibs = Math.max(3, Math.floor(spanW / 4.2));
    for (let i = 0; i <= nRibs; i++) {
      const lx = x1 + (x2 - x1) * (i / nRibs);
      decoR(.26, 2.75, Wd + .42, 0x2c3442, lx, y + .12, z, 0, false);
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

  // ==================== 1. GENERADOR VERTICAL DE MEGATORRES DE CHONGQING ====================
  const building = (x, z, w, d, h) => {
    const K = getK(), T = getT();
    pick(BCOL); const h1 = h * rnd(.45, .75);   // preserva el consumo exacto de Math.random global
    const [BX, BZ] = W(x, z);
    const R = rngOf(BX, BZ, h);
    const th = R.pick(CQ_THEMES);
    const W1 = w * K, D1 = d * K;
    const plinthC = shade(th.trim, .72), roofDeckC = shade(th.trim, .58);
    const mullionsC = th.style === 'raffles' ? shade(th.trim, 1.2) : th.style === 'hongyadong' ? th.trim : shade(th.body, .84);

    // Base sólida (pared de wallride: mantener salientes ≤ 0.25 m por debajo de y = 5 m)
    solid(w, h1, d, th.body, x, z);
    decoR(W1 + .9, .03, D1 + .9, 0x444a58, x, .025, z, 0, false);
    decoR(W1 + .24, .62, D1 + .24, plinthC, x, .31, z, 0, false);
    decoR(W1 + .36, .34, D1 + .36, th.style === 'hongyadong' ? th.accent : th.trim, x, 4.25, z, 0, false);

    // Escaparates comerciales a pie de calle (rasantes para wallride suave)
    const shopC = R.pick(CQ_NEON);
    for (const [fx0, fz0, len, ax] of [[0, d / 2, w, 1], [0, -d / 2, w, 1], [w / 2, 0, d, 0], [-w / 2, 0, d, 0]]) {
      const L = len * K; if (L < 5.5) continue;
      const bays = Math.max(1, Math.min(4, Math.floor((L - 1.6) / 5.2)));
      const bayW = (L - 1.8) / bays;
      for (let i = 0; i < bays; i++) {
        const u = ((i + .5) / bays - .5) * (L - 1.8) / K;
        const pW = bayW - .95; if (pW < 1.6) continue;
        const ox1 = ax ? x + u : x + fx0 + Math.sign(fx0) * (.07 / K), oz1 = ax ? z + fz0 + Math.sign(fz0) * (.07 / K) : z + u;
        decoR(ax ? pW : .08, 2.5, ax ? .08 : pW, shade(th.glass, .78), ox1, 1.9, oz1, 0, false);
        const gx1 = ax ? x + u - pW * .22 / K : x + fx0 + Math.sign(fx0) * (.11 / K), gz1 = ax ? z + fz0 + Math.sign(fz0) * (.11 / K) : z + u - pW * .22 / K;
        decoR(ax ? pW * .22 : .04, 1.8, ax ? .04 : pW * .22, th.glint, gx1, 2.05, gz1, 0, false);
        const [LX, LZ] = W(ax ? x + u : x + fx0 + Math.sign(fx0) * (.105 / K), ax ? z + fz0 + Math.sign(fz0) * (.105 / K) : z + u);
        wbBox(ax ? pW * .82 : .05, 1.9, ax ? .05 : pW * .82, th.style === 'hongyadong' ? 0xffc864 : (i % 2 ? 0xffe4a0 : 0xffd288), LX, 1.85, LZ, T.rho);
        const sx1 = ax ? x + u : x + fx0 + Math.sign(fx0) * (.13 / K), sz1 = ax ? z + fz0 + Math.sign(fz0) * (.13 / K) : z + u;
        const facC = th.style === 'hongyadong' ? (i % 2 ? th.accent : 0x7c462e) : (i === 0 ? shopC : th.accent);
        decoR(ax ? pW + .3 : .14, .52, ax ? .14 : pW + .3, facC, sx1, 3.55, sz1, 0, false);
        const cx1 = ax ? x + u : x + fx0 + Math.sign(fx0) * (.17 / K), cz1 = ax ? z + fz0 + Math.sign(fz0) * (.17 / K) : z + u;
        decoR(ax ? pW + .46 : .22, .16, ax ? .22 : pW + .46, th.style === 'hongyadong' ? 0xdcb044 : 0xf2f0ea, cx1, 3.22, cz1, 0, false);
      }
    }

    // Alero tradicional volado Hongyadong con cornisa de madera, teja oscura, puntas curvas y luz dorada + farolillos
    const hongyadongEave = (tx, tz, TW, TD, tw, td, ey, withLanterns = true) => {
      decoR(TW + 1.1, .28, TD + 1.1, th.trim, tx, ey - .2, tz, 0, false);
      decoR(TW + 1.85, .32, TD + 1.85, 0x22222c, tx, ey + .08, tz, 0, true);
      decoR(TW + 1.25, .18, TD + 1.25, 0x302e3a, tx, ey + .28, tz, 0, false);
      wbDecoR(TW + 1.56, .22, TD + 1.56, th.neon, tx, ey - .14, tz, 0);
      const ex = tw / 2 + .88 / K, ez = td / 2 + .88 / K;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        decoR(.62, .26, .62, 0x22222c, tx + sx * ex, ey + .24, tz + sz * ez, 0, false);
        wbDecoR(.42, .18, .42, th.neon, tx + sx * ex, ey + .18, tz + sz * ez, 0);
        if (withLanterns) redLantern(tx + sx * (tw / 2 + .78 / K), ey - .62, tz + sz * (td / 2 + .78 / K), .95);
      }
    };

    const dressTier = (tx, tz, tw, td, yStart, yTop, yBase, tierCol) => {
      const TW = tw * K, TD = td * K, H = yTop - yBase;
      const winH = th.style === 'raffles' ? 1.85 : th.style === 'cyber' ? 1.65 : th.style === 'residential' ? 1.35 : 1.45;
      let floorIdx = 0;
      for (let y = yStart; y < yTop - (yBase === 0 ? 2 : 3); y += 4.5) {
        decoR(TW + .1, winH, TD + .1, th.glass, tx, y, tz, 0, false);
        if (th.style === 'residential' || th.style === 'hongyadong') {
          decoR(TW + .22, .2, TD + .22, th.trim, tx, y - winH / 2 - .1, tz, 0, false);
        }
        if ((floorIdx + (yBase > 0 ? 1 : 0)) % 2 === 0) {
          for (const [fx0, fz0, len, ax] of [[0, td / 2, tw, 1], [0, -td / 2, tw, 1], [tw / 2, 0, td, 0], [-tw / 2, 0, td, 0]]) {
            const L = len * K; if (L < 5) continue;
            const u = (R.rnd(-.32, .32) * (L - 2.4)) / K, gw = Math.min(2.2, L * .18);
            const rx = ax ? tx + u : tx + fx0 + Math.sign(fx0) * (.07 / K), rz = ax ? tz + fz0 + Math.sign(fz0) * (.07 / K) : tz + u;
            decoR(ax ? gw : .05, winH * .72, ax ? .05 : gw, th.glint, rx, y + .08, rz, 0, false);
          }
        }
        litBand(tx, tz, tw, td, y);   // conserva intacta la secuencia global de Math.random
        // Balcones densos con aparatos de A/C en torres residenciales (siempre y >= 8 m)
        if (th.style === 'residential' && y >= 8 && y < yTop - 2.5) {
          const alongX = TW >= TD;
          const span = alongX ? TW : TD;
          const nBal = Math.max(1, Math.min(3, Math.floor((span - 2.2) / 5.4)));
          for (const side of [-1, 1]) {
            for (let b = 0; b < nBal; b++) {
              if ((b + floorIdx) % 2 === 1 && nBal > 1) continue;
              const u = ((b + .5) / nBal - .5) * (span - 2.6) / K;
              const bx = alongX ? tx + u : tx + side * (tw / 2 + .34 / K);
              const bz = alongX ? tz + side * (td / 2 + .34 / K) : tz + u;
              const bw = Math.min(3.1, (span - 2.4) / nBal - .7);
              decoR(alongX ? bw : .66, .22, alongX ? .66 : bw, th.trim, bx, y - .78, bz, 0, false);
              decoR(alongX ? bw : .16, .68, alongX ? .16 : bw, shade(th.trim, .62), alongX ? bx : tx + side * (tw / 2 + .6 / K), y - .38, alongX ? tz + side * (td / 2 + .6 / K) : bz, 0, false);
              // pequeño aparato de aire acondicionado junto al balcón
              const acx = alongX ? bx + (bw * .32) / K : tx + side * (tw / 2 + .36 / K);
              const acz = alongX ? tz + side * (td / 2 + .36 / K) : bz + (bw * .32) / K;
              decoR(.48, .44, .48, 0xd4d8e0, acx, y - .36, acz, 0, false);
              if (R.next() < .45) wbDecoR(alongX ? bw * .65 : .08, 1.0, alongX ? .08 : bw * .65, th.neon, alongX ? bx : tx + side * (tw / 2 + .1 / K), y, alongX ? tz + side * (td / 2 + .1 / K) : bz, 0);
            }
          }
        }
        // Jaulas técnicas de A/C y luces de servicio en megabloques cyber (y >= 8.5 m)
        if (th.style === 'cyber' && y >= 8.5 && floorIdx % 2 === 1) {
          const alongX = TW >= TD;
          for (const side of [-1, 1]) {
            const cx = alongX ? tx + (R.next() < .5 ? 1 : -1) * (tw * .26) : tx + side * (tw / 2 + .32 / K);
            const cz = alongX ? tz + side * (td / 2 + .32 / K) : tz + (R.next() < .5 ? 1 : -1) * (td * .26);
            decoR(alongX ? 1.8 : .56, 1.05, alongX ? .56 : 1.8, 0x202430, cx, y - .2, cz, 0, false);
            wbDecoR(alongX ? .28 : .6, .24, alongX ? .6 : .28, th.neon2, cx, y + .12, cz, 0);
          }
        }
        floorIdx++;
      }

      // Columnas de esquina, pilastras y elementos verticales distintivos (siempre arriba de y = 4.4 m)
      const colY0 = yBase === 0 ? 4.4 : yBase, colH = yTop - colY0;
      if (colH > 3) {
        const cw = th.style === 'cyber' ? .82 : .65;
        const cOffX = tw / 2 - (cw * .28) / K, cOffZ = td / 2 - (cw * .28) / K;
        const colC = th.style === 'hongyadong' ? th.accent : th.style === 'cyber' ? th.trim : th.style === 'residential' ? th.trim : tierCol;
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          decoR(cw, colH, cw, colC, tx + sx * cOffX, colY0 + colH / 2, tz + sz * cOffZ, 0, false);
          // Megacolumnas cyber con tira LED vertical
          if (th.style === 'cyber' && colH > 7) {
            const lx = tx + sx * (tw / 2 + .14 / K), lz = tz + sz * (td / 2 + .14 / K);
            wbDecoR(.2, colH - 1.2, .2, th.neon, lx, colY0 + colH / 2, lz, 0);
          }
          // Aletas luminosas verticales estilo Raffles City
          if (th.style === 'raffles' && colH > 6) {
            const extra = yBase > 0 ? 3.2 : .5;
            const finH = colH + extra, finY = colY0 + finH / 2;
            const fx1 = tx + sx * (tw / 2 + .18 / K), fz1 = tz + sz * (td / 2 + .18 / K);
            decoR(.34, finH, .34, 0xd4dce6, fx1, finY, fz1, 0, false);
            wbDecoR(.24, finH - .6, .24, th.neon, tx + sx * (tw / 2 + .26 / K), finY, tz + sz * (td / 2 + .26 / K), 0);
          }
        }
        const step = th.style === 'cyber' ? 4.0 : th.style === 'raffles' ? 4.6 : 5.2;
        for (const [fx0, fz0, len, ax] of [[0, td / 2, tw, 1], [0, -td / 2, tw, 1], [tw / 2, 0, td, 0], [-tw / 2, 0, td, 0]]) {
          const L = len * K, n = Math.floor((L - 2.4) / step);
          for (let i = 1; i <= n; i++) {
            const u = (i / (n + 1) - .5) * (L - 1.6) / K;
            const mx = ax ? tx + u : tx + fx0 + Math.sign(fx0) * (.06 / K), mz = ax ? tz + fz0 + Math.sign(fz0) * (.06 / K) : tz + u;
            decoR(ax ? .34 : .26, colH, ax ? .26 : .34, mullionsC, mx, colY0 + colH / 2, mz, 0, false);
          }
        }
      }

      // Aleros escalonados Hongyadong (siempre en y = 8, 14, 20 m... por encima del wallride)
      if (th.style === 'hongyadong') {
        const eaveLevels = yBase === 0 ? [8.2, 14.4, 20.6, 26.8] : [yBase + 6.5, yBase + 13.0];
        for (const ey of eaveLevels) {
          if (ey < yTop - 1.8) hongyadongEave(tx, tz, TW, TD, tw, td, ey, ey < 15);
        }
        hongyadongEave(tx, tz, TW, TD, tw, td, yTop - .22, true);
      } else {
        decoR(TW + .42, .44, TD + .42, th.trim, tx, yTop - .22, tz, 0, false);
      }

      // Corona de neón dual en megabloques cyber y bandas luminosas en Raffles
      if (th.style === 'cyber' && H > 8) {
        decoR(TW + .52, .68, TD + .52, 0x1e222e, tx, yTop - .58, tz, 0, false);
        wbDecoR(TW + .62, .24, TD + .62, th.neon, tx, yTop - .36, tz, 0);
        wbDecoR(TW + .6, .2, TD + .6, th.neon2, tx, yTop - .82, tz, 0);
      } else if (th.style === 'raffles' && H > 10) {
        decoR(TW + .46, .36, TD + .46, 0xc8d2de, tx, yTop - .72, tz, 0, false);
        wbDecoR(TW + .52, .22, TD + .52, th.neon2, tx, yTop - .2, tz, 0);
      }

      // Pretil y cubierta de cada cuerpo
      if (TW > 3 && TD > 3) {
        const pw = .48, ph = .68;
        decoR(TW - .6, .08, TD - .6, roofDeckC, tx, yTop + .04, tz, 0, false);
        for (const s of [-1, 1]) {
          decoR(TW, ph, pw, th.trim, tx, yTop + ph / 2, tz + s * (td / 2 - pw / 2 / K), 0, false);
          decoR(pw, ph, TD - pw * 2, th.trim, tx + s * (tw / 2 - pw / 2 / K), yTop + ph / 2, tz, 0, false);
        }
      }
    };

    dressTier(x, z, w, d, 5, h1, 0, th.body);

    // Carteles verticales de neón Chongqing multicapa (1 o 2 caras, siempre por encima de y = 8.2 m)
    if (h1 > 13.5 && (th.style === 'cyber' || th.style === 'hongyadong' || R.next() < .72)) {
      const nSigns = h1 > 21 && R.next() < .58 ? 2 : 1;
      const alongX0 = W1 >= D1;
      for (let si = 0; si < nSigns; si++) {
        const alongX = si === 0 ? alongX0 : !alongX0;
        const sh = Math.min(12.5, h1 - 9.0);
        if (sh < 4.2) continue;
        const sy = 8.4 + sh / 2;
        const side = (si === 0 ? (R.next() < .5 ? 1 : -1) : (R.next() < .5 ? -1 : 1));
        const offFrac = (R.next() < .5 ? 1 : -1) * .26;
        const sx = alongX ? x + side * (w / 2 + .72 / K) : x + offFrac * w;
        const sz = alongX ? z + offFrac * d : z + side * (d / 2 + .72 / K);
        const bx = alongX ? x + side * (w / 2 + .34 / K) : sx, bz = alongX ? sz : z + side * (d / 2 + .34 / K);
        const sc = th.style === 'hongyadong' ? R.pick([0xe82e3c, 0xf5b82e, 0xff5a2c]) : R.pick(CQ_NEON);
        const sc2 = R.pick(CQ_NEON);
        // soportes metálicos
        for (const dy of [-sh * .34, 0, sh * .34]) decoR(alongX ? .72 : .18, .18, alongX ? .18 : .72, 0x262836, bx, sy + dy, bz, 0, false);
        // caja principal + borde neón + caracteres estilizados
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
        // marco neón superior/inferior en color de contraste
        for (const dy of [-sh / 2 - .12, sh / 2 + .12]) wbBox(alongX ? 1.04 : .44, .22, alongX ? .44 : 1.04, sc2, SX, sy + dy, SZ, T.rho);
      }
    }

    // Segundo cuerpo retranqueado (exacto consumo de Math.random global)
    const w2 = w * rnd(.55, .85), d2 = d * rnd(.55, .85), ox = (w - w2) / 2 * rnd(-1, 1), oz = (d - d2) / 2 * rnd(-1, 1);
    pick(BCOL);
    solid(w2, h - h1, d2, th.top, x + ox, z + oz, h1);
    dressTier(x + ox, z + oz, w2, d2, h1 + 3, h, h1, th.top);

    // Valla luminosa horizontal en la terraza intermedia (retranqueo de h1 + 2 m)
    if (h1 > 15 && W1 > 8.5 && D1 > 8.5 && R.next() < .6) {
      const alongX = W1 >= D1;
      const side = (alongX ? (oz >= 0 ? -1 : 1) : (ox >= 0 ? -1 : 1));
      const bw = Math.min(alongX ? W1 * .62 : D1 * .62, 9.5), bh = 2.4;
      const bx = alongX ? x : x + side * (w / 2 - .65 / K);
      const bz = alongX ? z + side * (d / 2 - .65 / K) : z;
      const bc = R.pick(CQ_NEON);
      for (const s of [-.35, .35]) {
        const lx = alongX ? bx + s * bw / K : bx, lz = alongX ? bz : bz + s * bw / K;
        decoR(.22, 1.5, .22, 0x262a36, lx, h1 + .75, lz, 0, false);
      }
      decoR(alongX ? bw : .34, bh, alongX ? .34 : bw, INK, bx, h1 + 2.1, bz, 0, true);
      decoR(alongX ? bw - .3 : .38, bh - .3, alongX ? .38 : bw - .3, bc, bx, h1 + 2.1, bz, 0, false);
      wbDecoR(alongX ? bw - .2 : .42, bh - .2, alongX ? .42 : bw - .2, bc, bx, h1 + 2.1, bz, 0);
      for (let g = -2; g <= 2; g++) {
        const gx = alongX ? bx + g * (bw * .16) / K : bx, gz = alongX ? bz : bz + g * (bw * .16) / K;
        decoR(alongX ? .72 : .42, 1.15, alongX ? .42 : .72, 0xf8f6ee, gx, h1 + 2.1, gz, 0, false);
      }
    }

    // Remates de azotea característicos de cada estilo Chongqing
    const W2 = w2 * K, D2 = d2 * K, rx = x + ox, rz = z + oz;
    const roofType = R.next();
    if (th.style === 'hongyadong') {
      // Corona pagoda escalonada Hongyadong con pabellón lacado rojo y cumbrera iluminada en oro
      const pw = Math.max(3.6, W2 * .74), pd = Math.max(3.6, D2 * .74), ph = 2.6;
      decoR(pw, ph, pd, th.accent, rx, h + ph / 2, rz, 0, true);
      decoR(pw + .12, 1.1, pd + .12, 0x222634, rx, h + ph * .52, rz, 0, false);
      wbDecoR(pw + .18, .95, pd + .18, 0xffcc62, rx, h + ph * .52, rz, 0);
      // 1er tejado pagoda + 2º tejado cumbrera
      decoR(W2 + 1.8, .38, D2 + 1.8, 0x22222c, rx, h + ph + .12, rz, 0, true);
      wbDecoR(W2 + 1.55, .24, D2 + 1.55, th.neon, rx, h + ph - .06, rz, 0);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        decoR(.68, .3, .68, 0x22222c, rx + sx * (w2 / 2 + .88 / K), h + ph + .32, rz + sz * (d2 / 2 + .88 / K), 0, false);
        wbDecoR(.42, .2, .42, th.neon, rx + sx * (w2 / 2 + .88 / K), h + ph + .24, rz + sz * (d2 / 2 + .88 / K), 0);
      }
      decoR(pw * .84, .7, pd * .84, 0x282834, rx, h + ph + .65, rz, 0, true);
      decoR(pw * .5, .55, pd * .5, 0x22222c, rx, h + ph + 1.25, rz, 0, true);
      wbDecoR(pw * .54, .24, pd * .54, 0xffd458, rx, h + ph + 1.55, rz, 0);
      decoR(.36, 2.4, .36, 0xdcb044, rx, h + ph + 2.6, rz, 0, false);
      if (h > 36) { const [AX, AZ] = W(rx, rz); fx.beacons.push([AX, h + ph + 3.9, AZ]); }
    } else if (th.style === 'raffles') {
      // Helipuerto futurista iluminado o corona vela con aguja luminosa + baliza aérea
      if (roofType < .5 && W2 >= 7.8 && D2 >= 7.8) {
        decoR(6.4, .16, 6.4, 0x303846, rx, h + .1, rz, 0, false);
        decoR(5.5, .18, 5.5, 0x424c5c, rx, h + .12, rz, 0, false);
        for (const s of [-1, 1]) decoR(.52, .2, 3.2, 0xf4f4ec, rx + s * (1.1 / K), h + .16, rz, 0, false);
        decoR(2.2, .2, .52, 0xf4f4ec, rx, h + .16, rz, 0, false);
        wbDecoR(6.2, .12, .24, th.neon, rx, h + .22, rz + 2.9 / K, 0);
        wbDecoR(6.2, .12, .24, th.neon, rx, h + .22, rz - 2.9 / K, 0);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) decoR(.34, .26, .34, 0xff5a3a, rx + sx * (2.8 / K), h + .22, rz + sz * (2.8 / K), 0, false, true);
      } else {
        // Corona vela escalonada de vidrio y titanio + aguja luminosa
        const cw = W2 * .7, cd = D2 * .7;
        decoR(cw, 2.6, cd, 0x26547a, rx, h + 1.3, rz, 0, true);
        wbDecoR(cw + .14, 1.9, cd + .14, th.neon, rx, h + 1.3, rz, 0);
        decoR(cw * .56, 2.1, cd * .56, 0x8ea4b8, rx, h + 3.55, rz, 0, true);
        const ah = R.rnd(6.5, 11.5);
        decoR(.36, ah, .36, 0xd4dce6, rx, h + 4.6 + ah / 2, rz, 0, false);
        wbDecoR(.24, ah * .85, .24, th.neon, rx, h + 4.6 + ah / 2, rz, 0);
        const [AX, AZ] = W(rx, rz);
        fx.beacons.push([AX, h + 4.8 + ah, AZ]);
      }
    } else if (roofType < .26 && W2 >= 8.5 && D2 >= 8.5) {
      // Helipuerto estándar en torres anchas
      decoR(6.2, .14, 6.2, 0x3c404c, rx, h + .1, rz, 0, false);
      decoR(5.4, .16, 5.4, 0x4e5462, rx, h + .12, rz, 0, false);
      for (const s of [-1, 1]) decoR(.55, .18, 3.2, 0xf4f4ec, rx + s * (1.1 / K), h + .15, rz, 0, false);
      decoR(2.2, .18, .55, 0xf4f4ec, rx, h + .15, rz, 0, false);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) decoR(.32, .24, .32, 0xff5a3a, rx + sx * (2.6 / K), h + .2, rz + sz * (2.6 / K), 0, false, true);
    } else {
      // Azotea técnica (cyber con gran corona luminosa / residencial con depósito de agua y antenas parabólicas)
      const pw = Math.min(W2 * .48, 6.2), pd = Math.min(D2 * .42, 5.4), ph = R.rnd(2.2, 3.6);
      const px = rx + w2 * .14, pz = rz - d2 * .1;
      decoR(pw, ph, pd, shade(th.trim, .92), px, h + ph / 2, pz, 0, true);
      decoR(pw + .24, .25, pd + .24, shade(th.trim, .72), px, h + ph + .1, pz, 0, false);
      decoR(pw + .08, ph * .42, pd * .5, 0x2e323c, px, h + ph * .55, pz, 0, false);
      if (th.style === 'cyber') {
        wbDecoR(pw + .18, .28, pd + .18, th.neon, px, h + ph + .05, pz, 0);
      }
      const ax2 = rx - w2 * .2, az2 = rz + d2 * .18;
      if (W2 > 5.5 && D2 > 5.5 && (th.style === 'residential' || roofType < .66)) {
        const wtC = R.next() < .55 ? 0x9a6c48 : 0x7a8490;
        for (const sx of [-.65, .65]) for (const sz of [-.65, .65]) decoR(.2, 2.2, .2, 0x3a3a46, ax2 + sx / K, h + 1.1, az2 + sz / K, 0, false);
        decoR(2.1, 2.4, 2.1, wtC, ax2, h + 3.4, az2, 0, true);
        for (const dy of [2.7, 3.4, 4.1]) decoR(2.18, .12, 2.18, 0x2a2a36, ax2, h + dy, az2, 0, false);
        decoR(2.4, .45, 2.4, 0x4a4e5a, ax2, h + 4.8, az2, 0, false);
        decoR(1.3, .55, 1.3, 0x4a4e5a, ax2, h + 5.25, az2, 0, false);
        // Antena parabólica residencial junto al depósito
        if (th.style === 'residential') {
          const sx2 = rx - w2 * .16, sz2 = rz - d2 * .2;
          decoR(.24, 1.5, .24, 0x565c68, sx2, h + .75, sz2, 0, false);
          decoR(1.5, 1.2, .26, 0xe8ecf0, sx2, h + 1.75, sz2, .55, false);
        }
      } else if (W2 > 4.5 && D2 > 4.5) {
        for (const k of [-.9, .9]) {
          decoR(1.35, 1.05, 1.6, 0xc4c8d0, ax2 + k / K, h + .55, az2, 0, true);
          decoR(.9, .14, .9, 0x2a2e38, ax2 + k / K, h + 1.12, az2, 0, false);
        }
      }
      if (h > 35) {
        const ah = R.rnd(5.5, 11);
        decoR(.34, ah * .55, .34, 0x6a7080, px, h + ph + ah * .275, pz, 0, false);
        decoR(.16, ah * .55, .16, 0x8a90a0, px, h + ph + ah * .75, pz, 0, false);
        decoR(2.2, .14, .14, 0x6a7080, px, h + ph + ah * .55, pz, 0, false);
        decoR(.3, .22, .3, 0x3a2028, px, h + ph + ah + .05, pz, 0, false);
        const [AX, AZ] = W(px, pz);
        fx.beacons.push([AX, h + ph + ah + .32, AZ]);
      }
    }

    // Pantallas gigantes en directo estilo Jiefangbei / Shibuya (hasta 6 bien repartidas por Chongqing)
    if (h1 >= 16 && fx.screens.length < 6 && Math.hypot(BX, BZ) > 72 && Math.hypot(BX, BZ) < 245 && !fx.screens.some(sc => Math.hypot(sc.x - BX, sc.z - BZ) < 110)) {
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
        }
      }
    }
  };

  // ==================== 2. PIEZAS DE CHONGQING (SKYBRIDGES, MERCADO NOCTURNO, ESCALINATAS, GRÚA) ====================
  const C = {
    choque: { t: 'S', f() {
      building(-23, -2, 14, 52, rnd(30, 70)); building(24, 3, 12, 50, rnd(30, 70));
      ramp(0, -26, 0, 8, 10, 3.4); crates(-6, 4, 3); crates(6, 10, 3); crates(0, 18, 2);
      tree(-10, 14); tree(10, 24); lamp(-4, 27); lamp(9, 1);
      // Skybridge iluminado estilo Raffles City cruzando entre ambas torres + farolillos rojos
      skybridge(-16, 18, 6, 16.5, 4.6, 0x38e8ff);
      lanternLine(-16, -12, 18, -12, 11.8, 1.3, 6);
      lanternLine(-16, 20, 18, 20, 12.0, 1.35, 6);
    } },
    pasillo: { t: 'S', f() {
      building(-20, -4, 10, 46, rnd(30, 75)); building(21, 4, 10, 44, rnd(30, 75));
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
      building(-25, 16, 12, 28, rnd(25, 60)); building(25, -14, 12, 28, rnd(25, 60));
      // Pasarela aérea luminosa y pórtico neón cruzando la ese
      skybridge(-19, 19, 1, 13.8, 3.6, 0xffbe42);
      lanternLine(-19, -8, 19, -8, 11.2, 1.3, 6);
      tree(-14, 20); tree(14, -20);
    } },
    subida: { t: 'S', f() {
      building(-24, -4, 14, 44, rnd(30, 60)); ramp(0, -28, 0, 5, 6, 1.2);
      const [ex, ez] = Wr(12, 40), Hr = railNear(ring, ex, ez).h;
      const r = rail([[0, -16, 1.3], [0, 28, Hr - 3], ...arc(12, 28, 12, Math.PI, Math.PI / 2, Hr - 3, Hr, 8).slice(1)], true, true);
      r.link = ring; r.lift = 24;
      for (const z of [-2, 12, 24]) {
        const h = 1.3 + (z + 16) / 44 * (Hr - 4.3) - .5, [X, Z] = Wr(0, z);
        boxes.push({ x: X, z: Z, hw: .35, hd: .35, h, floor: false });
        B.box(.7, h, .7, 0x383e4c, X, h / 2, Z);
        B.box(1.6, .4, 1.6, 0xf2c230, X, h, Z, 0, false);
        wbBox(.82, .26, .82, 0x38e8ff, X, Math.max(2, h - 1.2), Z, 0);
      }
      lamp(10, -10); lamp(10, 10);
    } },
    dobla: { t: 'S', f() { anchors.push({ type: 'bend', ...getT() }); } },
    giratoria: { t: 'S', f() {
      const [x, z] = W(-18, 2); anchors.push({ type: 'spin', x, z });
      boxes.push({ x, z, hw: 5.2, hd: 5.2, h: 46, floor: true }, { x, z, hw: 11.5, hd: 11.5, h: 0, floor: false });
      ramp(4, -24, 0, 6, 6, 1.4); lamp(16, 12); lamp(16, -12);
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
      building(-22, 22, 18, 18, rnd(30, 60));
      // Paneles pixel-neón arcade en las caras interiores de la torre de esquina (y >= 8 m)
      for (let k = 0; k < 5; k++) {
        const col = k % 2 ? 0xff3890 : 0x38e8ff;
        decoR(1.6, 1.6, .28, col, -28 + k * 3.1, 9.2 + (k % 2) * 1.8, 12.75, 0, false);
        wbDecoR(1.5, 1.5, .34, col, -28 + k * 3.1, 9.2 + (k % 2) * 1.8, 12.72, 0);
        decoR(.28, 1.6, 1.6, col, -12.75, 9.2 + ((k + 1) % 2) * 1.8, 16 + k * 3.1, 0, false);
        wbDecoR(.34, 1.5, 1.5, col, -12.72, 9.2 + ((k + 1) % 2) * 1.8, 16 + k * 3.1, 0);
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
    } },
    escaleras: { t: 'S', f() {
      platform(0, 4, 30, 16, 2.4); ramp(0, -14, 0, 9, 10, 2.4, 0, GR, false);
      ramp(0, 24, Math.PI, 16, 12, 2.4, 0, [0xb8bac4, 0x8e929e], false);
      for (const x of [-7, 7]) rail([[x, 11, 3.4], [x, 24, 1.1]]);
      for (const x of [-14.2, 14.2]) rail([[x, -3, 3.3], [x, 11, 3.3]]);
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
      building(-27, 2, 8, 44, rnd(30, 60)); building(27, -2, 8, 44, rnd(30, 60));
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
      rail(arc(17, -17, 7, 0, TAU, 1, 1, 28)); rail(corner(40));
      building(-22, 22, 18, 18, rnd(40, 75));
      lanternLine(-13, 13, 24, -10, 11.4, 1.4, 6);
      tree(-6, 4); tree(4, 14); lamp(26, 12); lamp(-14, -14);
    } },
    mercado: { t: 'T', f() {
      const K = getK();
      const Pt = (d, r = 32) => { const a = d * Math.PI / 180; return [32 - r * Math.cos(a), -32 + r * Math.sin(a)]; };
      const AW = [0xc82e38, 0xdca432, 0xd83a4a, 0xe87a28];
      { const [x, z] = Pt(6); ramp(x, z, 6 * Math.PI / 180, 7, 8, 2.4, 0, GR, false); }
      // Plataformas de mercado nocturno Hongyadong con molduras carmesí y brillo dorado
      [30, 62].forEach((d, k) => {
        const [x, z] = Pt(d); platform(x, z, 9, 9, 2.4);
        deco(9.35, .5, 9.35, AW[k], x, 1.9, z, 0, false);
        for (const s of [-3, 0, 3]) deco(1.4, .54, 9.42, 0xf8e2a8, x + s, 1.9, z, 0, false);
        wbDeco(9.45, .22, 9.45, 0xffbe42, x, 2.12, z, 0);
      });
      rail(arc(32, -32, 32, Math.PI - 36 * Math.PI / 180, Math.PI - 56 * Math.PI / 180, 3.3, 3.3, 8));
      { const [x, z] = Pt(68); ramp(x, z, 68 * Math.PI / 180, 7, 4, 1.2, 2.4); }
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
      building(-22, 22, 18, 18, rnd(30, 60));
      lanternLine(-14, 14, 16, -24, 10.6, 1.4, 7, false);
      lanternLine(-14, 20, 24, -14, 10.2, 1.3, 6, false);
      lanternLine(-12, 8, 22, -20, 9.8, 1.25, 6, false);
      { const [PX, PZ] = W(4, 4); fx.plazas.push([PX, PZ]); }
      drums(26, -24);
    } },
    esquina: { t: 'T', f() {
      building(-21, 21, 22, 22, rnd(45, 85)); building(25, -25, 14, 14, rnd(20, 40));
      ramp(-2, -22, -.3, 7, 8, 2.6); rail(corner(26)); lamp(-4, 2);
      // Pasarela aérea diagonal / arco neón de esquina y guirnalda de farolillos entre las 2 torres
      const K = getK();
      const spanDiag = 42 * K;
      decoR(spanDiag, 1.5, 3.4, 0x204e72, 4, 14.5, -4, Math.PI / 4, true);
      decoR(spanDiag + .4, .42, 3.8, 0x262c38, 4, 13.6, -4, Math.PI / 4, false);
      decoR(spanDiag + .4, .38, 3.8, 0xd8323c, 4, 15.4, -4, Math.PI / 4, false);
      wbDecoR(spanDiag - .6, .26, 3.9, 0x38e8ff, 4, 13.5, -4, Math.PI / 4);
      wbDecoR(spanDiag - 1.2, .9, 3.55, 0xffe088, 4, 14.5, -4, Math.PI / 4);
      lanternLine(-10, 10, 18, -18, 11.2, 1.5, 6);
    } },
    plaza: { t: 'T', f() {
      platform(-14, 2, 12, 20, 2.4); ramp(-14, -16, 0, 8, 8, 2.4, 0, GR, false);
      rail([[-8.6, -6, 3.4], [-8.6, 10, 3.4], [-4, 20, 1.2]]);
      // Balaustradas rojas/doradas y luces rasantes en la terraza escalonada de la plaza
      deco(12.2, .26, .4, 0xc82e38, -14, 2.55, 12, 0, false);
      wbDeco(12.3, .18, 20.3, 0xffbe42, -14, 2.3, 2, 0);
      building(-28.5, 4, 6, 30, rnd(25, 60)); building(4, 26.5, 40, 9, rnd(25, 60));
      // Arco monumental Chongqing rojo y dorado enmarcando la plaza abierta + farolillos
      neonArch(10, 8, 13, 8.6, Math.PI / 4, 0xe82e3c, 0xffbe42);
      lanternLine(-24, 4, 4, 21, 11.6, 1.4, 6);
      for (const [bx, bz] of [[2, -6], [14, -10], [18, 14]]) {
        decoR(.42, .65, .42, 0x2e3442, bx, .32, bz, 0, false);
        wbDecoR(.48, .28, .48, 0xffc450, bx, .52, bz, 0);
      }
      ramp(0, -24, 0, 8, 9, 2.8);
      tree(4, 6); tree(12, -4); tree(-2, 14); lamp(-4, -6); lamp(16, 8);
      const [PX, PZ] = W(6, 4); fx.plazas.push([PX, PZ]);
    } },
  };

  // ==================== 3. SUELO DE PLAZAS DE GRANITO CHONGQING ====================
  function floorCentro(cx, cz, cols) {
    const S = IN * 2;
    // Bordillo oscuro de granito pizarra Chongqing (siempre limpio por debajo de shadow() en y=0.026)
    B.box(S + 1.2, .024, S + 1.2, 0x4c5260, cx, .012, cz, 0, false);
    // Acera perimetral de piedra clara cálida
    B.box(S, .028, S, 0xcac6bc, cx, .014, cz, 0, false);
    // Losa principal de plaza urbana en piedra templada
    B.box(S - 5.2, .032, S - 5.2, shade(cols[0], .92), cx, .016, cz, 0, false);
    // Juntas de dilatación sutiles en granito pizarra
    for (const p of [-13, 0, 13]) {
      B.box(S - 6, .035, .24, 0x8c92a2, cx, .0175, cz + p, 0, false);
      B.box(.24, .035, S - 6, 0x8c92a2, cx + p, .0175, cz, 0, false);
    }
    // Detalles de piedra cálida en las 4 esquinas de la manzana
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      B.box(4.2, .036, 4.2, 0xb8a894, cx + sx * 21.2, .018, cz + sz * 21.2, 0, false);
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
          if (laneNear(mx, mz, 5.5) || footBusy(mx, mz, ry, 2.8, 4.4, .9)) continue;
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
      if (laneNear(bx, bz, 5.1) || footBusy(bx, bz, ry, 1.5, 3.6, .85)) continue;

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
  }

  return { building, C, floorCentro, buildMonorailStations, buildChongqingUnified };
}
