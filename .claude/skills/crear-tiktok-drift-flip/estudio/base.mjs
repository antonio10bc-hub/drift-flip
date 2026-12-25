// Estudio de TikTok · copia privada del juego + Chrome sin ventana. El juego de verdad (src/) no se toca nunca.
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync, symlinkSync, statSync } from 'node:fs';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

export const AQUI = fileURLToPath(new URL('.', import.meta.url)), SKILL = resolve(AQUI, '..');
export const RAIZ = execFileSync('git', ['-C', AQUI, 'rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
export const TMP = process.env.TIKTOK_TMP || join(tmpdir(), 'drift-flip-tiktok');   // todo lo de aquí se puede volver a generar
export const SALIDA = join(RAIZ, 'video-tiktok');                                    // fuera de git: escenas y MP4 de cada vídeo
export const git = (...a) => execFileSync('git', ['-C', RAIZ, ...a], { encoding: 'utf8', maxBuffer: 1 << 27 }).trim();
export const esperar = ms => new Promise(r => setTimeout(r, ms));
export const morir = m => { console.error('✗ ' + m); process.exit(1); };

export function carpetaVideo(slug) {
  const d = [join(SALIDA, slug), join(SKILL, 'ejemplos', slug)].find(p => existsSync(join(p, 'video.js')));
  return d || morir(`no existe video-tiktok/${slug}/video.js (créalo con: nuevo ${slug})`);
}

// Compila una copia del último commit. Un plugin deja a la vista, en window.__m, las variables de primer nivel de cada
// módulo de src/: así el estudio encuentra las piezas del juego por su nombre aunque cambien de fichero, sin parches.
export function preparar({ rehacer = false } = {}) {
  const h = git('rev-parse', '--short=12', 'HEAD'), dir = join(TMP, 'juego-' + h), sello = join(dir, '.listo');
  const pluginV = String(statSync(join(AQUI, 'base.mjs')).mtimeMs);
  if (!rehacer && existsSync(sello) && readFileSync(sello, 'utf8') === pluginV) return { dir, h };
  rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const tar = spawnSync('bash', ['-c', 'set -o pipefail; git -C "$1" archive HEAD | tar -x -C "$2"', '_', RAIZ, dir], { encoding: 'utf8' });
  if (tar.status) morir('no pude copiar el juego: ' + tar.stderr);
  if (existsSync(join(RAIZ, 'node_modules'))) symlinkSync(join(RAIZ, 'node_modules'), join(dir, 'node_modules'));
  else { const r = spawnSync('npm', ['ci', '--silent'], { cwd: dir, encoding: 'utf8' }); if (r.status) morir('npm ci: ' + r.stderr); }
  writeFileSync(join(dir, 'vite.estudio.mjs'), `
import { existsSync } from 'node:fs';
import { parseAst } from 'rollup/parseAst';
const base = existsSync(new URL('./vite.config.js', import.meta.url)) ? (await import('./vite.config.js')).default : {};
const nombres = p => !p ? [] : p.type === 'Identifier' ? [p.name] : p.type === 'ObjectPattern' ? p.properties.flatMap(q => nombres(q.value || q.argument)) : p.type === 'ArrayPattern' ? p.elements.flatMap(nombres) : p.type === 'AssignmentPattern' ? nombres(p.left) : p.type === 'RestElement' ? nombres(p.argument) : [];
const estudio = { name: 'estudio', enforce: 'pre', transform(code, id) {
  const m = /\\/src\\/(.+)\\.(?:js|mjs|ts)$/.exec(id); if (!m || id.includes('?') || id.includes('node_modules')) return null;
  let ast; try { ast = parseAst(code); } catch { return null; }
  const ro = new Set(), rw = new Set();
  for (const n of ast.body) { const d = n.declaration || n;
    if (n.type === 'ImportDeclaration') n.specifiers.forEach(s => ro.add(s.local.name));
    else if (d.type === 'VariableDeclaration') d.declarations.forEach(x => nombres(x.id).forEach(k => (d.kind === 'const' ? ro : rw).add(k)));
    else if ((d.type === 'FunctionDeclaration' || d.type === 'ClassDeclaration') && d.id) ro.add(d.id.name); }
  const g = [...ro, ...rw].map(k => 'get ' + k + '() { return ' + k + '; }').concat([...rw].map(k => 'set ' + k + '(v) { ' + k + ' = v; }'));
  return { code: code + '\\n;(globalThis.__m ||= {})[' + JSON.stringify(m[1]) + '] = {' + g.join(',') + '};', map: null };
} };
const b = typeof base === 'function' ? await base({ mode: 'production', command: 'build' }) : base;
export default { ...b, base: '/', plugins: [...(b.plugins || []), estudio], build: { ...b.build, outDir: 'dist', emptyOutDir: true, minify: false } };
`);
  const r = spawnSync(process.execPath, [join(dir, 'node_modules/vite/bin/vite.js'), 'build', '--config', 'vite.estudio.mjs', '--logLevel', 'error'], { cwd: dir, encoding: 'utf8' });
  if (r.status || !existsSync(join(dir, 'dist/index.html'))) morir('no compila la copia del juego:\n' + (r.stderr || r.stdout).slice(-3000));
  writeFileSync(sello, pluginV); return { dir, h };
}

const CHROME = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);
const MT = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.wav': 'audio/wav', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/json' };

