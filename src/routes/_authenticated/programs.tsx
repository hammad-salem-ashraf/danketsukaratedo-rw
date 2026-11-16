import { createFileRoute } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useMe, fmtMoney } from "@/lib/me";
import { BELTS } from "@/lib/belts";
import { FormDialog, PageHeader, StatusBadge, useDialog, useRemove, useRows, useSave, type Field, type Row } from "@/components/crud";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

void fmtMoney; void BELTS; void StatusBadge;

export const Route = createFileRoute("/_authenticated/programs")({
  head: () => ({ meta: [{ title: "Karate Programs — Danketsu" }, { name: "description", content: "Programs, levels and monthly fees" }] }),
  component: Page,
});

function Page() {
  const { data: me } = useMe();
  const isAdmin = me?.role === "admin";
  const { data: rows = [] } = useRows("programs", "*, coaches(full_name)");
  const { data: coaches = [] } = useRows("coaches");
  void coaches;
  const save = useSave("programs");
  const remove = useRemove("programs");
  const d = useDialog();
  const fields: Field[] = [
    { name: "name", label: "Program name", required: true },
    { name: "level", label: "Level", type: "select", required: true, options: ["Beginner", "Intermediate", "Advanced"].map((v) => ({ value: v, label: v })) },
    { name: "age_group", label: "Age group" },
    { name: "monthly_fee", label: "Monthly fee (RWF)", type: "number" },
    { name: "coach_id", label: "Lead coach", type: "select", options: coaches.map((c) => ({ value: c.id, label: c.full_name })) },
    { name: "description", label: "Description", type: "textarea" },
  ];
  const cols: { label: string; render: (r: Row) => React.ReactNode }[] = [
    { label: "Program", render: (r) => <div><div className="font-medium">{r.name}</div><div className="text-xs text-muted-foreground">{r.description}</div></div> },
    { label: "Level", render: (r) => r.level },
    { label: "Ages", render: (r) => r.age_group ?? "—" },
    { label: "Lead coach", render: (r) => r.coaches?.full_name ?? "—" },
    { label: "Monthly fee", render: (r) => fmtMoney(r.monthly_fee) },
  ];
  return (
    <>
      <PageHeader title="Karate Programs" subtitle="Programs, levels and monthly fees"
        action={isAdmin && <Button onClick={() => d.edit({})}><Plus className="h-4 w-4" />Add</Button>} />
      <div className="rounded-lg border bg-card shadow-card">
        <Table>
          <TableHeader><TableRow>{cols.map((c) => <TableHead key={c.label}>{c.label}</TableHead>)}{isAdmin && <TableHead />}</TableRow></TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.id}>
                {cols.map((c) => <TableCell key={c.label}>{c.render(r)}</TableCell>)}
                {isAdmin && <TableCell className="space-x-1 text-right">
                  <Button size="sm" variant="ghost" onClick={() => d.edit(r)}>Edit</Button>
                  <Button size="sm" variant="ghost" onClick={() => confirm("Delete?") && remove.mutate(r.id)}>Delete</Button>
                </TableCell>}
              </TableRow>
            ))}
            {!rows.length && <TableRow><TableCell colSpan={cols.length + 1} className="py-10 text-center text-muted-foreground">Nothing here yet.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
      <FormDialog open={d.open} onOpenChange={d.setOpen} title={d.row?.id ? "Edit" : "Add"} fields={fields} initial={d.row}
        busy={save.isPending} onSubmit={(r) => save.mutate(r, { onSuccess: () => d.setOpen(false) })} />
    </>
  );
}
