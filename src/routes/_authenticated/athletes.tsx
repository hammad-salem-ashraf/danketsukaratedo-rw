import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Download } from "lucide-react";
import { useMe } from "@/lib/me";
import { BELTS } from "@/lib/belts";
import { FormDialog, PageHeader, StatusBadge, downloadCsv, useDialog, useRemove, useRows, useSave, type Field } from "@/components/crud";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/athletes")({
  head: () => ({ meta: [{ title: "Athletes — Danketsu" }, { name: "description", content: "Athlete registry" }] }),
  component: Athletes,
});

function Athletes() {
  const { data: me } = useMe();
  const isAdmin = me?.role === "admin";
  const { data: rows = [] } = useRows("athletes", "*, programs(name), coaches(full_name), parents(full_name)");
  const { data: programs = [] } = useRows("programs");
  const { data: coaches = [] } = useRows("coaches");
  const { data: parents = [] } = useRows("parents");
  const save = useSave("athletes");
  const remove = useRemove("athletes");
  const d = useDialog();
  const [q, setQ] = useState("");

  const fields: Field[] = [
    { name: "full_name", label: "Full name", required: true },
    { name: "date_of_birth", label: "Date of birth", type: "date" },
    { name: "gender", label: "Gender", type: "select", options: [{ value: "Male", label: "Male" }, { value: "Female", label: "Female" }] },
    { name: "belt_rank", label: "Belt rank", type: "select", options: BELTS, required: true },
    { name: "email", label: "Email", type: "email" },
    { name: "phone", label: "Phone" },
    { name: "program_id", label: "Program", type: "select", options: programs.map((p) => ({ value: p.id, label: p.name })) },
    { name: "coach_id", label: "Coach", type: "select", options: coaches.map((c) => ({ value: c.id, label: c.full_name })) },
    { name: "parent_id", label: "Parent / Guardian", type: "select", options: parents.map((p) => ({ value: p.id, label: p.full_name })) },
    { name: "membership_status", label: "Membership", type: "select", required: true, options: ["active", "pending", "expired", "suspended"].map((v) => ({ value: v, label: v })) },
  ];

  const filtered = rows.filter((r) => `${r.full_name} ${r.membership_no} ${r.belt_rank}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <PageHeader title={me?.role === "parent" ? "My children" : me?.role === "coach" ? "My athletes" : "Athletes"}
        subtitle={`${rows.length} registered`}
        action={<div className="flex gap-2">
          <Button variant="outline" onClick={() => downloadCsv("athletes", filtered.map(({ programs, coaches, parents, ...r }) => ({ ...r, program: programs?.name, coach: coaches?.full_name, parent: parents?.full_name })))}><Download className="h-4 w-4" />Export</Button>
          {isAdmin && <Button onClick={() => d.edit({ belt_rank: "White", membership_status: "active" })}><Plus className="h-4 w-4" />Register athlete</Button>}
        </div>} />
      <Input placeholder="Search by name, number, belt…" value={q} onChange={(e) => setQ(e.target.value)} className="mb-4 max-w-sm" />
      <div className="rounded-lg border bg-card shadow-card">
        <Table>
          <TableHeader><TableRow>
            <TableHead>No.</TableHead><TableHead>Name</TableHead><TableHead>Belt</TableHead><TableHead>Program</TableHead>
            <TableHead>Coach</TableHead><TableHead>Parent</TableHead><TableHead>Status</TableHead>{isAdmin && <TableHead />}
          </TableRow></TableHeader>
          <TableBody>
            {filtered.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="font-mono text-xs">{r.membership_no}</TableCell>
                <TableCell className="font-medium">{r.full_name}</TableCell>
                <TableCell>{r.belt_rank}</TableCell>
                <TableCell>{r.programs?.name ?? "—"}</TableCell>
                <TableCell>{r.coaches?.full_name ?? "—"}</TableCell>
                <TableCell>{r.parents?.full_name ?? "—"}</TableCell>
                <TableCell><StatusBadge value={r.membership_status} /></TableCell>
                {isAdmin && <TableCell className="space-x-1 text-right">
                  <Button size="sm" variant="ghost" onClick={() => d.edit(r)}>Edit</Button>
                  <Button size="sm" variant="ghost" onClick={() => confirm("Delete this athlete?") && remove.mutate(r.id)}>Delete</Button>
                </TableCell>}
              </TableRow>
            ))}
            {!filtered.length && <TableRow><TableCell colSpan={8} className="py-10 text-center text-muted-foreground">No athletes found.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
      <FormDialog open={d.open} onOpenChange={d.setOpen} title={d.row?.id ? "Edit athlete" : "Register athlete"} fields={fields} initial={d.row}
        busy={save.isPending} onSubmit={(r) => save.mutate(r, { onSuccess: () => d.setOpen(false) })} />
    </>
  );
}
