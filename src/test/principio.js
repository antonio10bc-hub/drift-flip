// Drift Flip · la primera partida interrumpida: en cada paso del tutorial y de la guía de CHISPA aporrea las teclas de menú y los botones que se ven, y mira que nada se abra por debajo ni se atasque.
// Solo para probar, con el servidor de desarrollo. En la consola: const P = await import('/src/test/principio.js'); en ?escena=tuto, P.tuto({ salta: 'parque' }) (sin salta, entero);
// en ?escena=guia, P.guia({ salta: 'mapa' | 'taller' | 'azar' }) (sin salta, hasta el final). Una carga por prueba.
import { LIVE } from '../game/state.js';
import { foto } from './flujos.js';
const D = () => window.__dbg, w = ms => new Promise(r => setTimeout(r, ms));
const down = code => dispatchEvent(new KeyboardEvent('keydown', { code, key: code, bubbles: true, cancelable: true })), up = code => dispatchEvent(new KeyboardEvent('keyup', { code, key: code }));
const tap = async (code, ms = 60) => { down(code); await w(30); up(code); await w(ms); };
const hasta = async (f, s = 15) => { const t = performance.now(); while (!f()) { if (performance.now() - t > s * 1000) return false; await w(40); } return true; };
const TECLAS = ['Tab', 'KeyG', 'KeyF', 'KeyN', 'KeyX', 'KeyL', 'KeyC', 'KeyZ', 'KeyJ', 'KeyP', 'F9', 'Enter'];
const abierto = f => ['sel', 'tab', 'aj', 'taller', 'rep', 'foto', 'volar', 'race', 'reto', 'dron', 'auto', 'duelo'].filter(k => f[k]);
async function golpea(menos = []) {   // qué hay abierto de más después de cada golpe
  const antes = abierto(foto()), mal = []; const mira = q => { const n = abierto(foto()).filter(k => !antes.includes(k)), m = antes.filter(k => !abierto(foto()).includes(k)); if (n.length || m.length) mal.push(`${q}: ${n.map(k => '+' + k).concat(m.map(k => '-' + k))}`); };
  for (const c of TECLAS) if (!menos.includes(c)) { await tap(c); mira(c); if (mal.length) return mal; }
  for (const b of document.querySelectorAll('#qk button, #skyc, #snd')) { const r = b.getBoundingClientRect(), t = r.width && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!t || !b.contains(t) || menos.includes(b.dataset.key)) continue; b.click(); await w(80); mira('botón ' + (b.dataset.key || b.id)); if (mal.length) return mal; }
  return mal;
}
export async function libre() {   // ya en la ciudad: se conduce, y el menú, el taller y el globo abren y cierran
  const d = D(), mal = [], S = d.S; let f = foto(); if (abierto(f).length) mal.push('abierto ' + abierto(f)); if (f.teclas) mal.push('tecla pegada ' + f.teclas); if (/\b(ini|inic|mcta)\b/.test(f.body)) mal.push('body ' + f.body);
  for (const [c, k] of [['Tab', 'tab'], ['KeyG', 'taller']]) { await tap(c, 500); if (!foto()[k]) { mal.push(c + ' no abre'); continue; } if (k === 'taller') { await hasta(() => d.INTRO.on, 2); await hasta(() => !d.INTRO.on, 15); await w(200); } await tap(c, 900); if (foto()[k]) mal.push(c + ' no cierra'); }
  const x = S.x, z = S.z; down('KeyS'); await w(1600); up('KeyS'); if (Math.hypot(S.x - x, S.z - z) < 3) mal.push('no anda');   // marcha atrás: delante espera CHISPA y chocar con ella empieza el duelo
  return mal;
}
const listo = () => hasta(() => window.__dbg && !document.getElementById('load'), 60);
export async function tuto({ salta } = {}) {
  await listo(); await hasta(() => LIVE.INI, 20); const I = LIVE.INI, R = { salta: salta || 'no', pasos: {} }, P = () => I.phase;
  const paso = async n => { R.pasos[n] = await golpea(); if (salta === n) { await tap('Escape'); await tap('Escape'); return true; } };
  const usa = async n => { for (let k = 0; k < 60 && P() === n; k++) { for (const p of I.props) if (!p.dead) p.hit = true; await w(250); } };
  await (async () => {
    if (await paso(P())) return; if (!await hasta(() => P() === 'wasd')) return R.error = 'no llega a wasd';
    if (await paso('wasd')) return; for (const c of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) { down(c); await w(200); up(c); } if (!await hasta(() => P() === 'qe')) return R.error = 'no llega a qe (' + P() + ')';
    if (await paso('qe')) return; for (const c of ['KeyQ', 'KeyE']) { await hasta(() => D().S.grounded); down(c); await w(200); up(c); await w(900); } if (!await hasta(() => P() === 'barra')) return R.error = 'no llega a barra (' + P() + ')';
    await w(600); if (await paso('barra')) return; await usa('barra'); await w(1500); if (await paso('parque')) return; await usa('parque'); if (!await hasta(() => P() === 'paredes')) return R.error = 'no llega a paredes (' + P() + ')';
    await w(900); if (await paso('paredes')) return; await usa('paredes');
  })();
  if (!await hasta(() => P() === 'listo', 12)) { R.error ||= 'no llega al cartel (' + P() + ')'; return R; } R.pasos.listo = await golpea(); if (!await hasta(() => I.film, 12)) { R.error = 'no empieza la animación'; return R; }
  await w(800); R.pasos.cine = await golpea(); if (salta) await tap('Escape'); if (!await hasta(() => !LIVE.INI, 30)) { R.error = 'no suelta el coche (' + P() + ')'; return R; }
  R.libre = await libre(); R.chispa = !!D().RIV.where?.('parque'); return R;
}
export async function guia({ salta } = {}) {
  await hasta(() => window.__dbg?.TOUR, 60); const T = () => D().TOUR.phase, R = { salta: salta || 'no', pasos: {} }, sk = () => document.querySelector('#dlg .sk')?.click(), habla = () => hasta(() => !document.getElementById('dlg').hidden && T(), 12);
  if (!await hasta(T, 40)) { R.error = 'no empieza'; return R; } if (T() === 'cartel') { R.pasos.cartel = await golpea(); if (T() === 'mapa') R.pasos.cartel = ['se abrió el mapa a media prueba: normal']; }
  if (!await hasta(() => T() === 'mapa', 15)) { R.error = 'no abre el mapa (' + T() + ')'; return R; } R.pasos.conquista = await golpea(['Enter']); await habla(); R.pasos.mapa = await golpea(['Enter']);
  if (salta === 'mapa') { sk(); await w(900); R.libre = await libre(); return R; }
  for (let k = 0; k < 14 && T() === 'mapa'; k++) { await tap('Space', 250); } if (T() === 'mapa') { await tap('Escape'); await tap('Tab', 500); } if (!await hasta(() => T() === 'taller')) { R.error = 'no pasa al taller (' + T() + ')'; return R; }
  await habla(); R.pasos.taller = await golpea(['KeyG']); if (salta === 'taller') { sk(); await w(900); R.libre = await libre(); return R; }
  await tap('KeyG', 300); R.pasos.entra = await golpea(); if (!await hasta(() => T() === 'azar', 25)) { R.error = 'no llega a ALEATORIO (' + T() + ')'; return R; }
  R.pasos.azar = await golpea(); if (salta === 'azar') { sk(); await w(900); await tap('KeyG', 900); R.libre = await libre(); return R; }
  document.querySelector('#garage [data-r]').click(); await w(600); R.fin = T(); await tap('KeyG', 1200); R.tras = T(); R.libre = await libre(); return R;
}
