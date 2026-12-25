// Drift Flip · lo que se puede pedir desde el menú: viajar a un barrio, el reto del día y compartir enlaces.
import { t } from '../i18n.js';
import { packRun, packCar, linkOf, sendLink } from '../share/share.js';
import { $ } from '../core/dom.js';
import { S, N, LIVE } from '../game/state.js';

export function createMenuActions({ zoneMsg, pop, STATS, ZNAME, METER, placeAt, LATE }) {
  function goReto(amigo) { LIVE.RIV.cancel(); LIVE.RETO.cancel(); LATE.MENU.toggle(false); S.combo = null; N.cur = N.run = N.guide = null; LIVE.RETO.go(S, amigo); }
  // compartir: el enlace se prepara antes, para que copiar o abrir la hoja del móvil salga en el mismo toque (el navegador lo exige)
  const SHARE = {
    run: async r => linkOf('r', await packRun({ ...r, name: STATS.name })), car: (n, c) => linkOf('c', packCar(n, c)),
    send: url => { const que = url.includes('#r=') ? 'reto' : 'coche'; METER.once('comparte-' + que); METER.track('link_shared', { que }); return sendLink(url, t(url.includes('#r=') ? '¿ME GANAS? MI FANTASMA TE ESPERA EN DRIFT FLIP' : 'MIRA MI COCHE DE DRIFT FLIP')); },
  };
  let rtsUrl = null;
  function retoReady(on) {   // tras una vuelta que se puede mandar, el botón sale solo unos segundos
    const b = $('rts'); b.hidden = true; rtsUrl = null; const r = on && LIVE.RETO.share(LIVE.RETO.last); if (!r) return;
    SHARE.run(r).then(u => { if ($('rtb').hidden || LIVE.RETO.on) return; rtsUrl = u; b.lastElementChild.textContent = LIVE.RETO.last ? 'DEVOLVER EL RETO' : 'RETAR A UN AMIGO'; b.hidden = false; }).catch(() => {});
  }
  $('rts').addEventListener('click', e => { e.stopPropagation(); $('rts').blur(); if (rtsUrl) SHARE.send(rtsUrl).then(r => { if (r === 'copied') pop('¡ENLACE COPIADO!', '#5ad06a'); }); });
  function goZone(z) { if (!LATE.BARRIOS.has(z)) return; METER.track('map_travel', { barrio: z }); LIVE.RIV.cancel(); LIVE.RETO.cancel(); placeAt(LIVE.RIV.meet(z, LIVE.ZFIRST[z].entry, LIVE.RETO.mark())); LIVE.RETO.arrive(S); S.combo = null; N.cur = N.run = N.guide = null; LATE.MENU.toggle(false); zoneMsg(ZNAME[z]); }

  return { goReto, SHARE, retoReady, goZone };
}
