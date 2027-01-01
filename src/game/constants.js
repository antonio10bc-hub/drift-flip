// Drift Flip · números de la física y del mapa que comparten los módulos del juego (metros, segundos).
export const FIXED_DT = 1 / 60;   // paso fijo de la física
export const VMAX = 44, RACE_VMAX = 65, RAIL_VMAX = 125, ACC = 24, G = 34;   // RACE_VMAX (~234 km/h): techo suave en circuitos al encadenar turbos/wallrides/trucos
export const TB_LO = 1.1, TB_HI = 2.6, TB_MAX = 3.2, TB_CD = 3.5;   // turbo de derrape: azul desde TB_LO, naranja desde TB_HI; cooldown tras lanzarlo
export const TOP = 150;   // techo de vuelo del modo dron (m): por encima de casi todo lo construido y por debajo de donde acaban los muros del límite
export const WORLD = 272;   // límite este y oeste (y norte de los circuitos); el norte del mapa es NORTH_LIMIT
export const CEIL_Y = 12, CEIL_W = 6;   // las losas altas y anchas (cubierta de la terminal, naves, autopista) también son techo: ver ceilHit
export const BANK_GRACE = .45;   // s en suelo plano antes de cobrar el combo
export const WALL_MIN = 2.5;   // altura mínima de una cara para hacer wallride
