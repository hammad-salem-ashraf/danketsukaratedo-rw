import { createFileRoute } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useMe, fmtMoney } from "@/lib/me";
import { BELTS } from "@/lib/belts";
import { FormDialog, PageHeader, StatusBadge, useDialog, useRemove, useRows, useSave, type Field, type Row } from "@/components/crud";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

void fmtMoney; void BELTS; void StatusBadge;

export const Route = createFileRoute("/_authenticated/coaches")({
  head: () => ({ meta: [{ title: "Coaches — Danketsu" }, { name: "description", content: "Instructors, qualifications and specializations" }] }),
  component: Page,
});

function Page() {
  const { data: me } = useMe();
  const isAdmin = me?.role === "admin";
  const { data: rows = [] } = useRows("coaches", "*");
  const { data: coaches = [] } = useRows("coaches");
  void coaches;
  const save = useSave("coaches");
  const remove = useRemove("coaches");
  const d = useDialog();
  const fields: Field[] = [
    { name: "full_name", label: "Full name", required: true },
    { name: "email", label: "Email", type: "email" },
    { name: "phone", label: "Phone" },
    { name: "belt_rank", label: "Rank", required: true },
    { name: "specialization", label: "Specialization" },
    { name: "years_experience", label: "Years of experience", type: "number" },
    { name: "status", label: "Status", type: "select", required: true, options: ["active", "inactive"].map((v) => ({ value: v, label: v })) },
    { name: "qualifications", label: "Qualifications", type: "textarea" },
  ];
  const cols: { label: string; render: (r: Row) => React.ReactNode }[] = [
    { label: "Name", render: (r) => <span className="font-medium">{r.full_name}</span> },
    { label: "Rank", render: (r) => r.belt_rank },
    { label: "Specialization", render: (r) => r.specialization ?? "—" },
    { label: "Experience", render: (r) => `${r.years_experience} yrs` },
    { label: "Contact", render: (r) => <span className="text-xs">{r.email}<br />{r.phone}</span> },
    { label: "Status", render: (r) => <StatusBadge value={r.status} /> },
  ];
  return (
    <>
      <PageHeader title="Coaches" subtitle="Instructors, qualifications and specializations"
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
