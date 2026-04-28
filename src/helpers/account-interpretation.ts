import type { AccountInterpretation } from "@/types/account";

export function groupAccountInterpretationsByCategory(
  interpretations: AccountInterpretation[],
): Record<string, AccountInterpretation[]> {
  return interpretations.reduce<Record<string, AccountInterpretation[]>>(
    (acc, item) => {
      const cat = item.category || "Other";
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(item);
      return acc;
    },
    {},
  );
}
