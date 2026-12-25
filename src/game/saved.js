// Drift Flip · lo que se guarda en el navegador entre visitas: ajustes (C) y récords
import { LIVE } from './state.js';

// ajustes: volumen por canal, sensibilidad y cámara
export const SET_DEF = { gen: 100, eng: 100, sfx: 100, amb: 100, mus: 100, sens: 100, camD: 100, camH: 100, fov: 0, shake: 100, rum: 100, fish: 0, cal: 0 };
export const SET = (() => { try { return Object.assign({}, SET_DEF, JSON.parse(localStorage.getItem('driftflip.ajustes'))); } catch (e) { return Object.assign({}, SET_DEF); } })();

// mejor puntuación de sesión y mejor combo
export const BEST = (() => { try { return Object.assign({ score: 0, combo: 0 }, JSON.parse(localStorage.getItem('driftflip.best'))); } catch (e) { return { score: 0, combo: 0 }; } })();
export function saveBest() { LIVE.bestDirty = false; LIVE.bestSaveT = performance.now(); try { localStorage.setItem('driftflip.best', JSON.stringify(BEST)); } catch (e) {} }
