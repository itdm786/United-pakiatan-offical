import "dotenv/config";
import { and, eq, inArray } from "drizzle-orm";
import { db, pool } from "./index";
import { ideologies } from "./schema";
import { PILLAR_COLORS } from "../lib/pillar-colors";

// Only replace the palette assigned by the previous site-wide retheme.
// Future CMS edits and all content fields are preserved.
const previousPalette = [
  "#0B0B0B", "#C53030", "#1F1F1F", "#7F1D1D", "#262626", "#991B1B",
  "#103D32", "#01411C", "#1B4D3E", "#214E34", "#163B30", "#2A473D",
];

async function restorePillarColors() {
  await db.transaction(async (tx) => {
    for (const [slug, color] of Object.entries(PILLAR_COLORS)) {
      await tx
        .update(ideologies)
        .set({ color })
        .where(and(eq(ideologies.slug, slug), inArray(ideologies.color, previousPalette)));
    }
  });
  const rows = await db
    .select({ slug: ideologies.slug, color: ideologies.color })
    .from(ideologies);
  console.table(rows);
}

restorePillarColors()
  .catch((error) => {
    console.error("Unable to restore pillar accents:", error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
