export type UserRole = "planner" | "leader" | "admin";

export type ScenarioType =
  | "road_expansion"
  | "transit_corridor"
  | "green_flood_buffer"
  | "mixed_zoning"
  | "solar_grid";

export type LayerSlug = "density" | "traffic" | "flood" | "landuse";

export interface DistrictProperties {
  code: string;
  name: string;
  population: number;
  densityPerKm2: number;
  trafficIndex: number; // 0 - 100
  floodRisk: number; // 0 - 100
  greenCoverPct: number; // 0 - 100
  builtLandPct: number; // 0 - 100
  emissionsKt: number;
  energyGwh: number;
}

export interface GeoJSONFeature {
  type: "Feature";
  properties: DistrictProperties;
  geometry: {
    type: "Polygon";
    coordinates: number[][][];
  };
}

export interface RegionGeoJSON {
  type: "FeatureCollection";
  features: GeoJSONFeature[];
}

export interface ScenarioParameters {
  targetDistrict: string; // district code or "ALL"
  intensityPct: number; // 10 - 100
  budgetTrillionIdr: number; // 0.1 - 50
  implementationYear: number; // 2026 - 2040
  greenBufferPct: number; // 0 - 50
  transitShiftPct: number; // 0 - 60
  renewableSharePct: number; // 0 - 80
}

export interface DistrictImpact {
  code: string;
  name: string;
  congestionBefore: number;
  congestionAfter: number;
  floodBefore: number;
  floodAfter: number;
  emissionsBefore: number;
  emissionsAfter: number;
  livabilityDelta: number;
}

export interface YearlyPoint {
  year: number;
  baselineCongestion: number;
  projectedCongestion: number;
  baselineEmissions: number;
  projectedEmissions: number;
  baselineFloodRisk: number;
  projectedFloodRisk: number;
}
