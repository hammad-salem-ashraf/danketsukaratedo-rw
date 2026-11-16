import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/crud";

export const Route = createFileRoute("/_authenticated/sessions")({
  head: () => ({ meta: [{ title: "Training & Attendance — Danketsu" }, { name: "description", content: "Sessions and attendance records" }] }),
  component: () => (
    <>
      <PageHeader title="Training & Attendance" subtitle="Sessions and attendance records" />
      <p className="text-muted-foreground">This section is coming in the next step.</p>
    </>
  ),
});
