import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/services/profile-service";
import { AppShell } from "@/components/layout/app-shell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");

  return (
    <AppShell
      fullName={profile.full_name}
      email={profile.email}
      role={profile.role}
    >
      {children}
    </AppShell>
  );
}
