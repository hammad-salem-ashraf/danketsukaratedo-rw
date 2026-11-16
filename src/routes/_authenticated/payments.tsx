import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/crud";

export const Route = createFileRoute("/_authenticated/payments")({
  head: () => ({ meta: [{ title: "Payments & Fees — Danketsu" }, { name: "description", content: "Fees, payments and receipts" }] }),
  component: () => (
    <>
      <PageHeader title="Payments & Fees" subtitle="Fees, payments and receipts" />
      <p className="text-muted-foreground">This section is coming in the next step.</p>
    </>
  ),
});
