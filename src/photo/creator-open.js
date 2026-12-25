// Drift Flip · abrir el modo creador (J) y botones táctiles de la repetición.
import { SMOKE_COLS as smokeCols } from '../render/particles.js';
import { rnd } from '../core/math.js';
import { V } from '../core/vec.js';
import { $, fmt } from '../core/dom.js';
import { K, pressed, RACE, LIVE } from '../game/state.js';

export function createCreatorOpener({ canvas, RND, setLook, homeLook, nextFilt, resetFilt, CAR, car, applyLights, FXK, isRP, spawn, AU, SPDO, HFX }) {
  // ---------- modo creador (J): grabar vídeos para redes mientras juegas (src/photo/creator.js, cargado aparte la primera vez) ----------
  let crLoad = null;
  function openCreator() {
    if (LIVE.CREATOR) { LIVE.CREATOR.toggle(); return; }
    crLoad ??= import('./creator.js').then(m => {
      const raceBox = $('race'), cdBox = $('rcd');
      const carSet = () => { AU.setCar(CAR.cfg); if (LIVE.LIGHT_C) applyLights(LIVE.LIGHT_C); };
      LIVE.CREATOR = m.createCreator({
        glCanvas: canvas, setOut: RND.setOut, AU, CAR, FXK, isRP, replay: () => LIVE.REPLAY,
        filt: d => nextFilt(d), filtName: RND.filtName, resetLook: () => { resetFilt(); setLook(homeLook()); },
        // sin guardar ni tocar tu coche de cada clase; en una copa, otra clase la vuelve libre (sin aviso: saldría en el vídeo)
        loadCar: (cfg, random) => { if (random) CAR.random(true); else CAR.load(cfg, true); carSet(); if (RACE.on && RACE.cls && CAR.cfg.clase !== RACE.cls) RACE.cls = null; },
        restoreCar: cfg => { CAR.load(cfg); carSet(); },   // guarda: el aleatorio pudo dejar otro en driftflip.car
        swapFx: () => {   // al cambiar de coche: nube de humo y un «puf»
          const p = car.position; AU.sfx('puff', p.x, p.y, p.z); if (isRP()) return;
          for (let i = 0; i < 28; i++) spawn(smokeCols[i % 3], V(p.x + rnd(-1.6, 1.6), p.y + rnd(.2, 1.8), p.z + rnd(-2.2, 2.2)), V(rnd(-4, 4), rnd(1, 3.5), rnd(-4, 4)), rnd(.45, .8), rnd(.5, .95), { drag: 2.2, grow: true });
        },
        clearKeys: () => { for (const k in pressed) pressed[k] = false; for (const k in K) K[k] = false; },
        hud: () => ({   // lo que enseña el HUD de siempre, para dibujarlo en el vídeo
          spd: SPDO.value, pts: fmt(LIVE.score),
          ...HFX.video(),
          race: RACE.on && !raceBox.hidden ? `${$('rPos').textContent}${$('rSuf').textContent} ${raceBox.querySelector('.rp small').textContent} · ${raceBox.querySelector('.rl').textContent} · ${$('rTime').textContent}` : '',
          cd: RACE.on && !cdBox.hidden ? $('rcdN').textContent : '',
        }),
      });
      LIVE.CREATOR.toggle();
    }).catch(() => { crLoad = null; });
  }
  // botones de la repetición (móvil): ◀ ▶ fotograma a fotograma (mantener = avanza seguido), pausa y foto de ese instante
  {
    const rpc = $('rpc'); let hold = null;
    const act = a => { if (a === 'b' || a === 'f') LIVE.REPLAY.stepBy(a === 'b' ? -1 / 30 : 1 / 30); else if (a === 'p') LIVE.REPLAY.setPause(); else if (a === 'ph') LIVE.PHOTO.togglePhoto(true); };
    rpc.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); const a = b.dataset.a; act(a); AU.sfx('ui', 'click');
      if (a === 'b' || a === 'f') { clearInterval(hold); let n = 0; hold = setInterval(() => { if (++n > 6) act(a); }, 40); } });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) rpc.addEventListener(ev, () => { clearInterval(hold); hold = null; });
  }

  return { openCreator };
}
