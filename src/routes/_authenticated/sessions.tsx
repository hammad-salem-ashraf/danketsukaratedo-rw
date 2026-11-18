import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/lib/me";
import { FormDialog, PageHeader, StatusBadge, downloadCsv, useDialog, useRemove, useRows, useSave, type Field, type Row } from "@/components/crud";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/sessions")({
  head: () => ({ meta: [{ title: "Training & Attendance — Danketsu" }, { name: "description", content: "Sessions and attendance records" }] }),
  component: Page,
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;
const STATUSES = ["present", "absent", "late", "excused"];

function Page() {
  const { data: me } = useMe();
  const isAdmin = me?.role === "admin";
  const { data: sessions = [] } = useRows("training_sessions", "*, programs(name), coaches(full_name)", "session_date", false);
  const { data: programs = [] } = useRows("programs");
  const { data: coaches = [] } = useRows("coaches");
  const save = useSave("training_sessions");
  const remove = useRemove("training_sessions");
  const d = useDialog();
  const [open, setOpen] = useState<Row | null>(null);
  const fields: Field[] = [
    { name: "title", label: "Title", required: true },
    { name: "session_date", label: "Date", type: "date", required: true },
    { name: "start_time", label: "Start", type: "time", required: true },
    { name: "end_time", label: "End", type: "time", required: true },
    { name: "location", label: "Location" },
    { name: "program_id", label: "Program", type: "select", options: programs.map((p) => ({ value: p.id, label: p.name })) },
    { name: "coach_id", label: "Coach", type: "select", options: coaches.map((c) => ({ value: c.id, label: c.full_name })) },
    { name: "status", label: "Status", type: "select", required: true, options: ["scheduled", "completed", "cancelled"].map((v) => ({ value: v, label: v })) },
    { name: "notes", label: "Notes", type: "textarea" },
  ];
  const canMark = (s: Row) => isAdmin || (me?.role === "coach" && s.coach_id === me?.coachId);
  return (
    <>
      <PageHeader title="Training & Attendance" subtitle="Sessions and attendance records"
        action={isAdmin && <Button onClick={() => d.edit({ status: "scheduled", location: "Main Dojo" })}><Plus className="mr-1 h-4 w-4" />New session</Button>} />
      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Session</TableHead><TableHead>Coach</TableHead><TableHead>Status</TableHead><TableHead /></TableRow></TableHeader>
          <TableBody>
            {sessions.map((s) => (
              <TableRow key={s.id}>
                <TableCell>{s.session_date}<div className="text-xs text-muted-foreground">{s.start_time?.slice(0, 5)}–{s.end_time?.slice(0, 5)}</div></TableCell>
                <TableCell><div className="font-medium">{s.title}</div><div className="text-xs text-muted-foreground">{s.programs?.name ?? "—"} · {s.location}</div></TableCell>
                <TableCell>{s.coaches?.full_name ?? "—"}</TableCell>
                <TableCell><StatusBadge value={s.status} /></TableCell>
                <TableCell className="space-x-2 text-right whitespace-nowrap">
                  <Button size="sm" variant="outline" onClick={() => setOpen(s)}>Attendance</Button>
                  {isAdmin && <><Button size="sm" variant="ghost" onClick={() => d.edit(s)}>Edit</Button>
                    <Button size="sm" variant="ghost" onClick={() => confirm("Delete session?") && remove.mutate(s.id)}>Delete</Button></>}
                </TableCell>
              </TableRow>
            ))}
            {!sessions.length && <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">No sessions yet.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
      {open && <Attendance session={open} editable={canMark(open)} onClose={() => setOpen(null)} />}
      <FormDialog open={d.open} onOpenChange={d.setOpen} title={d.row?.id ? "Edit session" : "New session"} fields={fields} initial={d.row}
        busy={save.isPending} onSubmit={(r) => { const { programs: _p, coaches: _c, ...rest } = r; void _p; void _c; save.mutate(rest, { onSuccess: () => d.setOpen(false) }); }} />
    </>
  );
}

function Attendance({ session, editable, onClose }: { session: Row; editable: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const { data: athletes = [] } = useRows("athletes", "id, full_name, membership_no, program_id", "full_name", true);
  const { data: marks = [] } = useQuery({
    queryKey: ["attendance", session.id],
    queryFn: async () => {
      const { data, error } = await db.from("attendance").select("*").eq("session_id", session.id);
      if (error) throw error;
      return (data ?? []) as Row[];
    },
  });
  const roster = athletes.filter((a) => !session.program_id || a.program_id === session.program_id || marks.some((m) => m.athlete_id === a.id));
  const mark = async (athleteId: string, status: string) => {
    const ex = marks.find((m) => m.athlete_id === athleteId);
    const q = ex ? db.from("attendance").update({ status }).eq("id", ex.id)
      : db.from("attendance").insert({ session_id: session.id, athlete_id: athleteId, status });
    const { error } = await q;
    if (error) { toast.error(error.message); return; }
    qc.invalidateQueries({ queryKey: ["attendance", session.id] });
  };
  const count = (s: string) => marks.filter((m) => m.status === s).length;
  return (
    <div className="mt-8 rounded-lg border bg-card p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-2xl font-bold uppercase">Attendance — {session.title}</h2>
          <p className="text-sm text-muted-foreground">{session.session_date} · {STATUSES.map((s) => `${count(s)} ${s}`).join(" · ")}</p>
        </div>
        <div className="space-x-2">
          <Button size="sm" variant="outline" onClick={() => downloadCsv(`attendance-${session.session_date}`, marks.map((m) => ({ athlete: athletes.find((a) => a.id === m.athlete_id)?.full_name, status: m.status })))}>Export</Button>
          <Button size="sm" variant="ghost" onClick={onClose}>Close</Button>
        </div>
      </div>
      <Table>
        <TableHeader><TableRow><TableHead>Athlete</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
        <TableBody>
          {roster.map((a) => {
            const cur = marks.find((m) => m.athlete_id === a.id)?.status;
            return (
              <TableRow key={a.id}>
                <TableCell>{a.full_name}<div className="text-xs text-muted-foreground">{a.membership_no}</div></TableCell>
                <TableCell className="space-x-1">
                  {editable ? STATUSES.map((s) => (
                    <Button key={s} size="sm" variant={cur === s ? "default" : "outline"} className="capitalize" onClick={() => mark(a.id, s)}>{s}</Button>
                  )) : cur ? <StatusBadge value={cur} /> : <span className="text-muted-foreground">Not recorded</span>}
                </TableCell>
              </TableRow>
            );
          })}
          {!roster.length && <TableRow><TableCell colSpan={2} className="text-center text-muted-foreground">No athletes in this program.</TableCell></TableRow>}
        </TableBody>
      </Table>
    </div>
  );
}
