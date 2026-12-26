// Drift Flip · Medición de uso (DISENO.md §27): cómo se juega, qué secciones se usan y dónde se deja. Los eventos van a PostHog, a través de su API y
// sin su librería (el juego no carga ni un byte más). Todos llevan app: 'driftflip', porque el proyecto se comparte con otras webs. Sin datos personales:
// un identificador al azar por navegador; ni nombre del piloto, ni lo que trae un enlace. Solo en la web publicada, y nunca con Global Privacy Control.
// ?medir=0 deja de contar este navegador (para el dueño del juego); ?medir=1 lo vuelve a contar. En localhost no se envía nada: queda en window.__medir.
// Los hitos (once) son una sola vez por navegador y van además a Vercel Analytics → Pages como /juego/<hito>, como siempre.
const HOSTS = ['driftflip.fun', 'drift-flip.vercel.app'], KEY = 'driftflip.hitos', API = 'https://eu.i.posthog.com/batch/', TOKEN = 'phc_xnbbVrZbqhjzk6GfeLxopJHkhtxFFXAxM96symjc2snN';   // clave pública de escritura: no da acceso a leer nada
const q = new URLSearchParams(location.search), local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, M = read();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(M)); return true; } catch { return false; } };
if (q.get('medir') === '0') { M.no = 1; save(); } else if (q.get('medir') === '1') { delete M.no; save(); }
const test = ['autotest', 'debug', 'piezas'].some(k => q.has(k)), on = HOSTS.includes(location.hostname) && !navigator.globalPrivacyControl && !M.no && !test;
if (local) window.__medir = [];

function uuid7() {   // PostHog solo agrupa en sesiones los identificadores que empiezan por la hora
  const b = crypto.getRandomValues(new Uint8Array(16)), t = Date.now(); for (let i = 0; i < 6; i++) b[i] = Math.floor(t / 2 ** (8 * (5 - i))) & 255;
  b[6] = b[6] & 15 | 112; b[8] = b[8] & 63 | 128; const h = [...b].map(v => v.toString(16).padStart(2, '0')).join('');
  return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join('-');
}
const day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5), fresh = M.d0 === undefined;
const back = !fresh && M.d !== day ? day - M.d0 : 0;   // días desde la primera visita, si hoy es la primera del día
M.id ||= uuid7(); M.v = (M.v || 0) + 1; if (fresh) M.d0 = day; M.d = day; const kept = save();
let sid = uuid7(), hid = 0;

