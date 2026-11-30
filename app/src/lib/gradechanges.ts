// Grade changes: a holding list of grade corrections you want to make in your main LMS.
//   1. Search the grades this app already knows (scanned tests and midterms), or add a change by hand.
//   2. Queue each change with the new grade and a reason.
//   3. Print one sheet of everything to enter in the LMS, then mark the changes as entered.
// Nothing here changes the Gradebook's own scores: this is a to-do list for the LMS.
// It holds student names, so it lives in its own table (never a shareable item) and stays on this computer.
import { sqlite } from "./db";
import { loadRows, rawPct } from "./analytics";
import { applyCurve } from "./curve";
import { listMidterms, midtermData } from "./midterm";
import { deltaText, type ChangeInput, type GradeChange, type GradeHit, type SearchFilters } from "./gradechanges-shared";
export { deltaText };
export type { ChangeInput, GradeChange, GradeHit, SearchFilters };

sqlite.exec(`
CREATE TABLE IF NOT EXISTS grade_change (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER REFERENCES student(id) ON DELETE SET NULL,
  student_name TEXT NOT NULL,
  section_name TEXT NOT NULL DEFAULT '',
  assignment TEXT NOT NULL,
  test_id INTEGER,
  old_grade TEXT NOT NULL DEFAULT '',
  new_grade TEXT NOT NULL DEFAULT '',
  reason TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  applied_at TEXT
);
`);

const row = (r: Record<string, unknown>): GradeChange => ({
  id: r.id as number, studentId: (r.student_id as number | null) ?? null, studentName: r.student_name as string, sectionName: r.section_name as string,
  assignment: r.assignment as string, testId: (r.test_id as number | null) ?? null, oldGrade: r.old_grade as string, newGrade: r.new_grade as string,
  reason: r.reason as string, note: r.note as string, status: r.status as "pending" | "applied", createdAt: r.created_at as string, appliedAt: (r.applied_at as string | null) ?? null,
});

export function listChanges(status?: "pending" | "applied"): GradeChange[] {
  const rows = status
    ? sqlite.prepare("SELECT * FROM grade_change WHERE status = ? ORDER BY section_name, student_name, id").all(status)
    : sqlite.prepare("SELECT * FROM grade_change ORDER BY status, section_name, student_name, id").all();
  return (rows as Record<string, unknown>[]).map(row);
}
export const pendingCount = () => (sqlite.prepare("SELECT COUNT(*) n FROM grade_change WHERE status = 'pending'").get() as { n: number }).n;

export function addChange(i: ChangeInput): number {
  const name = i.studentName.trim(), what = i.assignment.trim();
  if (!name || !what) throw new Error("A student and an assignment are needed.");
  return Number(sqlite.prepare(
    "INSERT INTO grade_change(student_id, student_name, section_name, assignment, test_id, old_grade, new_grade, reason, note) VALUES(?,?,?,?,?,?,?,?,?)",
  ).run(i.studentId, name, i.sectionName.trim(), what, i.testId, i.oldGrade.trim(), i.newGrade.trim(), i.reason.trim(), i.note.trim()).lastInsertRowid);
}

export function updateChange(id: number, p: Partial<Pick<GradeChange, "studentName" | "sectionName" | "assignment" | "oldGrade" | "newGrade" | "reason" | "note">>) {
  const cur = sqlite.prepare("SELECT * FROM grade_change WHERE id = ?").get(id) as Record<string, unknown> | undefined;
  if (!cur) return;
  sqlite.prepare("UPDATE grade_change SET student_name=?, section_name=?, assignment=?, old_grade=?, new_grade=?, reason=?, note=? WHERE id=?").run(
    (p.studentName ?? cur.student_name) as string, (p.sectionName ?? cur.section_name) as string, (p.assignment ?? cur.assignment) as string,
    (p.oldGrade ?? cur.old_grade) as string, (p.newGrade ?? cur.new_grade) as string, (p.reason ?? cur.reason) as string, (p.note ?? cur.note) as string, id);
}

export function setStatus(ids: number[], status: "pending" | "applied") {
  const st = sqlite.prepare("UPDATE grade_change SET status = ?, applied_at = CASE WHEN ? = 'applied' THEN datetime('now') ELSE NULL END WHERE id = ?");
  sqlite.transaction(() => { for (const id of ids) st.run(status, status, id); })();
}
export function removeChanges(ids: number[]) {
  const d = sqlite.prepare("DELETE FROM grade_change WHERE id = ?");
  sqlite.transaction(() => { for (const id of ids) d.run(id); })();
}

