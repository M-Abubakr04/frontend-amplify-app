"use client";

import type {
  AccountAssessment,
  AccountAssessmentKey,
  AccountMetric,
} from "@/types/account";
import { ACCOUNT_ASSESSMENT_KEYS } from "@/types/account";

export function TestingManagementMetricCard({
  item,
  assessmentTitles,
  onToggle,
}: {
  item: AccountMetric;
  assessmentTitles: AccountAssessment;
  onToggle: (id: number, key: AccountAssessmentKey, newValue: number) => void;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:shadow-md">
      <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
        {item.category}
      </p>
      <h3 className="mt-0.5 font-bold text-slate-900">{item.metric}</h3>
      <div className="mt-4 grid grid-cols-5 gap-3">
        {ACCOUNT_ASSESSMENT_KEYS.map((key) => (
          <label key={key} className="flex cursor-pointer flex-col items-center gap-2">
            <span className="w-full truncate text-center text-[10px] font-bold uppercase text-slate-400">
              {String(assessmentTitles[key] ?? key)}
            </span>
            <input
              type="checkbox"
              checked={(item.pivot[key] as number) === 1}
              onChange={() =>
                onToggle(item.id, key, (item.pivot[key] as number) === 1 ? 0 : 1)
              }
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
          </label>
        ))}
      </div>
    </div>
  );
}
