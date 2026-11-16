import { createFileRoute } from "@tanstack/react-router";
import { useMe, fmtMoney } from "@/lib/me";
import { PageHeader, Stat, useRows } from "@/components/crud";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — Danketsu" }, { name: "description", content: "Club overview" }] }),
  component: Dashboard,
});

function Dashboard() {
  const { data: me } = useMe();
  const { data: athletes = [] } = useRows("athletes");
  const { data: sessions = [] } = useRows("training_sessions");
  const { data: payments = [] } = useRows("payments");
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = sessions.filter((s) => s.session_date >= today && s.status === "scheduled");
  const paid = payments.filter((p) => p.status === "paid").reduce((a, p) => a + Number(p.amount), 0);
  const due = payments.filter((p) => p.status !== "paid").reduce((a, p) => a + Number(p.amount), 0);
  return (
    <>
      <PageHeader title="Dashboard" subtitle={`Welcome, ${me?.profile?.full_name || me?.user.email}`} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label={me?.role === "parent" ? "My children" : "Athletes"} value={athletes.length} />
        <Stat label="Upcoming sessions" value={upcoming.length} />
        <Stat label="Paid" value={fmtMoney(paid)} />
        <Stat label="Outstanding" value={fmtMoney(due)} />
      </div>
    </>
  );
}
