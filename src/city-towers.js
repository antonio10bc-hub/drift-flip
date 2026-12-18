// Drift Flip · CIUDAD: rascacielos singulares (uno de cada, repartidos por el centro) y la urbanización residencial.
// Cada pieza sustituye a un genérico de su celda (city.js mantiene el turno del reparto, así no se mueve ninguna otra celda).
// Todo va medido a mano a K = 1 y sin desplazamiento; ninguna torre supera a la Apex (helipuerto a 108 m).
export function createTowers(ctx, cq) {
  const {
    B, WB, boxes, fx, anchors, setK, getK, getT, W, WY,
    solid, decoR, ramp, rail, arc, platform, brk, tree, bush, lamp, crates, corner,
    rngOf, TAU,
  } = ctx;
  const { denseTower } = cq;

  // ---------- utilidades comunes ----------
  const wb = (w, h, d, c, x, y, z, ry = 0) => { const [X, Z] = W(x, z); WB.box(w, h, d, c, X, y, Z, WY(ry), false, true); };
  const Pt = (deg, r = 32) => { const a = deg * Math.PI / 180; return [32 - r * Math.cos(a), -32 + r * Math.sin(a)]; };   // punto del giro (marco T)
  const tan = deg => deg * Math.PI / 180;                                                                     // rumbo de la curva en ese punto
  const WIN = [0xffe8a8, 0xffd27a, 0xd8f0ff, 0xfff4d8];
  // abre la pieza a escala real y sin desplazamiento; devuelve el cierre
  const handMade = () => { const k = getK(), T = getT(), jx = T.jx, jz = T.jz; setK(1); T.jx = T.jz = 0; return () => { setK(k); T.jx = jx; T.jz = jz; }; };
  const top = () => { boxes.at(-1).top = true; };
  const hang = y0 => { boxes.at(-1).y0 = y0; boxes.at(-1).top = true; };

  // fachada: bandas de vidrio por planta, montantes verticales y ventanas encendidas de noche (solo dibujo)
  function facade(x, z, w, d, y0, y1, o) {
    const { glass, mull, fl = 3.6, band = .58, col = 2.4, lit = .3, R, ry = 0, piers = null, skip = 0 } = o;
    const cs = Math.cos(ry), sn = Math.sin(ry);
    const at = (u, v) => [x + u * cs + v * sn, z - u * sn + v * cs];
    let k = 0;
    for (let y = y0 + skip + fl * .5; y < y1 - .9; y += fl, k++) {
      decoR(w + .12, fl * band, d + .12, glass, x, y, z, ry, false);
      if (lit > 0) for (const [fu, fv, len, ax] of [[0, d / 2, w, 1], [0, -d / 2, w, 1], [w / 2, 0, d, 0], [-w / 2, 0, d, 0]]) {
        const n = Math.max(1, Math.floor(len / col));
        for (let i = 0; i < n; i++) if (R.next() < lit) {
          const a = (i + .5) / n * len - len / 2, [px, pz] = ax ? at(a, fv + Math.sign(fv) * .1) : at(fu + Math.sign(fu) * .1, a);
          wb(ax ? col * .72 : .06, fl * band * .8, ax ? .06 : col * .72, R.pick(WIN), px, y, pz, ry);
        }
      }
    }
    const pc = piers || mull, pw = piers ? .7 : .2;
    for (const [fu, fv, len, ax] of [[0, d / 2, w, 1], [0, -d / 2, w, 1], [w / 2, 0, d, 0], [-w / 2, 0, d, 0]]) {
      const n = Math.floor(len / col);
      for (let i = 1; i < n; i++) {
        const a = i / n * len - len / 2, [px, pz] = ax ? at(a, fv + Math.sign(fv) * .1) : at(fu + Math.sign(fu) * .1, a);
        decoR(ax ? pw : .2, y1 - y0 - skip, ax ? .2 : pw, pc, px, (y0 + skip + y1) / 2, pz, ry, false);
      }
    }
  }
  // bloque macizo con colisión (pared de wallride, azotea pisable) y fachada
  function block(x, z, w, d, y0, y1, body, o = {}) {
    solid(w, y1 - y0, d, body, x, z, y0, true, true); top();
    if (y0 > 0 && o.hang !== false) hang(y0);
    if (o.glass) facade(x, z, w, d, y0, y1, o);
  }
  // macetero (no llega a pared de wallride) con arbustos encima: se salta, no frena
  function planter(x, z, w, d, y = 0, h = .9, green = 0x5aa84e) {
    if (y === 0) { solid(w, h, d, 0xd8d6d0, x, z, 0, true, false); }
    else decoR(w, h, d, 0xd8d6d0, x, y + h / 2, z, 0, true);
    decoR(w - .3, .25, d - .3, green, x, y + h + .1, z, 0, false);
    const n = Math.max(1, Math.round(Math.max(w, d) / 2.2));
    for (let i = 0; i < n; i++) {
      const u = (i + .5) / n - .5, px = w >= d ? x + u * (w - 1) : x, pz = w >= d ? z : z + u * (d - 1);
      decoR(1, .9, 1, i % 2 ? 0x4e9a44 : 0x66b858, px, y + h + .6, pz, i * .5, false);
    }
  }
  // cerezo decorativo en una terraza alta (sin colisión) con pétalos
  function sakuraD(x, y, z, s = 1, petals = false) {
    decoR(.35 * s, 1.2 * s, .35 * s, 0x6a4630, x, y + .6 * s, z, 0, false);
    decoR(2.1 * s, 1.2 * s, 2.1 * s, 0xe890b4, x, y + 1.7 * s, z, .3, true);
    decoR(1.4 * s, .9 * s, 1.4 * s, 0xf8bcd4, x + .2 * s, y + 2.4 * s, z - .1 * s, .9, false);
    if (petals) { const [X, Z] = W(x, z); fx.sakuras.push([X, y + 2.2 * s, Z, s]); }
  }
  // cerezo rompible a pie de calle (premio, nunca freno)
  function sakuraB(x, z, s = 1) {
    const [X0, Z0] = W(x, z); fx.sakuras.push([X0, 4.4 * s + 1.2, Z0, s]);
    brk(x, z, 1.2, 6.6 * s, [0xea90b4, 0xf8b8d0, 0x6a4a32, 0x9a8a78], (Bb, bx, bz) => {
      Bb.box(1.9, .62, 1.9, 0x9e9486, bx, .31, bz);
      Bb.box(1.5, .14, 1.5, 0x5a4230, bx, .68, bz, 0, false);
      Bb.box(.55, 2.6 * s, .55, 0x5e4028, bx, 1.3 * s + .6, bz);
      Bb.box(3.2 * s, 1.8 * s, 3.2 * s, 0xd8769c, bx, 3.4 * s + .9, bz, .4);
      Bb.box(2.6 * s, 1.5 * s, 2.6 * s, 0xea90b4, bx - .2, 4.5 * s + 1, bz + .1, 1.1);
      Bb.box(1.7 * s, 1.1 * s, 1.7 * s, 0xf8b8d0, bx + .2, 5.4 * s + 1.1, bz - .1, .2);
    });
  }
  // antena fina con baliza roja
  function antenna(x, y, z, h, w = .5) {
    decoR(w * 2.2, 1.4, w * 2.2, 0x9aa2ae, x, y + .7, z, 0, true);
    decoR(w, h, w, 0xd8dee6, x, y + 1.4 + h / 2, z, 0, false);
    decoR(w * 1.3, .5, w * 1.3, 0xd83a3a, x, y + 1.4 + h, z, 0, false, true);
    const [X, Z] = W(x, z); fx.beacons.push([X, y + 1.6 + h, Z]);
  }
  // pasarela acristalada entre dos volúmenes (en alto: losa, por debajo se pasa)
  function glassBridge(x, z, w, d, y0, h, frame, glass, stripe) {
    solid(w, h, d, frame, x, z, y0, true, true); hang(y0);
    const ax = w >= d;
    decoR(ax ? w + .05 : d - .5, h - .9, ax ? d - .5 : w + .05, glass, x, y0 + h / 2, z, ax ? 0 : Math.PI / 2, false);
    if (stripe) decoR(ax ? w + .1 : d - .4, .35, ax ? d - .4 : w + .1, stripe, x, y0 + h * .38, z, ax ? 0 : Math.PI / 2, false);
    const n = Math.max(2, Math.round((ax ? w : d) / 4));
    for (let i = 0; i <= n; i++) { const u = (i / n - .5) * ((ax ? w : d) - .4); decoR(ax ? .3 : d + .1, h + .05, ax ? d + .1 : .3, frame, ax ? x + u : x, y0 + h / 2, ax ? z : z + u, 0, false); }
    wb(ax ? w - .6 : d - .7, h - 1.3, ax ? d - .7 : w - .6, 0xd8f4ff, x, y0 + h / 2, z, ax ? 0 : Math.PI / 2);
  }

  // =================== URBANIZACIÓN JARDÍN (celdas [3,-1], [2,-1], [2,0] y [3,0]) ===================
  // Barrio residencial: torre de bloques apilados, torre retorcida con cerezos y dos genéricos.
  // Juego: jardines elevados (terrazas con barra de bajada), voladizos por debajo de los que se pasa,
  // salto sobre la piscina y saltos que acaban en maceteros y cerezos rompibles.
  const RES = { white: 0xefeeea, warm: 0xe6e3dc, dark: 0x30343e, core: 0xbcbcc2, glass: 0xa6c8e8, mull: 0x24282f, teal: 0x8fd0d8 };

  // terraza jardín: plataforma con borde amarillo, césped y maceteros en el lado de fuera
  function gardenDeck(x, z, w, d, h, grassSide = 'n') {
    platform(x, z, w, d, h);
    decoR(w - 1.2, .05, d - 1.2, 0x9ccf7a, x, h + .07, z, 0, false);
    const off = { n: [0, d / 2 - .9, w - 2, 1.2], s: [0, -d / 2 + .9, w - 2, 1.2], w: [-w / 2 + .9, 0, 1.2, d - 2], e: [w / 2 - .9, 0, 1.2, d - 2] }[grassSide];
    if (off) planter(x + off[0], z + off[1], off[2], off[3], h, .55);
  }

  // Torre de bloques apilados (blanco y gris oscuro alternos, en voladizo), con jardineras en cada terraza
  function stackedTower(cx, cz, R) {
    block(cx, cz, 15, 15, 0, 5.2, RES.white, { glass: 0xb6d4ee, mull: 0x8a96a4, fl: 5.2, band: .82, col: 3.2, lit: .25, R });   // vestíbulo
    decoR(8, .35, 2.6, RES.white, cx + 1, 4.4, cz - 8.6, 0, true);                                              // marquesina
    solid(12, 58, 12, RES.core, cx, cz, 5.2, true, true); top();                                                // núcleo gris
    const L = [[-2.8, RES.dark], [2.6, RES.white], [-2.8, RES.dark], [2.6, RES.white], [-2.6, RES.dark]];
    let y = 5.2;
    L.forEach(([ox, c], i) => {
      const h = 10.6, w = c === RES.dark ? 20 : 18.5, dd = 17;
      block(cx + ox, cz + (i % 2 ? .8 : -.6), w, dd, y, y + h, c, {
        glass: RES.glass, mull: c === RES.dark ? 0x1c2026 : 0xf2f2f0, fl: 3.53, band: c === RES.dark ? .6 : .48, col: 1.9, lit: .32, R,
      });
      // marco grueso de la caja (canto superior e inferior)
      decoR(w + .3, .45, dd + .3, c === RES.dark ? 0x23262e : 0xf8f8f6, cx + ox, y + h - .2, cz + (i % 2 ? .8 : -.6), 0, false);
      // jardineras en el voladizo que queda libre encima
      const sx = ox > 0 ? -1 : 1;
      decoR(2.2, .7, dd - 3, 0xdcdad4, cx + ox + sx * (w / 2 - 1.4), y + h + .35, cz, 0, false);
      for (let k = 0; k < 3; k++) decoR(1.1, 1, 1.1, k % 2 ? 0x4e9a44 : 0x66b858, cx + ox + sx * (w / 2 - 1.4), y + h + 1.1, cz - 5 + k * 5, k, false);
      y += h;
    });
    // ático acristalado con terraza y barandilla de vidrio, losa de cubierta y antena
    block(cx, cz, 12, 12, y, y + 4, 0xdfe4ea, { glass: 0x9fc6ea, mull: 0xdfe4ea, fl: 4, band: .8, col: 2, lit: .5, R });
    decoR(16.5, .5, 16.5, 0xf2f2f0, cx, y + .25, cz, 0, true);
    decoR(16.6, 1, .12, 0x9fd8f0, cx, y + .9, cz + 8.2, 0, false); decoR(16.6, 1, .12, 0x9fd8f0, cx, y + .9, cz - 8.2, 0, false);
    decoR(.12, 1, 16.6, 0x9fd8f0, cx + 8.2, y + .9, cz, 0, false); decoR(.12, 1, 16.6, 0x9fd8f0, cx - 8.2, y + .9, cz, 0, false);
    decoR(15, .6, 15, 0xf6f6f4, cx, y + 4.3, cz, 0, true);
    decoR(4, 1.6, 3, 0xd8d8d6, cx - 3, y + 5.4, cz + 2, 0, true); decoR(2.6, 1.2, 2.6, 0xd8d8d6, cx + 3.5, y + 5.2, cz - 3, 0, true);
    antenna(cx + 1, y + 4.6, cz - 1, 7);
    return y + 12;
  }

  // Torre retorcida con terrazas de cerezos: cada forjado gira 4° respecto al anterior
  function twistedTower(cx, cz, R) {
    block(cx, cz, 17, 17, 0, 4.6, RES.white, { glass: RES.teal, mull: 0xf4f4f6, fl: 4.6, band: .8, col: 2.6, lit: .25, R });
    decoR(18.5, .5, 18.5, 0xf4f4f6, cx, 4.8, cz, 0, true);
    solid(13, 66, 13, 0xe8eef0, cx, cz, 4.6, true, true); top();                                                // núcleo (colisión)
    const N = 16, FL = 3.9;
    for (let i = 0; i < N; i++) {
      const y = 5 + i * FL, th = i * tan(3.6), cs = Math.cos(th), sn = Math.sin(th);
      const S = 17.2 + Math.sin(i / (N - 1) * Math.PI) * 1.6;                                                // la torre engorda un poco en medio
      decoR(S - 2, FL - .7, S - 2, RES.teal, cx, y + FL / 2, cz, th, false);                                 // vidrio
      for (let m = -3; m <= 3; m++) for (const sd of [-1, 1]) {                                              // montantes blancos
        const u = m * (S - 2) / 7.2, v = sd * (S / 2 - 1.05);
        decoR(.2, FL - .7, .2, 0xf4f6f8, cx + u * cs + v * sn, y + FL / 2, cz - u * sn + v * cs, th, false);
        decoR(.2, FL - .7, .2, 0xf4f6f8, cx + v * cs + u * sn, y + FL / 2, cz - v * sn + u * cs, th, false);
      }
      decoR(S, .6, S, 0xf2f2f4, cx, y + FL - .1, cz, th, true);                                              // forjado blanco volado
      const lit = (u, v) => wb(.06, FL - 1.4, 2.2, R.pick(WIN), cx + u * cs + v * sn, y + FL / 2, cz - u * sn + v * cs, th);
      if (R.next() < .5) lit(S / 2 - 1, R.rnd(-5, 5)); if (R.next() < .5) lit(-S / 2 + 1, R.rnd(-5, 5));
      // jardineras con cerezo en dos esquinas opuestas (alternando)
      for (const sd of [-1, 1]) {
        const k = (i + (sd > 0 ? 0 : 1)) % 2 ? 1 : -1, u = sd * (S / 2 - 1.6), v = k * (S / 2 - 1.6);
        const px = cx + u * cs + v * sn, pz = cz - u * sn + v * cs;
        decoR(2.6, .5, 2.6, 0x58a84a, px, y + FL + .45, pz, th, false);
        if (i % 2 === 0 || sd > 0) sakuraD(px, y + FL + .6, pz, .8, i % 4 === 0 && sd > 0);
      }
    }
    const yT = 5 + N * FL, thT = N * tan(3.6);
    decoR(18.4, 1, 18.4, 0xf4f4f6, cx, yT + .4, cz, thT, true);                                              // cubierta
    // cubierta escalonada en diente de sierra + pérgola de madera + dos aerogeneradores
    for (let k = 0; k < 4; k++) decoR(4, 1 + k * 1.1, 14, 0xf0f0f2, cx + (k - 1.5) * 4 * Math.cos(thT), yT + 1 + (1 + k * 1.1) / 2, cz - (k - 1.5) * 4 * Math.sin(thT), thT, true);
    const pg = (u, v) => [cx + u * Math.cos(thT) + v * Math.sin(thT), cz - u * Math.sin(thT) + v * Math.cos(thT)];
    for (const [u, v] of [[-7, -6], [-7, 6], [-1, -6], [-1, 6]]) { const [px, pz] = pg(u - 7, v); decoR(.4, 3, .4, 0x9a6a3a, px, yT + 2.4, pz, thT, false); }
    for (let k = -5; k <= 5; k += 2) { const [px, pz] = pg(-11, k); decoR(8, .3, .4, 0xb07a44, px, yT + 4, pz, thT, false); }
    for (const v of [-4, 4]) {
      const [px, pz] = pg(4, v);
      decoR(.5, 9, .5, 0xeef0f2, px, yT + 1 + 4.5 + 3.4, pz, 0, false);
      decoR(.9, .9, 1.3, 0xe4e6ea, px, yT + 1 + 9 + 3.4, pz, 0, false);
      for (const a of [0, 2.1, 4.2]) decoR(.35, 4, .2, 0xf6f6f8, px + Math.sin(a) * 2, yT + 13.4 + Math.cos(a) * 2, pz, 0, false);
    }
    return yT + 14;
  }

  // edificio residencial bajo (6 plantas) con balcones y jardineras: el genérico de la urbanización
  function lowResidence(cx, cz, w, d, h, R, dark = false) {
    const body = dark ? RES.dark : RES.warm;
    block(cx, cz, w, d, 0, h, body, { glass: RES.glass, mull: dark ? 0x1c2026 : 0xcfd2d8, fl: 3.3, band: .55, col: 2.2, lit: .3, R, skip: .4 });
    for (let y = 3.3; y < h - 1; y += 3.3) {                                                                  // balcones corridos
      decoR(w + 1.4, .25, d + 1.4, dark ? 0x3e4350 : 0xf6f5f2, cx, y, cz, 0, false);
      decoR(w + 1.5, .7, .1, 0xa8d8ee, cx, y + .5, cz + d / 2 + .7, 0, false);
      decoR(w + 1.5, .7, .1, 0xa8d8ee, cx, y + .5, cz - d / 2 - .7, 0, false);
    }
    decoR(w + 1, .5, d + 1, dark ? 0x3e4350 : 0xf6f5f2, cx, h + .25, cz, 0, true);
    planter(cx - w / 4, cz, w / 3, d / 3, h + .5, .5);
  }

  const U = {
    // [3,-1] Torre apilada: se sube a la terraza jardín del vestíbulo y la barra baja en diagonal hasta la salida
    apilada: { t: 'T', noScatter: true, f() {
      const close = handMade(), [BX, BZ] = W(-12, 12), R = rngOf(BX, BZ, 31);
      ramp(0, -26, 0, 7, 6, 1.8);                                                                             // entrada de siempre
      stackedTower(-12, 13, R);
      // terraza jardín (5 m) delante de la torre: se sube por la rampa izquierda, la barra baja hacia la salida
      ramp(-13, -27, 0, 7, 12, 5, 0, [0xb8bcc4, 0xc6cad0], true);
      gardenDeck(-13, -9, 16, 12, 5, 'w');
      rail([[-6.4, -14, 6.2], [-6.4, -5, 6.2], [-1, 1.5, 5.4], [9, 5, 3.2], [17, 6.5, 1.2]]);
      // voladizo de la torre: por debajo del primer bloque oscuro se pasa (losa a 5,2 m)
      planter(-24, -24, 3.4, 3.4); planter(-24, -18, 3.4, 3.4);
      sakuraB(-20, -24, .95); sakuraB(23, -23, .9); sakuraB(14, 18, 1);
      denseTower(17, 19, 13, 13, 50, 56);
      lamp(-24, -6); lamp(-2, 24);
      close();
    } },
    // [2,-1] Torre retorcida: plaza de cerezos; salto desde la jardinera central a los cerezos rompibles
    retorcida: { t: 'T', noScatter: true, f() {
      const close = handMade(), [BX, BZ] = W(-12, 12), R = rngOf(BX, BZ, 37);
      twistedTower(-12, 12, R);
      // jardinera-cajón en la curva: rampa de subida, meseta con césped y salto de salida hacia los cerezos
      { const [x, z] = Pt(8); ramp(x, z, tan(8), 7, 7, 1.8, 0, [0xb8bcc4, 0xc6cad0], true); }
      { const [x, z] = Pt(32); gardenDeck(x, z, 9, 9, 1.8, null); }
      rail(arc(32, -32, 32, Math.PI - tan(40), Math.PI - tan(56), 3, 3, 8));
      { const [x, z] = Pt(60); gardenDeck(x, z, 8, 8, 1.8, null); }
      { const [x, z] = Pt(66); ramp(x, z, tan(66), 6, 5, 1.4, 1.8); }
      for (const [d, r] of [[78, 44], [84, 40], [72, 47]]) { const [x, z] = Pt(d, r); sakuraB(x, z, .9 + (d % 7) * .03); }
      // corro de cerezos alrededor de la torre (fuera de la marcha)
      for (const [x, z] of [[-25, -6], [-14, -6], [2, 14], [2, 24], [-25, -18]]) sakuraB(x, z, .95);
      planter(-20, -14, 8, 2.2); planter(-6, 3, 2.2, 8);
      denseTower(19, 21, 12, 12, 50, 54);
      lamp(-8, -22); lamp(12, 24);
      close();
    } },
    // [2,0] Club de la urbanización: piscina que se salta (trampolín y rampa de caída) y torre genérica
    piscina: { t: 'T', noScatter: true, f() {
      const close = handMade(), [BX, BZ] = W(-12, 12), R = rngOf(BX, BZ, 41);
      denseTower(-14, 15, 18, 18, 56, 64);
      lowResidence(-21, -15, 9, 18, 13.2, R, true);
      // piscina del club sobre la curva: el trampolín de la entrada la salta en línea recta
      const [kx, kz] = Pt(24); ramp(kx, kz, tan(24), 7, 6, 2.2);
      const px = 8, pz = -6.5;
      decoR(13.5, .5, 10.5, 0xe8e6e0, px, .25, pz, 0, false);
      decoR(12, .1, 9, 0x4cc4e8, px, .52, pz, 0, false, true);
      decoR(11, .06, .3, 0xf8f8f8, px, .58, pz - 2, 0, false); decoR(11, .06, .3, 0xf8f8f8, px, .58, pz + 2, 0, false);
      // caseta del club con tumbonas en la esquina interior
      solid(6, 3.2, 5, RES.white, 21, -21); decoR(7, .4, 6, 0x4cc4e8, 21, 3.4, -21, 0, true);
      for (const k of [0, 1, 2]) decoR(1, .45, 2.2, k % 2 ? 0xf2c230 : 0xf4f4f0, 14 + k * 1.6, .25, -25, 0, false);
      sakuraB(4, 22, .95); sakuraB(-4, 24, .9); sakuraB(10, 12, 1);
      planter(-6, -4, 7, 2.2); planter(-6, 4, 2.2, 5);
      lamp(24, -14); lamp(-8, -14);
      close();
    } },
    // [3,0] Paseo de los cerezos: dos barras curvas (dentro y fuera) entre maceteros y una torre genérica
    paseo: { t: 'T', noScatter: true, f() {
      const close = handMade(), [BX, BZ] = W(-12, 12), R = rngOf(BX, BZ, 43);
      ramp(0, -26, 0, 7, 6, 1.8);
      denseTower(-13, 13, 20, 20, 60, 70);
      lowResidence(20, 20, 10, 9, 16.5, R, false);
      lowResidence(-21, -19, 8, 10, 9.9, R, true);
      rail(corner(22)); rail(corner(42));                                                                     // dos barras: por dentro o por fuera
      for (const [d, r] of [[20, 47], [65, 48]]) { const [x, z] = Pt(d, r); sakuraB(x, z, .9); }
      for (const d of [30, 55]) { const [x, z] = Pt(d, 15); planter(x, z, 2.4, 2.4); }
      lamp(-6, -6); lamp(-10, -8);
      close();
    } },
  };

  // celdas que ocupa este módulo (city.js las sustituye y el anillo de skyline no las rellena)
  const ASSIGN = { '3,-1': U.apilada, '2,-1': U.retorcida, '2,0': U.piscina, '3,0': U.paseo };
  return { ASSIGN };
}
