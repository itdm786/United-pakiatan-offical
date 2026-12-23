import { redirect } from "next/navigation";
import { getPublishedManifesto } from "@/lib/cms-data";

export const dynamic = "force-dynamic";

export default async function ManifestoIndexPage() {
  const list = await getPublishedManifesto();
  const first = list[0]?.slug || "education";
  redirect(`/manifesto/${first}`);
}
