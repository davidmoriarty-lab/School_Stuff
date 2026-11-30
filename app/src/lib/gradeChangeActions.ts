"use server";
import { revalidatePath } from "next/cache";
import { addChange, removeChanges, searchGrades, setStatus, updateChange, type ChangeInput, type GradeChange, type SearchFilters } from "./gradechanges";

export async function searchGradesAction(f: SearchFilters) { return searchGrades(f); }

/** Returns a plain result (not an exception) so the form can show the message next to the fields. */
export async function addChangeAction(input: ChangeInput): Promise<{ ok: true; id: number } | { ok: false; error: string }> {
  try { const id = addChange(input); revalidatePath("/grade-changes"); return { ok: true, id }; }
  catch (e) { return { ok: false, error: (e as Error).message }; }
}
export async function updateChangeAction(id: number, p: Partial<Pick<GradeChange, "studentName" | "sectionName" | "assignment" | "oldGrade" | "newGrade" | "reason" | "note">>) { updateChange(id, p); revalidatePath("/grade-changes"); }
export async function setChangeStatusAction(ids: number[], status: "pending" | "applied") { setStatus(ids, status); revalidatePath("/", "layout"); }
export async function deleteChangesAction(ids: number[]) { removeChanges(ids); revalidatePath("/", "layout"); }
