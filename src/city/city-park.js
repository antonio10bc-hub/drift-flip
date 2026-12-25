// Drift Flip · PARQUE: Gran Parque Central unificado y Skatepark Olímpico.
// árboles y arbustos de la pradera, congelados donde estaban: [0 cerezo · 1 árbol · 2 arbusto, x, z, tamaño]
// eje del recorrido (DISENO.md §3.6): en su pasillo, 7,5 m a cada lado, no se pone mobiliario ni árboles
const ROUTE = [[-48, -80, 72, -80], [72, -80, 80, -60], [80, -60, 80, 57], [80, 57, 57, 80], [57, 80, -106, 80]];
const TREES = [
  [1, -53.895, -53.235, 1.197], [0, -27.852, -52.382, 1.077], [0, -51.904, -27.233, 1.208], [0, 52.3, -53.915, 0.981], [0, 27.412, -52.767, 1.145],
  [0, 52.433, -26.435, 1.09], [0, -52.866, 53.257, 1.025], [0, -27.183, 54.175, 1.22], [1, -54.158, 27.727, 1.075], [0, 51.95, 52.103, 1.159],
  [1, 27.122, 53.95, 1.224], [0, 67, 54.195, 1.122], [1, 91.218, 52.547, 1.111], [0, -90.893, 52.742, 1.025], [0, 69.144, -52.4, 1.162],
  [0, 91.063, -54.121, 1.038], [0, -14.129, -51.792, 1.123], [1, -13.101, 52.922, 0.921], [1, 14.796, 53.361, 0.979], [0, -53.888, -67.124, 1.162],
  [0, -51.608, 91.547, 1.124], [1, 52.911, -90.614, 1.234], [1, 52.434, -68.351, 0.964], [0, 54.255, 66.68, 1.088], [1, 52.556, 92.506, 1.042],
  [0, -25.654, -67.766, 1.191], [0, 25.655, -92.302, 0.936], [0, -26.81, 91.416, 1.043], [0, 26.724, 69.314, 1.153], [0, 26.561, 90.861, 0.939],
  [2, -87.531, 56.386, 1], [2, -54.516, 11.813, 1], [0, -50.78, 98.702, 1.103], [0, -53.293, -91.518, 0.887], [1, 52.715, 70.259, 0.887],
  [2, -89.117, -28.091, 1], [1, -97.373, -25.441, 0.882], [1, -65.567, 55.126, 1.022], [0, -87.921, 24.964, 0.968], [1, 30.926, -84.916, 1.028],
  [2, -50.016, 24.81, 1], [2, 51.56, 6.425, 1], [0, -8.269, -51.644, 1.078], [0, -29.31, 25.236, 0.948], [0, -20.235, -56.945, 0.906],
  [1, -86.888, 29.057, 1.161], [2, -86.9, -22.854, 1], [1, -50.136, -4.556, 0.976], [2, -90.327, -30.448, 1], [2, -10.552, 50.926, 1],
  [2, 59.064, 23.648, 1], [0, -56.359, 9.365, 1.051], [0, 62.32, 52.793, 1.038],
];
export function createPark(ctx) {
  const {
    B, BR, WB, boxes, rails, list, fx,
    setT, getK, setK, W, WY,
    solid, decoR, deco, shadow, ramp, qp, rail, arc, platform, brk, cone, tree, getPF, getT,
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

  // galones de luz en el suelo hacia la pieza: los mismos que guían en la primera partida
  const guide = (z0, n) => { for (let i = 0; i < n; i++) for (const k of [-1, 1]) decoR(.5, .05, 2.6, 0x35d8ff, k * .95, .04, z0 + i * 3, -k * .75, false, true); };
  // costado de una zona recta: árbol, jardinera, banco y farola, siempre fuera de la línea de marcha
  const flank = (sd, z0, z1, x = 15) => {
    const m = (z0 + z1) / 2; tree(sd * (x + 2), z0, 1.1); tree(sd * (x + 2), z1, .95);
    skatePlanter(sd * (x + 1), m - 4, 3, 4.4, 0, sd > 0 ? COL.coral : COL.teal, false); skateBench(sd * (x + 1), m + 4, sd > 0 ? -Math.PI / 2 : Math.PI / 2, 4.4); localGlobeLamp(sd * (x + 3), m);
  };
  const quarter = r => { const p = [...Array(13)].map((_, i) => { const a = Math.PI - i / 12 * Math.PI / 2; return [23 + Math.cos(a) * r, -23 + Math.sin(a) * r]; }); return p.slice(1).map((b, i) => [p[i], b]); };
  // casa de ladrillo hueca: se rompe entera al tocarla (casa: src/city/smash.js) y vuelve a estar en pie al rato
  // (el tejado y los costados van a trozos: al romperse, ninguno tapa la cámara)
  const brickHouse = (lx, lz) => {
    const Wd = 11, D = 6, H = 3.9, cols = [0xc8553d, 0xd8694c, 0xb84a36], nx = 6, ny = 4;
    brk(lx, lz, 6.4, H + 2.8, [0xc8553d, 0xf4f4ec, 0x3a6ea8], (Bt, X, Z) => {
      const T = getT(), c = Math.cos(T.rho), s = Math.sin(T.rho), put = (w, h, d, col, x, y, z, hull = true, glow = false) => Bt.box(w, h, d, col, X + x * c + z * s, y, Z - x * s + z * c, T.rho, hull, glow);
      for (const f of [-1, 1]) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        if (j < 3 && (i === 2 || i === 3)) continue;                                                // hueco de la puerta
        put(Wd / nx - .06, H / ny - .06, .7, cols[(i * 7 + j * 5) % 3], (i - (nx - 1) / 2) * Wd / nx, (j + .5) * H / ny, f * (D / 2 - .35));
      }
      for (const e of [-1, 1]) { for (let j = 0; j < 2; j++) for (const k of [-1, 1]) put(.7, H / 2 - .04, D / 2 - .74, cols[j], e * (Wd / 2 - .35), H * (j + .5) / 2, k * (D / 4 - .35)); put(1.5, 1.2, .3, 0x9fdcff, e * 3.7, 2.1, -D / 2, false); put(1.8, .2, .4, 0xf4f4ec, e * 3.7, 1.42, -D / 2 - .02, false); }
      put(3.5, 2.85, .3, 0x3a6ea8, 0, 1.43, -D / 2 + .3); put(.3, .3, .3, 0xf2c230, 1.2, 1.4, -D / 2 + .1, false);
      const tiles = (w, h, d, col, y, n, m) => { for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) put(w / n - .04, h, d / m - .04, col, (i - (n - 1) / 2) * w / n, y, (j - (m - 1) / 2) * d / m); };
      tiles(Wd + 1, .35, D + 1, 0xf4f4ec, H + .15, 4, 3);
      for (let i = 0; i < 3; i++) tiles(Wd + .6 - i * .1, .75, (D + .4) * (1 - i * .32), i % 2 ? 0x3f5a7a : 0x4c6a8c, H + .65 + i * .7, 4, i < 2 ? 2 : 1);
      put(1, 1.9, 1, cols[2], 3.4, H + 2, 1);
    });
    const o = list[list.length - 1], odd = getT().odd; Object.assign(o, { casa: true, hw: (odd ? D : Wd) / 2, hd: (odd ? Wd : D) / 2 });
  };

  // ---------- PIEZAS DEL SKATEPARK OLÍMPICO ----------
  const P = {
    barras: { t: 'S', f() {
      ramp(0, -14, 0, 6, 7, 1.5);
      rail([[-7, -20, 1], [-5, 0, 1], [-8, 22, 1]]);
      rail([[7, -20, 1.3], [8, 22, 1.3]]);
      for (let i = 0; i < 6; i++) cone(i % 2 ? 4.6 : -4.6, 4 + i * 4);   // un pasillo, no un eslalon: tras la primera partida se aparece justo aquí y el coche tiene que caber de sobra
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

    // ---- las seis del circuito, la primera carrera del juego (DISENO.md §3.6): una cosa por zona, grande y en línea con la siguiente ----
    recta: { t: 'S', exact: true, noScatter: true, f() {   // 1 · una sola barra, como la primera de la primera partida, en línea con la de la calle
      const [x, z] = W(0, -36); Object.assign(getPF(), { entry: { x, z, yaw: getT().rho }, exitAt: W(0, 27), linkKind: 'puente' });
      rail([[0, -14, 1.2], [0, 22, 1.2]]).straight = true;
      guide(-26, 3);
      for (const sd of [-1, 1]) {
        deco(.4, .016, 38, sd > 0 ? COL.coral : COL.teal, sd * 7, .028, 1, 0, false);
        flank(sd, -15, 15);
      }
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

    rampas: { t: 'S', exact: true, noScatter: true, f() {   // 3 · dos rampas opuestas, anchas; la mesa de en medio evita quedarse corto
      ramp(0, -21, 0, 14, 15, 3.4);
      solid(13, 3.05, 12, COL.conc, 0, 0, 0, true, true);
      ramp(0, 21, Math.PI, 14, 15, 3.4);
      deco(12.4, .05, 11.4, COL.teal, 0, 3.07, 0, 0, false);
      for (const z of [-2.6, 0, 2.6]) for (const k of [-1, 1]) decoR(.7, .05, 4.4, COL.stoneCap, k * 1.45, 3.11, z, -k * .75, false);
      for (const sd of [-1, 1]) { deco(.3, 1, 11.6, sd > 0 ? COL.coral : COL.gold, sd * 6.55, 1.6, 0, 0, false); flank(sd, -14, 14, 13); }
    } },

    curva: { t: 'T', exact: true, noScatter: true, f() {   // 4 · una sola barra que gira y te deja delante del salto
      rail([[0, -27, 1.2], ...arc(23, -23, 23, Math.PI, Math.PI / 2, 1.2, 1.2, 16), [33, 0, 1.2]]).straight = true;
      for (const [r, c] of [[15.5, COL.coral], [30.5, COL.teal]]) for (const [a, b] of quarter(r)) decoR(.4, .016, Math.hypot(b[0] - a[0], b[1] - a[1]) + .1, c, (a[0] + b[0]) / 2, .028, (a[1] + b[1]) / 2, Math.atan2(b[0] - a[0], b[1] - a[1]), false);
      tree(-16, 16, 1.2); tree(-17, 3, 1); tree(-3, 17, 1); skatePlanter(-10, 10, 4, 4, 0, COL.gold, false);
      skateBench(-14, -10, Math.PI / 2, 4.4); skateBench(10, 14, Math.PI, 4.4); skatePlanter(15, -15, 4, 4, 0, COL.coral, false);
      localGlobeLamp(-17, -17); localGlobeLamp(17, 17);
    } },

    mega: { t: 'S', exact: true, noScatter: true, f() {   // 5 · el salto: dos rampas igual de altas y una barra de labio a labio
      const H = 5.2, L = 14, G0 = 3.5;   // hueco de 7 m: por el centro lo salva la barra a cualquier velocidad; por el borde, desde unos 60 km/h
      for (const sd of [-1, 1]) {
        ramp(0, sd * (G0 + L), sd > 0 ? Math.PI : 0, 13, L, H);
        rail([[sd * 10, -9, 1.2], [sd * 10, 13, 1.2]]);
        // andamiaje y paneles de los costados
        for (const e of [-1, 1]) {
          for (const [z, h] of [[G0 + .7, H - .3], [G0 + 5, H * .62], [G0 + 9, H * .32]]) decoR(.34, h, .34, COL.steel, sd * 6.7, h / 2, e * z, 0, true);
          deco(.28, 1.5, 7, sd > 0 ? COL.coral : COL.navy, sd * 6.75, 1.5, e * (G0 + 4), 0, false);
          deco(.32, .35, 7.1, COL.gold, sd * 6.77, 2.4, e * (G0 + 4), 0, false);
        }
        stadiumFloodPole(sd * 17, 0, 15.5, sd > 0 ? -Math.PI / 2 : Math.PI / 2, sd > 0);
        skatePlanter(sd * 16.5, -14, 3, 4, 0, sd > 0 ? COL.coral : COL.teal, false);
        skatePlanter(sd * 16.5, 14, 3, 4, 0, COL.gold, false);
      }
      rail([[0, -G0 - .2, H + .7], [0, 0, H + .55], [0, G0 + .2, H + .7]]).straight = true;
      for (const u of [3, 6, 9]) deco(5, .08, .55, u === 6 ? COL.coral : COL.gold, 0, H * u / L + .22, -G0 - L + u, 0, false, true);
      deco(12, .016, 8, COL.gold, 0, .028, 0, 0, false);
    } },

    casa: { t: 'S', exact: true, noScatter: true, f() {   // 6 · la meta: una casa de ladrillo que se atraviesa, como la pared de la primera partida
      guide(-34, 3);
      brickHouse(0, -19);
      const k = getK();
      for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) decoR(1.4 * k, .016, 1.4 * k, (i + j) % 2 ? COL.iron : 0xf4f4ec, (i - 5.5) * 1.4, .028, -9 + j * 1.4, 0, false);   // línea de meta
      for (const sd of [-1, 1]) flank(sd, -3, 17, 14);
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

    // 4 lados del muro perimetral con portales amplios de 24 m en 0 y ±40 (más el paso al centro en +80 Norte y, al Oeste, la entrada en -80 y la salida del circuito en +80)
    const sides = [
      { fixed: -WALL, alongX: true,  gates: [[-40, 24, false], [0, 24, true], [40, 24, false]] },
      { fixed:  WALL, alongX: true,  gates: [[-40, 24, false], [0, 24, true], [40, 24, false], [80, 22, false]] },
      { fixed: -WALL, alongX: false, gates: [[-80, 22, false], [-40, 24, false], [0, 24, true], [40, 24, false], [80, 22, false]] },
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
    const onRoute = (x, z) => ROUTE.some(([ax, az, bx, bz]) => { const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - ax - dx * t, z - az - dz * t) < 7.5; });
    const inZone = (x, z, r) => placedZones.some(z0 => Math.abs(x - z0.x) < z0.hw + r && Math.abs(z - z0.z) < z0.hd + r), zoneBusy = (x, z, r) => onRoute(x, z) || inZone(x, z, r);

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
    const bandCands = [[0, 52.9], [0, -52.9]];   // fuera del recorrido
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
          if (inZone(wx, wz, 2.5)) continue;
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
      [20, 50.5, Math.PI / 2],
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
    for (const [k, x, z, sc] of TREES) {
      const r = k === 2 ? 1.4 : 1.5; if (footBusy(x, z, 0, r, r, .85) || zoneBusy(x, z, 1.8)) continue;
      if (k === 0) addSakura(x, z, sc); else if (k === 1) addParkTree(x, z, sc, false); else addParkBush(x, z);
    }
  }

  return { P, floorPark, buildParkUnified };
}
