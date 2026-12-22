// Drift Flip · prueba de humo: sirve dist/ con `vite preview`, abre el juego en Chrome sin ventana (WebGL por software)
// y falla si hay excepciones, console.error, recursos que no cargan o el juego no llega a arrancar.
// Sin dependencias: habla con Chrome por el protocolo de DevTools (WebSocket de Node ≥ 22).
//
//   node scripts/smoke.mjs                                   arranque de la ciudad (lo que corre scripts/check.sh)
//   node scripts/smoke.mjs --url '/?piezas=truck' --shot /tmp/p.png --settle 20
//   node scripts/smoke.mjs --url '/?autotest=costa' --wait 'window.__autotest?.done' --timeout 300 --eval 'window.__autotest'
//   node scripts/smoke.mjs --url '/?lang=en' --logs          imprime también console.log/info
//
// --settle s: segundos de espera tras cargar si no hay --wait (por defecto 4). Chrome: $CHROME o la ruta de macOS.
import { spawn } from 'node:child_process';
import { existsSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : (process.argv[i + 1] ?? true); };
const flag = k => process.argv.includes('--' + k);
const urlPath = arg('url', '/'), waitExpr = arg('wait'), evalExpr = arg('eval'), shot = arg('shot');
const timeout = +arg('timeout', 60) * 1000, settle = +arg('settle', 4) * 1000, showLogs = flag('logs');

const CHROME = process.env.CHROME || [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].find(existsSync);
if (!CHROME) { console.log('smoke: no hay Chrome (define $CHROME); se omite la prueba de arranque'); process.exit(0); }
if (!existsSync(root + 'dist/index.html')) { console.error('smoke: falta dist/: ejecuta antes npm run build'); process.exit(1); }

const freePort = () => new Promise(res => { const s = createServer(); s.listen(0, () => { const p = s.address().port; s.close(() => res(p)); }); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const kids = [];
const prof = `${process.env.TMPDIR || '/tmp'}/drift-flip-smoke-${process.pid}`;
const bye = code => { for (const k of kids) try { k.kill('SIGKILL'); } catch {} setTimeout(() => { try { rmSync(prof, { recursive: true, force: true }); } catch {} process.exit(code); }, 200); };
setTimeout(() => { console.error(`smoke: tiempo agotado (${timeout / 1000 + 30} s)`); bye(1); }, timeout + 30000).unref();

// 1 · servidor de dist/
const port = await freePort();
const vite = spawn(process.execPath, [root + 'node_modules/vite/bin/vite.js', 'preview', '--port', port, '--strictPort'], { cwd: root, stdio: 'ignore' });
kids.push(vite);
const base = `http://localhost:${port}`;
for (let i = 0; ; i++) { try { await fetch(base); break; } catch { if (i > 50) { console.error('smoke: vite preview no arranca'); bye(1); } await sleep(100); } }

// 2 · Chrome sin ventana con WebGL por software
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${prof}`, '--no-first-run', '--no-default-browser-check',
  '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--window-size=1280,720', 'about:blank'],
  { stdio: ['ignore', 'ignore', 'pipe'] });
kids.push(chrome);
const wsUrl = await new Promise((res, rej) => {
  let buf = ''; chrome.stderr.on('data', d => { buf += d; const m = /DevTools listening on (ws:\S+)/.exec(buf); if (m) res(m[1]); });
  chrome.on('exit', () => rej(new Error('Chrome se cerró al arrancar')));
});

// 3 · protocolo de DevTools
const ws = new WebSocket(wsUrl);
await new Promise(r => ws.addEventListener('open', r, { once: true }));
let seq = 0; const pend = new Map(), on = {};
ws.addEventListener('message', e => {
  const m = JSON.parse(e.data);
  if (m.id && pend.has(m.id)) { const [res, rej] = pend.get(m.id); pend.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); }
  else if (m.method) on[m.method]?.(m.params);
});
const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const id = ++seq; pend.set(id, [res, rej]); ws.send(JSON.stringify({ id, method, params, sessionId })); });
const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const S = (m, p) => send(m, p, sessionId);

const errors = [], warns = [], logs = [];
const txt = a => a.map(x => x.value ?? x.description ?? x.type).join(' ');
on['Runtime.consoleAPICalled'] = p => (p.type === 'error' ? errors : p.type === 'warning' ? warns : logs).push(txt(p.args));
on['Runtime.exceptionThrown'] = p => errors.push('Excepción: ' + (p.exceptionDetails.exception?.description || p.exceptionDetails.text));
on['Network.loadingFailed'] = p => { if (!p.canceled && !localOnly(reqs.get(p.requestId) || '')) errors.push('No carga: ' + (reqs.get(p.requestId) || p.requestId) + ' (' + p.errorText + ')'); };
const localOnly = u => u.includes('/_vercel/');   // Vercel Insights solo existe en producción
on['Network.responseReceived'] = p => { if (p.response.status >= 400 && !localOnly(p.response.url)) errors.push(`HTTP ${p.response.status}: ${p.response.url}`); };
const reqs = new Map(); on['Network.requestWillBeSent'] = p => reqs.set(p.requestId, p.request.url);
let loaded = false; on['Page.loadEventFired'] = () => { loaded = true; };
await Promise.all(['Runtime.enable', 'Network.enable', 'Page.enable'].map(m => S(m)));
const evalJS = async e => (await S('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result.value;

const t0 = Date.now();
await S('Page.navigate', { url: base + urlPath });
while (!loaded && Date.now() - t0 < timeout) await sleep(100);
let waited = true;
if (waitExpr) { waited = false; while (Date.now() - t0 < timeout) { if (await evalJS(`!!(${waitExpr})`)) { waited = true; break; } await sleep(500); } }
else {   // primero a que arranque (Chrome sin ventana puede tardar 5 s en pintar el primer fotograma) y luego el margen para que salgan los errores
  while (Date.now() - t0 < timeout && !errors.length && !await evalJS('!!window.__dbg')) await sleep(250);
  await sleep(settle);
}

// 4 · resultado
const booted = await evalJS('!!window.__dbg');   // game.js lo publica en localhost al terminar de arrancar
if (shot) { const { data } = await S('Page.captureScreenshot', { format: 'png' }); writeFileSync(shot, Buffer.from(data, 'base64')); console.log('captura: ' + shot); }
if (evalExpr) console.log(JSON.stringify(await evalJS(evalExpr), null, 1));
const uniq = a => { const g = new Map(); for (const s of a) { const k = s.replace(/-?\d+(\.\d+)?/g, '#'); g.set(k, [(g.get(k)?.[0] || 0) + 1, g.get(k)?.[1] || s]); } return [...g.values()].map(([n, s]) => n > 1 ? `${s}  (×${n} parecidos)` : s); };
if (showLogs && logs.length) console.log(`console.log (${logs.length}):\n  ` + logs.join('\n  '));
if (warns.length) console.log(`avisos (${warns.length}):\n  ` + uniq(warns).slice(0, 15).join('\n  ') + (warns.length > 15 ? '\n  …' : ''));
const fail = [...errors];
if (!booted) fail.push('el juego no arrancó (window.__dbg no existe)');
if (!waited) fail.push(`--wait no se cumplió en ${timeout / 1000} s: ${waitExpr}`);
console.log(`smoke ${urlPath}: ${((Date.now() - t0) / 1000).toFixed(1)} s, ${fail.length ? 'FALLA' : 'ok'}`);
if (fail.length) console.error('errores:\n  ' + fail.join('\n  '));
bye(fail.length ? 1 : 0);
