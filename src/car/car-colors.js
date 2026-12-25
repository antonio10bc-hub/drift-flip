// Drift Flip · lo que el juego lee de un coche: colores de humo, chispas y llama, y cómo se mueve cada clase.
import * as THREE from 'three';
import { VEH } from './car-oddballs.js';
import { PAINTS } from './paint.js';

// efectos que lee el juego
const SMOKE = { negro: [0x2a2a34, 0x3a3a44, 0x4a4a54], rojo: [0xff5a6a, 0xff7a8a, 0xffa0aa], azul: [0x5a8aff, 0x7aa8ff, 0xa0c4ff], rosa: [0xff7ad8, 0xff9ae4, 0xffbaee], verde: [0x5aff8a, 0x7affa4, 0xa4ffc0], amarillo: [0xffe050, 0xffe880, 0xfff0a8], morado: [0xa06aff, 0xb88aff, 0xd0b0ff], naranja: [0xff8a30, 0xffa050, 0xffc080], turquesa: [0x30d8c0, 0x60e8d0, 0xa0f4e4] };
const SPARK = { cromo: [0xe8ecf0, 0xffffff], oro: [0xffe070, 0xffffff], azul: [0x5aa8ff, 0xd8ecff], verde: [0x6aff8a, 0xe0ffe8], rosa: [0xff6ad8, 0xffe0f4], blanco: [0xffffff, 0xd8e0ff], morado: [0xa06aff, 0xecdcff], rojo: [0xff4a3a, 0xffd8c0] };
const FLAME = { azul: [0xffffff, 0x8ad8f0, 0x3a8af0], morado: [0xffffff, 0xd0a0ff, 0x8a4ad8], verde: [0xffffff, 0xa0ffb0, 0x3ad86a], rosa: [0xffffff, 0xffa0e0, 0xf04ab8], rojo: [0xffe0c0, 0xff6040, 0xd81c1c], arcoiris: [0xff5a5a, 0xffe050, 0x5aff8a, 0x5ac8ff, 0xc07aff] };

// colores de efectos según el coche (humo de ruedas, chispas, llama del turbo)
const _h = new THREE.Color();
export function smokeColor(cfg, base) { const h = cfg.humo; if (h === 'blanco') return base[Math.random() * base.length | 0]; if (h === 'arcoiris') return _h.setHSL(Math.random(), .9, .68).getHex(); if (h === 'acento') return accentOf(cfg); const a = SMOKE[h]; return a[Math.random() * a.length | 0]; }
const CLS_SPARK = { clasico: 'cromo', rarezas: 'confeti' };
export function sparkColor(cfg, i, neon) {
  const k = cfg.chispas === 'auto' ? CLS_SPARK[cfg.clase] || 'oro' : cfg.chispas;
  if (k === 'neon') return i ? neon : 0xffffff; if (k === 'confeti') return _h.setHSL(Math.random(), .95, .6).getHex(); return SPARK[k][i ? 0 : 1];
}
// cómo se mueve cada clase (solo se ve): muelle y amortiguación de cabeceo/balanceo, cuánto se mece la carrocería sobre las ruedas y rebote al rodar
export const CLASS_FX = {
  deportivo: { k: 230, c: 15, roll: .15, bob: 0, cam: { d: .92, h: .85, l: .9 } },
  truck: { k: 70, c: 5, roll: .9, bob: .012, cam: { d: 1.22, h: 1.35, l: 1.45 } },
  clasico: { k: 90, c: 5.5, roll: .65, bob: 0, cam: { d: 1.06, h: .95, l: 1 } },
  rarezas: { k: 75, c: 3.5, roll: .8, bob: .05, cam: { d: 1.22, h: 1.3, l: 1.3 } },   // vehículos largos y altos: la cámara se aleja
};
export function accentOf(cfg) { return PAINTS[cfg.acento]?.m ?? (PAINTS[cfg.pintura] || VEH[cfg.cuerpo]?.paint || PAINTS.naranja).a; }   // color de acento que lleva puesto
export function flamePal(cfg, def) { return FLAME[cfg.llama] || def; }
