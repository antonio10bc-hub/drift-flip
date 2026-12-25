// Drift Flip · azar y color para construir la ciudad.
import { createRng } from './map-kit.js';

export const pick = a => a[Math.random() * a.length | 0];
export const INK = 0x0f0f1b;
export const rngOf = (a, b, c = 0) => createRng(((Math.round(a * 10) * 73856093) ^ (Math.round(b * 10) * 19349663) ^ (Math.round(c * 10) * 83492791)) | 0);
export const shade = (hex, k) => {
  const r = Math.min(255, Math.max(0, Math.round(((hex >> 16) & 255) * k)));
  const g = Math.min(255, Math.max(0, Math.round(((hex >> 8) & 255) * k)));
  const b = Math.min(255, Math.max(0, Math.round((hex & 255) * k)));
  return (r << 16) | (g << 8) | b;
};
