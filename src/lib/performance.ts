import { z } from "zod";
import type { Role } from "@/lib/me";

const assessmentText = z.string().trim().min(1, "This field is required.").max(5000);
export const assessmentSchema = z.object({
  id: z.string().uuid().optional(),
  athlete_id: z.string().uuid(),
  assessed_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
    const date = new Date(`${value}T00:00:00Z`);
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, "Choose a valid assessment date."),
  technical_assessment: assessmentText,
  training_performance: assessmentText,
  physical_development: assessmentText,
  strengths: assessmentText,
  improvement_areas: assessmentText,
  coach_evaluation: assessmentText,
  milestone: z.string().trim().max(5000).nullable(),
});
export type AssessmentInput = z.infer<typeof assessmentSchema>;
export type AssessmentActor = { userId: string; role: Role | null; status: string; coachId: string | null };

export function canEditAssessment(actor: AssessmentActor, athleteCoachId: string | null, authorId?: string) {
  if (actor.status !== "active") return false;
  if (actor.role === "admin") return true;
  return actor.role === "coach" && actor.coachId !== null && actor.coachId === athleteCoachId &&
    (authorId === undefined || authorId === actor.userId);
}

export const assessmentFields = [
  { name: "technical_assessment", label: "Technical assessment" },
  { name: "training_performance", label: "Training performance" },
  { name: "physical_development", label: "Physical development" },
  { name: "strengths", label: "Strengths" },
  { name: "improvement_areas", label: "Areas for improvement" },
  { name: "coach_evaluation", label: "Coach evaluation" },
] as const;