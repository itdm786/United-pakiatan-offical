import { redirect } from "next/navigation";
import { getPublishedIdeologies } from "@/lib/cms-data";

export const dynamic = "force-dynamic";

export default async function IdeologiesIndexPage() {
  const list = await getPublishedIdeologies();
  const first = list[0]?.slug || "socialism";
  redirect(`/ideologies/${first}`);
}
