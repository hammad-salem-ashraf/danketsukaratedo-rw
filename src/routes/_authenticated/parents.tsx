import { createFileRoute } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useMe, fmtMoney } from "@/lib/me";
import { BELTS } from "@/lib/belts";
import { FormDialog, PageHeader, StatusBadge, useDialog, useRemove, useRows, useSave, type Field, type Row } from "@/components/crud";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

void fmtMoney; void BELTS; void StatusBadge;

export const Route = createFileRoute("/_authenticated/parents")({
  head: () => ({ meta: [{ title: "Parents & Guardians — Danketsu" }, { name: "description", content: "Families linked to athletes" }] }),
  component: Page,
});

function Page() {
  const { data: me } = useMe();
  const isAdmin = me?.role === "admin";
  const { data: rows = [] } = useRows("parents", "*, athletes(full_name)");
  const { data: coaches = [] } = useRows("coaches");
  void coaches;
  const save = useSave("parents");
  const remove = useRemove("parents");
  const d = useDialog();
  const fields: Field[] = [
    { name: "full_name", label: "Full name", required: true },
    { name: "email", label: "Email", type: "email" },
    { name: "phone", label: "Phone" },
    { name: "address", label: "Address" },
  ];
  const cols: { label: string; render: (r: Row) => React.ReactNode }[] = [
    { label: "Name", render: (r) => <span className="font-medium">{r.full_name}</span> },
    { label: "Contact", render: (r) => <span className="text-xs">{r.email}<br />{r.phone}</span> },
    { label: "Address", render: (r) => r.address ?? "—" },
    { label: "Children", render: (r) => (r.athletes ?? []).map((a: Row) => a.full_name).join(", ") || "—" },
  ];
  return (
    <>
      <PageHeader title="Parents & Guardians" subtitle="Families linked to athletes"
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
