// Sección CARRERA del menú del TAB: la pausa de una carrera. Por dónde vais en el plano, lo que pide cada medalla y qué hacer ahora: seguir, repetir, otro circuito o la ciudad.
import { icon } from '../hud/icons.js';
export function raceSection({ box, race, fmtT, medals, medalC }) {
  function draw(cv, I) {   // el circuito entero, girado para que llene el hueco; tú, en rojo y con halo
    const L = I.line, x = cv.getContext('2d'), W = cv.width = 900, H = cv.height = 640; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const p of L) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
    const w = x1 - x0, h = z1 - z0, turn = h > w, k = Math.min((W - 130) / (turn ? h : w), (H - 130) / (turn ? w : h)), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    const P = (X, Z) => turn ? [W / 2 + (Z - mz) * k, H / 2 - (X - mx) * k] : [W / 2 - (X - mx) * k, H / 2 - (Z - mz) * k];
    x.fillStyle = '#18181b'; x.fillRect(0, 0, W, H); x.fillStyle = '#26262c'; for (let i = 0; i < W; i += 16) for (let j = 0; j < H; j += 16) { x.beginPath(); x.arc(i + 8, j + 8, 2.6, 0, 7); x.fill(); }
    x.lineJoin = x.lineCap = 'round'; for (const [lw, c] of [[34, '#111'], [24, '#fff'], [14, '#3a3a46']]) { x.lineWidth = lw; x.strokeStyle = c; x.beginPath(); L.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...P(p.x, p.z))); x.closePath(); x.stroke(); }
    { const [a, b] = P(I.start.x, I.start.z), q = 9; x.fillStyle = '#111'; x.fillRect(a - q * 2 - 4, b - q * 2 - 4, q * 4 + 8, q * 4 + 8); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#111' : '#fff'; x.fillRect(a - q * 2 + i * q, b - q * 2 + j * q, q, q); } }
    const dot = (c, r, col) => { const [a, b] = P(c.x, c.z); x.beginPath(); x.arc(a, b, r, 0, 7); x.fillStyle = col; x.fill(); x.lineWidth = 5; x.strokeStyle = '#111'; x.stroke(); return [a, b]; };
    for (const r of I.rivals) dot(r, 11, r.col); const [a, b] = dot(I.me, 17, '#ff1f3d'); x.lineWidth = 5; x.strokeStyle = '#fff'; x.beginPath(); x.arc(a, b, 26, 0, 7); x.stroke();
  }
  const act = { seguir: () => race.resume(), otra: () => race.again(), mundo: () => race.world(), ciudad: () => race.city() };
  return {
    render() {
      const I = race.info(), next = [3, 2, 1].find(m => !I.medal || m < I.medal);
      box.innerHTML = `<div class="rtd crr"><div class="rtp"><canvas></canvas></div><div class="ri2"><h3 style="--c:${I.medal ? medalC[I.medal] : 'var(--red)'}"><span>${I.name}</span><small>${I.mode}</small></h3>`
        + `<dl><div><dt>VUELTA</dt><dd>${I.lap}/${I.laps}</dd></div><div><dt>PUESTO</dt><dd>${I.place}<i>º</i></dd></div></dl>`
        + `<ul class="crm">${[3, 2, 1].map(m => `<li class="${I.medal && I.medal <= m ? 'g' : ''}${m === next ? ' t' : ''}" style="--mc:${medalC[m]}">${icon('medal-' + m)}<span>${medals[m]}</span><b>${fmtT(I.mt[m - 1])}</b></li>`).join('')}</ul>`
        + (I.best != null ? `<p class="mnh">TU MEJOR CARRERA AQUÍ <b>${fmtT(I.best)}</b></p>` : '')
        + `<button class="mnk red" data-r="seguir">SEGUIR</button><button class="mnk" data-r="otra">REINICIAR CARRERA</button><div class="crd"><button class="mnk" data-r="mundo">OTRO CIRCUITO</button><button class="mnk" data-r="ciudad">IR A LA CIUDAD</button></div></div></div>`;
      draw(box.querySelector('canvas'), I);
    },
    click: d => act[d.r]?.(),
    key(e) { if (e.code === 'Enter' && document.activeElement?.tagName !== 'BUTTON') { race.resume(); return true; } if (e.code === 'KeyP') { race.again(); return true; } return false; },
  };
}
