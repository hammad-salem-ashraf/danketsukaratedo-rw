import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { queryOptions, useSuspenseQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Download, Printer, Pencil, Award } from "lucide-react";
import { toast } from "sonner";
import { getPerformance, saveAssessment } from "@/lib/performance.functions";
import { assessmentFields, assessmentSchema, canEditAssessment } from "@/lib/performance";
import { pageMeta } from "@/lib/page-meta";
import { PageHeader, Stat, downloadCsv } from "@/components/crud";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const performanceQuery = queryOptions({ queryKey: ["performance"], queryFn: () => getPerformance() });
type Assessment = Awaited<ReturnType<typeof getPerformance>>["assessments"][number];

export const Route = createFileRoute("/_authenticated/performance")({
  head: () => pageMeta("Athlete Performance — Danketsu Karate-Do Club", "Athlete assessments, coach evaluations, training milestones and development history."),
  loader: ({ context }) => context.queryClient.ensureQueryData(performanceQuery),
  component: Performance,
});

function Performance() {
  const { data } = useSuspenseQuery(performanceQuery);
  const qc = useQueryClient();
  const save = useServerFn(saveAssessment);
  const [athleteId, setAthleteId] = useState("all");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Assessment | null>(null);
  const [formAthlete, setFormAthlete] = useState("");
  const [error, setError] = useState("");
  const mutation = useMutation({
    mutationFn: save,
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["performance"] });
      setOpen(false); toast.success("Assessment saved");
    },
    onError: (e: Error) => setError(e.message),
  });
  const editableAthletes = data.athletes.filter((a) => canEditAssessment(data.actor, a.coach_id));
  const visibleAthletes = data.athletes.filter((a) => (athleteId === "all" || a.id === athleteId) &&
    `${a.full_name} ${a.membership_no}`.toLowerCase().includes(search.toLowerCase()));
  const visibleIds = new Set(visibleAthletes.map((a) => a.id));
  const records = data.assessments.filter((a) => visibleIds.has(a.athlete_id));
  const assessed = new Set(records.map((a) => a.athlete_id)).size;
  function edit(record: Assessment | null) {
    setEditing(record); setError("");
    setFormAthlete(record?.athlete_id ?? (athleteId !== "all" && editableAthletes.some((a) => a.id === athleteId) ? athleteId : editableAthletes[0]?.id ?? ""));
    setOpen(true);
  }
  function exportRecords() {
    downloadCsv("danketsu-athlete-progress", records.map((r) => ({
      athlete: data.athletes.find((a) => a.id === r.athlete_id)?.full_name,
      membership: data.athletes.find((a) => a.id === r.athlete_id)?.membership_no,
      date: r.assessed_on, coach: r.coaches?.full_name ?? "Club administrator",
      ...Object.fromEntries(assessmentFields.map((field) => [field.label, r[field.name]])),
      milestone: r.milestone,
    })));
  }
  return <section className="performance-page min-w-0">
    <PageHeader title="Athlete Performance" action={<div className="flex flex-wrap gap-2 print:hidden">
      <Button variant="outline" size="icon" title="Export progress CSV" aria-label="Export progress CSV" disabled={!records.length} onClick={exportRecords}><Download className="h-4 w-4" /></Button>
      <Button variant="outline" size="icon" title="Print progress report" aria-label="Print progress report" disabled={!records.length} onClick={() => window.print()}><Printer className="h-4 w-4" /></Button>
      {editableAthletes.length > 0 && <Button onClick={() => edit(null)}><Plus className="h-4 w-4" />New assessment</Button>}
    </div>} />
    <div className="mb-6 grid gap-4 sm:grid-cols-3">
      <Stat label="Athletes assessed" value={`${assessed} / ${visibleAthletes.length}`} />
      <Stat label="Assessments" value={records.length} />
      <Stat label="Milestones recorded" value={records.filter((r) => r.milestone).length} />
    </div>
    <div className="mb-6 flex flex-col gap-3 sm:flex-row print:hidden">
      <div className="min-w-0 flex-1"><Label htmlFor="performance-search">Search athletes</Label><Input id="performance-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name or membership number" /></div>
      <div className="min-w-0 sm:w-72"><Label htmlFor="performance-athlete">Athlete</Label><Select value={athleteId} onValueChange={setAthleteId}>
        <SelectTrigger id="performance-athlete" className="w-full"><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value="all">All athletes</SelectItem>{data.athletes.map((a) => <SelectItem key={a.id} value={a.id}>{a.full_name}</SelectItem>)}</SelectContent>
      </Select></div>
    </div>
    <h2 className="mb-3 text-2xl font-bold uppercase">Development overview</h2>
    <div className="mb-8 overflow-hidden rounded-md border">
      <Table><TableHeader><TableRow><TableHead>Athlete</TableHead><TableHead>Belt</TableHead><TableHead>Last assessment</TableHead><TableHead>Records</TableHead><TableHead className="print:hidden" /></TableRow></TableHeader>
        <TableBody>{visibleAthletes.map((a) => {
          const history = records.filter((r) => r.athlete_id === a.id);
          return <TableRow key={a.id}><TableCell className="font-medium">{a.full_name}<div className="text-xs text-muted-foreground">{a.membership_no}</div></TableCell><TableCell>{a.belt_rank}</TableCell><TableCell>{history[0]?.assessed_on ?? "Not yet assessed"}</TableCell><TableCell>{history.length}</TableCell><TableCell className="print:hidden"><Button variant="ghost" size="sm" onClick={() => setAthleteId(a.id)}>View history</Button></TableCell></TableRow>;
        })}{!visibleAthletes.length && <TableRow><TableCell colSpan={5} className="py-8 text-center text-muted-foreground">{search ? "No matching athletes." : "No athletes available."}</TableCell></TableRow>}</TableBody>
      </Table>
    </div>
    <h2 className="mb-4 text-2xl font-bold uppercase">Development history</h2>
    <div className="space-y-4">{records.map((r) => {
      const athlete = data.athletes.find((a) => a.id === r.athlete_id);
      return <article key={r.id} className="break-inside-avoid rounded-md border bg-card p-5">
        <header className="mb-4 flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-xl font-bold">{athlete?.full_name}</h3><p className="text-sm text-muted-foreground"><time>{r.assessed_on}</time> · {r.coaches?.full_name ?? "Club administrator"}</p></div>
          {canEditAssessment(data.actor, athlete?.coach_id ?? null, r.created_by) && <Button variant="ghost" size="icon" title="Edit assessment" aria-label="Edit assessment" onClick={() => edit(r)} className="print:hidden"><Pencil className="h-4 w-4" /></Button>}
        </header>
        <dl className="grid gap-4 sm:grid-cols-2">{assessmentFields.map((field) => <div key={field.name} className="min-w-0"><dt className="mb-1 text-xs font-semibold uppercase text-muted-foreground">{field.label}</dt><dd className="whitespace-pre-wrap break-words text-sm">{r[field.name]}</dd></div>)}</dl>
        {r.milestone && <p className="mt-5 flex items-start gap-2 border-t pt-4 text-sm font-medium"><Award className="h-4 w-4 shrink-0 text-success" /><span className="whitespace-pre-wrap break-words">{r.milestone}</span></p>}
      </article>;
    })}{!records.length && <p className="border-y py-10 text-center text-muted-foreground">No assessments recorded for these athletes.</p>}</div>
    <Dialog open={open} onOpenChange={(value) => { if (!mutation.isPending) setOpen(value); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl"><DialogHeader><DialogTitle>{editing ? "Edit assessment" : "New assessment"}</DialogTitle></DialogHeader>
        <form key={editing?.id ?? "new"} className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => {
          e.preventDefault(); if (mutation.isPending) return;
          const form = new FormData(e.currentTarget);
          const input = { ...(editing ? { id: editing.id } : {}), athlete_id: formAthlete,
            assessed_on: String(form.get("assessed_on") ?? ""),
            ...Object.fromEntries(assessmentFields.map((f) => [f.name, String(form.get(f.name) ?? "")])),
            milestone: String(form.get("milestone") ?? "").trim() || null };
          const parsed = assessmentSchema.safeParse(input);
          if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Complete the required fields."); return; }
          setError(""); mutation.mutate({ data: parsed.data });
        }}>
          <div className="min-w-0 space-y-1.5"><Label htmlFor="assessment-athlete">Athlete *</Label><Select value={formAthlete} onValueChange={setFormAthlete} disabled={!!editing || mutation.isPending}><SelectTrigger id="assessment-athlete" className="w-full"><SelectValue placeholder="Select athlete" /></SelectTrigger><SelectContent>{editableAthletes.map((a) => <SelectItem key={a.id} value={a.id}>{a.full_name}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-1.5"><Label htmlFor="assessment-date">Assessment date *</Label><Input id="assessment-date" name="assessed_on" type="date" required defaultValue={editing?.assessed_on ?? new Date().toISOString().slice(0, 10)} disabled={mutation.isPending} /></div>
          {assessmentFields.map((field) => <div key={field.name} className="min-w-0 space-y-1.5"><Label htmlFor={field.name}>{field.label} *</Label><Textarea id={field.name} name={field.name} required maxLength={5000} defaultValue={editing?.[field.name] ?? ""} disabled={mutation.isPending} /></div>)}
          <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="assessment-milestone">Training milestone</Label><Textarea id="assessment-milestone" name="milestone" maxLength={5000} defaultValue={editing?.milestone ?? ""} disabled={mutation.isPending} /></div>
          {error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{error}</p>}
          <DialogFooter className="sm:col-span-2"><Button type="button" variant="outline" disabled={mutation.isPending} onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" disabled={mutation.isPending || !formAthlete}>{mutation.isPending ? "Saving…" : "Save assessment"}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  </section>;
}