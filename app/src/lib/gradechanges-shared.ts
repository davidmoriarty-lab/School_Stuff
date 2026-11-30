// The parts of Grade changes that are safe to use in the browser (no database access).
export type GradeChange = {
  id: number; studentId: number | null; studentName: string; sectionName: string; assignment: string; testId: number | null;
  oldGrade: string; newGrade: string; reason: string; note: string; status: "pending" | "applied"; createdAt: string; appliedAt: string | null;
};
export type ChangeInput = { studentId: number | null; studentName: string; sectionName: string; assignment: string; testId: number | null; oldGrade: string; newGrade: string; reason: string; note: string };
export type GradeHit = {
  key: string; kind: "test" | "midterm"; studentId: number; studentName: string; sectionId: number; sectionName: string;
  testId: number; testName: string; earned: number; total: number; raw: number; curved: number | null; suggestedOld: string;
};
export type SearchFilters = { text?: string; sectionId?: number | null; testId?: number | null };

/** "86" -> 86, "86.5%" -> 86.5, anything else (a letter, 43/50) -> null. */
const asNumber = (s: string) => (/^\s*-?\d+(\.\d+)?\s*%?\s*$/.test(s) ? parseFloat(s) : null);
export function deltaText(oldGrade: string, newGrade: string): string {
  const a = asNumber(oldGrade), b = asNumber(newGrade);
  if (a == null || b == null) return "";
  const d = Math.round((b - a) * 10) / 10;
  return d > 0 ? `+${d}` : String(d);
}
