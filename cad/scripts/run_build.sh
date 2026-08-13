#!/usr/bin/env bash
# Build DAC FreeCAD solids (opposing diamond anvils).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
SCRIPT="$ROOT/cad/scripts/build_dac.py"
EXPORT="$ROOT/cad/exports"
mkdir -p "$EXPORT"

CELL_TYPE="${1:-symmetric}"

candidates=(
  "${FREECADCMD:-}"
  "/Applications/FreeCAD.app/Contents/Resources/bin/freecadcmd"
  "/Applications/FreeCAD.app/Contents/MacOS/FreeCADCmd"
  "$(command -v freecadcmd 2>/dev/null || true)"
  "$(command -v FreeCADCmd 2>/dev/null || true)"
)

CMD=""
for c in "${candidates[@]}"; do
  if [[ -n "$c" && -x "$c" ]]; then
    CMD="$c"
    break
  fi
done

if [[ -z "$CMD" ]]; then
  echo "FreeCAD CLI not found. Set FREECADCMD=..."
  exit 1
fi

echo "Using: $CMD"
echo "Cell type: $CELL_TYPE"
"$CMD" -c "import runpy,sys; sys.argv=['build_dac.py','$CELL_TYPE']; runpy.run_path(r'$SCRIPT', run_name='__main__')"

echo "Done. Exports:"
ls -la "$EXPORT" | head -40
