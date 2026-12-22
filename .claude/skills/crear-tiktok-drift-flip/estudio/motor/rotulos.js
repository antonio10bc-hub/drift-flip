// Rótulos con el estilo del HUD: los colores y la letra se leen de src/styles.css (:root), así siguen al juego si cambia.
import G, { W, H, clamp, lerp, enPantalla, cfg } from './juego.js';
const css = getComputedStyle(document.documentElement), col = (k, d) => css.getPropertyValue(k).trim() || d;
export const TINTA = col('--ink', '#111'), PAPEL = col('--paper', '#fff'), ROJO = col('--red', '#ff1f3d'), AMARILLO = col('--rail', '#f2c230'), VERDE = '#3ad05a', LETRA = col('--font', "'Dela Gothic One', sans-serif");
const cv = document.createElement('canvas'); cv.width = W; cv.height = H; export const g = cv.getContext('2d', { alpha: false }); export const lienzo = cv;

// Zona que TikTok no tapa (1080×1920). Es una estimación: si cambia la app, se corrige aquí.
export const ZONA = { izq: 40, der: 1040, arriba: 130, abajo: 1580, botones: { x: 950, y0: 860, y1: 1580 } };
export const revision = { on: false, plano: '', t: 0, textos: new Map() };
function anota(s, x, y, w, px) {
  if (!revision.on || g.globalAlpha < .85 || !s.trim()) return; const m = g.getTransform(), e = Math.hypot(m.a, m.b), q = [[x, y - px * .8], [x + w, y - px * .8], [x, y + px * .1], [x + w, y + px * .1]].map(([a, b]) => [m.a * a + m.c * b + m.e, m.b * a + m.d * b + m.f]);
  const x0 = Math.min(...q.map(p => p[0])), x1 = Math.max(...q.map(p => p[0])), y0 = Math.min(...q.map(p => p[1])), y1 = Math.max(...q.map(p => p[1])), Z = ZONA, b = Z.botones, malo = [];
  if (x0 < Z.izq || x1 > Z.der) malo.push('se sale por un lado'); if (y0 < Z.arriba) malo.push('bajo las pestañas de TikTok'); if (y1 > Z.abajo) malo.push('bajo la descripción de TikTok'); if (x1 > b.x && y1 > b.y0 && y0 < b.y1) malo.push('bajo los botones de TikTok');
  const k = revision.plano + ' · ' + s.replace(/\d+/g, '#').replace(/\.+$/, ''), r = revision.textos.get(k) || { n: 0, px: 0, malo: {} }; r.n++; r.px = Math.max(r.px, px * e); for (const q of malo) r.malo[q] = (r.malo[q] || 0) + 1; revision.textos.set(k, r);
}
export function avisos() {   // solo lo que dura: un rebote de entrada no cuenta
  const out = []; for (const [k, r] of revision.textos) { const s = k.split(' · ').slice(1).join(' · '), seg = r.n / 60, min = Math.max(.45, s.length * .045); for (const [q, n] of Object.entries(r.malo)) if (n > 15) out.push(`${k}: ${q} (${(n / 60).toFixed(1)} s)`); if (r.px < 32) out.push(`${k}: letra pequeña (${Math.round(r.px)} px; mínimo 32)`); if (seg < min) out.push(`${k}: solo se ve ${seg.toFixed(2)} s; hacen falta ${min.toFixed(2)} para leerlo`); } return out;
}

export async function preparar() { await document.fonts.load(`40px ${LETRA}`, 'ABCÑ¡¿º×'); await document.fonts.load("40px 'Dela Gothic One'", 'ABCÑ¡¿º×'); g.imageSmoothingEnabled = false; }
export const back = t => { t = clamp(t); const c = 2.2; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };   // entrada con rebote del HUD
export const at = (x, y, f, { k = 1, rot = 0, skew = 0, a = 1 } = {}) => { if (k <= 0 || a <= 0) return; g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(rot); g.scale(k, k); g.transform(1, 0, skew, 1, 0, 0); f(); g.restore(); };
export function T(s, x, y, px, fill, { al = 'left', sw = 0, sc = TINTA, sh = null, sd = 0, base = 'alphabetic' } = {}) {
  g.font = `${px}px ${LETRA}`; g.textAlign = al; g.textBaseline = base; g.lineJoin = 'round'; if (sh) { g.fillStyle = g.strokeStyle = sh; if (sw) { g.lineWidth = sw; g.strokeText(s, x + sd, y + sd); } g.fillText(s, x + sd, y + sd); } if (sw) { g.lineWidth = sw; g.strokeStyle = sc; g.strokeText(s, x, y); } g.fillStyle = fill; g.fillText(s, x, y);
  const w = g.measureText(s).width; anota(s, al === 'center' ? x - w / 2 : al === 'right' ? x - w : x, y, w, px); return w;
}
export const mw = (s, px) => { g.font = `${px}px ${LETRA}`; return g.measureText(s).width; };
export const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
export const flash = (a, c = '#fff') => { if (a > .004) { g.globalAlpha = Math.min(1, a); R(0, 0, W, H, c); g.globalAlpha = 1; } };

