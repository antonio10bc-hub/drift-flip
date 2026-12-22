// Drift Flip · Interfaz de carrera (puesto, vueltas, parciales por sector, semáforo, última vuelta, aviso de rivales/rebufo, meta y minimapa).
import { t } from './i18n.js';
import { N_RIVALS } from './race.js';
export function createRaceHud({ $, RACE, LAPS, MEDAL, MEDAL_C, fmtT, pop, setTxt, racePlace, raceProg, MMS, mmX, RHW, rails, getS, TAU }) {
  const box = $('race'), cd = $('rcd'), lb = $('rlb'), end = $('rend'), fl = $('rfl');
  box.innerHTML = '<div class="rp"><b id="rPos">1</b><span><i id="rSuf">º</i><small>DE ' + (N_RIVALS + 1) + '</small></span></div><div class="rm"><div class="rl">VUELTA <b id="rLap">1</b><small>/' + LAPS + '</small></div><div class="rt" id="rTime">0:00.0</div><div class="rx" id="rLast"></div></div>';
  cd.innerHTML = '<div class="lights"><i></i><i></i><i></i></div><b id="rcdN"></b><small id="rcdH"></small>';
  const mkHud = (id, cls = 'hud') => { const e = document.createElement('div'); e.id = id; e.className = cls; e.hidden = true; document.body.append(e); return e; };
  const spEl = mkHud('rsplit'), fnEl = mkHud('rfinal'), wrEl = mkHud('rwarn');
  fnEl.innerHTML = '<b>¡ÚLTIMA VUELTA!</b><small>ファイナルラップ</small>';
  const ePos = $('rPos'), eLap = $('rLap'), eTime = $('rTime'), eLast = $('rLast'), eN = $('rcdN'), eH = $('rcdH'), lamps = [...cd.querySelectorAll('i')];
  let place = 0, tLb = 0, cdT = 0, spT = 0, fnT = 0, lastWr = '';
  const kick = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

  end.addEventListener('click', e => { const b = e.target.closest('[data-key]'); if (b) for (const n of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(n, { code: b.dataset.key, key: b.dataset.key })); });   // los botones de la meta hacen lo mismo que su tecla

  const RHUD = {
    reset() {
      place = 0; spT = 0; fnT = 0; lastWr = '';
      end.hidden = true; cd.hidden = false; spEl.hidden = true; fnEl.hidden = true; wrEl.hidden = true; wrEl.innerHTML = '';
      box.classList.remove('final'); eN.textContent = ''; eH.textContent = '';
      lamps.forEach(l => l.className = ''); cd.className = 'hud';
      eLast.textContent = ''; eLast.className = 'rx'; lb.hidden = false;
    },
    count(k) {
      cdT = k ? 0 : 1.1;
      if (k) { lamps.forEach((l, j) => l.className = j < 4 - k ? 'on' : ''); eN.textContent = k; }
      else { lamps.forEach(l => l.className = 'go'); eN.textContent = '¡YA!'; eH.textContent = ''; }
      kick(eN, 'pop'); cd.classList.toggle('go', !k);
    },
    sweet(state) {   // 0: normal, 1: ventana de boost (2ª mitad del 2), 2: ¡clavado!
      cd.classList.toggle('sweet', state === 1);
      cd.classList.toggle('locked', state === 2);
      setTxt(eH, state === 2 ? '¡LISTO PARA SALIDA TURBO!' : state === 1 ? '¡ACELERA AHORA!' : '');
    },
    split(sec, delta, goldRef) {
      const fast = delta <= 0, sign = fast ? '−' : '+';
      const val = Math.abs(delta).toFixed(2).replace('.', ',');
      spEl.innerHTML = `<b>S${sec}</b><span>${sign}${val} S</span><small>${goldRef ? 'ORO' : 'RÉCORD'}</small>`;
      spEl.className = 'hud ' + (fast ? 'fast' : 'slow');
      spEl.hidden = false; spT = 2.6; kick(spEl, 'pop');
    },
    finalLap() {
      box.classList.add('final');
      fnEl.hidden = false; fnT = 2.4; kick(fnEl, 'pop');
    },
    radar(items) {
      if (!items.length) { if (lastWr) { lastWr = ''; wrEl.innerHTML = ''; wrEl.hidden = true; } return; }
      const html = items.map(it => `<span class="${it.cls}" style="--rc:${it.col}">${it.txt}</span>`).join('');
      if (html !== lastWr) { lastWr = html; wrEl.innerHTML = html; wrEl.hidden = false; }
    },
    lap(t, rec) { eLast.textContent = (rec ? 'RÉCORD ' : 'VUELTA ') + fmtT(t); eLast.className = 'rx' + (rec ? ' rec' : ''); kick(eLast, 'pop'); pop((rec ? '¡MEJOR VUELTA! ' : 'VUELTA ') + fmtT(t), rec ? '#f2c230' : '#fff'); },
    end(d) {
      const win = d.place === 1;
      end.innerHTML = `<small>META · ゴール</small><b class="${win ? 'w' : ''}">${d.place}<i>º</i></b><p>${win ? '¡VICTORIA!' : d.place <= 3 ? 'PODIO' : 'PUESTO ' + d.place}</p>`
        + `<div class="md">${d.medal ? `<i style="background:${MEDAL_C[d.medal]}">${MEDAL[d.medal]}${d.newMedal ? ' · ¡NUEVA!' : ''}</i>` : '<i class="no">SIN MEDALLA</i>'}<small>ORO ${fmtT(d.mt[0])} · PLATA ${fmtT(d.mt[1])} · BRONCE ${fmtT(d.mt[2])}</small></div>`
        + `<div class="tt"><span>TOTAL <b>${fmtT(d.total)}</b>${d.rec ? '<em>RÉCORD</em>' : ''}</span><span>MEJOR VUELTA <b>${fmtT(RACE.best)}</b>${d.lapRec ? '<em>RÉCORD</em>' : ''}</span></div><p class="k"><button data-key="KeyP"><b>P</b>REPETIR</button><button data-key="Tab"><b>TAB</b>CIRCUITOS</button></p>`;
      end.hidden = false; kick(end, 'pop'); lb.hidden = true; wrEl.hidden = true;
    },
    flash(c) { fl.style.background = `radial-gradient(circle,transparent 35%,${c}88)`; fl.style.transition = 'none'; fl.style.opacity = 1; void fl.offsetWidth; fl.style.transition = 'opacity .45s ease-out'; fl.style.opacity = 0; },
    step(dt) {
      if (cdT > 0) { cdT -= dt; if (cdT <= 0) { cd.hidden = true; cd.classList.remove('sweet', 'locked'); } }
      if (spT > 0) { spT -= dt; if (spT <= 0) spEl.hidden = true; }
      if (fnT > 0) { fnT -= dt; if (fnT <= 0) fnEl.hidden = true; }
      if (RACE.cd > 0 || RACE.done) { setTxt(eTime, RACE.done ? fmtT(RACE.done.total) : '0:00.0'); }
      else setTxt(eTime, fmtT(RACE.clk - RACE.go));
      setTxt(eLap, String(Math.min(LAPS, RACE.lapN + 1)));
      const pl = RACE.done ? RACE.done.place : racePlace();
      if (pl !== place) { if (place) kick(box, pl < place ? 'up' : 'down'); place = pl; setTxt(ePos, String(pl)); box.classList.toggle('p1', pl === 1); }
      tLb -= dt;
      if (tLb <= 0 && !lb.hidden) {
        tLb = .25;
        const me = raceProg();
        const rows = [{ me: true, p: me, name: t('TÚ'), col: '#ff1f3d' }, ...RACE.riv.list.map(r => ({ p: RACE.riv.prog(r), name: r.name, col: r.def.col }))].sort((a, b) => b.p - a.p);
        // cinco filas (con las diez taparía la barra de turbo): el líder y los que tienes alrededor
        const j0 = Math.max(1, Math.min(rows.findIndex(r => r.me) - 2, rows.length - 4));
        lb.innerHTML = rows.map((r, j) => j && (j < j0 || j >= j0 + 4) ? '' : `<li class="${r.me ? 'me' : ''}"><i style="background:${r.col}"></i>${j + 1} ${r.name}${j ? `<small>+${Math.max(0, Math.round(rows[0].p - r.p))} M</small>` : ''}</li>`).join('');
      }
    },
    hide() { box.hidden = cd.hidden = lb.hidden = end.hidden = spEl.hidden = fnEl.hidden = wrEl.hidden = true; box.classList.remove('final'); lastWr = ''; },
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
