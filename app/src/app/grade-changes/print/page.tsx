import Link from "next/link";
import { getSettings } from "@/lib/store";
import { listChanges } from "@/lib/gradechanges";
import { deltaText, type GradeChange } from "@/lib/gradechanges-shared";
import { fmtLong, todayStr } from "@/lib/dates";
import { ChangesBar } from "./ChangesBar";

export const dynamic = "force-dynamic";

type SP = Promise<Record<string, string | undefined>>;

export default async function PrintChanges({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const s = getSettings();
  const status = sp.status === "applied" ? "applied" : sp.status === "all" ? "all" : "pending";
  const ids = new Set((sp.ids ?? "").split(",").map(Number).filter(Boolean));
  const group = ["class", "student", "assignment", "none"].includes(sp.group ?? "") ? (sp.group as string) : "assignment";
  const showReason = sp.reason !== "0", showBox = sp.box !== "0", showNote = sp.note === "1";
  let list = listChanges(status === "all" ? undefined : status);
  if (ids.size) list = list.filter((c) => ids.has(c.id));

  const key = (c: GradeChange) => (group === "class" ? c.sectionName || "No class" : group === "student" ? c.studentName : group === "assignment" ? c.assignment : "");
  const names = [...new Set(list.map(key))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const sections = (group === "none" ? [""] : names).map((n) => ({ name: n, rows: list.filter((c) => key(c) === n).sort((a, b) => a.sectionName.localeCompare(b.sectionName) || a.studentName.localeCompare(b.studentName) || a.assignment.localeCompare(b.assignment)) }));
  const students = new Set(list.map((c) => c.studentName)).size;
  const th = "border border-slate-400 bg-slate-100 px-2 py-1 text-left";
  const td = "border border-slate-400 px-2 py-1.5 align-top";

  return (
    <>
      <style>{`@page { size: ${s.print.paper === "a4" ? "A4" : "letter"}; margin: 0.6in; }`}</style>
      <ChangesBar state={{ status, group, reason: showReason, box: showBox, note: showNote, ids: [...ids] }} count={list.length} printedIds={list.map((c) => c.id)} />
      <article className="mx-auto max-w-4xl text-slate-900">
        {s.print.headerText && <div className="text-xs text-slate-500">{s.print.headerText}</div>}
        <div className="flex items-baseline justify-between border-b-2 border-slate-900 pb-1">
          <h1 className="text-2xl font-bold">Grade changes to enter in the LMS</h1>
          <div className="text-sm text-slate-600">{s.teacherName ? `${s.teacherName} · ` : ""}{fmtLong(todayStr())}</div>
        </div>
        <p className="mt-1 text-sm text-slate-600">{list.length} change{list.length === 1 ? "" : "s"} for {students} student{students === 1 ? "" : "s"}. Check each box as you enter it.</p>
        {list.length === 0 && <p className="mt-6 text-sm text-slate-500">There are no grade changes to print.</p>}
        {sections.filter((x) => x.rows.length).map((sec) => (
          <section key={sec.name} className="mt-4 break-inside-avoid-page">
            {sec.name && <h2 className="mb-1 flex items-baseline justify-between text-sm font-bold uppercase tracking-wide text-slate-700"><span>{sec.name}</span><span className="text-xs font-normal normal-case text-slate-500">{sec.rows.length} change{sec.rows.length === 1 ? "" : "s"}</span></h2>}
            <table className="w-full border-collapse text-[13px]">
              <thead><tr>
                {showBox && <th className={th + " w-8 text-center"}>Done</th>}
                <th className={th}>Student</th>
                {group !== "class" && <th className={th}>Class</th>}
                {group !== "assignment" && <th className={th}>Assignment</th>}
                <th className={th + " w-16"}>Old</th><th className={th + " w-20"}>New</th>
                {showReason && <th className={th}>Reason</th>}
              </tr></thead>
              <tbody>
                {sec.rows.map((c) => (
                  <tr key={c.id} className="break-inside-avoid">
                    {showBox && <td className={td + " text-center text-lg leading-none"}>☐</td>}
                    <td className={td + " font-semibold"}>{c.studentName}</td>
                    {group !== "class" && <td className={td}>{c.sectionName}</td>}
                    {group !== "assignment" && <td className={td}>{c.assignment}</td>}
                    <td className={td}>{c.oldGrade || "-"}</td>
                    <td className={td + " font-bold"}>{c.newGrade}{deltaText(c.oldGrade, c.newGrade) ? <span className="ml-1 text-xs font-normal text-slate-500">({deltaText(c.oldGrade, c.newGrade)})</span> : null}</td>
                    {showReason && <td className={td}>{c.reason}{showNote && c.note ? <div className="text-xs text-slate-500">{c.note}</div> : null}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ))}
        <footer className="mt-4 text-[10px] text-slate-500">Confidential student information. Shred when finished. {s.print.footerText}</footer>
      </article>
      <div className="no-print mt-6 text-center text-xs text-slate-400"><Link href="/grade-changes" className="hover:text-brand-600">← Back to grade changes</Link></div>
    </>
  );
}
