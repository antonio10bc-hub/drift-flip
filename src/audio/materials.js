// Drift Flip · de qué está hecho lo que se rompe, para que suene a eso (DISENO.md §28).
// Se mira por los trozos que salen: el color y la forma dicen el material, y la cara que enseña cada uno, cuánto pesa.
const TIN = new Set([0xc8402e, 0x2e6ac8, 0x2ea88a, 0xe8902e, 0x8a3ab0, 0xd8c43a, 0x5a6a7a, 0xc83c34, 0x2a6ec4, 0x229a6e, 0xe88628, 0x3a94d4, 0xdcb430, 0x5c6a7a, 0x863ea8,   // contenedores (city.js: CONT, SHIP_CONT)
  0x6a7480, 0x5a6070, 0xc4cad4, 0x383e4a]);   // acero de grúas, hangares y chasis
const hsl = c => { const r = (c >> 16 & 255) / 255, g = (c >> 8 & 255) / 255, b = (c & 255) / 255, M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2; return [d ? 60 * (M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) : 0, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l]; };
// un trozo: 'glass' | 'metal' | 'wood' | 'leaf' | 'stone'. p: { w, h, d, c, vid (ventana o tubo de luz) }
export function matOf(p) {
  if (p.vid) return 'glass'; if (TIN.has(p.c)) return 'metal';
  const [h, s, l] = hsl(p.c), thin = Math.min(p.w, p.h, p.d) < .5, big = Math.max(p.w, p.h, p.d) > 5;
  if (s < .14) return thin && l < .45 ? 'metal' : 'stone';
  if (h > 14 && h < 42 && s < .68 && l < .56) return big ? 'stone' : 'wood';   // marrón: madera en lo pequeño, ladrillo en lo grande
  if (h > 78 && h < 165 && l < .6 && !big) return 'leaf';
  return s > .5 && thin ? 'metal' : 'stone';
}
// un montón de trozos: el material que manda (sin contar los cristales) y qué parte de lo que se rompe es cristal (0..1)
export function matsOf(parts) {
  const A = {}; let T = 0, vid = 0;
  for (const p of parts) { const d = [p.w, p.h, p.d].sort((a, b) => b - a), a = d[0] * d[1], m = matOf(p); T += a; if (m === 'glass') vid += a; else A[m] = (A[m] || 0) + a; }
  return { mat: Object.keys(A).sort((a, b) => A[b] - A[a])[0] || (vid ? 'glass' : 'stone'), vid: T ? vid / T : 0 };
}
