// Drift Flip · pantalla de carga (#load en index.html, estilos en styles.css). Los rayos, el japonés, el brillo y la barra se mueven solo con transform:
// siguen vivos aunque el hilo principal esté montando la ciudad. game.js va contando por dónde va con stage().
// Tiene que ser el primer import de game.js: mientras carga se come las teclas y los toques, que aún no tienen quién los atienda.
const el = document.getElementById('load'), bar = el?.querySelector('.bar'), pc = el?.querySelector('.pc');
const fill = p => { if (!el) return; const n = Math.round(p * 100); bar.style.setProperty('--p', n + '%'); pc.textContent = n + ' %'; el.setAttribute('aria-valuenow', n); };
const EVS = ['keydown', 'keyup', 'pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'touchend', 'click', 'wheel', 'resize', 'blur', 'contextmenu'];
const eat = e => { e.stopImmediatePropagation(); if (e.type === 'keydown' && (e.code === 'Tab' || e.code === 'Space')) e.preventDefault(); };
for (const n of EVS) addEventListener(n, eat, { capture: true, passive: false });
export let loading = true;

// avance de 0 a 1; suelta el hilo un instante para que la barra se pinte. El azar del mundo (Math.random con semilla) no se entera de lo que corra entre medias
export async function stage(p, rand) {
  fill(p);
  const keep = Math.random; if (rand) Math.random = rand;
  await new Promise(r => { const t = setTimeout(r, 20); requestAnimationFrame(() => { clearTimeout(t); setTimeout(r); }); });   // (en una pestaña oculta no hay fotogramas: vale el reloj)
  Math.random = keep;
}
// el mundo ya se ve: fuera la pantalla de carga
export function loaded() {
  if (!loading) return; loading = false;
  for (const n of EVS) removeEventListener(n, eat, { capture: true });
  dispatchEvent(new Event('resize'));   // por si la ventana cambió mientras cargaba
  if (!el) return;
  fill(1); el.classList.add('out'); setTimeout(() => el.remove(), 450);
}
// el globo del menú, en otro hilo; si el navegador no deja, aquí mismo
export function loadGlobe(spots) {
  const here = () => import('../menu/globe.js').then(m => m.buildGlobe(spots));
  return new Promise((res, rej) => {
    let w; try { w = new Worker(new URL('../menu/globe-worker.js', import.meta.url), { type: 'module' }); } catch (e) { here().then(res, rej); return; }
    w.onmessage = e => { w.terminate(); res(e.data); };
    w.onerror = () => { w.terminate(); here().then(res, rej); };
    w.postMessage(spots);
  });
}
