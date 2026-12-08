import type {
  CitizenReport,
  DepthBand,
  Locality,
  RiskBreakdown,
  RiskTier,
  SimulationResult,
} from '../types';

/**
 * Transparent Jabalpur Civic Flood Risk Formula (0–100 Scale)
 *
 * Risk =
 *   35% Rainfall Load (normalized against 100 mm/hr extreme cloudburst benchmark)
 * + 25% Drainage Stress (blocked_drain_% + open hazardous chamber penalty)
 * + 20% Low-Lying Terrain Index (underbridge / nallah depression / ghat elevation)
 * + 10% Historic Waterlogging Incidents
 * + 10% Recent Citizen Hazard Reports (live feedback loop from citizen portal)
 *
 * Plus Bargi Dam Gate Release Modifier: +12 points (capped at 100) for Narmada-backwater
 * and Omti/Khandari outfall-sensitive localities when dam sluice gates are open.
 */
export const RISK_WEIGHTS = {
  RAINFALL: 0.35,
  DRAINAGE: 0.25,
  TERRAIN: 0.2,
  HISTORIC: 0.1,
  CITIZEN: 0.1,
} as const;

export function getRiskTier(score: number): RiskTier {
  if (score >= 75) return 'red';
  if (score >= 55) return 'orange';
  if (score >= 30) return 'yellow';
  return 'green';
}

export function getDepthBand(depthCm: number): DepthBand {
  if (depthCm >= 40) return 'waist';
  if (depthCm >= 15) return 'knee';
  if (depthCm >= 5) return 'ankle';
  return 'none';
}

export function calculateLocalityRisk(
  locality: Locality,
  rainfallMmHr: number,
  citizenReports: CitizenReport[],
  bargiDamRelease: boolean,
  blockedDrainOverridePct?: number
): RiskBreakdown {
  // 1. Rainfall Load (0–100 raw -> max 35 weighted)
  const rawRainfall = Math.min(100, (rainfallMmHr / 95) * 100);
  const rainfallComponent = Number((rawRainfall * RISK_WEIGHTS.RAINFALL).toFixed(1));

  // 2. Drainage Stress (0–100 raw -> max 25 weighted)
  const effectiveBlockedPct =
    blockedDrainOverridePct !== undefined
      ? blockedDrainOverridePct
      : locality.baseBlockedDrainPct;
  const chamberPenalty = Math.min(30, locality.openChambersCount * 6);
  const rawDrainage = Math.min(100, effectiveBlockedPct * 0.78 + chamberPenalty);
  const drainageComponent = Number((rawDrainage * RISK_WEIGHTS.DRAINAGE).toFixed(1));

  // 3. Low-Lying Terrain Index (0–100 raw -> max 20 weighted)
  const rawTerrain = Math.min(100, locality.terrainIndex);
  const terrainComponent = Number((rawTerrain * RISK_WEIGHTS.TERRAIN).toFixed(1));

  // 4. Historic Incidents (0–100 raw -> max 10 weighted)
  const rawHistoric = Math.min(100, locality.historicIncidents);
  const historicComponent = Number((rawHistoric * RISK_WEIGHTS.HISTORIC).toFixed(1));

  // 5. Recent Citizen Reports (each report adds +34 raw up to 100 -> max 10 weighted)
  const localReports = citizenReports.filter((r) => r.localityId === locality.id);
  const rawCitizen = Math.min(100, localReports.length * 34);
  const citizenComponent = Number((rawCitizen * RISK_WEIGHTS.CITIZEN).toFixed(1));

  let total =
    rainfallComponent +
    drainageComponent +
    terrainComponent +
    historicComponent +
    citizenComponent;

  const bargiBonusApplied = bargiDamRelease && locality.bargiSensitive;
  if (bargiBonusApplied) {
    total += 12;
  }

  const totalScore = Math.min(100, Math.round(total));

  return {
    localityId: locality.id,
    totalScore,
    tier: getRiskTier(totalScore),
    rainfallComponent,
    drainageComponent,
    terrainComponent,
    historicComponent,
    citizenComponent,
    citizenReportCount: localReports.length,
    bargiBonusApplied,
  };
}

/**
 * Interactive Flood-Risk & Drainage Runoff Simulation
 * excess = rainfall * runoff_coeff - effective_drain_capacity
 */
export function simulateRunoffDepth(
  locality: Locality,
  rainfallMmHr: number,
  durationHrs: number,
  blockedDrainPct: number,
  bargiDamRelease: boolean
): SimulationResult {
  // Effective drainage drops linearly as silt/plastic blockage increases
  const effectiveDrainCapacity =
    locality.drainCapacityMmHr * Math.max(0.12, 1 - blockedDrainPct / 100);

  const incomingRunoff = rainfallMmHr * locality.runoffCoeff;
  const excessMmHr = Math.max(0, incomingRunoff - effectiveDrainCapacity);

  // Convert accumulated excess mm into local street ponding cm using terrain pooling factor
  const terrainPoolingFactor = 0.08 + (locality.terrainIndex / 100) * 0.17;
  const durationMultiplier = Math.pow(Math.max(1, durationHrs), 0.78);
  let depthCm = excessMmHr * terrainPoolingFactor * durationMultiplier;

  // Underbridge depression traps runoff faster
  if (locality.isUnderbridge && excessMmHr > 0) {
    depthCm *= 1.38;
  }

  // Bargi Dam gate release creates tailwater backflow in Narmada-connected ghats & Omti outfall
  if (bargiDamRelease && locality.bargiSensitive) {
    depthCm += 18 + durationHrs * 1.4;
  }

  const roundedDepth = Number(depthCm.toFixed(1));
  const depthBand = getDepthBand(roundedDepth);
  const roadImpassable =
    (locality.isUnderbridge && roundedDepth >= 15) || roundedDepth >= 32;

  const submergedManholes =
    roundedDepth >= 10
      ? locality.openChambersCount
      : roundedDepth >= 5
        ? Math.ceil(locality.openChambersCount / 2)
        : 0;

  return {
    localityId: locality.id,
    depthCm: roundedDepth,
    depthBand,
    roadImpassable,
    submergedManholes,
    excessMmHr: Number(excessMmHr.toFixed(1)),
  };
}
