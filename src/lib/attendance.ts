export type Mark = { athlete_id: string; status: string; session_date: string };

const attended = (s: string) => s === "present" || s === "late";

/** Monday (YYYY-MM-DD) of the week containing date */
export function weekStart(d: Date) {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7));
  return x.toISOString().slice(0, 10);
}

/** Per athlete: attended counts for the last `weeks` weeks (oldest first) and a follow-up reason if any. */
export function weeklySummary(athleteIds: string[], marks: Mark[], today: Date, weeks = 4) {
  const starts = Array.from({ length: weeks }, (_, i) => {
    const d = new Date(today); d.setUTCDate(d.getUTCDate() - 7 * (weeks - 1 - i)); return weekStart(d);
  });
  return athleteIds.map((id) => {
    const mine = marks.filter((m) => m.athlete_id === id);
    const counts = starts.map((s, i) => mine.filter((m) => attended(m.status) && m.session_date >= s && (i === weeks - 1 || m.session_date < starts[i + 1]!)).length);
    const recentAbsences = mine.filter((m) => m.status === "absent" && m.session_date >= starts[Math.max(0, weeks - 2)]!).length;
    let reason: string | null = null;
    if (recentAbsences >= 2) reason = `${recentAbsences} absences in 2 weeks`;
    else if (counts[weeks - 1] === 0 && counts[weeks - 2] === 0) reason = "No training for 2 weeks";
    return { id, counts, starts, reason };
  });
}
