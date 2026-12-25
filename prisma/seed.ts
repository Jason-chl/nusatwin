import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/auth/password";
import { SEMARANG_GEOJSON, IKN_GEOJSON } from "../src/lib/geo/boundaries";
import { runPolicySimulation } from "../src/lib/simulation/engine";
import type { RegionGeoJSON, ScenarioParameters, ScenarioType } from "../src/types";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Nusantara Digital Twin 2045...");

  await prisma.auditLog.deleteMany();
  await prisma.report.deleteMany();
  await prisma.simulationResult.deleteMany();
  await prisma.simulationRun.deleteMany();
  await prisma.scenario.deleteMany();
  await prisma.sensorReading.deleteMany();
  await prisma.dataLayer.deleteMany();
  await prisma.modelVersion.deleteMany();
  await prisma.region.deleteMany();
  await prisma.user.deleteMany();

  const planner = await prisma.user.create({
    data: {
      name: "Raka Pratama, S.T.",
      email: "raka.perencana@bappeda.go.id",
      passwordHash: hashPassword("nusantara2045"),
      role: "planner",
      unit: "Bappeda Bidang Tata Ruang",
    },
  });

  const leader = await prisma.user.create({
    data: {
      name: "Dr. Indriyani Kusuma",
      email: "indriyani.pimpinan@nusantara2045.go.id",
      passwordHash: hashPassword("nusantara2045"),
      role: "leader",
      unit: "Dewan Kebijakan Pembangunan",
    },
  });

  const admin = await prisma.user.create({
    data: {
      name: "Dimas Wijaya",
      email: "dimas.admin@nusantara2045.go.id",
      passwordHash: hashPassword("admin2045"),
      role: "admin",
      unit: "Pusdatin & Infrastruktur AI",
    },
  });

  const semarang = await prisma.region.create({
    data: {
      code: "SMG-01",
      name: "Kota Semarang (Percontohan)",
      province: "Jawa Tengah",
      centerLat: -7.005,
      centerLng: 110.432,
      zoom: 11.4,
      population: 1694740,
      areaKm2: 373.7,
      geojson: JSON.stringify(SEMARANG_GEOJSON),
    },
  });

  const ikn = await prisma.region.create({
    data: {
      code: "IKN-01",
      name: "IKN Nusantara — KIPP & Sepaku",
      province: "Kalimantan Timur",
      centerLat: -0.98,
      centerLng: 116.705,
      zoom: 11.6,
      population: 203000,
      areaKm2: 256.1,
      geojson: JSON.stringify(IKN_GEOJSON),
    },
  });

  const layerTemplates = [
    {
      slug: "density",
      name: "Kepadatan Penduduk",
      unit: "jiwa/km²",
      source: "BPS & Dukcapil 2025",
      description: "Distribusi kepadatan penduduk per kecamatan.",
    },
    {
      slug: "traffic",
      name: "Indeks Kemacetan Lalu Lintas",
      unit: "indeks (0–100)",
      source: "ATCS Dishub & Sensor Jalan",
      description: "Beban volume lalu lintas jam puncak terhadap kapasitas jalan.",
    },
    {
      slug: "flood",
      name: "Risiko Banjir & Rob",
      unit: "indeks (0–100)",
      source: "BNPB InaRISK & BMKG",
      description: "Kerentanan genangan rob pesisir dan luapan sungai.",
    },
    {
      slug: "landuse",
      name: "Lahan Terbangun",
      unit: "% luas wilayah",
      source: "BIG & Citra Sentinel-2",
      description: "Persentase tutupan lahan terbangun vs ruang terbuka hijau.",
    },
  ];

  for (const region of [semarang, ikn]) {
    for (const l of layerTemplates) {
      await prisma.dataLayer.create({
        data: {
          regionId: region.id,
          ...l,
        },
      });
    }
  }

  const sensors = [
    {
      regionId: semarang.id,
      sensorCode: "IOT-SMG-FL01",
      district: "Semarang Utara",
      type: "flood",
      value: 148,
      unit: "cm",
      lat: -6.955,
      lng: 110.412,
      status: "warning",
    },
    {
      regionId: semarang.id,
      sensorCode: "IOT-SMG-TR01",
      district: "Semarang Tengah",
      type: "traffic",
      value: 87,
      unit: "idx",
      lat: -6.982,
      lng: 110.418,
      status: "critical",
    },
    {
      regionId: semarang.id,
      sensorCode: "IOT-SMG-AQ01",
      district: "Semarang Timur",
      type: "air_quality",
      value: 64.5,
      unit: "µg/m³",
      lat: -6.978,
      lng: 110.452,
      status: "warning",
    },
    {
      regionId: semarang.id,
      sensorCode: "IOT-SMG-EN01",
      district: "Tembalang",
      type: "energy",
      value: 412,
      unit: "MW",
      lat: -7.048,
      lng: 110.456,
      status: "normal",
    },
    {
      regionId: semarang.id,
      sensorCode: "IOT-SMG-TR02",
      district: "Banyumanik",
      type: "traffic",
      value: 71,
      unit: "idx",
      lat: -7.046,
      lng: 110.414,
      status: "warning",
    },
    {
      regionId: ikn.id,
      sensorCode: "IOT-IKN-AQ01",
      district: "KIPP Inti Pemerintahan",
      type: "air_quality",
      value: 22.4,
      unit: "µg/m³",
      lat: -0.964,
      lng: 116.705,
      status: "normal",
    },
    {
      regionId: ikn.id,
      sensorCode: "IOT-IKN-EN01",
      district: "Zona Hunian ASN & Barat",
      type: "energy",
      value: 185,
      unit: "MW",
      lat: -0.965,
      lng: 116.665,
      status: "normal",
    },
    {
      regionId: ikn.id,
      sensorCode: "IOT-IKN-FL01",
      district: "Sepaku Timur",
      type: "flood",
      value: 68,
      unit: "cm",
      lat: -0.968,
      lng: 116.745,
      status: "normal",
    },
  ];

  for (const s of sensors) {
    await prisma.sensorReading.create({ data: s });
  }

  const modelV1 = await prisma.modelVersion.create({
    data: {
      version: "v1.2-mvp",
      name: "Nusantara Rule-Regression Engine v1.2",
      engineType: "rule-regression-ts",
      description:
        "Model regresi linier & aturan tata ruang untuk proyeksi kemacetan, risiko banjir, energi, dan emisi hingga 2045.",
      parameters: JSON.stringify({
        congestionElasticity: 1.0,
        floodMitigationFactor: 1.05,
        emissionDecayRate: 1.0,
      }),
      isActive: true,
    },
  });

  await prisma.modelVersion.create({
    data: {
      version: "v1.0-baseline",
      name: "Nusantara Rule Engine v1.0 (Arsip)",
      engineType: "rule-regression-ts",
      description: "Model kalibrasi awal dengan bobot konservatif.",
      parameters: JSON.stringify({
        congestionElasticity: 0.85,
        floodMitigationFactor: 0.9,
        emissionDecayRate: 0.9,
      }),
      isActive: false,
    },
  });

  const seedScenarios: Array<{
    code: string;
    name: string;
    regionId: string;
    geojson: RegionGeoJSON;
    type: ScenarioType;
    description: string;
    parameters: ScenarioParameters;
    horizonYear: number;
  }> = [
    {
      code: "SCN-2045-01",
      name: "Koridor BRT Listrik & TOD Simpang Lima–Tembalang",
      regionId: semarang.id,
      geojson: SEMARANG_GEOJSON,
      type: "transit_corridor",
      description:
        "Pembangunan koridor BRT listrik berjalur khusus dengan integrasi kawasan berorientasi transit (TOD) untuk menekan kemacetan pusat kota.",
      parameters: {
        targetDistrict: "SMG-TGH",
        intensityPct: 80,
        budgetTrillionIdr: 4.2,
        implementationYear: 2027,
        greenBufferPct: 15,
        transitShiftPct: 35,
        renewableSharePct: 40,
      },
      horizonYear: 2035,
    },
    {
      code: "SCN-2045-02",
      name: "Sabuk Hijau Mangrove & Polder Semarang Utara",
      regionId: semarang.id,
      geojson: SEMARANG_GEOJSON,
      type: "green_flood_buffer",
      description:
        "Rehabilitasi sabuk hijau mangrove pesisir, kolam retensi polder, dan tanggul hijau untuk mitigasi banjir rob Semarang Utara dan Timur.",
      parameters: {
        targetDistrict: "SMG-UTR",
        intensityPct: 85,
        budgetTrillionIdr: 5.8,
        implementationYear: 2026,
        greenBufferPct: 42,
        transitShiftPct: 10,
        renewableSharePct: 20,
      },
      horizonYear: 2035,
    },
    {
      code: "SCN-2045-03",
      name: "Microgrid Surya & Zona Nol Emisi KIPP IKN",
      regionId: ikn.id,
      geojson: IKN_GEOJSON,
      type: "solar_grid",
      description:
        "Integrasi panel surya atap gedung pemerintahan dan microgrid cerdas untuk memasok 75% beban listrik KIPP dari energi bersih.",
      parameters: {
        targetDistrict: "IKN-KIPP",
        intensityPct: 90,
        budgetTrillionIdr: 3.6,
        implementationYear: 2026,
        greenBufferPct: 25,
        transitShiftPct: 25,
        renewableSharePct: 75,
      },
      horizonYear: 2045,
    },
  ];

  for (let i = 0; i < seedScenarios.length; i++) {
    const item = seedScenarios[i];
    const scenario = await prisma.scenario.create({
      data: {
        code: item.code,
        name: item.name,
        regionId: item.regionId,
        type: item.type,
        description: item.description,
        parameters: JSON.stringify(item.parameters),
        createdById: planner.id,
      },
    });

    const sim = runPolicySimulation({
      scenarioType: item.type,
      parameters: item.parameters,
      geojson: item.geojson,
      horizonYear: item.horizonYear,
      modelWeightsJson: modelV1.parameters,
    });

    const run = await prisma.simulationRun.create({
      data: {
        runCode: `RUN-00${i + 1}`,
        scenarioId: scenario.id,
        modelId: modelV1.id,
        status: "completed",
        horizonYear: item.horizonYear,
        startedAt: new Date(Date.now() - 1000 * 60 * (45 - i * 10)),
        finishedAt: new Date(Date.now() - 1000 * 60 * (44 - i * 10)),
      },
    });

    await prisma.simulationResult.create({
      data: {
        runId: run.id,
        congestionBaseline: sim.congestionBaseline,
        congestionProjected: sim.congestionProjected,
        floodRiskBaseline: sim.floodRiskBaseline,
        floodRiskProjected: sim.floodRiskProjected,
        emissionsBaseline: sim.emissionsBaseline,
        emissionsProjected: sim.emissionsProjected,
        energyBaseline: sim.energyBaseline,
        energyProjected: sim.energyProjected,
        builtLandBaseline: sim.builtLandBaseline,
        builtLandProjected: sim.builtLandProjected,
        livabilityScore: sim.livabilityScore,
        summaryNote: sim.summaryNote,
        districtBreakdown: JSON.stringify(sim.districtBreakdown),
        yearlyTrajectory: JSON.stringify(sim.yearlyTrajectory),
      },
    });
  }

  await prisma.auditLog.createMany({
    data: [
      {
        userId: admin.id,
        actorName: admin.name,
        action: "MODEL_ACTIVATED",
        target: modelV1.version,
        status: "success",
        detail: "Mengaktifkan model simulasi Nusantara Rule-Regression Engine v1.2",
      },
      {
        userId: planner.id,
        actorName: planner.name,
        action: "SIMULATION_COMPLETED",
        target: "RUN-001",
        status: "success",
        detail: "Simulasi Koridor BRT Listrik & TOD Simpang Lima–Tembalang selesai.",
      },
      {
        userId: leader.id,
        actorName: leader.name,
        action: "DASHBOARD_REVIEW",
        target: "SMG-01",
        status: "success",
        detail: "Peninjauan proyeksi dampak wilayah Kota Semarang.",
      },
    ],
  });

  console.log("Seed selesai!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });