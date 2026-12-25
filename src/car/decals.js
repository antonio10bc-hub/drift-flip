// Drift Flip · letras y dibujos de la carrocería: mapas de píxeles que se pintan con cajas finas (dorsales, matrícula, serigrafías y vinilos).

// ---------- fuente 3×5 para dorsales, banda del parabrisas y matrícula ----------
const FONT = {};
'A25755 B65656 C34443 D65556 E74647 F74644 G34553 H55755 I72227 J11152 K55655 L44447 M57755 N65555 Ñ70655 O25552 P65644 Q25563 R65655 S34216 T72222 U55557 V55552 W55775 X55255 Y55222 Z71247 075557 126227 261247 361216 455711 574616 634652 771222 825252 925316 -00700 !22202 .00002 ?61202'
  .split(' ').forEach(s => { FONT[s[0]] = [...s.slice(1)].map(Number); }); FONT[' '] = [0, 0, 0, 0, 0];
export const clean = (s, max) => String(s || '').toUpperCase().split('').filter(ch => FONT[ch]).join('').slice(0, max);
export function textRows(s, fg, bg, pad = 1) {   // texto → filas de caracteres (fg letra, bg fondo)
  const rows = []; const w = s.length * 4 - 1 + pad * 2;
  for (let j = -pad; j < 5 + pad; j++) {
    let r = '';
    for (let i = -pad; i < w - pad; i++) { const ci = Math.floor(i / 4), cx = i % 4, g = j >= 0 && j < 5 && i >= 0 && ci < s.length && cx < 3 ? FONT[s[ci]][j] : 0; r += (g >> (2 - cx)) & 1 ? fg : bg; }
    rows.push(r);
  }
  return rows;
}

