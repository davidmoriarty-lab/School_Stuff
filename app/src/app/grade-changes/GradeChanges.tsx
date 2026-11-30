"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Download, Pencil, Plus, Printer, RotateCcw, Search, Trash2 } from "lucide-react";
import { Modal } from "@/components/Modal";
import { Badge, Button, Card, CardHeader, Input, Select, inputClass } from "@/components/ui";
import { addChangeAction, deleteChangesAction, searchGradesAction, setChangeStatusAction, updateChangeAction } from "@/lib/gradeChangeActions";
import { deltaText, type GradeChange, type GradeHit } from "@/lib/gradechanges-shared";
import { fmtShort } from "@/lib/dates";

const REASONS = ["Regrade after correction", "Late work accepted", "Retake / reassessment", "Entry error", "Extra credit", "Accommodation", "Makeup work", "Excused absence", "Curve"];
type Rost = { id: number; name: string; sectionName: string };
type Draft = { studentId: number | null; studentName: string; sectionName: string; assignment: string; testId: number | null; oldGrade: string; newGrade: string; reason: string; note: string };
const blank: Draft = { studentId: null, studentName: "", sectionName: "", assignment: "", testId: null, oldGrade: "", newGrade: "", reason: "", note: "" };

export function GradeChanges({ pending, applied, sections, tests, roster }: { pending: GradeChange[]; applied: GradeChange[]; sections: { id: number; name: string }[]; tests: { id: number; name: string }[]; roster: Rost[] }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [testId, setTestId] = useState("");
  const [hits, setHits] = useState<GradeHit[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [form, setForm] = useState({ newGrade: "", reason: "", note: "" });
  const [sel, setSel] = useState<Set<number>>(new Set());
  const [manual, setManual] = useState<Draft | null>(null);
  const [manualError, setManualError] = useState("");
  const [edit, setEdit] = useState<GradeChange | null>(null);
  const [showApplied, setShowApplied] = useState(false);
  const [busy, setBusy] = useState(false);
  const seq = useRef(0);

  // search as you type
  useEffect(() => {
    const my = ++seq.current;
    const t = setTimeout(async () => {
      const r = await searchGradesAction({ text, sectionId: sectionId ? Number(sectionId) : null, testId: testId ? Number(testId) : null });
      if (my === seq.current) setHits(r);
    }, 250);
    return () => clearTimeout(t);
  }, [text, sectionId, testId]);

  const pendingFor = useMemo(() => {
    const m = new Map<string, GradeChange>();
    for (const c of pending) if (c.studentId && c.testId) m.set(`${c.studentId}|${c.testId}`, c);
    return m;
  }, [pending]);

  async function addFromHit(h: GradeHit) {
    if (!form.newGrade.trim()) return;
    setBusy(true);
    await addChangeAction({ studentId: h.studentId, studentName: h.studentName, sectionName: h.sectionName, assignment: h.testName, testId: h.testId, oldGrade: h.suggestedOld, newGrade: form.newGrade, reason: form.reason, note: form.note });
    setBusy(false); setOpen(null); setForm({ newGrade: "", reason: "", note: "" }); router.refresh();
  }
  async function saveManual() {
    if (!manual) return;
    const r = await addChangeAction(manual);
    if (!r.ok) { setManualError(r.error); return; }
    setManualError(""); setManual(null); router.refresh();
  }
  async function saveEdit() {
    if (!edit) return;
    await updateChangeAction(edit.id, { studentName: edit.studentName, sectionName: edit.sectionName, assignment: edit.assignment, oldGrade: edit.oldGrade, newGrade: edit.newGrade, reason: edit.reason, note: edit.note });
    setEdit(null); router.refresh();
  }
  const toggle = (id: number) => setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const chosen = sel.size ? [...sel] : pending.map((c) => c.id);
  const printHref = `/grade-changes/print?status=pending${sel.size ? `&ids=${[...sel].join(",")}` : ""}`;
  async function markEntered() {
    if (!window.confirm(`Mark ${chosen.length} change${chosen.length === 1 ? "" : "s"} as entered in the LMS?`)) return;
    await setChangeStatusAction(chosen, "applied"); setSel(new Set()); router.refresh();
  }
  async function remove(ids: number[]) {
    if (!window.confirm(`Remove ${ids.length} change${ids.length === 1 ? "" : "s"} from the list?`)) return;
    await deleteChangesAction(ids); setSel(new Set()); router.refresh();
  }

  return (
    <div className="space-y-6">
      {/* find a grade */}
      <Card>
        <CardHeader title="Find a grade" description="Search the scores already in your Gradebook (scanned tests and midterms), then queue a change." actions={<Button variant="secondary" size="sm" onClick={() => { setManualError(""); setManual(blank); }}><Plus className="size-3.5" /> Add one by hand</Button>} />
        <div className="space-y-3 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-60 flex-1"><Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-slate-400" /><Input className="!pl-9" autoFocus placeholder="Student name, test, or class" value={text} onChange={(e) => setText(e.target.value)} /></div>
            <Select className="!w-48" value={sectionId} onChange={(e) => setSectionId(e.target.value)}><option value="">All classes</option>{sections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select>
            <Select className="!w-56" value={testId} onChange={(e) => setTestId(e.target.value)}><option value="">All tests</option>{tests.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Select>
          </div>
          {hits && hits.length === 0 && (
            <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">{tests.length === 0 ? "There are no scored tests in the Gradebook yet. You can still add a change by hand." : "No grades match. Try a different name or filter, or add the change by hand."}</p>
          )}
          {hits && hits.length > 0 && (
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-sm">
                <thead><tr className="bg-slate-50 text-left text-xs text-slate-500"><th className="px-3 py-2">Student</th><th className="px-3 py-2">Class</th><th className="px-3 py-2">Test</th><th className="px-3 py-2">Score</th><th className="px-3 py-2">Percent</th><th className="px-3 py-2" /></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {hits.map((h) => {
                    const p = pendingFor.get(`${h.studentId}|${h.testId}`);
                    return (
                      <FragmentRow key={h.key}>
                        <tr className="align-top">
                          <td className="px-3 py-2 font-medium text-slate-900">{h.studentName}</td>
                          <td className="px-3 py-2 text-slate-600">{h.sectionName}</td>
                          <td className="px-3 py-2 text-slate-800">{h.testName}{h.kind === "midterm" && <span className="ml-1.5"><Badge tone="brand">midterm</Badge></span>}</td>
                          <td className="px-3 py-2 text-slate-600">{h.earned}/{h.total}</td>
                          <td className="px-3 py-2">{h.curved != null ? <span><b>{Math.round(h.curved * 10) / 10}%</b> <span className="text-xs text-slate-400">curved from {Math.round(h.raw * 10) / 10}%</span></span> : <b>{Math.round(h.raw * 10) / 10}%</b>}</td>
                          <td className="px-3 py-2 text-right">
                            {p ? <Badge tone="amber">In list: {p.oldGrade} → {p.newGrade}</Badge>
                              : <Button size="sm" variant={open === h.key ? "secondary" : "primary"} onClick={() => { setOpen(open === h.key ? null : h.key); setForm({ newGrade: "", reason: "", note: "" }); }}>Change grade</Button>}
                          </td>
                        </tr>
                        {open === h.key && (
                          <tr className="bg-brand-50/40"><td colSpan={6} className="px-3 py-3">
                            <div className="flex flex-wrap items-end gap-3">
                              <label className="text-xs font-medium text-slate-600">Now<div className="mt-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700">{h.suggestedOld}</div></label>
                              <label className="text-xs font-medium text-slate-600">New grade<Input autoFocus className="mt-1 !w-32" placeholder="92 or A-" value={form.newGrade} onChange={(e) => setForm({ ...form, newGrade: e.target.value })} onKeyDown={(e) => e.key === "Enter" && addFromHit(h)} /></label>
                              <label className="min-w-56 flex-1 text-xs font-medium text-slate-600">Reason<Input list="gc-reasons" className="mt-1" placeholder="Why is it changing?" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></label>
                              <label className="min-w-40 flex-1 text-xs font-medium text-slate-600">Note (optional)<Input className="mt-1" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></label>
                              <Button disabled={busy || !form.newGrade.trim()} onClick={() => addFromHit(h)}>Add to list</Button>
                            </div>
                          </td></tr>
                        )}
                      </FragmentRow>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {hits && hits.length >= 150 && <p className="text-xs text-slate-400">Showing the first 150. Narrow the search to see more.</p>}
        </div>
      </Card>

      {/* the list */}
      <Card>
        <CardHeader title={`To enter in the LMS (${pending.length})`} description="Grade changes you have collected so far." actions={pending.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <Link href={printHref} className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-700"><Printer className="size-3.5" /> Print {sel.size ? `${sel.size} selected` : "the list"}</Link>
            <a href={`/api/grade-changes/csv?status=pending${sel.size ? `&ids=${[...sel].join(",")}` : ""}`} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"><Download className="size-3.5" /> Spreadsheet</a>
            <Button variant="secondary" size="sm" onClick={markEntered}><Check className="size-3.5" /> Mark {sel.size ? "selected" : "all"} as entered</Button>
          </div>) : undefined} />
        {pending.length === 0 ? <p className="p-6 text-center text-sm text-slate-500">Nothing waiting. Find a grade above and choose &ldquo;Change grade&rdquo;.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="bg-slate-50 text-left text-xs text-slate-500">
                <th className="w-8 px-3 py-2"><input type="checkbox" className="accent-[var(--color-brand-600)]" aria-label="Select all" checked={sel.size === pending.length} onChange={(e) => setSel(e.target.checked ? new Set(pending.map((c) => c.id)) : new Set())} /></th>
                <th className="px-3 py-2">Student</th><th className="px-3 py-2">Class</th><th className="px-3 py-2">Assignment</th><th className="px-3 py-2">Old</th><th className="px-3 py-2">New</th><th className="px-3 py-2">Reason</th><th className="px-3 py-2" /></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {pending.map((c) => (
                  <tr key={c.id} className="align-top">
                    <td className="px-3 py-2"><input type="checkbox" className="accent-[var(--color-brand-600)]" aria-label="Select" checked={sel.has(c.id)} onChange={() => toggle(c.id)} /></td>
                    <td className="px-3 py-2 font-medium text-slate-900">{c.studentName}</td>
                    <td className="px-3 py-2 text-slate-600">{c.sectionName}</td>
                    <td className="px-3 py-2 text-slate-800">{c.assignment}</td>
                    <td className="px-3 py-2 text-slate-600">{c.oldGrade || "-"}</td>
                    <td className="px-3 py-2"><b>{c.newGrade}</b> {deltaText(c.oldGrade, c.newGrade) && <span className={"text-xs " + (deltaText(c.oldGrade, c.newGrade).startsWith("-") ? "text-red-600" : "text-emerald-600")}>({deltaText(c.oldGrade, c.newGrade)})</span>}</td>
                    <td className="px-3 py-2 text-slate-600">{c.reason}{c.note && <div className="text-xs text-slate-400">{c.note}</div>}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-right">
                      <button className="rounded p-1 text-slate-500 hover:bg-slate-100" title="Edit" onClick={() => setEdit(c)}><Pencil className="size-4" /></button>
                      <button className="rounded p-1 text-red-400 hover:bg-red-50" title="Remove" onClick={() => remove([c.id])}><Trash2 className="size-4" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {sel.size > 0 && <div className="flex items-center gap-3 border-t border-slate-100 px-4 py-2 text-xs text-slate-500">{sel.size} selected <button className="text-red-600 hover:underline" onClick={() => remove([...sel])}>Remove selected</button><button className="hover:underline" onClick={() => setSel(new Set())}>Clear</button></div>}
      </Card>

      {/* entered */}
      <div>
        <button className="text-sm font-medium text-slate-600 hover:text-brand-600" onClick={() => setShowApplied((v) => !v)}>{showApplied ? "Hide" : "Show"} changes already entered ({applied.length})</button>
        {showApplied && (
          <Card className="mt-2">
            {applied.length === 0 ? <p className="p-6 text-center text-sm text-slate-500">Nothing has been marked as entered yet.</p> : (
              <ul className="divide-y divide-slate-100">
                {applied.map((c) => (
                  <li key={c.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5 text-sm">
                    <span className="min-w-40 font-medium text-slate-900">{c.studentName}</span><span className="text-slate-600">{c.assignment}</span>
                    <span className="text-slate-500">{c.oldGrade || "-"} → <b className="text-slate-800">{c.newGrade}</b></span>
                    <span className="flex-1 text-xs text-slate-400">{c.reason}</span>
                    <span className="text-xs text-slate-400">entered {c.appliedAt ? fmtShort(c.appliedAt.slice(0, 10)) : ""}</span>
                    <button className="rounded p-1 text-slate-500 hover:bg-slate-100" title="Move back to the to-do list" onClick={async () => { await setChangeStatusAction([c.id], "pending"); router.refresh(); }}><RotateCcw className="size-4" /></button>
                    <button className="rounded p-1 text-red-400 hover:bg-red-50" title="Delete" onClick={() => remove([c.id])}><Trash2 className="size-4" /></button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )}
      </div>
      <datalist id="gc-reasons">{REASONS.map((r) => <option key={r} value={r} />)}</datalist>

      {/* add by hand */}
      <Modal open={!!manual} onClose={() => setManual(null)} wide title="Add a grade change by hand" footer={<><Button variant="ghost" onClick={() => setManual(null)}>Cancel</Button><Button onClick={saveManual}>Add to list</Button></>}>
        {manual && (
          <div className="grid gap-3 sm:grid-cols-2">
            {manualError && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 sm:col-span-2" role="alert">{manualError}</p>}
            <label className="block text-sm font-medium text-slate-800 sm:col-span-2">Student
              <Select className="mt-1" value={manual.studentId ?? ""} onChange={(e) => { const r = roster.find((x) => x.id === Number(e.target.value)); setManual({ ...manual, studentId: r?.id ?? null, studentName: r?.name ?? "", sectionName: r?.sectionName ?? "" }); }}>
                <option value="">Not on my rosters (type a name below)</option>
                {sections.map((s) => <optgroup key={s.id} label={s.name}>{roster.filter((r) => r.sectionName === s.name).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</optgroup>)}
              </Select></label>
            {manual.studentId == null && (<>
              <label className="block text-sm font-medium text-slate-800">Name (Last, First)<Input className="mt-1" value={manual.studentName} onChange={(e) => setManual({ ...manual, studentName: e.target.value })} /></label>
              <label className="block text-sm font-medium text-slate-800">Class<Input className="mt-1" value={manual.sectionName} onChange={(e) => setManual({ ...manual, sectionName: e.target.value })} /></label>
            </>)}
            <label className="block text-sm font-medium text-slate-800 sm:col-span-2">Assignment<Input className="mt-1" placeholder="Lab 4: Titration" value={manual.assignment} onChange={(e) => setManual({ ...manual, assignment: e.target.value })} /></label>
            <label className="block text-sm font-medium text-slate-800">Current grade<Input className="mt-1" placeholder="60" value={manual.oldGrade} onChange={(e) => setManual({ ...manual, oldGrade: e.target.value })} /></label>
            <label className="block text-sm font-medium text-slate-800">New grade<Input className="mt-1" placeholder="75" value={manual.newGrade} onChange={(e) => setManual({ ...manual, newGrade: e.target.value })} /></label>
            <label className="block text-sm font-medium text-slate-800 sm:col-span-2">Reason<Input list="gc-reasons" className="mt-1" value={manual.reason} onChange={(e) => setManual({ ...manual, reason: e.target.value })} /></label>
            <label className="block text-sm font-medium text-slate-800 sm:col-span-2">Note (optional)<textarea className={inputClass + " mt-1 w-full"} rows={2} value={manual.note} onChange={(e) => setManual({ ...manual, note: e.target.value })} /></label>
          </div>
        )}
      </Modal>

      <Modal open={!!edit} onClose={() => setEdit(null)} title="Edit this change" footer={<><Button variant="ghost" onClick={() => setEdit(null)}>Cancel</Button><Button onClick={saveEdit}>Save</Button></>}>
        {edit && (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-800">Student<Input className="mt-1" value={edit.studentName} onChange={(e) => setEdit({ ...edit, studentName: e.target.value })} /></label>
            <label className="block text-sm font-medium text-slate-800">Class<Input className="mt-1" value={edit.sectionName} onChange={(e) => setEdit({ ...edit, sectionName: e.target.value })} /></label>
            <label className="block text-sm font-medium text-slate-800 sm:col-span-2">Assignment<Input className="mt-1" value={edit.assignment} onChange={(e) => setEdit({ ...edit, assignment: e.target.value })} /></label>
            <label className="block text-sm font-medium text-slate-800">Old grade<Input className="mt-1" value={edit.oldGrade} onChange={(e) => setEdit({ ...edit, oldGrade: e.target.value })} /></label>
            <label className="block text-sm font-medium text-slate-800">New grade<Input className="mt-1" value={edit.newGrade} onChange={(e) => setEdit({ ...edit, newGrade: e.target.value })} /></label>
            <label className="block text-sm font-medium text-slate-800 sm:col-span-2">Reason<Input list="gc-reasons" className="mt-1" value={edit.reason} onChange={(e) => setEdit({ ...edit, reason: e.target.value })} /></label>
            <label className="block text-sm font-medium text-slate-800 sm:col-span-2">Note<textarea className={inputClass + " mt-1 w-full"} rows={2} value={edit.note} onChange={(e) => setEdit({ ...edit, note: e.target.value })} /></label>
          </div>
        )}
      </Modal>
    </div>
  );
}

/** A table body that can hold two rows per item (the result and its form). */
function FragmentRow({ children }: { children: React.ReactNode }) { return <>{children}</>; }