// Abre el juego. Rutas extra: /motor/* (librería), /video/* (carpeta del vídeo), /tmp/* (sonidos y MP4), /musica/* (canciones del juego).
// POST /guardar/<fichero> escribe en la carpeta temporal del vídeo (fotogramas, wav, hojas).
export async function abrir({ dir, video, tmp, url = '/?lang=es' }) {
  if (!CHROME) morir('no hay Chrome (define $CHROME)');
  const raices = { motor: join(AQUI, 'motor'), video, tmp, musica: join(dir, 'src/music') };
  const srv = createServer((q, r) => {
    const p = decodeURIComponent(q.url.split('?')[0]);
    if (q.method === 'POST' && p.startsWith('/guardar/')) { const c = [], f = resolve(tmp, p.slice(9)); if (!f.startsWith(resolve(tmp) + sep)) { r.writeHead(403); r.end(); return; } q.on('data', d => c.push(d)); q.on('end', () => { writeFileSync(f, Buffer.concat(c)); r.end('ok'); }); return; }
    const [, a, ...b] = p.split('/'), base = a in raices ? raices[a] : join(dir, 'dist'), f = base && resolve(base, a in raices ? b.join('/') : p === '/' ? 'index.html' : p.slice(1));
    if (!f || !f.startsWith(resolve(base) + sep) || !existsSync(f) || !statSync(f).isFile()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'content-type': MT[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(readFileSync(f));
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port, prof = join(TMP, `chrome-${process.pid}-${port}`);
  const gpu = process.platform === 'darwin' ? ['--use-angle=metal'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  const ch = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + prof, '--no-first-run', '--no-default-browser-check', ...gpu, '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--window-size=1080,1920', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const cerrar = async () => { process.off('exit', alSalir); try { ws.close(); } catch {} ch.kill('SIGKILL'); srv.close(); srv.closeAllConnections?.(); await esperar(300); try { rmSync(prof, { recursive: true, force: true }); } catch {} };
  const alSalir = () => ch.kill('SIGKILL'); process.once('exit', alSalir); for (const s of ['SIGINT', 'SIGTERM']) if (!process.listenerCount(s)) process.on(s, () => process.exit(1));
  const wsu = await new Promise((ok, no) => { let b = ''; ch.stderr.on('data', d => { b += d; const m = /listening on (ws:\S+)/.exec(b); if (m) ok(m[1]); }); ch.on('exit', () => no(new Error('Chrome se cerró: ' + b.slice(-400)))); });
  const ws = new WebSocket(wsu); await new Promise(r => ws.addEventListener('open', r, { once: true }));
  let n = 0, sid; const P = new Map(), errores = [];
  ws.addEventListener('message', e => { const m = JSON.parse(e.data);
    if (m.id) { const [a, b] = P.get(m.id); P.delete(m.id); m.error ? b(new Error(m.error.message)) : a(m.result); }
    else if (m.method === 'Runtime.consoleAPICalled' && (m.params.type === 'error' || process.env.VERBOSO)) { const s = m.params.args.map(a => a.value ?? a.description).join(' ').slice(0, 600); errores.push(s); console.log('[consola]', s); }
    else if (m.method === 'Runtime.exceptionThrown') { const s = (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 900); errores.push(s); console.log('[excepción]', s); } });
  const send = (method, params = {}) => new Promise((a, b) => { const id = ++n; P.set(id, [a, b]); ws.send(JSON.stringify({ id, method, params, sessionId: sid })); });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' }); sid = (await send('Target.attachToTarget', { targetId, flatten: true })).sessionId;
  await send('Runtime.enable'); await send('Page.enable');
  // con __VID activo el bucle del juego se queda quieto: los fotogramas los pide el director, uno a uno
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => { const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => raf(t => { if (!window.__VID) f(t); }); })();` });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  await send('Page.navigate', { url: `http://127.0.0.1:${port}${url}` });
  for (let i = 0; i < 300 && !await ev(`!!(window.__m && document.readyState === 'complete' && ['enterRace', 'scene'].every(k => Object.values(__m).some(m => k in m)))`).catch(() => 0); i++) await esperar(200);
  await esperar(500); return { ev, send, cerrar, errores };
}

// herramientas nativas de macOS (no hace falta ffmpeg); se compilan una vez
export function mac(nombre) {
  if (process.platform !== 'darwin') morir('el montaje usa AVFoundation: solo funciona en macOS (en otro sistema, monta los JPG y el WAV con ffmpeg)');
  const src = join(AQUI, 'mac', nombre + '.swift'), bin = join(TMP, nombre + '-' + Math.round(statSync(src).mtimeMs)); mkdirSync(TMP, { recursive: true });
  if (!existsSync(bin)) { const r = spawnSync('swiftc', ['-O', src, '-o', bin], { encoding: 'utf8' }); if (r.status) morir('swiftc: ' + r.stderr.slice(-1500)); }
  return bin;
}
