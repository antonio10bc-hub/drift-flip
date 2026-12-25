// Drift Flip · CIUDAD: rascacielos singulares (uno de cada, repartidos por el centro) y la urbanización residencial.
// Cada pieza sustituye a un genérico de su celda (city.js mantiene el turno del reparto, así no se mueve ninguna otra celda).
// Todo va medido a mano a K = 1 y sin desplazamiento; ninguna torre supera a la Apex (helipuerto a 108 m).
import { REAL_GLASS } from '../render/glass.js';
export function createTowers(ctx, cq) {
  const {
    B, WB, boxes, fx, anchors, setK, getK, getT, W, WY,
    solid, decoR, ramp, rail, arc, platform, brk, tree, bush, lamp, crates, corner, lanternLine,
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
      decoR(w + .12, fl * band, d + .12, glass, x, y, z, ry, false); if (REAL_GLASS) B.pane(Math.max(1, Math.floor(w / col)), Math.max(1, Math.floor(d / col)));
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
    decoR(ax ? w + .05 : d - .5, h - .9, ax ? d - .5 : w + .05, glass, x, y0 + h / 2, z, ax ? 0 : Math.PI / 2, false); if (REAL_GLASS) B.pane(Math.round(w / 1.8), 2);
    if (stripe) decoR(ax ? w + .1 : d - .4, .35, ax ? d - .4 : w + .1, stripe, x, y0 + h * .38, z, ax ? 0 : Math.PI / 2, false);
    const n = Math.max(2, Math.round((ax ? w : d) / 4));
    for (let i = 0; i <= n; i++) { const u = (i / n - .5) * ((ax ? w : d) - .4); decoR(ax ? .3 : d + .1, h + .05, ax ? d + .1 : .3, frame, ax ? x + u : x, y0 + h / 2, ax ? z : z + u, 0, false); }
    wb(ax ? w - .6 : d - .7, h - 1.3, ax ? d - .7 : w - .6, 0xd8f4ff, x, y0 + h / 2, z, ax ? 0 : Math.PI / 2);
  }

  // =================== URBANIZACIÓN JARDÍN (celdas [3,-1], [2,-1], [2,0] y [3,0]) ===================
  // Barrio residencial: casi todo son torres con jardineras repetidas en variantes (apiladas y retorcidas, grandes,
  // y medianas, nunca por debajo del 80 % de la mayor) y solo dos torres genéricas; suelo de césped fuera de la marcha.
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

  // Torre de bloques apilados (blanco y gris oscuro alternos, en voladizo), con jardineras en cada terraza.
  // o.s escala la planta (1 = la grande), o.n cajas apiladas y o.lh altura de cada caja: así se repite en variantes
  function stackedTower(cx, cz, R, o = {}) {
    const k = o.s || 1, n = o.n || 5, LH = o.lh || 10.6;
    block(cx, cz, 15 * k, 15 * k, 0, 5.2, RES.white, { glass: 0xb6d4ee, mull: 0x8a96a4, fl: 5.2, band: .82, col: 3.2, lit: .25, R });   // vestíbulo
    decoR(8 * k, .35, 2.6, RES.white, cx + k, 4.4, cz - 8.6 * k, 0, true);                                      // marquesina
    solid(12 * k, n * LH + 4.8, 12 * k, RES.core, cx, cz, 5.2, true, true); top();                              // núcleo gris
    let y = 5.2;
    for (let i = 0; i < n; i++) {
      const dark = i % 2 === 0, c = dark ? RES.dark : RES.white, ox = (dark ? -2.8 : 2.6) * k, oz = (i % 2 ? .8 : -.6) * k;
      const w = (dark ? 20 : 18.5) * k, dd = 17 * k;
      block(cx + ox, cz + oz, w, dd, y, y + LH, c, {
        glass: RES.glass, mull: dark ? 0x1c2026 : 0xf2f2f0, fl: LH / 3, band: dark ? .6 : .48, col: 1.9, lit: .32, R,
      });
      // marco grueso de la caja (canto superior e inferior)
      decoR(w + .3, .45, dd + .3, dark ? 0x23262e : 0xf8f8f6, cx + ox, y + LH - .2, cz + oz, 0, false);
      // jardineras en el voladizo que queda libre encima
      const sx = ox > 0 ? -1 : 1, px = cx + ox + sx * (w / 2 - 1.4);
      decoR(2.2, .7, dd - 3, 0xdcdad4, px, y + LH + .35, cz, 0, false);
      const np = Math.max(2, Math.round(3 * k));
      for (let j = 0; j < np; j++) decoR(1.1, 1, 1.1, j % 2 ? 0x4e9a44 : 0x66b858, px, y + LH + 1.1, cz + (j / (np - 1) - .5) * (dd - 7), j, false);
      y += LH;
    }
    // ático acristalado con terraza y barandilla de vidrio, losa de cubierta y antena
    block(cx, cz, 12 * k, 12 * k, y, y + 4, 0xdfe4ea, { glass: 0x9fc6ea, mull: 0xdfe4ea, fl: 4, band: .8, col: 2, lit: .5, R });
    const A = 16.5 * k, e = 8.2 * k;
    decoR(A, .5, A, 0xf2f2f0, cx, y + .25, cz, 0, true);
    decoR(A + .1, 1, .12, 0x9fd8f0, cx, y + .9, cz + e, 0, false); decoR(A + .1, 1, .12, 0x9fd8f0, cx, y + .9, cz - e, 0, false);
    decoR(.12, 1, A + .1, 0x9fd8f0, cx + e, y + .9, cz, 0, false); decoR(.12, 1, A + .1, 0x9fd8f0, cx - e, y + .9, cz, 0, false);
    decoR(15 * k, .6, 15 * k, 0xf6f6f4, cx, y + 4.3, cz, 0, true);
    decoR(4 * k, 1.6, 3 * k, 0xd8d8d6, cx - 3 * k, y + 5.4, cz + 2 * k, 0, true); decoR(2.6 * k, 1.2, 2.6 * k, 0xd8d8d6, cx + 3.5 * k, y + 5.2, cz - 3 * k, 0, true);
    antenna(cx + k, y + 4.6, cz - k, 7 * k);
    return y + 12;
  }

  // Torre retorcida con terrazas de cerezos: cada forjado gira 4° respecto al anterior (o.s escala la planta, o.n forjados)
  function twistedTower(cx, cz, R, o = {}) {
    const k = o.s || 1, N = o.n || 16, FL = 3.9, tw = tan(o.twist || 3.6);
    block(cx, cz, 17 * k, 17 * k, 0, 4.6, RES.white, { glass: RES.teal, mull: 0xf4f4f6, fl: 4.6, band: .8, col: 2.6, lit: .25, R });
    decoR(18.5 * k, .5, 18.5 * k, 0xf4f4f6, cx, 4.8, cz, 0, true);
    solid(13 * k, N * FL + 3.6, 13 * k, 0xe8eef0, cx, cz, 4.6, true, true); top();                            // núcleo (colisión)
    const nm = Math.max(2, Math.round(3 * k));
    for (let i = 0; i < N; i++) {
      const y = 5 + i * FL, th = i * tw, cs = Math.cos(th), sn = Math.sin(th);
      const S = (17.2 + Math.sin(i / (N - 1) * Math.PI) * 1.6) * k;                                          // la torre engorda un poco en medio
      decoR(S - 2 * k, FL - .7, S - 2 * k, RES.teal, cx, y + FL / 2, cz, th, false); if (REAL_GLASS) B.pane(nm * 2 + 1);   // vidrio
      for (let m = -nm; m <= nm; m++) for (const sd of [-1, 1]) {                                            // montantes blancos
        const u = m * (S - 2 * k) / (nm * 2 + 1.2), v = sd * (S / 2 - 1.05 * k);
        decoR(.2, FL - .7, .2, 0xf4f6f8, cx + u * cs + v * sn, y + FL / 2, cz - u * sn + v * cs, th, false);
        decoR(.2, FL - .7, .2, 0xf4f6f8, cx + v * cs + u * sn, y + FL / 2, cz - v * sn + u * cs, th, false);
      }
      decoR(S, .6, S, 0xf2f2f4, cx, y + FL - .1, cz, th, true);                                              // forjado blanco volado
      const lit = (u, v) => wb(.06, FL - 1.4, 2.2, R.pick(WIN), cx + u * cs + v * sn, y + FL / 2, cz - u * sn + v * cs, th);
      if (R.next() < .5) lit(S / 2 - 1, R.rnd(-5, 5) * k); if (R.next() < .5) lit(-S / 2 + 1, R.rnd(-5, 5) * k);
      // jardineras con cerezo en dos esquinas opuestas (alternando)
      for (const sd of [-1, 1]) {
        const kk = (i + (sd > 0 ? 0 : 1)) % 2 ? 1 : -1, u = sd * (S / 2 - 1.6 * k), v = kk * (S / 2 - 1.6 * k);
        const px = cx + u * cs + v * sn, pz = cz - u * sn + v * cs;
        decoR(2.6 * k, .5, 2.6 * k, 0x58a84a, px, y + FL + .45, pz, th, false);
        if (i % 2 === 0 || sd > 0) sakuraD(px, y + FL + .6, pz, .8 * Math.max(.75, k), i % 4 === 0 && sd > 0);
      }
    }
    const yT = 5 + N * FL, thT = N * tw;
    decoR(18.4 * k, 1, 18.4 * k, 0xf4f4f6, cx, yT + .4, cz, thT, true);                                      // cubierta
    // cubierta escalonada en diente de sierra + pérgola de madera + dos aerogeneradores
    const pg = (u, v) => [cx + u * k * Math.cos(thT) + v * k * Math.sin(thT), cz - u * k * Math.sin(thT) + v * k * Math.cos(thT)];
    for (let j = 0; j < 4; j++) { const [px, pz] = pg((j - 1.5) * 4, 0); decoR(4 * k, 1 + j * 1.1, 14 * k, 0xf0f0f2, px, yT + 1 + (1 + j * 1.1) / 2, pz, thT, true); }
    for (const [u, v] of [[-7, -6], [-7, 6], [-1, -6], [-1, 6]]) { const [px, pz] = pg(u - 7, v); decoR(.4, 3, .4, 0x9a6a3a, px, yT + 2.4, pz, thT, false); }
    for (let j = -5; j <= 5; j += 2) { const [px, pz] = pg(-11, j); decoR(8 * k, .3, .4, 0xb07a44, px, yT + 4, pz, thT, false); }
    for (const v of [-4, 4]) {
      const [px, pz] = pg(4, v);
      decoR(.5, 9, .5, 0xeef0f2, px, yT + 1 + 4.5 + 3.4, pz, 0, false);
      decoR(.9, .9, 1.3, 0xe4e6ea, px, yT + 1 + 9 + 3.4, pz, 0, false);
      for (const a of [0, 2.1, 4.2]) decoR(.35, 4, .2, 0xf6f6f8, px + Math.sin(a) * 2, yT + 13.4 + Math.cos(a) * 2, pz, 0, false);
    }
    return yT + 14;
  }

  // suelo de la urbanización: losetas de césped en dos verdes (franjas de corte) fuera de la línea de marcha, y los maceteros
  // de la acera; la calzada de la curva o de la recta sigue en piedra
  function lawn(turn) {
    const G = [0x86c06a, 0x7ab660], E = 2.9;
    for (let x = -24.65; x <= 24.7; x += E) for (let z = -24.65; z <= 24.7; z += E) {
      const r = Math.hypot(x - 32, z + 32);
      if (turn ? r > 22.5 && r < 41.5 : Math.abs(x) < 9) continue;
      decoR(E + .02, .02, E + .02, G[Math.round((x + z) / E) & 1], x, .046, z, 0, false);
    }
  }
  const U = {
    // [3,-1] Torre apilada: se sube a la terraza jardín del vestíbulo y la barra baja en diagonal hasta la salida
    apilada: { t: 'T', noScatter: true, f() {
      const close = handMade(), [BX, BZ] = W(-12, 12), R = rngOf(BX, BZ, 31);
      lawn(true);
      ramp(0, -26, 0, 7, 6, 1.8);                                                                             // entrada de siempre
      stackedTower(-12, 13, R);
      // terraza jardín (5 m) delante de la torre: se sube por la rampa izquierda, la barra baja hacia la salida
      ramp(-13, -27, 0, 7, 12, 5, 0, [0xb8bcc4, 0xc6cad0], true);
      gardenDeck(-13, -9, 16, 12, 5, 'w');
      rail([[-6.4, -14, 6.2], [-6.4, -5, 6.2], [-1, 1.5, 5.4], [9, 5, 3.2], [17, 6.5, 1.2]]);
      // voladizo de la torre: por debajo del primer bloque oscuro se pasa (losa a 5,2 m)
      twistedTower(16, 16, R, { s: .8, n: 14, twist: 2 });                                                    // retorcida mediana (60 m)
      planter(-24, -24, 3.4, 3.4); planter(-24, -18, 3.4, 3.4);
      sakuraB(-20, -24, .95); sakuraB(23, -23, .9);
      lamp(-24, -6); lamp(-2, 24);
      close();
    } },
    // [2,-1] Torre retorcida: plaza de cerezos; salto desde la jardinera central a los cerezos rompibles
    retorcida: { t: 'T', noScatter: true, f() {
      const close = handMade(), [BX, BZ] = W(-12, 12), R = rngOf(BX, BZ, 37);
      lawn(true);
      twistedTower(-12, 12, R);
      // jardinera-cajón en la curva: rampa de subida, meseta con césped y salto de salida hacia los cerezos
      { const [x, z] = Pt(8); ramp(x, z, tan(8), 7, 7, 1.8, 0, [0xb8bcc4, 0xc6cad0], true); }
      { const [x, z] = Pt(32); gardenDeck(x, z, 9, 9, 1.8, null); }
      rail(arc(32, -32, 32, Math.PI - tan(40), Math.PI - tan(56), 3, 3, 8));
      { const [x, z] = Pt(60); gardenDeck(x, z, 8, 8, 1.8, null); }
      { const [x, z] = Pt(66); ramp(x, z, tan(80), 6, 5, 1.4, 1.8); }
      for (const [d, r] of [[78, 44], [84, 40], [72, 47]]) { const [x, z] = Pt(d, r); sakuraB(x, z, .9 + (d % 7) * .03); }
      // corro de cerezos alrededor de la torre (fuera de la marcha)
      for (const [x, z] of [[-25, -6], [-14, -6], [4, 14], [4, 24]]) sakuraB(x, z, .95);
      planter(-4, -3, 7, 2.2);
      stackedTower(16.5, 16.5, R, { s: .8, n: 5, lh: 9.8 });                                                 // apiladas medianas (58 m)
      stackedTower(-15.8, -16.5, R, { s: .8, n: 5, lh: 10.2 });
      lamp(-8, -22); lamp(6, 24);
      close();
    } },
    // [2,0] Club de la urbanización: piscina que se salta (trampolín y rampa de caída), dos torres de jardineras y uno de los dos genéricos
    piscina: { t: 'T', noScatter: true, f() {
      const close = handMade(), [BX, BZ] = W(-12, 12), R = rngOf(BX, BZ, 41);
      lawn(true);
      twistedTower(-13.5, 13.5, R, { s: .92, n: 14, twist: -3.2 });
      stackedTower(-15.8, -16, R, { s: .8, n: 5, lh: 9.8 });
      denseTower(17, 17, 15, 15, 56, 62);                                                                     // uno de los dos genéricos del barrio
      // piscina del club sobre la curva: el trampolín de la entrada la salta en línea recta
      const [kx, kz] = Pt(20); ramp(kx, kz, tan(42), 7, 6, 2.2);   // girado hacia la salida: de frente hay una torre
      const px = 8, pz = -6.5;
      decoR(13.5, .5, 10.5, 0xe8e6e0, px, .25, pz, 0, false);
      decoR(12, .1, 9, 0x4cc4e8, px, .52, pz, 0, false, true);
      decoR(11, .06, .3, 0xf8f8f8, px, .58, pz - 2, 0, false); decoR(11, .06, .3, 0xf8f8f8, px, .58, pz + 2, 0, false);
      // caseta del club con tumbonas en la esquina interior
      solid(6, 3.2, 5, RES.white, 21, -21); decoR(7, .4, 6, 0x4cc4e8, 21, 3.4, -21, 0, true);
      for (const k of [0, 1, 2]) decoR(1, .45, 2.2, k % 2 ? 0xf2c230 : 0xf4f4f0, 14 + k * 1.6, .25, -25, 0, false);
      sakuraB(4, 24, .95); sakuraB(4, 14, .9); sakuraB(3, 5, 1);
      planter(-6, -4, 7, 2.2); planter(-4, 2, 2.2, 4);
      lamp(24, -14); lamp(-4, -14);
      close();
    } },
    // [3,0] Paseo de los cerezos: dos barras curvas (dentro y fuera) entre maceteros, dos torres de jardineras y el otro genérico
    paseo: { t: 'T', noScatter: true, f() {
      const close = handMade(), [BX, BZ] = W(-12, 12), R = rngOf(BX, BZ, 43);
      lawn(true);
      ramp(0, -26, 0, 7, 6, 1.8);
      twistedTower(-12, 12, R, { n: 15, twist: -3.6 });                                                       // retorcida grande (63 m)
      stackedTower(16.5, 16.5, R, { s: .82, n: 5, lh: 10 });
      denseTower(-17, -17, 14, 14, 55, 60);                                                                   // el otro genérico del barrio
      rail(corner(22)); rail(corner(42));                                                                     // dos barras: por dentro o por fuera
      { const [x, z] = Pt(62, 47); sakuraB(x, z, .9); }
      for (const d of [30, 55]) { const [x, z] = Pt(d, 15); planter(x, z, 2.4, 2.4); }
      lamp(-6, -6); lamp(-10, -8);
      close();
    } },
  };

  // =================== RASCACIELOS SINGULARES (uno de cada) ===================
  // pared de giro (roja y blanca, flechas amarillas): te gira 90° hacia +x local, hacia donde sigue la pieza
  function turnWall(x, z, w, d, y0, h) {
    solid(w, h, d, 0xd83a4a, x, z, y0, true, false);
    const b = boxes.at(-1), [ax, az] = W(0, 0), [bx, bz] = W(1, 0); b.turn = [Math.round(bx - ax), Math.round(bz - az)];
    for (const y of [y0 + h * .3, y0 + h * .7]) decoR(w + .1, .5, d + .1, 0xf4f4e8, x, y, z, 0, false);
    for (const c of [-w / 4, w / 4]) for (let k = -2; k <= 2; k++) decoR(.6, .6, .2, 0xf2c230, x + c - Math.abs(k) * .45, y0 + h / 2 + k * .45, z - d / 2 - .1, 0, false, true);
  }
  // barra en arco (sube a media curva y baja): sigue el giro a radio r
  const archRail = (r, hMid = 3.6, a = .97, m = (a + .53) / 2) => rail([...arc(32, -32, r, Math.PI * a, Math.PI * m, 1.2, hMid, 8), ...arc(32, -32, r, Math.PI * m, Math.PI * .53, hMid, 1.2, 8).slice(1)]);
  // aspa escalonada en píxeles sobre una cara (como las riostras en X de la torre)
  function xFace(cx, cz, w, d, y0, y1, col, step = 1.9) {
    const H = y1 - y0, n = Math.max(6, Math.round(H / step));
    for (const [fu, fv, L, ax] of [[0, d / 2, w, 1], [0, -d / 2, w, 1], [w / 2, 0, d, 0], [-w / 2, 0, d, 0]]) {
      const Le = L - 1.6, bw = Le / n + .55, bh = H / n + .55;
      for (let k = 0; k < n; k++) {
        const t = (k + .5) / n, u = (t - .5) * Le, y = y0 + t * H;
        for (const s of [1, -1]) {
          const px = ax ? cx + s * u : cx + fu + Math.sign(fu) * .22, pz = ax ? cz + fv + Math.sign(fv) * .22 : cz + s * u;
          decoR(ax ? bw : .42, bh, ax ? .42 : bw, col, px, y, pz, 0, false);
        }
      }
    }
  }
  // marco de cantos (pilares de esquina y vigas de borde) de un volumen
  function edgeFrame(cx, cz, w, d, y0, y1, col, t = 1.1) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) decoR(t, y1 - y0, t, col, cx + sx * (w / 2 - t / 2 + .25), (y0 + y1) / 2, cz + sz * (d / 2 - t / 2 + .25), 0, false);
    for (const y of [y0 + .5, y1 - .5]) decoR(w + .55, 1, d + .55, col, cx, y, cz, 0, false);
  }

  // --- Torre X: tres cuerpos de vidrio azul petróleo con riostras blancas en X y corona abierta (98 m) ---
  function xTower(cx, cz, R) {
    const TEAL = 0x2c627c, LINE = 0x4b8ea8, WHITE = 0xf2f4f6;
    const tiers = [[24, 0, 42], [20, 42, 72], [16, 72, 92]];
    for (const [S, y0, y1] of tiers) {
      block(cx, cz, S, S, y0, y1, TEAL, { glass: REAL_GLASS ? 0x5a9ab8 : LINE, mull: 0x3c7a94, fl: 3.5, band: REAL_GLASS ? .8 : .16, col: 3, lit: .12, R, skip: y0 ? 0 : 4.5 });
      edgeFrame(cx, cz, S, S, y0, y1, WHITE);
      xFace(cx, cz, S, S, y0 + 1, y1 - 1, WHITE);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) decoR(.8, .8, .8, 0xe8b440, cx + sx * (S / 2 + .2), y1 + .3, cz + sz * (S / 2 + .2), 0, false, true);   // remates dorados
      if (y0 > 0) for (const s of [-1, 1]) {                                                                   // lucernarios en el retranqueo
        decoR(S * .45, 1.4, 2.2, 0xa8e0f4, cx, y0 + .7, cz + s * (S / 2 + 2.6), 0, true);
        decoR(2.2, 1.4, S * .45, 0xa8e0f4, cx + s * (S / 2 + 2.6), y0 + .7, cz, 0, true);
      }
    }
    // vestíbulo: marquesinas blancas en las cuatro caras
    for (const s of [-1, 1]) { decoR(7, .6, 2.6, WHITE, cx, 4.2, cz + s * 13.2, 0, true); decoR(2.6, .6, 7, WHITE, cx + s * 13.2, 4.2, cz, 0, true); }
    // corona abierta (92..98 m): pilares, anillos y caja de vidrio dentro
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) decoR(1, 6, 1, WHITE, cx + sx * 7.5, 95, cz + sz * 7.5, 0, true);
    for (const y of [95, 97.6]) { for (const s of [-1, 1]) { decoR(16, .8, 1, WHITE, cx, y, cz + s * 7.5, 0, false); decoR(1, .8, 16, WHITE, cx + s * 7.5, y, cz, 0, false); } }
    for (const s of [-1, 1]) for (const k of [-2.5, 2.5]) { decoR(.5, 6, .5, WHITE, cx + k, 95, cz + s * 7.5, 0, false); decoR(.5, 6, .5, WHITE, cx + s * 7.5, 95, cz + k, 0, false); }
    decoR(6, 2.6, 6, 0xa8e0f4, cx, 93.3, cz, 0, true); wb(5.6, 2, 5.6, 0xd8f4ff, cx, 93.3, cz);
    antenna(cx + 2.5, 92, cz - 2.5, 11, .45);
  }

  // --- Torre inclinada: azul marino con tejado de cristal escalonado hacia la calle, mirador y letrero amarillo (84 m) ---
  function slantTower(cx, cz, w, d, R) {
    const NAVY = 0x2a4c7c, WH = 0xeef0f2;
    block(cx, cz, w + 2, d + 2, 0, 6, WH, { glass: 0x24426e, mull: 0xd8dce4, fl: 6, band: .7, col: 3, lit: .3, R });
    block(cx, cz, w, d, 6, 66, WH, { glass: NAVY, mull: 0x1e3a62, fl: 3.6, band: .84, col: 2, lit: .2, R });
    // tejado: escalones de cristal que suben de la cara de la calle (z-) a la trasera (z+)
    const N = 7, sh = 2.4;
    for (let i = 0; i < N; i++) {
      const dd = d - i * d / N, zc = cz + d / 2 - dd / 2, y = 66 + i * sh;
      decoR(w, sh, dd, i % 2 ? 0x3a6aa4 : 0x4476b0, cx, y + sh / 2, zc, 0, true);
      decoR(w + .3, .35, .5, WH, cx, y + sh - .1, cz - d / 2 + i * d / N + .2, 0, false);               // canto blanco de cada escalón
      if (i < N - 1) for (const s of [-1, 1]) decoR(.4, sh, dd, WH, cx + s * (w / 2 + .1), y + sh / 2, zc, 0, false);
    }
    const yT = 66 + N * sh, dT = d / N;
    decoR(w + .4, .6, dT + .4, WH, cx, yT + .3, cz + d / 2 - dT / 2, 0, true);
    for (const k of [-1, 1]) {                                                                                 // antenas parabólicas
      decoR(.6, 1.6, .6, 0xc8ccd2, cx + k * 4, yT + 1.4, cz + d / 2 - 1.4, 0, false);
      decoR(2.6, 2.6, .5, 0xf0f0ee, cx + k * 4, yT + 3, cz + d / 2 - 1.6, .3 * k, true);
    }
    antenna(cx - w / 2 + 2, yT + .6, cz + d / 2 - 1.2, 6, .4);
    // mirador de vidrio en voladizo en la esquina de la calle (y = 34..40 m)
    const mx = cx + w / 2 - 3, mz = cz - d / 2 + 2.5;
    decoR(7, 6, 6, 0x9ae8f2, mx + .9, 37, mz - .9, 0, true);
    decoR(7.4, .5, 6.4, 0x3a4250, mx + .9, 40.2, mz - .9, 0, false); decoR(7.4, .5, 6.4, 0x3a4250, mx + .9, 33.8, mz - .9, 0, false);
    wb(6.6, 5, 5.6, 0xc8f8ff, mx + .9, 37, mz - .9);
    // letrero amarillo luminoso en la fachada de la calle
    decoR(6, 1.6, .5, 0xf2d230, cx + w / 4, 58, cz - d / 2 - .3, 0, false, true); wb(6.2, 1.8, .4, 0xfff070, cx + w / 4, 58, cz - d / 2 - .35);
  }

  // --- Torre escalonada: tres cuerpos con pilastras, corona en gradas y dos antenas rojas (90 m) ---
  function stepTower(cx, cz, R) {
    const BODY = 0xe8e6ee, GL = 0xb4cce6, PIER = 0xf4f2f6;
    block(cx, cz, 24, 24, 0, 36, BODY, { glass: GL, mull: PIER, piers: PIER, fl: 3.6, band: .6, col: 2.4, lit: .25, R, skip: 4.4 });
    decoR(24.6, 4.4, 24.6, 0xb8d0ea, cx, 2.2, cz, 0, false);                                                  // planta baja acristalada
    decoR(25, .8, 25, PIER, cx, 4.6, cz, 0, false);
    const c2x = cx - 2, c2z = cz + 2;
    block(c2x, c2z, 18, 18, 36, 64, BODY, { glass: GL, mull: PIER, piers: PIER, fl: 3.6, band: .6, col: 2.2, lit: .25, R });
    decoR(18.8, .8, 18.8, PIER, c2x, 64.2, c2z, 0, false); decoR(24.8, .8, 24.8, PIER, cx, 36.2, cz, 0, false);
    const c3x = cx - 3, c3z = cz + 3;
    block(c3x, c3z, 12, 12, 64, 84, BODY, { glass: GL, mull: PIER, piers: PIER, fl: 3.6, band: .6, col: 2, lit: .3, R });
    decoR(10, 3, 10, PIER, c3x, 85.5, c3z, 0, true); decoR(7, 2.4, 7, PIER, c3x, 88.2, c3z, 0, true);          // corona en gradas
    for (const [k, h] of [[-1.6, 10], [1.8, 7]]) {
      decoR(1, 3, 1, 0x8a8e98, c3x + k, 90.9, c3z, 0, false);
      decoR(.4, h, .4, 0xd8dce4, c3x + k, 92.4 + h / 2, c3z, 0, false);
      for (let y = 93; y < 92 + h; y += 2.4) decoR(.6, .5, .6, 0xd83a3a, c3x + k, y, c3z, 0, false, true);
      const [X, Z] = W(c3x + k, c3z); fx.beacons.push([X, 92.6 + h, Z]);
    }
    // tira de neón cian vertical en la arista del segundo cuerpo
    decoR(.7, 20, .7, 0x38e8ff, c2x + 9.3, 50, c2z - 9.3, 0, false, true); wb(.8, 20, .8, 0x70f4ff, c2x + 9.4, 50, c2z - 9.4);
  }

  // --- Torre art déco: fuste blanco con el hueco escalonado rojo y la calle que la atraviesa por un pórtico (92 m) ---
  function decoTower(R) {
    const BODY = 0xe4e6f0, PIER = 0xf2f2f8, GL = 0xbac6e2, RED = 0xe0503a, zc = 5, D = 22;
    const fo = { glass: GL, mull: PIER, piers: PIER, fl: 3.6, band: .55, col: 2, lit: .25, R };
    block(-10, zc, 8, D, 0, 84, BODY, fo); block(10, zc, 8, D, 0, 84, BODY, fo);                             // alas (paredes del pórtico)
    block(0, zc, 12, D, 10, 44, BODY, fo);                                                                    // sobre el pórtico (losa a 10 m)
    block(0, zc, 12, D, 64, 84, BODY, fo);                                                                    // sobre el hueco
    // gradas del hueco (rellenan las esquinas del arco escalonado)
    for (const [hw, y0, y1] of [[5, 58, 60], [4, 60, 62], [2, 62, 64]]) for (const s of [-1, 1]) decoR(6 - hw, y1 - y0, D, BODY, s * (hw + (6 - hw) / 2), (y0 + y1) / 2, zc, 0, false);
    // contrafuertes laterales escalonados y zócalo en gradas
    for (const s of [-1, 1]) {
      solid(3, 52, 16, PIER, s * 15.5, zc, 0, true, true); top();
      decoR(3.2, 6, 12, PIER, s * 15.5, 55, zc, 0, true);
      if (REAL_GLASS) for (let y = 11; y < 50; y += 3.6) { decoR(3.12, 2, 12, GL, s * 15.5, y, zc, 0, false); B.pane(1, 6); }   // ventanas en el costado
      solid(5, 8, 26, BODY, s * 19.5, zc, 0, true, true); top();
      solid(4, 4, 28, PIER, s * 24, zc, 0, true, true); top();
      for (const y of [2.2, 6.2]) decoR(5.2, 1.2, 26.2, GL, s * 19.5, y, zc, 0, false);
    }
    // corona: retranqueo con pretil, linterna y dos antenas con baliza roja
    decoR(22, 4, 16, BODY, 0, 86, zc, 0, true); decoR(22.6, .6, 16.6, PIER, 0, 88.2, zc, 0, false);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) decoR(.6, 1.2, .6, 0xe04040, sx * 11, 89, zc + sz * 8, 0, false, true);
    decoR(10, 4, 8, BODY, 0, 90, zc, 0, true);
    for (const k of [-2.5, 2.5]) antenna(k, 92, zc, 9, .45);
    // marcos rojos escalonados (pórtico y hueco) en las dos fachadas
    const frame = (zf, yb, yr, steps, base = true) => {
      const T = .7, pts = [[6, yr], ...steps];
      for (const s of [-1, 1]) decoR(T, yr - yb, T, RED, s * 6.3, (yb + yr) / 2, zf, 0, false);
      let [hw0, y0] = pts[0];
      for (let i = 1; i < pts.length; i++) {
        const [hw, y] = pts[i];
        for (const s of [-1, 1]) { decoR(T, y - y0 + T, T, RED, s * (hw0 + .3), (y0 + y) / 2, zf, 0, false); decoR(hw0 - hw + T, T, T, RED, s * ((hw0 + hw) / 2 + .3), y, zf, 0, false); }
        hw0 = hw; y0 = y;
      }
      decoR(hw0 * 2 + T, T, T, RED, 0, y0 + .3, zf, 0, false);
      if (base) decoR(12.6, T, T, RED, 0, yb - .3, zf, 0, false);
    };
    for (const zf of [zc - D / 2 - .4, zc + D / 2 + .4]) {
      frame(zf, 44, 58, [[5, 60], [4, 62], [2, 64]]);
      frame(zf, .3, 7, [[5, 8.2], [3.5, 9.4]], false);
    }
    // techo del pórtico iluminado
    for (let z = -4; z <= 14; z += 4.5) { decoR(10, .2, 1.2, 0xfff4d8, 0, 9.85, z, 0, false, true); }
  }

  // --- Torres gemelas: piedra y vidrio turquesa, pasarela alta con franja roja y helipuerto (80 y 64 m) ---
  function twinTower(cx, cz, w, d, yTop, R, heli) {
    const STONE = 0xd6cdbd, GL = 0x34b0d6, PIL = 0xc8bfae;
    const fo = { glass: GL, mull: PIL, fl: 3.2, band: .5, col: 2.6, lit: .25, R };
    const yMid = Math.round(yTop * .62);
    block(cx, cz, w, d, 8, yMid, STONE, fo);
    for (const sx of [-1, 1]) decoR(1.6, yMid - 8, d + .6, PIL, cx + sx * (w / 2 + .1), (yMid + 8) / 2, cz, 0, false);   // pilastras laterales
    block(cx, cz, w - 2, d - 3, yMid, yTop, STONE, { ...fo, col: 2.4 });
    for (let y = 11; y < yTop; y += 3.2) decoR((y < yMid ? w : w - 2) + 1.2, .5, (y < yMid ? d : d - 3) + 1.2, STONE, cx, y + 1.3, cz, 0, false);   // cornisas corridas
    decoR(w - .6, .8, d - 2.6, PIL, cx, yTop + .4, cz, 0, true);
    if (heli) {
      decoR(w - 2.4, .5, w - 2.4, 0x2a2e38, cx, yTop + 1, cz, 0, true);
      decoR(w - 3.6, .1, w - 3.6, 0xf4f4f0, cx, yTop + 1.28, cz, 0, false);
      decoR(w - 4.4, .12, w - 4.4, 0x2a2e38, cx, yTop + 1.32, cz, 0, false);
      for (const s of [-1, 1]) decoR(.9, .14, 4.4, 0xf4f4f0, cx + s * 1.4, yTop + 1.36, cz, 0, false);
      decoR(2.8, .14, .8, 0xf4f4f0, cx, yTop + 1.36, cz, 0, false);
      const [X, Z] = W(cx, cz); fx.beacons.push([X, yTop + 2, Z]);
    } else {
      for (const k of [-2, 2]) { decoR(3, 3.4, 3, 0xc4beb2, cx + k, yTop + 2.5, cz + 2, 0, true); decoR(3.4, .6, 3.4, 0x9a948a, cx + k, yTop + 4.4, cz + 2, 0, false); }
      antenna(cx - 3, yTop + .8, cz - 4, 5, .35);
    }
  }
  // podio oscuro de las gemelas con portones de garaje
  function twinPodium(cx, cz, w, d, h, R) {
    block(cx, cz, w, d, 0, h, 0x3c4048, { glass: 0x5a7a9a, mull: 0x2c3036, fl: 4, band: .35, col: 3, lit: .3, R });
    decoR(w + .4, .6, d + .4, 0x4c5058, cx, h - .3, cz, 0, false);
  }

  const S1 = {
    // [-3,0] Torre X: dos barras en arco que siguen el giro (por dentro o por fuera), con riostras en X de soporte
    torreX: { t: 'T', noScatter: true, f() {
      const close = handMade(), [BX, BZ] = W(-12, 12), R = rngOf(BX, BZ, 53);
      ramp(0, -26, 0, 7, 6, 1.8);
      xTower(-12, 12, R);
      archRail(23); archRail(41, 4, .72);   // la de fuera empieza pasada la línea de la rampa: si no, le corta el salto

      for (const [r, hm] of [[23, 3.6], [41, 4]]) {                                                             // riostra en X bajo lo alto de cada arco
        const [x, z] = Pt(r > 30 ? 67 : 45, r);
        for (let k = 0; k < 5; k++) for (const s of [-1, 1]) decoR(.5, .8, .5, 0xf2f4f6, x + s * (k - 2) * .55 * .707, .5 + k * (hm - 1) / 5, z + s * (k - 2) * .55 * .707, tan(r > 30 ? 67 : 45), false);
      }
      sakuraB(22, -22, .9); planter(-22, -18, 6, 2.4); planter(18, 20, 2.4, 6);
      lamp(-14, -20); lamp(14, 14);
      close();
    } },
    // [-3,-2] Torre inclinada: rampa de cristal a la terraza (7 m); desde ahí, salto sobre la curva o barra de bajada
    inclinada: { t: 'T', noScatter: true, f() {
      const close = handMade(), [BX, BZ] = W(-14, 14), R = rngOf(BX, BZ, 59);
      slantTower(-14, 14.5, 18, 16, R);
      ramp(-13, -27, 0, 8, 15, 7, 0, [0x4476b0, 0x3a6aa4], true);
      platform(-13, -3.5, 22, 17, 7);
      decoR(20.6, .06, 15.6, 0x34507a, -13, 7.06, -3.5, 0, false);
      ramp(-5.5, -4, Math.PI / 2, 6, 3.5, 1.4, 7);                                                              // salto hacia la salida
      rail([[-13, -9, 8.2], [-12.6, -4, 8.2], [-10.6, .6, 8.2], [-6.6, 3, 8.2], [-1, 3, 7.2], [6, 1.4, 3.8], [13, 0, 1.2]]);                                     // o barra de bajada
      rail(corner(24));
      sakuraB(22, -22, .95); planter(-24, -24, 2.4, 6);
      lamp(-20, -20); lamp(16, 16);
      close();
    } },
    // [1,3] Torre escalonada: tres terrazas en escalera (2, 4 y 6 m) y salto desde la última hacia la salida
    escalonada: { t: 'T', noScatter: true, f() {
      const close = handMade(), [BX, BZ] = W(-13, 14), R = rngOf(BX, BZ, 61);
      stepTower(-13, 14, R);
      ramp(-14, -27, 0, 6, 7, 2, 0, [0xd8d6de, 0xe4e2ea], true);
      platform(-14, -16, 10, 8, 2);
      ramp(-14, -18, 0, 6, 6, 2, 2, [0xd8d6de, 0xe4e2ea], true);
      platform(-14, -8, 10, 8, 4);
      ramp(-14, -10, 0, 6, 6, 2, 4, [0xd8d6de, 0xe4e2ea], true);
      platform(-14, -1, 10, 6, 6);
      ramp(-11, -2, Math.PI / 2, 4, 3, 1.2, 6);                                                                  // salto hacia la salida
      turnWall(-14, 1.6, 10, .8, 6, 4);                                                                          // si sigues recto, la pared te gira
      rail(corner(24));
      sakuraB(22, -22, .9); planter(-23, -24, 4, 2.4);
      lamp(-4, -20); lamp(16, 18);
      close();
    } },
    // [0,-2] Torre art déco: la calle atraviesa el rascacielos por un pórtico escalonado, con barras en las dos paredes
    artdeco: { t: 'S', noScatter: true, f() {
      const close = handMade(), [BX, BZ] = W(0, 5), R = rngOf(BX, BZ, 67);
      ramp(0, -27, 0, 6, 6, 1.6);
      decoTower(R);
      { const [x, z] = W(0, 5); anchors.push({ type: 'hole', x, z, y: 44.4 }); }                                // suelo del hueco (44 m): destino del turbo-salto de la torre giratoria
      for (const x of [-4.4, 4.4]) rail([[x, -5, 1.3], [x, 15, 1.3]]);
      for (const x of [-11, 11]) { planter(x, -16, 4, 2.4); lamp(x, 24); }
      sakuraB(-18, -20, .9); sakuraB(18, -20, .95);
      close();
    } },
    // [2,1] Torres gemelas: se pasa por debajo de la pasarela baja; dos terrazas paralelas (izquierda o derecha) con barra de bajada
    gemelas: { t: 'S', noScatter: true, f() {
      const close = handMade(), [BX, BZ] = W(0, 0), R = rngOf(BX, BZ, 71);
      twinPodium(-20, 0, 12, 28, 8, R); twinPodium(20, 6, 12, 32, 8, R);
      twinTower(-20, 0, 12, 16, 80, R, true);
      twinTower(20, 8, 12, 16, 64, R, false);
      glassBridge(0, 4, 28, 4, 34, 4, 0xc8bfae, 0x34b0d6, 0xd83a3a);                                            // pasarela alta
      for (const s of [-1, 1]) {
        ramp(s * 11, -26, 0, 6, 14, 5, 0, [0x8a8e96, 0x9a9ea6], true);
        platform(s * 11, 0, 6, 24, 5);
        rail([[s * 11, -10, 6.2], [s * 11, 11, 6.2], [s * 10.6, 18, 3.6], [s * 10.2, 25, 1.2]]);
      }
      glassBridge(0, 0, 16, 6, 3.9, 1.1, 0x4c5058, 0x9ad8ee, null);                                             // pasarela baja (por debajo se pasa)
      for (const s of [-1, 1]) decoR(16, 1, .12, 0x9ad8ee, 0, 5.5, s * 2.9, 0, false);
      lamp(-18, -22); lamp(18, -22);
      close();
    } },
  };

  // =================== BARRIO HONGYADONG (celdas [-2,3], [-3,3] y [-3,2], alrededor de la pagoda de [-2,2]) ===================
  // La pagoda negra y roja manda; el resto son variantes de su estilo: torres negras con bandas grises, zócalo rojo y oro,
  // aleros de teja negra, pasarelas cubiertas con arcos entre edificios, pórticos ceremoniales, puestos y el puente rojo arqueado.
  const CN = { black: 0x26282f, band: 0x8c8c94, red: 0xc8323a, gold: 0xe8b23c, tile: 0x1c1d24, stone: 0xb8b0a2, beige: 0xd8cdb8, win: 0xd8b45a };
  const lantern = (x, y, z, s = 1) => {
    decoR(.06, .4 * s, .06, 0x1e202c, x, y + .45 * s, z, 0, false);
    decoR(.6 * s, .7 * s, .6 * s, 0xe0323a, x, y, z, 0, false);
    decoR(.44 * s, .1 * s, .44 * s, CN.gold, x, y - .4 * s, z, 0, false);
    wb(.66 * s, .6 * s, .66 * s, 0xff5442, x, y, z);
  };
  // alero de pagoda: teja negra en dos escalones, canto dorado, banda roja y esquinas levantadas
  function eave(cx, cz, w, d, y, lan = true) {
    decoR(w + .5, .7, d + .5, CN.red, cx, y - .45, cz, 0, false);
    decoR(w + 3.2, .6, d + 3.2, CN.tile, cx, y + .2, cz, 0, true);
    decoR(w + 3.3, .16, d + 3.3, CN.gold, cx, y - .1, cz, 0, false, true);
    decoR(w + 1.8, .55, d + 1.8, CN.tile, cx, y + .7, cz, 0, true);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) decoR(.7, .7, .7, CN.gold, cx + sx * (w / 2 + 1.7), y + .55, cz + sz * (d / 2 + 1.7), 0, false, true);
    if (lan) for (const sx of [-1, 1]) for (const sz of [-1, 1]) lantern(cx + sx * (w / 2 + 1), y - 1.4, cz + sz * (d / 2 + 1), .8);
  }
  // torre negra de bandas grises con zócalo rojo y oro, ventanas cálidas y azotea con máquinas (o corona de pagoda)
  function cnTower(cx, cz, w, d, h, R, o = {}) {
    solid(w, h, d, CN.black, cx, cz, 0, true, true); top();
    // zócalo: soportales oscuros entre pilares rojos, banda dorada y toldos
    decoR(w + .3, 1.2, d + .3, CN.red, cx, 6.2, cz, 0, false);
    decoR(w + .5, .4, d + .5, CN.gold, cx, 7, cz, 0, false, true);
    for (const [fu, fv, L, ax] of [[0, d / 2, w, 1], [0, -d / 2, w, 1], [w / 2, 0, d, 0], [-w / 2, 0, d, 0]]) {
      const n = Math.max(2, Math.round(L / 3.4));
      for (let i = 0; i <= n; i++) {
        const a = (i / n - .5) * (L - .6), px = ax ? cx + a : cx + fu + Math.sign(fu) * .2, pz = ax ? cz + fv + Math.sign(fv) * .2 : cz + a;
        decoR(ax ? .6 : .4, 5.6, ax ? .4 : .6, CN.red, px, 2.8, pz, 0, false);
      }
      for (let i = 0; i < n; i++) {
        const a = ((i + .5) / n - .5) * (L - .6), px = ax ? cx + a : cx + fu + Math.sign(fu) * .12, pz = ax ? cz + fv + Math.sign(fv) * .12 : cz + a;
        wb(ax ? L / n - 1.4 : .06, 2.4, ax ? .06 : L / n - 1.4, 0xffd47a, px, 1.6, pz);
        if (i % 2 === 0 && o.awn !== false) {
          const ox = ax ? 0 : Math.sign(fu) * 1, oz = ax ? Math.sign(fv) * 1 : 0;
          decoR(ax ? L / n - 1 : 1.8, .3, ax ? 1.8 : L / n - 1, i % 4 ? 0xf2c230 : CN.red, px + ox, 4.1, pz + oz, 0, false);
        }
      }
    }
    // plantas: forjados grises corridos y ventanas pequeñas cálidas
    for (let y = 9; y < h - 1.5; y += 3.6) {
      decoR(w + .5, .55, d + .5, CN.band, cx, y + 2.9, cz, 0, false);
      if (REAL_GLASS) { decoR(w + .1, 2.6, d + .1, 0x37373c, cx, y + 1.3, cz, 0, false); B.pane(Math.max(2, Math.floor(w / 2.6)), Math.max(2, Math.floor(d / 2.6))); }   // cristal ahumado detrás de las ventanas
      for (const [fu, fv, L, ax] of [[0, d / 2, w, 1], [0, -d / 2, w, 1], [w / 2, 0, d, 0], [-w / 2, 0, d, 0]]) {
        const n = Math.max(2, Math.floor(L / 2.6));
        for (let i = 0; i < n; i++) {
          if (R.next() < .25) continue;
          const a = ((i + .5) / n - .5) * (L - 1), px = ax ? cx + a : cx + fu + Math.sign(fu) * .08, pz = ax ? cz + fv + Math.sign(fv) * .08 : cz + a;
          decoR(ax ? .9 : .1, 1.3, ax ? .1 : .9, CN.win, px, y + 1.3, pz, 0, false);
          if (R.next() < .45) wb(ax ? .95 : .06, 1.35, ax ? .06 : .95, R.pick(WIN), px + (ax ? 0 : Math.sign(fu) * .05), y + 1.3, pz + (ax ? Math.sign(fv) * .05 : 0));
        }
      }
    }
    // rótulo vertical rojo y blanco en una cara
    if (o.sign) { const [sx, sz] = o.sign; decoR(.4, 9, 1.4, CN.red, cx + sx, h * .55, cz + sz, 0, false); for (let k = 0; k < 4; k++) decoR(.45, .9, 1, 0xf4f0e8, cx + sx, h * .55 - 3.4 + k * 2.2, cz + sz, 0, false); wb(.5, 8.6, 1.2, 0xff6070, cx + sx, h * .55, cz + sz); }
    // pantallas LED pixel-art (o.led = [cara, variante, y0, y1, desplazamiento a lo largo de la cara, grupo del espectáculo] o lista;
    // caras: +z, −z, +x, −x; variante 11 + nº del panel de src/city/led-panels/), cada una con su bastidor
    const leds = o.led ? (Array.isArray(o.led[0]) ? o.led : [o.led]) : [];
    for (const [fi, variant, y0, y1, sh = 0, show] of leds) {
      const [fu, fv, L, ax] = [[0, d / 2, w, 1], [0, -d / 2, w, 1], [w / 2, 0, d, 0], [-w / 2, 0, d, 0]][fi];
      const ph = y1 - y0, pw = Math.min(L - 3, ph / 2), ym = (y0 + y1) / 2, nx = ax ? 0 : Math.sign(fu), nz = ax ? Math.sign(fv) : 0;
      const bx = cx + fu + nx * .3 + (ax ? sh : 0), bz = cz + fv + nz * .3 + (ax ? 0 : sh);
      decoR(ax ? pw + .8 : .12, ph + .8, ax ? .12 : pw + .8, 0x111218, bx, ym, bz, 0, false);
      for (const s of [-1, 1]) {
        decoR(ax ? pw + 1 : .16, .2, ax ? .16 : pw + 1, CN.gold, bx, ym + s * (ph / 2 + .45), bz, 0, false, true);
        decoR(ax ? .2 : .16, ph + 1, ax ? .16 : .2, CN.gold, bx + (ax ? s * (pw / 2 + .45) : 0), ym, bz + (ax ? 0 : s * (pw / 2 + .45)), 0, false, true);
      }
      const lx = bx + nx * .1, lz = bz + nz * .1, [FX, FZ] = W(lx, lz), [NX, NZ] = W(lx + nx, lz + nz);
      fx.ledFacades.push({ x: FX, y: ym, z: FZ, yaw: Math.atan2(NX - FX, NZ - FZ), w: pw * getK(), h: ph, variant, phase: 0, show });
    }
    cnNight(cx, cz, w, d, h, leds.map(l => l[0]));
    decoR(w + .4, .9, d + .4, 0x9a9aa2, cx, h + .45, cz, 0, false);                                            // pretil
    if (o.pagoda) {
      eave(cx, cz, w, d, h + 1.2);
      solid(w * .6, 5, d * .6, CN.black, cx, cz, h + 1.2, true, true); top();
      wb(w * .6 + .1, 1.4, .1, 0xffc860, cx, h + 2.6, cz + d * .3 + .06); wb(w * .6 + .1, 1.4, .1, 0xffc860, cx, h + 2.6, cz - d * .3 - .06);
      decoR(w * .6 + .3, 1, d * .6 + .3, CN.red, cx, h + 4.2, cz, 0, false);
      eave(cx, cz, w * .6, d * .6, h + 6.6, false);
      decoR(1, 3.6, 1, CN.gold, cx, h + 9, cz, 0, false, true);
      const [X, Z] = W(cx, cz); fx.beacons.push([X, h + 11, Z]);
    } else {
      for (const [ux, uz] of [[-w / 4, -d / 4], [w / 5, -d / 4], [-w / 4, d / 5]]) {                       // máquinas de aire
        decoR(2.6, 1.6, 2, 0xe4e4e8, cx + ux, h + 1.7, cz + uz, 0, true);
        decoR(1, .1, 1, 0x3a3c44, cx + ux - .6, h + 2.55, cz + uz, 0, false); decoR(1, .1, 1, 0x3a3c44, cx + ux + .6, h + 2.55, cz + uz, 0, false);
      }
      decoR(3, 3.4, 3, 0xc8c8cc, cx + w / 4, h + 2.6, cz + d / 4, 0, true);                                   // caseta / depósito
      if (o.tanks) for (const k of [-1.6, 1.6]) { decoR(2.4, 3, 2.4, 0xd8dade, cx - w / 4 + k, h + 3.4, cz + d / 4, 0, true); decoR(1.6, .5, 1.6, 0xb0b2b8, cx - w / 4 + k, h + 5.1, cz + d / 4, 0, false); }
    }
  }
  // neón del barrio: de día son rótulos oscuros con canto de color; de noche brillan (lote WB, solo visible de noche)
  const NEON = [0xff3b5c, 0xff8a2a, 0x38e8ff, 0xff4fd8, 0xffd23a, 0xff3b30];
  function cnNight(cx, cz, w, d, h, skip = []) {   // skip: caras con pantalla LED (sin rótulos verticales)
    const [X0, Z0] = W(cx, cz), Rn = rngOf(X0, Z0, 113);   // azar propio: no cambia las ventanas
    const faces = [[0, d / 2, w, 1], [0, -d / 2, w, 1], [w / 2, 0, d, 0], [-w / 2, 0, d, 0]];
    // rótulos verticales con caracteres (dos o tres por torre, en caras distintas y alturas distintas)
    const nS = 2 + (Rn.next() < .5 ? 1 : 0);
    for (let i = 0; i < nS; i++) {
      const fi = (i + (Rn.next() * 4 | 0)) % 4, [fu, fv, L, ax] = faces[fi], col = Rn.pick(NEON);
      const a = (Rn.next() - .5) * (L - 3), sH = 6 + Rn.next() * 6, y = 10 + Rn.next() * Math.max(1, h - sH - 16) + sH / 2;
      if (skip.includes(fi)) continue;
      const off = .45, px = ax ? cx + a : cx + fu + Math.sign(fu) * off, pz = ax ? cz + fv + Math.sign(fv) * off : cz + a;
      decoR(ax ? 1.5 : .35, sH, ax ? .35 : 1.5, 0x1c1d24, px, y, pz, 0, false);
      decoR(ax ? 1.7 : .3, .25, ax ? .3 : 1.7, col, px, y + sH / 2, pz, 0, false); decoR(ax ? 1.7 : .3, .25, ax ? .3 : 1.7, col, px, y - sH / 2, pz, 0, false);
      wb(ax ? 1.6 : .4, sH + .2, ax ? .4 : 1.6, col, px, y, pz);
      for (let k = 0; k < Math.floor(sH / 1.6); k++) wb(ax ? .9 : .45, .9, ax ? .45 : .9, 0xfff4e0, px + (ax ? 0 : Math.sign(fu) * .05), y - sH / 2 + 1 + k * 1.6, pz + (ax ? Math.sign(fv) * .05 : 0));
    }
    // cinta de neón sobre los soportales y marco de neón en la cornisa
    const cb = Rn.pick(NEON);
    wb(w + .9, .22, d + .9, cb, cx, 7.55, cz);
    for (const [fu, fv, L, ax] of faces) wb(ax ? L + .5 : .14, .18, ax ? .14 : L + .5, 0xffbe38, cx + fu + Math.sign(fu) * .25, h - .2, cz + fv + Math.sign(fv) * .25);
    // un cartel horizontal en lo alto de una cara (rojo o dorado), con su soporte
    { const [fu, fv, L, ax] = faces[Rn.next() * 4 | 0], col = Rn.next() < .5 ? 0xff3b30 : 0xffbe38;
      const px = cx + fu + Math.sign(fu) * .6, pz = cz + fv + Math.sign(fv) * .6, sw = Math.min(L - 2, 7);
      decoR(ax ? sw : .3, 1.6, ax ? .3 : sw, 0x1c1d24, px, h - 3, pz, 0, false);
      wb(ax ? sw + .1 : .36, 1.2, ax ? .36 : sw + .1, col, px, h - 3, pz); }
  }
  // pasarela cubierta con arcos (marco rojo, techo de vidrio en arco escalonado) entre dos edificios; en alto es losa
  function cnBridge(x, z, w, d, y0, ax = w >= d) {   // ax: true si une edificios a lo largo de x
    const L = ax ? w : d, Wd = ax ? d : w;
    solid(w, .8, d, 0x4a4c54, x, z, y0, true, true); hang(y0);
    decoR(ax ? w : Wd + .3, .5, ax ? Wd + .3 : w, CN.red, x, y0 - .2, z, 0, false);
    const n = Math.max(2, Math.round(L / 3));
    for (let i = 0; i <= n; i++) {                                                                              // costillas rojas en arco
      const u = (i / n - .5) * (L - .3), px = ax ? x + u : x, pz = ax ? z : z + u;
      for (const s of [-1, 1]) decoR(.35, 2.6, .35, CN.red, px + (ax ? 0 : s * (Wd / 2 - .2)), y0 + 2.1, pz + (ax ? s * (Wd / 2 - .2) : 0), 0, false);
      decoR(ax ? .3 : Wd - .4, .4, ax ? Wd - .4 : .3, CN.red, px, y0 + 3.6, pz, 0, false);
    }
    decoR(ax ? L : Wd - .2, .5, ax ? Wd - .2 : L, 0x9fd0e0, x, y0 + 3.5, z, 0, false);                       // techo de vidrio en arco
    decoR(ax ? L : Wd * .6, .5, ax ? Wd * .6 : L, 0xb8e2ee, x, y0 + 3.95, z, 0, false);
    decoR(ax ? L + .1 : .2, .3, ax ? .2 : L + .1, CN.gold, x, y0 + 4.25, z, 0, false, true);
    for (const s of [-1, 1]) {                                                                                  // ventanales en arco
      decoR(ax ? L - .4 : .1, 2, ax ? .1 : L - .4, 0x8cc4d8, x + (ax ? 0 : s * (Wd / 2 - .2)), y0 + 1.9, z + (ax ? s * (Wd / 2 - .2) : 0), 0, false);
    }
    wb(ax ? L - .8 : Wd - .8, 1.6, ax ? Wd - .8 : L - .8, 0xffe0a0, x, y0 + 1.9, z);
    for (let i = 0; i < n; i += 2) { const u = ((i + .5) / n - .5) * L; lantern(ax ? x + u : x, y0 - 1.1, ax ? z : z + u, .7); }
  }
  // pórtico ceremonial (paifang): pilares rojos, dintel con placa dorada y tejadillo negro; se pasa por debajo
  function paifang(x, z, span, ry, h = 7) {
    const cs = Math.cos(ry), sn = Math.sin(ry);
    for (const s of [-1, 1]) {
      const px = x + s * span / 2 * cs, pz = z - s * span / 2 * sn;
      decoR(1.3, .8, 1.3, CN.stone, px, .4, pz, ry, true);
      solid(.9, h, .9, CN.red, px, pz);                                                                         // pilar con choque
      lantern(x + s * (span / 2 - 1.8) * cs, h - 1.5, z - s * (span / 2 - 1.8) * sn, .8);
    }
    decoR(span + 1.6, .9, .9, CN.red, x, h - .2, z, ry, true);
    decoR(span * .4, 1.2, .5, CN.gold, x, h - 1.4, z, ry, false, true);
    decoR(span + 3.4, .55, 2.2, CN.tile, x, h + .6, z, ry, true);
    decoR(span + 3.5, .14, 2.3, CN.gold, x, h + .35, z, ry, false, true);
    decoR(span + 1.4, .5, 1.4, CN.tile, x, h + 1.1, z, ry, true);
    wb(span * .4 + .1, 1, .4, 0xffd060, x, h - 1.4, z, ry);
  }
  // puesto callejero con toldo amarillo o rojo y vapor
  function stall(x, z, ry, k) {
    solid(3.2, 2.2, 2.4, 0x3b3540, x, z);
    decoR(3.6, .3, 3, k % 2 ? 0xf2c230 : CN.red, x, 2.5, z, ry, false);
    wb(2.8, .8, 2.5, 0xffd474, x, 1.4, z, ry);
    const [SX, SZ] = W(x, z); fx.steam.push([SX, 2.8, SZ]);
  }
  // puente rojo arqueado sobre el giro: rampa, meseta y bajada, con dos barandillas que se grindan
  function redBridgeArc(d0 = 30, d1 = 62, H = 1.6) {
    const mid = (d0 + d1) / 2, L = 5;   // cada rampa abarca ~9° del giro (5 m a r = 32)
    { const [x, z] = Pt(d0); ramp(x, z, tan(d0), 7, L, H, 0, [0xb83038, 0xc8424a], true); }
    for (const dm of [mid - 3.5, mid + 3.5]) { const [x, z] = Pt(dm); solid(7, H, 7, 0xb83038, x, z, 0, true, true); top(); decoR(7.2, .2, 7.2, 0x8a6a4a, x, H + .02, z, 0, false); }
    { const [x, z] = Pt(d1); ramp(x, z, tan(d1) + Math.PI, 7, L, H, 0, [0xb83038, 0xc8424a], true); }
    const a = d => Math.PI - tan(d), dU = d0 + 9, dD = d1 - 9;
    for (const r of [28.4, 35.6]) {
      rail([...arc(32, -32, r, a(d0 + 1), a(dU), 1.3, H + 1.3, 4), ...arc(32, -32, r, a(dU), a(dD), H + 1.3, H + 1.3, 5).slice(1), ...arc(32, -32, r, a(dD), a(d1 - 1), H + 1.3, 1.3, 4).slice(1)]);
    }
  }

  const HY = {
    // [-2,3] Calle de los farolillos: pórtico de entrada, puente rojo en recta, puestos y pasarela cubierta entre dos torres
    calle: { t: 'S', noScatter: true, f() {
      const close = handMade(), [BX, BZ] = W(0, 0), R = rngOf(BX, BZ, 83);
      paifang(0, -20, 17, 0, 7.5);
      // dos hileras de torres pegadas a cada lado de la calle (callejones de 2 m entre ellas) y pasarelas a dos alturas
      cnTower(-19.5, -21, 12, 10, 54, R, { tanks: true, led: [2, 18, 30, 44, 0, 'calle'] });                       // linterna 福
      cnTower(-19.5, -6, 12, 16, 64, R, { pagoda: true, led: [[2, 15, 24, 46, 0, 'calle'], [3, 21, 26, 50]] });   // 洪崖洞 hacia la calle, 赛博朋克 detrás
      cnTower(-19.5, 15, 12, 20, 57, R, { led: [2, 20, 30, 50, -3, 'calle'] });                              // olla picante (apartada de la pasarela)
      cnTower(19.5, -19, 12, 14, 58, R, { led: [3, 27, 26, 48, 0, 'calle'] });                                  // 吃火锅
      cnTower(19.5, 4, 12, 16, 62, R, { tanks: true, led: [[3, 14, 24, 46, 0, 'calle'], [2, 25, 26, 50]] });     // 重庆 hacia la calle, 未来世界 detrás
      cnTower(19.5, 21, 12, 10, 54, R, { pagoda: true, led: [3, 17, 34, 48, 0, 'calle'] });                      // carpas koi
      cnBridge(0, -1, 27, 4, 16);
      cnBridge(0, 20, 27, 4, 28);
      // puente rojo arqueado sobre la recta: subida, meseta y bajada, con barandillas que se grindan
      ramp(0, 5, 0, 7, 5, 1.6, 0, [0xb83038, 0xc8424a], true);
      solid(7, 1.6, 3, 0xb83038, 0, 11.5, 0, true, true); top();
      ramp(0, 18, Math.PI, 7, 5, 1.6, 0, [0xb83038, 0xc8424a], true);
      for (const x of [-3.8, 3.8]) rail([[x, 5.4, 1.3], [x, 10, 2.9], [x, 13, 2.9], [x, 17.6, 1.3]]);
      for (const [x, z, k] of [[-10.5, 8, 0], [-10.5, 14, 1], [-10.5, 20, 0], [10.5, 17, 1], [10.5, 23, 0]]) stall(x, z, 0, k);
      lanternLine(-13.5, -12, 13.5, -2, 10, 1.2, 6); lanternLine(-13.5, 10, 13.5, 10, 11, 1.2, 7);
      lamp(-9, -26); lamp(9, -26);
      close();
    } },
    // [-3,3] Plaza de las galerías: terraza de té con barra de bajada, pórtico sobre el giro y dos torres unidas por una pasarela
    galerias: { t: 'T', noScatter: true, f() {
      const close = handMade(), [BX, BZ] = W(-12, 12), R = rngOf(BX, BZ, 89);
      cnTower(-17, 6, 16, 16, 66, R, { pagoda: true, sign: [8.3, 0], led: [[1, 12, 24, 48, 0, 'galerias'], [3, 31, 26, 50]] });   // dragón hacia la entrada, 江湖重庆 detrás
      cnTower(-17, 21, 16, 9, 56, R, { tanks: true, led: [0, 28, 24, 48] });                         // ciudad nocturna
      cnTower(4, 11, 12, 14, 60, R, { led: [1, 19, 28, 46, 0, 'galerias'] });                                       // 不夜城 hacia la curva
      cnTower(4, 22.5, 12, 7, 54, R, { led: [0, 30, 26, 44] });                                       // flor de loto
      cnTower(19, 18, 12, 16, 58, R, { pagoda: true, sign: [-6.3, 0], led: [[1, 13, 30, 48, 0, 'galerias'], [0, 16, 26, 48]] });   // gato de la suerte y monorraíl
      cnBridge(-5.5, 8, 7, 4, 14);
      cnBridge(11.5, 14, 3, 4, 24, true);
      // terraza de té (3 m) con balaustrada roja: rampa desde la entrada y barra de bajada hacia la curva
      ramp(-16, -26, 0, 7, 7, 3, 0, [0xb83038, 0xc8424a], true);
      platform(-16, -14, 14, 10, 3);
      decoR(14.2, .5, .4, CN.red, -16, 3.25, -9.2, 0, false); decoR(.4, .5, 10.2, CN.red, -22.9, 3.25, -14, 0, false);
      for (const x of [-21, -16, -11]) lantern(x, 6.5, -9.6, .9);
      rail([[-16, -18.6, 4.2], [-15.2, -17, 4.2], [-12.6, -15.8, 4.2], [-8.6, -15.6, 4.2], [.2, -15.6, 3.1], [5, -13.8, 2], [10, -11.6, 1.2]]);
      rail(corner(24));
      { const [x, z] = Pt(45); paifang(x, z, 19, tan(45), 8); }
      lanternLine(-9, -2, 10, 3, 9, 1.2, 5);
      sakuraB(22, -22, .9);
      lamp(-4, -22);
      close();
    } },
    // [-3,2] Escalinata roja: puente rojo arqueado sobre el giro, torre de las galerías, torre de la escalera y torre con pagoda
    escalinata: { t: 'T', noScatter: true, f() {
      const close = handMade(), [BX, BZ] = W(-14, 12), R = rngOf(BX, BZ, 97);
      cnTower(-14, 12, 18, 18, 64, R, { pagoda: true, sign: [9.3, -3], led: [[0, 24, 26, 52], [3, 23, 26, 52]] });   // león de danza y 魔幻山城
      cnTower(3, 19, 10, 12, 56, R, { tanks: true, sign: [5.3, -2], led: [1, 29, 26, 40] });          // 霓虹璀璨
      cnTower(-21, -4, 10, 10, 54, R, { led: [2, 22, 28, 42] });                                     // tigre
      // torre de las galerías: tres plantas de galerías rojas con soportales en arco como zócalo y torre negra encima
      cnTower(18, 20, 12, 10, 55, R, { awn: false, sign: [-6.3, 0], led: [1, 26, 26, 44] });         // fénix
      { const gx = 18, gz = 20, gw = 12, gd = 10, gh = 11;
        for (let y = 3.6; y < gh; y += 3.6) { decoR(gw + 1.6, .35, gd + 1.6, CN.red, gx, y, gz, 0, false); decoR(gw + 1.7, .8, .15, CN.red, gx, y + .6, gz - gd / 2 - .8, 0, false); wb(gw - 1, 1.8, gd + .1, 0xffd47a, gx, y + 1.6, gz); }
        for (let k = -2; k <= 2; k++) decoR(.6, 3.4, .6, CN.red, gx + k * 2.6, 1.7, gz - gd / 2 - .5, 0, false);
        eave(gx, gz, gw, gd, gh + .6, false);
      }
      // casa de la escalera (beige, escalera exterior en zigzag)
      { const sx = -20, sz = -18;
        block(sx, sz, 10, 12, 0, 54, CN.beige, { glass: 0x5a6a7a, mull: 0xc8bca6, fl: 3.5, band: .4, col: 2.5, lit: .3, R });
        for (let y = 17.5; y < 52; y += 10.5) decoR(10.8, .6, 12.8, CN.red, sx, y, sz, 0, false);           // bandas rojas cada tres plantas
        for (let k = 0; k < 4; k++) decoR(1.6, .3, 6, 0xc8bca6, sx + 5.9, 1.6 + k * 3.4, sz + (k % 2 ? 2 : -2), 0, false);
        for (let k = 0; k < 4; k++) decoR(.15, 1, 6, 0x8a8478, sx + 6.7, 2.4 + k * 3.4, sz + (k % 2 ? 2 : -2), 0, false);
        decoR(4, 3, 3, 0xe4e0d8, sx - 2, 55.5, sz + 2, 0, true); eave(sx, sz, 10, 12, 54.6, false);
      }
      cnBridge(-21, -10.5, 4, 3, 10, false); cnBridge(-19, 2, 4, 2, 22, false);                                               // pasarelas: escalera → torre baja → torre de la pagoda
      cnBridge(-3.5, 17, 3, 4, 18, true);
      redBridgeArc(30, 62, 1.6);
      rail(corner(22));
      stall(-4, -16, 0, 0);
      lanternLine(-6, -10, 12, 12, 9, 1.4, 6);
      lamp(-8, -24); lamp(24, 8);
      close();
    } },
  };

  // celdas que ocupa este módulo (city.js las sustituye y el anillo de skyline no las rellena)
  const ASSIGN = {
    '3,-1': U.apilada, '2,-1': U.retorcida, '2,0': U.piscina, '3,0': U.paseo,
    '-2,3': HY.calle, '-3,3': HY.galerias, '-3,2': HY.escalinata,
    '-3,0': S1.torreX, '-3,-2': S1.inclinada, '1,3': S1.escalonada, '0,-2': S1.artdeco, '2,1': S1.gemelas,
  };
  // =================== AL FINAL DE LA CIUDAD (después de calles, mobiliario y sky-rails: no mueve nada) ===================
  // En coordenadas de mundo. Las pasarelas y la ruta van por encima de las calles (anomalía declarada en DISENO, §2).
  function late() {
    const T = getT(), saved = { ...T }, k0 = getK();
    Object.assign(T, { cx: 0, cz: 0, rho: 0, m: 1, c: 1, s: 0, odd: 0, jx: 0, jz: 0 }); setK(1);

    // ---- pasarelas rojas cubiertas sobre la calle (barrio chino): techo pisable con dos barras de borde ----
    // (caras medidas de las torres: casa de la escalera de [-3,2] ↔ torre de la pagoda de [-3,3]; base de la pagoda
    //  protagonista de [-2,2] ↔ torre de la calle de los farolillos de [-2,3]; todas sobre la calle z = 200)
    const crossBridge = (x, z0, z1, y0) => {
      const L = z1 - z0, zc = (z0 + z1) / 2, top = y0 + 4.5;
      cnBridge(x, zc, 4.6, L, y0, false);
      boxes.at(-1).h = top;                                                                                  // todo el cajón choca y su techo se pisa
      decoR(3.4, .12, L - .4, 0x8a2a30, x, top + .02, zc, 0, false);
      for (const sx of [-1.9, 1.9]) {
        { const o = Math.sign(sx) * 4.6; rail([[x + sx + o, z0 + 3.4, top + .7], [x + sx + o * .4, z0 + 5.6, top + 1.1], [x + sx, z0 + 9, top + 1.1], [x + sx, z1 - 9, top + 1.1], [x + sx + o * .4, z1 - 5.6, top + 1.1], [x + sx + o, z1 - 3.4, top + .7]], true); }   // las puntas salen por fuera, a la calle: en los extremos hay torre
        for (let z = z0 + 2; z < z1 - 1; z += 3) decoR(.16, 1.1, .16, CN.gold, x + sx, top + .55, z, 0, false);
      }
      lanternLine(x - 2.3, z0 + 3, x - 2.3, z1 - 3, y0 - .3, 1.6, 5); lanternLine(x + 2.3, z0 + 3, x + 2.3, z1 - 3, y0 - .3, 1.6, 5);
    };
    crossBridge(-260, 184, 215, 18); crossBridge(-260, 184, 215, 38);
    crossBridge(-153.5, 181, 215, 12);                                                                       // por debajo de la galería en espiral de la pagoda (pasa a 24–36 m)

    // ---- ruta de jardín (urbanización): una barra colgante que va de jardín en jardín por las cuatro celdas, en el
    // orden del circuito ([3,-1] → [2,-1] → [2,0] → [3,0]): sale de la terraza jardín de la apilada, sube con nitro,
    // cruza la calle por debajo de la barra infinita, pasa sobre la piscina y baja alineada con la salida de [3,0] ----
    const path = [];
    const line = (x0, z0, x1, z1) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 3)); for (let i = path.length ? 1 : 0; i <= n; i++) path.push([x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n]); };
    const bend = (cx, cz, r, a0, a1) => { const n = 7; for (let i = 1; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; path.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]); } };
    line(253, -92, 253, -88); bend(245, -88, 8, 0, 90);
    line(245, -80, 166, -80); bend(166, -72, 8, -90, -180);
    line(158, -72, 158, -8); bend(168, -8, 10, 180, 90);
    line(168, 2, 224, 2); bend(224, 12, 10, -90, 0);
    line(234, 12, 234, 24);
    const cum = [0]; for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
    const sClimb = cum[path.findIndex(([x, z]) => x <= 245.01 && z >= -80.01)], sTop = sClimb + 45, sLow = cum[path.findIndex(([x, z]) => x >= 213.99 && z >= 1.99)], sEnd = cum.at(-1);
    const hAt = s => s <= 4 ? 6 + .05 * s
      : s <= sClimb ? 6.2 + (s - 4) / (sClimb - 4) * 3                                                         // ya sube en la curva: cruza alta la barra de la terraza
      : s <= sClimb + 19 ? 9.2 + (s - sClimb) / 19 * 9.3
      : s <= sTop ? 18.5 + (s - sClimb - 19) / (sTop - sClimb - 19) * 1.5
      : s <= sLow ? 20 - (s - sTop) / (sLow - sTop) * 11
      : 9 - (s - sLow) / (sEnd - sLow) * 7.8;
    const pts = path.map(([x, z], i) => [x, z, +hAt(cum[i]).toFixed(2)]);
    const gr = rail(pts, true); gr.label = '¡RUTA JARDÍN!'; gr.comboName = 'RUTA JARDÍN'; gr.comboPts = 300;
    gr.boosts = [{ a: sClimb - 3, b: sClimb + 20 }];                                                          // nitro en la subida (no en la bajada final)
    // bandejas de jardín colgadas bajo la barra cada ~9 m (con flores) y tres columnas-jardinera donde hay suelo libre
    for (let i = 8; i < pts.length - 4; i += 3) {
      const [x, z, h] = pts[i], [x2, z2] = pts[i + 1], ry = Math.atan2(x2 - x, z2 - z);
      decoR(.06, .8, .06, 0x3a3e46, x, h - .5, z, 0, false);
      decoR(1.1, .35, 1.6, 0xdcd6c8, x, h - 1.05, z, ry, false);
      decoR(.9, .3, 1.4, i % 2 ? 0x5aa84e : 0x6cbc5c, x, h - .78, z, ry, false);
      decoR(.5, .4, .5, i % 6 === 2 ? 0xf2a8c8 : 0x4e9a44, x, h - .5, z, ry + .5, false);
    }
    for (const [x, z] of [[246.5, -80.2], [166.5, -80.5], [158, -10]]) {
      let i = 0, bd = 1e9; pts.forEach(([px, pz], j) => { const dd = Math.hypot(px - x, pz - z); if (dd < bd) { bd = dd; i = j; } });
      const h = pts[i][2] - 1.4;
      solid(.8, h, .8, 0xeceae4, x, z);
      decoR(1.8, .8, 1.8, 0xdcd6c8, x, h + .1, z, 0, true); decoR(1.6, .3, 1.6, 0x5aa84e, x, h + .55, z, 0, false);
      for (const s2 of [-1, 1]) decoR(.12, h * .8, .3, 0x4e9a44, x + s2 * .45, h * .45, z, 0, false);   // hiedra
    }

    Object.assign(T, saved); setK(k0);
  }

  return { ASSIGN, late };
}
