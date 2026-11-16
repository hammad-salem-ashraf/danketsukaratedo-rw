import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/crud";

export const Route = createFileRoute("/_authenticated/users")({
  head: () => ({ meta: [{ title: "User Accounts — Danketsu" }, { name: "description", content: "Approve accounts and assign roles" }] }),
  component: () => (
    <>
      <PageHeader title="User Accounts" subtitle="Approve accounts and assign roles" />
      <p className="text-muted-foreground">This section is coming in the next step.</p>
    </>
  ),
});
