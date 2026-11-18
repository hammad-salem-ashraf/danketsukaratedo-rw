import { createFileRoute } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useMe, fmtMoney } from "@/lib/me";
import { FormDialog, PageHeader, Stat, StatusBadge, downloadCsv, useDialog, useRemove, useRows, useSave, type Field, type Row } from "@/components/crud";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/payments")({
  head: () => ({ meta: [{ title: "Payments & Fees — Danketsu" }, { name: "description", content: "Fees, payments and receipts" }] }),
  component: Page,
});

function printReceipt(p: Row) {
  const w = window.open("", "_blank");
  if (!w) return;
  w.document.write(`<html><head><title>Receipt ${p.receipt_no ?? ""}</title></head><body style="font-family:sans-serif;padding:40px;max-width:520px">
  <h2>DANKETSU KARATE-DO CLUB</h2><h3>Payment Receipt</h3><hr/>
  <p><b>Receipt no:</b> ${p.receipt_no ?? "—"}</p><p><b>Athlete:</b> ${p.athletes?.full_name ?? ""} (${p.athletes?.membership_no ?? ""})</p>
  <p><b>Fee:</b> ${p.fee_types?.name ?? "—"}</p><p><b>Amount:</b> ${fmtMoney(p.amount)}</p>
  <p><b>Method:</b> ${p.method}</p><p><b>Paid on:</b> ${p.paid_on ?? "—"}</p><hr/><p>Thank you.</p>
  <script>window.print()</script></body></html>`);
  w.document.close();
}

