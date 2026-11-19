#!/usr/bin/env bash
# Shrink a raw AI-generated GLB to the game budget (docs/10-ASSET-INVENTORY.md §7):
# weld → simplify to a triangle target → textures ≤ 2048² → Meshopt compression (decoder is bundled).
# Usage: scripts/optimize-model.sh <raw.glb> <out.glb> <target-tris>
# Budgets (08 §1): pawn 7000 · bishop 9000 · rook 12000 · queen 11500 · king 13000 · knight 16000
set -euo pipefail
RAW="$1"; OUT="$2"; TARGET="$3"
GT="npx --yes @gltf-transform/cli@4.5.1"
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
tris() { node -e '
const b=require("fs").readFileSync(process.argv[1]); const j=JSON.parse(b.slice(20,20+b.readUInt32LE(12)).toString());
let t=0; for (const m of j.meshes) for (const p of m.primitives) t += (p.indices!==undefined ? j.accessors[p.indices].count : j.accessors[p.attributes.POSITION].count)/3;
console.log(Math.round(t));' "$1"; }
$GT weld "$RAW" "$TMP/w.glb" >/dev/null
SRC=$(tris "$TMP/w.glb")
RATIO=$(node -e "console.log(Math.min(1, $TARGET / $SRC * 0.97).toFixed(6))")
$GT simplify "$TMP/w.glb" "$TMP/s.glb" --ratio "$RATIO" --error 0.02 >/dev/null
$GT resize "$TMP/s.glb" "$TMP/r.glb" --width 2048 --height 2048 >/dev/null
$GT meshopt "$TMP/r.glb" "$OUT" >/dev/null
echo "$RAW: $SRC tris → $OUT: $(tris "$OUT") tris, $(du -h "$OUT" | cut -f1)"
