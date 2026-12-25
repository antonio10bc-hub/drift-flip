// Sección ÁLBUM del menú del TAB: la caza (siluetas que se rellenan con tu foto) y todas tus fotos, con visor para descargar o borrar.
import { CAZA } from '../photo/caza.js';
import { icon } from '../hud/icons.js';
const NAME = Object.fromEntries(CAZA.map(c => [c.id, c.name]));

// box: donde se pinta · album: src/photo/album.js · alive(): sigue abierta esta sección · sfx · place(zona): cómo ir a verla en el mapa, o null si ahora no se puede
export function albumSection({ box, album, alive, sfx, place }) {
  let data = null, at = -1, big = '', ask = 0, run = 0;
  const when = id => new Date(id).toLocaleDateString(document.documentElement.lang === 'en' ? 'en-GB' : 'es-ES', { day: 'numeric', month: 'numeric', year: 'numeric' });
  const free = () => { if (big) URL.revokeObjectURL(big); big = ''; };
  function grid() {
    const { fotos, caza } = data, n = CAZA.filter(c => caza.has(c.id)).length;
    box.innerHTML = `<h3>LA CAZA <small>${n}/${CAZA.length}</small></h3><p class="mnh cz0">${n === CAZA.length ? '¡LAS TIENES TODAS!' : 'HAZLES UNA FOTO MIENTRAS CONDUCES (F O EL BOTÓN DE LA CÁMARA) Y LA SILUETA SE RELLENA CON ELLA'}</p>${CAZA.some(c => !caza.has(c.id) && c.zone && place(c.zone)) ? '<p class="mnh cz1">TOCA UNA SILUETA PARA VER DÓNDE BUSCAR</p>' : ''}<div class="cz">`
      + CAZA.map(c => { const h = caza.get(c.id); return h ? `<button class="g" data-hunt="${c.id}"><img alt="" src="${album.thumb('c' + c.id, h.thumb)}"><b>${c.name}</b></button>` : c.zone && place(c.zone) ? `<button class="h" data-zona="${c.zone}">${icon('hunt-' + c.id, 'hn')}<b>${c.clue}</b>${icon('map', 'ic mp')}</button>` : `<div class="h">${icon('hunt-' + c.id, 'hn')}<b>${c.clue}</b></div>`; }).join('')
      + `</div><h3>MIS FOTOS <small>${fotos.length}</small></h3>` + (fotos.length ? '<div class="fs">' + fotos.map((f, i) => `<button data-foto="${i}" aria-label="FOTO ${i + 1}"><img alt="" loading="lazy" src="${album.thumb('f' + f.id, f.thumb)}"></button>`).join('') + '</div>' : '<p class="mnh">AQUÍ SE GUARDAN SOLAS TODAS LAS FOTOS QUE HAGAS</p>');
  }
  async function view(i) {
    const f = data.fotos[i]; if (!f) return; at = i; ask = 0; const me = ++run;
    const nav = (d, l, p) => `<button class="fa ${d < 0 ? 'l' : 'r'}" data-go="${d}" aria-label="${l}"${data.fotos[i + d] ? '' : ' disabled'}>${icon(p)}</button>`;
    box.innerHTML = `<div class="fv2"><div class="fi">${nav(-1, 'FOTO ANTERIOR', 'arrow-left')}<img alt="" src="${album.thumb('f' + f.id, f.thumb)}">${nav(1, 'FOTO SIGUIENTE', 'arrow-right')}</div>`
      + `<div class="fc"><p><b>${f.place}</b><small>${when(f.id)}</small>${f.hits.map(h => NAME[h] ? `<i>${NAME[h]}</i>` : '').join('')}</p><span><button class="mnk" data-back="1">VOLVER</button><button class="mnk" data-del="1">BORRAR</button><button class="mnk red" data-dl="1">DESCARGAR</button></span></div></div>`;
    const b = await album.image(f.id).catch(() => null); if (me !== run || !alive() || !b) return;
    free(); big = URL.createObjectURL(b); const im = box.querySelector('.fi img'); if (im) im.src = big;
  }
  const back = () => { run++; at = -1; free(); grid(); };
  const S = {
    async render() {
      at = -1; free(); const me = ++run; box.innerHTML = '';
      try { const d = await album.load(); if (me !== run || !alive()) return; data = d; grid(); }
      catch { if (me === run && alive()) box.innerHTML = '<p class="mnh">ESTE NAVEGADOR NO DEJA GUARDAR FOTOS: SE DESCARGAN AL HACERLAS</p>'; }
    },
    async click(d, b) {
      if (!data) return;
      if (d.zona) { sfx('click'); place(d.zona)?.(); }
      else if (d.foto) { view(+d.foto); sfx('click'); }
      else if (d.hunt) { const i = data.fotos.findIndex(f => f.id === data.caza.get(d.hunt).foto); if (i >= 0) { view(i); sfx('click'); } }   // (si borraste esa foto, queda el recorte)
      else if (d.go) { view(at + +d.go); sfx('click'); }
      else if (d.back) { back(); sfx('click'); }
      else if (d.dl) { const f = data.fotos[at], p = await album.image(f.id).catch(() => null); if (p) album.send(album.file(p, f.id)); }
      else if (d.del) {
        if (!ask) { ask = 1; b.textContent = '¿BORRAR?'; b.classList.add('red'); return; }   // dos toques: no se puede deshacer
        const i = at, f = data.fotos[i]; try { await album.del(f.id); } catch { return; }
        sfx('del'); data.fotos.splice(i, 1); if (!alive()) return; if (data.fotos.length) view(Math.min(i, data.fotos.length - 1)); else back();
      }
    },
    key(e) {
      if (at < 0) return false;
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { e.preventDefault(); const i = at + (e.code === 'ArrowLeft' ? -1 : 1); if (data.fotos[i]) { view(i); sfx('click'); } return true; }
      return false;
    },
    back() { if (at < 0) return false; back(); sfx('click'); return true; },   // Escape: del visor a la lista
  };
  return S;
}
