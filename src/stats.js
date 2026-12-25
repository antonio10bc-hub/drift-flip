// Historial del piloto: lo que suma para siempre en este navegador (sección PILOTO del menú, src/menu/menu.js).
// Se guarda lo pendiente sobre lo que ya hay escrito, así dos pestañas abiertas no se pisan.
const KEY = 'driftflip.piloto', SUM = ['pts', 'm', 'seg', 'eur', 'combos', 'carreras', 'victorias', 'duelos', 'retos'], TOP = ['mult', 'kmh'];
const read = () => { try { const o = JSON.parse(localStorage.getItem(KEY)); return o && typeof o === 'object' ? o : {}; } catch { return {}; } };
const num = v => (Number.isFinite(+v) && +v > 0 ? +v : 0);

export function createStats() {
  let base = read(), t = 0, seen = 0; const add = {}, top = {};
  const S = {
    add(k, n = 1) { if (n > 0 && Number.isFinite(n)) add[k] = (add[k] || 0) + n; },
    max(k, v) { if (v > (top[k] || 0)) top[k] = v; },
    get(k) { return TOP.includes(k) ? Math.max(num(base[k]), top[k] || 0) : num(base[k]) + (add[k] || 0); },
    get name() { return typeof base.name === 'string' ? base.name : ''; },
    set name(v) { base = { ...read(), name: String(v).slice(0, 12) }; write(base); },
    // marcador de la partida: solo cuenta lo que sube (live = false: conduce el piloto automático)
    score(v, live = true) { if (live && v > seen) S.add('pts', v - seen); seen = v; },
    drive(speed, dt) { S.add('seg', dt); if (speed > 1) S.add('m', speed * dt); if ((t += dt) > 10) S.save(); },
    save() {
      t = 0; const o = read();
      for (const k of SUM) { o[k] = Math.round((num(o[k]) + (add[k] || 0)) * 10) / 10; add[k] = 0; }
      for (const k of TOP) o[k] = Math.max(num(o[k]), top[k] || 0);
      base = o; write(o);
    },
  };
  addEventListener('pagehide', S.save); document.addEventListener('visibilitychange', () => { if (document.hidden) S.save(); });
  return S;
}
function write(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch {} }
