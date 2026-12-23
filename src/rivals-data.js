// Drift Flip · Los rivales de la ciudad: uno por territorio y el último, en la barra infinita (DISENO.md §20).
// Son coches normales: el carácter está en su coche, su claxon, su humo, cómo conduce y lo que dice. Nada de ojos ni caras.
// v: ritmo de crucero (m/s) · burst: acelerones a ratos · shove: cuánto te mueve al tocaros · push: se te echa encima · air: su truco en los saltos (roll, spin, flip)
// smoke: color del humo · say: [al chocar, si gana, si pierde, al volver a por la revancha] · hit: al chocar, si eres tú quien le da · call: en su bocadillo, cuando pasas cerca
export const EMBLEM = {
  reto: 'M2 15V7a6 6 0 0 1 12 0v8l-2-1.800-2 1.800-2-1.800-2 1.800-2-1.800z',   // el fantasma del reto del día (src/reto.js)   // dibujo de cada rival, en una caja de 16×16
  chispa: 'M8 1l1.800 5.200L15 8l-5.200 1.800L8 15l-1.800-5.200L1 8l5.200-1.800z',
  neon: 'M8 1.500l7 12.500H1zM8 6l-3 5.500h6z',
  brasa: 'M8 1c1 3 4.500 4.500 4.500 8.700a4.500 4.500 0 0 1-9 0c0-2 1-3 2-4 .2 1.500.8 2 1.300 2.200C6.500 5.500 7 3 8 1z',
  marea: 'M1 10c2 0 2.500-6.500 7-6.500 3.200 0 5.300 2 5.800 4.300-1.500-1.200-4.200-1-4.200.900 0 1.700 2.500 2.200 5.400 1.200V13.500H1z',
  rayo: 'M9.500 1L3 9h4l-1 6 7-8.500H8.500z',
  pixel: 'M2 2h4v4H2zM6 6h4v4H6zM10 2h4v4h-4zM2 10h4v4H2zM10 10h4v4h-4z',
  cobra: 'M2.500 2.500h8.500v3h-5.500v1h5.500v7H2.500v-3H8v-1H2.500zM12 3.500h2.500v1H12z',
  oxido: 'M8 1l6 3.500v7L8 15l-6-3.500v-7zM8 5.200a2.800 2.800 0 1 0 0 5.600a2.800 2.800 0 1 0 0-5.600z',
  ciclon: 'M2 2h12v2.300H2zM3.500 5.300h9v2.300h-9zM5.500 8.600h6v2.300h-6zM7 11.900h3v2.600H7z',
  titan: 'M2.500 2h11v5h-11zM6.700 7h2.600v8H6.700z',
  menta: 'M14 2C6 2 2 6 2.500 11.500L1.300 14l1.100.8L4 13c6 .5 10-3 10-11z',
  farol: 'M6 1h4v1.500H6zM4 3.300h8L13.500 8 12 12.700H4L2.500 8zM6.500 13.500h3v2h-3z',
  cero: 'M8 1C4.500 1 3 4 3 8s1.500 7 5 7 5-3 5-7-1.500-7-5-7zM8 4.500c1.300 0 1.800 1.500 1.800 3.500S9.300 11.500 8 11.500 6.200 10 6.200 8 6.700 4.500 8 4.500z',
};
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
};
export const CERO = { id: 'cero', name: 'CERO', smoke: 0xffffff, cfg: dep({ pintura: 'negro', acento: 'blanco', cuerpo: 'prototipo', acabado: 'mate', aleron: 'cisne', ruedas: 'aero', lunas: 'oscuras', vinilo: 'ninguno', claxon: 'triple' }),
  say: ['ALCÁNZAME Y LA CIUDAD ES TUYA', 'NADIE ME HA TOCADO NUNCA', 'UNO. AHORA ERES TÚ EL UNO', 'OTRA VEZ, DESDE CERO'] };
// emblema como SVG para el menú y los rótulos; en el mapa y el minimapa se pinta con drawEmblem
export const emblemSvg = id => `<svg class="em" viewBox="0 0 16 16" aria-hidden="true"><path fill-rule="evenodd" d="${EMBLEM[id]}"/></svg>`;
const P2 = {};
export function drawEmblem(x, id, cx, cy, r, bg, won) {   // moneda con el dibujo; vencido: tachado
  x.save(); x.translate(cx, cy); x.fillStyle = '#111'; x.beginPath(); x.arc(0, 0, r * 1.22, 0, 7); x.fill(); x.fillStyle = bg; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill();
  x.save(); x.scale(r * 1.250 / 16, r * 1.250 / 16); x.translate(-8, -8); x.fillStyle = '#111'; x.fill(P2[id] ||= new Path2D(EMBLEM[id]), 'evenodd'); x.restore();
  if (won) { x.lineCap = 'round'; for (const [c, w] of [['#111', .34], ['#fff', .16]]) { x.strokeStyle = c; x.lineWidth = r * w; x.beginPath(); x.moveTo(-r * .86, r * .86); x.lineTo(r * .86, -r * .86); x.stroke(); } }
  x.restore();
}
