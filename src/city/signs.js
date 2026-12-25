// Drift Flip · cartel rompible en el aire (los de la ciudad y los del aeropuerto).
import * as THREE from 'three';
import { partsOfGroup } from '../render/destroy.js';

export function createSigns({ FONTS, HULL, glow, part, groundH }) {
  // ================= EXTRAS: rampas hidráulicas, carteles rompibles, letras D-R-I-F-T-F-L-I-P y modo foto =================
  // cartel rompible en el aire (los de la ciudad y los del aeropuerto): p = { x, y, z, yaw, sc?, col?, ci? }
  const SIGN_SC = [[0xd83a4a, 0xf4f4e8], [0x3a8ae8, 0xf2c230], [0x5ad06a, 0x0f0f1b], [0xe86a8a, 0xf4f4e8], [0xf2c230, 0x0f0f1b]];
  const SIGN_ADS = [
    ['DRIFT FLIP', 'ドリフト・フリップ', '#d83a4a', '#f4f4e8', '#f2c230'],
    ['TURBO 99', 'スーパーブースト', '#2570d8', '#f2c230', '#ffffff'],
    ['TOUGE APEX', '峠ドリフト', '#38b860', '#0f0f1b', '#f4f4e8'],
    ['RAMEN GO!', 'ラーメン横丁', '#e45a84', '#f8f4ec', '#0f0f1b'],
    ['MEGA GRIND', 'メガグラインド', '#f2c230', '#0f0f1b', '#d83a4a'],
  ];
  const SIGN_MATS = SIGN_ADS.map(([t1, t2, bg, fg, ac], idx) => {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
    const tex = new THREE.CanvasTexture(cv); tex.magFilter = THREE.NearestFilter; tex.colorSpace = THREE.NoColorSpace;
    const draw = () => {
      const x = cv.getContext('2d');
      x.fillStyle = bg; x.fillRect(0, 0, 256, 128);
      // franjas diagonales estilo póster arcade japonés
      x.fillStyle = ac; x.globalAlpha = .28;
      for (let i = -2; i < 6; i++) { x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64 + 26, 0); x.lineTo(i * 64 - 18, 128); x.lineTo(i * 64 - 44, 128); x.fill(); }
      x.globalAlpha = 1;
      // marco de tinta y banda inferior de contraste
      x.strokeStyle = '#0f0f1b'; x.lineWidth = 8; x.strokeRect(4, 4, 248, 120);
      x.fillStyle = idx === 2 || idx === 4 ? '#0f0f1b' : '#0f0f1b';
      x.fillRect(10, 82, 236, 36);
      x.fillStyle = ac; x.fillRect(10, 12, 236, 8);
      // titular grande y subtítulo en katakana
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = "34px 'Dela Gothic One', sans-serif";
      x.fillStyle = '#0f0f1b'; x.fillText(t1, 131, 55);
      x.fillStyle = fg; x.fillText(t1, 128, 52);
      x.font = "18px 'Dela Gothic One', sans-serif";
      x.fillStyle = idx === 1 || idx === 4 ? '#f2c230' : '#f4f4e8';
      x.fillText(t2, 128, 100);
      tex.needsUpdate = true;
    };
    draw(); FONTS.then(draw);
    return new THREE.MeshBasicMaterial({ map: tex });
  });
  function makeSign(p, i, grp) {
    const k = p.sc || 1, ci = p.col ?? p.ci ?? i % SIGN_SC.length, g = new THREE.Group(), [c1, c2] = SIGN_SC[ci], gh = groundH(p.x, p.z, p.y), ph = p.y - gh - 1.2 * k;
    part(g, 4.6 * k, 2.4 * k, .25 * k, c1, 0, 0, 0);
    part(g, 4.78 * k, .18 * k, .34 * k, 0x262834, 0, 1.26 * k, 0, false);                             // marco superior
    part(g, 4.78 * k, .18 * k, .34 * k, 0x262834, 0, -1.26 * k, 0, false);                            // marco inferior
    for (const sx of [-1.4 * k, 1.4 * k]) {                                                           // focos superiores
      part(g, .32 * k, .16 * k, .65 * k, 0x262834, sx, 1.42 * k, .22 * k, false);
      part(g, .26 * k, .12 * k, .2 * k, 0xfff0b8, sx, 1.32 * k, .48 * k, false, glow(0xfff0b8));
    }
    for (const x of [-1.9 * k, 1.9 * k]) part(g, .18 * k, ph, .18 * k, 0x525666, x, -1.2 * k - ph / 2, 0);
    g.position.set(p.x, p.y, p.z); g.rotation.y = p.yaw; g.userData.dyn = true; grp.add(g);
    const parts = partsOfGroup(g, HULL);   // sus cajas, para partirlo en placas al romperlo
    // póster gráfico en ambas caras (añadido tras leer parts para que al romperse vuelen las placas vóxel limpias)
    const sm = SIGN_MATS[ci % SIGN_MATS.length], geo = new THREE.PlaneGeometry(4.46 * k, 2.26 * k);
    for (const sd of [1, -1]) { const pl = new THREE.Mesh(geo, sm); pl.position.z = sd * (.14 * k); if (sd < 0) pl.rotation.y = Math.PI; g.add(pl); }
    return { ...p, sc: k, ci, g, cols: [c1, c2], broken: false, t: 0, parts };
  }

  return { SIGN_SC, makeSign };
}