// ---- finding the grades this app already has ------------------------------------------------------------------------

const trim = (n: number) => `${Math.round(n * 10) / 10}%`;

export function searchGrades(f: SearchFilters, limit = 150): GradeHit[] {
  const students = new Map((sqlite.prepare("SELECT s.id, s.section_id sectionId, s.last_name || ', ' || s.first_name name, se.name sectionName FROM student s JOIN section se ON se.id = s.section_id").all() as { id: number; sectionId: number; name: string; sectionName: string }[]).map((s) => [s.id, s]));
  const hits: GradeHit[] = [];

  // standard tests: group the saved point-by-point results per student and test
  const groups = new Map<string, ReturnType<typeof loadRows>>();
  for (const r of loadRows()) { const k = `${r.studentId}|${r.testId}`; (groups.get(k) ?? groups.set(k, []).get(k)!).push(r); }
  // Midterms are scored differently (written part plus a typed-in multiple choice score), so they are handled below.
  const midtermIds = new Set(listMidterms().map((m) => m.id));
  for (const [k, rows] of groups) {
    if (midtermIds.has(rows[0].testId)) continue;
    const s = students.get(rows[0].studentId); if (!s) continue;
    const raw = rawPct(rows), cur = rows[0].curve;
    const curved = cur.type === "none" ? null : applyCurve(raw, cur);
    hits.push({ key: `t${k}`, kind: "test", studentId: s.id, studentName: s.name, sectionId: s.sectionId, sectionName: s.sectionName, testId: rows[0].testId, testName: rows[0].testName,
      earned: rows.filter((r) => r.status === "earned").length, total: rows.length, raw, curved, suggestedOld: trim(curved ?? raw) });
  }
  // midterms: FRQ points plus the typed-in multiple choice score
  for (const m of listMidterms()) {
    const d = midtermData(m.id, {}); if (!d) continue;
    for (const st of d.students) {
      if (st.raw == null) continue;
      const s = students.get(st.studentId); if (!s) continue;
      hits.push({ key: `m${m.id}|${st.studentId}`, kind: "midterm", studentId: s.id, studentName: s.name, sectionId: s.sectionId, sectionName: s.sectionName, testId: m.id, testName: d.test.name,
        earned: st.combined, total: d.test.total, raw: st.raw, curved: d.test.curve.type === "none" ? null : st.curved, suggestedOld: trim(st.curved ?? st.raw) });
    }
  }
  const needle = (f.text ?? "").trim().toLowerCase();
  return hits
    .filter((h) => (!f.sectionId || h.sectionId === f.sectionId) && (!f.testId || h.testId === f.testId) && (!needle || `${h.studentName} ${h.testName} ${h.sectionName}`.toLowerCase().includes(needle)))
    .sort((a, b) => a.sectionName.localeCompare(b.sectionName) || a.studentName.localeCompare(b.studentName) || a.testName.localeCompare(b.testName))
    .slice(0, limit);
}

export function gradedTests() {
  const a = sqlite.prepare("SELECT DISTINCT t.id, t.name FROM response r JOIN test t ON t.id = r.test_id").all() as { id: number; name: string }[];
  const b = listMidterms().map((m) => ({ id: m.id, name: m.name }));
  return [...new Map([...a, ...b].map((t) => [t.id, t])).values()].sort((x, y) => x.name.localeCompare(y.name));
}

export function rosterForPicker() {
  return sqlite.prepare("SELECT s.id, s.last_name || ', ' || s.first_name name, se.name sectionName FROM student s JOIN section se ON se.id = s.section_id ORDER BY se.name, s.last_name, s.first_name").all() as { id: number; name: string; sectionName: string }[];
}

export function csvForChanges(list: GradeChange[]): string {
  const q = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const head = ["Student", "Class", "Assignment", "Old grade", "New grade", "Change", "Reason", "Note", "Status", "Added"];
  const lines = list.map((c) => [c.studentName, c.sectionName, c.assignment, c.oldGrade, c.newGrade, deltaText(c.oldGrade, c.newGrade), c.reason, c.note, c.status, c.createdAt.slice(0, 10)].map(q).join(","));
  return "﻿" + [head.map(q).join(","), ...lines].join("\r\n") + "\r\n";
}