// título grande del gancho, en dos líneas; a = opacidad
export const titulo = (l1, l2, a = 1, k = 1, y = 566) => at(W / 2, y, () => { T(l1, 0, 0, Math.min(88, 88 * 860 / mw(l1, 88)), PAPEL, { al: 'center', sw: 26, sh: ROJO, sd: 12 }); T(l2, 0, 132, Math.min(134, 134 * 860 / mw(l2, 134)), AMARILLO, { al: 'center', sw: 32, sh: TINTA, sd: 14 }); }, { rot: -.05, skew: -.1, k, a });
// placa pequeña (pregunta fija arriba, nombre del vehículo)
export const chip = (x, y, s, px, bg, c, sh, o = {}) => at(x, y, () => { const w = mw(s, px) + px * 1.1, h = px * 1.55; R(-w / 2 + 8, 8, w, h, sh); R(-w / 2, 0, w, h, TINTA); R(-w / 2 + 6, 6, w - 12, h - 12, bg); T(s, 0, h / 2 + px * .36, px, c, { al: 'center' }); }, { skew: -.17, ...o });
// rótulo de truco: grande con coletilla. nivel 1 blanco · 2 amarillo · 3 rojo · 4 tinta
export function truco(t, name, sub, nivel, y = 1450, dur = 1.5) { if (t < 0 || t > dur) return; const f = [null, PAPEL, AMARILLO, ROJO, TINTA][nivel], o = nivel === 4 ? PAPEL : TINTA, s = nivel === 4 ? ROJO : TINTA, px = Math.min(112, 112 * 850 / mw(name, 112)); at(66, y, () => { T(name, 0, 0, px, f, { sw: 20, sc: o, sh: s, sd: 11 }); if (!sub) return; const w = mw(sub, 34) + 48; R(4, 30, w, 62, nivel >= 3 ? ROJO : TINTA); T(sub, 28, 73, 34, PAPEL); }, { rot: -.07, skew: -.2, k: lerp(1.9, 1, back(t / .24)), a: Math.min(clamp(t / .07), clamp((dur - t) / .2)) }); }
// franja que cruza la pantalla (el giro final)
export function franja(y, small, big, c, t, o = {}) { const k = clamp(t / .2), e = 1 - (1 - k) ** 3, h = o.h || 250, px = Math.min(o.px || 170, (o.px || 170) * 800 / mw(big, o.px || 170)); at(W / 2 + (1 - e) * (o.from || -1200), y, () => { R(-700, -h / 2 - 8, 1400, h + 16, TINTA); R(-700, -h / 2, 1400, h, PAPEL); R(-700, -h / 2 + 12, 1400, h - 24, o.bg || TINTA); g.save(); g.beginPath(); g.rect(-700, -h / 2 + 12, 1400, h - 24); g.clip(); g.globalAlpha = .28; for (let i = -6; i < 10; i++) { const x = i * 190 - ((t * 700) % 190); g.fillStyle = o.st || '#fff'; g.beginPath(); g.moveTo(x, -h / 2); g.lineTo(x + 34, -h / 2); g.lineTo(x - 10, h / 2); g.lineTo(x - 44, h / 2); g.fill(); } g.restore();
    if (small) { const w = mw(small, 34) + 44; at(-440, -h / 2 - 32, () => { R(0, 0, w, 60, o.chip || ROJO); T(small, 22, 43, 34, PAPEL); }, { skew: -.2 }); }
    T(big, 0, px * .36, px, c, { al: 'center', sw: px * .13, sh: o.sh || ROJO, sd: px * .06 }); }, { rot: -.09 }); }
