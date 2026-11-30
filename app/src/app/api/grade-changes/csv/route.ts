import { csvForChanges, listChanges } from "@/lib/gradechanges";

export const dynamic = "force-dynamic";

/** The grade changes as a spreadsheet file (opens in Excel; some LMSs can import it). ?status=pending|applied|all&ids=1,2 */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const status = u.searchParams.get("status");
  const ids = new Set((u.searchParams.get("ids") ?? "").split(",").map(Number).filter(Boolean));
  let list = listChanges(status === "pending" || status === "applied" ? status : undefined);
  if (ids.size) list = list.filter((c) => ids.has(c.id));
  return new Response(csvForChanges(list), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="grade-changes-${new Date().toISOString().slice(0, 10)}.csv"` },
  });
}
