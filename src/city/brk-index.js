// Drift Flip · rompibles de un mapa, indexados: rejilla para los que tienes cerca y lista de los que se reponen solos (se montan la primera vez)
import { Grid, brkAABB } from '../core/grid.js';

export const bkGrid = bk => bk._g || (bk._g = new Grid(bk.list, brkAABB, 16, 2), bk._g.reindex(), bk._g);
export const bkGlass = bk => bk._gl || (bk._gl = bk.list.filter(o => o.glass || o.hydrant || o.vending || o.cafe || o.casa));
