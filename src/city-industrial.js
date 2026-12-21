// Drift Flip · POLÍGONO: complejo industrial pesado, refinería, fundición y puentes de tuberías.
export function createIndustrial(ctx) {
  const {
    B, WB, boxes, anchors, fx,
    setT, getK, setK, W, Wr, WY, getPF,
    solid, decoR, deco, shadow, ramp, rail, arc, crates, drums, vaseTable, roof, chimney,
    IN, TAU, rnd, shade, createRng, footBusy, laneNear,
  } = ctx;

  // Paleta industrial unificada (refinería, fundición y acero estructural)
  const STEEL_DK = 0x323842;
  const STEEL_MD = 0x4a5260;
  const STEEL_LT = 0x707a88;
  const SILVER   = 0xcad0d8;
  const SILVER_L = 0xdce2ea;
  const HAZ_YEL  = 0xf2c230;
  const HAZ_ORG  = 0xe88a24;
  const RED_IND  = 0xc83a2e;
  const TEAL_PIP = 0x2a9498;
  const CONC_DK  = 0x565a62;
  const CONC_MD  = 0x747880;
  const BRICK_C  = 0x8c5042;
  const BRICK_DK = 0x6b3a30;
  const SODIUM   = 0xffe296;
  const AMBER    = 0xffa838;

  // Helpers locales para piezas (usan el marco T/K activo y cero Math.random global)
  const wbLocal = (w, h, d, c, x, y, z, ry = 0) => {
    const [X, Z] = W(x, z);
    WB.box(w, h, d, c, X, y, Z, WY(ry), false, true);
  };
  const addLadderLocal = (x, z, y0, y1, sideX, sideZ) => {
    const K = getK();
    const lx = x + sideX / K, lz = z + sideZ / K, h = y1 - y0, yc = (y0 + y1) / 2;
    const alongX = Math.abs(sideZ) > Math.abs(sideX);
    for (const s of [-.24, .24]) {
      decoR(.09, h, .09, STEEL_DK, lx + (alongX ? s / K : 0), yc, lz + (alongX ? 0 : s / K), 0, false);
    }
    for (let y = y0 + .7; y < y1 - .3; y += 1.4) {
      decoR(alongX ? .54 : .12, .08, alongX ? .12 : .54, STEEL_LT, lx, y, lz, 0, false);
    }
    // aros de jaula de seguridad en el tramo alto
    for (let y = Math.max(y0 + 3.2, 4); y < y1 - .4; y += 2.6) {
      decoR(alongX ? .82 : .72, .12, alongX ? .72 : .82, STEEL_MD, lx + (sideX ? Math.sign(sideX) * .28 / K : 0), y, lz + (sideZ ? Math.sign(sideZ) * .28 / K : 0), 0, false);
    }
  };

  // ===================== 4 PIEZAS DEL CIRCUITO POLÍGONO =====================
  const Q = {
    // [2,2] Nave pesada de turbinas/calderas con tejado transitable y muro de giro 90° iluminado
    tejados: { t: 'T', f() {
      setK(1);
      ramp(-3, -25, 0, 10, 10, 6, 0, [0x8c8e94, 0xe8c870], false);
      // barandilla lateral de seguridad en la rampa de subida
      for (const sx of [-8.2, 2.2]) {
        for (let k = 0; k < 4; k++) {
          const z = -23.5 + k * 2.5, y = (k + .6) * 1.45;
          decoR(.22, 1.0, .22, HAZ_YEL, sx, y + .3, z, 0, false);
        }
      }
      roof(0, -1, 32, 28, 6, 0x868a92);

      // Muro gigante de giro 90° (conserva boxes.at(-1).turn intacto justo tras solid!)
      solid(20, 14, 4, 0xd83a4a, 0, 11, 6);
      const [ax, az] = Wr(0, 0), [bx, bz] = Wr(1, 0);
      boxes.at(-1).turn = [Math.round(bx - ax), Math.round(bz - az)];
      for (const y of [9, 15]) decoR(20.1, .8, 4.1, 0xf4f4e8, 0, y, 11, 0, false);
      for (const cx of [-7, -1, 5]) for (let k = -3; k <= 3; k++) decoR(.7, .7, .2, HAZ_YEL, cx - Math.abs(k) * .5, 12 + k * .5, 8.88, 0, false, true);

      // Marco estructural de acero, contrafuertes traseros, focos y balizas en el muro de giro
      decoR(20.5, .45, 4.4, STEEL_DK, 0, 20.18, 11, 0, false);
      for (const sx of [-10.1, 10.1]) decoR(.42, 14.2, 4.3, STEEL_DK, sx, 13.1, 11, 0, false);
      for (const bx0 of [-7.5, -2.5, 2.5, 7.5]) {
        decoR(.48, 12.6, 1.3, STEEL_MD, bx0, 12.3, 13.5, 0, false);                                 // contrafuerte trasero
        decoR(.42, 7.2, 1.9, STEEL_DK, bx0, 9.6, 13.9, 0, false);
        // brazos de focos iluminando las flechas amarillas
        decoR(.2, .2, 1.9, STEEL_DK, bx0, 20.45, 9.8, 0, false);
        decoR(1.15, .32, .52, STEEL_DK, bx0, 20.38, 8.8, 0, false);
        decoR(.95, .18, .36, SODIUM, bx0, 20.22, 8.8, 0, false, true);
        wbLocal(1.1, .28, .44, SODIUM, bx0, 20.2, 8.8);
      }
      for (const sx of [-9.6, 9.6]) {
        decoR(.36, .65, .36, STEEL_DK, sx, 20.65, 11, 0, false);
        const [BX, BZ] = W(sx, 11);
        fx.beacons.push([BX, 21.25, BZ]);
      }

      // Fachada de nave industrial de turbinas: chapa ondulada, ventanas altas (WB) y muelle de carga
      for (let z = -13; z <= 11; z += 3.2) {
        for (const sx of [-1, 1]) decoR(.24, 5.4, .34, STEEL_MD, sx * 16.12, 3.0, z, 0, false);     // nervios de chapa
      }
      for (let x = -14; x <= 14; x += 3.5) {
        if (x < -8.5 || x > 2.5) decoR(.34, 5.4, .24, STEEL_MD, x, 3.0, -15.12, 0, false);          // cara frontal (libre la rampa)
        decoR(.34, 5.4, .24, STEEL_MD, x, 3.0, 13.12, 0, false);                                    // cara trasera
      }
      // ventanas de claristorio industrial (brillan cálidas de noche en WB)
      for (const sx of [-1, 1]) {
        for (const z of [-10, -3, 4, 10]) {
          decoR(.16, 1.35, 4.4, 0x24364c, sx * 16.08, 4.55, z, 0, false);
          decoR(.18, .14, 4.6, STEEL_DK, sx * 16.12, 5.26, z, 0, false);
          decoR(.18, .14, 4.6, STEEL_DK, sx * 16.12, 3.84, z, 0, false);
          wbLocal(.22, 1.12, 4.1, SODIUM, sx * 16.14, 4.55, z);
        }
      }
      for (const x of [-12, 8]) {
        decoR(5.4, 1.35, .16, 0x24364c, x, 4.55, -15.08, 0, false);
        wbLocal(5.0, 1.12, .22, SODIUM, x, 4.55, -15.14);
      }
      // puerta enrollable de servicio en el lateral oeste + franja de aviso
      decoR(.22, 3.6, 4.6, 0x2a303c, -16.12, 1.9, -4, 0, false);
      decoR(.26, 2.2, 4.2, 0x9aa2ae, -16.16, 2.6, -4, 0, false);
      decoR(.34, .35, 5.0, HAZ_YEL, -16.22, 3.85, -4, 0, false);
      wbLocal(.24, 1.1, 3.8, AMBER, -16.2, 1.1, -4);

      // Extractores de turbina y bastidor técnico en el borde oeste del tejado (zona de rodadura 100% libre)
      for (const vz of [-11, -3, 5]) {
        decoR(2.2, .95, 2.4, STEEL_LT, -14.4, 6.75, vz, 0, true);
        decoR(1.6, .55, 1.8, STEEL_DK, -14.4, 7.45, vz, 0, false);
        decoR(1.9, .18, 2.1, HAZ_YEL, -14.4, 7.12, vz, 0, false);
      }
      // peto de pasarela amarilla en el borde oeste del tejado
      decoR(.16, .16, 25.6, HAZ_YEL, -15.75, 7.05, -1, 0, false);
      for (let z = -13; z <= 11; z += 4) decoR(.16, .95, .16, STEEL_DK, -15.75, 6.62, z, 0, false);

      // Colector de vapor exterior que conecta la nave de calderas con la gran chimenea (-21, 20)
      decoR(1.2, 1.2, 18, SILVER, -17.3, 4.8, 3, 0, true);
      for (const z of [-4, 2, 8]) decoR(1.42, 1.42, .34, RED_IND, -17.3, 4.8, z, 0, false);
      decoR(.42, 4.4, .42, STEEL_DK, -17.3, 2.2, -4, 0, false);
      decoR(.42, 4.4, .42, STEEL_DK, -17.3, 2.2, 8, 0, false);
      // conducto inclinado de humos hacia la base de la chimenea
      decoR(1.5, 1.45, 8.8, STEEL_MD, -19.15, 5.0, 16.0, -.43, true);

      const [sx, sz] = W(30, 5);
      anchors.push({ type: 'bigsign', x: sx, z: sz, y: 3.3, yaw: WY(Math.PI / 2) });
      getPF().noLinkOut = true;

      // Chimenea industrial reforzada con galerías circulares, escalera y baliza
      chimney(-21, 20, 30);
      decoR(4.2, 1.6, 4.2, CONC_DK, -21, .8, 20, 0, false);
      decoR(4.3, .38, 4.3, HAZ_YEL, -21, 1.75, 20, 0, false);
      for (const gy of [14, 24]) {
        decoR(4.8, .3, 4.8, STEEL_DK, -21, gy, 20, 0, false);
        decoR(5.0, .14, 5.0, HAZ_YEL, -21, gy + .85, 20, 0, false);
        wbLocal(.35, .35, .35, AMBER, -18.7, gy + .45, 20);
      }
      addLadderLocal(-21, 20, 2, 29.2, 1.7, 0);
      { const [CX, CZ] = W(-21, 20); fx.beacons.push([CX, 31.6, CZ]); }
      drums(-22, -22);
    } },

    // [3,2] Torre de destilación / craqueo catalítico de refinería con pasarelas, tuberías y antorcha superior
    torre: { t: 'T', f() {
      const K = getK();
      // Núcleo de colisión idéntico (8x22x8 en -12,12) vestido como columna cilíndrica octogonal de acero
      solid(8, 22, 8, SILVER, -12, 12);
      deco(7.4, 21.8, 7.4, SILVER_L, -12, 11.0, 12, Math.PI / 4, false);                             // camisa a 45° (silueta cilíndrica)

      // Plinto industrial de hormigón con bandas de peligro en la base
      deco(9.3, 2.2, 9.3, CONC_DK, -12, 1.1, 12, 0, false);
      deco(8.8, 2.1, 8.8, CONC_MD, -12, 1.05, 12, Math.PI / 4, false);
      deco(9.5, .45, 9.5, HAZ_YEL, -12, 2.15, 12, 0, false);

      // Bandas de identificación de refinería (rojo/blanco)
      for (const [ry, col] of [[10.5, RED_IND], [17.8, RED_IND], [19.0, 0xf4f4ec]]) {
        deco(8.25, 1.15, 8.25, col, -12, ry, 12, 0, false);
        deco(7.65, 1.15, 7.65, col, -12, ry, 12, Math.PI / 4, false);
      }

      // Anillos de pasarela metálica cada 5 m (dentro de 9,6 local -> holgura total con la barra espiral de radio 8!)
      for (const py of [5, 10, 15, 20]) {
        deco(9.5, .36, 9.5, STEEL_DK, -12, py, 12, 0, false);                                       // rejilla de plataforma
        deco(9.1, .34, 9.1, STEEL_MD, -12, py, 12, Math.PI / 4, false);
        deco(9.7, .16, 9.7, HAZ_YEL, -12, py + .88, 12, 0, false);                                  // barandilla amarilla
        for (const sx of [-4.6, 4.6]) for (const sz of [-4.6, 4.6]) {
          deco(.22, .95, .22, STEEL_DK, -12 + sx, py + .45, 12 + sz, 0, false);
        }
        // luces de estado ámbar/naranja en los 4 costados (brillan de noche)
        for (const [ox, oz] of [[4.75, 0], [-4.75, 0], [0, 4.75], [0, -4.75]]) {
          decoR(.32, .32, .32, AMBER, -12 + ox, py + .48, 12 + oz, 0, false, true);
          wbLocal(.44, .44, .44, AMBER, -12 + ox, py + .48, 12 + oz);
        }
      }

      // Tuberías verticales de presión abrazando el núcleo de la columna (4 costados)
      for (const [ox, oz, col, w] of [
        [4.35, 1.4, HAZ_YEL, .52], [4.35, -1.4, SILVER_L, .62],
        [-4.35, 1.2, TEAL_PIP, .55], [-4.35, -1.2, RED_IND, .48],
        [1.3, 4.35, SILVER_L, .56], [-1.3, -4.35, HAZ_ORG, .52],
      ]) {
        decoR(w, 20.6, w, col, -12 + ox, 11.5, 12 + oz, 0, false);
        for (const fy of [6.5, 12.5, 18.5]) decoR(w + .18, .24, w + .18, STEEL_DK, -12 + ox, fy, 12 + oz, 0, false);
      }

      // Cúpula superior de destilación + alta chimenea-antorcha (flare stack) hasta 37,5 m
      deco(8.6, .65, 8.6, STEEL_DK, -12, 22.3, 12, 0, false);
      deco(5.8, 4.2, 5.8, SILVER, -12, 24.6, 12, 0, true);
      deco(5.4, 4.1, 5.4, SILVER_L, -12, 24.6, 12, Math.PI / 4, false);
      deco(6.6, .4, 6.6, STEEL_DK, -12, 26.8, 12, 0, false);
      deco(6.7, .14, 6.7, HAZ_YEL, -12, 27.55, 12, 0, false);
      // mástil de antorcha
      deco(1.6, 10.6, 1.6, STEEL_DK, -12, 32.1, 12, 0, true);
      deco(1.85, 1.1, 1.85, RED_IND, -12, 34.4, 12, 0, false);
      deco(1.85, 1.1, 1.85, 0xf4f4ec, -12, 35.8, 12, 0, false);
      deco(2.2, .45, 2.2, STEEL_MD, -12, 37.3, 12, 0, false);
      // llama piloto incandescente en la punta de la antorcha + humo + chispas + baliza
      decoR(.95, 1.1, .95, 0xff7a20, -12, 38.05, 12, .4, false, true);
      wbLocal(1.25, 1.35, 1.25, 0xffaa38, -12, 38.1, 12, .4);
      {
        const [TX, TZ] = W(-12, 12);
        fx.beacons.push([TX, 38.9, TZ]);
        fx.chimneys.push([TX, 38.6, TZ, .82]);
        fx.furnaces.push([TX, 38.1, TZ]);
      }

      // Intercambiadores de calor horizontales en esquina despejada (-22, -19)
      for (const sz of [-22, -16]) {
        solid(8.5, 3.0, 2.8, SILVER, -21, sz);
        deco(8.2, 2.6, 2.95, SILVER_L, -21, 1.8, sz, 0, false);
        deco(1.1, 3.1, 3.0, RED_IND, -18.5, 1.8, sz, 0, false);
        for (const sx of [-24, -18]) deco(1.1, 1.2, 3.1, CONC_DK, sx, .6, sz, 0, false);
      }
      // puente de tubos conectando los intercambiadores hacia la torre
      deco(1.4, .55, 12, STEEL_MD, -21, 4.4, -10, 0, false);
      deco(.45, .45, 12, HAZ_YEL, -21.4, 4.9, -10, 0, false);
      deco(.45, .45, 12, TEAL_PIP, -20.6, 4.9, -10, 0, false);

      // Barra espiral intacta con su hub y exitAt
      {
        const r = rail([...arc(-12, 12, 8, 0, Math.PI * 5.5, 1.3, 20, 90), [8, 4, 11], [29, 4, 1.3]]);
        const [hx, hz] = W(-12, 12);
        r.hub = { x: hx, z: hz, hw: 4 * K, r: 8 * K + 1 };
        getPF().exitAt = W(29, 4);
      }
      ramp(-4, -8, 0, 5, 5, 1.2);
      chimney(22, 24, 34);
      decoR(3 * K + 1.4, .32, 3 * K + 1.4, STEEL_DK, 22, 21, 24, 0, false);
      decoR(3 * K + 1.5, .14, 3 * K + 1.5, HAZ_YEL, 22, 21.8, 24, 0, false);
      addLadderLocal(22, 24, 2, 33, -1.65, 0);
      { const [CX, CZ] = W(22, 24); fx.beacons.push([CX, 35.6, CZ]); }
      crates(20, -22);
    } },

    // [3,3] Patio de chatarra pesada, grúa imán reforzada, caseta de control y subestación eléctrica
    grua: { t: 'T', f() {
      const K = getK();
      ramp(0, -24, 0, 8, 9, 3.2, 0, [0x8c8e94, 0xe8c870]);
      const [mx, mz] = W(-20, 17), [gx, gz] = W(0, -3);

      // Mástil de la grúa imán reforzado con lastre de hormigón y celosía de acero (libre por encima de 31 m para la cabina móvil)
      solid(3.2 / K, 34, 3.2 / K, 0xe8b02e, -20, 17);
      for (let y = 4; y < 34; y += 6) decoR(3.3, 1, 3.3, RED_IND, -20, y, 17, 0, false);
      // zapata con bloques de lastre de hormigón
      solid(6.8 / K, 2.2, 6.8 / K, CONC_DK, -20, 17);
      decoR(7.0, .38, 7.0, HAZ_YEL, -20, 2.25, 17, 0, false);
      for (const sx of [-2.3, 2.3]) for (const sz of [-2.3, 2.3]) {
        decoR(1.9, 1.7, 1.9, CONC_MD, -20 + sx / K, 1.15, 17 + sz / K, 0, true);
      }
      // perfiles de esquina, arriostramientos de celosía y escalera en el mástil
      for (const sx of [-1.66, 1.66]) for (const sz of [-1.66, 1.66]) {
        decoR(.26, 28.5, .26, STEEL_DK, -20 + sx / K, 16.5, 17 + sz / K, 0, false);
      }
      for (let y = 5.5; y <= 29.5; y += 3) {
        decoR(3.55, .22, 3.55, STEEL_DK, -20, y, 17, 0, false);
      }
      addLadderLocal(-20, 17, 2.4, 30.2, -1.85, 0);
      fx.beacons.push([mx, 42.3, mz]);

      // Caseta elevada acristalada del operador de grúa junto al mástil (-24, 8) mirando a la zona del imán
      shadow(5.4, 5.0, -24, 8);
      solid(4.6 / K, 3.8, 4.2 / K, CONC_MD, -24, 8);                                                // sala técnica inferior
      decoR(4.8, .35, 4.4, CONC_DK, -24, .18, 8, 0, false);
      decoR(5.4, 3.0, 4.8, STEEL_MD, -24, 5.3, 8, 0, true);                                         // cabina elevada en voladizo
      decoR(5.55, .36, 4.95, HAZ_YEL, -24, 3.95, 8, 0, false);
      decoR(5.52, 1.45, 3.8, 0x22466c, -24, 5.45, 8, 0, false);                                     // ventanal panorámico
      decoR(4.4, 1.45, 4.92, 0x22466c, -24, 5.45, 8, 0, false);
      wbLocal(5.6, 1.22, 3.5, SODIUM, -24, 5.45, 8);
      wbLocal(4.1, 1.22, 5.0, SODIUM, -24, 5.45, 8);
      decoR(5.8, .3, 5.2, STEEL_DK, -24, 6.9, 8, 0, false);                                         // visera tejado
      decoR(1.4, .75, 1.2, SILVER, -24, 7.42, 8.6, 0, false);                                       // climatizador
      { const [CX, CZ] = W(-24, 8); fx.beacons.push([CX, 7.9, CZ]); }

      // Zona objetivo del imán (0, -3): anillo exterior amarillo + anillo interior luminoso + 4 balizas bajas
      decoR(12.2, .016, 12.2, 0x3a404a, 0, .032, -3, Math.PI / 8, false);
      decoR(12.2, .016, 12.2, 0x3a404a, 0, .032, -3, 0, false);
      for (let i = 0; i < 24; i++) {
        const a = i / 24 * TAU;
        decoR(.5, .05, 2.2, HAZ_YEL, Math.cos(a) * 7 / K, .04, -3 + Math.sin(a) * 7 / K, -a, false);
      }
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * TAU;
        const rx = Math.cos(a) * 5.2 / K, rz = -3 + Math.sin(a) * 5.2 / K;
        decoR(.34, .055, 1.45, i % 2 ? AMBER : HAZ_YEL, rx, .044, rz, -a, false, true);
        if (i % 2 === 0) wbLocal(.4, .07, 1.5, AMBER, rx, .048, rz, -a);
      }
      decoR(4.6, .04, .34, HAZ_YEL, 0, .042, -3, 0, false);                                         // mira central
      decoR(.34, .04, 4.6, HAZ_YEL, 0, .042, -3, 0, false);
      for (const [bx0, bz0] of [[6.2, 6.2], [-6.2, 6.2], [6.2, -6.2], [-6.2, -6.2]]) {
        decoR(.42, .55, .42, STEEL_DK, bx0 / K, .28, -3 + bz0 / K, 0, false);
        decoR(.34, .22, .34, AMBER, bx0 / K, .62, -3 + bz0 / K, 0, false, true);
        wbLocal(.42, .28, .42, AMBER, bx0 / K, .64, -3 + bz0 / K);
      }

      // Subestación eléctrica en la esquina SE despejada (-19, -18)
      {
        const sx = -19, sz = -18;
        decoR(10.8, .28, 9.6, CONC_MD, sx, .14, sz, 0, false);                                      // losa de subestación
        for (const dx of [-2.7, 2.7]) {
          const tx = sx + dx / K;
          shadow(3.6, 3.0, tx, sz);
          solid(3.0 / K, 3.2, 2.4 / K, 0x626c78, tx, sz);                                           // transformador HV
          // aletas radiadoras laterales
          for (const fz of [-.9, -.3, .3, .9]) decoR(3.45, 2.3, .22, 0x48505c, tx, 1.65, sz + fz / K, 0, false);
          // depósito conservador de aceite superior
          decoR(2.6, .78, .82, 0x7c8692, tx, 3.7, sz + .4 / K, 0, true);
          // 3 aisladores cerámicos verticales de alta tensión
          for (const ix of [-.85, 0, .85]) {
            decoR(.26, 1.9, .26, 0xe8e4dc, tx + ix / K, 4.15, sz - .5 / K, 0, false);
            for (const iy of [3.7, 4.15, 4.6]) decoR(.48, .12, .48, 0x8c563a, tx + ix / K, iy, sz - .5 / K, 0, false);
          }
          // piloto verde/ámbar de tensión
          decoR(.28, .28, .18, 0x48e878, tx, 2.4, sz - 1.26 / K, 0, false, true);
          wbLocal(.35, .35, .24, 0x48ff80, tx, 2.4, sz - 1.28 / K);
        }
        // pórtico metálico superior de barras colectoras (busbar gantry)
        for (const gx0 of [-4.4, 4.4]) decoR(.38, 6.2, .38, STEEL_LT, sx + gx0 / K, 3.1, sz - .5 / K, 0, false);
        decoR(9.2, .36, .36, STEEL_LT, sx, 6.1, sz - .5 / K, 0, false);
        for (const dz of [-.9, -.1]) decoR(8.4, .1, .1, 0xd8b464, sx, 5.25, sz + dz / K, 0, false); // cables de cobre
        // vallado perimetral amarillo de alta tensión
        for (const fz of [-4.5, 4.5]) {
          decoR(10.6, .14, .14, HAZ_YEL, sx, 1.2, sz + fz / K, 0, false);
          for (let fx0 = -5; fx0 <= 5; fx0 += 2.5) decoR(.16, 1.35, .16, STEEL_DK, sx + fx0 / K, .68, sz + fz / K, 0, false);
        }
        for (const fx0 of [-5.2, 5.2]) decoR(.14, .14, 9.2, HAZ_YEL, sx + fx0 / K, 1.2, sz, 0, false);
      }

      // Pilas de vigas de acero I-beam y rack de tuberías en la esquina NW despejada (16, 20)
      {
        const rx = 16, rz = 20;
        shadow(8.8, 4.4, rx, rz);
        solid(8.2 / K, 2.3, 3.6 / K, 0x5c4438, rx, rz);
        for (const dx of [-3.2, 0, 3.2]) decoR(.4, .32, 3.9, 0x7c5c3c, rx + dx / K, .16, rz, 0, false); // durmientes
        for (let row = 0; row < 3; row++) for (const dz of [-1.2, 0, 1.2]) {
          const col = row === 2 ? STEEL_LT : row === 1 ? 0x9c563a : 0x545c68;
          decoR(8.4, .46, .58, col, rx, .58 + row * .66, rz + dz / K, 0, false);
          decoR(8.45, .12, .72, shade(col, 1.15), rx, .78 + row * .66, rz + dz / K, 0, false);      // ala de viga I
        }
        // bastidor lateral con tubos teales y plateados
        for (const dx of [-3.4, 3.4]) decoR(.26, 2.6, 4.0, HAZ_YEL, rx + dx / K, 1.3, rz, 0, false);
      }
      // Contenedor abierto de chatarra pesada en el borde norte (-4, 21)
      {
        const bx0 = -11, bz0 = 23;   // fuera de la caída de la rampa
        shadow(6.8, 3.4, bx0, bz0);
        solid(6.2 / K, 2.2, 2.8 / K, 0x2e5e68, bx0, bz0);
        decoR(6.4, .26, 3.0, HAZ_YEL, bx0, 2.15, bz0, 0, false);
        for (const sx of [-2.1, 0, 2.1]) decoR(.22, 2.1, 2.95, 0x21444c, bx0 + sx / K, 1.05, bz0, 0, false);
        // planchas y chatarra asomando dentro del contenedor
        decoR(4.6, .6, 1.9, 0x8a523c, bx0 - .4 / K, 2.25, bz0, .18, false);
        decoR(3.2, .55, 1.6, STEEL_LT, bx0 + 1.0 / K, 2.38, bz0, -.25, false);
      }

      anchors.push({ type: 'crane', mx, mz, gx, gz });
      drums(18, -8); drums(22, 6);
    } },

    // [2,3] Fundición histórica de vidrio en ladrillo y acero (puertas y rejilla vaseTable 100% preservadas!)
    fabrica: { t: 'T', noScatter: true, f() {
      setK(1);
      const D = 22, DW = 7, DH = 9;
      // Solera interior industrial con junta central y líneas de paso seguro
      decoR(2 * D, .06, 2 * D, 0x84827c, 0, .048, 0, 0, false);
      decoR(2 * D - 2, .065, .26, 0x5c5e64, 0, .052, 0, 0, false);
      decoR(.26, .065, 2 * D - 2, 0x5c5e64, 0, .052, 0, 0, false);
      for (const sd of [-1, 1]) {
        decoR(1.2, .068, .3, HAZ_YEL, sd * (DW - .5), .054, -D + 2.5, 0, false);
        decoR(.3, .068, 1.2, HAZ_YEL, D - 2.5, .054, sd * (DW - .5), 0, false);
      }

      // 4 Muros de ladrillo refractario con zócalo de hormigón armado (idéntica colisión y huecos de puerta)
      const wall = (x, z, w, d) => {
        solid(w, 11, d, BRICK_C, x, z);
        decoR(w + .26, 2.3, d + .26, CONC_DK, x, 1.15, z, 0, false);                                // zócalo reforzado
        decoR(w + .34, .26, d + .34, CONC_MD, x, 2.38, z, 0, false);                                // imposta de hormigón
        decoR(w + .32, .55, d + .32, STEEL_DK, x, 10.78, z, 0, false);                              // cornisa metálica
      };
      wall(0, D, 2 * D + 2, 2);
      wall(-D, 0, 2, 2 * D);
      for (const k of [-1, 1]) {
        wall(k * (D + DW) / 2, -D, D - DW, 2);
        wall(D, k * (D + DW) / 2, 2, D - DW);
      }

      // Pilastras de acero interiores y exteriores + ventanales de fábrica iluminados de noche (WB)
      for (let a = -D + 3; a < D; a += 4) {
        decoR(.34, 10.6, .34, STEEL_DK, a, 5.3, D - 1.05, 0, false);
        decoR(.34, 10.6, .34, STEEL_DK, -D + 1.05, 5.3, a, 0, false);
      }
      for (let a = -D + 5; a <= D - 5; a += 6) {
        // pilastras exteriores en los 2 muros ciegos
        decoR(.52, 10.8, .4, STEEL_DK, a, 5.4, D + 1.12, 0, false);
        decoR(.4, 10.8, .52, STEEL_DK, -D - 1.12, 5.4, a, 0, false);
        // ventanales fabriles altos en los muros ciegos
        decoR(4.2, 2.2, .16, 0x223244, a + 3, 7.6, D + 1.06, 0, false);
        wbLocal(3.8, 1.9, .22, AMBER, a + 3, 7.6, D + 1.12);
        decoR(.16, 2.2, 4.2, 0x223244, -D - 1.06, 7.6, a + 3, 0, false);
        wbLocal(.22, 1.9, 3.8, AMBER, -D - 1.12, 7.6, a + 3);
      }
      // ventanales en los laterales de las fachadas con puerta (evitando los huecos DW)
      for (const k of [-1, 1]) {
        const cPos = k * (D + DW) / 2;
        decoR(9.2, 2.1, .16, 0x223244, cPos, 7.6, -D - 1.06, 0, false);
        wbLocal(8.6, 1.85, .22, SODIUM, cPos, 7.6, -D - 1.12);
        decoR(.16, 2.1, 9.2, 0x223244, D + 1.06, 7.6, cPos, 0, false);
        wbLocal(.22, 1.85, 8.6, SODIUM, D + 1.12, 7.6, cPos);
      }

      // Dinteles, marcos amarillos, puertas correderas naranjas y marquesinas metálicas de carga sobre AMBAS puertas
      for (const [x, z, w, d] of [[0, -D, 2 * DW + .4, 2], [D, 0, 2, 2 * DW + .4]]) {
        decoR(w, 11 - DH, d, BRICK_DK, x, (11 + DH) / 2, z, 0);
      }
      for (const k of [-1, 1]) {
        for (const [x, z, w, d] of [[k * DW, -D, .55, 2.35], [D, k * DW, 2.35, .55]]) {
          decoR(w, DH, d, HAZ_YEL, x, DH / 2, z, 0, false, true);
        }
        decoR(DW, DH - .4, .4, 0xe8902e, k * (DW * 1.5), DH / 2, -D - 1.3, 0);
        decoR(.4, DH - .4, DW, 0xe8902e, D + 1.3, DH / 2, k * (DW * 1.5), 0);
        for (let y = 1; y < DH; y += 2.5) {
          decoR(DW + .1, .3, .5, 0xb86a1e, k * (DW * 1.5), y, -D - 1.3, 0, false);
          decoR(.5, .3, DW + .1, 0xb86a1e, D + 1.3, y, k * (DW * 1.5), 0, false);
        }
      }
      // Marquesina metálica sobre puerta de entrada (0, -D)
      decoR(2 * DW + 3.2, .38, 3.4, STEEL_MD, 0, DH + .45, -D - 2.6, 0, true);
      decoR(2 * DW + 3.4, .34, .26, HAZ_YEL, 0, DH + .45, -D - 4.3, 0, false);
      for (const sx of [-5.5, 0, 5.5]) {
        decoR(.16, .16, 3.6, STEEL_DK, sx, DH + 1.3, -D - 2.5, 0, false);                           // tirantes superiores
        decoR(1.2, .2, .45, SODIUM, sx, DH + .18, -D - 2.5, 0, false, true);
        wbLocal(1.4, .28, .55, SODIUM, sx, DH + .14, -D - 2.5);
      }
      // Marquesina metálica sobre puerta de salida (D, 0)
      decoR(3.4, .38, 2 * DW + 3.2, STEEL_MD, D + 2.6, DH + .45, 0, 0, true);
      decoR(.26, .34, 2 * DW + 3.4, HAZ_YEL, D + 4.3, DH + .45, 0, 0, false);
      for (const sz of [-5.5, 0, 5.5]) {
        decoR(3.6, .16, .16, STEEL_DK, D + 2.5, DH + 1.3, sz, 0, false);
        decoR(.45, .2, 1.2, SODIUM, D + 2.5, DH + .18, sz, 0, false, true);
        wbLocal(.55, .28, 1.4, SODIUM, D + 2.5, DH + .14, sz);
      }

      // Cerchas del tejado, lucernarios luminosos (WB) y PUENTE GRÚA interior a y = 10,4 m
      for (let a = -D + 4; a < D; a += 6) {
        decoR(.52, .85, 2 * D + 2, STEEL_DK, a, 11.35, 0, 0, false);
        decoR(3.0, .32, 2 * D + 2, 0x5c6674, a + 3, 11.82, 0, 0);
        wbLocal(1.3, .22, 2 * D - 2, SODIUM, a + 1.2, 11.98, 0);                                    // brillo de lucernarios en techo
      }
      for (const [x, z, w, d] of [[0, -D - 1.05, 2 * D, .2], [D + 1.05, 0, .2, 2 * D], [0, D + 1.05, 2 * D, .2], [-D - 1.05, 0, .2, 2 * D]]) {
        decoR(w, .9, d, 0x8ad8f0, x, 10.2, z, 0, false, true);
      }
      // Carriles y viga puente-grúa amarilla atravesando la nave a y = 10,4 m (paso libre > 8 m abajo)
      for (const sx of [-D + 1.35, D - 1.35]) {
        decoR(.55, .42, 2 * D - 2.4, STEEL_MD, sx, 9.85, 0, 0, false);                              // carrilera de puente grúa
      }
      decoR(2 * D - 2.6, .85, 1.55, HAZ_YEL, 0, 10.42, 2, 0, true);                                 // doble viga puente grúa
      decoR(2 * D - 2.8, .22, 1.65, STEEL_DK, 0, 10.02, 2, 0, false);
      decoR(3.4, 1.15, 2.2, RED_IND, 4, 9.55, 2, 0, true);                                          // carro polipasto
      for (const ox of [-.7, .7]) decoR(.1, 1.8, .1, STEEL_DK, 4 + ox, 8.2, 2, 0, false);           // cables del gancho
      decoR(1.2, .55, .65, HAZ_YEL, 4, 7.25, 2, 0, false);                                          // polea / gancho

      // Horno de vidrio fundido enriquecido (-16, 16): hogar de ladrillo, bocas incandescentes (WB), zunchos de acero y chimenea con escalera
      solid(8, 5, 8, 0x5c3c36, -16, 16);
      decoR(9.4, .52, 9.4, 0x46302c, -16, .26, 16, 0, false);                                       // solera refractaria del hogar
      for (const sx of [-20.1, -11.9]) for (const sz of [11.9, 20.1]) {
        decoR(.38, 5.2, .38, STEEL_DK, sx, 2.6, sz, 0, false);                                      // perfiles de atado (buckstays)
      }
      decoR(8.4, .34, 8.4, STEEL_DK, -16, 4.9, 16, 0, false);
      decoR(6.2, 1.4, 6.2, STEEL_MD, -16, 5.7, 16, 0, true);                                        // campana colectora superior
      // bocas incandescentes del horno con marco de hierro y rejillas de brasas
      decoR(4.6, 2.6, .36, STEEL_DK, -16, 1.7, 11.92, 0, false);
      decoR(4.0, 2.1, .38, 0xff7c24, -16, 1.65, 11.88, 0, false, true);
      decoR(3.1, 1.25, .4, 0xffe060, -16, 1.55, 11.84, 0, false, true);
      wbLocal(4.2, 2.2, .45, 0xff9430, -16, 1.65, 11.8);
      decoR(.36, 2.6, 4.6, STEEL_DK, -11.92, 1.7, 16, 0, false);
      decoR(.38, 2.1, 4.0, 0xff7c24, -11.88, 1.65, 16, 0, false, true);
      decoR(.4, 1.25, 3.1, 0xffe060, -11.84, 1.55, 16, 0, false, true);
      wbLocal(.45, 2.2, 4.2, 0xff9430, -11.8, 1.65, 16);
      { const [FX, FZ] = W(-14, 14); fx.furnaces.push([FX, 2.2, FZ]); }

      // Chimenea del horno con escalera, corona de hollín y baliza aérea
      solid(3, 22, 3, 0xe8e4dc, -18, 18, 5);
      for (let y = 23; y > 13; y -= 4) decoR(3.14, 1.6, 3.14, RED_IND, -18, y, 18, 0, false);
      decoR(3.55, .75, 3.55, STEEL_DK, -18, 27.1, 18, 0, false);
      decoR(2.8, .35, 2.8, 0x1a1c24, -18, 27.55, 18, 0, false);
      addLadderLocal(-18, 18, 11.5, 26.6, -1.7, 0);
      { const [CX, CZ] = W(-18, 18); fx.chimneys.push([CX, 27.4, CZ, .9]); fx.beacons.push([CX, 27.95, CZ]); }

      // Dos silos metálicos exteriores de sílice adosados a la pared ciega oeste (local z = 25,1 → mundo X ≈ 134,9)
      for (const sx of [-12, -4.5]) {
        solid(4.2, 12.2, 4.2, SILVER, sx, 25.1, 2.2);
        decoR(3.9, 12.0, 3.9, SILVER_L, sx, 8.3, 25.1, Math.PI / 4, false);
        decoR(4.4, .95, 4.4, TEAL_PIP, sx, 11.8, 25.1, 0, false);
        decoR(4.6, .35, 4.6, STEEL_DK, sx, 14.5, 25.1, 0, false);
        decoR(4.7, .14, 4.7, HAZ_YEL, sx, 15.2, 25.1, 0, false);
        // tolva inferior sobre patas de acero
        decoR(2.6, 1.4, 2.6, STEEL_MD, sx, 1.5, 25.1, 0, false);
        for (const ox of [-1.7, 1.7]) for (const oz of [-1.7, 1.7]) decoR(.32, 2.4, .32, STEEL_DK, sx + ox, 1.2, 25.1 + oz, 0, false);
        // conducto de carga hacia la fundición
        decoR(.75, .75, 3.4, STEEL_LT, sx, 11.6, 22.8, 0, false);
      }
      decoR(9.2, .25, 1.4, STEEL_DK, -8.25, 14.6, 25.1, 0, false);                                   // pasarela entre silos

      // Rejilla original de mesas de jarrones (mismo consumo exacto de Math.random)
      for (let x = -18; x <= 18; x += 4.5) for (let z = -15; z <= 19; z += 4.25) if (!(x < -9 && z > 9)) vaseTable(x + rnd(-.4, .4), z + rnd(-.3, .3));
    } },
  };

  // ===================== SOLERA REFORZADA POR PARCELA (sin Math.random!) =====================
  function floorIndustrial(cx, cz, cols) {
    const S = IN * 2;
    // Borde exterior de hormigón oscuro (y = .017, tope .024, encima del asfalto industrial .022)
    B.box(S + .8, .014, S + .8, 0x4d5159, cx, .017, cz, 0, false);
    // Losa industrial principal (y = .020, h = .016 → tope .028)
    B.box(S, .016, S, cols[0], cx, .020, cz, 0, false);
    // Placa interior reforzada (tope .030)
    B.box(S - 4.4, .016, S - 4.4, cols[1], cx, .022, cz, 0, false);
    // Juntas de dilatación de hormigón en cuadrícula (tope .031)
    for (const p of [-13, 0, 13]) {
      B.box(S - 1.2, .014, .22, 0x5c6068, cx, .024, cz + p, 0, false);
      B.box(.22, .014, S - 1.2, 0x5c6068, cx + p, .024, cz, 0, false);
    }
    // Rejillas metálicas de drenaje en dos bordes del patio (tope .032)
    for (const sz of [-1, 1]) B.box(S - 10, .014, .44, 0x383d46, cx, .025, cz + sz * (IN - 2.3), 0, false);
    // Esquineros y marcas amarillas/negras de peligro (tope .034, limpio bajo shadow .038 y tráfico .052)
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        const col = k % 2 ? 0x1e2028 : HAZ_YEL;
        B.box(.95, .016, .48, col, cx + sx * (IN - 1.0 - k * 1.0), .026, cz + sz * (IN - .75), 0, false);
        B.box(.48, .016, .95, col, cx + sx * (IN - .75), .026, cz + sz * (IN - 1.0 - k * 1.0), 0, false);
      }
    }
  }

  // ===================== COMPLEJO INDUSTRIAL UNIFICADO (semilla pura propia) =====================
  function buildIndustrialUnified() {
    setT(0, 0, 0, 1, 1, 0);
    const R = createRng(74209);

    // Comprobación del chaflán redondeado de CWALL en la esquina NE (W = 270.5, Rc = 14 → c = 256.5)
    const inWallSafe = (x, z, r = 0) => {
      if (x + r > 266.2 || z + r > 266.2 || x - r < 131.5 || z - r < 131.5) return false;
      const dx = Math.max(0, x - 256.5), dz = Math.max(0, z - 256.5);
      return Math.hypot(dx, dz) + r < 12.2;
    };

    // 1. GRAN EXPLANADA CONTINUA DE ASFALTO INDUSTRIAL OSCURO (x ∈ [131, 268], z ∈ [131, 268])
    //    y = .012, h = .02 → tope .022: pasa limpio bajo el tráfico (.052), bordillos (.035) y losas (.028)
    B.box(137, .02, 137, 0x5e6268, 199.5, .012, 199.5, 0, false);

    // Juntas de dilatación del patio exterior, drenajes y pasillos pintados de seguridad (evitan la calzada de tráfico)
    for (let p = 140; p <= 260; p += 16) {
      if (p < 194 || p > 212) {
        B.box(.22, .014, 134, 0x4b4f56, p, .019, 199.5, 0, false);
        B.box(134, .014, .22, 0x4b4f56, 199.5, .019, p, 0, false);
      }
    }
    // Canaletas de drenaje con rejilla metálica y pasillos amarillos en las avenidas interiores sin tráfico
    for (const ax of [188.6, 211.4]) {
      B.box(.5, .014, 52, 0x343840, ax, .021, 239, 0, false);
      B.box(.26, .016, 50, HAZ_YEL, ax + (ax < 200 ? 1.4 : -1.4), .023, 239, 0, false);
    }
    for (const az of [188.6, 211.4]) {
      B.box(52, .014, .5, 0x343840, 239, .021, az, 0, false);
      B.box(50, .016, .26, HAZ_YEL, 239, .023, az + (az < 200 ? 1.4 : -1.4), 0, false);
    }
    // Franja amarilla de delimitación de carretillas junto a los bordes oeste y sur del polígono
    B.box(.32, .015, 130, 0xd8b444, 133.4, .022, 199, 0, false);
    B.box(130, .015, .32, 0xd8b444, 199, .022, 133.4, 0, false);

    // 2. BÁSCULA INDUSTRIAL DE CAMIONES (Weighbridge) en un tramo despejado de entrada/avenida
    {
      const wbCands = [
        [222, 200, Math.PI / 2],
        [252, 200, Math.PI / 2],
        [200, 222, 0],
        [200, 250, 0],
        [178, 136.5, Math.PI / 2],
        [136.5, 178, 0],
      ];
      for (const [wx, wz, ry] of wbCands) {
        if (laneNear(wx, wz, 5.5) || !inWallSafe(wx, wz, 8) || footBusy(wx, wz, ry, 4.6, 8.2, .9)) continue;
        const cs = Math.cos(ry), sn = Math.sin(ry);
        const put = (w, h, d, col, lx, ly, lz, hull = false, glow = false) =>
          B.box(w, h, d, col, wx + lx * cs + lz * sn, ly, wz - lx * sn + lz * cs, ry, hull, glow);
        // plataforma metálica transitable a ras de suelo
        put(5.2, .024, 13.6, CONC_DK, 0, .018, 0, false);
        put(4.2, .036, 12.2, 0x424a56, 0, .024, 0, false);
        for (let vz = -5.2; vz <= 5.2; vz += 2.6) put(4.0, .04, .22, 0x626c7a, 0, .026, vz, false);
        // bordes amarillos/negros y flechas de entrada
        for (const sx of [-2.35, 2.35]) {
          for (let k = -5; k <= 5; k++) put(.36, .08, 1.05, k % 2 ? 0x1a1c24 : HAZ_YEL, sx, .04, k * 1.1, false);
        }
        // caseta de control de báscula desplazada a un costado (solo si está libre)
        const kx = wx + 4.4 * cs, kz = wz - 4.4 * sn;
        if (!footBusy(kx, kz, ry, 1.9, 2.8, .6) && !laneNear(kx, kz, 5) && inWallSafe(kx, kz, 3)) {
          boxes.push({ x: kx, z: kz, hw: ry ? 2.4 : 1.5, hd: ry ? 1.5 : 2.4, h: 3.4, floor: true });
          put(3.0, 3.2, 4.6, 0xc8ced6, 4.4, 1.6, 0, true);
          put(3.15, .42, 4.75, HAZ_YEL, 4.4, 3.05, 0, false);
          put(3.1, 1.15, 3.4, 0x24466c, 4.4, 1.95, 0, false);
          WB.box(3.16, .95, 3.2, SODIUM, kx, 1.95, kz, ry, false, true);
          // pantalla LED digital de peso sobre la caseta
          put(.35, 1.0, 2.8, 0x161a24, 2.9, 3.85, 0, true);
          put(.38, .52, 2.2, 0x48ff80, 2.86, 3.85, 0, false, true);
          WB.box(.42, .56, 2.2, 0x48ff80, wx + 2.84 * cs, 3.85, wz - 2.84 * sn, ry, false, true);
        }
        break;
      }
    }

    // 3. PUENTES ELEVADOS DE TUBERÍAS Y PASARELAS DE ACERO (y = 11 m, muy por encima del tráfico!)
    const buildPipeBridge = (x1, z1, x2, z2, yDeck, grindPts = null) => {
      const dx = x2 - x1, dz = z2 - z1, L = Math.hypot(dx, dz);
      const yaw = Math.atan2(dx, dz);
      const mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
      const ux = dx / L, uz = dz / L;                                                               // vector longitudinal
      const nx = uz, nz = -ux;                                                                      // vector lateral perpendicular
      const at = (lat, lon) => [x1 + ux * lon + nx * lat, z1 + uz * lon + nz * lat];

      // Vigas de celosía laterales (cordones inferior/superior + montantes + diagonales)
      const hw = 2.05, th = 2.15;
      for (const sd of [-1, 1]) {
        const [cx0, cz0] = [mx + nx * sd * hw, mz + nz * sd * hw];
        B.box(.32, .32, L + .6, STEEL_DK, cx0, yDeck, cz0, yaw, true);                              // cordón inferior
        B.box(.32, .32, L + .6, STEEL_DK, cx0, yDeck + th, cz0, yaw, true);                         // cordón superior
        const nBay = Math.max(4, Math.round(L / 4.2));
        for (let i = 0; i <= nBay; i++) {
          const [px, pz] = at(sd * hw, (i / nBay) * L);
          B.box(.26, th, .26, STEEL_MD, px, yDeck + th / 2, pz, yaw, false);                        // montante vertical
          if (i < nBay) {
            const [qx, qz] = at(sd * hw, ((i + .5) / nBay) * L);
            B.box(.18, .22, L / nBay * .72, STEEL_LT, qx, yDeck + th * .52, qz, yaw, false);        // arrostramiento de celosía
          }
        }
      }
      // Travesaños inferiores/superiores + pasarela metálica con barandilla amarilla
      for (let s = 0; s <= L + .1; s += 4.2) {
        const [tx, tz] = at(0, Math.min(L, s));
        B.box(hw * 2 + .5, .28, .3, STEEL_DK, tx, yDeck - .05, tz, yaw, false);
        B.box(hw * 2 + .4, .22, .24, STEEL_MD, tx, yDeck + th + .05, tz, yaw, false);
      }
      // Pasarela lateral de mantenimiento (lat = -1.25)
      B.box(1.15, .16, L, 0x525a66, mx - nx * 1.25, yDeck + .18, mz - nz * 1.25, yaw, false);
      B.box(.12, .12, L, HAZ_YEL, mx - nx * 1.85, yDeck + 1.15, mz - nz * 1.85, yaw, false);

      // 4 Tuberías industriales codificadas por color (vapor plateado, gas amarillo, aceite rojo, refrigerante teal)
      const pipes = [
        { lat: -.15, dy: .65, sz: .62, col: SILVER_L, fl: STEEL_DK },
        { lat: .72,  dy: grindPts ? 1.38 : .78, sz: .52, col: HAZ_YEL, fl: STEEL_DK },
        { lat: 1.42, dy: .62, sz: .46, col: RED_IND, fl: 0x6a1c18 },
        { lat: .45,  dy: .35, sz: .44, col: TEAL_PIP, fl: 0x1a565a },
      ];
      for (const p of pipes) {
        B.box(p.sz, p.sz, L + 1.2, p.col, mx + nx * p.lat, yDeck + p.dy, mz + nz * p.lat, yaw, true);
        for (let s = 3; s < L - 2; s += 6) {
          const [fx0, fz0] = at(p.lat, s);
          B.box(p.sz + .18, p.sz + .18, .26, p.fl, fx0, yDeck + p.dy, fz0, yaw, false);             // bridas de unión
        }
      }

      // Focos industriales de sodio bajo la estructura (brillan de noche en WB)
      for (const frac of [.22, .5, .78]) {
        const [lx, lz] = at(0, L * frac);
        B.box(1.4, .28, .7, STEEL_DK, lx, yDeck - .32, lz, yaw, false);
        B.box(1.1, .16, .48, SODIUM, lx, yDeck - .46, lz, yaw, false, true);
        WB.box(1.3, .26, .62, SODIUM, lx, yDeck - .48, lz, yaw, false, true);
      }

      // Pórticos de apoyo en ambos extremos (con comprobación footBusy y laneNear)
      for (const endS of [1.2, L - 1.2]) {
        const [bx0, bz0] = at(0, endS);
        B.box(hw * 2 + 1.1, .55, .95, STEEL_DK, bx0, yDeck - .38, bz0, yaw, true);
        for (const sd of [-1, 1]) {
          let hit = null;
          for (const dS of [0, endS < L / 2 ? 2.2 : -2.2, endS < L / 2 ? -2.2 : 2.2]) {
            const [cx0, cz0] = at(sd * hw, endS + dS);
            if (!laneNear(cx0, cz0, 4.8) && !footBusy(cx0, cz0, yaw, .75, .75, .4)) { hit = [cx0, cz0]; break; }
          }
          if (!hit) continue;
          const [px, pz] = hit;
          boxes.push({ x: px, z: pz, hw: .55, hd: .55, h: yDeck, floor: false });
          B.box(.78, yDeck, .78, STEEL_MD, px, yDeck / 2, pz, yaw, true);
          B.box(1.25, 1.1, 1.25, CONC_DK, px, .55, pz, yaw, false);
          B.box(1.3, .32, 1.3, HAZ_YEL, px, 1.18, pz, yaw, false);
        }
      }

      // Tubería superior grindable (rail con acceso elevado o en rampa)
      if (grindPts) {
        const r = rail(grindPts, true, true);
        if (r) r.metal = true;
      }
    };

    // Puente A: [2,2] tejados ↔ [3,2] torre sobre el anillo de tráfico x = 200 (z = 166)
    // ¡Tubo amarillo superior GRINDABLE que enlaza directo desde el tejado de tejados (y = 6) hasta el patio de torre!
    buildPipeBridge(185, 166, 217, 166, 10.6, [
      [172.5, 165.28, 7.2],
      [184.5, 165.28, 12.25],
      [217.5, 165.28, 12.25],
      [229.0, 165.28, 1.5],
    ]);

    // Puente B: [3,2] torre ↔ [3,3] grua sobre la avenida industrial z = 200 (x = 228)
    // ¡También grindable con bajadas elegantes en ambos extremos!
    buildPipeBridge(228, 185.5, 228, 214.5, 10.8, [
      [228.72, 177.5, 1.6],
      [228.72, 185.5, 12.45],
      [228.72, 214.5, 12.45],
      [228.72, 222.5, 1.6],
    ]);

    // Puente C: [2,2] tejados ↔ [2,3] fabrica sobre el anillo de tráfico z = 200 (x = 179)
    buildPipeBridge(179, 185.5, 179, 214.5, 10.8);

    // Puente D: [2,3] fabrica ↔ [3,3] grua sobre la avenida interior x = 200 (z = 254, lejos del enlace en z = 240)
    buildPipeBridge(186.5, 254, 213.5, 254, 11.0);

    // 4. DOS GRANDES TORRES HIPERBÓLICAS DE REFRIGERACIÓN (h ≈ 26 m) CON ENORMES PENACHOS DE VAPOR
    const buildCoolingTower = (x, z) => {
      boxes.push({ x, z, hw: 5.5, hd: 5.5, h: 26.2, floor: false });
      B.box(12.4, .03, 12.4, 0x3e424a, x, .026, z, 0, false);                                       // sombra de contacto
      // Estanque circular de recogida y zócalo
      B.box(11.0, 2.2, 11.0, CONC_DK, x, 1.1, z, 0, true);
      B.box(10.6, 2.15, 10.6, CONC_MD, x, 1.08, z, Math.PI / 4, false);
      B.box(11.2, .36, 11.2, HAZ_YEL, x, 2.25, z, 0, false);
      // Zona de toma de aire oscura con pilotes perimetrales
      B.box(9.6, 2.2, 9.6, 0x262a32, x, 3.3, z, 0, false);
      B.box(9.2, 2.2, 9.2, 0x262a32, x, 3.3, z, Math.PI / 4, false);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        B.box(.65, 2.4, .65, 0x8e929a, x + Math.cos(a) * 5.05, 3.35, z + Math.sin(a) * 5.05, a, false);
      }
      // 7 anillos escalonados con silueta hiperbólica (se estrecha hacia la garganta y vuelve a abrir arriba)
      const tiers = [
        [10.6, 3.2, 0x9c9ea4],
        [9.5,  3.2, 0xa2a4aa],
        [8.5,  3.2, 0xa8aab0],
        [7.7,  3.2, 0xaeafb5],
        [7.9,  3.0, 0xb4b6bc],
        [8.4,  2.8, RED_IND],                                                                       // banda roja de aviación
        [9.0,  2.6, 0xe8e8e2],                                                                      // corona blanca de aviación
      ];
      let y = 4.4;
      for (const [w, h, col] of tiers) {
        B.box(w, h, w, col, x, y + h / 2, z, 0, true);
        B.box(w * .96, h - .04, w * .96, shade(col, .95), x, y + h / 2, z, Math.PI / 4, false);
        y += h;
      }
      // Labio superior oscuro y boca interior
      B.box(9.4, .55, 9.4, STEEL_DK, x, y + .25, z, 0, false);
      B.box(8.8, .52, 8.8, STEEL_DK, x, y + .25, z, Math.PI / 4, false);
      B.box(6.8, .3, 6.8, 0x1a1e26, x, y + .45, z, 0, false);
      // Escalera exterior de inspección
      B.box(.26, 23.5, .26, STEEL_DK, x - 5.3, 13.8, z, 0, false);
      // Enorme penacho de vapor blanco en city-fx (scale = 1.65) + baliza aérea
      fx.chimneys.push([x, y + .9, z, 1.65]);
      fx.beacons.push([x + 3.9, y + 1.1, z]);
      WB.box(.6, .35, .6, AMBER, x - 4.4, y + .65, z, 0, false, true);
    };

    const ctPlacements = [
      [[258.5, 198], [258.5, 204], [258.5, 192], [259, 152]],
      [[202, 258.5], [195, 258.5], [208, 258.5], [220, 259]],
    ];
    const placedCT = [];
    for (const group of ctPlacements) {
      for (const [cx, cz] of group) {
        if (!inWallSafe(cx, cz, 5.7) || laneNear(cx, cz, 5.5) || footBusy(cx, cz, 0, 5.8, 5.8, .6)) continue;
        if (placedCT.some(([px, pz]) => Math.hypot(px - cx, pz - cz) < 16)) continue;
        buildCoolingTower(cx, cz);
        placedCT.push([cx, cz]);
        break;
      }
    }

    // 5. PARQUE DE TANQUES DE REFINERÍA (silos octogonales blancos/plateados con bandas de peligro y tuberías colectoras)
    const buildStorageTank = (x, z, w, h, bandCol) => {
      boxes.push({ x, z, hw: w / 2 + .35, hd: w / 2 + .35, h: h + 1.5, floor: false });
      B.box(w + 1.6, .03, w + 1.6, 0x3e424a, x, .026, z, 0, false);                                 // sombra
      B.box(w + 1.1, .9, w + 1.1, CONC_DK, x, .45, z, 0, false);                                    // cubeto de contención
      // Cuerpo cilíndrico-octogonal (0° + 45°)
      B.box(w, h, w, SILVER_L, x, .9 + h / 2, z, 0, true);
      B.box(w * .96, h - .06, w * .96, SILVER, x, .9 + h / 2, z, Math.PI / 4, false);
      // Banda de peligro roja o naranja + cordones de soldadura
      const by = .9 + h * .72;
      B.box(w + .16, 1.35, w + .16, bandCol, x, by, z, 0, false);
      B.box(w * .96 + .16, 1.35, w * .96 + .16, bandCol, x, by, z, Math.PI / 4, false);
      for (const frac of [.28, .52]) {
        const sy = .9 + h * frac;
        B.box(w + .1, .16, w + .1, STEEL_MD, x, sy, z, 0, false);
      }
      // Cúpula escalonada de presión, válvula y barandilla superior amarilla
      const top = .9 + h;
      B.box(w + .3, .32, w + .3, STEEL_DK, x, top + .16, z, 0, false);
      B.box(w * .74, .85, w * .74, SILVER, x, top + .72, z, 0, true);
      B.box(w * .71, .82, w * .71, SILVER_L, x, top + .72, z, Math.PI / 4, false);
      B.box(w * .36, .65, w * .36, STEEL_MD, x, top + 1.4, z, 0, false);                            // válvula de alivio
      B.box(w + .25, .14, w + .25, HAZ_YEL, x, top + 1.0, z, 0, false);                             // barandilla circular
      // Escalera metálica exterior en espiral / jaula
      const lx = x - w / 2 - .32;
      B.box(.22, h + .6, .22, STEEL_DK, lx, .9 + h / 2, z - .25, 0, false);
      B.box(.22, h + .6, .22, STEEL_DK, lx, .9 + h / 2, z + .25, 0, false);
      for (let ry = 2.0; ry < top; ry += 1.6) B.box(.28, .08, .58, STEEL_LT, lx, ry, z, 0, false);
      // Colector de tubería en base con válvula roja
      B.box(.52, .52, 2.2, HAZ_YEL, x, 1.4, z + w / 2 + .85, 0, false);
      B.box(.75, .75, .32, RED_IND, x, 1.4, z + w / 2 + 1.4, 0, false);
      if (h >= 12.5) fx.beacons.push([x, top + 2.05, z]);
    };

    const tankSpecs = [
      [259, 142, 6.8, 13.5, RED_IND],
      [259, 152, 6.4, 11.2, HAZ_ORG],
      [259, 211, 6.6, 12.8, HAZ_ORG],
      [259, 222, 6.2, 10.6, RED_IND],
      [190.5, 259, 6.4, 13.0, RED_IND],
      [213.5, 259, 6.4, 11.5, HAZ_ORG],
      [224.5, 259.5, 6.0, 10.2, TEAL_PIP],
      [137.5, 210.5, 5.8, 11.8, HAZ_ORG],
      [137.5, 259, 6.0, 12.6, RED_IND],
    ];
    const placedTanks = [];
    for (const [tx, tz, tw, th, col] of tankSpecs) {
      const r = tw / 2 + .9;
      if (!inWallSafe(tx, tz, r) || laneNear(tx, tz, 5.2) || footBusy(tx, tz, 0, r, r, .5)) continue;
      buildStorageTank(tx, tz, tw, th, col);
      placedTanks.push([tx, tz, tw, th]);
    }
    // Tuberías colectoras aéreas conectando parejas cercanas de tanques del parque
    for (let i = 0; i < placedTanks.length; i++) {
      for (let j = i + 1; j < placedTanks.length; j++) {
        const [ax, az, , ah] = placedTanks[i], [bx, bz, , bh] = placedTanks[j];
        const dist = Math.hypot(bx - ax, bz - az);
        if (dist > 14.5 || dist < 6) continue;
        const yaw = Math.atan2(bx - ax, bz - az), ym = Math.min(ah, bh) - 1.2;
        B.box(.42, .42, dist, SILVER_L, (ax + bx) / 2, ym, (az + bz) / 2, yaw, false);
        B.box(.32, .32, dist, HAZ_YEL, (ax + bx) / 2, ym + .55, (az + bz) / 2, yaw, false);
      }
    }

    // 6. VALLADO PERIMETRAL INDUSTRIAL Y 2 GRANDES PÓRTICOS DE ACCESO DE 30 m ("POLÍGONO / SECTOR IND-04")
    const buildEntryGantry = (cx, cz, alongZ) => {
      // alongZ = true → la avenida entra en +Z (pórtico tendido a lo largo de X, en z = cz)
      const yaw = alongZ ? 0 : Math.PI / 2;
      const span = 30.6, hClear = 10.6;
      const put = (w, h, d, col, lx, ly, lz, hull = true, glow = false) => {
        const X = alongZ ? cx + lx : cx + lz;
        const Z = alongZ ? cz + lz : cz - lx;
        B.box(w, h, d, col, X, ly, Z, yaw, hull, glow);
      };
      const putWB = (w, h, d, col, lx, ly, lz) => {
        const X = alongZ ? cx + lx : cx + lz;
        const Z = alongZ ? cz + lz : cz - lx;
        WB.box(w, h, d, col, X, ly, Z, yaw, false, true);
      };

      // Torres laterales de celosía (fuera de los carriles de tráfico: ±15,3 m → 30 m de luz libre!)
      for (const sd of [-1, 1]) {
        const px = alongZ ? cx + sd * (span / 2) : cx;
        const pz = alongZ ? cz : cz - sd * (span / 2);
        if (!laneNear(px, pz, 4.6) && !footBusy(px, pz, yaw, 1.3, 1.3, .4)) {
          boxes.push({ x: px, z: pz, hw: 1.15, hd: 1.15, h: hClear + 2.2, floor: false });
        }
        put(2.2, 1.4, 2.2, CONC_DK, sd * (span / 2), .7, 0, true);                                   // zapata de hormigón
        put(2.3, .4, 2.3, HAZ_YEL, sd * (span / 2), 1.45, 0, false);
        put(1.75, hClear + 1.2, 1.75, STEEL_MD, sd * (span / 2), (hClear + 1.2) / 2 + 1.0, 0, true);
        for (const ry of [3.5, 6.2, 8.9]) put(1.9, .45, 1.9, HAZ_YEL, sd * (span / 2), ry, 0, false);
        put(2.1, .35, 2.1, STEEL_DK, sd * (span / 2), hClear + 2.35, 0, false);
        fx.beacons.push([px, hClear + 2.9, pz]);
      }

      // Viga celosía superior a y = 10,6..12,6 m
      put(span + 2.4, .42, 1.85, STEEL_DK, 0, hClear, 0, true);
      put(span + 2.4, .42, 1.85, STEEL_DK, 0, hClear + 1.9, 0, true);
      for (let lx = -span / 2 + 1.5; lx <= span / 2 - 1.5; lx += 3.0) {
        put(.28, 1.9, 1.7, STEEL_LT, lx, hClear + .95, 0, false);
      }

      // Gran rótulo industrial "POLÍGONO / SECTOR IND-04" en ambas caras del pórtico
      put(16.8, 2.35, .62, 0x1a1e28, 0, hClear + 1.0, 0, true);
      put(17.1, .28, .7, HAZ_YEL, 0, hClear + 2.18, 0, false);
      put(17.1, .28, .7, HAZ_YEL, 0, hClear - .18, 0, false);
      // galones diagonales de aviso en los extremos del letrero
      for (const sd of [-1, 1]) {
        for (let k = 0; k < 3; k++) {
          put(.62, 1.7, .68, k % 2 ? 0x1a1e28 : HAZ_YEL, sd * (6.2 + k * .75), hClear + 1.0, 0, false);
        }
      }
      // bloques tipográficos luminosos (simulan "POLÍGONO · IND-04")
      for (const [bx0, bw] of [[-4.2, 1.2], [-2.5, 1.3], [-.8, 1.1], [.8, 1.4], [2.6, 1.1], [4.2, 1.2]]) {
        put(bw, .78, .72, HAZ_YEL, bx0, hClear + 1.22, 0, false, true);
        putWB(bw + .08, .82, .78, HAZ_YEL, bx0, hClear + 1.22, 0);
      }
      put(9.8, .28, .72, AMBER, 0, hClear + .42, 0, false, true);
      putWB(10.0, .34, .78, AMBER, 0, hClear + .42, 0);

      // Focos cálidos de sodio bajo la viga del pórtico (iluminan el acceso al Polígono de noche)
      for (const lx of [-9.5, -3.5, 3.5, 9.5]) {
        put(1.5, .28, .8, STEEL_DK, lx, hClear - .32, 0, false);
        put(1.2, .16, .55, SODIUM, lx, hClear - .46, 0, false, true);
        putWB(1.4, .26, .68, SODIUM, lx, hClear - .48, 0);
      }
    };

    // Pórtico Sur (sobre la avenida x = 200 entrando desde el sur, z = 133.5)
    buildEntryGantry(203, 133.5, true);
    // Pórtico Oeste (sobre la avenida z = 200 entrando desde el oeste, x = 133.5)
    buildEntryGantry(133.5, 203, false);

    // Tramos cortos de vallado industrial perimetral en esquinas de manzana (aberturas >30 m en todos los accesos!)
    const buildFenceSegment = (x0, z0, x1, z1) => {
      const L = Math.hypot(x1 - x0, z1 - z0);
      if (L < 2) return;
      const yaw = Math.atan2(x1 - x0, z1 - z0);
      const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
      if (laneNear(mx, mz, 5.2) || footBusy(mx, mz, yaw, .7, L / 2, .5)) return;
      const alongZ = Math.abs(z1 - z0) > Math.abs(x1 - x0);
      boxes.push({ x: mx, z: mz, hw: alongZ ? .4 : L / 2, hd: alongZ ? L / 2 : .4, h: 2.6, floor: false });
      B.box(.55, .58, L, CONC_DK, mx, .29, mz, yaw, false);                                         // murete jersey inferior
      B.box(.14, .14, L, STEEL_MD, mx, 1.35, mz, yaw, false);                                       // traviesa media
      B.box(.18, .18, L, STEEL_DK, mx, 2.38, mz, yaw, false);                                       // traviesa superior
      B.box(.36, .1, L, STEEL_LT, mx, 2.75, mz, yaw, false);                                        // corona de seguridad
      const nPosts = Math.max(2, Math.round(L / 3.0));
      for (let i = 0; i <= nPosts; i++) {
        const t = i / nPosts, px = x0 + (x1 - x0) * t, pz = z0 + (z1 - z0) * t;
        B.box(.24, 2.75, .24, STEEL_DK, px, 1.38, pz, yaw, false);
        if (i === 0 || i === nPosts) {
          B.box(.32, .55, .32, HAZ_YEL, px, 2.0, pz, yaw, false);                                   // señal de esquina
        }
      }
    };
    // Borde Oeste (x = 131.8): solo tramos en las esquinas, amplias entradas libres en [142..178], [184..221] y [225..258]
    for (const [za, zb] of [[132.5, 141.5], [178.5, 183.5], [221.5, 224.5], [258.5, 264.5]]) {
      buildFenceSegment(131.8, za, 131.8, zb);
    }
    // Borde Sur (z = 131.8): amplias entradas libres en [142..178], [184..221] y [225..258]
    for (const [xa, xb] of [[132.5, 141.5], [178.5, 183.5], [221.5, 224.5], [258.5, 264.5]]) {
      buildFenceSegment(xa, 131.8, xb, 131.8);
    }

    // 7. TORRES ALTAS DE ILUMINACIÓN DE SODIO (h = 18 m) EN ESQUINAS LIBRES DEL COMPLEJO
    const floodSpots = [
      [188.5, 188.5],
      [213.5, 213.5],
      [254.5, 186.5],
      [186.5, 254.5],
      [136.5, 140.5],
    ];
    let nFloods = 0;
    for (const [fx0, fz0] of floodSpots) {
      if (nFloods >= 4) break;
      if (!inWallSafe(fx0, fz0, 1.5) || laneNear(fx0, fz0, 5) || footBusy(fx0, fz0, 0, 1.1, 1.1, .5)) continue;
      boxes.push({ x: fx0, z: fz0, hw: .6, hd: .6, h: 18, floor: false });
      B.box(1.3, 1.1, 1.3, CONC_DK, fx0, .55, fz0, 0, false);
      B.box(1.36, .32, 1.36, HAZ_YEL, fx0, 1.18, fz0, 0, false);
      B.box(.68, 17.2, .68, STEEL_LT, fx0, 9.2, fz0, 0, true);
      B.box(2.6, .35, 2.6, STEEL_DK, fx0, 17.7, fz0, 0, false);
      B.box(3.2, .85, 1.2, STEEL_DK, fx0, 18.25, fz0, R.rnd(0, TAU), true);
      B.box(2.8, .55, 2.8, SODIUM, fx0, 17.9, fz0, 0, false, true);
      WB.box(3.1, .72, 3.1, SODIUM, fx0, 17.9, fz0, 0, false, true);
      fx.beacons.push([fx0, 19.0, fz0]);
      nFloods++;
    }
  }

  return { Q, floorIndustrial, buildIndustrialUnified };
}
