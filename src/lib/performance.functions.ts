import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assessmentSchema, canEditAssessment } from "@/lib/performance";

export const getPerformance = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const client = context.supabase;
    const [profile, roles, coach] = await Promise.all([
      client.from("profiles").select("status").eq("id", context.userId).single(),
      client.from("user_roles").select("role").eq("user_id", context.userId),
      client.from("coaches").select("id").eq("user_id", context.userId).maybeSingle(),
    ]);
    if (profile.error || roles.error || coach.error) throw new Error("Unable to verify your club access.");
    if (profile.data.status !== "active" || !roles.data.length) throw new Error("Your club account must be active.");
    const role = (["admin", "coach", "athlete", "parent"] as const).find((value) => roles.data.some((r) => r.role === value)) ?? null;
    const [athletes, assessments] = await Promise.all([
      client.from("athletes").select("id, full_name, membership_no, belt_rank, coach_id").order("full_name"),
      client.from("performance_assessments").select("*, coaches(full_name)").order("assessed_on", { ascending: false }).order("created_at", { ascending: false }),
    ]);
    if (athletes.error || assessments.error) throw new Error("Unable to load athlete development records.");
    return { athletes: athletes.data, assessments: assessments.data,
      actor: { userId: context.userId, role, status: profile.data.status, coachId: coach.data?.id ?? null } };
  });

export const saveAssessment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => assessmentSchema.parse(input))
  .handler(async ({ context, data }) => {
    const client = context.supabase;
    const [profile, roles, coach, athlete] = await Promise.all([
      client.from("profiles").select("status").eq("id", context.userId).single(),
      client.from("user_roles").select("role").eq("user_id", context.userId),
      client.from("coaches").select("id").eq("user_id", context.userId).maybeSingle(),
      client.from("athletes").select("coach_id").eq("id", data.athlete_id).single(),
    ]);
    if (profile.error || roles.error || coach.error || athlete.error) throw new Error("Unable to verify this athlete assignment.");
    const role = (["admin", "coach", "athlete", "parent"] as const).find((value) => roles.data.some((r) => r.role === value)) ?? null;
    const actor = { userId: context.userId, role, status: profile.data.status, coachId: coach.data?.id ?? null };
    let authorId: string | undefined;
    if (data.id) {
      const existing = await client.from("performance_assessments").select("created_by, athlete_id").eq("id", data.id).single();
      if (existing.error || existing.data.athlete_id !== data.athlete_id) throw new Error("The original athlete cannot be changed.");
      authorId = existing.data.created_by;
    }
    if (!canEditAssessment(actor, athlete.data.coach_id, authorId)) throw new Error("Only an assigned coach or administrator can save this assessment.");
    const { id, ...values } = data;
    const result = id
      ? await client.from("performance_assessments").update(values).eq("id", id).select("id").single()
      : await client.from("performance_assessments").insert({ ...values, coach_id: actor.coachId, created_by: actor.userId }).select("id").single();
    if (result.error) throw new Error("The assessment could not be saved. Please try again.");
    return result.data;
  });