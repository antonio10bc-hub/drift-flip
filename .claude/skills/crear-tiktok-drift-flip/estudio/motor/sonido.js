// 1) capturar: pasada en tiempo real con el motor de sonido del juego   2) mezclar: música del juego + golpes + efectos sintetizados
import G, { THREE, FPS } from './juego.js';
import * as D from './director.js';
const { video, TL } = D, AU = G.AU, B = 60 / video.musica.bpm, SR = 48000; export const LEN = D.TOTAL / FPS;
const t0de = Object.fromEntries(TL.map(o => [o.n, o.f0 / FPS]));
// eventos de un plano: [segundo, 'sonido', ...args] · con '@' delante suena en el sitio al que mira la cámara
const cp = () => { const c = G.camera, d = new THREE.Vector3(); c.getWorldDirection(d); return [c.position.x + d.x * 7, c.position.y + d.y * 7, c.position.z + d.z * 7]; };
export const malos = () => Object.entries(video.sonidos || {}).flatMap(([n, l]) => l.filter(e => !(e[1].replace('@', '') in (AU.SFX || {}))).map(e => `${n}: no existe el sonido «${e[1]}»`));
export async function capturar(nombres) {
  const TS = TL.filter(g => nombres.includes(g.n)); for (const g of TS) { D.begin(g.n); for (let i = 0; i < g.N; i++) { D.tick(i / FPS); if (i % 40 === 0) await new Promise(r => setTimeout(r, 0)); } }   // en frío da tirones: se ensaya antes
  AU.init(); await AU._ready?.(); AU.setMuted?.(false); AU.setVol({ gen: 1, mus: 0, amb: .35, eng: 1, sfx: 1 });
  const tap = AU._tap(), ac = tap.context; await ac.resume();
  const url = URL.createObjectURL(new Blob([`registerProcessor('rec',class extends AudioWorkletProcessor{process(i){const a=i[0];if(a.length)this.port.postMessage([currentFrame,a[0].slice(),(a[1]||a[0]).slice()]);return true}})`], { type: 'application/javascript' }));
  await ac.audioWorklet.addModule(url); const rec = new AudioWorkletNode(ac, 'rec', { channelCount: 2, channelCountMode: 'explicit' }), bl = []; rec.port.onmessage = e => bl.push(e.data); tap.connect(rec); const z = ac.createGain(); z.gain.value = 0; rec.connect(z).connect(ac.destination);
  // el juego lanza al azar sonidos de ambiente (una sirena de barco puede caer en mitad del silencio): aquí no, salvo ambiente: true
  const upd = AU.update; if (!video.ambiente && upd) AU.update = function (dt, c, env, t) { return upd.call(this, dt, c, { ...env, ambId: 'estudio' }, t); };
  G.RACE.cd = 0; G.RACE.on = true; await new Promise(r => setTimeout(r, 400)); const marcas = {}, tomas = [], fallidos = [];
  // Si el ordenador da un tirón, la escena espera y ese trozo de grabación se recorta después (con fundido): la toma sale limpia sin repetirla.
  for (const seg of TS) { const n = seg.n, fin = D.golpe1(n), gas = video.gas || ((_, t) => t <= fin); let mejor = null;
    for (let tr = 0; tr < 3 && !(mejor?.perdido <= .25); tr++) { AU.reset?.(); D.begin(n); const ev = (video.sonidos?.[n] || []).slice().sort((x, y) => x[0] - y[0]), cortes = []; let perdido = 0; await new Promise(r => setTimeout(r, 120)); let t0 = ac.currentTime + .02; const marca = Math.round(t0 * ac.sampleRate);
      for (let i = 0; i < seg.N; i++) { const t = i / FPS; while (ac.currentTime < t0 + t) await new Promise(r => setTimeout(r, 1));   // sin crear objetos en la espera: la basura congelaba la página más de 1 s
       
        const tarde = ac.currentTime - t0 - t; if (tarde > .03) { cortes.push([Math.round(t * ac.sampleRate), Math.round(tarde * ac.sampleRate)]); perdido += tarde; t0 += tarde; }
        D.tick(t); const g = gas(n, t); G.K.KeyW = g; if (!g) { G.S.vx *= .1; G.S.vz *= .1; G.S.boost = 0; }
        while (ev.length && ev[0][0] <= t + 1e-6) { const [, s, ...a] = ev.shift(); s[0] === '@' ? AU.sfx(s.slice(1), ...cp(), ...a) : AU.sfx(s, ...a); } G.audioFrame(1 / FPS); }
      if (!mejor || perdido < mejor.perdido) mejor = { marca, cortes, perdido }; await new Promise(r => setTimeout(r, 40)); }
    if (mejor.perdido > 1) fallidos.push(n); else { marcas[n] = mejor; tomas.push(n + (mejor.cortes.length ? ` ${mejor.cortes.length} (${Math.round(mejor.perdido * 1000)} ms)` : ' 0')); } }
  await new Promise(r => setTimeout(r, 300)); const sr = ac.sampleRate, X = Math.round(sr * .008);
  for (const g of TS) { const m = marcas[g.n]; if (!m) continue; const n = Math.round(g.N / FPS * sr), largo = n + X + m.cortes.reduce((a, c) => a + c[1], 0), cr = [new Float32Array(largo), new Float32Array(largo)], b = new AudioBuffer({ length: n, sampleRate: sr, numberOfChannels: 2 });
    for (const [f, ...lr] of bl) { const q = f - m.marca; if (q + lr[0].length <= 0 || q >= largo) continue; lr.forEach((d, c) => { for (let i = Math.max(0, -q); i < d.length && q + i < largo; i++) cr[c][q + i] = d[i]; }); }
    for (let c = 0; c < 2; c++) { const o = new Float32Array(n); let k = 0, salto = 0, prev = 0, ini = -1e9; for (let j = 0; j < n; j++) { while (k < m.cortes.length && m.cortes[k][0] <= j) { prev = salto; salto += m.cortes[k][1]; ini = m.cortes[k][0]; k++; } const u = (j - ini) / X, v = cr[c][j + salto]; o[j] = (u < 1 ? cr[c][j + prev] * (1 - u) + v * u : v) * Math.min(1, j / 200, (n - j) / 200); } b.copyToChannel(o, c); }
    await fetch('/guardar/fx-' + g.n + '.wav', { method: 'POST', body: wav(b) }); }
  return { tomas, fallidos };
}
export async function mezclar() {
  const N = Math.round(LEN * SR), oc = new OfflineAudioContext(2, N, SR), dec = async u => { const r = await fetch(u); if (!r.ok) throw new Error('falta ' + u); return oc.decodeAudioData(await r.arrayBuffer()); }, m = video.musica, M = await dec('/musica/' + m.pista + '.mp3');
  const g = (v, to) => { const n = oc.createGain(); n.gain.value = v; n.connect(to); return n; };
  const lim = oc.createDynamicsCompressor(); lim.threshold.value = -5; lim.knee.value = 3; lim.ratio.value = 16; lim.attack.value = .002; lim.release.value = .12; lim.connect(oc.destination);
  const vol = m.vol ?? .8, mus = g(vol, lim), agacha = g(1, mus);
  const suena = (t, dur) => { const s = oc.createBufferSource(); s.buffer = M; s.loop = true; s.loopEnd = M.duration; s.connect(agacha); s.start(t, m.desde ?? 0, dur); return s; };
  // silencio: la música frena al empezar un plano y vuelve de golpe en otro (el recurso del «¿…?» antes del giro)
  if (m.silencio) { const [a, b] = m.silencio.map(n => t0de[n]), s = suena(0, a + .8); s.playbackRate.setValueAtTime(1, a - .05); s.playbackRate.linearRampToValueAtTime(.05, a + .6); mus.gain.setValueAtTime(vol, a + .3); mus.gain.linearRampToValueAtTime(0, a + .62); mus.gain.setValueAtTime(vol * 1.18, b - .004); suena(b, LEN); } else suena(0, LEN);
  const vf = m.silencio ? vol * 1.18 : vol; mus.gain.setValueAtTime(vf, LEN - .25); mus.gain.linearRampToValueAtTime(vf * .55, LEN - .005);
  const barrido = (t, f0, f1, d, v, type = 'sine') => { const o = oc.createOscillator(), a = g(0, lim); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + .015); a.gain.setValueAtTime(v, t + d * .7); a.gain.linearRampToValueAtTime(0, t + d); o.connect(a); o.start(t); o.stop(t + d + .02); return o; };
  const golpe = (t, v = .8) => { const o = oc.createOscillator(), a = g(0, lim); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(34, t + .3); a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(.001, t + .45); o.connect(a); o.start(t); o.stop(t + .5); };
  const muelle = (t, f, d, v) => { const o = barrido(t, f, f * 2.1, d, v, 'triangle'), l = oc.createOscillator(), q = oc.createGain(); l.frequency.setValueAtTime(24, t); l.frequency.linearRampToValueAtTime(9, t + d); q.gain.setValueAtTime(f * .55, t); q.gain.linearRampToValueAtTime(f * .1, t + d); l.connect(q).connect(o.frequency); l.start(t); l.stop(t + d); };
  const cuac = (t, f, d, v) => { const o = oc.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 1.25, t); o.frequency.exponentialRampToValueAtTime(f * .8, t + d); for (const [ff, q, k] of [[f * 4.4, 5, 1], [f * 8, 6, .6]]) { const b = oc.createBiquadFilter(), a = g(0, lim); b.type = 'bandpass'; b.frequency.setValueAtTime(ff * .7, t); b.frequency.linearRampToValueAtTime(ff, t + d * .3); b.frequency.linearRampToValueAtTime(ff * .75, t + d); b.Q.value = q; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v * k, t + .02); a.gain.setValueAtTime(v * k, t + d * .6); a.gain.linearRampToValueAtTime(0, t + d); o.connect(b).connect(a); } o.start(t); o.stop(t + d + .02); };
  // en cada golpe la música se agacha (solo el primero de cada plano) y suena un grave
  for (const [n, l] of Object.entries(video.golpes || {})) l.forEach((x, i) => { const t = t0de[n] + x; golpe(t); if (i) return; agacha.gain.setValueAtTime(1, Math.max(0, t - .01)); agacha.gain.linearRampToValueAtTime(.18, t + .01); agacha.gain.linearRampToValueAtTime(1, t + .5); });
  video.mezcla?.({ en: (n, t) => t0de[n] + t, barrido, golpe, muelle, cuac, oc, salida: lim });
  const fg = g(1, lim); for (const s of TL) { const f = oc.createBufferSource(); f.buffer = await dec('/tmp/fx-' + s.n + '.wav'); const q = g(video.volumen?.[s.n] ?? .85, fg); f.connect(q); f.start(s.f0 / FPS); }
  const r = await oc.startRendering(); let pk = 0; for (let c = 0; c < 2; c++) for (const v of r.getChannelData(c)) pk = Math.max(pk, Math.abs(v)); const k = .89 / pk; for (let c = 0; c < 2; c++) { const d = r.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] *= k; }
  await fetch('/guardar/mezcla.wav', { method: 'POST', body: wav(r) }); return niveles(r);
}
const db = z => +(10 * Math.log10(z + 1e-9)).toFixed(1);
export function niveles(b) { const d = b.getChannelData(0); return TL.map(s => { const a = Math.round(s.f0 / FPS * b.sampleRate), n = Math.round(s.N / FPS * b.sampleRate); let z = 0, p = 0; for (let i = a; i < Math.min(a + n, d.length); i++) { z += d[i] ** 2; p = Math.max(p, Math.abs(d[i])); } return { plano: s.n, rms: db(z / n), pico: +p.toFixed(2) }; }); }
export async function nivelesDe(u) { const ac = new OfflineAudioContext(2, 1, SR); return niveles(await ac.decodeAudioData(await (await fetch(u)).arrayBuffer())); }
export function wav(b) { const n = b.length, v = new DataView(new ArrayBuffer(44 + n * 4)), w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0))); w(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, b.sampleRate, true); v.setUint32(28, b.sampleRate * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 4, true); const L = b.getChannelData(0), R = b.getChannelData(1); for (let i = 0; i < n; i++) { v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true); v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i])) * 32767, true); } return new Uint8Array(v.buffer); }

