// Drift Flip · Las proyecciones holográficas del taller (DISENO.md §17.13): solo nombres y quién da cada una. Se dibujan en src/car/holo.js.
// El orden va en los códigos DF-…: lo nuevo, siempre al final.
// las de los jefes: [nombre, su zona]. Se consiguen al vencerle
export const BOSS = {
  chispa: ['CHISPA', 'parque'], neon: ['NEÓN', 'centro'], brasa: ['BRASA', 'poligono'], marea: ['MAREA', 'puerto'], rayo: ['RAYO', 'nudo'], pixel: ['PÍXEL', 'terminal'],
  cobra: ['COBRA', 'llegadas'], oxido: ['ÓXIDO', 'hangares'], ciclon: ['CICLÓN', 'pistas'], titan: ['TITÁN', 'carga'], menta: ['MENTA', 'hoteles'], farol: ['FAROL', 'mercado'],
  turbina: ['TURBINA', 'runway'], helice: ['HÉLICE', 'nave'], iman: ['IMÁN', 'cintas'], cero: ['CERO', 'cero'],
};
// las libres
export const FREE = {
  dragon: 'DRAGÓN', angel: 'ÁNGEL', corona: 'CORONA', tiburon: 'TIBURÓN', planetas: 'PLANETAS', samurai: 'SAMURÁI', mariposa: 'MARIPOSA', corazon: 'CORAZÓN', dados: 'DADOS', calavera: 'CALAVERA',
  sakura: 'SAKURA', koi: 'CARPAS KOI', adn: 'ADN', reloj: 'RELOJ', fuegos: 'FUEGOS', vinilo: 'VINILO', pulpo: 'PULPO', ovni: 'OVNI', cubo: 'CUBO', diamante: 'DIAMANTE',
};
export const HOLO_N = { ninguna: 'NINGUNA', ...Object.fromEntries(Object.entries(BOSS).map(([k, v]) => [k, v[0]])), ...FREE };
