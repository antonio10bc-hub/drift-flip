// Drift Flip · recorridos de los rivales (src/rivals/rival-routes.js). Los conduce el coche automático de ?autotest=circuitos con la física real, así
// que nunca atraviesan paredes. Repetir solo si cambia una pieza o un circuito de zona (necesita `npm run build` antes):
//   node scripts/graba-rutas.mjs            todas las zonas
//   node scripts/graba-rutas.mjs parque     solo esas: las demás se quedan como están
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const only = process.argv.slice(2), file = root + 'src/rivals/rival-routes.js';
const LOTS = only.length ? [only] : [['centro'], ['puerto', 'parque', 'poligono'], ['nudo', 'terminal', 'llegadas', 'hangares'], ['pistas', 'carga', 'hoteles', 'mercado'], ['runway', 'nave', 'cintas']];   // un arranque del juego por lote, de uno en uno para no calentar el ordenador (CLAUDE.md)
const run = L => new Promise((res, rej) => {
  const k = spawn(process.execPath, ['scripts/smoke.mjs', '--url', `/?autotest=circuitos&graba&zona=${L.join('-')}`, '--wait', 'window.__autotest?.done', '--timeout', '100', '--eval', 'JSON.stringify(window.__autotest.zonas)'], { cwd: root });
  let out = ''; k.stdout.on('data', d => out += d); k.on('close', () => { const l = out.split('\n').find(s => s.startsWith('"')); l ? res(JSON.parse(JSON.parse(l))) : rej(new Error(L + ': ' + out.slice(-300))); });
});
// cada punto, 4 letras: avance en x, y, z (dm, de −46 a 46) y estado
const ch = n => String.fromCharCode(n + 46 + 35).replace('\\', '~');
const got = {}; for (const L of LOTS) Object.assign(got, await run(L));
let src = '// Generado por scripts/graba-rutas.mjs: no editar a mano. { z: [punto inicial en dm, índice donde acaba cada pieza, puntos] }\nexport const ROUTES = {\n';
for (const z of LOTS.flat()) {
  const R = got[z].ruta, pts = [], ends = [];
  for (const L of R) { for (const p of L) { const a = pts.at(-1); if (a) { const d = Math.hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]), n = Math.ceil(d / 42); for (let k = 1; k < n; k++) pts.push([0, 1, 2].map(i => Math.round(a[i] + (p[i] - a[i]) * k / n + (i === 1 && d > 400 ? 60 * 4 * (k / n) * (1 - k / n) : 0))).concat(d > 400 ? 1 : p[3]));   // de barco a barco, por el aire
    if (d > 60) console.log(z, 'hueco de', (d / 10).toFixed(1), 'm en la pieza', ends.length + 1); } pts.push(p); } ends.push(pts.length - 1); }
  let s = ''; for (let i = 1; i < pts.length; i++) s += [0, 1, 2].map(k => ch(pts[i][k] - pts[i - 1][k])).join('') + pts[i][3];
  let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(...[0, 1, 2].map(k => pts[i][k] - pts[i - 1][k])) / 10;
  console.log(z.padEnd(9), R.length, 'piezas', len.toFixed(0) + ' m', got[z].tiempo + ' s', 'aire', pts.filter(p => p[3] === 1).length, 'barra', pts.filter(p => p[3] === 2).length, 'de', pts.length, 'reintentos', got[z].reintentos.length, 'alto', Math.max(...pts.map(p => p[1])) / 10);
  src += `  ${z}: [${JSON.stringify(pts[0].slice(0, 3))}, ${JSON.stringify(ends)}, ${JSON.stringify(s)}],\n`;
}
if (only.length) {   // se cambian solo esas líneas
  const neu = src.split('\n').slice(2).filter(Boolean); let old = readFileSync(file, 'utf8');
  for (const l of neu) { const k = l.slice(0, l.indexOf(':') + 1); old = old.includes('\n' + k) ? old.split('\n').map(o => o.startsWith(k) ? l : o).join('\n') : old.replace(/\};\s*$/, () => l + '\n};\n'); }
  writeFileSync(file, old);
} else writeFileSync(file, src + '};\n');
