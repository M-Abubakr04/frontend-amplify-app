"use client";
import ProgramFullPrintPage from "@/components/program/print-program";
import { useParams } from "next/navigation";

export default function Page() {
  const params = useParams();
  const programId = params?.programId ? Number(params.programId) : null;

  return <ProgramFullPrintPage programId={programId} />;
}
