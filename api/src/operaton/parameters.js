// Inputs for bereken_isolatie_opties. Moved from src/services/insulationParams.js and
// fetchAllCalculations: the cost figures and target values are business rules, which
// belong in the API, not in the front-end.
export const TARGET_R_VALUES = [3.0, 4.0, 6.0, 8.0];

export const LAMBDA_W_MK = 0.035;
export const MATERIAAL_COST_PER_M3 = 80;
export const INSTALL_COST_PER_M2_PER_100MM = 25;

// DMN version 23 (spec, "DMN"): ISDE 2026 for roof insulation, one measure (RVO), and three
// assumptions of this sandbox for the yearly saving on gas.
export const SUBSIDIE_PER_M2 = 16.25;
export const SUBSIDIE_MIN_RD = 3.5;
export const SUBSIDIE_MIN_M2 = 20;
export const SUBSIDIE_MAX_M2 = 200;
export const GRAADDAGEN = 2900;
export const KWH_PER_M3_GAS = 8.8;
export const GASPRIJS_PER_M3 = 1.4;

const LOCAL_BASE_URL = 'http://localhost:8081/engine-rest';

/** Inputs from the building data. The roof area is the roof's own, not the floor area. */
export const buildIsolatieParams = (gebouwgegevens) => ({
  huidige_r_waarde: gebouwgegevens.bestaande_isolatie.R_waarde_m2K_per_W,
  dak_oppervlakte_m2: gebouwgegevens.dak.oppervlakte_m2,
  lambda_w_mk: LAMBDA_W_MK,
  materiaal_cost_per_m3: MATERIAAL_COST_PER_M3,
  install_cost_per_m2_per_100mm: INSTALL_COST_PER_M2_PER_100MM,
  subsidie_per_m2: SUBSIDIE_PER_M2,
  subsidie_min_rd: SUBSIDIE_MIN_RD,
  subsidie_min_m2: SUBSIDIE_MIN_M2,
  subsidie_max_m2: SUBSIDIE_MAX_M2,
  graaddagen: GRAADDAGEN,
  kwh_per_m3_gas: KWH_PER_M3_GAS,
  gasprijs_per_m3: GASPRIJS_PER_M3,
});

/**
 * Where Operaton is, from the app settings. The local engine needs a login, which
 * defaults to demo/demo. Elsewhere there is no default, and an empty OPERATON_USER means
 * no login: the public engine evaluates decisions without one.
 *
 * The local engine is a default for development hosts only. With `lokaalStandaard: false`
 * (Azure, where settings come from the process) a missing OPERATON_BASE_URL gives null.
 */
export function operatonConfig(env, { lokaalStandaard = true } = {}) {
  if (!env.OPERATON_BASE_URL && !lokaalStandaard) return null;
  const baseUrl = (env.OPERATON_BASE_URL || LOCAL_BASE_URL).replace(/\/+$/, '');
  const isLocal = baseUrl === LOCAL_BASE_URL;
  const user = env.OPERATON_USER ?? (isLocal ? 'demo' : undefined);
  const password = env.OPERATON_PASSWORD ?? (isLocal ? 'demo' : undefined);
  return { baseUrl, user: user || undefined, password: password || undefined };
}
