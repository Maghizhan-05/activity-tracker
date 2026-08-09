import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/services/profile-service";
import { getAllClients } from "@/services/client-service";
import { ClientsManager } from "@/components/clients/clients-manager";

export const metadata: Metadata = { title: "Clients · Activity Tracker" };

export default async function ClientsPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");

  const clients = await getAllClients();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Clients</h1>
        <p className="text-sm text-muted-foreground">
          {profile.role === "admin"
            ? "Manage the clients available for activity logging."
            : "Clients you can log activity against — add one if it's missing."}
        </p>
      </div>
      <ClientsManager
        clients={clients}
        canManage={profile.role === "admin"}
        canCreate
      />
    </div>
  );
}