// ---------- serigrafías: mapas de píxeles → cajas finas (las celdas seguidas del mismo color, una sola caja) ----------
// o: centro, u: eje "derecha" del dibujo, v: eje "arriba" (ejes del coche con signo: 'x','-x','y','z','-z')
const AX = { x: [0, 1], '-x': [0, -1], y: [1, 1], '-y': [1, -1], z: [2, 1], '-z': [2, -1] };
export let zAxis = -1;   // eje del grosor de la serigrafía que se está estampando: sus píxeles solo crecen en ese eje (si no, los vecinos se solapan)
export function stamp(put, rows, pal, o, u, v, px, th = .02) {
  zAxis = 3 - AX[u][0] - AX[v][0]; try { stamp0(put, rows, pal, o, u, v, px, th); } finally { zAxis = -1; }
}
function stamp0(put, rows, pal, o, u, v, px, th) {
  const H = rows.length, Wd = Math.max(...rows.map(r => r.length)), [ua, us] = AX[u], [va, vs] = AX[v], na = 3 - ua - va;
  for (let j = 0; j < H; j++) {
    const r = rows[j];
    for (let i = 0; i < r.length;) {
      const ch = r[i]; if (pal[ch] == null) { i++; continue; }
      let e = i; while (e + 1 < r.length && r[e + 1] === ch) e++;
      const cu = ((i + e) / 2 - (Wd - 1) / 2) * px * us, cv = ((H - 1) / 2 - j) * px * vs, sz = [0, 0, 0], p = [...o];
      sz[ua] = (e - i + 1) * px; sz[va] = px; sz[na] = th; p[ua] += cu; p[va] += cv;
      put(sz[0], sz[1], sz[2], pal[ch], p[0], p[1], p[2], false);
      i = e + 1;
    }
  }
}
const GEN = (h, w, f) => Array.from({ length: h }, (_, j) => Array.from({ length: w }, (_, i) => f(i, j)).join(''));
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
export const SPR = {   // lados: la izquierda del dibujo es el morro
  kana: ['.a.a.' + '.' + 'a..a.' + '.' + 'aaaa.' + '.' + '.a...', '.a..a' + '.' + 'a..a.' + '.' + '...a.' + '.' + '.a...', '.aa..' + '.' + 'a..a.' + '.' + '...a.' + '.' + '.aa..',
    '.a.a.' + '.' + '...a.' + '.' + '..a..' + '.' + '.a.a.', '.a...' + '.' + '..a..' + '.' + '.a...' + '.' + '.a...', '.a...' + '.' + '.a...' + '.' + 'a....' + '.' + '.a...'],
  tribal: ['aa........................', '.aaaa.......aa............', '..aaaaaa...aaaa.....aa....', '...aaaaaaaaaaaaaaaaaaaaaa.', '.....aaaa......aaaa....aaa', '........................aa'],
  estrellas: ['..a........a.........a...', '.aaa......aaa.......aaa..', 'aaaaa....aaaaa.....aaaaa.', '.aaa......aaa.......aaa..', '.a.a......a.a.......a.a..'],
  ajedrez: GEN(2, 20, (i, j) => (i + j) % 2 ? 'k' : 'w'),
  degradado: GEN(6, 28, (i, j) => (i / 27) * 16 > BAYER[j % 4][i % 4] + .5 ? 'a' : '.'),
  grafiti: ['.rrr..yyy...ccc..ppp.', 'rrrrryyyyy.ccccc.pppp', 'rr.rryy.yy.cc....pp.p', 'rrrrryyyy..cc.cc.ppp.', 'rr.rryy.yy.ccccc.pp..', 'rr.rryyyyy..ccc..pp..'],
  chevrones: GEN(6, 24, (i, j) => (i + j) % 6 < 3 ? 'y' : 'k'),
  tiburon: ['.kkkkkkkkkkkkkkkkkkkkkkkk.', 'kwwkwwkwwkwwkwwkwwkwwkwwkk', 'kkwkkwkkwkkwkkwkkwkkwkkwkk', '.kkkkkkkkkkkkkkkkkkkkkkkk.'],
};
const hash = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };   // azar fijo: el dibujo sale siempre igual
Object.assign(SPR, {
  oleaje: ['....aa.........aa.........aa..', '..aaaaa......aaaaa......aaaaa.', '.aaw.aaa....aaw.aaa....aaw.aaa', 'aaw...aa...aaw...aa...aaw...aa', 'aaaw...aa.aaaaw...aa.aaaaw...a', 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'],
  cerezos: ['.p.p......................p.p.', 'ppwpp...p.p..........p...ppwpp', '.ppp...ppwpp...p.p......p.ppp.', '..p..p..ppp...ppwpp..........p', '......p..p.....ppp....p.p.....', '...p.............p...ppwpp..p.'],
  dragon: ['aaa......................aa...', 'ayaaa...aaa......aaa....a..a..', 'aaaaaa.aaaaa....aaaaa..a....a.', '.a.aaaaaa.aaa..aaa.aaa.a...aa.', '....aaaa...aaaaaa...aaaa......', '......a.....aaaa.....aa.......'],
  relampago: ['...................aaaaaaaaaaa', '............aaaaaaaaaaaa......', 'aaaaaaaa...aaaaa..............', '..aaaaaaaaaaaaaaaaaa..........', '.........aaaa...aaaaaaaa......', '....................aaaaaaaaaa'],
  huesos: ['.www....................www...', 'wwwww..ww......ww......wwwww..', 'wkwkw.wwwwwwwwwwww.....wkwkw..', 'wwwww.wwwwwwwwwwww.....wwwww..', '.wkw...ww......ww.......wkw...'],
  goteo: GEN(6, 30, (i, j) => j < 1 + Math.floor(hash(i, 3) * 5.4) ? 'a' : '.'),
  mosaico: GEN(5, 26, (i, j) => 'rycpgwoa'[hash((i / 3 | 0) + (j / 2 | 0) * 7, j / 2 | 0) * 8 | 0]),
  llamarada: GEN(6, 30, (i, j) => { const k = i / 30 + Math.abs(j - 3) * .1 + hash(i >> 1, j) * .22; return k < .4 ? 'y' : k < .62 ? 'o' : k < .84 ? 'r' : '.'; }),
  latido: ['...........a..................', '..........aaa.................', '..........a.a.......a.........', 'aaaaaaaaaaa.a..aaaaaaaaaaaaaaa', '............a.aa....a.........', '............aaa...............'],
});
// vinilos de costado entero: del morro (izquierda) a la cola; la segunda cifra de cada uno, su parte del capó
export const SW = 58, WRAP = {
  retro: { f: (i, j) => { const k = j + (i > 34 ? -Math.min(4, (i - 34) / 3 | 0) : 0); return k === 1 ? 'y' : k === 2 ? 'o' : k === 3 ? 'r' : '.'; }, c: i => i > 6 && i < 14 ? 'yyoorr'[(i - 7) * 6 / 7 | 0] : '.' },
  cebra: { f: (i, j) => (i + Math.round(Math.sin(j * .9 + i * .35) * 1.4) + j) % 6 < 2 ? 'k' : '.', c: (i, j) => (j + Math.round(Math.sin(i * .8) * 1.3) + 9) % 4 < 1 ? 'k' : '.' },
  leopardo: { f: (i, j) => { const h = hash(i >> 1, (j + (i >> 1 & 1)) >> 1); return h < .34 ? 'k' : h < .46 ? 'a' : '.'; }, c: (i, j) => { const h = hash((i >> 1) + 40, j >> 1); return h < .3 ? 'k' : h < .42 ? 'a' : '.'; } },
  salpicado: { f: (i, j) => hash(i >> 1, j) < (i / SW) ** 1.6 * 1.05 ? 'a' : '.', c: () => '.' },
  pixel: { f: (i, j) => { const h = hash(i / 3 | 0, j / 2 | 0); return h < .28 ? 'a' : h < .5 ? 'd' : h < .6 ? 'k' : '.'; }, c: (i, j) => { const h = hash((i / 3 | 0) + 50, j / 2 | 0); return h < .28 ? 'a' : h < .5 ? 'd' : h < .6 ? 'k' : '.'; } },
  marea: { f: (i, j) => { const y = 5 - j, s = 2.4 + Math.sin(i * .42) * 1.5; return y < s - 1 ? 'a' : y < s ? 'w' : '.'; }, c: (i, j) => { const s = 3 + Math.sin(i * .7) * 1.4; return j < s - 1 ? 'a' : j < s ? 'w' : '.'; } },
  zigzag: { f: (i, j) => { const k = Math.abs(i % 10 - 5); return j === k || j === k + 1 ? 'a' : '.'; }, c: (i, j) => { const k = Math.abs(i % 8 - 4) + 3; return j === k || j === k + 1 ? 'a' : '.'; } },
  placa: { f: (i, j) => j === [1, 4, 2, 3][(i / 7 | 0) % 4] || (i % 7 === 0 && j > 0 && j < 5) ? 'c' : i % 14 === 3 && j === 5 ? 'y' : '.', c: (i, j) => (i % 5 === 2 && j < 8) || (j === 4 && i % 10 < 6) ? 'c' : '.' },   // circuito impreso
};
export const wrapCache = {}, wrapRows = k => wrapCache[k] ??= [GEN(6, SW, WRAP[k].f), GEN(11, 21, WRAP[k].c)];
export const TOP = {   // capó y techo (vistos desde arriba, la parte de arriba del dibujo es el morro)
  sol: GEN(10, 21, (i, j) => { const dx = i - 10, dy = 10 - j, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx); return r < 3.6 ? 'r' : r < 11 && Math.floor(a / (Math.PI / 9)) % 2 === 0 ? 'r' : '.'; }),
  calavera: ['..wwwww..', '.wwwwwww.', 'wwwwwwwww', 'wkkwwwkkw', 'wkkwwwkkw', 'wwwwkwwww', '.wwwwwww.', '..wkwkw..', '..wwwww..'],
  ojos: ['kk.........kk', 'wwkk.....kkww', 'wwwwk...kwwww', 'wwkkw...wkkww', 'wwkkw...wkkww', '.www.....www.'],
  llamas: ['yyyyyyyyyyyyyyyyyyyyyy', 'yyoyyyoyyyyoyyyoyyyoyy', 'oyooyoooyyoooyoooyooyo', 'ooorooroooorooroooroor', '.orr.orr..orr.orr.orr.', '.rr...rr..rr...rr..rr.', '..r....r...r....r...r.'],
  novato: ['y...g', 'yy.gg', 'yyggg', 'yyggg', '.ygg.'],
  estrella: ['....a....', '....a....', '...aaa...', 'aaaaaaaaa', '.aaaaaaa.', '..aaaaa..', '..aa.aa..', '.aa...aa.', '.a.....a.'],
  ajedrez: GEN(8, 12, (i, j) => (i + j) % 2 ? 'k' : 'w'),
};
Object.assign(TOP, {
  gato: ['a.......a', 'aa.....aa', 'aaaaaaaaa', 'aawaaawaa', 'aakaaakaa', 'aaaapaaaa', 'waaaaaaaw', '.aaaaaaa.', '..aaaaa..'],
  corona: ['a...a...a', 'aa.aaa.aa', 'aaaaaaaaa', 'aaraaaraa', 'aaaaaaaaa', '.........', 'aaaaaaaaa'],
  corazon: ['.rr...rr.', 'rwwr.rrrr', 'rwrrrrrrr', 'rrrrrrrrr', '.rrrrrrr.', '..rrrrr..', '...rrr...', '....r....'],
  trueno: ['....aaaa.', '...aaaa..', '..aaaa...', '.aaaaaaa.', '...aaaa..', '..aaa....', '.aaa.....', '.aa......', '.a.......'],
  fantasma: ['..wwwww..', '.wwwwwww.', 'wwkwwwkww', 'wwkwwwkww', 'wwwwwwwww', 'wwwkkkwww', 'wwwwwwwww', 'wwwwwwwww', 'w.ww.ww.w'],
  as: ['....k....', '...kkk...', '..kkkkk..', '.kkkkkkk.', 'kkkkkkkkk', 'kkkkkkkkk', '.kk.k.kk.', '...kkk...'],
  diana: GEN(9, 9, (i, j) => { const r = Math.hypot(i - 4, j - 4); return r < 1.2 ? 'r' : r < 2.6 ? 'w' : r < 3.6 ? 'r' : r < 4.6 ? 'w' : '.'; }),
  dado: ['wwwwwwwww', 'wkkwwwkkw', 'wkkwwwkkw', 'wwwwwwwww', 'wwwkkkwww', 'wwwwwwwww', 'wkkwwwkkw', 'wkkwwwkkw', 'wwwwwwwww'],
  marciano: ['..g...g..', '...g.g...', '..ggggg..', '.ggkgkgg.', 'ggggggggg', 'g.ggggg.g', 'g.g...g.g', '...g.g...'],
  sonrisa: ['..yyyyy..', '.yyyyyyy.', 'yykyyykyy', 'yykyyykyy', 'yyyyyyyyy', 'ykyyyyyky', 'yykkkkkyy', '.yyyyyyy.', '..yyyyy..'],
});
export function roundel(n, fg = 'k', bg = 'w') {   // dorsal: placa con esquinas recortadas
  const t = textRows(String(n), fg, bg, 1), w = t[0].length + 2, rows = [bg.repeat(w), ...t.map(r => bg + r + bg), bg.repeat(w)];
  const H = rows.length; return rows.map((r, j) => (j === 0 || j === H - 1) ? '.' + r.slice(1, -1) + '.' : r);
}
