# DMN decisions

## `bereken_isolatie_opties`

`bereken_isolatie_opties.dmn` is the source of the decision the LVG API calls for roof
insulation advice. Until 19 November 2026 it existed only as a deployment on Operaton.

### Origin

It was taken unchanged from `operaton.open-regels.nl` on 19 November 2026:

| Field          | Value                                                                  |
| -------------- | ---------------------------------------------------------------------- |
| Version        | 21                                                                     |
| Definition id  | `bereken_isolatie_opties:21:e537ee02-de9f-11f1-938d-9ede454954c0`      |
| Deployment id  | `e531373e-de9f-11f1-938d-9ede454954c0`                                 |
| Resource name  | `dakisolatie-berekening-final.dmn`                                     |
| Source request | `GET /engine-rest/decision-definition/key/bereken_isolatie_opties/xml` |

The local Operaton used for development ran identical XML, as its version 1.

### The decision

A decision table with hit policy COLLECT and four rules, one per target R-value: 3.0, 4.0,
6.0 and 8.0. A request for one target R-value returns the one matching rule.

| Input                           | Type    | Meaning                                    |
| ------------------------------- | ------- | ------------------------------------------ |
| `huidige_r_waarde`              | double  | Current R-value of the roof, m²·K/W        |
| `dak_oppervlakte_m2`            | double  | Roof area, m²                              |
| `doel_r_waarde`                 | double  | Target R-value: 3.0, 4.0, 6.0 or 8.0       |
| `lambda_w_mk`                   | double  | Thermal conductivity of the material, W/mK |
| `materiaal_cost_per_m3`         | integer | Material price per m³, €                   |
| `install_cost_per_m2_per_100mm` | integer | Labour price per m² per 100 mm, €          |
| `subsidie_per_m2`               | double  | ISDE subsidy per m², € (from version 23)   |
| `subsidie_min_rd`               | double  | Minimum Rd of the added insulation         |
| `subsidie_min_m2`               | integer | Minimum roof area for subsidy, m²          |
| `subsidie_max_m2`               | integer | Maximum roof area with subsidy, m²         |
| `graaddagen`                    | integer | Heating degree days per year               |
| `kwh_per_m3_gas`                | double  | Useful heat per m³ of gas, kWh             |
| `gasprijs_per_m3`               | double  | Gas price per m³, €                        |

| Output               | Type    | Meaning                                             |
| -------------------- | ------- | --------------------------------------------------- |
| `delta_r`            | double  | Increase in R-value                                 |
| `extra_dikte_mm`     | integer | Extra insulation thickness, mm                      |
| `materiaal_kosten`   | integer | Material cost, €                                    |
| `installatie_kosten` | integer | Installation cost, €                                |
| `totale_kosten`      | integer | Total cost, €                                       |
| `subsidie`           | integer | ISDE subsidy, €; 0 when the option does not qualify |
| `netto_kosten`       | integer | Cost after subsidy, €                               |
| `besparing_jaar`     | integer | Saving on gas per year, €                           |
| `terugverdientijd`   | double  | Payback time, years; null when there is no saving   |
| `aanbeveling`        | string  | Recommendation text when `aanbevolen`, else empty   |
| `aanbevolen`         | boolean | The cheapest option that qualifies for subsidy      |

### Version 23 (1 December 2026)

Until version 22, subsidy and saving were fixed amounts per rule, whatever the roof, and 6.0
was always recommended. Version 23 computes every amount from the roof and the inputs above;
no amount is fixed per rule any more. The key, the three input columns, every output name and
type, and the hit policy are unchanged. The API sends the new inputs from
`api/src/operaton/parameters.js`.

| Output             | Formula                                                                                                                                                                                                          |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `besparing_jaar`   | `dak_oppervlakte_m2 × (1 / huidige_r_waarde − 1 / doel_r_waarde) × graaddagen × 24 / 1000 / kwh_per_m3_gas × gasprijs_per_m3`, whole euros                                                                       |
| `subsidie`         | When `doel_r_waarde − huidige_r_waarde ≥ subsidie_min_rd` and `dak_oppervlakte_m2 ≥ subsidie_min_m2`: `min(dak_oppervlakte_m2, subsidie_max_m2) × subsidie_per_m2`, never more than `totale_kosten`; otherwise 0 |
| `netto_kosten`     | `totale_kosten − subsidie`                                                                                                                                                                                       |
| `terugverdientijd` | `netto_kosten / besparing_jaar` as shown (the saving rounded to whole euros), one decimal; null when there is no saving                                                                                          |
| `aanbevolen`       | This target qualifies for subsidy and the previous target does not (for 3.0: it qualifies)                                                                                                                       |
| `aanbeveling`      | `Dit is de goedkoopste keuze waarmee u subsidie kunt krijgen.` when `aanbevolen`, else empty                                                                                                                     |

So the recommended option is the cheapest one that qualifies for ISDE: the lowest target whose
added insulation reaches `subsidie_min_rd`. When no target qualifies (a roof under
`subsidie_min_m2`), none is recommended. A decision table cannot refer to its own outputs, so
each rule repeats the expressions it builds on.

The LVG API takes the recommended option from `aanbevolen`. If a deployed version lacks that
output, no option is recommended; the API adds no rule of its own.

### Deploying to and evaluating on the local Operaton

```bash
bash scripts/deploy-dmn-local.sh
```

The script deploys every `.dmn` file in this folder to `http://localhost:8081/engine-rest` as
deployment `lvg-dmn`, with `deploy-changed-only=true`, so an unchanged file creates no new
version. It uses `OPERATON_USER` and `OPERATON_PASSWORD` (default `demo`) and refuses any
other engine.

```bash
bash scripts/evaluate-dmn-local.sh            # the demo roof: R 2,8, 120 m²
bash scripts/evaluate-dmn-local.sh 2.8 15     # any roof: current R-value, area in m²
```

The evaluate script sends the same parameters as the API for the four targets and prints one
line per target, so a change here can be checked against the spec before the API uses it. It
also refuses any engine but `localhost:8081`.

### The public Operaton

The owner deployed the patched decision to `operaton.open-regels.nl` on 19 November 2026, as
version 22 (definition id `bereken_isolatie_opties:22:767275f2-e408-11f1-938d-9ede454954c0`,
resource `bereken_isolatie_opties.dmn`). Its XML matches this file, and it returns
`aanbevolen` without a login, so the deployed LVG sites can highlight the recommended option.

The owner deployed version 23 to `operaton.open-regels.nl` on 1 December 2026 (definition id
`bereken_isolatie_opties:23:5fe4974c-ed7c-11f1-938d-9ede454954c0`). For the demo roof it gives
the same values as the local engine: R 8,0, € 5.257 after subsidy, € 308 a year, 17,1 years,
recommended.

Deploying to the public Operaton stays the owner's step: the script above only deploys locally.
After a change here, check that both engines run the same XML.
