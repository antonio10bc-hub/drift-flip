#!/usr/bin/env bash
# Drift Flip · comprobación de "hecho": build de producción + reglas que se pueden comprobar + arranque sin errores en Chrome + los atajos de los nueve circuitos con el piloto automático.
# Lo ejecutan los hooks de .claude/settings.json (antes de cada git commit y al terminar un turno con cambios).
set -uo pipefail
cd "$(dirname "$0")/.."
fail=0

if [ ! -d node_modules ]; then npm ci --silent || { echo "check: npm ci falló"; exit 1; }; fi

out=$(npm run build --silent 2>&1) || { echo "$out" | tail -30; echo "check: npm run build falla"; exit 1; }

# Estilos solo en src/styles.css (CLAUDE.md): nada de <style> inyectado desde JS.
if grep -rnE --include='*.js' "createElement\(['\"]style['\"]\)|<style[ >]" src; then
  echo "check: hay estilos inyectados desde JS; van en src/styles.css"; fail=1
fi

node scripts/smoke.mjs || fail=1

# Conducir de verdad: el arranque no ve un fallo que solo sale al saltar, aterrizar o correr. Los nueve atajos, sin dibujar (unos 15 s); después, no a la vez.
[ $fail = 0 ] && { node scripts/smoke.mjs --url '/?autotest&atajos' --timeout 60 --wait 'window.__autotest?.done && window.__autotest.leaps.length === 27 && window.__autotest.leaps.every(l => l.prueba !== "acierta" || l.resultado === "acierto")' || fail=1; }

[ $fail = 0 ] && echo "check: ok"
exit $fail
