#!/usr/bin/env bash
# Hook de Claude Code: corre scripts/check.sh y, si falla, devuelve la salida a Claude (exit 2).
#   check.sh commit → PreToolUse de Bash: solo actúa si el comando hace git commit.
#   check.sh stop   → Stop: solo si hay cambios sin commitear en lo que se publica; como mucho 3 reintentos seguidos.
mode=${1:-stop}
input=$(cat)
cd "${CLAUDE_PROJECT_DIR:-$(dirname "$0")/../..}" || exit 0

if [ "$mode" = commit ]; then
  cmd=$(printf '%s' "$input" | jq -r '.tool_input.command // ""')
  printf '%s' "$cmd" | grep -qE '(^|[;&|[:space:]])git( -C [^ ]+)? commit' || exit 0
  out=$(scripts/check.sh 2>&1) || { printf '%s\n\nscripts/check.sh falla: arréglalo antes de hacer commit.\n' "$out" | tail -40 >&2; exit 2; }
  exit 0
fi

[ -n "$(git status --porcelain -- src index.html public package.json package-lock.json vite.config.js scripts 2>/dev/null)" ] || exit 0
sid=$(printf '%s' "$input" | jq -r '.session_id // "x"')
tries="${TMPDIR:-/tmp}/drift-flip-check-$sid"
if out=$(scripts/check.sh 2>&1); then rm -f "$tries"; exit 0; fi
n=$(( $(cat "$tries" 2>/dev/null || echo 0) + 1 )); echo $n > "$tries"
if [ $n -gt 3 ]; then
  rm -f "$tries"
  jq -n --arg m "scripts/check.sh sigue fallando tras 3 intentos; Claude se detiene. Revísalo a mano." '{systemMessage: $m}'
  exit 0
fi
printf '%s\n\nscripts/check.sh falla con los cambios sin commitear (intento %s de 3). Arréglalo o explica por qué no se puede.\n' "$out" "$n" | tail -40 >&2
exit 2
