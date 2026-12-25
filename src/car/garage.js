// Drift Flip · el taller (G): pestañas, piezas, muestras de color y MIS COCHES.
import { icon } from '../hud/icons.js';
import { MOB } from '../input/mobile.js';
import { VEH } from './car-oddballs.js';
import { PAL } from './paint.js';
import { MODULES, TUNE_PTS } from './modules.js';
import { TABS, ORDER, DEFAULT, CLASES, CLS_KEYS, FACTORY, okIn, nameOf, norm } from './classes.js';
import { TRY_TOTAL, markTried, triedN, carCode, codeCar } from './car-code.js';

// ---------- taller: pestañas por categoría, ◀ ▶ por pieza, muestras de color (tecla G lo abre/cierra) ----------
// teclas del taller (ayuda plegable, con el mismo estilo que el menú H)
const HELP = [['G', 'CERRAR'], ['MAYÚS+1-4', 'CLASE'], ['1-8', 'PESTAÑA'], ['↑↓', 'PIEZA'], ['←→', 'CAMBIAR'], ['Z', 'DESHACER'], ['ARRASTRAR', 'VISTA'], ['RUEDA', 'ZOOM'], ['WASD', 'PROBAR'], ['Q E', 'TRUCO'], ['B', 'CLAXON']];
const TAB_IC = ['car', 'aero', 'tyre', 'paint', 'sticker', 'headlight', 'wheel', 'engine'];   // icono de cada pestaña del taller
const CALL = '<span class="ho" aria-hidden="true"><i></i><em>¡PRUEBA TU SUERTE!</em></span>';   // la llamada de la primera vez (src/car/garage-intro.js)
export function makeGarage(C, snap, hooks = {}) {   // snap(cfg) -> dataURL con la miniatura del coche; hooks: { sfx(nombre), change() }
  const sfx = n => hooks.sfx && hooks.sfx(n), changed = () => hooks.change && hooks.change();
  const el = document.createElement('div');
  el.id = 'garage'; el.className = 'hud box'; el.hidden = true;
  document.body.append(el);
  // combinaciones guardadas (en este navegador)
  let presets = []; try { presets = JSON.parse(localStorage.getItem('driftflip.presets') || '[]').map(p => ({ name: p.name, cfg: norm(p.cfg), ...(p.fav ? { fav: 1 } : {}) })); } catch {}
  const savePresets = () => { try { localStorage.setItem('driftflip.presets', JSON.stringify(presets)); } catch {} };
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const hex = c => '#' + c.toString(16).padStart(6, '0');
  let tab = 0, row = 0, pv = null, styleMsg = '', styleT = 0, fcl = 'all', ren = -1, cpd = -1, delAsk = -1, delT = 0, helpOn = false; const hist = [];
  try { helpOn = localStorage.getItem('driftflip.ayudaTaller') === '1'; } catch {}   // plegada hasta que la abras
  // filas de la pestaña: fuera las que la clase deja en una sola pieza (en las rarezas, casi todo lo de forma) y los textos de las rarezas
  const rowKeys = () => { const cl = C.cfg.clase; return TABS[tab][1].filter(k => !(MODULES[k].text ? cl === 'rarezas' : (CLASES[cl].p[k]?.length ?? 2) < 2)); };
  const setTab = i => { tab = i; row = 0; sfx('click'); hooks.tab && hooks.tab(i); };   // la cámara enfoca la zona de la pestaña
  const saved = () => presets.some(p => same(p.cfg, C.cfg));
  // vista previa al pasar el ratón por ◀ ▶ o por una muestra de color: se monta sin guardar y vuelve al salir
  const unpv = () => { if (pv) { C.load(JSON.parse(pv), true); pv = null; } };
  el.addEventListener('pointerover', e => {
    if (e.pointerType === 'touch') return; const b = e.target.closest('button[data-k][data-v]'); if (!b) return;   // solo muestras de color: en ◀ ▶ la vista previa parecía que la pieza cambiaba sola
    const k = b.dataset.k; if (MODULES[k].tune || MODULES[k].text) return;
    const base = pv ? JSON.parse(pv) : C.cfg, v = b.dataset.v;
    if (v == null || v === base[k]) return; if (!pv) pv = JSON.stringify(C.cfg); C.load({ ...JSON.parse(pv), [k]: v }, true);
  });
  el.addEventListener('pointerout', e => { const b = e.target.closest('button[data-k][data-v]'); if (b && !b.contains(e.relatedTarget)) unpv(); });
  const push = () => { hist.push(JSON.stringify(C.cfg)); if (hist.length > 40) hist.shift(); };
  const apply = (k, v) => { const before = JSON.stringify(C.cfg); if (C.set(k, v)) { hist.push(before); if (hist.length > 40) hist.shift(); sfx('part'); changed(); return true; } sfx('click'); return false; };
  const cyc = (k, d) => { const before = JSON.stringify(C.cfg); C.cycle(k, d); if (JSON.stringify(C.cfg) !== before) { hist.push(before); if (hist.length > 40) hist.shift(); sfx('part'); changed(); } };
  const selCls = cl => { const before = JSON.stringify(C.cfg); if (C.setClase(cl)) { hist.push(before); if (hist.length > 40) hist.shift(); sfx('part'); changed(); hooks.clase && hooks.clase(cl); } else sfx('click'); };
  const undo = () => { if (!hist.length) return; C.load(JSON.parse(hist.pop())); sfx('del'); changed(); };
  let bdAt = '', bdRow = 0;   // pestaña+clase y fila del último pintado: si no cambian, el panel conserva su scroll
  const render = () => {
    if (!pv) markTried(C.cfg);
    const keys = rowKeys(), used = ORDER.filter(q => MODULES[q].tune).reduce((s, q) => s + +C.cfg[q], 0); row = Math.max(0, Math.min(row, keys.length - 1));
    const cl = C.cfg.clase, RND = `<button data-r="1">${CALL}<span>${styleMsg || 'ALEATORIO'}</span></button>`;
    if (MOB) {   // móvil: solo las clases arriba y ALEATORIO abajo (sin pestañas, MIS COCHES ni vista previa)
      el.innerHTML = '<div class="cl">' + CLS_KEYS.map(c => `<button data-cl="${c}" class="${c === cl ? 'on' : ''}">${CLASES[c].label}</button>`).join('') + '<button data-x="1" aria-label="CERRAR">' + icon('close') + '</button></div>'
        + `<div class="ft">${RND}</div>`;
      return;
    }
    const at = tab + cl, top = at === bdAt ? el.querySelector('.bd')?.scrollTop || 0 : 0;
    el.innerHTML = `<div class="hd"><h2>TALLER</h2>${saved() ? '' : '<button class="ns" data-ns="1">● SIN GUARDAR</button>'}<button data-x="1" aria-label="CERRAR">${icon('close')}</button></div>`
      + '<div class="cl">' + CLS_KEYS.map(c => `<button data-cl="${c}" class="${c === cl ? 'on' : ''}">${CLASES[c].label}</button>`).join('') + '</div><hr>'
      + '<div class="tb">' + TABS.map((t, i) => `<button data-tab="${i}" class="${i === tab ? 'on' : ''}">${icon(TAB_IC[i])}<small>${i + 1}</small><b class="tip">${t[0]}</b></button>`).join('') + `</div><h3 class="tn">${TABS[tab][0]}</h3><hr><div class="bd">`
      + keys.map((k, i) => {
        const M = MODULES[k], s = i === row ? ' s' : '';
        if (M.text) return `<div class="rc${s}"><span class="nm">${M.label}</span><input data-t="${k}" maxlength="${M.text}" value="${esc(C.cfg[k])}" placeholder="SIN TEXTO" autocomplete="off"></div>`;
        if (M.tune) return `<div class="tu${s}"><span class="nm">${M.label}</span><button data-k="${k}" data-d="-1">−</button><span class="bar">${'■'.repeat(+C.cfg[k])}${'□'.repeat(4 - +C.cfg[k])}</span><button data-k="${k}" data-d="1">+</button></div>`;
        if (M.color) { const sw = M.sw || PAL; return `<div class="rc${s}"><span class="nm">${M.label}<br><span class="v">${nameOf(k, C.cfg[k])}</span></span><div class="sw">` + Object.keys(M.v).sort((a, b) => (sw[b] == null) - (sw[a] == null)).map(v => sw[v] == null
          ? `<button data-k="${k}" data-v="${v}" class="${C.cfg[k] === v ? 'on' : ''}" title="${nameOf(k, v)}" style="background:#ddd;color:#111">${v === 'auto' ? 'A' : icon('close')}</button>`
          : `<button data-k="${k}" data-v="${v}" class="${C.cfg[k] === v ? 'on' : ''}" title="${nameOf(k, v)}" style="background:${hex(sw[v])}"></button>`).join('') + '</div></div>'; }
        const ks = Object.keys(M.v).filter(v => okIn(cl, k, v));
        return `<div class="r${s}"><span class="nm">${M.label}</span><button data-k="${k}" data-d="-1" aria-label="Anterior">${icon('arrow-left')}</button><span class="v">${nameOf(k, C.cfg[k])}</span><button data-k="${k}" data-d="1" aria-label="Siguiente">${icon('arrow-right')}</button><span class="n">${ks.indexOf(C.cfg[k]) + 1}/${ks.length}</span></div>`;
      }).join('') + (keys.length ? '' : '<p>ESTE VEHÍCULO NO LLEVA PIEZAS DE ESTA PESTAÑA</p>')
      + `<div class="pz"><span>PIEZAS PROBADAS DE ${CLASES[cl].label}</span><b>${triedN(cl)}/${TRY_TOTAL[cl]}</b><i style="width:${Math.round(triedN(cl) / TRY_TOTAL[cl] * 100)}%"></i></div>`
      + (keys.includes('tDer') ? `<p>PUESTA A PUNTO: ${TUNE_PTS - used} PUNTOS LIBRES · SUBIR UNO OBLIGA A BAJAR OTRO</p>` : '')
      + (keys.includes('cabina') && C.cfg.lunas !== 'claras' && C.cfg.techo !== 'descapotable' && !['serie'].includes(C.cfg.cabina) ? '<p>EL INTERIOR SE VE CON LUNAS CLARAS O DESCAPOTABLE</p>' : '')
      + '</div>'
      + `<div class="ft">${RND}<button data-u="1"${hist.length ? '' : ' disabled'}>DESHACER (Z)</button></div>`
      + `<div class="hl${helpOn ? '' : ' off'}"><button data-help="1">TECLAS ${helpOn ? '▾' : '▸'}</button>`
      + (helpOn ? '<div>' + HELP.map(([k, t]) => `<span><b>${k}</b> ${t}</span>`).join('') + '</div>' : '') + '</div>';
    const bd = el.querySelector('.bd'); bd.scrollTop = top;
    if (at === bdAt && row !== bdRow) bd.children[row]?.scrollIntoView({ block: 'nearest' });   // con el teclado, la fila elegida siempre a la vista
    bdAt = at; bdRow = row;
  };
  // ---- submenú MIS COCHES: tarjetas con miniatura; clic para ponértelo, otro clic para quitarlo ----
  const sub = document.createElement('div'); sub.id = 'mycars'; sub.className = 'hud box'; sub.hidden = true;
  document.body.append(sub);
  // miniaturas: se cachean, y las que faltan se hacen de una en una (una por fotograma) para que abrir MIS COCHES no dé un tirón
  const thumbs = new Map(), wait = new Map(); let pumping = false;
  const thumb = cfg => { const k = JSON.stringify(cfg); if (thumbs.has(k)) return `src="${thumbs.get(k)}"`; if (!wait.has(k)) wait.set(k, cfg); return `data-tk="${encodeURIComponent(k)}"`; };
  const pump = () => {
    const [k, cfg] = wait.entries().next().value || []; if (!k || sub.hidden) { pumping = false; return; }
    wait.delete(k); if (thumbs.size > 120) thumbs.clear(); thumbs.set(k, snap ? snap(cfg) : '');
    for (const im of sub.querySelectorAll('img[data-tk]')) if (decodeURIComponent(im.dataset.tk) === k) { im.src = thumbs.get(k); im.removeAttribute('data-tk'); }
    if (wait.size) requestAnimationFrame(pump); else pumping = false;
  };
  let sel = null, prevCfg = null, copied = false;   // tarjeta puesta y coche que llevabas antes de elegirla
  const star = c => c.clase === 'rarezas' && VEH[c.cuerpo]?.real ? icon('star', 'star') : '';   // deportivos de verdad (car-oddballs.js)
  const same = (a, b) => a.clase === b.clase && ORDER.every(k => a[k] === b[k]);
  const renderSub = () => {
    if (sel !== null && (!presets[sel] || !same(presets[sel].cfg, C.cfg))) sel = null;
    if (sel === null) { const i = presets.findIndex(p => same(p.cfg, C.cfg)); if (i >= 0) sel = i; }
    const okC = c => fcl === 'all' || c.clase === fcl;
    sub.innerHTML = `<h2>MIS COCHES <small>${saved() ? '' : '<i>● SIN GUARDAR</i> '}(${presets.length})</small></h2>`
      + `<div class="fc"><button data-fc="all" class="${fcl === 'all' ? 'on' : ''}">TODOS</button>` + CLS_KEYS.map(c => `<button data-fc="${c}" class="${fcl === c ? 'on' : ''}">${CLASES[c].label}</button>`).join('') + '</div>'
      + '<div class="sv"><input id="gname" maxlength="18" placeholder="NOMBRE DEL COCHE ACTUAL" autocomplete="off"><button data-save="1">GUARDAR</button></div>'
      + `<div class="sv cd"><input id="gcode" placeholder="PEGA AQUÍ UN CÓDIGO DF-…" autocomplete="off" spellcheck="false"><button data-load="1">CARGAR</button><button data-copy="1">${copied ? '¡COPIADO!' : 'COPIAR EL MÍO'}</button></div>`
      + (presets.some(p => okC(p.cfg)) ? '<div class="g">' + presets.map((p, i) => okC(p.cfg) ? `<div class="c${i === sel ? ' on' : ''}" data-pick="${i}"><img alt="" ${thumb(p.cfg)}><b class="cls">${CLASES[p.cfg.clase].label}</b>${star(p.cfg)}`
          + (i === ren ? `<input class="rn" data-rn="${i}" maxlength="18" value="${esc(p.name)}" autocomplete="off">` : `<span>${esc(p.name)}</span>`)
          + (i === delAsk ? `<div class="ac ask"><button data-delok="${i}">¿BORRAR?</button><button data-delno="1">NO</button></div></div>`
            : `<div class="ac"><button data-ren="${i}" aria-label="RENOMBRAR">${icon('edit')}</button><button data-cp="${i}">${i === cpd ? '¡COPIADO!' : 'CÓDIGO'}</button><button data-del="${i}" aria-label="QUITAR">${icon('close')}</button></div></div>`) : '').join('') + '</div>'
        : presets.length ? '<p>NINGUNO DE ESTA CLASE</p>' : '<p>AÚN NO HAS GUARDADO NINGUNO: MONTA UN COCHE Y PULSA GUARDAR</p>')
      + '<h3>DE FÁBRICA</h3><div class="g">' + FACTORY.map((p, i) => !okC(p.cfg) ? '' : `<div class="c f${same(p.cfg, C.cfg) ? ' on' : ''}" data-fab="${i}"><img alt="" ${thumb(p.cfg)}><b class="cls">${CLASES[p.cfg.clase].label}</b>${star(p.cfg)}<span>${esc(p.name)}</span></div>`).join('') + '</div>'
      + '<p>CLIC EN UN COCHE PARA PONÉRTELO · OTRO CLIC PARA QUITARLO</p>';
    if (wait.size && !pumping) { pumping = true; requestAnimationFrame(pump); }
  };
  sub.addEventListener('click', e => {
    unpv();
    const t = e.target; if (t.dataset.rn) return; const d = (t.closest('button') || t.closest('[data-pick]') || t.closest('[data-fab]') || {}).dataset; if (!d) return;
    const ask = delAsk; delAsk = -1; clearTimeout(delT);   // cualquier otro clic cancela la confirmación de borrar
    if (d.del) { delAsk = +d.del; sfx('click'); renderSub(); delT = setTimeout(() => { delAsk = -1; if (!sub.hidden) renderSub(); }, 4000); return; }
    if (d.delno) { sfx('click'); renderSub(); return; }
    if (ask >= 0 && !d.delok) { renderSub(); if (t.closest('[data-pick]')) return; }
    if (d.fc) { fcl = d.fc; sfx('click'); renderSub(); return; }
    if (d.ren) { ren = +d.ren; sfx('click'); renderSub(); const inp = sub.querySelector('.rn'); inp?.focus(); inp?.select(); return; }
    if (d.cp) { const i = +d.cp; navigator.clipboard?.writeText(carCode(presets[i].cfg)).catch(() => {}); cpd = i; sfx('save'); renderSub(); setTimeout(() => { if (cpd === i) { cpd = -1; if (!sub.hidden) renderSub(); } }, 1400); return; }
    if (d.fab !== undefined) { push(); C.load(FACTORY[+d.fab].cfg); sel = null; prevCfg = null; sfx('part'); changed(); hooks.clase && hooks.clase(C.cfg.clase); renderSub(); render(); return; }
    if (d.save) { save(); return; }
    if (d.copy) { const code = carCode(C.cfg), inp = sub.querySelector('#gcode'); inp.value = code; inp.select(); navigator.clipboard?.writeText(code).catch(() => {}); copied = true; sfx('save'); renderSub(); setTimeout(() => { copied = false; if (!sub.hidden) renderSub(); }, 1600); sub.querySelector('#gcode').value = code; return; }
    if (d.load) { const inp = sub.querySelector('#gcode'), c = codeCar(inp.value); if (!c) { inp.value = ''; inp.placeholder = 'CÓDIGO NO VÁLIDO'; sfx('click'); return; } push(); C.load(c); sel = null; prevCfg = null; sfx('part'); changed(); hooks.clase && hooks.clase(C.cfg.clase); renderSub(); render(); return; }
    if (d.delok) { const i = +d.delok; presets.splice(i, 1); savePresets(); sfx('del'); if (sel === i) sel = null; else if (sel > i) sel--; }
    else if (d.pick !== undefined) {
      const i = +d.pick; push();
      if (sel !== null && !(presets[sel] && same(presets[sel].cfg, C.cfg))) sel = null;   // lo has retocado: ya no cuenta como puesto
      if (sel === i) { C.load(prevCfg || DEFAULT); sel = null; prevCfg = null; }   // deseleccionar: vuelves al coche que llevabas
      else { if (sel === null) prevCfg = { ...C.cfg }; C.load(presets[i].cfg); sel = i; }
      sfx('part'); changed();
    }
    renderSub(); render();
  });
  for (const box of [sub, el]) {
    box.addEventListener('keydown', e => { if (e.target.tagName !== 'INPUT') return; e.stopPropagation(); if (e.target.dataset.rn) { if (e.key === 'Enter') e.target.blur(); else if (e.key === 'Escape') { ren = -1; renderSub(); } return; } if (e.key === 'Enter') { if (box === sub) { if (e.target.id === 'gcode') sub.querySelector('[data-load]').click(); else save(); } else e.target.blur(); } if (e.key === 'Escape') e.target.blur(); });
    box.addEventListener('keyup', e => { if (e.target.tagName === 'INPUT') e.stopPropagation(); });
  }
  sub.addEventListener('focusout', e => { const i = e.target.dataset?.rn; if (i === undefined || ren !== +i) return; const n = e.target.value.trim().toUpperCase(); if (n && presets[i]) { presets[i].name = n; savePresets(); sfx('save'); } ren = -1; renderSub(); });   // renombrar: Enter o clic fuera
  el.addEventListener('input', e => { const k = e.target.dataset.t; if (!k) return; const before = JSON.stringify(C.cfg); if (C.set(k, e.target.value)) { hist.push(before); changed(); } });
  el.addEventListener('change', e => { if (e.target.dataset.t) { e.target.value = C.cfg[e.target.dataset.t]; sfx('save'); } });
  const save = () => {
    const inp = sub.querySelector('#gname'), name = (inp.value.trim() || 'COCHE ' + (presets.length + 1)).toUpperCase();
    const i = presets.findIndex(p => p.name === name), item = { name, cfg: { ...C.cfg }, ...(presets[i]?.fav ? { fav: 1 } : {}) };
    if (i >= 0) presets[i] = item; else presets.push(item); savePresets(); sel = i >= 0 ? i : presets.length - 1; prevCfg = null; sfx('save'); renderSub(); render();
  };
  let outT = 0;
  const toggle = on => {   // MIS COCHES siempre abierto a la derecha; los dos paneles entran y salen deslizando por los lados
    clearTimeout(outT); el.classList.remove('out'); sub.classList.remove('out');
    if (on) { el.hidden = false; sub.hidden = MOB; document.body.classList.add('garage'); render(); renderSub(); return; }
    unpv(); ren = -1; document.body.classList.remove('garage');
    if (el.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) { el.hidden = sub.hidden = true; return; }
    el.classList.add('out'); sub.classList.add('out');   // animación de salida; luego se ocultan de verdad
    outT = setTimeout(() => { el.hidden = sub.hidden = true; el.classList.remove('out'); sub.classList.remove('out'); }, 200);
  };
  const onClick = e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset; unpv();
    if (d.x) { toggle(false); return; }
    if (d.tab) setTab(+d.tab);
    else if (d.ns) { sub.querySelector('#gname')?.focus(); sfx('click'); return; }
    else if (d.help) { helpOn = !helpOn; try { localStorage.setItem('driftflip.ayudaTaller', helpOn ? '1' : '0'); } catch {} sfx('click'); }
    else if (d.cl) selCls(d.cl);
    else if (d.r) { push(); const st = C.random(); hooks.random?.(); sfx('rnd'); changed(); if (st) { styleMsg = 'ESTILO ' + st; clearTimeout(styleT); styleT = setTimeout(() => { styleMsg = ''; render(); }, 2200); } }
    else if (d.u) undo();
    else if (d.k) { row = Math.max(0, rowKeys().indexOf(d.k)); if (d.v) apply(d.k, d.v); else if (MODULES[d.k].tune) apply(d.k, String(+C.cfg[d.k] + +d.d)); else cyc(d.k, +d.d); }
    render(); if (!sub.hidden) renderSub(); b.blur();
  };
  el.addEventListener('click', onClick);
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    if (e.code === 'KeyG') { toggle(el.hidden || el.classList.contains('out')); return; }
    if (el.hidden) return;
    unpv();   // con el ratón encima de una muestra, el teclado cambiaba el coche de vista previa y al salir se perdía el cambio
    const keys = rowKeys(), k = keys[row], M = MODULES[k];
    const dg = e.code.match(/^Digit([1-8])$/);
    if (e.shiftKey && (dg || e.code === 'ArrowLeft' || e.code === 'ArrowRight')) {   // MAYÚS + 1-4 o ←→: clase
      e.preventDefault(); const i = CLS_KEYS.indexOf(C.cfg.clase), n = CLS_KEYS.length;
      const to = dg ? +dg[1] - 1 : (i + (e.code === 'ArrowLeft' ? -1 : 1) + n) % n; if (to < n) selCls(CLS_KEYS[to]);
    }
    else if (dg) setTab(+dg[1] - 1);
    else if (e.code === 'ArrowUp' || e.code === 'ArrowDown') { e.preventDefault(); if (keys.length) row = (row + (e.code === 'ArrowUp' ? -1 : 1) + keys.length) % keys.length; sfx(e.code === 'ArrowUp' ? 'prev' : 'next'); }
    else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
      e.preventDefault(); const dir = e.code === 'ArrowLeft' ? -1 : 1;
      if (!M) return;
      if (M.text) { el.querySelector(`input[data-t="${k}"]`)?.focus(); return; }
      if (M.tune) apply(k, String(+C.cfg[k] + dir)); else cyc(k, dir);
    }
    else if (e.code === 'KeyZ') undo();
    else return;
    render(); if (!sub.hidden) renderSub();
  });
  el.close = () => toggle(false);
  el.cars = {   // para la sección GARAJE del menú (src/menu/menu.js)
    list: () => presets, factory: FACTORY, worn: c => same(c, C.cfg), open: () => toggle(true),
    thumb: c => { const k = JSON.stringify(c); if (!thumbs.has(k)) { if (thumbs.size > 120) thumbs.clear(); thumbs.set(k, snap(c)); } return thumbs.get(k); },
    wear: c => { push(); C.load(c); sel = prevCfg = null; sfx('part'); changed(); },
    fav: i => { const p = presets[i]; if (p.fav) delete p.fav; else p.fav = 1; savePresets(); },
    add: (name, cfg) => { if (presets.some(p => same(p.cfg, cfg))) return; let n = 1, k = name.slice(0, 18); while (presets.some(p => p.name === k)) k = name.slice(0, 15) + ' ' + ++n; presets.push({ name: k, cfg: { ...cfg } }); savePresets(); },   // el que llega por un enlace
    remove: i => { presets.splice(i, 1); savePresets(); sfx('del'); if (sel === i) sel = null; else if (sel > i) sel--; },
    save: () => { let n = presets.length + 1; while (presets.some(p => p.name === 'COCHE ' + n)) n++; presets.push({ name: 'COCHE ' + n, cfg: { ...C.cfg } }); savePresets(); sfx('save'); },
  };
  return el;
}
