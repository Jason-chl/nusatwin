export interface CleanedSensorResult {
  accepted: boolean;
  status: "normal" | "warning" | "critical";
  cleanedValue: number;
  reason?: string;
}

const BOUNDS: Record<
  "traffic" | "flood" | "air_quality" | "energy",
  { min: number; max: number; warn: number; crit: number }
> = {
  traffic: { min: 0, max: 100, warn: 68, crit: 85 },
  flood: { min: 0, max: 500, warn: 120, crit: 200 }, // cm tinggi muka air
  air_quality: { min: 0, max: 500, warn: 55, crit: 150 }, // PM2.5 ug/m3
  energy: { min: 0, max: 10000, warn: 650, crit: 850 }, // MW beban gardu
};

export function cleanAndClassifySensor(
  type: "traffic" | "flood" | "air_quality" | "energy",
  rawValue: number
): CleanedSensorResult {
  const cfg = BOUNDS[type];
  if (Number.isNaN(rawValue) || rawValue < cfg.min || rawValue > cfg.max) {
    return {
      accepted: false,
      status: "critical",
      cleanedValue: rawValue,
      reason: `Nilai di luar batas wajar (${cfg.min}–${cfg.max}) untuk sensor ${type}`,
    };
  }

  const cleanedValue = Math.round(rawValue * 100) / 100;
  let status: "normal" | "warning" | "critical" = "normal";
  if (cleanedValue >= cfg.crit) {
    status = "critical";
  } else if (cleanedValue >= cfg.warn) {
    status = "warning";
  }

  return {
    accepted: true,
    status,
    cleanedValue,
  };
}