function Page() {
  const { data: me } = useMe();
  const isAdmin = me?.role === "admin";
  const { data: pays = [] } = useRows("payments", "*, athletes(full_name, membership_no), fee_types(name)");
  const { data: fees = [] } = useRows("fee_types");
  const { data: athletes = [] } = useRows("athletes", "id, full_name", "full_name", true);
  const savePay = useSave("payments");
  const saveFee = useSave("fee_types");
  const rmPay = useRemove("payments");
  const rmFee = useRemove("fee_types");
  const pd = useDialog();
  const fd = useDialog();
  const sum = (f: (p: Row) => boolean) => pays.filter(f).reduce((a, p) => a + Number(p.amount), 0);
  const payFields: Field[] = [
    { name: "athlete_id", label: "Athlete", type: "select", required: true, options: athletes.map((a) => ({ value: a.id, label: a.full_name })) },
    { name: "fee_type_id", label: "Fee type", type: "select", options: fees.map((f) => ({ value: f.id, label: `${f.name} (${fmtMoney(f.amount)})` })) },
    { name: "amount", label: "Amount (RWF)", type: "number", required: true },
    { name: "status", label: "Status", type: "select", required: true, options: ["pending", "paid", "overdue"].map((v) => ({ value: v, label: v })) },
    { name: "method", label: "Method", type: "select", required: true, options: ["cash", "mobile money", "bank transfer", "card"].map((v) => ({ value: v, label: v })) },
    { name: "due_date", label: "Due date", type: "date" },
    { name: "paid_on", label: "Paid on", type: "date" },
    { name: "receipt_no", label: "Receipt no." },
    { name: "note", label: "Note", type: "textarea" },
  ];
  const feeFields: Field[] = [
    { name: "name", label: "Name", required: true },
    { name: "category", label: "Category", type: "select", required: true, options: ["registration", "monthly", "grading", "competition", "uniform", "event"].map((v) => ({ value: v, label: v })) },
    { name: "amount", label: "Amount (RWF)", type: "number", required: true },
  ];
  const submitPay = (r: Row) => {
    if (r.status === "paid") {
      r.paid_on ||= new Date().toISOString().slice(0, 10);
      r.receipt_no ||= `RCT-${Date.now().toString().slice(-8)}`;
    }
    savePay.mutate(r, { onSuccess: () => pd.setOpen(false) });
  };
  return (
    <>
      <PageHeader title="Payments & Fees" subtitle="Fees, payments and receipts"
        action={<div className="space-x-2">
          <Button variant="outline" onClick={() => downloadCsv("payments", pays.map((p) => ({ athlete: p.athletes?.full_name, fee: p.fee_types?.name, amount: p.amount, status: p.status, method: p.method, due: p.due_date, paid: p.paid_on, receipt: p.receipt_no })))}>Export</Button>
          {isAdmin && <Button onClick={() => pd.edit({ status: "pending", method: "cash" })}><Plus className="mr-1 h-4 w-4" />Record payment</Button>}
        </div>} />
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <Stat label="Collected" value={fmtMoney(sum((p) => p.status === "paid"))} />
        <Stat label="Pending" value={fmtMoney(sum((p) => p.status === "pending"))} />
        <Stat label="Overdue" value={fmtMoney(sum((p) => p.status === "overdue"))} />
      </div>
      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader><TableRow><TableHead>Athlete</TableHead><TableHead>Fee</TableHead><TableHead>Amount</TableHead><TableHead>Due / Paid</TableHead><TableHead>Status</TableHead><TableHead /></TableRow></TableHeader>
          <TableBody>
            {pays.map((p) => (
              <TableRow key={p.id}>
                <TableCell>{p.athletes?.full_name}<div className="text-xs text-muted-foreground">{p.athletes?.membership_no}</div></TableCell>
                <TableCell>{p.fee_types?.name ?? "—"}</TableCell>
                <TableCell>{fmtMoney(p.amount)}<div className="text-xs capitalize text-muted-foreground">{p.method}</div></TableCell>
                <TableCell className="text-sm">{p.due_date ?? "—"} / {p.paid_on ?? "—"}</TableCell>
                <TableCell><StatusBadge value={p.status} /></TableCell>
                <TableCell className="space-x-1 whitespace-nowrap text-right">
                  {p.status === "paid" && <Button size="sm" variant="outline" onClick={() => printReceipt(p)}>Receipt</Button>}
                  {isAdmin && <><Button size="sm" variant="ghost" onClick={() => pd.edit(p)}>Edit</Button>
                    <Button size="sm" variant="ghost" onClick={() => confirm("Delete payment?") && rmPay.mutate(p.id)}>Delete</Button></>}
                </TableCell>
              </TableRow>
            ))}
            {!pays.length && <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">No payments yet.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
      <div className="mt-10 mb-4 flex items-center justify-between">
        <h2 className="text-2xl font-bold uppercase">Fee types</h2>
        {isAdmin && <Button size="sm" onClick={() => fd.edit({ category: "monthly" })}><Plus className="mr-1 h-4 w-4" />Add fee</Button>}
      </div>
      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Category</TableHead><TableHead>Amount</TableHead><TableHead /></TableRow></TableHeader>
          <TableBody>
            {fees.map((f) => (
              <TableRow key={f.id}>
                <TableCell>{f.name}</TableCell><TableCell className="capitalize">{f.category}</TableCell><TableCell>{fmtMoney(f.amount)}</TableCell>
                <TableCell className="text-right">{isAdmin && <><Button size="sm" variant="ghost" onClick={() => fd.edit(f)}>Edit</Button>
                  <Button size="sm" variant="ghost" onClick={() => confirm("Delete fee?") && rmFee.mutate(f.id)}>Delete</Button></>}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <FormDialog open={pd.open} onOpenChange={pd.setOpen} title={pd.row?.id ? "Edit payment" : "Record payment"} fields={payFields} initial={pd.row} busy={savePay.isPending} onSubmit={submitPay} />
      <FormDialog open={fd.open} onOpenChange={fd.setOpen} title={fd.row?.id ? "Edit fee" : "Add fee"} fields={feeFields} initial={fd.row} busy={saveFee.isPending}
        onSubmit={(r) => saveFee.mutate(r, { onSuccess: () => fd.setOpen(false) })} />
    </>
  );
}
