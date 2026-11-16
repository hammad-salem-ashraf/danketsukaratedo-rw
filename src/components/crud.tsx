import { useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Row = Record<string, any>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

export function useRows(table: string, select = "*", order = "created_at", ascending = false) {
  return useQuery({
    queryKey: [table, select],
    queryFn: async () => {
      const { data, error } = await db.from(table).select(select).order(order, { ascending });
      if (error) throw error;
      return (data ?? []) as Row[];
    },
  });
}

export function useSave(table: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (row: Row) => {
      const { id, ...rest } = row;
      const q = id ? db.from(table).update(rest).eq("id", id) : db.from(table).insert(rest);
      const { error } = await q;
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries(); toast.success("Saved"); },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useRemove(table: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await db.from(table).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries(); toast.success("Deleted"); },
    onError: (e: Error) => toast.error(e.message),
  });
}

export type Field = {
  name: string; label: string;
  type?: "text" | "number" | "date" | "time" | "email" | "textarea" | "select";
  options?: { value: string; label: string }[];
  required?: boolean;
};

export function FormDialog({ open, onOpenChange, title, fields, initial, onSubmit, busy }: {
  open: boolean; onOpenChange: (o: boolean) => void; title: string; fields: Field[];
  initial: Row | null; onSubmit: (r: Row) => void; busy?: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader><DialogTitle className="font-display text-2xl uppercase">{title}</DialogTitle></DialogHeader>
        <form key={initial?.id ?? "new"} onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const row: Row = initial?.id ? { id: initial.id } : {};
          for (const fl of fields) {
            const v = f.get(fl.name);
            const s = v == null ? "" : String(v);
            row[fl.name] = s === "" ? null : fl.type === "number" ? Number(s) : s;
          }
          onSubmit(row);
        }} className="grid gap-4 sm:grid-cols-2">
          {fields.map((fl) => (
            <div key={fl.name} className={`space-y-1.5 ${fl.type === "textarea" ? "sm:col-span-2" : ""}`}>
              <Label>{fl.label}</Label>
              {fl.type === "textarea" ? (
                <Textarea name={fl.name} defaultValue={initial?.[fl.name] ?? ""} />
              ) : fl.type === "select" ? (
                <select name={fl.name} defaultValue={initial?.[fl.name] ?? ""} required={fl.required}
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm">
                  <option value="">—</option>
                  {fl.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              ) : (
                <Input name={fl.name} type={fl.type ?? "text"} step={fl.type === "number" ? "any" : undefined}
                  defaultValue={initial?.[fl.name] ?? ""} required={fl.required} />
              )}
            </div>
          ))}
          <DialogFooter className="sm:col-span-2">
            <Button type="submit" disabled={busy}>Save</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b pb-5">
      <div>
        <h1 className="text-4xl font-bold uppercase">{title}</h1>
        {subtitle && <p className="mt-1 text-muted-foreground">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function StatusBadge({ value }: { value: string }) {
  const good = ["active", "paid", "present", "completed"];
  const warn = ["pending", "late", "excused", "scheduled"];
  const cls = good.includes(value) ? "bg-success text-primary-foreground" :
    warn.includes(value) ? "bg-warning text-foreground" : "bg-destructive text-destructive-foreground";
  return <Badge className={`${cls} capitalize`}>{value}</Badge>;
}

export function useDialog() {
  const [open, setOpen] = useState(false);
  const [row, setRow] = useState<Row | null>(null);
  return { open, row, setOpen, edit: (r: Row | null) => { setRow(r); setOpen(true); } };
}

export function downloadCsv(name: string, rows: Row[]) {
  if (!rows.length) return;
  const keys = Object.keys(rows[0]);
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = [keys.join(","), ...rows.map((r) => keys.map((k) => esc(r[k])).join(","))].join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = `${name}.csv`;
  a.click();
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="rounded-lg border bg-card p-5 shadow-card">
      <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-2 font-display text-4xl font-bold">{value}</div>
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
}
