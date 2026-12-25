import type {
  DistrictImpact,
  RegionGeoJSON,
  ScenarioParameters,
  ScenarioType,
  YearlyPoint,
} from "@/types";

interface ModelWeights {
  congestionElasticity: number;
  floodMitigationFactor: number;
  emissionDecayRate: number;
}

const DEFAULT_WEIGHTS: ModelWeights = {
  congestionElasticity: 1.0,
  floodMitigationFactor: 1.0,
  emissionDecayRate: 1.0,
};

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

export function runPolicySimulation(input: {
  scenarioType: ScenarioType;
  parameters: ScenarioParameters;
  geojson: RegionGeoJSON;
  horizonYear: number;
  modelWeightsJson?: string;
}) {
  let weights = DEFAULT_WEIGHTS;
  if (input.modelWeightsJson) {
    try {
      weights = { ...DEFAULT_WEIGHTS, ...JSON.parse(input.modelWeightsJson) };
    } catch {
      weights = DEFAULT_WEIGHTS;
    }
  }

  const features = input.geojson.features;
  const p = input.parameters;
  const intensity = p.intensityPct / 100;
  const yearsActive = Math.max(1, input.horizonYear - p.implementationYear + 1);
  const maturity = clamp(yearsActive / 10, 0.35, 1.0);

  // Policy coefficients per scenario type (rule + regression MVP)
  const policyEffects: Record<
    ScenarioType,
    {
      congestionDelta: number;
      floodDelta: number;
      emissionsDelta: number;
      energyDelta: number;
      builtLandDelta: number;
    }
  > = {
    road_expansion: {
      // Expanding roads relieves short-term traffic but induces demand & raises emissions/built land
      congestionDelta: -14 * intensity * weights.congestionElasticity + 4 * maturity,
      floodDelta: 4.5 * intensity, // extra impervious surface
      emissionsDelta: 11 * intensity,
      energyDelta: 6 * intensity,
      builtLandDelta: 5.5 * intensity,
    },
    transit_corridor: {
      // BRT/MRT shifts commuters away from private vehicles
      congestionDelta:
        (-24 * intensity - 0.35 * p.transitShiftPct) * weights.congestionElasticity,
      floodDelta: -1.5 * intensity,
      emissionsDelta:
        (-19 * intensity - 0.3 * p.transitShiftPct) * weights.emissionDecayRate,
      energyDelta: -4 * intensity + 0.1 * p.transitShiftPct,
      builtLandDelta: 1.8 * intensity,
    },
    green_flood_buffer: {
      // RTH, polder, mangrove, dan tanggul hijau
      congestionDelta: -2.5 * intensity,
      floodDelta:
        (-32 * intensity - 0.45 * p.greenBufferPct) * weights.floodMitigationFactor,
      emissionsDelta: (-12 * intensity - 0.2 * p.greenBufferPct) * weights.emissionDecayRate,
      energyDelta: -3.5 * intensity,
      builtLandDelta: -4.2 * intensity,
    },
    mixed_zoning: {
      // Compact mixed-use TOD zoning reduces trip length
      congestionDelta:
        (-16 * intensity - 0.22 * p.transitShiftPct) * weights.congestionElasticity,
      floodDelta: -4 * (p.greenBufferPct / 100),
      emissionsDelta: -10 * intensity * weights.emissionDecayRate,
      energyDelta: 3.5 * intensity,
      builtLandDelta: 3.2 * intensity,
    },
    solar_grid: {
      // Rooftop solar & smart microgrid transition
      congestionDelta: -1.5 * intensity,
      floodDelta: -1.0 * intensity,
      emissionsDelta:
        (-22 * intensity - 0.38 * p.renewableSharePct) * weights.emissionDecayRate,
      energyDelta: -18 * intensity - 0.25 * p.renewableSharePct,
      builtLandDelta: 0.8 * intensity,
    },
  };

  const baseEffect = policyEffects[input.scenarioType];

  // Aggregate baseline across districts
  let totalTraffic = 0;
  let totalFlood = 0;
  let totalEmissions = 0;
  let totalEnergy = 0;
  let totalBuiltLand = 0;

  const districtBreakdown: DistrictImpact[] = features.map((f) => {
    const props = f.properties;
    const isTarget =
      p.targetDistrict === "ALL" || p.targetDistrict === props.code;
    const localFactor = isTarget ? 1.0 : 0.28; // spillover effect to adjacent districts

    const congBefore = props.trafficIndex;
    const congAfter = round2(
      clamp(congBefore + baseEffect.congestionDelta * localFactor * maturity, 8, 98)
    );

    const floodBefore = props.floodRisk;
    const floodAfter = round2(
      clamp(
        floodBefore +
          (baseEffect.floodDelta - p.greenBufferPct * 0.18) * localFactor * maturity,
        4,
        96
      )
    );

    const emBefore = props.emissionsKt;
    const emAfter = round2(
      clamp(
        emBefore *
          (1 +
            ((baseEffect.emissionsDelta - p.renewableSharePct * 0.15) / 100) *
              localFactor *
              maturity),
        12,
        emBefore * 1.6
      )
    );

    const livabilityDelta = round2(
      (congBefore - congAfter) * 0.35 +
        (floodBefore - floodAfter) * 0.4 +
        ((emBefore - emAfter) / Math.max(1, emBefore)) * 25
    );

    totalTraffic += props.trafficIndex;
    totalFlood += props.floodRisk;
    totalEmissions += props.emissionsKt;
    totalEnergy += props.energyGwh;
    totalBuiltLand += props.builtLandPct;

    return {
      code: props.code,
      name: props.name,
      congestionBefore: round2(congBefore),
      congestionAfter: congAfter,
      floodBefore: round2(floodBefore),
      floodAfter: floodAfter,
      emissionsBefore: round2(emBefore),
      emissionsAfter: emAfter,
      livabilityDelta,
    };
  });

  const n = Math.max(1, features.length);
  const congestionBaseline = round2(totalTraffic / n);
  const floodRiskBaseline = round2(totalFlood / n);
  const emissionsBaseline = round2(totalEmissions);
  const energyBaseline = round2(totalEnergy);
  const builtLandBaseline = round2(totalBuiltLand / n);

  const congestionProjected = round2(
    districtBreakdown.reduce((acc, d) => acc + d.congestionAfter, 0) / n
  );
  const floodRiskProjected = round2(
    districtBreakdown.reduce((acc, d) => acc + d.floodAfter, 0) / n
  );
  const emissionsProjected = round2(
    districtBreakdown.reduce((acc, d) => acc + d.emissionsAfter, 0)
  );
  const energyProjected = round2(
    clamp(
      energyBaseline * (1 + (baseEffect.energyDelta / 100) * maturity),
      energyBaseline * 0.55,
      energyBaseline * 1.45
    )
  );
  const builtLandProjected = round2(
    clamp(builtLandBaseline + baseEffect.builtLandDelta * maturity, 10, 95)
  );

  const livabilityScore = round2(
    clamp(
      100 -
        congestionProjected * 0.35 -
        floodRiskProjected * 0.35 -
        (emissionsProjected / Math.max(1, emissionsBaseline)) * 18,
      20,
      96
    )
  );

  // Build yearly trajectory 2025 -> horizonYear
  const yearlyTrajectory: YearlyPoint[] = [];
  const startYear = 2025;
  for (let y = startYear; y <= input.horizonYear; y += 2) {
    const progress =
      y < p.implementationYear
        ? 0
        : clamp((y - p.implementationYear + 1) / Math.max(1, input.horizonYear - p.implementationYear + 1), 0, 1);

    // Business-as-usual baseline drifts slightly worse over time
    const bauDrift = 1 + ((y - startYear) / 20) * 0.14;
    const baseCong = round2(clamp(congestionBaseline * bauDrift, 10, 96));
    const baseEm = round2(emissionsBaseline * (1 + ((y - startYear) / 20) * 0.18));
    const baseFlood = round2(clamp(floodRiskBaseline * (1 + ((y - startYear) / 20) * 0.12), 5, 95));

    const projCong = round2(
      baseCong + (congestionProjected - congestionBaseline) * progress
    );
    const projEm = round2(
      baseEm + (emissionsProjected - emissionsBaseline) * progress
    );
    const projFlood = round2(
      baseFlood + (floodRiskProjected - floodRiskBaseline) * progress
    );

    yearlyTrajectory.push({
      year: y,
      baselineCongestion: baseCong,
      projectedCongestion: clamp(projCong, 8, 96),
      baselineEmissions: baseEm,
      projectedEmissions: clamp(projEm, 20, baseEm * 1.5),
      baselineFloodRisk: baseFlood,
      projectedFloodRisk: clamp(projFlood, 4, 95),
    });
  }

  const congDiff = round2(congestionProjected - congestionBaseline);
  const floodDiff = round2(floodRiskProjected - floodRiskBaseline);
  const emDiffPct = round2(
    ((emissionsProjected - emissionsBaseline) / Math.max(1, emissionsBaseline)) * 100
  );

  const summaryNote = `Simulasi hingga tahun ${input.horizonYear} memproyeksikan perubahan indeks kemacetan ${
    congDiff <= 0 ? `turun ${Math.abs(congDiff)} poin` : `naik ${congDiff} poin`
  }, risiko banjir ${
    floodDiff <= 0 ? `turun ${Math.abs(floodDiff)} poin` : `naik ${floodDiff} poin`
  }, dan emisi karbon ${
    emDiffPct <= 0 ? `berkurang ${Math.abs(emDiffPct)}%` : `meningkat ${emDiffPct}%`
  } dibandingkan kondisi dasar.`;

  return {
    congestionBaseline,
    congestionProjected,
    floodRiskBaseline,
    floodRiskProjected,
    emissionsBaseline,
    emissionsProjected,
    energyBaseline,
    energyProjected,
    builtLandBaseline,
    builtLandProjected,
    livabilityScore,
    summaryNote,
    districtBreakdown,
    yearlyTrajectory,
  };
}
