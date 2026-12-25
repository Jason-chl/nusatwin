import { PrismaClient } from "@prisma/client";
import { SEMARANG_GEOJSON, IKN_GEOJSON } from "../src/lib/geo/boundaries";

const prisma = new PrismaClient();

async function main() {
  const targets = [
    { code: "SMG-01", geojson: SEMARANG_GEOJSON },
    { code: "IKN-01", geojson: IKN_GEOJSON },
  ];

  for (const t of targets) {
    const updated = await prisma.region.updateMany({
      where: { code: t.code },
      data: { geojson: JSON.stringify(t.geojson) },
    });
    console.log(`${t.code}: ${updated.count} wilayah diperbarui`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
