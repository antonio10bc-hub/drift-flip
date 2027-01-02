// Drift Flip · recorridos entre menús, ciudad y circuitos, jugados con las teclas y los botones de verdad. Solo para probar, con el servidor de desarrollo:
// abre ?escena=dron (partida de prueba) y, en la consola, (await import('/src/test/flujos.js')).flujos({ de: ['meta'], a: ['ciudad'] }) o .mono(semilla, segundos).
// Cada recorrido llega a un punto de partida, sale por un camino y comprueba que se juega con normalidad: nada abierto, nada en marcha sin pedirlo y el coche responde.
const D = () => window.__dbg, $ = q => document.querySelector(q), w = ms => new Promise(r => setTimeout(r, ms));
const down = (code, o) => dispatchEvent(new KeyboardEvent('keydown', { code, key: code.replace(/^Key/, '').toLowerCase(), bubbles: true, cancelable: true, ...o })), up = code => dispatchEvent(new KeyboardEvent('keyup', { code, key: code }));
const tap = async (code, ms = 90) => { down(code); await w(40); up(code); await w(ms); };
const vis = q => { const e = $(q); return !!e && !e.hidden && getComputedStyle(e).display !== 'none'; };
const click = q => { const e = typeof q === 'string' ? $(q) : q; if (!e) throw new Error('no hay botón ' + q); e.click(); return w(90); };
const hasta = async (f, s = 6) => { const t = performance.now(); while (!f()) { if (performance.now() - t > s * 1000) return false; await w(30); } return true; };
const errs = []; addEventListener('error', e => errs.push(e.message)); addEventListener('unhandledrejection', e => errs.push('promesa: ' + e.reason)); { const ce = console.error; console.error = (...a) => { errs.push(a.map(String).join(' ').slice(0, 300)); ce(...a); }; }
let mio = null, base = null;   // cuántas cajas, barras y rampas tiene la ciudad: si al volver no cuadran, el mapa se ha mezclado con un circuito

export const foto = () => { const d = D(), R = d.RACE, P = d.PHOTO; return {
  sel: d.SEL.on, selv: vis('#sel'), tab: vis('#map'), aj: vis('#set'), ini: vis('#start'), taller: !d.garageEl.hidden || d.GR.on, rep: !!d.RP, foto: !!P.ph, volar: !!P.fly, race: R.on ? R.id + (R.cls ? '|' + R.cls : '') : '', done: !!R.done, hud: vis('#race'),
  duelo: !!d.RIV.busy, reto: !!d.RETO.on, dron: d.DRONE.on, film: !!d.DFILM?.on, auto: d.AUTO.on, modo: d.MODES.active().id, body: document.body.className, teclas: Object.keys(d.K).filter(k => d.K[k]).join() }; };

// el coche responde a la W y nada más lo mueve
async function anda(max = 1.3) { const d = D(), S = d.S, x = S.x, z = S.z, t = d.simT; down('KeyW'); await w(max * 1000); up('KeyW'); const m = Math.hypot(S.x - x, S.z - z); return { m: +m.toFixed(1), sim: +(d.simT - t).toFixed(2) }; }
async function revisa(quiero) {   // quiero: 'ciudad' o 'circuito|clase'
  const d = D(), mal = [], f = foto(); if (d.DRONE.on && quiero === 'ciudad') d.DRONE.toggle(false);   // viajar volando te deja volando: no es un fallo
  for (const k of ['sel', 'selv', 'tab', 'aj', 'ini', 'taller', 'rep', 'foto', 'volar', 'duelo', 'reto', 'film', 'auto', 'done']) if (f[k]) mal.push(k);
  if (f.teclas) mal.push('tecla pegada ' + f.teclas);
  if (/\b(sel|garage|replay|photo|hoyo|crv)\b/.test(f.body)) mal.push('body ' + f.body);
  if (quiero === 'ciudad') {
    if (f.race) mal.push('sigue en ' + f.race); if (f.hud) mal.push('HUD de carrera'); if (f.modo !== 'ciudad') mal.push('modo ' + f.modo);
    if (base && (d.rails.length !== base.r || d.surfs.length !== base.s || Math.abs(d.boxes.length - base.b) > 40)) mal.push(`mapa ${d.boxes.length}/${d.rails.length}/${d.surfs.length} y era ${base.b}/${base.r}/${base.s}`);
    d.placeAt(d.CITY.spawn); await w(150); const a = await anda(); if (a.m < 4) mal.push(`no anda ${a.m} m, ${a.sim} s`);
    if (mio && d.CAR.cfg.clase !== mio) mal.push(`vuelve con un ${d.CAR.cfg.clase} y el suyo es ${mio}`);
  } else {
    const cl = quiero.split('|')[1] || mio; if (mio && d.CAR.cfg.clase !== cl) mal.push(`corre con un ${d.CAR.cfg.clase} y tocaba ${cl}`);
    if (f.race !== quiero) mal.push(`está en «${f.race}»`); if (!f.hud) mal.push('sin HUD de carrera');
    const R = d.RACE; if (R.on) {
      if (!(R.cd > 0) || R.go !== null || R.lapN) mal.push(`no empieza de cero (cd ${(+R.cd).toFixed(1)}, go ${R.go}, vuelta ${R.lapN})`);
      if (!await hasta(() => R.go !== null, 6)) mal.push('el semáforo no acaba'); else { const a = await anda(1.5); if (a.m < 3) mal.push(`no anda ${a.m} m, ${a.sim} s`); }
    }
  }
  return mal;
}

