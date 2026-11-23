import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { LayoutDashboard, Users, UserCog, Baby, BookOpen, CalendarDays, Wallet, ShieldCheck, LogOut, TrendingUp } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useMe, type Role } from "@/lib/me";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  component: Layout,
});

const NAV: { to: string; label: string; icon: typeof Users; roles: Role[] }[] = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["admin", "coach", "athlete", "parent"] },
  { to: "/athletes", label: "Athletes", icon: Users, roles: ["admin", "coach", "parent"] },
  { to: "/coaches", label: "Coaches", icon: UserCog, roles: ["admin"] },
  { to: "/parents", label: "Parents", icon: Baby, roles: ["admin"] },
  { to: "/programs", label: "Programs", icon: BookOpen, roles: ["admin", "coach", "athlete", "parent"] },
  { to: "/sessions", label: "Training & Attendance", icon: CalendarDays, roles: ["admin", "coach", "athlete", "parent"] },
  { to: "/performance", label: "Athlete Performance", icon: TrendingUp, roles: ["admin", "coach", "athlete", "parent"] },
  { to: "/payments", label: "Payments & Fees", icon: Wallet, roles: ["admin", "athlete", "parent"] },
  { to: "/users", label: "User Accounts", icon: ShieldCheck, roles: ["admin"] },
];

const ROLE_LABEL: Record<Role, string> = { admin: "Club Administrator", coach: "Coach / Instructor", athlete: "Athlete", parent: "Parent / Guardian" };

function Layout() {
  const { data: me, isLoading } = useMe();
  const qc = useQueryClient();
  const navigate = useNavigate();

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  if (isLoading) return <div className="p-10 text-muted-foreground">Loading…</div>;

  if (!me?.role || me.profile?.status !== "active") {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="max-w-md rounded-lg border bg-card p-8 text-center shadow-card">
          <h1 className="text-3xl font-bold uppercase">Awaiting approval</h1>
          <p className="mt-3 text-muted-foreground">
            {me?.profile?.status === "suspended" ? "Your account is suspended. Contact the club administrator." :
              "Your account request has been sent. The club administrator will activate it soon."}
          </p>
          <Button variant="outline" className="mt-6" onClick={signOut}>Sign out</Button>
        </div>
      </div>
    );
  }

  const role = me.role;
  const items = NAV.filter((n) => n.roles.includes(role));
  return (
    <div className="flex min-h-screen">
      <aside className="bg-ink sticky top-0 hidden h-screen w-64 shrink-0 flex-col text-sidebar-foreground md:flex">
        <div className="border-b border-sidebar-border p-5">
          <div className="font-display text-xl font-bold tracking-widest">団結 DANKETSU</div>
          <div className="text-xs uppercase tracking-wider text-sidebar-foreground/60">Karate-Do Club</div>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {items.map((n) => (
            <Link key={n.to} to={n.to}
              className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              activeProps={{ className: "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary" }}>
              <n.icon className="h-4 w-4" />{n.label}
            </Link>
          ))}
        </nav>
        <div className="border-t border-sidebar-border p-4">
          <div className="truncate text-sm font-medium">{me.profile?.full_name || me.user.email}</div>
          <div className="text-xs text-sidebar-primary">{ROLE_LABEL[me.role]}</div>
          <button onClick={signOut} className="mt-3 flex items-center gap-2 text-xs text-sidebar-foreground/70 hover:text-sidebar-foreground">
            <LogOut className="h-3 w-3" /> Sign out
          </button>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <div className="flex gap-2 overflow-x-auto border-b bg-card p-2 md:hidden">
          {items.map((n) => (
            <Link key={n.to} to={n.to} className="whitespace-nowrap rounded px-3 py-1 text-sm" activeProps={{ className: "bg-primary text-primary-foreground" }}>{n.label}</Link>
          ))}
          <button onClick={signOut} className="px-3 text-sm">Sign out</button>
        </div>
        <main className="mx-auto max-w-7xl p-6 lg:p-10"><Outlet /></main>
      </div>
    </div>
  );
}