// tempo y energía de una canción, para cortar al compás y elegir desde dónde suena
export async function analizar(pista) {
  const a = await new OfflineAudioContext(1, 1, 22050).decodeAudioData(await (await fetch('/musica/' + pista + '.mp3')).arrayBuffer()), sr = a.sampleRate, h = Math.round(sr * .01), N = Math.floor(a.length / h);
  const f = async (type, fr) => { const o = new OfflineAudioContext(1, a.length, sr), s = o.createBufferSource(); s.buffer = a; const q = o.createBiquadFilter(); q.type = type; q.frequency.value = fr; s.connect(q).connect(o.destination); s.start(); const d = (await o.startRendering()).getChannelData(0), e = new Float32Array(N); for (let i = 0; i < N; i++) { let z = 0; for (let j = 0; j < h; j++) z += d[i * h + j] ** 2; e[i] = Math.sqrt(z / h); } return e; };
  const E = await f('lowpass', 120), T = await f('lowpass', 9000), on = new Float32Array(N); for (let i = 1; i < N; i++) on[i] = Math.max(0, E[i] - E[i - 1]);
  let best = [0, 0, 0]; for (let bpm = 80; bpm < 180; bpm += .25) { const p = 6000 / bpm; let bs = 0, bf = 0; for (let ph = 0; ph < p; ph++) { let s = 0, c = 0; for (let t = ph; t < N; t += p) { s += on[Math.round(t)] || 0; c++; } if (s / c > bs) bs = s / c, bf = ph; } if (bs > best[0]) best = [bs, bpm, bf]; }
  const en = []; for (let i = 0; i < N; i += 500) { let s = 0; for (let j = 0; j < 500; j++) s += T[i + j] || 0; en.push(Math.round(s / 5)); } return { pista, dur: +a.duration.toFixed(1), bpm: Math.round(best[1] - .25), primer: best[2] / 100, energia5s: en.join(' ') };
}
