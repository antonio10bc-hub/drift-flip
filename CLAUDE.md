# Drift Flip

Antes de crear o cambiar mapas, zonas, piezas o calles, lee [DISENO.md](DISENO.md) y cúmplelo. Si una decisión nueva lo contradice, actualízalo en el mismo commit.

- Nada del mapa se mueve si no se ha pedido: no regenerar `src/fixed.js`; lo nuevo con azar va en su propio `seedAt` (en el aeropuerto, claves `a:…`).
- Cada cambio: commit en español (estilo de los anteriores, subiendo `v=N` si cambia el JS) y `git push origin main` directamente.
