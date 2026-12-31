// Drift Flip · Los rivales de la ciudad: uno por territorio y el último, en la barra infinita (DISENO.md §20).
// Son coches normales: el carácter está en su coche, su claxon, su humo, cómo conduce y lo que dice. Nada de ojos ni caras.
// v: ritmo de crucero (m/s) · burst: acelerones a ratos · shove: cuánto te mueve al tocaros · push: se te echa encima · air: su truco en los saltos (roll, spin, flip)
// smoke: color del humo · say: [al chocar, si gana, si pierde, al volver a por la revancha] · hit: al chocar, si eres tú quien le da · call: en su bocadillo, cuando pasas cerca
import { icon, drawIcon } from '../hud/icons.js';
const dep = o => ({ clase: 'deportivo', dorsal: 'ninguno', ...o }), cla = o => ({ clase: 'clasico', dorsal: 'ninguno', ...o }), tru = o => ({ clase: 'truck', dorsal: 'ninguno', ...o });
export const RIVAL = {
  parque: { id: 'chispa', call: '¡A QUE NO ME PILLAS!', air: 'roll', name: 'CHISPA', v: 18.5, smoke: 0xffd070, cfg: dep({ pintura: 'amarillo', cuerpo: 'curvas', vinilo: 'rayo', ruedas: 'cinco', aleron: 'pato', claxon: 'bocinita' }),
    hit: '¡ASÍ SE HACE! AHORA, A CORRER', say: ['¡TE HE DADO! AHORA CORRE', '¡OTRA! ¡OTRA! ¡OTRA!', '¡QUÉ BUENO! EL PARQUE ES TUYO', '¡HOLA OTRA VEZ!'] },
  centro: { id: 'neon', call: 'SIGUE MI LUZ, SI PUEDES', air: 'spin', name: 'NEÓN', v: 24, smoke: 0x7af0ff, cfg: dep({ pintura: 'uva', cuerpo: 'cuna', aleron: 'neon', ruedas: 'huecas', neon: 'contorno', neonC: 'cian', faros: 'tira', pilotos: 'tira', lunas: 'oscuras', vinilo: 'ninguno', claxon: 'melodia' }),
    say: ['APAGA LAS LUCES CUANDO TE VAYAS', 'NI ME HAS VISTO PASAR', 'SE ME HA IDO LA LUZ', 'HE CAMBIADO LOS FUSIBLES'] },
  poligono: { id: 'brasa', call: 'ACÉRCATE Y TE QUEMAS', air: 'roll', name: 'BRASA', v: 21.5, push: true, shove: 1.500, smoke: 0x5a4a4a, cfg: cla({ pintura: 'rojo', cuerpo: 'muscle', capo: 'v8', vinilo: 'llamas50', escape: 'lateral', altura: 'ras', claxon: 'doble' }),
    say: ['ESO TE VA A COSTAR LA CHAPA', 'HUELE A QUEMADO. ERES TÚ', 'ME HAS DEJADO EN CENIZAS', 'SIGO CALIENTE'] },
  puerto: { id: 'marea', call: '¿TE VIENES AL AGUA?', name: 'MAREA', v: 22, smoke: 0xbfe8ff, cfg: cla({ pintura: 'celeste', cuerpo: 'familiar', accesorio: 'kayak', claxon: 'barco' }),
    say: ['SIN PRISA. YA SUBIRÁ LA MAREA', 'TE HA LLEVADO LA CORRIENTE', 'BAJA LA MAREA. EL MUELLE ES TUYO', 'LA MAREA SIEMPRE VUELVE'] },
  nudo: { id: 'rayo', call: '¡PARPADEA Y ME PIERDES!', air: 'roll', name: 'RAYO', v: 24.5, burst: true, smoke: 0xfff0a0, cfg: dep({ pintura: 'hielo', cuerpo: 'hiper', ruedas: 'aspas', vinilo: 'franjas', aleron: 'activo', claxon: 'triple' }),
    say: ['¿YA? VALE. ADIÓS', 'LLEVO UN RATO ESPERÁNDOTE', 'IMPOSIBLE. HE PARPADEADO', 'ESTA VEZ NO PARPADEO'] },
  terminal: { id: 'pixel', call: 'PULSA CHOCAR PARA JUGAR', air: 'flip', name: 'PÍXEL', v: 23, smoke: 0xff9ae4, cfg: cla({ pintura: 'rosa', cuerpo: 'micro', vinilo: 'ninguno', claxon: 'cucaracha' }),
    say: ['JUGADOR 2 SE HA UNIDO', 'FIN DE LA PARTIDA', '¿CONTINUAR? 9, 8, 7…', 'INSERTE MONEDA'] },
  llegadas: { id: 'cobra', call: 'TE ESTOY VIENDO', air: 'roll', name: 'COBRA', v: 23.5, burst: true, push: true, smoke: 0x8adf8a, cfg: dep({ pintura: 'bosque', cuerpo: 'remaches', vinilo: 'franjas', capo: 'toma', aleron: 'ninguno', claxon: 'doble' }),
    say: ['TE HABÍA VISTO ANTES QUE TÚ A MÍ', 'DEMASIADO LENTO PARA LA HIERBA', 'ME TOCA MUDAR LA PIEL', 'PIEL NUEVA, MISMAS GANAS'] },
  hangares: { id: 'oxido', call: '¿OTRO BOLLO? VENGA', name: 'ÓXIDO', v: 22.5, shove: 1.300, smoke: 0x3a3434, cfg: tru({ pintura: 'arena', cuerpo: 'pickup', vinilo: 'barro', escape: 'chimenea', claxon: 'barco' }),
    say: ['OTRO GOLPE NO SE VA A NOTAR', 'VIEJO, PERO LLEGO', 'SE ME HA CAÍDO ALGO. EL ORGULLO', 'LO HE ATADO CON ALAMBRE'] },
  pistas: { id: 'ciclon', call: '¿NOTAS EL VIENTO?', air: 'spin', name: 'CICLÓN', v: 24, burst: true, smoke: 0xe8f0ff, cfg: dep({ pintura: 'blanco', cuerpo: 'colalarga', ruedas: 'turbina', vinilo: 'franjas', acento: 'rojo', claxon: 'triple' }),
    say: ['AGÁRRATE. VOY A DESPEGAR', 'TE HE DESPEINADO', 'SOLO ERA UNA BRISA', 'CAMBIA EL VIENTO'] },
  carga: { id: 'titan', call: 'CHÓCAME. NI LO NOTO', name: 'TITÁN', v: 22.5, shove: 2, push: true, smoke: 0x9a9aa4, cfg: tru({ pintura: 'azul', cuerpo: 'cabeza', extra: 'balizas', claxon: 'barco' }),
    say: ['¿ESO HA SIDO UN GOLPE?', 'PESO MÁS. GANO MÁS', 'HAS MOVIDO LO QUE NO SE MUEVE', 'HE VENIDO CON MÁS PESO'] },
  hoteles: { id: 'menta', call: 'CHOCA CON CUIDADO, POR FAVOR', air: 'spin', name: 'MENTA', v: 24, smoke: 0xc8ffd8, cfg: cla({ pintura: 'verde', cuerpo: 'berlina', acabado: 'metal', vinilo: 'ninguno', claxon: 'melodia' }),
    say: ['PERDONA. LAS NORMAS SON LAS NORMAS', 'TRAZADA LIMPIA, VICTORIA LIMPIA', 'HE PISADO UNA LÍNEA. MERECIDO', 'HE REPASADO LAS NORMAS'] },
  mercado: { id: 'farol', call: 'NUNCA HE PERDIDO. CREO', air: 'flip', name: 'FAROL', v: 23.5, burst: true, smoke: 0xffb060, cfg: cla({ pintura: 'mandarina', cuerpo: 'furgon', vinilo: 'ninguno', claxon: 'cucaracha' }),
    say: ['SOY EL MÁS RÁPIDO. CREO', '¿VES? NO MENTÍA', 'VALE. ERA UN FAROL', 'ESTA VEZ VA EN SERIO'] },
  runway: { id: 'turbina', call: 'AQUÍ SE VIENE A CORRER', name: 'TURBINA', v: 30, burst: true, smoke: 0x9ccaff, cfg: dep({ pintura: 'marino', cuerpo: 'shooting', capo: 'rendijas', ruedas: 'turbina', aleron: 'doble', escape: 'central', vinilo: 'lineas', altura: 'ras', claxon: 'triple' }),
    say: ['AUTORIZADO PARA DESPEGAR', 'NI EL AVIÓN ME SIGUE', 'ME HE QUEDADO SIN PISTA', 'MOTORES EN MARCHA OTRA VEZ'] },
  nave: { id: 'helice', call: '¿TE DAN MIEDO LAS ALTURAS?', air: 'spin', name: 'HÉLICE', v: 20, smoke: 0xe6f0b0, cfg: cla({ pintura: 'crema', cuerpo: 'aletas', vinilo: 'franjas', acento: 'rojo', ruedas: 'aspas', claxon: 'melodia' }),
    say: ['ABRÓCHATE. HAY TURBULENCIAS', 'ATERRIZAJE PERFECTO. EL MÍO', 'ME HE QUEDADO EN TIERRA', 'YA HE PASADO LA REVISIÓN'] },
  cintas: { id: 'iman', call: 'ACÉRCATE. NO PODRÁS EVITARLO', name: 'IMÁN', v: 22, shove: 1.500, push: true, smoke: 0xc8b0ff, cfg: tru({ pintura: 'granate', cuerpo: 'grua', extra: 'balizas', vinilo: 'ninguno', claxon: 'barco' }),
    say: ['SABÍA QUE VENDRÍAS', 'TE HAS QUEDADO PEGADO', 'POLOS OPUESTOS. TÚ, DELANTE', 'NO ME PUEDO DESPEGAR DE TI'] },
};
export const CERO = { id: 'cero', name: 'CERO', smoke: 0xffffff, cfg: dep({ pintura: 'negro', acento: 'blanco', cuerpo: 'prototipo', acabado: 'mate', aleron: 'cisne', ruedas: 'aero', lunas: 'oscuras', vinilo: 'ninguno', claxon: 'triple' }),
  say: ['ALCÁNZAME Y LA CIUDAD ES TUYA', 'NADIE ME HA TOCADO NUNCA', 'UNO. AHORA ERES TÚ EL UNO', 'OTRA VEZ, DESDE CERO'] };
// el emblema de cada rival (y el fantasma del reto) es un icono de src/hud/icons.js; en el mapa y el minimapa se pinta con drawEmblem
const em = id => id === 'reto' ? 'ghost' : 'rival-' + id;
export const emblemSvg = id => icon(em(id), 'em');
export function drawEmblem(x, id, cx, cy, r, bg, out = 0) {   // out: 0..1 de tachadura · moneda con el dibujo; vencido: fondo en tu rojo (lo pone quien llama)
  x.save(); x.translate(cx, cy); x.fillStyle = '#111'; x.beginPath(); x.arc(0, 0, r * 1.22, 0, 7); x.fill(); x.fillStyle = bg; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill();
  drawIcon(x, em(id), 0, 0, r * 1.7);
  if (out > 0) { const q = r * .95, e = -q + 2 * q * out; x.lineCap = 'round'; for (const [w, c] of [[.46, '#111'], [.22, '#fff']]) { x.lineWidth = r * w; x.strokeStyle = c; x.beginPath(); x.moveTo(-q, -q); x.lineTo(e, e); x.stroke(); } }
  x.restore();
}
