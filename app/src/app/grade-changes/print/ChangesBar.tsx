"use client";
// Controls for the grade-change sheet. Every choice lives in the web address, so the printout matches the screen.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Download, Printer } from "lucide-react";
import { Select } from "@/components/ui";
import { setChangeStatusAction } from "@/lib/gradeChangeActions";

type State = { status: string; group: string; reason: boolean; box: boolean; note: boolean; ids: number[] };

export function ChangesBar({ state, count, printedIds }: { state: State; count: number; printedIds: number[] }) {
  const router = useRouter();
  const [done, setDone] = useState(false);
  const go = (p: Partial<State>) => {
    const n = { ...state, ...p };
    const q = new URLSearchParams({ status: n.status, group: n.group, reason: n.reason ? "1" : "0", box: n.box ? "1" : "0", note: n.note ? "1" : "0" });
    if (n.ids.length) q.set("ids", n.ids.join(","));
    router.replace(`/grade-changes/print?${q.toString()}`);
  };
  async function mark() {
    if (!window.confirm(`Mark these ${printedIds.length} changes as entered in the LMS?`)) return;
    await setChangeStatusAction(printedIds, "applied");
    setDone(true); router.push("/grade-changes");
  }
  const csv = `/api/grade-changes/csv?status=${state.status}${state.ids.length ? `&ids=${state.ids.join(",")}` : ""}`;
  return (
    <div className="no-print mb-5 space-y-3 rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Select className="!w-44" value={state.status} onChange={(e) => go({ status: e.target.value })}><option value="pending">Waiting to enter</option><option value="applied">Already entered</option><option value="all">Everything</option></Select>
        <Select className="!w-52" value={state.group} onChange={(e) => go({ group: e.target.value })}><option value="assignment">Group by assignment</option><option value="class">Group by class</option><option value="student">Group by student</option><option value="none">One list</option></Select>
        {([["box", "Tick boxes"], ["reason", "Reasons"], ["note", "Notes"]] as const).map(([k, l]) => (
          <label key={k} className="flex items-center gap-1.5 text-sm text-slate-700"><input type="checkbox" className="accent-[var(--color-brand-600)]" checked={state[k]} onChange={() => go({ [k]: !state[k] })} />{l}</label>
        ))}
        <div className="ml-auto flex items-center gap-2">
          <a href={csv} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"><Download className="size-4" /> Spreadsheet</a>
          <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-brand-700"><Printer className="size-4" /> Print</button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
        <span>{count} change{count === 1 ? "" : "s"} on this sheet.</span>
        {state.status === "pending" && count > 0 && !done && (
          <button onClick={mark} className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100"><Check className="size-3.5" /> I entered these: mark them done</button>
        )}
        <span className="text-slate-400">Print first, enter them in the LMS, then mark them done so the list stays accurate.</span>
      </div>
    </div>
  );
}
