import { describe, it, expect } from "vitest";
import { weeklySummary } from "@/lib/attendance";
const today = new Date("2026-11-18T12:00:00Z"); // Wednesday; week starts 2026-11-16
describe("weekly attendance follow-up", () => {
  it("flags athlete with no training for 2 weeks", () => {
    const r = weeklySummary(["a"], [{ athlete_id: "a", status: "present", session_date: "2026-10-27" }], today)[0]!;
    expect(r.reason).toBe("No training for 2 weeks");
  });
  it("flags 2 absences in the last 2 weeks", () => {
    const r = weeklySummary(["a"], [
      { athlete_id: "a", status: "absent", session_date: "2026-11-10" },
      { athlete_id: "a", status: "absent", session_date: "2026-11-17" },
      { athlete_id: "a", status: "present", session_date: "2026-11-18" },
    ], today)[0]!;
    expect(r.reason).toBe("2 absences in 2 weeks");
  });
  it("counts present and late this week, no flag", () => {
    const r = weeklySummary(["a"], [
      { athlete_id: "a", status: "present", session_date: "2026-11-16" },
      { athlete_id: "a", status: "late", session_date: "2026-11-18" },
    ], today)[0]!;
    expect(r.counts[3]).toBe(2);
    expect(r.reason).toBeNull();
  });
});
