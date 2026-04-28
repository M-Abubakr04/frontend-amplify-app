import { ProgramForm } from "@/components/program/program-form";
import type { LibraryProgramEditPageProps } from "@/types/programs";

export async function LibraryProgramsIdPageView({
  params,
}: LibraryProgramEditPageProps) {
  const { id } = await params;
  const programId = Number(id);
  return <ProgramForm programId={programId} duplicateId={null} />;
}
