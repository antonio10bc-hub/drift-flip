// Rejilla espacial para las consultas de colisión (suelo, muros, barras, rampas): en vez de recorrer TODAS las cajas/barras
// del mapa en cada consulta, solo las de la celda donde cae el punto. El coste deja de crecer con el tamaño del mapa.
// - Objetos estáticos: se reparten en celdas al llamar a reindex() (tras construir el mapa o cambiar de escena).
// - Objetos con .dyn (tráfico, jefe, edificio que se dobla): no van en celdas; se comprueba su caja en cada consulta (son pocos).
// - Objetos con .off: siguen en la lista pero no existen (p. ej. el lomo del jefe cuando estás por debajo).
// Mientras no se ha indexado (durante la construcción) las consultas devuelven la lista entera: mismo resultado, más lento.
const A = [0, 0, 0, 0];
export class Grid {
  constructor(list, aabb, cs = 16, pad = 4) { this.list = list; this.aabb = aabb; this.cs = cs; this.pad = pad; this.cells = null; this.dyn = []; this.stamp = 0; }
  key(ix, iz) { return (ix + 32768) * 65536 + (iz + 32768); }
  invalidate() { this.cells = null; this.dyn.length = 0; }
  reindex() {
    const cells = this.cells = new Map(), cs = this.cs, p = this.pad; this.dyn = [];
    for (const o of this.list) {
      if (o.dyn) { this.dyn.push(o); continue; }
      this.aabb(o, A);
      const x0 = Math.floor((A[0] - p) / cs), x1 = Math.floor((A[2] + p) / cs), z0 = Math.floor((A[1] - p) / cs), z1 = Math.floor((A[3] + p) / cs);
      for (let ix = x0; ix <= x1; ix++) for (let iz = z0; iz <= z1; iz++) { const k = this.key(ix, iz); let c = cells.get(k); if (!c) cells.set(k, c = []); c.push(o); }
    }
  }
  // candidatos cerca de (x, z) (a menos de pad metros de su caja). out: array del llamador (se reutiliza para no crear basura)
  near(x, z, out) {
    out.length = 0;
    if (!this.cells) { for (const o of this.list) if (!o.off) out.push(o); return out; }
    const c = this.cells.get(this.key(Math.floor(x / this.cs), Math.floor(z / this.cs))), p = this.pad;
    if (c) for (let i = 0; i < c.length; i++) if (!c[i].off) out.push(c[i]);
    for (const o of this.dyn) { if (o.off) continue; this.aabb(o, A); if (x >= A[0] - p && x <= A[2] + p && z >= A[1] - p && z <= A[3] + p) out.push(o); }
    return out;
  }
  // candidatos que tocan el rectángulo [x0, x1] × [z0, z1] (sin repetidos)
  range(x0, z0, x1, z1, out) {
    out.length = 0;
    if (!this.cells) { for (const o of this.list) if (!o.off) out.push(o); return out; }
    const s = ++this.stamp, cs = this.cs, p = this.pad;
    for (let ix = Math.floor(x0 / cs); ix <= Math.floor(x1 / cs); ix++) for (let iz = Math.floor(z0 / cs); iz <= Math.floor(z1 / cs); iz++) {
      const c = this.cells.get(this.key(ix, iz)); if (!c) continue;
      for (const o of c) if (!o.off && o._gs !== s) { o._gs = s; out.push(o); }
    }
    for (const o of this.dyn) { if (o.off) continue; this.aabb(o, A); if (A[2] + p >= x0 && A[0] - p <= x1 && A[3] + p >= z0 && A[1] - p <= z1) out.push(o); }
    return out;
  }
}
export const boxAABB = (b, a) => { a[0] = b.x - b.hw; a[1] = b.z - b.hd; a[2] = b.x + b.hw; a[3] = b.z + b.hd; };
export const railAABB = (r, a) => { a[0] = r.minx; a[1] = r.minz; a[2] = r.maxx; a[3] = r.maxz; };
export const surfAABB = (s, a) => {   // rectángulo u ∈ [0, end], v ∈ [-w/2, w/2] girado (mismo marco que surfLocal)
  const hx = Math.abs(s.c) * s.w / 2, hz = Math.abs(s.s) * s.w / 2, ex = s.x + s.s * s.end, ez = s.z + s.c * s.end;
  a[0] = Math.min(s.x, ex) - hx; a[2] = Math.max(s.x, ex) + hx; a[1] = Math.min(s.z, ez) - hz; a[3] = Math.max(s.z, ez) + hz;
};
export const brkAABB = (o, a) => { a[0] = o.x - o.r; a[1] = o.z - o.r; a[2] = o.x + o.r; a[3] = o.z + o.r; };
// Cola FIFO O(1) amortizado para grabación de repeticiones (REC, FXL, AREC, AEV) sin shift()/splice() por fotograma
export class Ring {
  constructor() { this.a = []; this.h = 0; }
  get length() { return this.a.length - this.h; }
  at(i) { return this.a[this.h + i]; }
  first() { return this.a[this.h]; }
  last() { return this.a[this.a.length - 1]; }
  push(v) { this.a.push(v); }
  dropWhile(pred) {
    while (this.h < this.a.length && pred(this.a[this.h])) this.a[this.h++] = undefined;
    if (this.h > 256 && this.h * 2 >= this.a.length) { this.a = this.a.slice(this.h); this.h = 0; }
  }
  clear() { this.a.length = 0; this.h = 0; }
  filter(keep) {
    const out = []; for (let i = this.h; i < this.a.length; i++) if (keep(this.a[i])) out.push(this.a[i]);
    this.a = out; this.h = 0;
  }
}
