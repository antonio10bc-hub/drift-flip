// Drift Flip · DOM del HUD.
export const $ = id => document.getElementById(id);
const NF = new Intl.NumberFormat('es-ES');
export const fmt = n => NF.format(Math.round(n));   // un formateador cacheado (toLocaleString crea uno por llamada)
// solo se toca el DOM si el valor cambia (cada escritura de texto/estilo puede forzar recálculo de estilos)
export const setTxt = (el, t) => { if (el._t !== t) { el._t = t; el.textContent = t; } };
export const setSty = (el, k, v) => { const c = el._s || (el._s = {}); if (c[k] !== v) { c[k] = v; el.style[k] = v; } };
