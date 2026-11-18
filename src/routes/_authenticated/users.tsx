import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useMe, type Role } from "@/lib/me";
import { PageHeader, StatusBadge, useRows, type Row } from "@/components/crud";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/users")({
  head: () => ({ meta: [{ title: "User Accounts — Danketsu" }, { name: "description", content: "Approve accounts and assign roles" }] }),
  component: Page,
});

const ROLES: Role[] = ["admin", "coach", "athlete", "parent"];

function Page() {
  const qc = useQueryClient();
  const { data: me } = useMe();
  const { data: profiles = [] } = useRows("profiles");
  const { data: roles = [] } = useRows("user_roles", "*", "role", true);
  if (me?.role !== "admin") return <p className="text-muted-foreground">Only the club administrator can manage accounts.</p>;
  const roleOf = (id: string) => roles.find((r) => r.user_id === id)?.role as Role | undefined;

  const approve = async (p: Row, role: Role) => {
    await supabase.from("user_roles").delete().eq("user_id", p.id);
    const { error } = await supabase.from("user_roles").insert({ user_id: p.id, role });
    if (error) { toast.error(error.message); return; }
    await supabase.from("profiles").update({ status: "active" }).eq("id", p.id);
    // link to a matching club record so the person sees their own data
    const table = role === "coach" ? "coaches" : role === "athlete" ? "athletes" : role === "parent" ? "parents" : null;
    if (table) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const db = supabase as any;
      const { data: ex } = await db.from(table).select("id").eq("user_id", p.id).maybeSingle();
      if (!ex) {
        const { data: byEmail } = p.email ? await db.from(table).select("id").is("user_id", null).eq("email", p.email).maybeSingle() : { data: null };
        if (byEmail) await db.from(table).update({ user_id: p.id }).eq("id", byEmail.id);
        else await db.from(table).insert({ user_id: p.id, full_name: p.full_name || p.email, email: p.email, phone: p.phone });
      }
    }
    toast.success("Account approved");
    qc.invalidateQueries();
  };
  const suspend = async (p: Row) => {
    await supabase.from("user_roles").delete().eq("user_id", p.id);
    await supabase.from("profiles").update({ status: "suspended" }).eq("id", p.id);
    toast.success("Account suspended");
    qc.invalidateQueries();
  };

  return (
    <>
      <PageHeader title="User Accounts" subtitle="Approve accounts and assign roles" />
      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Requested</TableHead><TableHead>Role</TableHead><TableHead>Status</TableHead><TableHead>Actions</TableHead></TableRow></TableHeader>
          <TableBody>
            {profiles.map((p) => (
              <TableRow key={p.id}>
                <TableCell>{p.full_name || "—"}<div className="text-xs text-muted-foreground">{p.email}</div></TableCell>
                <TableCell className="capitalize">{p.requested_role}</TableCell>
                <TableCell className="capitalize">{roleOf(p.id) ?? "—"}</TableCell>
                <TableCell><StatusBadge value={p.status} /></TableCell>
                <TableCell className="space-x-1">
                  {p.id !== me.user.id && <>
                    <select className="h-8 rounded-md border bg-transparent px-2 text-sm" defaultValue={roleOf(p.id) ?? p.requested_role} id={`r-${p.id}`}>
                      {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                    </select>
                    <Button size="sm" onClick={() => approve(p, (document.getElementById(`r-${p.id}`) as HTMLSelectElement).value as Role)}>{p.status === "active" ? "Update" : "Approve"}</Button>
                    {p.status === "active" && <Button size="sm" variant="ghost" onClick={() => suspend(p)}>Suspend</Button>}
                  </>}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
