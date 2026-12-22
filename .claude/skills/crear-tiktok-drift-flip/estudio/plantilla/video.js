// Punto de partida: gancho + giro + final. Cambia todo lo que quieras; la referencia completa está en referencias/estudio.md
import G, * as J from '/motor/juego.js';
import * as O from '/motor/rotulos.js';
const { V, PI, clamp, lerp, sm, out3, rnd, una, P, at, cfg, load, pose, fly, hide, actor, HERO, FX, shake, view, orbit, W } = J;
const BPM = 128, B = 60 / BPM;   // B = un tiempo de compás: todo corte y todo golpe cae en un múltiplo
const S0 = 20;                   // metro del circuito donde empieza la escena (órdenes `explora` y `musica` ayudan a elegir)
const VEH = Object.values(G.FACTORY).map(f => f.name);   // elige nombres concretos con `inventario`

const planos = {
  gancho: {   // 0-2 s: ya está pasando algo raro y la pregunta se lee sin sonido
    beats: 6, init(F) { load(cfg(VEH[0])); },
    step(t, dt, F) { const h = 4 * B, s = S0 + 26 * t, y = t < h ? 5 * Math.sin(t / h * PI) : 0; fly(s, 0, y, { pitch: -t / h * 2 * PI * (t < h), v: 26 }); FX.flame(3); una(F, 'cae', t >= h, () => { shake(.8); FX.dust(at(s, 0, .3), 40, 11); }); view(s - 10, 2, 3.2 + y * .4, s + 8, 0, 1.4 + y * .7, 68); },
  },
  final: {   // pregunta que se contesta en comentarios + web
    beats: 6, init(F) { load(cfg(VEH.at(-1))); },
    step(t, dt, F) { const p = P(S0 + 60 + 9 * t); pose(HERO, { ...p, yaw: p.h, v: 9, dt, bob: Math.abs(Math.sin(t / B * PI)) * .15 }); orbit(p, p.h, PI - .5, 8, 2.6, 58, { ly: .2 }); },
  },
};
function rotulos(n, t) {
  if (n === 'gancho') { O.titulo('¿PREGUNTA QUE', 'ENGANCHA?', 1 - clamp((t - 4 * B) / .2)); O.truco(t - 4 * B, '¡PUM!', 'COLETILLA CORTA', 3, 1450, 2); }
  if (n === 'final') O.tarjeta(t, '¿Y TÚ QUÉ HARÍAS?', 'DÍMELO EN COMENTARIOS');
}
export default {
  mapa: Object.keys(G.TRACK)[0],                   // id de circuito, o 'ciudad' (entonces llama a J.usaRecta en montar)
  // look: 'GOLDEN HOUR',                          // luz distinta a la del mapa (nombres: inventario LOOKS)
  musica: { pista: 'costa', bpm: BPM, desde: 60 }, // silencio: ['planoA', 'planoB'] calla la música entre los dos
  montar() {}, planos, rotulos,
  golpes: { gancho: [4 * B] },                     // la música se agacha, suena un grave, destello y el motor se corta
  sonidos: { gancho: [[0, 'turbo', 2], [4 * B, 'land', 1]], final: [[0, 'claxon', 'pato']] },
};
