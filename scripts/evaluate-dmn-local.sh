#!/usr/bin/env bash
#
# evaluate-dmn-local.sh: evaluate bereken_isolatie_opties on the LOCAL Operaton for one roof
# and the four target R-values, and print one line per target.
#
# The parameters are the ones the LVG API sends (spec, "DMN"); the default roof is the demo
# property Voorbeeldlaan 73 B (R 2,8; 120 m²). Like deploy-dmn-local.sh, it refuses any engine
# other than localhost:8081.
#
# Usage:
#   bash scripts/evaluate-dmn-local.sh [huidige R-waarde] [dakoppervlak m²]
#   bash scripts/evaluate-dmn-local.sh            # the demo roof: 2.8 120
#   bash scripts/evaluate-dmn-local.sh 2.8 15     # a roof too small for subsidy
#
# Environment:
#   OPERATON_BASE_URL  default http://localhost:8081/engine-rest (must stay on localhost:8081)
#   OPERATON_USER      default demo
#   OPERATON_PASSWORD  default demo

set -euo pipefail

BASE_URL="${OPERATON_BASE_URL:-http://localhost:8081/engine-rest}"
BASE_URL="${BASE_URL%/}"
USER_NAME="${OPERATON_USER:-demo}"
PASSWORD="${OPERATON_PASSWORD:-demo}"
HUIDIGE_R="${1:-2.8}"
OPPERVLAKTE="${2:-120}"

case "$BASE_URL" in
  http://localhost:8081/* | http://127.0.0.1:8081/*) ;;
  *)
    echo "evaluate-dmn-local: refusing to evaluate on $BASE_URL. Only localhost:8081 is allowed." >&2
    exit 1
    ;;
esac

echo "Roof: R $HUIDIGE_R, $OPPERVLAKTE m² on $BASE_URL"
printf '%-6s %8s %9s %8s %9s %8s %10s  %s\n' target extra kosten subsidie netto besparing terugverd aanbevolen

for doel in 3.0 4.0 6.0 8.0; do
  body=$(node -e '
    const [r, m2, doel] = process.argv.slice(1);
    const v = (value, type) => ({ value, type });
    console.log(JSON.stringify({ variables: {
      huidige_r_waarde: v(Number(r), "Double"),
      dak_oppervlakte_m2: v(Number(m2), "Double"),
      doel_r_waarde: v(Number(doel), "Double"),
      lambda_w_mk: v(0.035, "Double"),
      materiaal_cost_per_m3: v(80, "Integer"),
      install_cost_per_m2_per_100mm: v(25, "Integer"),
      subsidie_per_m2: v(16.25, "Double"),
      subsidie_min_rd: v(3.5, "Double"),
      subsidie_min_m2: v(20, "Integer"),
      subsidie_max_m2: v(200, "Integer"),
      graaddagen: v(2900, "Integer"),
      kwh_per_m3_gas: v(8.8, "Double"),
      gasprijs_per_m3: v(1.4, "Double"),
    } }));
  ' "$HUIDIGE_R" "$OPPERVLAKTE" "$doel")

  response=$(curl -sS --fail-with-body -u "$USER_NAME:$PASSWORD" \
    -H 'Content-Type: application/json' --data "$body" \
    "$BASE_URL/decision-definition/key/bereken_isolatie_opties/evaluate") || {
    echo "evaluate-dmn-local: evaluation failed for R $doel:" >&2
    echo "$response" >&2
    exit 1
  }

  echo "$response" | node -e '
    let s = "";
    process.stdin.on("data", (d) => (s += d)).on("end", () => {
      const [doel] = process.argv.slice(1);
      const rows = JSON.parse(s);
      if (rows.length !== 1) throw new Error(`expected one rule for R ${doel}, got ${rows.length}`);
      const o = Object.fromEntries(Object.entries(rows[0]).map(([k, x]) => [k, x.value]));
      const cells = [`R ${doel}`, `${o.extra_dikte_mm} mm`, o.totale_kosten, o.subsidie,
        o.netto_kosten, o.besparing_jaar, o.terugverdientijd ?? "null", o.aanbevolen];
      console.log(cells.map((c, i) => String(c).padStart([6, 8, 9, 8, 9, 8, 10, 11][i])).join(" ") +
        (o.aanbeveling ? `  "${o.aanbeveling}"` : ""));
    });
  ' "$doel"
done
