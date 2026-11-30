import { getSections } from "@/lib/roster";
import { gradedTests, listChanges, rosterForPicker } from "@/lib/gradechanges";
import { PageHeader } from "@/components/ui";
import { GradeChanges } from "./GradeChanges";

export const dynamic = "force-dynamic";

export default function GradeChangesPage() {
  return (
    <>
      <PageHeader title="Grade changes" subtitle="Collect grade corrections here, then print one sheet to enter them in your main LMS all at once." />
      <GradeChanges pending={listChanges("pending")} applied={listChanges("applied")} sections={getSections()} tests={gradedTests()} roster={rosterForPicker()} />
    </>
  );
}
