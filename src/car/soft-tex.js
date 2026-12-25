// Drift Flip · texturas calculadas de manchas suaves: el haz de los faros y la sombra del coche
import * as THREE from 'three';

// textura del haz de faros en el suelo (compartida entre el jugador y el tráfico de noche)
export function makeBeamTex() {
  const W = 32, H = 64, d = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = y / (H - 1), hw = .12 + .88 * v, u = Math.abs(x + .5 - W / 2) / (W / 2), i = (y * W + x) * 4;
    d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * Math.max(0, 1 - u / hw) ** .8 * (1 - v) ** 1.4 * Math.min(1, v * 6)); }
  const t = new THREE.DataTexture(d, W, H); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

// sombra suave: mancha redondeada que se difumina en el borde, más oscura bajo las ruedas
export function makeShadowTex() {
  const W = 32, H = 64, d = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = (x + .5) / W * 2 - 1, v = (y + .5) / H * 2 - 1, i = (y * W + x) * 4;
    let a = Math.max(0, Math.min(1, (1 - (u ** 4 + v ** 4) ** .25) / .35)) * .7;
    for (const [wu, wv] of [[.72, .6], [-.72, .6], [.72, -.6], [-.72, -.6]]) a += .45 * Math.max(0, 1 - Math.hypot((u - wu) * 1.6, (v - wv) * 3.2) / .5);
    d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * Math.min(1, a)); }
  const t = new THREE.DataTexture(d, W, H); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
