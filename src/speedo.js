// Velocidad y turbo en una sola placa, abajo a la izquierda: el número es la velocidad y las barras, la carga del turbo (DISENO.md §17.10).
// Blanco: cargando. Amarillo: nivel 1, ya se puede soltar. Rojo: nivel 2, al máximo. Gris: toca esperar. Azul claro: rebufo.
const N = 16, X0 = 30, DX = 16.2;
export function createSpeedo(el, { lo, hi }) {   // lo y hi: dónde empiezan los niveles 1 y 2, de 0 a 1
  const f = i => (i + 1) / N, lv = i => f(i) > hi ? 'b2' : f(i) > lo ? 'b1' : 'b0', first = v => { let i = 0; while (f(i) <= v) i++; return X0 + i * DX; };
  const bar = i => { const h = 14 + i * 2.5; return `<path class="${lv(i)}" d="M${(X0 + i * DX).toFixed(1)} 66h11.5l${(h * .22).toFixed(1)}-${h}h-11.5z"/>`; };
  el.innerHTML = `<svg viewBox="0 0 330 150" aria-hidden="true"><path class="sh" d="M21 12H329L303 150H-1z"/><path class="bg" d="M24 2H326L300 140H2z"/><g class="bs">${Array.from({ length: N }, (_, i) => bar(i)).join('')}</g>`
    + `<path class="l1" d="M${first(lo)} 71H${first(hi) - 5}"/><path class="l2" d="M${first(hi)} 71H${X0 + N * DX - 5}"/><g transform="skewX(-10)"><text class="v" x="188" y="129">0</text><text class="u" x="196" y="107">KM/H</text><text class="t" x="196" y="128">TURBO</text></g></svg>`;
  const [bs, v, t] = ['.bs', '.v', '.t'].map(q => el.querySelector(q)), bars = [...bs.children];
  let sp = 0, on = 0, cls = '', txt = 'TURBO';
  return {   // solo toca el DOM cuando algo cambia
    get value() { return sp; },
    speed(k) { if (k !== sp) { sp = k; v.textContent = k; } },
    turbo(k, state, label) {
      const n = Math.max(0, Math.min(N, Math.ceil(k * N - .001)));
      if (n !== on) { for (let i = Math.min(n, on); i < Math.max(n, on); i++) bars[i].classList.toggle('on', i < n); on = n; }
      if (state !== cls) { if (cls) el.classList.remove(cls); if (state) el.classList.add(state); cls = state; }
      if (label !== txt) { txt = label; t.textContent = label; }
    },
  };
}
