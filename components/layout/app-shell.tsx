"use client";

import * as React from "react";
import Link from "next/link";
import { Activity, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { navItemsForRole, NavLinks } from "./nav";
import { UserMenu } from "./user-menu";
import type { Role } from "@/types";

interface AppShellProps {
  fullName: string;
  email: string;
  role: Role;
  children: React.ReactNode;
}

export function AppShell({ fullName, email, role, children }: AppShellProps) {
  const items = navItemsForRole(role);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const Brand = (
    <Link href="/" className="flex items-center gap-2 px-1">
      <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <Activity className="size-4" />
      </span>
      <span className="font-semibold">Activity Tracker</span>
    </Link>
  );

  return (
    <div className="min-h-svh lg:grid lg:grid-cols-[16rem_1fr]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-svh flex-col border-r bg-card/40 p-4 lg:flex">
        <div className="mb-6">{Brand}</div>
        <NavLinks items={items} />
        <div className="mt-auto">
          <UserMenu fullName={fullName} email={email} role={role} />
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="flex flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b bg-background/95 px-4 py-3 backdrop-blur lg:hidden">
          {Brand}
          <Button
            size="icon"
            variant="ghost"
            aria-label="Open menu"
            onClick={() => setMobileOpen(true)}
          >
            <Menu className="size-5" />
          </Button>
        </header>

        {/* Mobile drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              className="absolute inset-0 bg-black/50"
              onClick={() => setMobileOpen(false)}
            />
            <div className="absolute left-0 top-0 flex h-full w-72 flex-col border-r bg-card p-4 shadow-xl">
              <div className="mb-6 flex items-center justify-between">
                {Brand}
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label="Close menu"
                  onClick={() => setMobileOpen(false)}
                >
                  <X className="size-5" />
                </Button>
              </div>
              <NavLinks items={items} onNavigate={() => setMobileOpen(false)} />
              <div className="mt-auto">
                <UserMenu fullName={fullName} email={email} role={role} />
              </div>
            </div>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
