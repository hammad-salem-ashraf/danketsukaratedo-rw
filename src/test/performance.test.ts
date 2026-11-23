import { describe, expect, it } from "vitest";
import { canEditAssessment, assessmentSchema, type AssessmentActor } from "@/lib/performance";

const coach: AssessmentActor = { userId: "coach-user", role: "coach", status: "active", coachId: "coach-a" };
describe("performance assessment permissions", () => {
  it("allows a coach to assess an assigned athlete", () => {
    expect(canEditAssessment(coach, "coach-a")).toBe(true);
  });
  it("rejects a coach assessing an athlete assigned to another coach", () => {
    expect(canEditAssessment(coach, "coach-b")).toBe(false);
  });
  it("prevents coaches from editing another author's evaluation", () => {
    expect(canEditAssessment(coach, "coach-a", "another-user")).toBe(false);
  });
  it("allows administrators to manage all athlete assessments", () => {
    expect(canEditAssessment({ ...coach, role: "admin" }, "coach-b", "another-user")).toBe(true);
  });
  it("keeps athlete access read-only", () => {
    expect(canEditAssessment({ ...coach, role: "athlete" }, "coach-a")).toBe(false);
  });
  it("keeps parent access read-only", () => {
    expect(canEditAssessment({ ...coach, role: "parent" }, "coach-a")).toBe(false);
  });
  it("rejects suspended account writes", () => {
    expect(canEditAssessment({ ...coach, role: "admin", status: "suspended" }, "coach-a")).toBe(false);
  });
});
describe("assessment validation", () => {
  const input = {
    athlete_id: "11111111-1111-4111-8111-111111111111", assessed_on: "2026-11-23",
    technical_assessment: "Improved stance", training_performance: "Consistent practice",
    physical_development: "Better balance", strengths: "Focus", improvement_areas: "Footwork",
    coach_evaluation: "Developing well", milestone: "Completed first kata",
  };
  it("requires the coach's technical assessment", () => {
    expect(assessmentSchema.safeParse({ ...input, technical_assessment: " " }).success).toBe(false);
  });
  it("requires strengths and improvement areas", () => {
    expect(assessmentSchema.safeParse({ ...input, strengths: "", improvement_areas: "" }).success).toBe(false);
  });
  it("rejects nonexistent dates", () => {
    expect(assessmentSchema.safeParse({ ...input, assessed_on: "2026-02-30" }).success).toBe(false);
  });
  it("accepts a complete development record", () => {
    expect(assessmentSchema.safeParse(input).success).toBe(true);
  });
});