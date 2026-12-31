// Drift Flip · en qué sección se está ahora mismo, para medir cuánto se usa cada una (src/medir.js). Una sección nueva se añade aquí.
import { S, RACE, GR, LIVE } from './state.js';

export function createUsage({ mapEl, setEl, RND, garageEl, isRP, mine, METER, MENU, SEL, LATE }) {
  const USE = { section: '', driving: false, v: 0, phase: null, quality: 0 }; let recWas = false;
  function usage() {
    const rec = !!LIVE.CREATOR?.rec; if (rec && !recWas) METER.track('video_recorded', { con: 'creador' }); recWas = rec;
    const ini = LIVE.INI && !LIVE.INI.over ? LIVE.INI : null, panel = !setEl.hidden ? 'ajustes' : SEL.on ? LIVE.FIRST ? 'inicio' : 'mundo' : !LIVE.running ? 'instrucciones' : LIVE.PHOTO.ph ? 'foto' : LIVE.PHOTO.fly ? 'volar' : isRP() ? 'repeticion' : !mapEl.hidden ? 'menu_' + MENU.section : LIVE.CREATOR?.paused ? 'creador_panel' : !garageEl.hidden || GR.on ? 'taller' : '';
    USE.section = panel || (ini ? 'primera_partida' : LATE.TOUR.phase === 'cartel' ? 'guia' : RACE.on ? RACE.done ? 'carrera_meta' : 'carrera' : LIVE.RIV.ring ? 'duelo_cero' : LIVE.RIV.duel ? 'duelo' : LIVE.RETO.on ? 'reto' : LIVE.CREATOR?.on ? 'creador' : 'ciudad');
    USE.driving = !panel && mine(); USE.v = Math.hypot(S.vx, S.vz); USE.phase = ini ? ini.phase : null; USE.quality = RND.quality.level; return USE;
  }

  return { USE, usage };
}
