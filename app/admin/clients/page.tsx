import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/services/profile-service";
import { getAllClients } from "@/services/client-service";
import { ClientsManager } from "@/components/clients/clients-manager";

export const metadata: Metadata = { title: "Clients · Activity Tracker" };

export default async function AdminClientsPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  if (profile.role !== "admin") redirect("/dashboard");

  const clients = await getAllClients();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Clients</h1>
        <p className="text-sm text-muted-foreground">
          Manage the clients available for activity logging.
        </p>
      </div>
      <ClientsManager clients={clients} canManage />
    </div>
  );
}
