import { LibraryProgramsIdPageView } from "@/components/program/library-program-edit-page-view";
import type { LibraryProgramEditPageProps } from "@/types/programs";

export default async function EditProgramPage(props: LibraryProgramEditPageProps) {
  return <LibraryProgramsIdPageView {...props} />;
}
