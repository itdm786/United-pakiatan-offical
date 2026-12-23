import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth";
import { AdminApp } from "@/components/admin/AdminApp";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getCurrentAdmin();
  if (!user) {
    redirect("/admin/login");
  }
  return <AdminApp user={user} />;
}
