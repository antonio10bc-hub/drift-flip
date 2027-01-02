// Drift Flip · el menú del TAB (src/menu/menu.js) enchufado al juego: mapa, circuitos, garaje, trofeos y piloto.
import { t } from '../i18n.js';
import { CLASES } from '../car/classes.js';
import { CIRCUITS as WORLD_CIRCUITS } from '../race/circuits.js';
import { medalTimes } from '../race/racers.js';
import { CELL } from '../city/city-grid.js';
import { createAlbum } from '../photo/album.js';
import { createMenu } from './menu.js';
import { createRanking } from '../share/ranking.js';
import { fmt } from '../core/dom.js';
import { BEST } from '../game/saved.js';
import { S, K, pressed, RACE, GR, LIVE } from '../game/state.js';

export function createMainMenu({ LCARS, mapEl, setEl, CAR, snapCar, spinCar, garageEl, isRP, AU, STATS, mine, ZCOL, ZNAME, pieceAt, areaOf, ZREC, fmtT, MMA, ZKEY, goReto, SHARE, goZone, MEDAL, MEDAL_C, rk, LAPS, racePlace, LATE }) {
  const ALBUM = createAlbum(), RANK = createRanking({ STATS, track: (...a) => LATE.METER.track(...a) });
  const ownOf = (i, j) => { return LIVE.PIECE_AT.get(i + ',' + j)?.zone || areaOf(i * CELL, j * CELL); };
  // lo que enseña la pausa de una carrera (src/menu/menu-race.js)
  const raceInfo = () => { const r = RACE.rec[rk()] || {}, C = RACE.T.CL; return { name: RACE.def.name, mode: RACE.cls ? 'COPA ' + CLASES[RACE.cls].label : 'GRAN PREMIO', lap: Math.min(LAPS, RACE.lapN + 1), laps: LAPS, place: RACE.done?.place || racePlace(), medal: r.medal || 0, best: r.total, mt: medalTimes(RACE.T), line: C, start: C[RACE.R.startS], me: S, rivals: RACE.riv.list.map(q => ({ x: q.x, z: q.z, col: q.def.col })) }; };
  const MENU = createMenu({
    guide: () => LATE.TOUR,
    album: ALBUM, rank: RANK, riv: () => LIVE.RIV, reto: { info: () => LIVE.RETO.info(), mark: () => LIVE.RETO.mark(), go: goReto, get friend() { return LIVE.RETO.friend; }, share: a => LIVE.RETO.share(a), forget: () => LIVE.RETO.setFriend(null) },
    share: { run: r => SHARE.run(r), car: (n, c) => SHARE.car(n, c), send: u => SHARE.send(u) },
    backup: { make: async () => (await import('../share/backup.js')).makeBackup(ALBUM), read: async f => (await import('../share/backup.js')).readBackup(f), apply: async b => (await import('../share/backup.js')).applyBackup(b, ALBUM) },
    carne: async () => { const md = [0, 0, 0, 0]; for (const c of WORLD_CIRCUITS) for (const k of ['', ...Object.keys(CLASES)]) md[RACE.rec[k ? c.id + '|' + k : c.id]?.medal || 0]++; const I = LIVE.RETO.info();
      return (await import('../photo/carne.js')).makeCarne({ name: STATS.name, car: snapCar(CAR.cfg, { clear: true }), pts: STATS.get('pts'), fmt, medals: md.slice(1), zones: LIVE.ZONES.map(z => [z, ZCOL[z], LIVE.RIV.beaten(z)]),
        rows: [['MEJOR COMBO', fmt(BEST.combo)], ['DISTANCIA', fmt(STATS.get('m') / 1000) + ' KM'], ['VELOCIDAD MÁXIMA', STATS.get('kmh') + ' KM/H'], ['DAÑOS CAUSADOS', fmt(STATS.get('eur')) + ' €'], ['RIVALES VENCIDOS', LIVE.RIV.count() + '/' + LIVE.RIV.total], ['MEJOR RACHA', String(I.max)]] }); },
    el: mapEl, sfx: n => AU.sfx('ui', n), tick: (k, p) => AU.sfx('tick', k, p), bell: () => AU.sfx('sitio', 4), fall: n => AU.sfx(...[['holoOn'], ['crash', .8], ['letraFull']][n]), fmt, fmtT, t, inRace: () => RACE.on, stats: STATS, best: BEST, classes: CLASES, medals: MEDAL, medalC: MEDAL_C,
    race: { info: raceInfo, again: () => { RACE.again = true; }, city: () => { AU.sfx('ui', 'go'); LATE.selPick('ciudad'); } },
    canOpen: () => LIVE.running && !LATE.SEL.on && !LIVE.PHOTO?.ph && !LIVE.PHOTO?.fly && garageEl.hidden && !GR.on && setEl.hidden && !isRP() && !LIVE.CREATOR?.paused,
    onOpen: on => { LATE.GLOBO.open(on, RACE.on, MENU.teach); STATS.score(LIVE.score, mine()); for (const k in pressed) pressed[k] = false; for (const k in K) K[k] = false; },
    nav: { cell: CELL, keys: ZKEY, zones: () => LIVE.ZONES, pieces: () => LIVE.PIECES, color: z => ZCOL[z], name: z => ZNAME[z], rec: z => ZREC[z], at: (x, z) => pieceAt(x, z)?.zone || areaOf(x, z), go: goZone, own: ownOf, seen: z => LATE.BARRIOS.has(z), count: () => LATE.BARRIOS.count, pic: z => LATE.BARRIOS.pic(z), front: z => LATE.BARRIOS.front(z), cars: LCARS, fresh: () => LATE.BARRIOS.fresh() },
    chaos: () => LIVE.DRONE?.own ? LIVE.DRONE.RUN.best : null,
    chaosCard: async () => { const C = await import('../share/chaos-card.js'), r = await C.sendImage(await C.makeChaosCard({ ...LIVE.DRONE.RUN.best, name: STATS.name, car: LIVE.DRONE.shot(), fmt })), b = mapEl.querySelector('[data-caos]'); if (r === 'no' || !b) return; AU.sfx('ui', 'save'); b.textContent = { copied: 'COPIADA', saved: 'GUARDADA', shared: 'COMPARTIDA' }[r]; },
    photo: () => MMA.photo(), car: () => S, snap: () => snapCar(CAR.cfg, { clear: true }),
    words: () => [{ title: 'LETRAS DE LA CIUDAD', ...LIVE.EX.W }, { title: 'LETRAS DEL AEROPUERTO', ...LIVE.EX.WA }], missing: () => LIVE.EX.letters.filter(L => !L.W.got.has(L.i) && !L.off).map(L => ({ x: L.x, z: L.z, css: L.W.css, ch: L.ch })), letters: () => LIVE.EX.letters.filter(L => !L.off).map(L => ({ x: L.x, z: L.z, css: L.W.css, ch: L.ch, got: L.W.got.has(L.i) })),
    circuits: {
      list: WORLD_CIRCUITS, rec: k => RACE.rec[k] || {},
    },
    garage: { ...garageEl.cars, cfg: () => CAR.cfg, spin: spinCar, open: () => { MENU.toggle(false); garageEl.cars.open(); } },
    world: () => { LATE.GLOBO.used(); MENU.toggle(false); LATE.openSel(true); }, settings: () => { MENU.toggle(false); LATE.toggleSet(true); },
  });

  return { ALBUM, ownOf, MENU, RANK };
}
