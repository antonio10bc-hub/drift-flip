// Coche voxel modular: cada módulo tiene variantes intercambiables en caliente (taller con la tecla G).
// Coordenadas del coche: +z = morro, x = lateral (+x = lado izquierdo), y = altura (las ruedas tocan el suelo en y = 0).
// Config plana { módulo: variante } (+ textos de serigrafía): se guarda en localStorage y en MIS COCHES; norm() rellena lo que falte.
import * as THREE from 'three';
import { bake, disposeBaked } from '../core/bake.js';
import { VEH } from './car-oddballs.js';
import { finishTick } from '../render/finishes.js';
import { DK, MET, W, GOLD, RED, SILV, YEL, NEON, BL, PAINTS, NEONS, LUNAS, FAROS, FIN, FIN_FX, _c, lighten, finMat, glassMat, HALO, TAU5, glowM } from './paint.js';
import { clean, textRows, zAxis, stamp, SPR, TOP, roundel } from './decals.js';
import { MODULES, TUNE_PTS } from './modules.js';
import { ORDER, DEFAULT, CLASES, BODY, chassis, CLS_KEYS, STYLES, okIn, inClass, bodySet, suit, progress, lockOf, norm } from './classes.js';
import { CLASS_FX } from './car-colors.js';

// antiparpadeo: muchas piezas comparten cara con otra (franjas, rejillas, tornillos...) y las dos caras coplanarias se pelean
// en el búfer de profundidad. Cada caja crece unas milésimas según su tamaño: la más pequeña siempre asoma por encima de la grande.
export function zBias(w, h, d) {
  const L = Math.max(-3, Math.min(20, -Math.log2(Math.max(1e-7, w * h * d))));
  return Math.min(.0015 + .0003 * (L + 3), Math.max(.0015, .35 * Math.min(w, h, d))) + .00002 * L;
}
// ruedas de píxeles: un círculo a escalones, del mismo mundo de bloques que el coche (DISENO.md §17.11). Diámetro 1, ancho 1, eje en x; half: solo la mitad de arriba
const wheelGeo = half => {
  const q = [[.5, .25], [.375, .25], [.375, .375], [.25, .375], [.25, .5]], up = [...q, ...q.map(([a, b]) => [-a, b]).reverse()], P = half ? [[.5, 0], ...up, [-.5, 0]] : [...up, ...up.map(([a, b]) => [-a, -b])];
  return new THREE.ExtrudeGeometry(new THREE.Shape(P.map(p => new THREE.Vector2(...p))), { depth: 1, bevelEnabled: false }).translate(0, 0, -.5).rotateY(Math.PI / 2);
};
const G_WHEEL = wheelGeo(false), G_HALF = wheelGeo(true);
// part(g, w, h, d, color, x, y, z, hull, mat) viene de game.js (material toon + contorno de tinta)
export function makeCar(part0, opt = {}) {   // opt.cfg: config fija; opt.persist === false: no guarda (miniaturas, rivales)
  const part = (g, w, h, d, ...r) => { const e = 2 * zBias(w, h, d); return zAxis < 0 ? part0(g, w + e, h + e, d + e, ...r) : part0(g, w + (zAxis === 0) * e, h + (zAxis === 1) * e, d + (zAxis === 2) * e, ...r); };
  // pieza de rueda: lo cuadrado y centrado (y la media llanta) toma esa silueta; lo pequeño, las barras y los tacos siguen siendo cajas
  const wpart = (g, a, b, cc, col, x, y, z, hull, mm) => {
    const half = Math.abs(b * 2 - cc) < 1e-6 && Math.abs(y - b / 2) < 1e-6;
    if (z || cc < .2 || !(half || (b === cc && !y))) return part(g, a, b, cc, col, x, y, z, hull, mm);
    const n = g.children.length, o = part(g, a, cc, cc, col, x, 0, z, hull, mm); for (const m of g.children.slice(n)) m.geometry = half ? G_HALF : G_WHEEL; return o;
  };
  const car = new THREE.Group();
  const tilt = new THREE.Group(); tilt.position.y = .7; tilt.rotation.order = 'YXZ'; car.add(tilt);
  const inner = new THREE.Group(); inner.position.y = -.7; tilt.add(inner);
  const body = new THREE.Group(); inner.add(body);
  const kit = new THREE.Group(); body.add(kit);   // carrocería entera: sube o baja con la ALTURA
  const mods = new THREE.Group(), neonG = new THREE.Group(), headG = new THREE.Group(), tailG = new THREE.Group(), popG = new THREE.Group(); popG.userData.dyn = true; kit.add(mods, neonG, headG, tailG, popG);
  const tailM = new THREE.MeshBasicMaterial({ color: 0x9a1a28 });
  const headM = new THREE.MeshBasicMaterial({ color: 0xfff2b0 });   // faros: el estilo (hora del día) los apaga o los enciende
  const neonM = new THREE.MeshBasicMaterial({ color: 0x40e0ff, vertexColors: true });   // todo el neón del coche: game.js anima su color
  const discM = new THREE.MeshBasicMaterial({ color: 0x3a3a44 });   // discos de freno: se ponen al rojo al frenar
  const blinkM = { r: new THREE.MeshBasicMaterial({ color: 0xff2a3a }), b: new THREE.MeshBasicMaterial({ color: 0x2a6aff }), a: new THREE.MeshBasicMaterial({ color: 0xffb020 }) };
  const marker = () => { const o = new THREE.Object3D(); kit.add(o); return o; };
  const tipL = marker(), tipR = marker(), exL = marker(), exR = marker();
  const wheels = [];
  for (const [x, z] of [[.88, 1.4], [-.88, 1.4], [.88, -1.4], [-.88, -1.4]]) {
    const piv = new THREE.Group(); piv.position.set(x, .36, z); inner.add(piv);
    const cam = new THREE.Group(); piv.add(cam);
    const sp = new THREE.Group(); cam.add(sp);
    wheels.push({ piv, cam, sp, front: z > 0, side: Math.sign(x), z });
  }
  let cfg;
  if (opt.cfg) cfg = norm(opt.cfg); else { let s = null; try { s = JSON.parse(localStorage.getItem('driftflip.mio') || localStorage.getItem('driftflip.car') || 'null'); } catch {} cfg = norm(s); }

  let baked = [], pts = {}, noSave = false;   // noSave: vista previa del taller (no se guarda)
  const R = { neonHex: 0x40e0ff, headTint: 0xffffff, tune: { drift: 1, spin: 1, turbo: 1 } };
  function build() {
    disposeBaked(baked); baked = [];   // libera las mallas fusionadas del montaje anterior (si no, cada cambio de pieza deja geometría en la GPU)
    mods.clear(); neonG.clear(); headG.clear(); tailG.clear(); popG.clear(); popG.position.y = 0;
    for (const w of wheels) { w.sp.clear(); w.cam.clear(); w.cam.add(w.sp); }
    const veh = cfg.clase === 'rarezas' ? VEH[cfg.cuerpo] : null;   // rareza: un vehículo entero en lugar de las piezas
    const base = cfg.pintura !== 'auto' ? PAINTS[cfg.pintura] : veh ? veh.paint : PAINTS[CLASES[cfg.clase].base.pintura] || PAINTS.naranja, fin = FIN[cfg.acabado] ? cfg.acabado : null, L = LUNAS[cfg.lunas];
    let m = base.m, d = base.d; if (fin === 'carbono') { m = 0x2e2e38; d = 0x24242c; }
    const FF = fin && FIN[fin], bath = FF?.all; if (FF?.m) { m = FF.m; d = FF.d; } if (fin === 'ledpulso') { m = NEONS[cfg.neonC]; d = m - 1; }   // d distinto de m: hay piezas que los distinguen
    if (fin) { m = lighten(m, FIN[fin].l); d = lighten(d, FIN[fin].l); }
    const P = { m, d, a: cfg.acento === 'auto' ? base.a : PAINTS[cfg.acento].m, gl: L.gl, cy: L.cy };
    P.s = cfg.serC === 'auto' ? P.a : PAINTS[cfg.serC].m;   // color de las pegatinas
    const rp = cfg.techoC === 'auto' ? null : PAINTS[cfg.techoC];
    const PR = rp ? { ...P, m: fin ? lighten(rp.m, FIN[fin].l) : rp.m, d: fin ? lighten(rp.d, FIN[fin].l) : rp.d } : P;
    const pat = cfg.patron, l2 = c => fin ? lighten(c, FIN[fin].l) : c, C2 = l2(cfg.patronC === 'auto' ? P.a : PAINTS[cfg.patronC].m), HARL = [P.m, C2, l2(P.a === C2 ? W : P.a), l2(PAINTS[cfg.patronC === 'turquesa' || cfg.pintura === 'turquesa' ? 'mandarina' : 'turquesa'].m)];
    const paint = new Set([P.m, P.d, PR.m, PR.d, ...(pat === 'ninguno' ? [] : HARL)]); let nHarl = 0;
    R.neonHex = NEONS[cfg.neonC]; R.headTint = FAROS[cfg.faroC];
    const tv = k => +cfg[k] - 2; R.tune = { drift: 1 - .14 * tv('tDer'), spin: 1 + .07 * tv('tGir'), turbo: 1 + .15 * tv('tTur') };
    const CH = chassis(cfg.clase, cfg.cuerpo);
    const warp = (w, h, dd, x, y, z) => { const x0 = CH.mx(x - w / 2), x1 = CH.mx(x + w / 2), y0 = CH.my(y - h / 2), y1 = CH.my(y + h / 2), z0 = CH.mz(z - dd / 2), z1 = CH.mz(z + dd / 2); return [x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]; };
    const wpt = p => [CH.mx(p[0]), CH.my(p[1]), CH.mz(p[2])];
    // segundo color: la parte de cada caja de chapa que cae en su zona se repinta encima (la caja pequeña gana: zBias)
    const Y2 = CH.my(.585), ZF = CH.mz(.62), ZB = CH.mz(-.75), XA = CH.mx(.72);
    const paintPart = (g, w, h, dd, c, x, y, z, hull, mm) => {
      const o = part(g, w, h, dd, c, x, y, z, hull, mm); if (pat === 'ninguno') return o;
      const over = (col, x0, x1, y0, y1, z0, z1) => { const W2 = x1 - x0, H2 = y1 - y0, D2 = z1 - z0; if (W2 > .01 && H2 > .01 && D2 > .01) part(g, W2 + .001, H2 + .001, D2 + .001, col, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, false, fin ? finMat(fin, col) : undefined); };
      if (pat === 'arlequin') { const i = HARL.indexOf(c); if (i >= 0 && dd > 3) { over(HARL[(i + 1) % 4], x - w / 2, x + w / 2, y - h / 2, y + h / 2, ZF, z + dd / 2); over(HARL[(i + 2) % 4], x - w / 2, x + w / 2, y - h / 2, y + h / 2, z - dd / 2, ZB); } return o; }   // la caja larga, en tres paneles
      if (c !== P.m) return o;
      let [x0, x1, y0, y1, z0, z1] = [x - w / 2, x + w / 2, y - h / 2, y + h / 2, z - dd / 2, z + dd / 2];
      if (pat === 'bajos') y1 = Math.min(y1, Y2); else if (pat === 'cintura') y0 = Math.max(y0, Y2); else if (pat === 'morro') z0 = Math.max(z0, ZF); else if (pat === 'cola') z1 = Math.min(z1, ZB);
      else if (pat === 'mitad') x0 = Math.max(x0, 0); else if (Math.abs(x) < XA) return o;
      over(C2, x0, x1, y0, y1, z0, z1);
      return o;
    };
    const bathC = c => { _c.setHex(c); const l = .3 * _c.r + .59 * _c.g + .11 * _c.b; return l < .08 ? null : l < .3 ? (fin === 'platino' ? 0x98a2b6 : 0xb87a2c) : fin === 'platino' ? P.m : P.d; };   // lo oscuro, ahumado: que se sigan leyendo las piezas
    const bathM = c => { const b = bathC(c); return b == null ? undefined : finMat(fin, b); };
    const mk = g => (w0, h0, d0, c, x0, y0, z0, hull = true, mm) => {
      const [w, h, dd, x, y, z] = warp(w0, h0, d0, x0, y0, z0);
      if (pat === 'arlequin' && !mm && c === P.m && w * dd + h * dd > .12) c = HARL[nHarl++ % 4];   // cada panel, de un color
      if (mm === NEON) return part(neonG, w, h, dd, 0xffffff, x, y, z, false, glowM(0xffffff));
      if (mm && mm.blink) { const o = part(g, w, h, dd, 0, x, y, z, false, blinkM[mm.blink]); o.userData.dyn = true; return o; }
      if (!mm && c === P.gl) { const o = part(g, w, h, dd, c, x, y, z, hull, glassMat(c, Math.min(1, L.op))); o.userData.dyn = true; return o; }   // con textura: no se fusiona
      else if (!mm && fin && paint.has(c)) mm = finMat(fin, c);
      else if (!mm && bath && zAxis < 0) mm = bathM(c);   // baño: también lo que no va pintado, menos las pegatinas
      if (hull && paint.has(c) && w > .4 && dd > .4 && h > .12) {   // bisel: el canto de arriba de las cajas grandes de chapa se mete un poco (no parecen ladrillos)
        const b = Math.min(.05, h * .25); paintPart(g, w - 2 * b, b, dd - 2 * b, c, x, y + h / 2 - b / 2, z, hull, mm);
        return paintPart(g, w, h - b, dd, c, x, y - b / 2, z, hull, mm);
      }
      return paintPart(g, w, h, dd, c, x, y, z, hull, mm);
    };
    const put = mk(mods);
    const lamps = { h: [], t: [] };
    const light = (mat, g = mods) => (...a) => { const [w, h, dd, x, y, z] = warp(...a), o = part(g !== mods ? g : mat === headM ? headG : tailG, w, h, dd, 0, x, y, z, false, mat); if (g !== mods) o.userData.dyn = true;
      if (mat === headM || mat === tailM) lamps[mat === headM ? 'h' : 't'].push([g, w, h, x, y, z]); return o; };
    const head = light(headM), tail = light(tailM);
    const cab = cfg.techo !== 'descapotable';
    const X = { top: { coupe: 1.37, targa: 1.38, ventilado: 1.37, baca: 1.71, burbuja: 1.41, alto: 1.57, vinilo: 1.38, fastback: 1.37 }[cfg.techo] ?? null, cab,
      my: { muscle: 1.02, rally: 1.04, cuna: .96 }[cfg.cuerpo] ?? .98, neon: R.neonHex };
    const own = BODY[cfg.clase]?.[cfg.cuerpo];   // carrocería propia (car-sport.js, car-street.js)
    pts = {};
    const sx = cfg.cuerpo === 'muscle' ? .99 : .965;   // costado de la carrocería (serigrafías, pasos de rueda, neón)
    const stx = X.sx = own?.sx ?? sx;   // donde se pegan las serigrafías
    if (veh) pts = veh.draw(put, P, { head, tail, glow: glowM, blink: BL });   // rareza: el vehículo trae sus luces y sus puntos de estela y turbo
    else {
      const SHAPES = ['cuerpo', 'capo', 'techo', 'accesorio', 'retro', 'ventana', 'aleron', 'paraD', 'paraT', 'escape', 'faldones', 'vinilo'];
      if (own?.draw) own.draw(put, P, { glow: glowM, roof: PR.m, top: X.top, up: y => { X.top = y; } });
      for (const k of SHAPES) { if (own?.draw && k === 'cuerpo') continue; const f = MODULES[k].v[cfg[k]]; if (f) Object.assign(pts, f(mods, k === 'techo' ? PR : P, put, cfg, X) || {}); }

      // ---- firma de la clase: siempre puesta, para reconocerla de un vistazo (la del deportivo y la de los coches de calle van en cada carrocería) ----
      switch (cfg.clase) {
        case 'truck':   // aletines de goma y bajos a la vista (largueros, ejes y diferenciales)
          for (const z of [1.4, -1.4]) for (const s of [1, -1]) {
            const fl = CH.wz ? (w, h, d, c, x, y, dz, hull) => part(mods, w, CH.my(y + h / 2) - CH.my(y - h / 2), d, c, CH.mx(x), CH.my(y), CH.wz[z > 0 ? 0 : 1] + dz, hull) : (w, h, d, c, x, y, dz, hull) => put(w, h, d, c, x, y, z + dz, hull);   // con ejes propios, encima de su rueda
            fl(.16, .1, 1.2, DK, s * 1.0, .82, 0, true); for (const dz of [-.6, .6]) fl(.16, .28, .1, DK, s * 1.0, .66, dz, false);
          }
          for (const s of [1, -1]) put(.12, .12, 3.6, DK, s * .5, .28, 0, false);
          for (const z of [1.4, -1.4]) { put(1.5, .08, .08, MET, 0, .3, z, false); put(.4, .22, .3, MET, 0, .3, z, false); } break;
        case 'clasico': if (own) break;   // solo los antiguos: moldura cromada de cintura y marcos de ventanilla
          for (const s of [1, -1]) { put(.02, .04, 4.3, SILV, s * .965, .7, 0, false); if (cab) put(.02, .03, 1.9, SILV, s * .825, 1.235, -.4, false); }
          put(1.0, .03, .02, SILV, 0, .62, 2.215, false); break;
      }

      // ---- serigrafías ----
      const pal = { a: P.s, k: DK, w: W, r: RED, y: YEL, o: 0xff8a20, c: 0x4ac8e8, p: 0xf08ab8, g: 0x5ab84a, m: P.m };
      if (cfg.serLado !== 'ninguna') {
        const s = cfg.serLado;
        if (s === 'tiburon') stamp(put, SPR.tiburon, pal, [0, .5, 2.215], 'x', 'y', .07);
        else {
          const dz = cfg.dorsal !== 'ninguno' && s !== 'ajedrez';   // con dorsal: la serigrafía, más pequeña, en la mitad delantera
          const rows = SPR[s], px = s === 'ajedrez' ? .08 : dz ? .045 : .06, y = s === 'ajedrez' ? .46 : .56, txt = s === 'kana';
          for (const side of [1, -1]) stamp(put, rows, pal, [side * stx, y, dz ? .3 : -.05], txt && side < 0 ? 'z' : '-z', 'y', px);
        }
      }
      if (cfg.serCapo !== 'ninguna') {
        const s = cfg.serCapo, rows = TOP[s], px = s === 'novato' ? .06 : s === 'calavera' ? .08 : .07;
        const o = s === 'novato' ? [.55, .965, 1.85] : [0, .965, s === 'sol' ? 1.62 : 1.68];
        stamp(put, rows, pal, o, '-x', 'z', px);
      }
      const num = cfg.dorsal !== 'ninguno' ? cfg.dorsal : '7';
      if (cfg.serTecho !== 'ninguna' && X.top != null) {
        const s = cfg.serTecho, rows = s === 'dorsal' ? roundel(num) : TOP[s];
        stamp(put, rows, pal, [0, X.top + .01, -.5], '-x', 'z', s === 'dorsal' ? .08 : .09);
      }
      if (cfg.dorsal !== 'ninguno') for (const side of [1, -1]) stamp(put, roundel(cfg.dorsal), pal, [side * (stx + .005), .56, cfg.serLado !== 'ninguna' && cfg.serLado !== 'ajedrez' && cfg.serLado !== 'tiburon' ? -.56 : -.2], side > 0 ? '-z' : 'z', 'y', .045);
      if (cfg.banda) { const rows = textRows(cfg.banda, 'w', 'k'), px = Math.min(.026, 1.5 / rows[0].length); stamp(put, rows, pal, cab ? [0, 1.14, .56] : [0, 1.13, .47], 'x', 'y', px); }
      if (cfg.placa) { const rows = textRows(cfg.placa, 'k', 'w'); stamp(put, rows, pal, [0, .6, -2.215], '-x', 'y', Math.min(.022, .62 / rows[0].length)); }

      // ---- faros, pilotos y luces extra ----
      if (own?.faros && cfg.faros === 'serie') own.faros(put, head, { glow: glowM });
      else switch (cfg.faros) {
        case 'redondos': for (const s of [1, -1]) for (const x of [.42, .72]) { put(.22, .22, .08, DK, s * x, .7, 2.19, false); head(.16, .16, .1, s * x, .7, 2.2); } break;
        case 'tira': put(1.6, .1, .08, DK, 0, .76, 2.19, false); head(1.5, .05, .1, 0, .76, 2.2); break;
        case 'angel': for (const s of [1, -1]) { const x = s * .58; put(.36, .22, .08, DK, x, .72, 2.19, false); head(.12, .1, .1, x, .72, 2.2); for (const [w, h, dx, dy] of [[.34, .03, 0, .1], [.34, .03, 0, -.1], [.03, .2, .16, 0], [.03, .2, -.16, 0]]) head(w, h, .02, x + dx, .72 + dy, 2.235); } break;
        case 'cuadruple': for (const x of [-.72, -.35, .35, .72]) head(.16, .12, .1, x, .72, 2.2); break;
        case 'enfado': for (const s of [1, -1]) { head(.5, .1, .1, s * .58, .72, 2.2); put(.22, .05, .12, DK, s * .42, .78, 2.21, false); put(.22, .05, .12, DK, s * .66, .8, 2.21, false); put(.14, .05, .12, DK, s * .82, .82, 2.21, false); } break;
        case 'escamoteables': { const pp = mk(popG), ph = light(headM, popG);   // se levantan de noche (game.js mueve popG)
          for (const s of [1, -1]) { pp(.46, .08, .36, P.m, s * .58, 1.0, 1.95); pp(.44, .16, .3, DK, s * .58, .9, 1.95, false); ph(.36, .1, .02, s * .58, .92, 2.11); } break; }
        case 'rendija': for (const s of [1, -1]) { put(.6, .1, .08, DK, s * .6, .74, 2.19, false); head(.54, .035, .1, s * .6, .75, 2.2); } break;
        case 'colmillos': for (const s of [1, -1]) { put(.6, .28, .06, DK, s * .6, .68, 2.18, false); head(.5, .06, .1, s * .6, .77, 2.2); head(.08, .2, .1, s * .82, .66, 2.2); head(.06, .1, .1, s * .5, .71, 2.2); } break;
        case 'pixel': for (const s of [1, -1]) { put(.5, .24, .08, DK, s * .6, .71, 2.18, false); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) head(.08, .08, .1, s * (.42 + i * .12), .66 + j * .1, 2.2); } break;
        case 'cruz': for (const s of [1, -1]) { put(.3, .28, .08, DK, s * .66, .7, 2.18, false); head(.24, .06, .1, s * .66, .7, 2.2); head(.07, .22, .1, s * .66, .7, 2.2); } break;
        case 'ciclope': put(1.0, .26, .08, DK, 0, .7, 2.18, false); head(.24, .2, .1, 0, .7, 2.2); for (const s of [1, -1]) head(.26, .05, .1, s * .34, .7, 2.2); break;
        default: head(.5, .14, .1, .58, .74, 2.2); head(.5, .14, .1, -.58, .74, 2.2);
      }
      if (own?.pilotos && cfg.pilotos === 'serie') own.pilotos(put, tail);
      else switch (cfg.pilotos) {
        case 'redondos': put(1.7, .12, .06, DK, 0, .8, -2.2, false); for (const x of [-.68, -.35, .35, .68]) tail(.18, .16, .08, x, .8, -2.21); break;
        case 'tira': tail(1.8, .05, .08, 0, .74, -2.21); break;
        case 'separados': for (const s of [1, -1]) tail(.5, .16, .08, s * .6, .8, -2.21); break;
        case 'led': put(1.76, .12, .06, DK, 0, .8, -2.2, false); for (let i = 0; i < 7; i++) tail(.18, .08, .08, -.72 + i * .24, .8, -2.21); break;
        case 'barras': for (const s of [1, -1]) for (let i = 0; i < 3; i++) tail(.09, .22, .08, s * (.5 + i * .17), .8, -2.21); break;
        case 'aros': for (const x of [-.68, -.38, .38, .68]) { tail(.24, .2, .07, x, .8, -2.21); put(.12, .1, .03, DK, x, .8, -2.245, false); } break;
        case 'cruz': for (const s of [1, -1]) { put(.34, .26, .06, DK, s * .66, .8, -2.19, false); tail(.28, .06, .08, s * .66, .8, -2.21); tail(.08, .22, .08, s * .66, .8, -2.21); } break;
        case 'flechas': for (const s of [1, -1]) for (let i = 0; i < 2; i++) for (const [dx, dy] of [[0, .07], [.06, 0], [0, -.07]]) tail(.1, .065, .08, s * (.45 + i * .24 + dx), .8 + dy, -2.21); break;
        case 'ala': tail(.5, .05, .08, 0, .78, -2.21); for (const s of [1, -1]) { tail(.4, .05, .08, s * .43, .82, -2.21); tail(.28, .05, .08, s * .74, .86, -2.21); tail(.05, .16, .08, s * .88, .78, -2.21); } break;
        default: tail(1.7, .14, .08, 0, .8, -2.21);   // luz de freno: cambia de color, no se fusiona
      }
      switch (cfg.extra) {
        case 'barra': if (X.top != null) { put(1.3, .1, .14, DK, 0, X.top + .08, .02); head(1.2, .06, .02, 0, X.top + .08, .1); } else { put(1.3, .1, .14, DK, 0, .44, 2.36); head(1.2, .06, .02, 0, .44, 2.44); } break;
        case 'focos': { const y = X.top != null ? X.top + .14 : 1.04, z = X.top != null ? .12 : 2.0; for (const x of [-.54, -.18, .18, .54]) { put(.24, .22, .1, DK, x, y, z); head(.18, .16, .02, x, y, z + .06); } break; }
        case 'antiniebla': for (const s of [1, -1]) { put(.24, .13, .06, DK, s * .6, .42, 2.3, false); put(.18, .1, .02, 0, s * .6, .42, 2.335, false, glowM(0xffd040)); } break;
        case 'cejas': for (const s of [1, -1]) put(.5, .03, .04, 0, s * .58, .84, 2.22, false, NEON); break;
        case 'balizas': { const y = X.top != null ? X.top : 1.0, z = X.top != null ? -.1 : 1.7; for (const s of [1, -1]) { put(.2, .06, .2, DK, s * .55, y + .03, z); put(.16, .14, .16, 0, s * .55, y + .13, z, false, BL.a); } break; }
        case 'pod': put(1.4, .22, .16, DK, 0, 1.06, 1.98); for (const x of [-.5, -.17, .17, .5]) head(.26, .16, .02, x, 1.06, 2.07); break;
        case 'spot': put(.1, .1, .16, SILV, -.98, 1.0, .62); put(.04, .2, .04, SILV, -.98, .86, .6, false); head(.08, .08, .02, -.98, 1.0, .71); break;
      }
    }
    // ---- halos: uno por grupo de luces de cada lado (izquierda, centro, derecha) ----
    R.halo = { h: [], t: [], r: [] };
    for (const k of ['h', 't']) {
      const cl = new Map();
      for (const [g, w, h, x, y, z] of lamps[k]) { const key = (g === popG ? 'p' : 'm') + (Math.abs(x) < .15 ? 0 : Math.sign(x)); let c = cl.get(key); if (!c) cl.set(key, c = { g, x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, z: 0, n: 0 }); c.x0 = Math.min(c.x0, x - w / 2); c.x1 = Math.max(c.x1, x + w / 2); c.y0 = Math.min(c.y0, y - h / 2); c.y1 = Math.max(c.y1, y + h / 2); c.z += z; c.n++; }
      for (const c of cl.values()) {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: HALO, color: k === 'h' ? 0xfff0c8 : 0xff2a3a, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
        const x = (c.x0 + c.x1) / 2, y = (c.y0 + c.y1) / 2, z = c.z / c.n + (k === 'h' ? .1 : -.1), sz = Math.max(c.x1 - c.x0, c.y1 - c.y0) + .5;
        sp.position.set(x, y, z); sp.scale.setScalar(sz); sp.userData.s = sz; c.g.add(sp); R.halo[k].push(sp);
        if (k === 't' && Math.abs(x) > .15) {   // luz de marcha atrás: blanca, por dentro del piloto
          const r = new THREE.Sprite(new THREE.SpriteMaterial({ map: HALO, color: 0xffffff, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
          r.position.set(x * .55, y - .02, z); r.scale.setScalar(.7); c.g.add(r); R.halo.r.push(r);
        }
      }
    }
    if (!veh) {
      // ---- pasos de rueda: hueco oscuro en el costado alrededor de cada rueda ----
      if (cfg.altura !== 'monster') for (const z of [1.4, -1.4]) for (const s of [1, -1]) for (const [h, d, y] of [[.3, .96, .5], [.08, .8, .69], [.06, .52, .76]]) CH.wz ? part(mods, .02, h * CH.ws, d * CH.ws, 0x0c0c12, s * (CH.mx(sx) + .006), y * CH.ws, CH.wz[z > 0 ? 0 : 1], false) : put(.02, h, d, 0x0c0c12, s * (sx + .006), y, z, false);   // en arco (con ejes propios, a la medida de la rueda)
      // ---- neón ----
      const nz = cfg.neon;
      if (nz === 'faldones' || nz === 'completo') { for (const s of [1, -1]) put(.06, .04, 2.6, 0, s * .9, .27, 0, false, NEON); put(1.6, .04, .06, 0, 0, .27, 1.3, false, NEON); }
      if (nz === 'pasos' || nz === 'completo') for (const z of [1.4, -1.4]) for (const s of [1, -1]) { const x = s * (sx + .016); put(.03, .04, .84, 0, x, .76, z, false, NEON); for (const dz of [-.42, .42]) put(.03, .36, .04, 0, x, .58, z + dz, false, NEON); }
      if ((nz === 'ventanas' || nz === 'completo') && cab) for (const s of [1, -1]) { const x = s * .825; put(.03, .03, 1.9, 0, x, .79, -.4, false, NEON); put(.03, .03, 1.9, 0, x, 1.21, -.4, false, NEON); put(.03, .42, .03, 0, x, 1.0, .53, false, NEON); put(.03, .42, .03, 0, x, 1.0, -1.33, false, NEON); }
      if (nz === 'rejilla' || nz === 'completo') { put(1.0, .034, .02, 0, 0, .62, 2.228, false, NEON); put(1.0, .034, .02, 0, 0, .5, 2.228, false, NEON); for (const s of [1, -1]) put(.03, .15, .02, 0, s * .5, .56, 2.228, false, NEON); }

      if (nz === 'contorno') { for (const s of [1, -1]) put(.03, .03, 4.1, 0, s * (sx + .02), .785, 0, false, NEON); for (const z of [2.235, -2.265]) put(1.9, .03, .02, 0, 0, z > 0 ? .635 : .695, z, false, NEON); }
      if (nz === 'techo' && X.top != null) { for (const s of [1, -1]) put(.03, .03, 1.34, 0, s * .75, X.top - .04, -.5, false, NEON); for (const z of [.17, -1.17]) put(1.5, .03, .03, 0, 0, X.top - .04, z, false, NEON); }
      if (nz === 'aletas') for (const s of [1, -1]) { put(.03, .03, 1.5, 0, s * .915, .975, 1.35, false, NEON); put(.03, .3, .03, 0, s * .93, .82, 2.215, false, NEON); }

      // ---- interior (se ve con lunas claras o descapotable) y detalles ----
      const ci = cfg.cabina;
      if (ci === 'baquets' || ci === 'completo') for (const s of [1, -1]) { put(.54, .16, .54, P.a, s * .4, .85, -.5); put(.54, .54, .16, P.a, s * .4, 1.03, -.79); put(.3, .1, .06, DK, s * .4, 1.2, -.86, false); }
      if (ci === 'jaula' || ci === 'completo') { for (const z of [-1.1, .3]) { for (const s of [1, -1]) put(.05, .4, .05, MET, s * .7, 1.0, z, false); put(1.4, .05, .05, MET, 0, 1.2, z, false); } for (const s of [1, -1]) put(.05, .05, 1.4, MET, s * .7, 1.2, -.4, false); }
      if (ci === 'piloto' || ci === 'completo') { put(.36, .3, .26, DK, -.4, .96, -.5); put(.26, .26, .28, P.a, -.4, 1.2, -.48); put(.2, .08, .02, 0x101018, -.4, 1.2, -.33, false); put(.28, .28, .04, DK, -.4, 1.0, -.08, false); put(.05, .05, .5, DK, -.4, .96, .18, false); }
      switch (cfg.colgante) {
        case 'dados': put(.02, .12, .02, DK, -.2, 1.12, .57, false); for (const [x, y] of [[-.24, 1.03], [-.15, 1.0]]) { put(.08, .08, .08, W, x, y, .58, false); put(.02, .02, .01, DK, x, y, .625, false); } break;
        case 'muneco': put(.08, .1, .08, RED, .35, 1.1, .62, false); put(.14, .14, .14, 0xf0c8a0, .35, 1.22, .62, false); put(.04, .03, .01, DK, .35, 1.24, .695, false); break;
        case 'gato': put(.14, .14, .1, W, .35, 1.06, .62, false); put(.14, .11, .1, W, .35, 1.185, .62, false); for (const s of [1, -1]) put(.04, .05, .04, RED, .35 + s * .05, 1.26, .62, false); put(.04, .12, .04, W, .44, 1.2, .62, false); put(.05, .05, .01, GOLD, .35, 1.08, .675, false); break;
        case 'pato': put(.16, .1, .2, YEL, .35, 1.04, .6, false); put(.12, .12, .12, YEL, .35, 1.15, .65, false); put(.06, .03, .06, 0xff8a20, .35, 1.14, .73, false); break;
        case 'ambientador': put(.02, .1, .02, DK, -.1, 1.13, .57, false); put(.1, .16, .02, 0x3a9a5a, -.1, 1.01, .58, false); put(.04, .04, .021, 0x2a7444, -.1, 1.03, .585, false); break;
      }
      if (fin === 'oxido') for (const [x, y, z, w, h, dd] of [[.96, .5, 1.1, .02, .14, .3], [-.96, .62, -.7, .02, .1, .4], [.96, .66, -1.6, .02, .12, .22], [.3, .97, 1.8, .3, .02, .2], [-.4, .97, 1.2, .24, .02, .3], [-.96, .46, .6, .02, .12, .2]])
        put(w, h, dd, 0x8a4a2a, x, y, z, false);

    }

    // ---- ruedas: neumático + llanta en la parte que gira; pinzas y disco en la que no ----
    const mon = cfg.altura === 'monster', ws = mon ? 1.5 * CH.wm : CH.ws, wx = mon ? 1 : CH.wx, via = { serie: .88, metida: .8, fuera: .98 }[cfg.via] * (mon ? 1 : CH.vk), camber = { serie: 0, leve: .08, fuerte: .18, extrema: .32 }[cfg.caida];
    kit.position.y = { serie: 0, ras: -.09, rally: .14, monster: .46 }[cfg.altura];
    const rimK = { bajo: 1.17, estirado: 1.1 }[cfg.neumatico] || 1, RC = cfg.llantaC === 'auto' ? null : PAINTS[cfg.llantaC].m;
    for (const w of wheels) {
      const fk = w.front ? CH.fw : 1, fv = w.front ? CH.fvk : 1, r = ws * fk;   // rarezas: ruedas delanteras más pequeñas (carrito) o juntas en una sola (tuk-tuk)
      w.piv.position.set(CH.mx(w.side * via * fv), .36 * r, CH.wz ? CH.wz[w.front ? 0 : 1] : CH.mz(w.z)); w.cam.scale.set(r * wx, r, r); w.cam.rotation.z = w.side * camber;
      if (CH.hide) continue;   // tanque (orugas) y nave (levita): sin ruedas a la vista
      const wp = (a, b, cc, col, x, y, z, hull = true, mm) => wpart(w.sp, a, b, cc, col, x, y, z, hull, mm);
      if (cfg.ruedas !== 'tacos') MODULES.neumatico.v[cfg.neumatico](wp);
      const rimW = cfg.neumatico === 'slick' ? 1.27 : 1;   // el slick es más ancho: la llanta también, o no se ve
      const rp2 = rimK === 1 && rimW === 1 ? wp : (a, b, cc, col, x, y, z, hull, mm) => wp(a * rimW, b * rimK, cc * rimK, col, x, y * rimK, z * rimK, hull, mm);
      if (cfg.ruedas !== 'tacos' && cfg.neumatico !== 'letras') wp(.346, .64, .64, 0x2c2c36, 0, 0, 0, false);   // flanco del neumático
      const rim = bath && cfg.ruedas !== 'tacos' ? (a, b, cc, col, x, y, z, hull, mm) => rp2(a, b, cc, col, x, y, z, hull, mm || (RC != null && col === RC ? undefined : bathM(col))) : rp2;   // baño: las llantas también, salvo color elegido
      MODULES.ruedas.v[cfg.ruedas](w.sp, P, rim, cfg, RC, X);
      if (cfg.ruedas !== 'tacos' && cfg.ruedas !== 'neon') for (let i = 0; i < 5; i++) { const a = i * TAU5; for (const s of [1, -1]) wp(.012, .035, .035, 0x24242c, s * .197, Math.sin(a) * .085 * rimK, Math.cos(a) * .085 * rimK, false); }   // tuercas
      if (cfg.discos !== 'si') wpart(w.cam, .012, .52, .52, 0x6e727e, w.side * .166, 0, 0, false);   // disco de freno (sin brillo) asomando tras la llanta
      if (cfg.pinzaC !== 'ninguna') part(w.cam, .05, .15, .12, PAINTS[cfg.pinzaC].m, w.side * .2, .13, -.12, false);
      if (cfg.discos === 'si') wpart(w.cam, .012, .62, .62, 0, w.side * .166, 0, 0, false, discM).userData.dyn = true;
    }

    tipL.position.set(...wpt(pts.tips[0])); tipR.position.set(...wpt(pts.tips[1]));
    exL.position.set(...wpt(pts.ex[0])); exR.position.set(...wpt(pts.ex[1]));
    // ~150 cajas sueltas → unas pocas mallas: carrocería, neón (un material propio que se anima) y cada rueda (gira por separado)
    baked.push(...bake(mods));
    const nb = bake(neonG); for (const o of nb) o.material = neonM; baked.push(...nb);
    for (const [g, m] of [[headG, headM], [tailG, tailM]]) { const b = bake(g); for (const o of b) o.material = m; baked.push(...b); }   // faros y pilotos: una malla cada uno, con su color vivo
    for (const w of wheels) { baked.push(...bake(w.sp)); w.sp.userData.dyn = true; baked.push(...bake(w.cam)); w.sp.userData.dyn = false; }
    if (opt.persist !== false && !noSave) try { localStorage.setItem('driftflip.car', JSON.stringify(cfg)); } catch {}
  }
  const vals = k => k === 'cuerpo' && cfg.clase === 'clasico' ? CLASES.clasico.p.cuerpo : Object.keys(MODULES[k].v).filter(v => okIn(cfg.clase, k, v) && !(opt.persist === false && k === 'acabado' && FIN_FX.has(v)));   // los de calle, en el orden de su lista: primero los de ahora
  function cycle(k, dir) {
    const ks = vals(k), pr = progress(); let i = ks.indexOf(cfg[k]);
    for (let n = 0; n < ks.length; n++) { i = (i + dir + ks.length) % ks.length; if (!lockOf(k, ks[i], pr)) break; }
    setV(k, ks[i]);
  }
  function setV(k, v) {
    const M = MODULES[k];
    if (M.text) v = clean(v, M.text);
    else if (!(v in M.v) || lockOf(k, v) || !okIn(cfg.clase, k, v)) return false;
    if (M.tune) { const sum = ORDER.filter(q => MODULES[q].tune && q !== k).reduce((s, q) => s + +cfg[q], 0); if (sum + +v > TUNE_PTS) return false; }
    if (cfg[k] === v) return false;
    const old = cfg.cuerpo; cfg = { ...cfg, [k]: v };
    if (k === 'cuerpo' && cfg.clase === 'rarezas') cfg = inClass({ ...cfg, pintura: 'auto', acento: 'auto', llantaC: 'auto', ...VEH[v].set }, 'rarezas');   // otro vehículo: con su pintura y sus ruedas
    if (k === 'cuerpo' && BODY[cfg.clase]) cfg = { ...cfg, ...suit(cfg.clase, old, v, cfg) };
    build(); return true;
  }
  // aleatorio con criterio: casi siempre la pieza de serie en lo que afea, una sola serigrafía, sin tocar textos ni reglaje
  const KEEP = { patron: .72, patronC: .5, serC: .6, techoC: .75, acento: .7, llantaC: .7, pinzaC: .5, acabado: .7, lunas: .75, neon: .6, neonModo: .6, altura: .7, caida: .7, via: .7, humo: .6, chispas: .7, llama: .7, estela: .7, huella: .6,
    faroC: .6, extra: .7, accesorio: .7, ventana: .75, retro: .8, cabina: .7, colgante: .7, discos: .6, motor: 1, turbo: 1, petardeo: 1, claxon: 1, vinilo: 1, serLado: 1, serCapo: 1, serTecho: 1, dorsal: 1 };
  function setClase(cl) { if (!(cl in CLASES) || cl === cfg.clase) return false; cfg = inClass({ ...cfg, ...CLASES[cl].base }, cl); build(); return true; }   // al cambiar: su pintura y vinilo de serie
  function random(anyClass) {   // anyClass: también sortea la clase (rivales). Sortea un estilo de la clase y monta con él; devuelve su nombre
    if (anyClass) cfg = inClass({ ...cfg }, CLS_KEYS[Math.random() * CLS_KEYS.length | 0]);
    const pr = progress(), c = { ...cfg }, base = inClass({ ...DEFAULT }, cfg.clase), SL = STYLES[cfg.clase] || [], [stName, st] = SL[Math.random() * SL.length | 0] || ['', {}];
    for (const k of ORDER) {
      const M = MODULES[k]; if (M.text || M.tune || k === 'holo' || (k === 'huella' && opt.persist === false)) continue;   // ciudad y rivales: sin gastar sorteo, para no mover lo que viene después
      const ks = vals(k).filter(v => !lockOf(k, v, pr));
      const sk = st[k] && st[k].filter(v => ks.includes(v)); if (sk && sk.length) { c[k] = sk[Math.random() * sk.length | 0]; continue; }
      const keep = CLASES[cfg.clase].p[k] ? Math.max(.8, KEEP[k] ?? 0) : KEEP[k] ?? 0;   // piezas de forma que el estilo no nombra: casi siempre las de serie
      c[k] = Math.random() < keep ? base[k] : ks[Math.random() * ks.length | 0];
    }
    if (cfg.clase !== 'deportivo') for (const [k, v] of Object.entries(bodySet(cfg.clase, c.cuerpo))) if (!st[k] || k === 'cuerpo') c[k] = v;   // de calle y truck: cada carrocería, con lo suyo
    if (c.altura === 'monster' && c.clase !== 'truck' && Math.random() < .7 && okIn(c.clase, 'altura', 'rally')) c.altura = 'rally';
    if (Math.random() < .6) { const k = (st.vinilo ? ['serLado', 'serCapo', 'serTecho', 'dorsal'] : ['vinilo', 'serLado', 'serCapo', 'serTecho', 'dorsal'])[Math.random() * (st.vinilo ? 4 : 5) | 0], ks = vals(k).slice(1).filter(v => !lockOf(k, v, pr)); const j = Math.random() * ks.length | 0; if (ks.length) c[k] = ks[j]; }   // en las rarezas solo hay «ninguna»: nada que sortear (antes quedaba vacía y el coche reventaba al pasar a otra clase, p. ej. un rival en una copa); el sorteo se gasta igual, para no mover el azar de lo que viene después
    cfg = c; build(); return stName;
  }
  function peek(k, dir) { const ks = vals(k), pr = progress(); let i = ks.indexOf(cfg[k]); for (let n = 0; n < ks.length; n++) { i = (i + dir + ks.length) % ks.length; if (!lockOf(k, ks[i], pr)) break; } return ks[i]; }
  build();
  return {
    car, tilt, inner, body, kit, wheels, tailM, headM, neonM, discM, tipL, tipR, exL, exR,
    dispose() { disposeBaked(baked); baked = []; tailM.dispose(); headM.dispose(); neonM.dispose(); discM.dispose(); for (const m of Object.values(blinkM)) m.dispose(); },
    get fx() { return CLASS_FX[cfg.clase] || CLASS_FX.deportivo; },
    tick(t, dt, k) { finishTick(t, k);   // luces que parpadean (sirena roja/azul alterna, balizas a destellos)
      const ph = (t * 3) % 1, on = ph < .5; blinkM.r.color.setHex(on ? 0xff2a3a : 0x3a0a10); blinkM.b.color.setHex(on ? 0x0a1030 : 0x2a6aff);
      blinkM.a.color.setHex((t * 2.2) % 1 < .35 ? 0xffc040 : 0x4a3010);
    },
    get cfg() { return cfg; }, get halo() { return R.halo; }, get neonHex() { return R.neonHex; }, get headTint() { return R.headTint; }, get tune() { return R.tune; },
    setPop(k) { popG.position.y = -.16 * (1 - k); },
    cycle, set: setV, setClase, load(o, temp) { cfg = norm(o); noSave = !!temp; build(); noSave = false; }, random, build, peek,
  };
}
