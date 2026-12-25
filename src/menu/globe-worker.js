// Drift Flip · hilo aparte que calcula el globo del menú (src/menu/globe.js) mientras el principal monta la ciudad.
import { buildGlobe } from './globe.js';
onmessage = e => { const G = buildGlobe(e.data); postMessage(G, G.sectors.flatMap(s => [s.P.buffer, s.D.buffer, s.C.buffer, s.ix.buffer])); };
