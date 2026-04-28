"use client";
import { ProgramForm } from "@/components/program/program-form";

import { useSearchParams } from "next/navigation";

export function LibraryProgramsCreatePageView() {
  const searchParams = useSearchParams();
  const from = Number(searchParams.get("from"));

  return <ProgramForm programId={null} duplicateId={from ?? null} />;
}