const ua = navigator.userAgent, pick = L => L.find(([, r]) => r.test(ua))?.[0] || 'Otro', touch = matchMedia('(pointer: coarse)').matches, ref = (() => { try { return new URL(document.referrer).hostname; } catch { return '$direct'; } })();
const BASE = {
  app: 'driftflip', distinct_id: M.id, $device_id: M.id, $process_person_profile: false, $lib: 'driftflip', $host: location.host, $pathname: location.pathname, $current_url: location.origin + location.pathname,   // sin la almohadilla: un enlace de reto lleva el nombre de quien lo manda
  $browser: pick([['Edge', /Edg\//], ['Opera', /OPR\//], ['Samsung Internet', /SamsungBrowser/], ['Instagram', /Instagram/], ['TikTok', /musical_ly|BytedanceWebview|TikTok/], ['Firefox', /Firefox|FxiOS/], ['Chrome', /Chrome|CriOS/], ['Safari', /Safari/]]),
  $os: pick([['Android', /Android/], ['iOS', /iPhone|iPad/], ['Windows', /Windows/], ['Mac OS X', /Mac OS/], ['Linux', /Linux|CrOS/]]), $device_type: touch ? Math.min(screen.width, screen.height) >= 600 ? 'Tablet' : 'Mobile' : 'Desktop',
  $referrer: ref === '$direct' ? ref : 'https://' + ref + '/', $referring_domain: ref, $browser_language: navigator.language,
  idioma: q.get('lang') || navigator.language.slice(0, 2), instalado: matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches, visita: M.v, jugador_nuevo: fresh, dias_desde_primera: day - M.d0,
};
for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']) if (q.get(k)) BASE[k] = q.get(k).slice(0, 80);

let Q = [], tm = 0;
function flush(bye) {
  clearTimeout(tm); tm = 0; if (!on || !Q.length) return; const batch = Q; Q = [];
  const body = JSON.stringify({ api_key: TOKEN, batch });
  if (bye && navigator.sendBeacon?.(API, new Blob([body], { type: 'text/plain' }))) return;
  const again = () => { if (batch.some(e => e.n)) return; Q = [...batch.map(e => ({ ...e, n: 1 })), ...Q].slice(0, 200); tm ||= setTimeout(flush, 30000); };   // sin red: un reintento y ya
  fetch(API, { method: 'POST', body, headers: { 'Content-Type': 'text/plain' }, keepalive: body.length < 6e4 }).then(r => { if (r.status >= 500) again(); }, again);
}
export function track(event, props = {}) {
  const e = { event, uuid: uuid7(), timestamp: new Date().toISOString(), properties: { ...BASE, $session_id: sid, ...props } };
  if (local && !test) window.__medir.push(e); if (!on) return;
  Q.push(e); if (Q.length >= 20) flush(); else tm ||= setTimeout(flush, 8000);
}
const link = /^#([rc])=/.exec(location.hash)?.[1];
track('$pageview', { $title: 'Drift Flip', entrada: link === 'r' ? 'reto de un amigo' : link === 'c' ? 'coche de un amigo' : 'directa' });   // al evaluarse el módulo: así se ve quién se va antes de que cargue
let bugs = 0; const bug = (m, w) => { if (bugs++ < 5) track('js_error', { mensaje: String(m).slice(0, 200), donde: String(w || '').slice(0, 200) }); };
addEventListener('error', e => { if (e.message) bug(e.message, `${(e.filename || '').split('/').pop()}:${e.lineno}:${e.colno}`); });
addEventListener('unhandledrejection', e => bug(e.reason?.message || e.reason, e.reason?.stack?.split('\n')[1]?.trim()));

const r1 = v => Math.round(v * 10) / 10;
const STEP = { wasd: 'conducir', qe: 'trucos', barra: 'barra', parque: 'rampas', paredes: 'paredes' }, STEPS = ['empieza', 'conducir', 'trucos', 'barra', 'rampas', 'paredes', 'ciudad'];   // primera partida (src/start/inicio.js): fase que se acaba → paso superado

export function createMeter() {
  const vercel = k => { if (!on) return; window.va ||= function () { (window.vaq ||= []).push(arguments); }; window.va('pageview', { path: '/juego/' + k, route: '/juego/' + k }); };
  const mark = k => { vercel(k); track('milestone', { hito: k }); };
  const once = k => { if (M[k]) return; M[k] = 1; if (save()) mark(k); };   // si no se puede apuntar, no se envía: contaría en cada visita
  if (back && kept) mark(back === 1 ? 'vuelve-1-dia' : 'vuelve');
  let secs = 0, sec = null, secT = 0, cont = false, played = false, ini = null, iniT = 0, act = performance.now(), fN = 0, fT = 0, level = 0;
  const T = { conduciendo_s: 0, trucos: 0, combos: 0, mejor_combo: 0, km: 0, kmh_max: 0 }, used = new Set(); let sum = '';
  for (const n of ['keydown', 'pointerdown', 'pointermove', 'touchstart', 'wheel']) addEventListener(n, () => { act = performance.now(); }, { capture: true, passive: true });
  function leave(next) {   // se cierra el tramo de la sección en la que se estaba
    if (sec && secT >= 1) { track('section_used', { seccion: sec, segundos: r1(secT), sigue: cont, siguiente: next }); used.add(sec); }   // sigue: el mismo tramo, partido al esconder la pestaña
    secT = 0;
  }
  function bye() {
    leave(null); cont = true;
    const s = { ...T, conduciendo_s: Math.round(T.conduciendo_s), km: r1(T.km), secciones: [...used], fps: fT ? Math.round(fN / fT) : null, calidad: level }, k = JSON.stringify(s);
    if (played && k !== sum) { sum = k; track('session_summary', s); }   // acumulado de la visita: vale el último de cada sesión
    flush(true);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { hid = Date.now(); bye(); } else if (hid && Date.now() - hid > 18e5) { sid = uuid7(); cont = false; } });
  addEventListener('pagehide', bye);
  return {
    once, track,
    drive(dt) { if (secs < 180 && (secs += dt) >= 180) once('3-minutos'); },
    loaded() { track('game_loaded', { segundos: r1(performance.now() / 1000) }); },
    trick() { T.trucos++; once('primer-truco'); },
    combo(n) { T.combos++; if (n > T.mejor_combo) T.mejor_combo = n; },
    // cada fotograma: dt real, sección en la que se está, si se conduce (con su velocidad en m/s), fase de la primera partida (o null) y nivel de calidad
    tick(dt, { section, driving, v, phase, quality }) {
      if (document.hidden) return; dt = Math.min(dt, 1); level = quality;
      if (section !== sec) { leave(section); sec = section; cont = false; }
      if (driving && v > 2) { act = performance.now(); T.conduciendo_s += dt; T.km += v * dt / 1000; T.kmh_max = Math.max(T.kmh_max, Math.round(v * 3.6)); }
      if (driving && dt < .4) { fN++; fT += dt; }
      if (performance.now() - act < 6e4) secT += dt;   // un minuto sin tocar nada: ya no cuenta como uso
      if (!played && !/^(mundo|inicio|instrucciones|ajustes)$/.test(section)) { played = true; track('play_started', { primera_partida: !!phase }); }
      if (phase !== ini) {
        const step = p => { track('onboarding_step', { paso: p, n: STEPS.indexOf(p), segundos: r1(iniT) }); };
        if (!ini) { iniT = 0; step('empieza'); } else if (STEP[ini] && phase !== 'listo') step(STEP[ini]);
        if (phase === 'listo' && ini !== 'pre-fin') track('onboarding_skipped', { en: STEP[ini] || ini, segundos: r1(iniT) });
        if (!phase) step('ciudad'); ini = phase;
      }
      if (phase) iniT += dt;
    },
  };
}
