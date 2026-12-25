import { z } from "zod";

export const createScenarioSchema = z.object({
  name: z.string().min(4, "Nama skenario minimal 4 karakter").max(120),
  regionId: z.string().min(1, "Wilayah wajib dipilih"),
  type: z.enum([
    "road_expansion",
    "transit_corridor",
    "green_flood_buffer",
    "mixed_zoning",
    "solar_grid",
  ]),
  description: z.string().min(8, "Deskripsi kebijakan minimal 8 karakter").max(600),
  parameters: z.object({
    targetDistrict: z.string().min(1),
    intensityPct: z.coerce.number().min(5).max(100),
    budgetTrillionIdr: z.coerce.number().min(0.1).max(100),
    implementationYear: z.coerce.number().int().min(2026).max(2045),
    greenBufferPct: z.coerce.number().min(0).max(60),
    transitShiftPct: z.coerce.number().min(0).max(70),
    renewableSharePct: z.coerce.number().min(0).max(90),
  }),
});

export const runSimulationSchema = z.object({
  horizonYear: z.coerce.number().int().min(2030).max(2045).default(2035),
  modelId: z.string().optional(),
});

export const ingestSensorSchema = z.object({
  regionCode: z.string().min(2),
  sensorCode: z.string().min(3).max(40),
  district: z.string().min(2).max(80),
  type: z.enum(["traffic", "flood", "air_quality", "energy"]),
  value: z.coerce.number().finite(),
  unit: z.string().min(1).max(24),
  lat: z.coerce.number().min(-12).max(7),
  lng: z.coerce.number().min(94).max(142),
});

export const createModelSchema = z.object({
  version: z.string().min(2).max(32),
  name: z.string().min(3).max(100),
  engineType: z.string().default("rule-regression-ts"),
  description: z.string().min(5).max(400),
  parameters: z.object({
    congestionElasticity: z.coerce.number().min(0.1).max(2.0),
    floodMitigationFactor: z.coerce.number().min(0.1).max(2.0),
    emissionDecayRate: z.coerce.number().min(0.1).max(2.0),
  }),
  isActive: z.boolean().optional(),
});

export const createUserSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email("Email tidak valid"),
  role: z.enum(["planner", "leader", "admin"]),
  unit: z.string().min(2).max(80),
});
