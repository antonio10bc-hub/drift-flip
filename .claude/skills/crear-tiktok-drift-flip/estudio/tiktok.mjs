#!/usr/bin/env node
// Estudio de TikTok de Drift Flip. Uso: node .claude/skills/crear-tiktok-drift-flip/estudio/tiktok.mjs <orden>
const AYUDA = `
  novedades               qué ha cambiado en el juego desde el último TikTok (commits, contenido nuevo y sin publicar)
  inventario [filtro]     todo el contenido del juego con nombre: vehículos, circuitos, luces, sonidos, canciones…
  revisar                 ¿sigue encajando el estudio con el juego? (contrato de nombres, imagen y sonido)
  musica [pista…]         duración, tempo y energía de las canciones
  explora [mapa…]         rectas despejadas de cada circuito, con foto (sin mapa: todos)
  nuevo <slug>            crea video-tiktok/<slug>/ con la plantilla
  hoja <slug> [plano[:t,t]…]   hoja de contactos con rótulos + avisos de lectura y zonas tapadas
  montar <slug> [--solo a,b] [--mudo | --solo-sonido]   fotogramas + sonido + mezcla + MP4 + revisión del MP4
  registrar <slug>        guarda el inventario actual y el commit, para que «novedades» compare con este vídeo
  limpiar                 borra la carpeta temporal del estudio`;
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join, relative } from 'node:path';
import { cpus } from 'node:os';
import { spawnSync } from 'node:child_process';
import { SKILL, AQUI, RAIZ, TMP, SALIDA, git, morir, preparar, abrir, carpetaVideo, mac } from './base.mjs';
const [, , orden, ...args] = process.argv, sueltos = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--solo'), opt = k => { const i = args.indexOf('--' + k); return i < 0 ? null : args[i + 1]; };
const HILOS = Math.max(2, Math.min(6, Math.floor(cpus().length / 2)));   // Chrome a la vez para dibujar; el sonido va a 3, que a tiempo real da tirones
const HIST = join(SKILL, 'historial.json'), INV = join(SKILL, 'inventario.json'), leer = (f, d) => existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : d;
const J = JSON.stringify, corto = f => relative(RAIZ, f);
async function pagina(fn, { video, tmp } = {}) { const { dir } = preparar(); mkdirSync(TMP, { recursive: true }); tmp ||= TMP; const b = await abrir({ dir, video, tmp }); try { return await fn(b, dir); } finally { await b.cerrar(); } }
const inventario = () => pagina(async (b, dir) => ({ ...await b.ev(`import('/motor/juego.js').then(J => J.inventario())`), canciones: readdirSync(join(dir, 'src/music')).map(f => f.replace(/\.\w+$/, '')) }));
const temporal = slug => { const d = join(TMP, 'video-' + slug); mkdirSync(d, { recursive: true }); return d; };
const lineas = b => b.ev(`(async () => { window.D = await import('/motor/director.js'); return D.TL; })()`);

