// Drift Flip · EL ÁLBUM: cada foto del modo foto se guarda en este navegador (IndexedDB) y la caza recuerda qué has fotografiado.
// Tres cajones: 'fotos' (ficha y miniatura, lo que se lista), 'img' (el PNG entero, solo al abrirlo) y 'caza' (la pieza y su recorte: sigue ahí aunque borres la foto).
const DB = 'driftflip', TW = 400, TH = 250;
const done = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const end = tx => new Promise((ok, no) => { tx.oncomplete = () => ok(); tx.onabort = tx.onerror = () => no(tx.error || new Error('IndexedDB')); });
const blobOf = (cv, type, q) => new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error('toBlob')), type, q));
// recorte 8:5 del lienzo centrado en (x, y) (0..1) con ese alto (0..1)
function crop(src, x, y, h) {
  const c = document.createElement('canvas'); c.width = TW; c.height = TH;
  const H = Math.min(src.height * Math.min(1, h), src.width / 1.6), W = H * 1.6, k = (v, w, full) => Math.max(0, Math.min(full - w, v * full - w / 2));
  c.getContext('2d').drawImage(src, k(x, W, src.width), k(y, H, src.height), W, H, 0, 0, TW, TH); return blobOf(c, 'image/jpeg', .86);
}

export function createAlbum() {
  let db = null; const url = new Map(), hunted = new Set();
  const open = () => db ??= new Promise((ok, no) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('fotos', { keyPath: 'id' }); r.result.createObjectStore('img'); r.result.createObjectStore('caza', { keyPath: 'id' }); };
    r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); db = null; }; ok(r.result); }; r.onerror = () => no(r.error);
  }).catch(e => { db = null; throw e; });
  const read = async (st, f) => done(f((await open()).transaction(st).objectStore(st)));
  const drop = key => { if (url.has(key)) { URL.revokeObjectURL(url.get(key)); url.delete(key); } };
  const A = {
    hunted,   // ids ya cazados (para el visor, sin esperar a la base)
    async load() {   // lo más nuevo, primero
      const [fotos, caza] = await Promise.all([read('fotos', s => s.getAll()), read('caza', s => s.getAll())]);
      hunted.clear(); for (const c of caza) hunted.add(c.id);
      return { fotos: fotos.sort((a, b) => b.id - a.id), caza: new Map(caza.map(c => [c.id, c])) };
    },
    // cv: la foto ya montada · png: su archivo · hits: lo que sale (src/photo/caza.js). Devuelve las piezas nuevas
    async add(cv, png, { place, hits }) {
      const crops = await Promise.all([crop(cv, .5, .5, 1), ...hits.map(h => crop(cv, h.x, h.y, Math.max(.24, h.h * 1.5)))]);
      const d = await open(), tx = d.transaction(['fotos', 'img', 'caza'], 'readwrite'), F = tx.objectStore('fotos'), C = tx.objectStore('caza'), fin = end(tx); fin.catch(() => {});
      let id = Date.now(); while (await done(F.getKey(id)) !== undefined) id++;   // dos en el mismo instante
      const old = new Set(await done(C.getAllKeys())), fresh = [];
      F.add({ id, place, hits: hits.map(h => h.id), thumb: crops[0] }); tx.objectStore('img').add(png, id);
      hits.forEach((h, i) => { if (old.has(h.id)) return; fresh.push(h.id); C.add({ id: h.id, foto: id, thumb: crops[i + 1] }); });
      await fin; for (const h of [...old, ...fresh]) hunted.add(h);
      if (!/Firefox/.test(navigator.userAgent)) navigator.storage?.persist?.().catch(() => {});   // que el navegador no lo borre por falta de sitio (Firefox lo preguntaría)
      return fresh;
    },
    // copia de seguridad (src/share/backup.js): sacarlo todo y añadir lo que falte
    async dump() { const { fotos, caza } = await A.load(), out = []; for (const f of fotos) { const img = await A.image(f.id); if (img) out.push({ ...f, img }); } return { fotos: out, caza: [...caza.values()] }; },
    async restore({ fotos, caza }) {
      const d = await open(), own = async b => new Blob([await b.arrayBuffer()], { type: b.type });   // copia propia: el archivo elegido puede desaparecer
      const have = new Set(await read('fotos', s => s.getAllKeys())), got = new Set(await read('caza', s => s.getAllKeys()));
      for (const f of fotos) if (!have.has(f.id)) { const thumb = await own(f.thumb), img = await own(f.img), tx = d.transaction(['fotos', 'img'], 'readwrite'), fin = end(tx); tx.objectStore('fotos').put({ id: f.id, place: f.place, hits: f.hits, thumb }); tx.objectStore('img').put(img, f.id); await fin; }
      for (const c of caza) if (!got.has(c.id)) { const thumb = await own(c.thumb), tx = d.transaction('caza', 'readwrite'), fin = end(tx); tx.objectStore('caza').put({ id: c.id, foto: c.foto, thumb }); await fin; }
    },
    async forget() { const tx = (await open()).transaction('caza', 'readwrite'), fin = end(tx); tx.objectStore('caza').clear(); await fin; hunted.clear(); },   // la caza desde cero; las fotos se quedan
    image: id => read('img', s => s.get(id)),
    async del(id) { const tx = (await open()).transaction(['fotos', 'img'], 'readwrite'), fin = end(tx); tx.objectStore('fotos').delete(id); tx.objectStore('img').delete(id); await fin; drop('f' + id); },
    thumb(key, blob) { if (!url.has(key)) url.set(key, URL.createObjectURL(blob)); return url.get(key); },
    file: (blob, id) => new File([blob], 'driftflip-' + new Date(id).toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.png', { type: 'image/png' }),
    // descargar; en el móvil, la hoja de compartir (así llega al carrete)
    async send(file) {
      if (document.body.classList.contains('touch') && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
      const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    },
  };
  A.load().catch(() => {});
  return A;
}