// ---- llegar a cada punto de partida, siempre desde la ciudad limpia
const A = 'costa';   // circuito de ida
const corre = async (id, cls = null) => { const d = D(); d.openSel(true); await elige(id, cls); await hasta(() => d.RACE.on && d.RACE.id === id); await w(200); };
const sale = async () => { await hasta(() => D().RACE.go !== null, 7); down('KeyW'); await w(900); up('KeyW'); };
async function meta() { const R = D().RACE, n = R.T.CL.length, i = (R.R.startS - 8 + n) % n, p = R.T.CL[i]; D().placeAt({ x: p.x, z: p.z, yaw: p.h, y: p.y + .5 }); await w(60); Object.assign(R, { idx: i, lapN: 2, cps: 7, lap: R.go }); D().S.vx = Math.sin(p.h) * 25; D().S.vz = Math.cos(p.h) * 25; if (!await hasta(() => R.done, 4)) throw new Error('no llega a la meta'); await w(1500); }
export const DE = {
  ciudad: async () => {}, duelo: async () => { D().RIV.prueba.reta('parque', D().S); await w(700); }, dueloYa: async () => { D().RIV.prueba.reta('parque', D().S); await w(400); D().DFILM?.skip?.(); await w(1500); },
  reto: async () => { await tap('Tab'); await click('#map [data-s=reto]'); await click('#map [data-run]'); await w(600); }, dron: async () => { await tap('KeyX'); down('Space'); await w(700); up('Space'); },
  dronTaller: async () => { await DE.dron(); await tap('KeyG', 400); }, dronFoto: async () => { await DE.dron(); await tap('KeyF', 300); },
  rep: async () => { await anda(1.5); await tap('KeyL', 400); }, repFoto: async () => { await DE.rep(); await tap('KeyF', 400); }, foto: async () => tap('KeyF', 300), volar: async () => tap('KeyN', 300), taller: async () => tap('KeyG', 500), ajustes: async () => tap('KeyC', 200), menu: async () => tap('Tab', 200), creador: async () => tap('KeyJ', 1500),
  semaforo: async () => corre(A), copa: async () => { await corre(A, 'truck'); }, carrera: async () => { await corre(A); await sale(); }, rescate: async () => { await DE.carrera(); await tap('KeyO', 30); },
  meta: async () => { await DE.carrera(); await meta(); }, metaRep: async () => { await DE.meta(); await tap('KeyL', 400); }, metaFoto: async () => { await DE.meta(); await tap('KeyF', 300); },
  cRep: async () => { await DE.carrera(); await tap('KeyL', 400); }, cFoto: async () => { await DE.carrera(); await tap('KeyF', 300); }, cVolar: async () => { await DE.carrera(); await tap('KeyN', 300); }, cTaller: async () => { await DE.carrera(); await tap('KeyG', 500); }, cAjustes: async () => { await DE.carrera(); await tap('KeyC', 200); }, cCreador: async () => { await DE.carrera(); await tap('KeyJ', 1500); },
  cPiloto: async () => { await DE.carrera(); await tap('F9', 600); }, cPausa: async () => { await DE.carrera(); await tap('Tab', 200); }, cReinicia: async () => { await DE.carrera(); await tap('Tab', 120); await click('#map [data-r=otra]'); await w(100); },
};
// ---- salir: lo primero que haría cualquiera es abrir el menú. Si lo que hay delante no lo deja, se cierra con su tecla
const cierra = async () => { const f = foto(); await tap(f.foto || f.volar || f.rep || f.tab || f.aj ? 'Escape' : f.taller ? 'KeyG' : D().CREATOR?.on ? 'KeyJ' : 'Escape', 350); };
async function menu() { for (let k = 0; k < 7; k++) { if (vis('#map')) return; await tap('Tab', 160); if (vis('#map')) return; await cierra(); } throw new Error('el menú no se abre: ' + JSON.stringify(foto())); }
async function globo() { await menu(); await click('#map [data-world]'); if (!await hasta(() => D().SEL.on, 2)) throw new Error('el globo no se abre'); await w(250); }
async function elige(id, cls = null) {
  const d = D(); if (d.RACE.won || d.SEL.opt) await w(900); for (let k = 0; k < 20 && d.MSHOW.on; k++) await tap('Space', 200);
  const ids = CIRC(), i = ids.indexOf(id); d.SEL.select(i); await w(120); for (let k = 0; k < 12 && d.SEL.on; k++) { if (id !== 'ciudad' && d.SEL.opt) { await click(`#selopt [data-opt="${cls || ''}"]`); await w(200); } else await tap('Enter', 250); if (d.SEL.on && k > 3) await w(400); }
  if (!await hasta(() => !d.SEL.on, 6)) throw new Error('el globo no entra en ' + id + ' (' + d.SEL.index + ', opt ' + d.SEL.opt + ')');
}
let C_ = null; export const pon = L => { C_ = L; }; const CIRC = () => C_;
export const HACIA = {
  ciudad: async () => { await globo(); await elige('ciudad'); return 'ciudad'; }, otro: async () => { await globo(); await elige(B()); return B(); }, mismo: async () => { await globo(); await elige(A); return A; }, mismaCopa: async () => { await globo(); await elige(A, 'truck'); return A + '|truck'; },
  copa: async () => { await globo(); await elige(B(), 'clasico'); return B() + '|clasico'; }, esc: async () => { await globo(); await tap('Escape', 300); return null; }, doble: async () => { await globo(); await tap('Escape', 60); await tap('Tab', 60); await globo(); await elige('ciudad'); return 'ciudad'; },
  tabCiudad: async () => { await menu(); if (!D().RACE.on) return 'nada'; await click('#map [data-r=ciudad]'); return 'ciudad'; }, tabOtra: async () => { await menu(); if (!D().RACE.on) return 'nada'; const q = D().RACE; await click('#map [data-r=otra]'); await w(250); return q.id + (q.cls ? '|' + q.cls : ''); },
  viaja: async () => { await menu(); if (D().RACE.on) return 'nada'; if (D().MENU.section !== 'mapa') await click('#map [data-s=mapa]'); await tap('Digit2', 300); await click('#map [data-viaja]'); await w(300); return 'ciudad'; },
  enter: async () => { if (!D().RACE.done || foto().rep || foto().foto) return 'nada'; await tap('Enter', 400); return D().RACE.id + (D().RACE.cls ? '|' + D().RACE.cls : ''); },
};
const B = () => CIRC().find(c => c !== A && c !== 'ciudad');
export async function limpia() {   // vuelta a la ciudad a la fuerza, para que un fallo no estropee el siguiente recorrido
  const d = D(); for (const k in d.K) d.K[k] = false; for (let k = 0; k < 8; k++) { const f = foto(); if (f.sel || !(f.tab || f.aj || f.taller || f.rep || f.foto || f.volar || d.CREATOR?.on)) break; await cierra(); }
  if (d.AUTO.on) d.AUTO.stop(); if (document.body.classList.contains('creator')) { d.openSel(true); await w(200); await tap('Escape', 200); } if (d.DRONE.on) d.DRONE.toggle(false); d.RIV.cancel(); d.RETO.cancel(); if (d.RACE.on || d.SEL.on) d.pick('ciudad'); d.RESULT.hide(); if (vis('#start')) $('#start').click(); d.placeAt(d.CITY.spawn); await w(250);
}
export async function flujos({ de = Object.keys(DE), a = Object.keys(HACIA), max = 55 } = {}) {   // cada uno, unos 10 s: en tandas cortas y de una en una, para no calentar el ordenador
  const t0 = performance.now(), out = [], ok = [], pend = []; C_ ||= (await import('../menu/selector.js')).ISLANDS.map(c => c.id);
  await limpia(); const d = D(); base ||= { b: d.boxes.length, r: d.rails.length, s: d.surfs.length };
  for (const o of de) for (const h of a) {
    const n = o + ' → ' + h; if ((performance.now() - t0) / 1000 > max) { pend.push(n); continue; } const e0 = errs.length;
    try { await limpia(); mio = d.CAR.cfg.clase; await DE[o](); const antes = foto(), q = await HACIA[h](); await w(150); if (q === 'nada') continue; let mal = q ? await revisa(q) : []; if (!q) { const f = foto(); if (f.race !== antes.race) mal.push('ESC cambia de sitio'); if (f.sel || f.tab || f.ini) mal.push('ESC no cierra'); } if (errs.length > e0) mal.push(...errs.slice(e0)); mal.length ? out.push(n + ': ' + mal.join(' · ')) : ok.push(n); } catch (e) { out.push(n + ': ¡! ' + e.message); }
  }
  return { mal: out, bien: ok.length, pend, s: Math.round((performance.now() - t0) / 1000) };
}
// teclas y botones al azar; después, lo que haría cualquiera para volver a jugar: cerrar todo e ir a la ciudad
export async function mono(seed = 1, s = 12) {
  C_ ||= (await import('../menu/selector.js')).ISLANDS.map(c => c.id); let q = seed * 7919 + 13; const r = n => (q = q * 48271 % 2147483647) % n, log = [], e0 = errs.length; await limpia(); const d = D(); base ||= { b: d.boxes.length, r: d.rails.length, s: d.surfs.length };
  const T = ['Tab', 'Tab', 'Escape', 'Enter', 'Enter', 'Space', 'KeyZ', 'KeyC', 'KeyG', 'KeyF', 'KeyN', 'KeyL', 'KeyX', 'KeyP', 'KeyO', 'KeyW', 'KeyS', 'KeyA', 'KeyD', 'KeyT', 'KeyV', 'KeyH', 'KeyR', 'KeyQ', 'KeyE', 'KeyI', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Digit2', 'F9'].filter(k => k !== 'KeyV'), t0 = performance.now();
  while (performance.now() - t0 < s * 1000) {
    const bs = [...document.querySelectorAll('#map button, #sel button, #selopt button, #start, #rh button')].filter(b => b.offsetParent && !b.closest('#hist') && !b.closest('.cop, .rkg') && !b.dataset.card && !b.dataset.caos && !b.dataset.sh && !b.dataset.set);
    if (bs.length && r(3) === 0) { const b = bs[r(bs.length)]; log.push('[' + (b.dataset.r || b.dataset.s || b.dataset.opt || b.id || b.textContent.slice(0, 12)) + ']'); b.click(); await w(60 + r(250)); } else { const k = T[r(T.length)]; log.push(k.replace(/Key|Digit/, '')); await tap(k, 30 + r(260)); }
  }
  let mal = []; try { await HACIA.ciudad(); await w(150); if (d.DRONE.on) d.DRONE.toggle(false); mal = await revisa('ciudad'); } catch (e) { mal = ['¡! ' + e.message]; } if (errs.length > e0) mal.push(...errs.slice(e0));
  return mal.length ? { seed, mal, log: log.slice(-60).join(' ') } : { seed, ok: 1 };
}
