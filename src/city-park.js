// Drift Flip · PARQUE: Gran Parque Central unificado y Skatepark Olímpico.
export function createPark(ctx) {
  const {
    B, BR, WB, boxes, rails, list, fx,
    setT, getK, setK, W, WY,
    solid, decoR, deco, shadow, ramp, qp, rail, arc, platform, brk, cone,
    GR, IN, TAU, clamp, rngOf, shade, createRng, footBusy,
  } = ctx;

  // Paleta Gran Parque Central + Skatepark Olímpico
  const COL = {
    meadowBase: 0x4fa04c,
    meadowSun: 0x62b658,
    meadowLush: 0x58ad52,
    meadowDeep: 0x3f8c42,
    sand: 0xd6cfc2,
    sandLt: 0xe3ddd1,
    sandDk: 0xbfb7a8,
    track: 0xd4c4ae,
    stone: 0xc8c0b2,
    stoneCap: 0xded8cc,
    stoneDk: 0x9c9588,
    conc: 0xc4c6ce,
    concJoint: 0x9ba0ac,
    teal: 0x22a898,
    coral: 0xe8624a,
    gold: 0xf0be32,
    navy: 0x264466,
    steel: 0x383e4c,
    steelLt: 0x565e70,
    coping: 0xdce2ec,
    wood: 0x9a6b42,
    woodDk: 0x6e492a,
    woodLt: 0xb88454,
    iron: 0x282c38,
    pondDeep: 0x1c6a78,
    pondMid: 0x2a8896,
    lily: 0x3ea04a,
    lilyLt: 0x54bc5e,
    lotus: 0xff8ab4,
  };
  const FLOWERS = [0xff6b8a, 0xffe066, 0x72d4ff, 0xff9854, 0xf8f4ec, 0xc882ff];
  const SAKURA = [0xea90b4, 0xf8b8d0, 0xd8769c, 0xffd0e2];
  const GREEN_TREES = [
    [0x3c8c42, 0x54ab4c, 0x70c65e],
    [0x469640, 0x60b44e, 0x7cce64],
    [0x367e46, 0x4c9e52, 0x66ba64],
  ];

  // ---------- helpers locales para piezas del skatepark (sin tocar Math.random) ----------
  const wbLocal = (w, h, d, col, lx, y, lz, ry = 0) => {
    const [X, Z] = W(lx, lz);
    WB.box(w, h, d, col, X, y, Z, WY(ry), false, true);
  };

  // Jardinera arquitectónica de hormigón y listones de madera (sobre suelo o plataforma)
  const skatePlanter = (lx, lz, w, d, y0 = 0, accent = COL.teal, makeSolid = false) => {
    const [X, Z] = W(lx, lz), R = rngOf(X, Z, w * 7 + y0);
    const h = .72;
    if (makeSolid) solid(w, h, d, COL.stone, lx, lz, y0, true, false);
    else deco(w, h, d, COL.stone, lx, y0 + h / 2, lz, 0, true);
    deco(w + .16, .14, d + .16, COL.stoneCap, lx, y0 + h + .04, lz, 0, false);
    deco(w + .12, .22, d + .12, COL.wood, lx, y0 + h * .48, lz, 0, false);
    deco(w + .16, .1, d + .16, accent, lx, y0 + .12, lz, 0, false);
    deco(w - .5, .14, d - .5, 0x543c2a, lx, y0 + h + .06, lz, 0, false);
    // arbustos frondosos y flores dentro de la jardinera
    const nx = Math.max(1, Math.round(w / 2.2)), nz = Math.max(1, Math.round(d / 2.2));
    for (let ix = 0; ix < nx; ix++) for (let iz = 0; iz < nz; iz++) {
      const fx = lx + (ix - (nx - 1) / 2) * (w * .62 / nx) + R.rnd(-.22, .22);
      const fz = lz + (iz - (nz - 1) / 2) * (d * .62 / nz) + R.rnd(-.22, .22);
      const bw = R.rnd(1.05, 1.55), bh = R.rnd(.75, 1.15);
      const gc = R.pick([0x429648, 0x56b050, 0x3b8644]);
      decoR(bw, bh, bw, gc, fx, y0 + h + bh * .48, fz, R.rnd(0, 1.5), true);
      decoR(bw * .65, bh * .6, bw * .65, shade(gc, 1.16), fx + R.rnd(-.15, .15), y0 + h + bh * .9, fz + R.rnd(-.15, .15), R.rnd(0, 1.5), false);
      const fc = R.pick(FLOWERS);
      for (let k = 0; k < 2; k++) decoR(.24, .22, .24, fc, fx + R.rnd(-.4, .4), y0 + h + bh + .12, fz + R.rnd(-.4, .4), 0, false);
    }
  };

  // Banco de listones de madera y hormigón del skatepark
  const skateBench = (lx, lz, ry = 0, len = 4.2) => {
    const k = getK(), cs = Math.cos(ry), sn = Math.sin(ry);
    const pt = (u, v) => [lx + (u * cs + v * sn) / k, lz + (-u * sn + v * cs) / k];
    shadow(1.5, len + .6, lx, lz, ry);
    decoR(1.1, .16, len, COL.wood, lx, .54, lz, ry, true);
    const [bx, bz] = pt(-.48, 0);
    decoR(.14, .48, len - .2, COL.woodDk, bx, .84, bz, ry, false);
    for (const s of [-len * .36, len * .36]) {
      const [px, pz] = pt(0, s);
      decoR(1.0, .48, .38, COL.stoneDk, px, .24, pz, ry, true);
      decoR(1.16, .26, .12, COL.iron, px, .64, pz, ry, false);
    }
  };

  // Hubba / bordillo colorido de skatepark con coping metálico
  const skateHubba = (lx, lz, w, h, d, accent = COL.coral, makeSolid = true) => {
    if (makeSolid) solid(w, h, d, COL.conc, lx, lz, 0, true, true);
    else deco(w, h, d, COL.conc, lx, h / 2, lz, 0, true);
    const k = getK();
    decoR(w * k + .12, .18, d * k + .12, accent, lx, h - .24, lz, 0, false);
    decoR(w * k + .18, .12, d * k + .18, COL.coping, lx, h + .03, lz, 0, false, true);
    decoR(w * k + .16, .16, d * k + .16, COL.stoneDk, lx, .08, lz, 0, false);
  };

  // Farola clásica de globo cálido en coordenadas locales de pieza (sin consumir Math.random)
  const localGlobeLamp = (lx, lz, H = 4.8) => {
    shadow(1.1, 1.1, lx, lz);
    decoR(.64, .52, .64, COL.iron, lx, .26, lz, 0, true);
    decoR(.42, .45, .42, COL.steel, lx, .68, lz, 0, false);
    decoR(.22, H - .8, .22, COL.iron, lx, .8 + (H - .8) / 2, lz, 0, true);
    decoR(.52, .18, .52, COL.steelLt, lx, H + .02, lz, 0, false);
    decoR(.66, .66, .66, 0xfff0c4, lx, H + .42, lz, 0, true, false);
    decoR(.56, .14, .56, COL.iron, lx, H + .8, lz, 0, false);
    wbLocal(.74, .74, .74, 0xffe494, lx, H + .42, lz, 0);
  };

  // Torre de focos LED de estadio olímpico de skatepark (en coordenadas locales)
  const stadiumFloodPole = (lx, lz, H = 16.5, aimRy = 0, addVolumetric = false) => {
    const k = getK();
    solid(.72 / k, H, .72 / k, COL.steel, lx, lz, 0, true, false);
    decoR(1.35, 1.1, 1.35, COL.stoneDk, lx, .55, lz, 0, true);
    decoR(1.15, .28, 1.15, COL.gold, lx, 1.2, lz, 0, false);
    decoR(.9, 1.4, .9, COL.steelLt, lx, H * .55, lz, 0, false);
    // parrilla superior de focos LED
    decoR(4.2, 1.15, .85, COL.iron, lx, H + .55, lz, aimRy, true);
    decoR(4.35, .22, .95, COL.teal, lx, H + 1.2, lz, aimRy, false);
    const sn = Math.sin(aimRy), cs = Math.cos(aimRy);
    const bx = lx + sn * .48 / k, bz = lz + cs * .48 / k;
    decoR(3.7, .72, .22, 0xf8fcff, bx, H + .55, bz, aimRy, false, true);
    wbLocal(3.85, .88, .3, 0xfff4d0, bx, H + .55, bz, aimRy);
    if (addVolumetric) {
      const [FX, FZ] = W(bx, bz);
      fx.portFloods.push([FX, H + .3, FZ]);
    }
  };

  // ---------- 9 PIEZAS DEL SKATEPARK OLÍMPICO (100% jugables, mismo t:'S'/'T' y accesos) ----------
  const P = {
    barras: { t: 'S', f() {
      ramp(0, -14, 0, 6, 7, 1.5);
      rail([[-7, -20, 1], [-5, 0, 1], [-8, 22, 1]]);
      rail([[7, -20, 1.3], [8, 22, 1.3]]);
      for (let i = 0; i < 6; i++) cone(i % 2 ? 2.5 : -2.5, 4 + i * 4);
      // hubbas coloridos exteriores + franjas de pista + bancos y jardineras fuera de la línea
      skateHubba(-14.8, 0, 2.6, .85, 14, COL.teal, true);
      skateHubba(14.8, 0, 2.6, .85, 14, COL.coral, true);
      for (const sd of [-1, 1]) {
        deco(.36, .016, 38, sd > 0 ? COL.coral : COL.teal, sd * 11.4, .028, 0, 0, false);
        skateBench(sd * 20.5, -10, sd > 0 ? -Math.PI / 2 : Math.PI / 2, 4.4);
        skatePlanter(sd * 20.2, 12, 3.2, 5.2, 0, sd > 0 ? COL.coral : COL.teal, false);
      }
      localGlobeLamp(-20.5, -20.5);
      localGlobeLamp(20.5, 20.5);
    } },

    hueco: { t: 'S', f() {
      ramp(0, -26, 0, 8, 10, 2.4);
      ramp(0, 26, Math.PI, 8, 10, 2.4);
      rail([[0, -15.4, 3.1], [0, -10, 2.2], [0, 0, 1.7], [0, 10, 2.2], [0, 15.4, 3.1]]);   // de labio a labio: la barra te cruza el hueco
      rail(arc(-30, 0, 18, -.6, .6, 1, 1, 10));
      // manual pad / hubba equilibrando el flanco +x + bandas de aviso del hueco + mobiliario
      skateHubba(13.8, 0, 3.4, .75, 15, COL.coral, true);
      for (const zc of [-13.5, 13.5]) {
        deco(7.6, .016, .65, COL.gold, 0, .028, zc, 0, false);
        deco(5.2, .016, .4, COL.teal, 0, .028, zc + (zc < 0 ? 1.2 : -1.2), 0, false);
      }
      skatePlanter(20.5, -13, 3.2, 4.8, 0, COL.teal, false);
      skateBench(20.5, 11, -Math.PI / 2, 4.4);
      skatePlanter(-20.8, -16, 3.2, 4.2, 0, COL.gold, false);
      skatePlanter(-20.8, 16, 3.2, 4.2, 0, COL.coral, false);
      localGlobeLamp(20.8, -20.8);
      localGlobeLamp(-20.8, 20.8);
    } },

    halfpipe: { t: 'S', f() {
      setK(1);
      const R = 13, Hc = R - Math.sqrt(R * R - (R * .96) ** 2);
      qp(6, 0, Math.PI / 2, 52, R);
      qp(-6, 0, -Math.PI / 2, 52, R);
      for (const sd of [1, -1]) {
        platform(sd * 23.7, 10, 4.5, 32, Hc);
        ramp(sd * 23.7, -26, 0, 4.5, 20, Hc, 0, GR, false);
        rail([[sd * 25, -4, Hc + 1], [sd * 25, 24, Hc + 1]]);
      }
      // gráficos olímpicos en el fondo plano del halfpipe (respetando y < sombra)
      decoR(10.8, .016, .6, COL.teal, 0, .028, 0, 0, false);
      for (const sz of [-16, 16]) decoR(10.8, .016, .45, COL.gold, 0, .028, sz, 0, false);
      for (const sx of [-4.6, 4.6]) decoR(.38, .016, 48, COL.coral, sx, .028, 0, 0, false);

      // franjas de equipo olímpico + costillas estructurales + gradas exteriores de espectadores
      for (const sd of [1, -1]) {
        const wallX = sd * 26.05;
        // bandas de color y paneles patrocinadores en la espalda de las plataformas
        decoR(.16, 1.35, 31.4, sd > 0 ? COL.teal : COL.coral, wallX, Hc - 1.5, 10, 0, false);
        decoR(.18, .48, 31.4, COL.gold, wallX, Hc - 2.6, 10, 0, false);
        decoR(.16, 1.1, 31.4, COL.navy, wallX, Hc - 3.6, 10, 0, false);
        for (let z = -4; z <= 24; z += 7) decoR(.32, Hc - .4, .36, COL.steel, wallX + sd * .08, Hc / 2, z, 0, false);
        // frontones decorativos en los extremos de los cuartos de tubo (z = ±26)
        for (const sz of [-1, 1]) {
          decoR(11.5, 1.0, .2, sd > 0 ? COL.teal : COL.coral, sd * 14.5, 2.2, sz * 26.12, 0, false);
          decoR(8.5, .45, .22, COL.gold, sd * 16.5, 4.4, sz * 26.12, 0, false);
        }
        // gradas escalonadas reales (3 niveles de hormigón + listones de madera cálida hacia los paseos)
        const gx = sd * 28.5;
        shadow(4.6, 35.2, gx, 2);
        for (let row = 0; row < 3; row++) {
          const rx = gx + sd * (1.2 - row * 1.2);
          const th = 1.15 + row * 1.2;
          solid(1.18, th, 34, row % 2 ? COL.steelLt : COL.steel, rx, 2, 0, true, false);
          decoR(.84, .14, 33.4, COL.woodLt, rx, th + .07, 2, 0, false);
          decoR(.16, .28, 33.6, row === 1 ? COL.gold : sd > 0 ? COL.teal : COL.coral, rx + sd * .58, th - .22, 2, 0, false);
        }
        // pilares y visera metálica ligera sobre la grada + focos cálidos nocturnos
        for (const pz of [-14, -4, 6, 16]) {
          decoR(.26, 6.2, .26, COL.iron, gx - sd * 1.35, 3.1, pz, 0, false);
          wbLocal(.9, .18, 1.8, 0xffe49c, gx + sd * .1, 6.0, pz, 0);
        }
        decoR(4.2, .26, 35.2, COL.navy, gx + sd * .15, 6.32, 2, 0, true);
        decoR(4.35, .28, 35.4, sd > 0 ? COL.teal : COL.coral, gx + sd * .15, 6.56, 2, 0, false);
      }

      // 4 torres altas de iluminación de estadio olímpico en las esquinas del halfpipe
      stadiumFloodPole(27.8, -22.5, 18.5, -Math.PI * .75, false);
      stadiumFloodPole(27.8, 23.5, 18.5, -Math.PI * .25, false);
      stadiumFloodPole(-27.8, -22.5, 18.5, Math.PI * .75, true);
      stadiumFloodPole(-27.8, 23.5, 18.5, Math.PI * .25, true);
    } },

    mega: { t: 'S', f() {
      ramp(0, -29, 0, 12, 27, 9);
      ramp(0, 29, Math.PI, 16, 17, 6, 0, GR, false);
      rail([[-13, -12, 1.2], [-15, 4, 1.2], [-13, 18, 1.2]]);
      rail([[13, -12, 1.2], [13, 18, 1.2]]);
      // barra bonus elevada bajando por el hombro derecho de la rampa de recepción
      rail([[8.4, 12.4, 6.7], [8.4, 28.4, 1.15]]);

      // galones de velocidad pintados sobre los peldaños de la rampa de lanzamiento de 27 m
      const k = getK(), nSteps = Math.max(8, Math.round(27 * k / 1.3));
      for (const idx of [2, 5, 8, 11, 14]) {
        if (idx >= nSteps) continue;
        const yStep = (idx + .6) / nSteps * 9;
        const zStep = -29 + (idx + .5) * 27 / nSteps;
        const cc = idx % 2 ? COL.gold : COL.coral;
        deco(5.6, .08, .58, cc, 0, yStep + .04, zStep, 0, false, true);
        deco(1.6, .08, .52, COL.teal, -3.9, yStep + .04, zStep, 0, false);
        deco(1.6, .08, .52, COL.teal, 3.9, yStep + .04, zStep, 0, false);
      }

      // andamiaje de acero y paneles laterales de seguridad en las 2 rampas gigantes
      for (const sd of [-1, 1]) {
        // cerchas y paneles del lanzador de 9 m
        for (const [zr, hr] of [[-22, 2.3], [-15, 4.6], [-8, 7.0], [-2.5, 9.0]]) {
          decoR(.34, hr, .34, COL.steel, sd * 6.25, hr / 2, zr, 0, true);
          decoR(.26, .34, 4.6, COL.steelLt, sd * 6.25, hr * .55, zr - 2.2, 0, false);
        }
        deco(.28, 2.2, 14, sd > 0 ? COL.coral : COL.navy, sd * 6.32, 3.2, -10.5, 0, false);
        deco(.32, .45, 14.2, COL.gold, sd * 6.34, 4.5, -10.5, 0, false);
        // barandilla alta de seguridad en la cresta de la rampa de recepción (y = 6 m)
        decoR(.28, 6.0, .28, COL.steel, sd * 8.25, 3.0, 12.6, 0, true);
        decoR(.28, 3.2, .28, COL.steel, sd * 8.25, 1.6, 20.5, 0, true);
        deco(.26, 1.4, 11, COL.teal, sd * 8.3, 2.2, 18.5, 0, false);
        // torres gemelas de focos LED de estadio + jardineras
        stadiumFloodPole(sd * 19.8, 0, 15.5, sd > 0 ? -Math.PI / 2 : Math.PI / 2, sd > 0);
        skatePlanter(sd * 19.5, -15, 3.2, 4.8, 0, sd > 0 ? COL.coral : COL.teal, false);
        skatePlanter(sd * 19.5, 15, 3.2, 4.8, 0, COL.gold, false);
      }
    } },

    terrazas: { t: 'T', f() {
      ramp(0, -28, 0, 10, 14, 4, 0, GR, false);
      platform(0, -4, 20, 20, 4);
      rail([[0, -9, 5.1], [.4, -5, 5.1], [2, -1.4, 5.1], [5, 1.2, 5.1], [9, 2.2, 5.1], [20, 3, 2.6], [29, 3, 1.2]]);   // recoge la rampa y gira hacia la salida
      rail([[-14, -16, 1.3], [-16, 0, 1.3], [-12, 14, 1.3]]);
      // coping de color en la terraza + jardineras sobre esquinas despejadas de la plataforma
      const k = getK();
      decoR(20 * k + .18, .32, 20 * k + .18, COL.teal, 0, 3.55, -4, 0, false);
      skatePlanter(-7.4, -11.4, 3.6, 3.6, 4, COL.coral, false);
      skatePlanter(7.4, -11.4, 3.6, 3.6, 4, COL.gold, false);
      // escalinata arquitectónica bajando por la cara trasera (+z) de la terraza
      for (let s = 0; s < 5; s++) {
        const sh = 3.4 - s * .68;
        deco(8.5, sh, 1.1, s % 2 ? COL.conc : COL.sand, 0, sh / 2, 6.6 + s * 1.1, 0, false);
      }
      skateBench(-18.5, 18, Math.PI / 4, 4.4);
      skateBench(17, -18.5, 0, 4.4);
      localGlobeLamp(-20.5, -20.5);
      localGlobeLamp(20.5, 20.5);
    } },

    piramide: { t: 'T', f() {
      ramp(2, -17, 0, 8, 8, 2.6, 0, GR, false);
      platform(2, -2, 14, 14, 2.6);
      ramp(9, -2, Math.PI / 2, 8, 5, 1.4, 2.6);
      rail([[-4.4, -7, 3.6], [-4.4, 5, 3.6], [-4.4, 16, 1.2]]);
      rail(ctx.corner(22));
      for (let i = 0; i < 4; i++) cone(-14 + i * 3, 18);
      // acentos de coping coral/dorado + bolardos de esquina + jardineras y banco escalonado
      const k = getK();
      decoR(14 * k + .16, .28, 14 * k + .16, COL.coral, 2, 2.2, -2, 0, false);
      for (const sz of [-7.8, 3.8]) decoR(.55, .95, .55, COL.gold, 7.8, 3.08, sz, 0, true);
      skatePlanter(-12.5, -16.5, 4.2, 3.2, 0, COL.teal, false);
      skatePlanter(16.5, -17.5, 4.2, 3.2, 0, COL.coral, false);
      skateBench(-17.5, 2, Math.PI / 2, 5.2);
      localGlobeLamp(-20.5, -20.5);
      localGlobeLamp(-20.5, 20.5);
    } },

    arco: { t: 'T', f() {
      ramp(0, -26, 0, 6, 6, 1.4);
      rail(arc(32, -32, 26, Math.PI * .97, Math.PI * .53, 1, 1.6, 18));
      rail([[-14, -10, .9], [-12, 4, .9], [-15, 18, .9]]);
      solid(16, .45, 4, 0xc4c4cc, -4, 24);
      // vestir el manual pad existente con coping y franja coral + jardineras flanqueándolo
      const k = getK();
      decoR(16 * k + .16, .1, 4 * k + .16, COL.coping, -4, .48, 24, 0, false, true);
      decoR(16 * k + .12, .16, 4 * k + .12, COL.coral, -4, .22, 24, 0, false);
      skatePlanter(-15.5, 24, 3.6, 3.6, 0, COL.teal, false);
      skatePlanter(8.2, 24, 3.6, 3.6, 0, COL.gold, false);
      // hubba bajo y bancos en el margen oeste despejado
      skateHubba(-20.4, -2, 2.4, .65, 10, COL.teal, false);
      skateBench(-20.8, 12, Math.PI / 2, 4.2);
      localGlobeLamp(-21, -20);
      localGlobeLamp(-21, 22);
    } },

    escalera: { t: 'T', f() {
      ramp(3, -30, 0, 8, 8, 3, 0, GR, false);   // en línea con la segunda rampa
      platform(0, -14, 20, 16, 3);
      ramp(4, -6, 0, 8, 7, 3, 3, GR, false);
      platform(4, 8, 18, 14, 6);
      rail([[4, 3, 7.1], [4.4, 6.6, 7.1], [6.2, 9.8, 7.1], [9.4, 11.6, 7], [13, 12, 6.4], [20, 12, 4], [29, 12, 1.2]]);   // gira arriba, hacia la salida
      rail([[-14, -20, 1.2], [-14, 14, 4]]);
      // acentos de color en ambas terrazas + escalera arquitectónica entre niveles + jardineras
      const k = getK();
      decoR(20 * k + .16, .28, 16 * k + .16, COL.teal, 0, 2.55, -14, 0, false);
      decoR(18 * k + .16, .28, 14 * k + .16, COL.coral, 4, 5.55, 8, 0, false);
      for (let s = 0; s < 6; s++) {
        const sh = 3 + (s + 1) * .5;
        deco(4.2, sh - 3, 1.05, s % 2 ? COL.sand : COL.conc, -4.5, 3 + (sh - 3) / 2, -5.5 + s * 1.08, 0, false);
      }
      skatePlanter(-7.4, -19.5, 3.6, 3.4, 3, COL.gold, false);
      skatePlanter(7.4, -19.5, 3.6, 3.4, 3, COL.coral, false);
      skatePlanter(-2.6, 12.6, 3.4, 3.4, 6, COL.teal, false);
      // barandilla protectora trasera en el nivel superior de 6 m
      for (const bx of [-3, 1, 5, 9, 12]) decoR(.18, 1.05, .18, COL.steel, bx, 6.52, 14.6, 0, false);
      deco(15.2, .14, .16, COL.coping, 4.5, 7.05, 14.6, 0, false);
      localGlobeLamp(-20.5, 18.5);
      localGlobeLamp(19, -19);
    } },

    aro: { t: 'T', f() {
      ramp(-12, -13, 0, 6, 18, 6, 0, GR, false);
      platform(-12, 12, 14, 14, 6);
      rail([[-12, 6.4, 7.1], [-11.4, 9, 7.1], [-9.4, 11.2, 7.1], [-6, 12, 7], [8, 12, 4], [28, 12, 1.2]]);   // recoge la rampa y gira hacia la salida
      rail(ctx.corner(24));
      // coping y monumento-aro escultórico en la esquina trasera de la torre de 6 m
      const k = getK();
      decoR(14 * k + .16, .3, 14 * k + .16, COL.gold, -12, 5.55, 12, 0, false);
      skatePlanter(-16.5, 16.5, 3.4, 3.4, 6, COL.teal, false);
      // pórtico escultórico elevado sobre la esquina trasera (marca visual de 'aro')
      for (const [ax, az] of [[-18.2, 9.5], [-18.2, 17.5]]) decoR(.42, 4.2, .42, COL.coral, ax, 8.1, az, 0, true);
      deco(.5, .5, 8.6, COL.gold, -18.2, 10.3, 13.5, 0, true);
      wbLocal(.55, .28, 7.2, 0xffe498, -18.2, 10.0, 13.5, 0);
      // graderío bajo y jardineras mirando a la barra curva
      skateBench(-21.2, -4, Math.PI / 2, 5.4);
      skatePlanter(-21, -15, 3.2, 4.2, 0, COL.coral, false);
      localGlobeLamp(-21.5, -21);
      localGlobeLamp(20.5, 21.5);
    } },
  };

  // ---------- SUELO DE CADA PLAZA DE SKATEPARK INTEGRADO SOBRE LA PRADERA UNIFICADA ----------
  // Respeta las capas Y: pradera top=.022, paseos top=.027, plaza skatepark top=.032, acentos top=.035, sombras top=.038
  function floorPark(cx, cz, cols) {
    const isCenter = cx === 0 && cz === 0;
    const S = isCenter ? 52.8 : 41.6;
    const hS = S / 2;
    const R = rngOf(cx, cz, 73);
    const acc = [COL.teal, COL.coral, COL.gold, COL.navy][Math.floor(R.next() * 4)];
    const acc2 = acc === COL.teal ? COL.coral : acc === COL.coral ? COL.gold : COL.teal;

    // bordillo perimetral de piedra arenisca integrando la plaza sobre el césped (top = .030)
    B.box(S + 1.4, .016, S + 1.4, COL.sandDk, cx, .022, cz, 0, false);
    // losa principal de hormigón pulido de skatepark (top = .032)
    B.box(S, .016, S, cols ? cols[0] : COL.conc, cx, .024, cz, 0, false);

    // juntas de dilatación sutiles en cuadrícula arquitectónica (top = .0335)
    const step = isCenter ? 13.2 : 10.4;
    for (let u = -hS + step; u < hS - 1; u += step) {
      B.box(.18, .016, S - .6, COL.concJoint, cx + u, .0255, cz, 0, false);
      B.box(S - .6, .016, .18, COL.concJoint, cx, .0255, cz + u, 0, false);
    }

    // marcas pintadas de esquina de zona de skatepark (top = .035, limpias bajo sombras .038)
    const inset = hS - 2.2;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const c = (sx * sz > 0) ? acc : acc2;
      B.box(5.2, .016, .52, c, cx + sx * (inset - 2.3), .027, cz + sz * inset, 0, false);
      B.box(.52, .016, 5.2, c, cx + sx * inset, .027, cz + sz * (inset - 2.3), 0, false);
    }

    // marco interior olímpico extra en la plaza central del halfpipe
    if (isCenter) {
      for (const sd of [-1, 1]) {
        B.box(S - 5.2, .016, .42, COL.teal, cx, .027, cz + sd * (hS - 1.1), 0, false);
        B.box(.42, .016, S - 5.2, COL.gold, cx + sd * (hS - 1.1), .027, cz, 0, false);
      }
    }
  }

  // ---------- GRAN PARQUE CENTRAL UNIFICADO (x, z ∈ [-107.5, +107.5]) ----------
  function buildParkUnified() {
    setT(0, 0, 0, 1, 1, 0);
    const R = createRng(77419);

    // ==================== 1. PRADERA ESMERALDA CONTINUA + MANCHAS SOLEADAS ====================
    // Base continua de césped (top = .022, encaja al ras dentro de la ronda interior ±109)
    B.box(215, .02, 215, COL.meadowBase, 0, .012, 0, 0, false);

    // Manchas orgánicas de césped soleado y pradera frondosa (top = .0235, bajo paseos .027)
    const patches = [
      // franjas verdes entre plazas y paseos
      [-80, -52.5, 34, 9.5, COL.meadowSun], [80, -52.5, 34, 9.5, COL.meadowLush],
      [-80, 52.5, 34, 9.5, COL.meadowLush], [80, 52.5, 34, 9.5, COL.meadowSun],
      [-80, -27.5, 34, 9.5, COL.meadowLush], [80, -27.5, 34, 9.5, COL.meadowSun],
      [-80, 27.5, 34, 9.5, COL.meadowSun], [80, 27.5, 34, 9.5, COL.meadowLush],
      [0, -52.5, 34, 9.5, COL.meadowSun], [0, 52.5, 34, 9.5, COL.meadowSun],
      [-52.5, -80, 9.5, 34, COL.meadowSun], [52.5, -80, 9.5, 34, COL.meadowLush],
      [-52.5, 80, 9.5, 34, COL.meadowLush], [52.5, 80, 9.5, 34, COL.meadowSun],
      [-27.5, -80, 9.5, 34, COL.meadowLush], [27.5, -80, 9.5, 34, COL.meadowSun],
      [-27.5, 80, 9.5, 34, COL.meadowSun], [27.5, 80, 9.5, 34, COL.meadowLush],
      // islas sombreadas en las 4 esquinas exteriores del parque
      [-98, -98, 16, 16, COL.meadowDeep], [98, -98, 16, 16, COL.meadowDeep],
      [-98, 98, 16, 16, COL.meadowDeep], [98, 98, 16, 16, COL.meadowDeep],
    ];
    for (const [px, pz, pw, pd, col] of patches) {
      B.box(pw, .02, pd, col, px, .0135, pz, 0, false);
    }
    // pequeños parches soleados orgánicos adicionales
    for (let i = 0; i < 28; i++) {
      const px = R.rnd(-100, 100), pz = R.rnd(-100, 100);
      const pw = R.rnd(6, 14), pd = R.rnd(5, 11);
      B.box(pw, .018, pd, i % 3 ? COL.meadowSun : COL.meadowDeep, px, .0138, pz, R.rnd(-.35, .35), false);
    }

    // ==================== 2. PASEOS DE PIEDRA ARENISCA + PISTA PERIMETRAL ====================
    // 4 grandes avenidas peatonales de arenisca en x = ±40 y z = ±40 (top = .027)
    for (const c of [-40, 40]) {
      // eje Norte-Sur (x = ±40)
      B.box(13.6, .016, 214.4, COL.sand, c, .019, 0, 0, false);
      for (const sd of [-1, 1]) B.box(.68, .016, 214.4, COL.sandDk, c + sd * 6.9, .020, 0, 0, false);
      // eje Este-Oeste (z = ±40)
      B.box(214.4, .016, 13.6, COL.sand, 0, .019, c, 0, false);
      for (const sd of [-1, 1]) B.box(214.4, .016, .68, COL.sandDk, 0, .020, c + sd * 6.9, 0, false);

      // juntas de losas transversales cada 6 m
      for (let s = -102; s <= 102; s += 6) {
        if (Math.abs(Math.abs(s) - 40) < 7.5) continue;
        B.box(12.8, .016, .24, COL.sandDk, c, .020, s, 0, false);
        B.box(.24, .016, 12.8, COL.sandDk, s, .020, c, 0, false);
      }
    }

    // medallones ornamentales en los 4 cruces principales (±40, ±40)
    for (const cx of [-40, 40]) for (const cz of [-40, 40]) {
      B.box(15.6, .016, 15.6, COL.sandDk, cx, .0195, cz, 0, false);
      B.box(11.6, .016, 11.6, COL.sandLt, cx, .0202, cz, Math.PI / 4, false);
      B.box(6.4, .016, 6.4, COL.sand, cx, .0208, cz, 0, false);
    }

    // pista perimetral de paseo / footing en arenisca cálida (centrada en ±103.7, limpia fuera de plazas ±101.5)
    const TRK = 103.7, TW = 2.8;
    for (const sd of [-1, 1]) {
      B.box(TRK * 2 + TW, .016, TW, COL.track, 0, .0192, sd * TRK, 0, false);
      B.box(TW, .016, TRK * 2 + TW, COL.track, sd * TRK, .0192, 0, 0, false);
      B.box(TRK * 2 + TW + .6, .016, .32, COL.sandDk, 0, .020, sd * (TRK + TW / 2 + .14), 0, false);
      B.box(.32, .016, TRK * 2 + TW + .6, COL.sandDk, sd * (TRK + TW / 2 + .14), .020, 0, 0, false);
      B.box(TRK * 2 - TW + .4, .016, .32, COL.sandDk, 0, .020, sd * (TRK - TW / 2 - .14), 0, false);
      B.box(.32, .016, TRK * 2 - TW + .4, COL.sandDk, sd * (TRK - TW / 2 - .14), .020, 0, 0, false);
    }

    // ==================== 3. MURO BALAUSTRADA PERIMETRAL (±107) Y PORTALES ARQUEADOS ====================
    const WALL = 106.8;
    const addCornerPillar = (x, z, tall = false) => {
      const h = tall ? 3.2 : 2.35;
      if (footBusy(x, z, 0, 1.1, 1.1, .6)) return false;
      solid(1.75, h, 1.75, COL.stone, x, z, 0, true, false);
      B.box(2.05, .28, 2.05, COL.stoneCap, x, h + .14, z, 0, true);
      B.box(1.95, .26, 1.95, COL.stoneDk, x, .13, z, 0, false);
      // farol de globo cálido coronando el pilar
      B.box(.36, .35, .36, COL.iron, x, h + .44, z, 0, false);
      B.box(.74, .74, .74, 0xfff0c4, x, h + .94, z, 0, true, false);
      B.box(.58, .16, .58, COL.iron, x, h + 1.38, z, 0, false);
      WB.box(.82, .82, .82, 0xffe290, x, h + .94, z, 0, false, true);
      return true;
    };

    const addArchGate = (cx, cz, alongX, span = 24, grand = false) => {
      const half = span / 2 + 1.0;
      const pH = grand ? 6.8 : 5.6;
      const beamY = grand ? 7.7 : 7.3;
      const p1 = alongX ? [cx - half, cz] : [cx, cz - half];
      const p2 = alongX ? [cx + half, cz] : [cx, cz + half];
      if (footBusy(p1[0], p1[1], 0, 1.2, 1.2, .6) || footBusy(p2[0], p2[1], 0, 1.2, 1.2, .6)) return;
      for (const [px, pz] of [p1, p2]) {
        solid(1.9, pH, 1.9, COL.stone, px, pz, 0, true, false);
        B.box(2.25, .42, 2.25, COL.stoneDk, px, .21, pz, 0, false);
        B.box(2.2, .34, 2.2, COL.stoneCap, px, pH + .16, pz, 0, true);
        B.box(2.0, .28, 2.0, COL.woodDk, px, pH * .52, pz, 0, false);
        // farol lateral sobre cada pilastra del arco
        B.box(.72, .72, .72, 0xfff0c4, px, pH + .78, pz, 0, true);
        WB.box(.82, .82, .82, 0xffe494, px, pH + .78, pz, 0, false, true);
      }
      // arco aéreo ornamental de hierro forjado y madera (y >= 7.2 m: 0 colisión baja)
      const totalSpan = span + 2.4;
      const bw = alongX ? totalSpan : 1.05;
      const bd = alongX ? 1.05 : totalSpan;
      B.box(bw, .55, bd, COL.woodDk, cx, beamY, cz, 0, true);
      B.box(alongX ? totalSpan - 2 : .42, .45, alongX ? .42 : totalSpan - 2, COL.iron, cx, beamY + .55, cz, 0, true);
      // arco superior elevado en el centro con medallón dorado
      const archW = alongX ? span * .56 : 1.15;
      const archD = alongX ? 1.15 : span * .56;
      B.box(archW, .52, archD, COL.wood, cx, beamY + 1.05, cz, 0, true);
      B.box(alongX ? 3.8 : 1.35, 1.15, alongX ? 1.35 : 3.8, COL.teal, cx, beamY + 1.55, cz, 0, true);
      B.box(alongX ? 2.6 : 1.44, .62, alongX ? 1.44 : 2.6, COL.gold, cx, beamY + 1.55, cz, 0, false, true);
      // faroles cálidos colgando bajo el arco
      for (const off of [-span * .26, 0, span * .26]) {
        const lx = alongX ? cx + off : cx;
        const lz = alongX ? cz : cz + off;
        B.box(.12, .55, .12, COL.iron, lx, beamY - .45, lz, 0, false);
        B.box(.54, .66, .54, 0xfff0c8, lx, beamY - .92, lz, 0, true);
        WB.box(.62, .62, .62, 0xffe28a, lx, beamY - .92, lz, 0, false, true);
      }
    };

    const addWallSpan = (a, b, fixedCoord, alongX) => {
      const len = b - a;
      if (len < 3) return;
      const nBays = Math.max(1, Math.round(len / 16));
      const bay = len / nBays;
      for (let i = 0; i < nBays; i++) {
        const u0 = a + i * bay, u1 = u0 + bay, um = (u0 + u1) / 2, segL = bay - .3;
        const mx = alongX ? um : fixedCoord;
        const mz = alongX ? fixedCoord : um;
        const hw = alongX ? segL / 2 : .65;
        const hd = alongX ? .65 : segL / 2;
        if (footBusy(mx, mz, 0, hw, hd, 1.0)) continue;
        // muro bajo de piedra (0.68 m) + albardilla + balaustrada de hierro forjado (altura total 1.12 m)
        solid(alongX ? segL : .82, 1.05, alongX ? .82 : segL, COL.stone, mx, mz, 0, true, false);
        B.box(alongX ? segL + .12 : .98, .15, alongX ? .98 : segL + .12, COL.stoneCap, mx, .74, mz, 0, false);
        B.box(alongX ? segL : .18, .12, alongX ? .18 : segL, COL.iron, mx, 1.18, mz, 0, false);
        // barrotes verticales de hierro
        const nBars = Math.max(2, Math.floor(segL / 1.9));
        for (let k = 1; k < nBars; k++) {
          const uk = u0 + (k / nBars) * bay;
          const bx = alongX ? uk : fixedCoord, bz = alongX ? fixedCoord : uk;
          B.box(.12, .42, .12, COL.iron, bx, .96, bz, 0, false);
        }
        // pilar intermedio entre tramos
        if (i > 0) {
          const px = alongX ? u0 : fixedCoord, pz = alongX ? fixedCoord : u0;
          if (!footBusy(px, pz, 0, .85, .85, .4)) {
            B.box(1.3, 1.65, 1.3, COL.stone, px, .82, pz, 0, true);
            B.box(1.52, .22, 1.52, COL.stoneCap, px, 1.72, pz, 0, false);
            if (i % 2 === 1) {
              B.box(.54, .54, .54, 0xfff0c4, px, 2.15, pz, 0, true);
              WB.box(.62, .62, .62, 0xffe490, px, 2.15, pz, 0, false, true);
            }
          }
        }
      }
    };

    // 4 pilares monumentales en las esquinas del parque (±106.8, ±106.8)
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) addCornerPillar(sx * WALL, sz * WALL, true);

    // 4 lados del muro perimetral con portales amplios de 24 m en 0 y ±40 (más salida del circuito en +80 Norte y entrada -80 Oeste)
    const sides = [
      { fixed: -WALL, alongX: true,  gates: [[-40, 24, false], [0, 24, true], [40, 24, false]] },
      { fixed:  WALL, alongX: true,  gates: [[-40, 24, false], [0, 24, true], [40, 24, false], [80, 22, false]] },
      { fixed: -WALL, alongX: false, gates: [[-80, 22, false], [-40, 24, false], [0, 24, true], [40, 24, false]] },
      { fixed:  WALL, alongX: false, gates: [[-40, 24, false], [0, 24, true], [40, 24, false]] },
    ];
    for (const s of sides) {
      let cursor = -WALL + 1.4;
      for (const [gc, span, grand] of s.gates) {
        const g0 = gc - span / 2 - 1.6;
        const g1 = gc + span / 2 + 1.6;
        addWallSpan(cursor, g0, s.fixed, s.alongX);
        addArchGate(s.alongX ? gc : s.fixed, s.alongX ? s.fixed : gc, s.alongX, span, grand);
        cursor = g1;
      }
      addWallSpan(cursor, WALL - 1.4, s.fixed, s.alongX);
    }

    // ==================== 4. HELPERS DE NATURALEZA Y MOBILIARIO (CERO Math.random) ====================
    const placedZones = [];   // zonas reservadas extra (estanque, templete, pérgolas)
    const zoneBusy = (x, z, r) => placedZones.some(z0 => Math.abs(x - z0.x) < z0.hw + r && Math.abs(z - z0.z) < z0.hd + r);

    const addSakura = (x, z, s = 1.0) => {
      const rl = rngOf(x, z, s * 19);
      fx.sakuras.push([x, 4.4 * s + 1.2, z, s]);
      brk(x, z, 1.25, 7 * s, [SAKURA[0], SAKURA[1], 0x684830, COL.stone], (Bt, X, Z) => {
        const ox = rl.rnd(-.28, .28), oz = rl.rnd(-.28, .28), r1 = rl.rnd(0, 1.4), r2 = rl.rnd(0, 1.4);
        Bt.box(2.8 * s, .024, 2.8 * s, 0x4a4e5c, X, .026, Z, 0, false);
        Bt.box(1.9, .42, 1.9, COL.stone, X, .21, Z);
        Bt.box(1.5, .14, 1.5, 0x583e2a, X, .44, Z, 0, false);
        Bt.box(.62, 1.4 * s, .62, 0x563a26, X, .7 * s + .4, Z);
        Bt.box(.46, 2.2 * s, .46, 0x6b4a32, X, 2.1 * s + .4, Z);
        Bt.box(.26, 1.2 * s, .26, 0x6b4a32, X + .46 * s, 2.7 * s + .5, Z - .22 * s, .35, false);
        Bt.box(3.7 * s, 2.1 * s, 3.7 * s, SAKURA[2], X + ox, 3.4 * s + .8, Z + oz, r1);
        Bt.box(3.1 * s, 1.8 * s, 3.1 * s, SAKURA[0], X - ox * .7, 4.5 * s + .9, Z - oz * .7, r2);
        Bt.box(2.2 * s, 1.3 * s, 2.2 * s, SAKURA[1], X + ox * .4, 5.5 * s + 1.0, Z + oz * .3, r1 + .6);
        Bt.box(1.7 * s, 1.15 * s, 1.7 * s, SAKURA[3], X + 1.15 * s, 3.8 * s + .85, Z - .65 * s, r2 + .4, false);
      });
    };

    const addParkTree = (x, z, s = 1.0, willow = false) => {
      const rl = rngOf(x, z, s * 31);
      const pal = willow ? [0x4c9e54, 0x68be62, 0x84d676] : rl.pick(GREEN_TREES);
      brk(x, z, 1.2, 7.2 * s, [pal[0], pal[1], 0x66462e], (Bt, X, Z) => {
        const ox = rl.rnd(-.25, .25), oz = rl.rnd(-.25, .25), r1 = rl.rnd(0, 1.4), r2 = rl.rnd(0, 1.4);
        Bt.box(2.7 * s, .024, 2.7 * s, 0x4a4e5c, X, .026, Z, 0, false);
        Bt.box(.64, 1.5 * s, .64, 0x563c28, X, .75 * s, Z);
        Bt.box(.46, 2.3 * s, .46, 0x6c4c34, X, 2.2 * s, Z);
        Bt.box(3.5 * s, 2.0 * s, 3.5 * s, pal[0], X + ox, 3.5 * s + .5, Z + oz, r1);
        Bt.box(2.8 * s, 1.7 * s, 2.8 * s, pal[1], X - ox * .6, 4.6 * s + .6, Z - oz * .6, r2);
        Bt.box(1.9 * s, 1.2 * s, 1.9 * s, pal[2], X + ox * .3, 5.6 * s + .7, Z + oz * .3, r1 + .5);
        if (willow) {
          // cortinas colgantes de sauce llorón junto al estanque
          for (let k = 0; k < 4; k++) {
            const a = k * Math.PI / 2 + .4;
            Bt.box(.55 * s, 2.5 * s, .55 * s, pal[1], X + Math.cos(a) * 1.45 * s, 2.3 * s, Z + Math.sin(a) * 1.45 * s, 0, false);
          }
        }
      });
    };

    const addParkBush = (x, z) => {
      const rl = rngOf(x, z, 41);
      const w = rl.rnd(1.5, 2.3), h = rl.rnd(.85, 1.25), d = rl.rnd(1.5, 2.3);
      const c = rl.pick([0x469848, 0x58b052, 0x3d8a44]), ry = rl.rnd(0, 1.5);
      brk(x, z, .95, h + .2, [c, shade(c, 1.15)], (Bt, X, Z) => {
        Bt.box(w, h, d, shade(c, .88), X, h * .5, Z, ry);
        Bt.box(w * .7, h * .75, d * .7, shade(c, 1.12), X + rl.rnd(-.2, .2), h * .82, Z + rl.rnd(-.2, .2), ry + .5);
        const fc = rl.pick(FLOWERS);
        for (let i = 0; i < 3; i++) Bt.box(.24, .22, .24, fc, X + rl.rnd(-w * .3, w * .3), h * .96 + rl.rnd(0, .2), Z + rl.rnd(-d * .3, d * .3), 0, false);
      });
    };

    const addParkGlobeLamp = (x, z) => {
      brk(x, z, .5, 5.4, [COL.iron, 0xffe8a0, COL.steel], (Bt, X, Z) => {
        Bt.box(1.1, .024, 1.1, 0x4a4e5c, X, .026, Z, 0, false);
        Bt.box(.62, .55, .62, COL.iron, X, .28, Z);
        Bt.box(.42, .4, .42, COL.steel, X, .7, Z, 0, false);
        Bt.box(.2, 3.6, .2, COL.iron, X, 2.65, Z);
        Bt.box(.48, .18, .48, COL.steelLt, X, 4.5, Z, 0, false);
        Bt.box(.68, .68, .68, 0xffeaa0, X, 4.92, Z, 0, false, true);   // BR.g → M.lamp (brilla de noche)
        Bt.box(.54, .14, .54, COL.iron, X, 5.32, Z, 0, false);
      });
      list[list.length - 1].lamp = true;
    };

    const addParkBench = (x, z, ry = 0) => {
      const cs = Math.cos(ry), sn = Math.sin(ry);
      const put = (Bt, w, h, d, c, lx, ly, lz, hull = true) => Bt.box(w, h, d, c, x + lx * cs + lz * sn, ly, z - lx * sn + lz * cs, ry, hull);
      brk(x, z, 1.35, 1.1, [COL.wood, COL.woodLt, COL.iron], (Bt) => {
        put(Bt, 1.5, .024, 3.8, 0x4a4e5c, 0, .026, 0, false);
        put(Bt, .92, .14, 3.3, COL.woodLt, 0, .5, 0, true);
        put(Bt, .14, .5, 3.3, COL.wood, -.42, .8, 0, true);
        for (const sz of [-1.25, 0, 1.25]) {
          put(Bt, .96, .48, .16, COL.iron, 0, .24, sz, false);
          if (sz !== 0) put(Bt, .98, .22, .14, COL.iron, 0, .64, sz, false);
        }
      });
    };

    const addFlowerPlanter = (x, z, ry = 0) => {
      const rl = rngOf(x, z, 59);
      const cs = Math.cos(ry), sn = Math.sin(ry);
      const put = (Bt, w, h, d, c, lx, ly, lz, hull = true) => Bt.box(w, h, d, c, x + lx * cs + lz * sn, ly, z - lx * sn + lz * cs, ry, hull);
      brk(x, z, 1.4, 1.2, [COL.stone, 0x4ca44a, rl.pick(FLOWERS)], (Bt) => {
        put(Bt, 1.9, .024, 3.8, 0x4a4e5c, 0, .026, 0, false);
        put(Bt, 1.45, .52, 3.3, COL.stone, 0, .26, 0, true);
        put(Bt, 1.6, .12, 3.46, COL.stoneCap, 0, .55, 0, false);
        put(Bt, 1.12, .12, 2.95, 0x523b28, 0, .56, 0, false);
        for (let k = -1; k <= 1; k++) {
          const fc = rl.pick(FLOWERS);
          put(Bt, .82, .52, .82, 0x4aa24a, rl.rnd(-.1, .1), .82, k * .95, true);
          put(Bt, .32, .26, .32, fc, rl.rnd(-.2, .2), 1.14, k * .95 + rl.rnd(-.18, .18), false);
          put(Bt, .26, .24, .26, rl.pick(FLOWERS), rl.rnd(-.22, .22), 1.06, k * .95 + rl.rnd(-.22, .22), false);
        }
      });
    };

    // ==================== 5. ESTANQUE ORNAMENTAL CON PUENTE, LIRIOS Y SAUCES ====================
    const pondCands = [
      [-80, -52.9, 19, 9.0], [80, 52.9, 19, 9.0], [-80, -27.1, 19, 9.0], [80, 27.1, 19, 9.0],
      [0, -52.9, 18, 9.0], [0, 52.9, 18, 9.0], [-52.9, 80, 9.0, 18], [52.9, -80, 9.0, 18],
      [-52.9, -80, 9.0, 18], [52.9, 80, 9.0, 18], [-80, 52.9, 16, 8.6], [80, -52.9, 16, 8.6],
    ];
    let pond = null;
    for (const [px, pz, pw, pd] of pondCands) {
      if (!footBusy(px, pz, 0, pw / 2 + 1.2, pd / 2 + 1.2, .9)) {
        pond = { x: px, z: pz, w: pw, d: pd };
        break;
      }
    }
    if (pond) {
      const { x: px, z: pz, w: pw, d: pd } = pond;
      const horiz = pw >= pd;
      placedZones.push({ x: px, z: pz, hw: pw / 2 + 1.8, hd: pd / 2 + 1.8 });

      // borde de piedra natural + lecho de agua turquesa (top agua estática = .044)
      B.box(pw + 1.2, .022, pd + 1.2, COL.sandDk, px, .022, pz, 0, false);
      B.box(pw, .024, pd, COL.pondDeep, px, .028, pz, 0, false);
      B.box(pw - 1.6, .022, pd - 1.6, COL.pondMid, px, .033, pz, 0, false);
      // murete bajo perimetral de piedra del estanque (4 lados, dejando paso al puente)
      const rimH = .38;
      for (const sd of [-1, 1]) {
        B.box(pw + .6, rimH, .55, COL.stone, px, rimH / 2, pz + sd * (pd / 2 + .2), 0, true);
        B.box(pw + .74, .12, .68, COL.stoneCap, px, rimH + .05, pz + sd * (pd / 2 + .2), 0, false);
        B.box(.55, rimH, pd + .6, COL.stone, px + sd * (pw / 2 + .2), rimH / 2, pz, 0, true);
        B.box(.68, .12, pd + .74, COL.stoneCap, px + sd * (pw / 2 + .2), rimH + .05, pz, 0, false);
      }

      // registrar para shader de agua animada en city-fx.js + surtidor central de loto
      fx.parkPond = { x: px, z: pz, w: pw - .6, d: pd - .6 };
      const fxJetX = horiz ? px + pw * .24 : px;
      const fxJetZ = horiz ? pz : pz + pd * .24;
      B.box(1.5, .42, 1.5, COL.stone, fxJetX, .21, fxJetZ, Math.PI / 4, true);
      B.box(.85, .36, .85, COL.stoneCap, fxJetX, .54, fxJetZ, 0, true);
      fx.fountains.push([fxJetX, .85, fxJetZ]);

      // puentecito arqueado de madera cruzando el tramo estrecho del estanque
      const brSpan = horiz ? pd + 2.2 : pw + 2.2;
      const brW = 2.6;
      const brOff = horiz ? -pw * .16 : -pd * .16;
      const bx0 = horiz ? px + brOff : px;
      const bz0 = horiz ? pz : pz + brOff;
      const nPlanks = 9;
      for (let i = 0; i < nPlanks; i++) {
        const t = (i + .5) / nPlanks - .5;
        const arcY = .42 + (1 - 4 * t * t) * .95;
        const u = t * brSpan;
        const tx = horiz ? bx0 : bx0 + u;
        const tz = horiz ? bz0 + u : bz0;
        const pw0 = horiz ? brW : brSpan / nPlanks + .06;
        const pd0 = horiz ? brSpan / nPlanks + .06 : brW;
        B.box(pw0, .2, pd0, i % 2 ? COL.wood : COL.woodLt, tx, arcY, tz, 0, true);
        // barandillas laterales del puente
        for (const sd of [-1, 1]) {
          const rx = horiz ? tx + sd * (brW / 2 - .12) : tx;
          const rz = horiz ? tz : tz + sd * (brW / 2 - .12);
          if (i % 2 === 0) B.box(.18, .92, .18, COL.woodDk, rx, arcY + .48, rz, 0, false);
          B.box(horiz ? .16 : brSpan / nPlanks + .1, .14, horiz ? brSpan / nPlanks + .1 : .16, COL.coral, rx, arcY + .92, rz, 0, false);
        }
      }
      // farolillos cálidos en las cabeceras del puente
      for (const end of [-1, 1]) {
        const lx = horiz ? bx0 + brW / 2 : bx0 + end * (brSpan / 2 - .3);
        const lz = horiz ? bz0 + end * (brSpan / 2 - .3) : bz0 + brW / 2;
        B.box(.26, 1.5, .26, COL.woodDk, lx, .8, lz, 0, false);
        B.box(.46, .5, .46, 0xfff0c8, lx, 1.72, lz, 0, true);
        WB.box(.54, .54, .54, 0xffe490, lx, 1.72, lz, 0, false, true);
      }

      // nenúfares vóxel con flores de loto rosas + juncos (enea / cattails) en las orillas
      const Rp = createRng(40811);
      for (let i = 0; i < 12; i++) {
        const lx = px + Rp.rnd(-pw * .4, pw * .4);
        const lz = pz + Rp.rnd(-pd * .38, pd * .38);
        if (horiz ? Math.abs(lx - bx0) < 2.0 : Math.abs(lz - bz0) < 2.0) continue;
        const ls = Rp.rnd(.7, 1.25);
        B.box(ls, .06, ls, i % 2 ? COL.lily : COL.lilyLt, lx, .07, lz, Rp.rnd(0, TAU), false);
        if (i % 3 === 0) {
          B.box(.34, .22, .34, COL.lotus, lx, .18, lz, Rp.rnd(0, 1.5), false);
          B.box(.16, .16, .16, 0xfff4a8, lx, .3, lz, 0, false);
        }
      }
      // juncos en las 4 esquinas del estanque
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        for (let k = 0; k < 3; k++) {
          const rx = px + sx * (pw / 2 - .7 - k * .45) + Rp.rnd(-.2, .2);
          const rz = pz + sz * (pd / 2 - .7 - (k % 2) * .45) + Rp.rnd(-.2, .2);
          const rh = Rp.rnd(1.1, 1.75);
          B.box(.1, rh, .1, 0x4c9442, rx, rh / 2, rz, 0, false);
          B.box(.18, .38, .18, 0x5c3a22, rx, rh - .18, rz, 0, false);
        }
      }

      // cerezos sakura y sauces llorones rodeando el estanque
      const bankTrees = horiz
        ? [[px - pw / 2 - 2.2, pz - 2.2, true], [px + pw / 2 + 2.2, pz + 2.0, true], [px - pw / 2 - 2.2, pz + 2.8, false], [px + pw / 2 + 2.2, pz - 2.6, false]]
        : [[px - 2.4, pz - pd / 2 - 2.2, true], [px + 2.2, pz + pd / 2 + 2.2, true], [px + 2.6, pz - pd / 2 - 2.2, false], [px - 2.6, pz + pd / 2 + 2.2, false]];
      for (const [tx, tz, isSak] of bankTrees) {
        if (!footBusy(tx, tz, 0, 1.5, 1.5, .7)) {
          if (isSak) addSakura(tx, tz, 1.12);
          else addParkTree(tx, tz, 1.08, true);
        }
      }
    }

    // ==================== 6. TEMPLETE / PABELLÓN DE MÚSICA DEL PARQUE (CON BARRA GRINDABLE) ====================
    const bandCands = [
      [80, 52.9], [-80, -27.1], [80, 27.1], [0, -52.9], [0, 52.9],
      [-52.9, 80], [52.9, -80], [52.9, 80], [-52.9, -80], [-80, 52.9], [80, -52.9],
    ];
    let band = null;
    for (const [bx, bz] of bandCands) {
      if (pond && Math.hypot(bx - pond.x, bz - pond.z) < 42) continue;
      if (!footBusy(bx, bz, 0, 5.4, 5.4, .9) && !zoneBusy(bx, bz, 5.4)) {
        band = { x: bx, z: bz };
        break;
      }
    }
    if (band) {
      const { x: bx, z: bz } = band;
      placedZones.push({ x: bx, z: bz, hw: 6.2, hd: 6.2 });
      // plazoleta circular de piedra + podio octogonal elevado
      B.box(9.8, .016, 9.8, COL.sandLt, bx, .021, bz, Math.PI / 4, false);
      B.box(9.8, .016, 9.8, COL.sandLt, bx, .021, bz, 0, false);
      solid(6.8, .9, 6.8, COL.stone, bx, bz, 0, true, true);
      B.box(6.8, .9, 6.8, COL.stone, bx, .45, bz, Math.PI / 4, true);
      B.box(7.3, .16, 7.3, COL.stoneCap, bx, .94, bz, 0, false);
      B.box(7.3, .16, 7.3, COL.stoneCap, bx, .94, bz, Math.PI / 4, false);
      // 8 columnas esbeltas sosteniendo cubierta doble de madera y teja verde-azulada
      const colR = 3.1;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        const cx = bx + Math.cos(a) * colR, cz = bz + Math.sin(a) * colR;
        B.box(.32, 3.6, .32, COL.woodDk, cx, 2.7, cz, a, true);
        B.box(.48, .28, .48, COL.stoneCap, cx, 1.05, cz, a, false);
        if (i % 2 === 0) {
          B.box(.46, .56, .46, 0xfff0c8, cx, 4.18, cz, 0, true);
          WB.box(.54, .52, .54, 0xffe490, cx, 4.18, cz, 0, false, true);
        }
      }
      // cubierta escalonada en dos cuerpos + pináculo dorado
      B.box(8.8, .42, 8.8, COL.woodDk, bx, 4.68, bz, 0, true);
      B.box(8.8, .42, 8.8, COL.woodDk, bx, 4.68, bz, Math.PI / 4, true);
      B.box(7.2, .75, 7.2, COL.teal, bx, 5.25, bz, 0, true);
      B.box(7.2, .75, 7.2, COL.teal, bx, 5.25, bz, Math.PI / 4, true);
      B.box(4.4, .95, 4.4, COL.wood, bx, 6.08, bz, Math.PI / 4, true);
      B.box(2.2, .75, 2.2, COL.teal, bx, 6.85, bz, 0, true);
      B.box(.38, 1.25, .38, COL.gold, bx, 7.75, bz, 0, true, true);
      WB.box(2.6, .35, 2.6, 0xffe69c, bx, 4.42, bz, 0, false, true);
      // barra circular grindable rodeando todo el templete
      rail(arc(bx, bz, 4.85, 0, TAU, 1.32, 1.32, 16), false, true);
    }

    // pasarelas cortas conectando los paseos ±40 con los accesos de cada plaza (evitando estanque y templete)
    for (const u of [-80, 0, 80]) {
      for (const c of [-40, 40]) {
        const segs = [
          [u, c + (c < 0 ? -12.9 : 12.9), 6.2, 11.5],
          [c + (c < 0 ? -12.9 : 12.9), u, 11.5, 6.2],
          [u, c + (c < 0 ? 12.9 : -12.9), 6.2, 11.5],
          [c + (c < 0 ? 12.9 : -12.9), u, 11.5, 6.2],
        ];
        for (const [wx, wz, ww, wd] of segs) {
          if (zoneBusy(wx, wz, 2.5)) continue;
          B.box(ww, .016, wd, COL.sandLt, wx, .0192, wz, 0, false);
        }
      }
    }

    // ==================== 7. PÉRGOLAS DE MADERA EN MÁRGENES DE LOS PASEOS ====================
    const addPergola = (x, z, ry) => {
      if (footBusy(x, z, ry, 2.0, 4.8, .9) || zoneBusy(x, z, 4.2)) return false;
      placedZones.push({ x, z, hw: 3.6, hd: 3.6 });
      const cs = Math.cos(ry), sn = Math.sin(ry);
      const put = (w, h, d, c, lx, ly, lz, hull = true, glow = false) =>
        B.box(w, h, d, c, x + lx * cs + lz * sn, ly, z - lx * sn + lz * cs, ry, hull, glow);
      // suelo de losa + 6 pilares de cedro + vigas transversales + enredadera florida
      put(3.4, .016, 9.2, COL.sandLt, 0, .021, 0, false);
      for (const lx of [-1.45, 1.45]) {
        for (const lz of [-3.8, 0, 3.8]) {
          const px = x + lx * cs + lz * sn, pz = z - lx * sn + lz * cs;
          boxes.push({ x: px, z: pz, hw: .22, hd: .22, h: 3.3, floor: false });
          B.box(.3, 3.3, .3, COL.woodDk, px, 1.65, pz, ry, true);
          B.box(.46, .28, .46, COL.stone, px, .14, pz, ry, false);
        }
        put(.28, .28, 8.6, COL.wood, lx, 3.38, 0, true);
      }
      for (let lz = -3.8; lz <= 3.81; lz += 1.26) {
        put(3.7, .22, .24, COL.woodLt, 0, 3.6, lz, false);
      }
      // enredaderas verdes y flores trepadoras sobre el techo de la pérgola
      const rp = rngOf(x, z, 83);
      for (let k = -2; k <= 2; k++) {
        put(rp.rnd(1.6, 2.8), .32, 1.35, k % 2 ? 0x4ca64a : 0x5eba54, rp.rnd(-.3, .3), 3.82, k * 1.6, false);
        put(.32, .26, .32, rp.pick(SAKURA), rp.rnd(-1.1, 1.1), 4.02, k * 1.6 + rp.rnd(-.3, .3), false);
      }
      // dos farolillos cálidos colgando bajo la pérgola
      for (const lz of [-1.9, 1.9]) {
        const wx = x + lz * sn, wz = z + lz * cs;
        B.box(.42, .48, .42, 0xfff0c8, wx, 3.05, wz, 0, true);
        WB.box(.5, .48, .5, 0xffe490, wx, 3.05, wz, 0, false, true);
      }
      return true;
    };

    const pergolaSpots = [
      [-50.5, -20, 0], [50.5, 20, 0], [-29.5, 62, 0], [29.5, -62, 0],
      [-62, 29.5, Math.PI / 2], [62, -29.5, Math.PI / 2],
      [-20, -50.5, Math.PI / 2], [20, 50.5, Math.PI / 2],
    ];
    let nPerg = 0;
    for (const [px, pz, ry] of pergolaSpots) {
      if (nPerg >= 6) break;
      if (addPergola(px, pz, ry)) nPerg++;
    }

    // ==================== 8. FAROLAS DE GLOBO CÁLIDO, BANCOS Y JARDINERAS EN PASEOS ====================
    // Farolas de globo espaciadas a lo largo de los 4 paseos ±40 (borde del paseo a ±8.4 m)
    for (const c of [-40, 40]) {
      for (let s = -94; s <= 94; s += 26) {
        if (Math.abs(Math.abs(s) - 40) < 11) continue;
        for (const sd of [-1, 1]) {
          const lx = c + sd * 8.4, lz = s;
          if (!footBusy(lx, lz, 0, .9, .9, .8) && !zoneBusy(lx, lz, 1.2)) addParkGlobeLamp(lx, lz);
          const lx2 = s, lz2 = c + sd * 8.4;
          if (!footBusy(lx2, lz2, 0, .9, .9, .8) && !zoneBusy(lx2, lz2, 1.2)) addParkGlobeLamp(lx2, lz2);
        }
      }
    }

    // Bancos de madera y jardineras floridas junto a los paseos y cruces
    for (const c of [-40, 40]) {
      for (const s of [-68, -16, 16, 68]) {
        for (const sd of [-1, 1]) {
          const bx = c + sd * 8.6, bz = s;
          if (!footBusy(bx, bz, 0, 1.2, 2.1, .9) && !zoneBusy(bx, bz, 1.8)) {
            if (((s + c) & 16) === 0) addParkBench(bx, bz, sd > 0 ? -Math.PI / 2 : Math.PI / 2);
            else addFlowerPlanter(bx, bz, 0);
          }
          const bx2 = s, bz2 = c + sd * 8.6;
          if (!footBusy(bx2, bz2, Math.PI / 2, 1.2, 2.1, .9) && !zoneBusy(bx2, bz2, 1.8)) {
            if (((s - c) & 16) === 0) addParkBench(bx2, bz2, sd > 0 ? Math.PI : 0);
            else addFlowerPlanter(bx2, bz2, Math.PI / 2);
          }
        }
      }
    }

    // ==================== 9. BOSQUEDES DE CEREZOS SAKURA, ARBOLADO Y ARBUSTOS ====================
    // Comprueba que un punto cae sobre césped real (fuera de las 9 losas de skatepark, paseos ±40 y pista perimetral)
    const onHardSurface = (x, z, pad = 1.6) => {
      if (Math.abs(x) > 101.4 - pad || Math.abs(z) > 101.4 - pad) return true;
      if (Math.abs(Math.abs(x) - 40) < 7.5 + pad || Math.abs(Math.abs(z) - 40) < 7.5 + pad) return true;
      if (Math.abs(x) < 27.1 + pad && Math.abs(z) < 27.1 + pad) return true;
      const nearCell = (v) => Math.abs(v) < 21.5 + pad || Math.abs(Math.abs(v) - 80) < 21.5 + pad;
      return nearCell(x) && nearCell(z);
    };

    // Bosquecillos de cerezos en flor en las zonas verdes abiertas (registrados en fx.sakuras)
    const sakuraGroves = [
      // 12 glorietas verdes en las esquinas de los 4 cruces ±40
      [-53, -53], [-27, -53], [-53, -27], [53, -53], [27, -53], [53, -27],
      [-53, 53], [-27, 53], [-53, 27], [53, 53], [27, 53], [53, 27],
      // corredores verdes junto a los paseos (flanqueando las plazas)
      [-92, -53], [-68, -53], [68, 53], [92, 53], [-92, 53], [-68, 53], [68, -53], [92, -53],
      [-14, -53], [14, -53], [-14, 53], [14, 53],
      [-53, -92], [-53, -68], [-53, 68], [-53, 92], [53, -92], [53, -68], [53, 68], [53, 92],
      [-27, -92], [-27, -68], [27, -92], [27, -68], [-27, 68], [-27, 92], [27, 68], [27, 92],
    ];
    for (const [gx, gz] of sakuraGroves) {
      const tx = gx + R.rnd(-1.4, 1.4), tz = gz + R.rnd(-1.4, 1.4);
      if (onHardSurface(tx, tz, 1.3) || footBusy(tx, tz, 0, 1.5, 1.5, .85) || zoneBusy(tx, tz, 2.0)) continue;
      const sc = R.rnd(.92, 1.24);
      if (R.next() < .68) addSakura(tx, tz, sc);
      else addParkTree(tx, tz, sc, false);
    }

    // Relleno orgánico de árboles frondosos y arbustos con flores en las franjas de pradera libres
    let nExtra = 0;
    for (let tries = 0; tries < 180 && nExtra < 44; tries++) {
      const tx = R.rnd(-99, 99), tz = R.rnd(-99, 99);
      if (onHardSurface(tx, tz, 1.3)) continue;
      if (footBusy(tx, tz, 0, 1.4, 1.4, .85) || zoneBusy(tx, tz, 1.8)) continue;
      const roll = R.next();
      if (roll < .32) addSakura(tx, tz, R.rnd(.85, 1.15));
      else if (roll < .62) addParkTree(tx, tz, R.rnd(.85, 1.2), false);
      else addParkBush(tx, tz);
      nExtra++;
    }
  }

  return { P, floorPark, buildParkUnified };
}