const ORDENES = {
  async novedades() {
    const h = leer(HIST, { videos: [] }), ult = [...h.videos].reverse().find(v => v.commit); let desde = ult?.commit;
    if (desde && spawnSync('git', ['-C', RAIZ, 'cat-file', '-e', desde + '^{commit}']).status) { console.log(`(el commit ${desde} ya no existe: comparo con los últimos 15)`); desde = null; }
    const rango = desde ? [desde + '..HEAD'] : ['-15'];
    console.log(`# Último TikTok: ${ult ? `${ult.slug} (${ult.fecha}, ${ult.commit})` : 'ninguno registrado'}\n`);
    console.log('# Commits desde entonces\n' + (git('log', '--date=short', '--format=— %h %ad  %B', ...rango).replace(/^(Co-Authored-By|Claude-Session):.*\n?/gm, '').replace(/\n{2,}/g, '\n') || '(ninguno)') + '\n');
    if (desde) console.log('# Ficheros\n' + (git('diff', '--stat=100', '--compact-summary', desde + '..HEAD', '--', 'src', 'index.html', 'README.md', 'DISENO.md') || '(sin cambios)') + '\n');
    const a = leer(INV, null)?.listas, n = await inventario();
    if (a) { console.log('# Contenido nuevo o retirado'); let hay = 0; for (const k of new Set([...Object.keys(a), ...Object.keys(n)])) { const mas = (n[k] || []).filter(x => !(a[k] || []).includes(x)), menos = (a[k] || []).filter(x => !(n[k] || []).includes(x)); if (mas.length || menos.length) { hay = 1; console.log(`  ${k}: ${mas.length ? '+ ' + mas.join(', ') : ''} ${menos.length ? '− ' + menos.join(', ') : ''}`); } } if (!hay) console.log('  (nada)'); }
    const st = git('status', '--porcelain', '--', 'src', 'index.html'); if (st) console.log('\n# OJO: en el proyecto hay cambios sin commit. No están publicados y el estudio no los usa:\n' + st);
    const rem = spawnSync('git', ['-C', RAIZ, 'rev-list', '--count', 'origin/main..HEAD'], { encoding: 'utf8' }).stdout.trim(); if (+rem) console.log(`\n# OJO: ${rem} commits sin subir: aún no los puede jugar nadie.`);
  },
  async inventario() { const n = await inventario(), f = (sueltos[0] || '').toLowerCase(); for (const [k, l] of Object.entries(n)) if (!f || k.toLowerCase().includes(f) || l.some(x => x.toLowerCase().includes(f))) console.log(`\n${k} (${l.length})\n  ${l.join(' · ')}`); },
  async revisar() {
    const { h } = preparar(); let mal = 0; await pagina(async b => {
      const f = await b.ev(`import('/motor/juego.js').then(J => J.falta())`); for (const x of f) { if (x.imprescindible) mal = 1; console.log(`${x.imprescindible ? '✗' : '·'} no encuentro «${x.nombre}» (${x.para})`); }
      for (const d of await b.ev(`import('/motor/juego.js').then(J => J.dudosos())`)) { mal = 1; console.log('✗ ' + d); }
      if (mal) return; const r = await b.ev(`(async () => { const J = await import('/motor/juego.js'), G = J.default, id = Object.keys(G.TRACK)[0]; await J.entrar(id); J.reiniciar(1); J.load(G.FACTORY[0].cfg);
        for (let i = 0; i < 30; i++) { J.antes(1/60); const p = J.P(40 + i * .4); J.pose(J.HERO, { ...p, yaw: p.h, v: 24 }); J.orbit(p, p.h, .5, 7, 2.4, 60); J.FX.smoke(J.HERO, 2); J.despues(1/60); } J.salida(); const c = J.dibujar(), k = document.createElement('canvas'); k.width = 270; k.height = 480; const g = k.getContext('2d'); g.drawImage(c, 0, 0, 270, 480); const d = g.getImageData(0, 0, 270, 480).data, s = new Set(); for (let i = 0; i < d.length; i += 40) s.add(d[i] >> 4 << 8 | d[i+1] >> 4 << 4 | d[i+2] >> 4);
        await fetch('/guardar/revision.jpg', { method: 'POST', body: await new Promise(r => k.toBlob(r, 'image/jpeg', .9)) });
        const A = G.AU; A.init(); await A._ready?.(); const t = A._tap?.(); return { id, colores: s.size, sonido: !!t?.context, sfx: Object.keys(A.SFX || {}).length }; })()`);
      if (r.colores < 40) { mal = 1; console.log('✗ el fotograma sale casi liso'); } if (!r.sonido || !r.sfx) { mal = 1; console.log('✗ no puedo capturar el sonido (AU._tap / AU.SFX)'); } console.log(`circuito ${r.id}: ${r.colores} colores, ${r.sfx} sonidos · foto: ${join(TMP, 'revision.jpg')}`);
    }); console.log(mal ? `✗ el estudio no encaja con el juego (${h}): arregla estudio/motor/juego.js` : `✓ el estudio encaja con el juego (${h})`); process.exitCode = mal;
  },
  async musica() { const { dir } = preparar(), l = sueltos.length ? sueltos : readdirSync(join(dir, 'src/music')).map(f => basename(f, '.mp3')); await pagina(async b => { for (const p of l) { const r = await b.ev(`import('/motor/sonido.js').then(A => A.analizar(${J(p)}))`); console.log(`${p.padEnd(12)} ${r.dur} s · ${r.bpm} bpm · primer golpe ${r.primer} s · energía cada 5 s: ${r.energia5s}`); } }, { video: join(AQUI, 'plantilla') }); },
  async explora() {
    const ids = sueltos.length ? sueltos : await pagina(b => b.ev(`import('/motor/juego.js').then(J => Object.keys(J.default.TRACK))`));
    const uno = async id => { const r = await pagina(b => b.ev(`(async () => { const J = await import('/motor/juego.js'), G = J.default; await J.entrar(${J(id)}); const T = G.RACE.T, N = T.N, c = [], L = 170, dh = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
      for (let i = 0; i < N; i += 5) { let m = 0, y0 = 1e9, y1 = -1e9, gap = 0; for (let j = 0; j < L; j += 5) { const p = T.CL[(i + j) % N]; m = Math.max(m, dh(p.h, T.CL[i].h)); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); gap |= !!p.gap; } if (!gap) c.push([m * 30 + y1 - y0, i]); } c.sort((a, b) => a[0] - b[0]); const pk = []; for (const q of c) { if (pk.every(p => Math.abs(p[1] - q[1]) > 120)) pk.push(q); if (pk.length === 3) break; }
      const k = document.createElement('canvas'); k.width = 1080; k.height = 640; const g = k.getContext('2d'); J.reiniciar(1); J.load(G.FACTORY[0].cfg); pk.forEach((q, i) => { J.antes(1/60); const p = J.P(q[1] + 30); J.pose(J.HERO, { ...p, yaw: p.h }); J.view(q[1] + 18, 0, 3.4, q[1] + 70, 0, 5, 62); J.despues(1/60); J.salida(); g.drawImage(J.dibujar(), i * 360, 0, 360, 640); g.fillStyle = '#0f0'; g.font = '22px sans-serif'; g.fillText(${J(id)} + ' s=' + q[1], i * 360 + 8, 26); });
      await fetch('/guardar/explora-${id}.jpg', { method: 'POST', body: await new Promise(r => k.toBlob(r, 'image/jpeg', .86)) }); return N + ' m · rectas en s = ' + pk.map(p => p[1] + ' (desvío ' + p[0].toFixed(1) + ')').join(', '); })()`)).catch(e => 'ERROR ' + e.message.slice(0, 200)); console.log(`${id}: ${r} · ${join(TMP, 'explora-' + id + '.jpg')}`); };
    for (let i = 0; i < ids.length; i += 3) await Promise.all(ids.slice(i, i + 3).map(uno));
  },
  nuevo() { const s = sueltos[0]; if (!/^[a-z0-9-]+$/.test(s || '')) morir('uso: nuevo <slug-en-minusculas-con-guiones>'); const d = join(SALIDA, s); if (existsSync(d)) morir(corto(d) + ' ya existe'); mkdirSync(SALIDA, { recursive: true }); if (!existsSync(join(SALIDA, '.gitignore'))) writeFileSync(join(SALIDA, '.gitignore'), '*\n'); cpSync(join(AQUI, 'plantilla'), d, { recursive: true }); console.log('creado ' + corto(join(d, 'video.js'))); },
  async hoja() {
    const slug = sueltos[0] || morir('uso: hoja <slug> [plano[:t,t]…]'), video = carpetaVideo(slug), tmp = temporal(slug), ped = sueltos.slice(1).map(s => { const [n, t] = s.split(':'); return [n, t ? t.split(',').map(Number) : null]; });
    await pagina(async b => { const TL = await lineas(b); for (const [n] of ped) if (!TL.some(g => g.n === n)) morir(`no hay plano «${n}»: ${TL.map(g => g.n).join(', ')}`);
      const jobs = (ped.length ? ped : TL.map(g => [g.n, null])).map(([n, t]) => [n, t || (N => (ped.length ? [0, .14, .28, .42, .56, .7, .84, .97] : [0, .3, .6, .95]).map(k => k * N / 60))(TL.find(g => g.n === n).N)]);
      const r = await b.ev(`(async () => { await D.setup(); const O = await import('/motor/rotulos.js'), B = 60 / D.video.musica.bpm; await O.preparar(); await D.video.prepararRotulos?.(); O.revision.on = true; const jobs = ${J(jobs)}, tot = jobs.reduce((a, j) => a + j[1].length, 0), C = Math.min(8, tot), w = 270, h = 480, cv = document.createElement('canvas'); cv.width = C * w; cv.height = Math.ceil(tot / C) * h; const g = cv.getContext('2d'); let k = 0;
        for (const [n, ts] of jobs) { const N = D.begin(n), hit = new Set(ts.map(t => Math.min(N - 1, Math.round(t * 60)))); for (let i = 0; i < N; i++) { D.tick(i / 60); const c = O.componer(D.video, n, i / 60, D.draw(), B, D.golpe1(n)); if (hit.has(i)) { g.drawImage(c, (k % C) * w, (k / C | 0) * h, w, h); g.fillStyle = '#0f0'; g.font = '15px sans-serif'; g.fillText(n + ' ' + (i / 60).toFixed(2), (k % C) * w + 5, (k / C | 0) * h + 15); k++; } } }
        await fetch('/guardar/hoja.jpg', { method: 'POST', body: await new Promise(r => cv.toBlob(r, 'image/jpeg', .88)) }); const A = await import('/motor/sonido.js'); return { avisos: O.avisos().concat(A.malos()), dur: D.TOTAL / 60 }; })()`);
      console.log(`${r.dur.toFixed(1)} s en ${TL.length} planos · ${join(tmp, 'hoja.jpg')}`); r.avisos.forEach(a => console.log('⚠ ' + a)); if (!r.avisos.length) console.log('✓ rótulos legibles y fuera de las zonas tapadas'); }, { video, tmp });
  },
  async montar() {
    const slug = sueltos[0] || morir('uso: montar <slug>'), video = carpetaVideo(slug), tmp = temporal(slug), solo = opt('solo')?.split(','), o = { video, tmp }, t0 = Date.now(), seg = () => ((Date.now() - t0) / 1000).toFixed(0) + ' s';
    const enc = mac('montar'), cua = mac('cuadros'), TL = await pagina(lineas, o), lista = solo ? TL.filter(g => solo.includes(g.n)) : TL; if (!lista.length) morir('no hay planos: ' + TL.map(g => g.n)); const total = TL.at(-1).f0 + TL.at(-1).N;
    const reparte = k => { const r = Array.from({ length: Math.min(k, lista.length) }, () => ({ N: 0, l: [] })); for (const g of [...lista].sort((a, b) => b.N - a.N)) { const m = r.reduce((a, b) => a.N <= b.N ? a : b); m.N += g.N; m.l.push(g.n); } return r.map(x => x.l); };
    const png = join(tmp, 'f'); const mudo = args.includes('--mudo'), ciego = args.includes('--solo-sonido'); if (!solo && !ciego) rmSync(png, { recursive: true, force: true }); mkdirSync(png, { recursive: true });
    if (!ciego) await Promise.all(reparte(HILOS).map(l => pagina(b => b.ev(`(async () => { const D = await import('/motor/director.js'); await D.setup(); const O = await import('/motor/rotulos.js'), B = 60 / D.video.musica.bpm; await O.preparar(); await D.video.prepararRotulos?.();
      for (const g of D.TL.filter(g => ${J(l)}.includes(g.n))) { D.begin(g.n); for (let i = 0; i < g.N; i++) { D.tick(i / 60); O.componer(D.video, g.n, i / 60, D.draw(), B, D.golpe1(g.n)); const bl = await new Promise(r => O.lienzo.toBlob(r, 'image/jpeg', .96)), q = await fetch('/guardar/f/' + String(g.f0 + i).padStart(5, '0') + '.jpg', { method: 'POST', body: bl }); if (!q.ok) throw new Error('no pude guardar un fotograma'); } } })()`), o)));
    console.log(`fotogramas: ${total} (${seg()})`);
    if (!mudo) {   // --mudo: solo cambió la imagen, se reutiliza el sonido; --solo-sonido: al revés
      const cap = l => pagina(b => b.ev(`import('/motor/sonido.js').then(async A => { await D0(); return A.capturar(${J(l)}); async function D0() { await (await import('/motor/director.js')).setup(); } })`), o);
      const rs = await Promise.all(reparte(3).map(cap)), rep = rs.flatMap(r => r.fallidos), tomas = rs.flatMap(r => r.tomas); for (const n of rep) { const r = await cap([n]); if (r.fallidos.length) morir(`sin toma de sonido limpia en «${n}»: el ordenador va cargado; repite con --solo ${n}`); tomas.push(...r.tomas); } console.log(`sonido grabado; tirones del ordenador recortados por plano: ${tomas.join(', ')} (${seg()})`);
    }
    const fin = join(tmp, 'final.mp4'); let niv; await pagina(async b => { await b.ev(`(async () => { window.__VID = true; window.A = await import('/motor/sonido.js'); await A.mezclar(); })()`);
      const e = spawnSync(enc, [png, join(tmp, 'mezcla.wav'), fin, String(total)], { encoding: 'utf8' }); if (e.status || !e.stdout.includes('estado 2')) throw new Error('montaje: ' + e.stdout + e.stderr); niv = await b.ev(`A.nivelesDe('/tmp/final.mp4')`); }, o);
    const ts = Array.from({ length: 28 }, (_, i) => (i * (total / 60 - .05) / 27).toFixed(3)), c = spawnSync(cua, [fin, join(tmp, 'final.jpg'), ts.join(','), '270', '7'], { encoding: 'utf8' }); if (c.status) morir('no puedo leer el MP4: ' + c.stderr);
    const d = JSON.parse(c.stdout), mal = [];
    if (d.ancho !== 1080 || d.alto !== 1920 || Math.round(d.fps) !== 60) mal.push('formato ' + c.stdout.trim()); if (Math.abs(d.duracion - total / 60) > .05) mal.push('duración ' + d.duracion); if (!d.audio) mal.push('sin audio'); for (const n of niv) { if (n.pico > .995) mal.push('satura en ' + n.plano); if (n.rms < -40) mal.push('casi mudo en ' + n.plano); }
    console.log('volumen por plano: ' + niv.map(n => `${n.plano} ${n.rms} dB`).join(', ')); if (mal.length) morir(mal.join(' · '));
    mkdirSync(SALIDA, { recursive: true }); const dest = video.startsWith(SALIDA) ? join(SALIDA, slug + '.mp4') : join(tmp, slug + '.mp4');   // un ejemplo de la skill no pisa un vídeo ya entregado
     copyFileSync(fin, dest); writeFileSync(join(tmp, 'commit'), preparar().h); console.log(`✓ ${corto(dest)} · ${d.duracion.toFixed(1)} s · 1080×1920 · 60 fps · con sonido (${seg()})\n  mira los cuadros del MP4 antes de entregarlo: ${join(tmp, 'final.jpg')}`);
  },
  async registrar() { const s = sueltos[0] || morir('uso: registrar <slug>'), h = leer(HIST, { videos: [] }); let v = h.videos.find(v => v.slug === s); if (!v) h.videos.push(v = { slug: s, titulo: '', formato: '', gancho: '', giro: '', vehiculos: [], mapa: '', musica: '', texto: '', publicado: null, resultados: null, aprendido: '' }); v.fecha = new Date().toLocaleDateString('sv'); const c = join(TMP, 'video-' + s, 'commit'); v.commit = existsSync(c) ? readFileSync(c, 'utf8') : git('rev-parse', '--short=12', 'HEAD');   // el juego con el que se montó, aunque luego haya commits nuevos
     writeFileSync(HIST, J(h, null, 2) + '\n'); writeFileSync(INV, J({ listas: await inventario() }, null, 1) + '\n'); const vac = Object.keys(v).filter(k => v[k] === '' || (Array.isArray(v[k]) && !v[k].length)); console.log(`registrado ${s} (${v.commit}).` + (vac.length ? ` Completa en historial.json: ${vac.join(', ')}` : '')); },
  limpiar() { if (existsSync(TMP)) rmSync(TMP, { recursive: true, force: true }); console.log('borrado ' + TMP); },
};
if (!ORDENES[orden]) { console.log('Estudio de TikTok de Drift Flip' + AYUDA); process.exit(orden ? 1 : 0); }
try { await ORDENES[orden](); } catch (e) { console.error('✗ ' + e.message); process.exitCode = 1; }
process.exit();