// bocadillo; arriba = true: la punta sale por arriba
export const bocadillo = (x, y, s, px, k, arriba) => at(x, y, () => { const w = mw(s, px) + px, h = px * 1.6; if (arriba) { g.fillStyle = TINTA; g.beginPath(); g.moveTo(-94, -h + 8); g.lineTo(-20, -h + 8); g.lineTo(-90, -h - 74); g.fill(); } else { g.fillStyle = TINTA; g.beginPath(); g.moveTo(-34, -8); g.lineTo(34, -8); g.lineTo(-8, 62); g.fill(); } R(-w / 2 - 8, -h - 8, w + 16, h + 16, TINTA); R(-w / 2, -h, w, h, PAPEL); g.fillStyle = PAPEL; g.beginPath(); if (arriba) { g.moveTo(-80, -h + 6); g.lineTo(-34, -h + 6); g.lineTo(-80, -h - 48); } else { g.moveTo(-22, -4); g.lineTo(22, -4); g.lineTo(-6, 42); } g.fill(); T(s, 0, -h / 2 + px * .36, px, TINTA, { al: 'center' }); }, { k: back(clamp(k / .18)), rot: -.03 });
// frase de un personaje con su nombre encima (conversaciones y chats): dcha = true la pega a la derecha
export const dialogo = (t, quien, s, { y = 470, dcha = false, bg = PAPEL, c = TINTA, nombre = ROJO, dur = 99, px = 62 } = {}) => { if (t < 0 || t > dur) return; const p = Math.min(px, px * 800 / mw(s, px)), w = mw(s, p) + p * 1.1, h = p * 1.7, q = mw(quien, 34) + 36, o = dcha ? -w : 0; at(dcha ? W - 80 : 80, y, () => {
  g.fillStyle = TINTA; g.beginPath(); const x = dcha ? -60 : 60, d = dcha ? 1 : -1; g.moveTo(x - 34, h); g.lineTo(x + 34, h); g.lineTo(x + d * 34, h + 58); g.fill(); R(o - 8, -8, w + 16, h + 16, TINTA); R(o, 0, w, h, bg); g.fillStyle = bg; g.beginPath(); g.moveTo(x - 22, h - 4); g.lineTo(x + 22, h - 4); g.lineTo(x + d * 24, h + 38); g.fill();
  T(s, o + w / 2, h / 2 + p * .36, p, c, { al: 'center' }); const l = dcha ? -q - 18 : 18; R(l, -52, q, 54, nombre); T(quien, l + 18, -13, 34, PAPEL); }, { k: back(t / .18) }); };
// tarjeta final: pregunta para comentar + web
export const tarjeta = (t, l1, l2, web = 'driftflip.fun', y = 1250) => at(W / 2 - 20, y, () => { const w = 880, h = 318; R(-w / 2 + 14, 14, w, h, ROJO); R(-w / 2, 0, w, h, TINTA); R(-w / 2 + 8, 8, w - 16, h - 16, PAPEL); T(l1, 0, 98, Math.min(66, 66 * 790 / mw(l1, 66)), ROJO, { al: 'center' }); const p2 = Math.min(40, 40 * 760 / mw(l2, 40)), w2 = mw(l2, p2) + 50; R(-w2 / 2, 130, w2, 76, TINTA); T(l2, 0, 183, p2, PAPEL, { al: 'center' }); T(web, 0, 276, 56, TINTA, { al: 'center' }); }, { rot: -.035, k: back(t / .3) });

