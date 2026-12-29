// Drift Flip · Copia de seguridad: un solo archivo con todo lo guardado en este navegador, fotos incluidas.
// Forma: «DFLIP1\n», largo de la cabecera (10 cifras) y «\n», cabecera JSON { v, at, ls, fotos, caza } y las imágenes seguidas (la cabecera dice dónde empieza cada una).
const MAGIC = 'DFLIP1\n', OK = /^driftflip\.[\w.]{1,40}$/, SKIP = 'driftflip.hitos';   // los hitos de medición son de cada navegador
const json = k => { try { return JSON.parse(k); } catch { return null; } };
export async function makeBackup(album) {
  const ls = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (OK.test(k) && k !== SKIP) ls[k] = localStorage.getItem(k); }
  const parts = []; let at = 0; const put = b => { parts.push(b); const r = [at, b.size, b.type]; at += b.size; return r; };
  const D = await album.dump().catch(() => ({ fotos: [], caza: [] }));   // sin álbum en este navegador: al menos la partida
  const head = new TextEncoder().encode(JSON.stringify({ v: 1, at: Date.now(), ls, fotos: D.fotos.map(f => ({ id: f.id, place: f.place, hits: f.hits, thumb: put(f.thumb), img: put(f.img) })), caza: D.caza.map(c => ({ id: c.id, foto: c.foto, thumb: put(c.thumb) })) }));
  return new File([MAGIC, String(head.length).padStart(10, '0'), '\n', head, ...parts], 'driftflip-partida-' + new Date().toISOString().slice(0, 10) + '.driftflip', { type: 'application/octet-stream' });
}
export async function readBackup(file) {   // comprueba el archivo entero antes de tocar nada
  const a = await file.slice(0, 18).text(), n = +a.slice(7, 17); if (!a.startsWith(MAGIC) || !(n > 0 && n < 5e7)) throw new Error('formato');
  const H = JSON.parse(await file.slice(18, 18 + n).text()), base = 18 + n, size = file.size - base;
  if (H.v !== 1 || !H.ls || typeof H.ls !== 'object' || !Array.isArray(H.fotos) || !Array.isArray(H.caza)) throw new Error('formato');
  const ls = Object.entries(H.ls).filter(([k, v]) => OK.test(k) && k !== SKIP && typeof v === 'string');
  const blob = r => { if (!Array.isArray(r) || !(r[0] >= 0 && r[1] > 0 && r[0] + r[1] <= size)) throw new Error('imagen'); return file.slice(base + r[0], base + r[0] + r[1], /^image\/(png|jpeg|webp)$/.test(r[2]) ? r[2] : 'image/png'); };
  const id = v => { if (!Number.isSafeInteger(v) || v <= 0) throw new Error('foto'); return v; }, txt = s => String(s ?? '').replace(/[<>&"]/g, '').slice(0, 60);
  const fotos = H.fotos.map(f => ({ id: id(f.id), place: txt(f.place), hits: (Array.isArray(f.hits) ? f.hits : []).map(txt), thumb: blob(f.thumb), img: blob(f.img) })), caza = H.caza.map(c => ({ id: txt(c.id), foto: +c.foto || 0, thumb: blob(c.thumb) }));
  const g = k => json(H.ls['driftflip.' + k]);
  return { at: +H.at || 0, ls, fotos, caza, pts: +g('piloto')?.pts || 0, cars: Array.isArray(g('presets')) ? g('presets').length : 0, name: g('piloto')?.name };
}
// La partida se sustituye entera; las fotos solo se añaden. Después hay que recargar, y hasta entonces nadie más escribe (el juego guarda al salir y pisaría lo recién puesto)
export async function applyBackup(B, album) {
  if (B.fotos.length || B.caza.length) await album.restore(B);
  const old = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (OK.test(k) && k !== SKIP) old[k] = localStorage.getItem(k); }
  const swap = o => { for (const k of Object.keys(localStorage)) if (OK.test(k) && k !== SKIP) localStorage.removeItem(k); for (const [k, v] of o) localStorage.setItem(k, v); };
  const RK = 'driftflip.ranking', ls = old[RK] && !B.ls.some(([k]) => k === RK) ? [...B.ls, [RK, old[RK]]] : B.ls;   // la copia es de antes de entrar en el ranking: tu puesto sigue siendo tuyo
  try { swap(ls); } catch (e) { swap(Object.entries(old)); throw e; }   // no cabe: se queda como estaba
  Storage.prototype.setItem = () => {}; location.reload();
}
// Borrar el progreso (AJUSTES): todo menos los gustos de quien juega y sus fotos. Al recargar empieza por la primera partida (src/start/primera.js)
const KEEP = new Set([SKIP, ...['ajustes', 'sonido', 'look', 'lookName', 'creador', 'ranking'].map(k => 'driftflip.' + k)]);
export async function resetProgress(album) {
  await album.forget().catch(() => {});   // sin álbum en este navegador no hay caza que borrar
  for (const k of Object.keys(localStorage)) if (OK.test(k) && !KEEP.has(k)) localStorage.removeItem(k);
  Storage.prototype.setItem = () => {};   // el juego guarda al salir y lo volvería a escribir
  const u = new URL(location.href); if (u.searchParams.has('primera')) { u.searchParams.delete('primera'); location.replace(u); } else location.reload();
}
