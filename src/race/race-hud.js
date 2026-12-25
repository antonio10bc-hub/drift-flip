// Drift Flip · Interfaz de carrera (puesto, vueltas, parciales por sector, semáforo, última vuelta, aviso de rivales/rebufo, meta y minimapa).
import { t } from '../i18n.js';
import { icon } from '../hud/icons.js';
import { $, setTxt } from '../core/dom.js';
import { TAU, clamp } from '../core/math.js';
import { N_RIVALS, medalTimes } from './racers.js';
import { medalPace } from './medal-pace.js';
import { sectorGaps } from './sectors.js';
import { makeRaceCard, sendImage } from '../share/race-card.js';
import { CLASES } from '../car/classes.js';
export function createRaceHud({ MSHOW, RACE, LAPS, MEDAL, MEDAL_C, fmtT, racePlace, raceProg, MMS, mmX, RHW, rails, getS, sfx, shot, LATE }) {
  const box = $('race'), cd = $('rcd'), lb = $('rlb'), end = $('rend'), fl = $('rfl');
  box.innerHTML = '<div class="rp"><b id="rPos">1</b><span><i id="rSuf">º</i><small>DE ' + (N_RIVALS + 1) + '</small><small class="ga" id="rGap" hidden></small></span></div><div class="rm"><div class="rl">VUELTA <b id="rLap">1</b><small>/' + LAPS + '</small></div><div class="rt" id="rTime">0:00.0</div><div class="rx" id="rLast"></div></div><div class="rg" id="rGoal"><i></i><b></b></div>';
  cd.innerHTML = '<div class="lights"><i></i><i></i><i></i></div><b id="rcdN"></b><div class="lb"><s></s><u></u></div><small id="rcdH"></small>';
  const mkHud = (id, cls = 'hud') => { const e = document.createElement('div'); e.id = id; e.className = cls; e.hidden = true; document.body.append(e); return e; };
  const spEl = mkHud('rsplit'), fnEl = mkHud('rfinal'), wrEl = mkHud('rwarn'), hdEl = mkHud('rhold'), tpEl = mkHud('rtip');
  hdEl.innerHTML = '<i></i><b>P</b><span>MANTÉN</span>' + icon('restart');
  fnEl.innerHTML = '<b>¡ÚLTIMA VUELTA!</b>';
  const eGap = $('rGap'), ePos = $('rPos'), eLap = $('rLap'), eTime = $('rTime'), eLast = $('rLast'), eN = $('rcdN'), eH = $('rcdH'), lamps = [...cd.querySelectorAll('.lights i')], eBar = cd.querySelector('.lb u'), eGo = $('rGoal'), sec = v => v.toFixed(1).replace('.', ',');
  let place = 0, tLb = 0, cdT = 0, spT = 0, fnT = 0, lastWr = '', board = [], eTot = null, endT0 = 0, med = 0, MT = null, pace = 0, paceT = 0, goalK = '', hdT = 0, tpT = 0, cd0 = 3.6, plT = 0, said = 0;   // cd0: con cuánto empieza el semáforo · said: el puesto que ya ha sonado · med: medalla que falta por enseñar · pace: a la que vas
  const kick = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

  // compartir el resultado: la imagen se prepara cuando la tarjeta ya está puesta, porque el navegador solo deja compartir justo al tocar
  let card = null;
  const mkCard = () => card ||= (d => makeRaceCard({ name: RACE.def.name, mode: RACE.cls ? 'COPA ' + CLASES[RACE.cls].label : 'GRAN PREMIO', place: d.place, time: fmtT(d.total), medal: d.medal, medalName: MEDAL[d.medal], color: MEDAL_C[d.medal], car: shot() }))(RACE.done).catch(() => card = null);
  end.addEventListener('click', async e => {
    const b = e.target.closest('.sh'); if (!b || !RACE.done) return; b.blur(); const f = await mkCard(); if (!f) return;
    const r = await sendImage(f); if (r === 'no' || !b.isConnected) return; sfx('ui', 'save'); b.classList.add('ok'); b.innerHTML = icon('check') + (r === 'copied' ? '<span>COPIADA</span>' : ''); setTimeout(() => { b.classList.remove('ok'); b.innerHTML = icon('share'); }, 2200);
  });
  end.addEventListener('click', e => { const b = e.target.closest('[data-key]'); if (!b) return; b.blur(); for (const n of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(n, { code: b.dataset.key, key: b.dataset.key })); });   // los botones de la meta hacen lo mismo que su tecla

  const RHUD = {
    reset() {
      cd0 = RACE.cd; cd.style.setProperty('--gz', (2.1 - 1.55) / (cd0 - 1.55) * 100 + '%'); place = said = plT = 0; spT = 0; fnT = 0; lastWr = ''; med = 0; MSHOW.stop();
      end.hidden = true; document.body.classList.remove('fin'); cd.hidden = false; spEl.hidden = true; fnEl.hidden = true; wrEl.hidden = true; wrEl.innerHTML = '';
      box.classList.remove('final'); eN.textContent = ''; eH.textContent = '';
      lamps.forEach(l => l.className = ''); cd.className = 'hud';
      eLast.textContent = ''; eLast.className = 'rx'; lb.hidden = false;
      MT = medalTimes(RACE.T); pace = 0; paceT = 0; goalK = ''; hdT = tpT = 0; hdEl.hidden = tpEl.hidden = true; this.goal();
    },
    // la medalla a la que vas, junto al crono: cuánto te sobra o, sin ninguna (y en la última vuelta con la siguiente a tiro), cuánto te falta
    goal() {
      const on = RACE.go !== null && raceProg() > 0, p = on ? medalPace(RACE.clk - RACE.go, raceProg(), LAPS * RACE.R.L, MT, pace) : null, last = RACE.lapN === LAPS - 1;
      if (p) pace = p.m;
      const up = p && p.next && (!p.m || (last && p.need < 4)), m = !p ? 1 : up ? p.next : p.m, st = !p ? '' : up ? 'up' : last && p.left < 2 ? 'risk' : 'ok';
      const k = m + st; if (k !== goalK) { const was = goalK; goalK = k; eGo.className = 'rg ' + st; eGo.style.setProperty('--mc', MEDAL_C[m]); eGo.firstChild.outerHTML = icon('medal-' + m, 'ic'); if (was && was[0] !== k[0]) kick(eGo, 'pop'); }
      setTxt(eGo.lastChild, !p ? fmtT(MT[0]) : (up ? 'FALTAN ' + sec(p.need) : 'SOBRAN ' + sec(p.left)) + ' S');
      return p;
    },
    tip(v, s, side) {   // el atajo: hacia dónde, a qué velocidad y lo que ahorra. Si vas bien lo dice la luz de la rampa
      tpEl.innerHTML = `<b>${side > 0 ? '' : '◀ '}ATAJO${side > 0 ? ' ▶' : ''}</b><span>${v} KM/H</span><i>−${s} S</i>`; tpEl.hidden = false; tpT = 4.5; kick(tpEl, 'pop'); },
    hold(k) {   // P en plena carrera: hay que mantenerla. k: 0…1 lo que lleva · null: soltada
      if (k == null) { hdT = hdEl.hidden ? 0 : .9; hdEl.firstChild.style.width = 0; return; }
      hdEl.hidden = false; hdT = 0; hdEl.firstChild.style.width = k * 100 + '%';
    },
    count(k, turbo) {
      cdT = k ? 0 : 1.1;
      if (k) { lamps.forEach((l, j) => l.className = j < 4 - k ? 'on' : ''); eN.textContent = k; }
      else { lamps.forEach(l => l.className = 'go'); eN.textContent = turbo ? '¡TURBO!' : '¡YA!'; }
      kick(eN, 'pop'); cd.classList.toggle('go', !k);
    },
    // salida turbo: la barra se llena desde el 3 y hay que acelerar cuando entra en la zona dorada. launch: 1 clavado, -1 pronto (se puede soltar y repetir), -2 tarde
    sweet(left, launch) {
      const inZ = left <= 2.1 && left > 1.55, st = launch === 1 ? 'locked' : inZ ? 'sweet' : launch < 0 ? 'miss' : '';
      for (const c of ['locked', 'sweet', 'miss']) cd.classList.toggle(c, c === st);
      eBar.style.width = clamp((cd0 - left) / (cd0 - 1.55), 0, 1) * 100 + '%';
      setTxt(eH, launch === 1 ? '' : launch === -2 ? '¡TARDE!' : launch === -1 ? '¡PRONTO!' : left > 1.55 ? 'ACELERA EN DORADO' : '');
    },
    split(sec, delta, goldRef) {
      const fast = delta <= 0, sign = fast ? '−' : '+';
      const val = Math.abs(delta).toFixed(2).replace('.', ',');
      spEl.innerHTML = `<b>S${sec}</b><span>${sign}${val} S</span>${goldRef ? icon('medal-1') : ''}`;   // la medalla: comparado con el oro. Sin ella, con tu mejor vuelta
      spEl.className = 'hud ' + (fast ? 'fast' : 'slow');
      spEl.hidden = false; spT = 2.6; kick(spEl, 'pop');
    },
    finalLap() {
      box.classList.add('final'); this.goal();   // lo que falta para la medalla ya lo dice el chip del crono
      fnEl.hidden = false; fnT = 2.4; kick(fnEl, 'pop');
    },
    radar(items) {
      if (!items.length) { if (lastWr) { lastWr = ''; wrEl.innerHTML = ''; wrEl.hidden = true; } return; }
      const html = items.map(it => `<span class="${it.cls}" style="--rc:${it.col}">${it.txt}</span>`).join('');
      if (html !== lastWr) { lastWr = html; wrEl.innerHTML = html; wrEl.hidden = false; }
    },
    lap(t, rec) { eLast.textContent = (rec ? 'RÉCORD ' : 'VUELTA ') + fmtT(t); eLast.className = 'rx' + (rec ? ' rec' : ''); kick(eLast, 'pop'); },
    // meta: rótulo a toda pantalla y, después, la clasificación a la izquierda y tu resultado a la derecha; en medio sigue la carrera
    end(d) {
      const win = d.place === 1, pod = d.place <= 3, next = d.medal === 1 ? null : d.medal ? d.medal - 1 : 3, miss = next ? sec(Math.max(.1, d.total - d.mt[next - 1])) : '', nxt = next ? null : LATE.nextCircuit();
      card = null; const gaps = sectorGaps(RACE.secs, next || 1, RACE), big = Math.max(.6, ...gaps.map(Math.abs));   // dónde está ese tiempo: arriba y verde, ganado; abajo y rojo, perdido
      board = [{ me: true, name: 'TÚ', col: '#ff1f3d', fin: () => d.total, p: () => 0 }, ...RACE.riv.list.map(r => ({ name: r.name, col: r.def.col, fin: () => r.fin, p: () => RACE.riv.prog(r) }))];
      end.innerHTML = '<i class="bar t"></i><i class="bar b"></i>'
        + `<div class="ttl"><i></i><small>${win ? '優勝' : pod ? '表彰台' : 'ゴール'}</small><b>${win ? '¡VICTORIA!' : pod ? '¡PODIO!' : 'META'}</b></div>`
        + `<ol class="cls">${board.map(r => `<li class="${r.me ? 'me' : ''}"><b></b><i style="background:${r.col}"></i><span>${r.name}</span><small></small></li>`).join('')}</ol>`
        + `<div class="res${win ? ' w' : ''}"><div class="pos"><b>${d.place}<i>º</i></b><span><small>${RACE.def.name}</small><em>${fmtT(0)}</em>${d.rec ? '<u>¡RÉCORD!</u>' : ''}</span></div>`
        + `<div class="mds">${[3, 2, 1].map(m => `<div class="${d.medal && d.medal <= m ? 'on' : ''}${m === d.medal ? ' top' : ''}" style="--mc:${MEDAL_C[m]}">${d.medal && d.medal <= m ? icon('medal-' + m) : '<i></i>'}<b>${MEDAL[m]}</b><small>${fmtT(d.mt[m - 1])}</small></div>`).join('')}</div>`
        + `<p class="nx">${d.newMedal ? '<u>¡MEDALLA NUEVA!</u>' : ''}${!d.medal ? `<span>${pod ? d.place + 'º, PERO A ' + miss + ' S DEL BRONCE' : miss + ' S PARA EL BRONCE'}</span>` : ''}</p>`
        + `<div class="sr"><p class="sc" aria-hidden="true">${gaps.map(g => `<i class="${g > 0 ? 'lo' : 'up'}" style="--k:${Math.max(.12, Math.abs(g) / big).toFixed(2)}"></i>`).join('')}</p><button class="sh" aria-label="COMPARTIR">${icon('share')}</button></div>`
        + `<p class="bl"><span>MEJOR VUELTA</span><b>${fmtT(RACE.best)}</b>${d.lapRec ? '<u>¡RÉCORD!</u>' : ''}</p>`
        + '<div class="bt">' + (next ? `<button data-key="KeyP"><b>P</b>A POR ${['', 'EL ORO', 'LA PLATA', 'EL BRONCE'][next]}<small>${'TE FALTAN ' + miss + ' S'}</small></button>` : `<button data-key="Enter"><b>↵</b>SIGUIENTE CIRCUITO<small>${nxt.name}</small></button><button data-key="KeyP"><b>P</b>REPETIR</button>`)
        + '<button data-key="KeyL"><b>L</b>REPETICIÓN</button><button data-key="KeyZ"><b>Z</b>MUNDO</button></div></div>';
      const li = [...end.querySelectorAll('.cls li')]; board.forEach((r, i) => { r.el = li[i]; });
      med = MSHOW.still ? 0 : d.medal || 0; for (const c of ['wait', 'hold', 'won']) end.classList.toggle(c, !!med); if (med) MSHOW.prep(med);   // la medalla se enseña primero: las tarjetas entran cuando echa a volar (hold) y su hueco sigue vacío hasta que llega (wait)
      eTot = end.querySelector('.pos em'); endT0 = performance.now(); tLb = 0; this.standings();
      board.forEach(r => r.el.style.setProperty('--d', 1.9 + r.pos * .07 + 's'));
      end.hidden = false; lb.hidden = wrEl.hidden = hdEl.hidden = tpEl.hidden = true; document.body.classList.add('fin');
    },
    standings() {   // los que ya han llegado, por tiempo; los demás siguen EN PISTA y su tiempo aparece cuando cruzan
      const L = board.map(r => ({ r, f: r.fin(), p: r.p() })).sort((a, b) => (a.f ?? 1e9) - (b.f ?? 1e9) || !!b.r.me - !!a.r.me || b.p - a.p);
      // empate a tiempo con quien te gana por centímetros: manda tu puesto
      const me = L.findIndex(o => o.r.me), want = RACE.done.place - 1; if (me !== want) L.splice(want, 0, ...L.splice(me, 1));
      L.forEach(({ r, f }, j) => {
        if (r.pos !== j) { r.pos = j; r.el.style.order = j; setTxt(r.el.firstChild, String(j + 1)); }
        const txt = f == null ? 'EN PISTA' : j ? '+' + (f - L[0].f).toFixed(2).replace('.', ',') : fmtT(f);
        if (r.txt !== txt) { r.txt = txt; setTxt(r.el.lastChild, txt); r.el.classList.toggle('run', f == null); }
      });
    },
    flash(c) { fl.style.background = `radial-gradient(circle,transparent 35%,${c}88)`; fl.style.transition = 'none'; fl.style.opacity = 1; void fl.offsetWidth; fl.style.transition = 'opacity .45s ease-out'; fl.style.opacity = 0; },
    step(dt) {
      if (RACE.done) {
        if (med && performance.now() - endT0 > 1900) {
          const m = med, seat = () => end.querySelector('.mds .top .ic'), land = () => { end.classList.remove('wait'); if (seat()) kick(seat(), 'stamp'); }, cards = () => { if (!end.classList.contains('hold')) return; end.classList.remove('hold'); endT0 = performance.now() - 1850; }; med = 0;
          MSHOW.show({ medal: m, quick: !RACE.done.newMedal, sub: RACE.done.newMedal ? '¡MEDALLA NUEVA!' : RACE.def.name, host: end, to: seat, onFly: cards, onLand: land, onEnd: () => { cards(); end.classList.remove('wait'); } });
        }
        if (eTot && !end.classList.contains('hold')) { const k = Math.min(1, Math.max(0, (performance.now() - endT0) / 1000 - 2.3) / .9); setTxt(eTot, fmtT(RACE.done.total * (1 - (1 - k) ** 3))); if (k === 1) eTot = null; }   // el tiempo sube hasta el tuyo
        if (!card && !LATE.AUTO.on && performance.now() - endT0 > 4500 && !end.classList.contains('wait')) mkCard();
        tLb -= dt; if (tLb <= 0) { tLb = .25; this.standings(); }
        return;
      }
      if (tpT > 0) { tpT -= dt; if (tpT <= 0 || getS().leap) tpEl.hidden = true; }
      if (hdT > 0) { hdT -= dt; if (hdT <= 0) hdEl.hidden = true; }
      if ((paceT -= dt) <= 0) { paceT = .1; this.goal(); }
      if (cdT > 0) { cdT -= dt; if (cdT <= 0) { cd.hidden = true; cd.classList.remove('sweet', 'locked', 'miss'); } }
      if (spT > 0) { spT -= dt; if (spT <= 0) spEl.hidden = true; }
      if (fnT > 0) { fnT -= dt; if (fnT <= 0) fnEl.hidden = true; }
      if (RACE.cd > 0) setTxt(eTime, '0:00.0');
      else setTxt(eTime, fmtT(RACE.clk - RACE.go));
      setTxt(eLap, String(Math.min(LAPS, RACE.lapN + 1)));
      const pl = racePlace();
      if (pl !== place) { if (place) kick(box, pl < place ? 'up' : 'down'); place = pl; setTxt(ePos, String(pl)); box.classList.toggle('p1', pl === 1); plT = .3; }
      if (plT > 0 && (plT -= dt) <= 0 && place !== said) { if (said && RACE.go !== null) sfx('place', place < said, place === 1); said = place; }   // suena cuando el puesto se asienta: rueda con rueda no repica
      tLb -= dt;
      if (tLb <= 0 && !lb.hidden) {
        tLb = .25;
        const me = raceProg();
        const rows = [{ me: true, p: me, name: t('TÚ'), col: '#ff1f3d' }, ...RACE.riv.list.map(r => ({ p: RACE.riv.prog(r), name: r.name, col: r.def.col }))].sort((a, b) => b.p - a.p);
        { const j = rows.findIndex(r => r.me), on = j > 0 && RACE.go !== null; eGap.hidden = !on; if (on) setTxt(eGap, '+' + Math.max(0, Math.round(rows[j - 1].p - me)) + ' M'); }   // en pantallas pequeñas no cabe la lista: solo lo que te saca el de delante
        // cinco filas (con las diez taparía la barra de turbo): el líder y los que tienes alrededor
        const j0 = Math.max(1, Math.min(rows.findIndex(r => r.me) - 2, rows.length - 4));
        lb.innerHTML = rows.map((r, j) => j && (j < j0 || j >= j0 + 4) ? '' : `<li class="${r.me ? 'me' : ''}"><i style="background:${r.col}"></i>${j + 1} ${r.name}${j ? `<small>+${Math.max(0, Math.round(rows[0].p - r.p))} M</small>` : ''}</li>`).join('');
      }
    },
    hide() { med = 0; MSHOW.stop(); document.body.classList.remove('fin'); box.hidden = cd.hidden = lb.hidden = end.hidden = spEl.hidden = fnEl.hidden = wrEl.hidden = hdEl.hidden = tpEl.hidden = true; box.classList.remove('final'); lastWr = ''; },
  };

  function drawRaceMini() {
    const S = getS(), CL = RACE.T.CL, RR = 170, sc = MMS / (2 * RR), fx = Math.sin(S.yaw), fz = Math.cos(S.yaw), o = MMS / 2, x = mmX;
    const P = (X, Z) => { const dx = X - S.x, dz = Z - S.z; return [o + (-dx * fz + dz * fx) * sc, o - (dx * fx + dz * fz) * sc]; };
    x.clearRect(0, 0, MMS, MMS); x.fillStyle = 'rgba(15,15,27,.78)'; x.fillRect(0, 0, MMS, MMS);
    x.lineJoin = x.lineCap = 'round'; x.beginPath();
    for (let i = 0; i <= CL.length; i += 4) { const p = CL[i % CL.length], [a, b] = P(p.x, p.z); i ? x.lineTo(a, b) : x.moveTo(a, b); }
    x.closePath(); x.strokeStyle = '#5a5a6a'; x.lineWidth = RHW * 2 * sc + 2; x.stroke();
    x.strokeStyle = 'rgba(242,194,48,.85)'; x.lineWidth = 1.4;
    for (const r of rails) { x.beginPath(); r.segs.forEach((g, k) => { const [a, b] = P(g.ax, g.az); k ? x.lineTo(a, b) : x.moveTo(a, b); const [c, d] = P(g.ax + g.dx * g.len, g.az + g.dz * g.len); x.lineTo(c, d); }); x.stroke(); }
    { const p = CL[RACE.R.startS], [a, b] = P(p.x, p.z); x.fillStyle = '#f4f4e8'; x.fillRect(a - 3, b - 3, 6, 6); }
    for (const r of RACE.riv.list) { const [a, b] = P(r.x, r.z); x.beginPath(); x.arc(a, b, 4, 0, TAU); x.fillStyle = r.def.col; x.fill(); x.strokeStyle = '#0f0f1b'; x.lineWidth = 2; x.stroke(); }
    x.beginPath(); x.moveTo(o, o - 7); x.lineTo(o + 5, o + 5); x.lineTo(o - 5, o + 5); x.closePath(); x.fillStyle = '#f4f4e8'; x.fill(); x.strokeStyle = '#0f0f1b'; x.lineWidth = 2; x.stroke();
    setTxt($('mmt'), RACE.def.name);
  }

  return { RHUD, drawRaceMini };
}
