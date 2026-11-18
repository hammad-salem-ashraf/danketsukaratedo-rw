import { createFileRoute } from "@tanstack/react-router";
import { useMe, fmtMoney } from "@/lib/me";
import { PageHeader, Stat, useRows } from "@/components/crud";
import { weeklySummary, type Mark } from "@/lib/attendance";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — Danketsu" }, { name: "description", content: "Club overview" }] }),
  component: Dashboard,
});

function Dashboard() {
  const { data: me } = useMe();
  const { data: athletes = [] } = useRows("athletes");
  const { data: sessions = [] } = useRows("training_sessions");
  const { data: payments = [] } = useRows("payments");
  const { data: att = [] } = useRows("attendance", "athlete_id, status, training_sessions(session_date)", "recorded_at");
  const marks: Mark[] = att.map((a) => ({ athlete_id: a.athlete_id, status: a.status, session_date: a.training_sessions?.session_date ?? "" }));
  const summary = weeklySummary(athletes.map((a) => a.id), marks, new Date())
    .map((r) => ({ ...r, a: athletes.find((x) => x.id === r.id) }))
    .sort((x, y) => Number(!!y.reason) - Number(!!x.reason));
  const flagged = summary.filter((r) => r.reason).length;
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
      <div className="mt-10 mb-4 flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-2xl font-bold uppercase">Weekly attendance</h2>
        <p className="text-sm text-muted-foreground">{flagged} athlete{flagged === 1 ? "" : "s"} may need follow-up · sessions attended (present or late)</p>
      </div>
      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader><TableRow><TableHead>Athlete</TableHead>
            {summary[0]?.starts.map((s, i) => <TableHead key={s} className="text-center">{i === 3 ? "This week" : `Wk of ${s.slice(5)}`}</TableHead>)}
            <TableHead>Follow-up</TableHead></TableRow></TableHeader>
          <TableBody>
            {summary.map((r) => (
              <TableRow key={r.id} className={r.reason ? "bg-destructive/10" : ""}>
                <TableCell>{r.a?.full_name}<div className="text-xs text-muted-foreground">{r.a?.membership_no}</div></TableCell>
                {r.counts.map((c, i) => <TableCell key={i} className="text-center font-medium">{c}</TableCell>)}
                <TableCell>{r.reason ? <Badge className="bg-destructive text-destructive-foreground">{r.reason}</Badge> : <span className="text-muted-foreground">OK</span>}</TableCell>
              </TableRow>
            ))}
            {!summary.length && <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">No athletes yet.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