export function retratos(nombres) {   // icono con contorno de cada vehículo del catálogo
  const { THREE } = G, S = 240, c = document.createElement('canvas'), out = []; c.width = c.height = S; const r = new THREE.WebGLRenderer({ canvas: c, alpha: true, preserveDrawingBuffer: true, antialias: true }); r.setClearColor(0, 0); r.outputColorSpace = THREE.LinearSRGBColorSpace;
  const sc = new THREE.Scene(), cm = new THREE.PerspectiveCamera(26, 1, .1, 100); sc.add(new THREE.HemisphereLight(0xffffff, 0xb0b4c8, 2.4)); const dl = new THREE.DirectionalLight(0xffffff, 2); dl.position.set(4, 8, 7); sc.add(dl);
  for (const n of nombres) { const C = G.makeCar(G.part, { cfg: cfg(n), persist: false }); sc.add(C.car); for (const h of ['h', 't', 'r']) for (const sp of C.halo?.[h] || []) sp.visible = false; const bb = new THREE.Box3().setFromObject(C.body), m = bb.getCenter(new THREE.Vector3()), z = bb.getSize(new THREE.Vector3()).length(); cm.position.set(m.x + z * 1.25, m.y + z * .6, m.z + z * 1.75); cm.lookAt(m); r.render(sc, cm);
    const k = document.createElement('canvas'); k.width = k.height = S; const q = k.getContext('2d'), sil = document.createElement('canvas'); sil.width = sil.height = S; const u = sil.getContext('2d'); u.drawImage(c, 0, 0); u.globalCompositeOperation = 'source-in'; u.fillStyle = TINTA; u.fillRect(0, 0, S, S); for (let i = 0; i < 16; i++) q.drawImage(sil, Math.cos(i / 8 * Math.PI) * 5, Math.sin(i / 8 * Math.PI) * 5); q.drawImage(c, 0, 0); out.push(k); sc.remove(C.car); }
  r.dispose(); return out;
}
const trazo = (pts, l) => { g.lineCap = 'square'; for (const [w, c] of l) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); pts.forEach(p => { g.moveTo(...p[0]); p.slice(1).forEach(q => g.lineTo(...q)); }); g.stroke(); } };
export const aspa = s => trazo([[[-s, -s], [s, s]], [[s, -s], [-s, s]]], [[30, TINTA], [18, ROJO]]), visto = s => trazo([[[-s, 0], [-s * .25, s * .7], [s, -s * .7]]], [[34, TINTA], [20, VERDE]]);
// fila de casillas: l = [{ img, estado: 'espera' | 'activo' | 'caido' | 'gana', t: segundos desde que cambió }]
export function fila(l, y = 372, latido = 0) { const n = l.length, gap = 10, w = Math.min(142, (912 - gap * (n - 1)) / n), x0 = W / 2 - (n * w + (n - 1) * gap) / 2; l.forEach((o, i) => { const caido = o.estado === 'caido', gana = o.estado === 'gana', on = o.estado === 'activo' || o.foco, luz = (on || gana) && !caido;
  at(x0 + i * (w + gap) + w / 2, y, () => { R(-w / 2 + 6, -w / 2 + 6, w, w, gana ? VERDE : on ? ROJO : 'rgba(0,0,0,.35)'); R(-w / 2, -w / 2, w, w, TINTA); R(-w / 2 + 6, -w / 2 + 6, w - 12, w - 12, caido ? '#8d93a3' : luz ? PAPEL : '#cfe4ff'); g.imageSmoothingEnabled = true; g.globalAlpha = caido ? .85 : 1; g.drawImage(o.img, -w / 2 - 2, -w / 2 - 4, w + 4, w + 4); g.globalAlpha = 1; g.imageSmoothingEnabled = false;
    const k = lerp(2.6, 1, back((o.t ?? 9) / .19)); if (caido) { g.save(); g.scale(k, k); aspa(w * .3); g.restore(); } if (gana) { g.save(); g.translate(34, 36); g.scale(k, k); visto(w * .24); g.restore(); } }, { k: on ? 1.13 + .04 * latido : gana ? 1.16 : 1 }); }); }

export { enPantalla };
// junta el fotograma del juego con los rótulos del vídeo; zoom = golpe de cámara al compás
export function componer(video, n, t, src, B, golpe) {
  const z = 1 + (video.latido?.(n) ?? .022) * Math.exp(-(t % B) * 11); g.globalAlpha = 1; g.drawImage(src, W / 2 - W / 2 * z, H / 2 - H / 2 * z, W * z, H * z); revision.plano = n; revision.t = t; video.rotulos?.(n, t);
  if (t >= golpe) flash(.75 * Math.exp(-(t - golpe) * 16)); const d = video.destello?.(n) ?? (n === Object.keys(video.planos)[0] ? 0 : .4); flash(d * Math.exp(-t * (d > .6 ? 9 : 15))); return cv;
}
