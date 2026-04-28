"use client";

import { useParams } from "next/navigation";
import { useState, useEffect } from "react";
import {
  useProfileDetail,
  useProfileGoals,
  useUpdateProfileGoals,
} from "@/hooks/use-profile-detail";
import { Loader2, Target, Save, RefreshCcw } from "lucide-react";
import { ProfileGoalItem, SaveProfileGoalPayload } from "@/types/profiles";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { inputDateToApi } from "@/lib/date-utils";
import { hmsToSeconds } from "@/lib/time-utils";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { GoalRow } from "@/components/goals/goal-row";
import { GoalCard } from "@/components/goals/goal-card";

export function ProfileIdGoalsPageView() {
  const params = useParams();
  const id = params?.id as string | undefined;
  const profileId = id ? Number(id) : null;

  const { data: profile } = useProfileDetail(profileId);
  const { data: goals, isLoading, refetch, isRefetching } = useProfileGoals(profileId);
  const updateGoalsMutation = useUpdateProfileGoals(profileId);
  const isMobile = useIsMobile();

  const [localGoals, setLocalGoals] = useState<ProfileGoalItem[]>([]);
  const [originalGoals, setOriginalGoals] = useState<ProfileGoalItem[]>([]);

  useEffect(() => {
    if (goals) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLocalGoals(goals.map((g) => ({ ...g })));

      setOriginalGoals(goals.map((g) => ({ ...g })));
    }
  }, [goals]);

  const handleValueChange = (index: number, value: any) => {
    setLocalGoals((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], goal_value: value };
      return next;
    });
  };

  const handleArrayValueChange = (
    goalIndex: number,
    arrayIndex: number,
    value: any,
  ) => {
    setLocalGoals((prev) => {
      const next = [...prev];
      const goal = { ...next[goalIndex] };
      if (Array.isArray(goal.goal_value)) {
        const nextArr = [...goal.goal_value];
        nextArr[arrayIndex] = {
          ...nextArr[arrayIndex],
          value: value === "" ? null : value,
        };
        goal.goal_value = nextArr;
        next[goalIndex] = goal;
      }
      return next;
    });
  };

  const handleDateChange = (index: number, date: string) => {
    setLocalGoals((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], goal_date: inputDateToApi(date) || null };
      return next;
    });
  };

  const handleSave = () => {
    const payload: SaveProfileGoalPayload[] = localGoals
      .filter((g, idx) => {
        const og = originalGoals[idx];
        if (!og) return true;

        const dateChanged = g.goal_date !== og.goal_date;

        // Value comparison
        let valueChanged = false;
        if (g.type === "time") {
          // Normalize to seconds for comparison if they are strings (HH:MM:SS)
          const currentSecs =
            typeof g.goal_value === "string" && g.goal_value.includes(":")
              ? hmsToSeconds(g.goal_value)
              : Number(g.goal_value);
          const originalSecs =
            typeof og.goal_value === "string" && og.goal_value.includes(":")
              ? hmsToSeconds(og.goal_value)
              : Number(og.goal_value);
          valueChanged = currentSecs !== originalSecs;
        } else if (
          g.type === "array" &&
          Array.isArray(g.goal_value) &&
          Array.isArray(og.goal_value)
        ) {
          valueChanged = JSON.stringify(g.goal_value) !== JSON.stringify(og.goal_value);
        } else {
          valueChanged = String(g.goal_value ?? "") !== String(og.goal_value ?? "");
        }

        return dateChanged || valueChanged;
      })
      .map((g) => {
        let finalValue = g.goal_value;
        if (
          g.type === "time" &&
          typeof finalValue === "string" &&
          finalValue.includes(":")
        ) {
          finalValue = hmsToSeconds(finalValue);
        }
        return {
          category: g.category,
          name: g.name,
          goal_value: finalValue,
          goal_date: g.goal_date,
        };
      });

    if (payload.length > 0) {
      updateGoalsMutation.mutate(payload);
    }
  };

  if (isLoading && !localGoals.length) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-4 rounded-3xl border border-slate-200 bg-white p-8">
        <Loader2 className="h-10 w-10 animate-spin text-blue-600" />
        <p className="text-sm font-medium text-slate-500">Loading goals...</p>
      </div>
    );
  }

  const categories = Array.from(new Set(localGoals.map((g) => g.category)));

  return (
    <div className="mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Goals
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isRefetching}
            className="h-10 rounded-xl border-slate-200 bg-white px-4 hover:bg-slate-50"
          >
            <RefreshCcw className={cn("h-4 w-4", isRefetching && "animate-spin")} />
            <span>Refresh</span>
          </Button>
          {localGoals.length > 0 && (
            <Button
              size="sm"
              onClick={handleSave}
              disabled={updateGoalsMutation.isPending}
              className="h-10 rounded-xl bg-blue-600 px-6 font-semibold text-white shadow-lg shadow-blue-200 hover:bg-blue-700 hover:shadow-blue-300"
            >
              {updateGoalsMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              <span>Save Changes</span>
            </Button>
          )}
        </div>
      </div>

      {localGoals.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-4 rounded-3xl border border-dashed border-slate-300 bg-slate-50/50 py-24 text-center">
          <div className="rounded-full bg-slate-100 p-4">
            <Target className="h-8 w-8 text-slate-400" />
          </div>
          <div className="max-w-[200px] space-y-1">
            <p className="text-sm font-semibold text-slate-900">No goals found</p>
            <p className="text-xs text-slate-500">
              This profile doesn&apos;t have any metrics eligible for goals yet.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-10 pb-20">
          {categories.map((category) => (
            <section key={category} className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">
                  {category}
                </h2>
              </div>

              {isMobile ? (
                <div className="grid gap-4">
                  {localGoals
                    .filter((g) => g.category === category)
                    .map((goal) => {
                      const originalIndex = localGoals.findIndex(
                        (lg) => lg.name === goal.name && lg.category === goal.category,
                      );
                      return (
                        <GoalCard
                          key={goal.name}
                          goal={goal}
                          index={originalIndex}
                          onValueChange={handleValueChange}
                          onDateChange={handleDateChange}
                          onArrayValueChange={handleArrayValueChange}
                          measurementSystem={profile?.measurement_system ?? "imperial"}
                        />
                      );
                    })}
                </div>
              ) : (
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm ring-1 ring-slate-200/50">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/50">
                        <th className="px-6 py-4 font-semibold text-slate-700">
                          Assessment
                        </th>
                        <th className="px-6 py-4 font-semibold text-slate-700">
                          Recent Result
                        </th>
                        <th className="px-6 py-4 font-semibold text-slate-700">
                          Classification
                        </th>
                        <th className="px-6 py-4 font-semibold text-slate-700">
                          Goal Date
                        </th>
                        <th className="px-6 py-4 font-semibold text-slate-700">
                          Goal Value
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {localGoals
                        .filter((g) => g.category === category)
                        .map((goal) => {
                          const originalIndex = localGoals.findIndex(
                            (lg) =>
                              lg.name === goal.name && lg.category === goal.category,
                          );
                          return (
                            <GoalRow
                              key={goal.name}
                              goal={goal}
                              index={originalIndex}
                              onValueChange={handleValueChange}
                              onDateChange={handleDateChange}
                              onArrayValueChange={handleArrayValueChange}
                              measurementSystem={
                                profile?.measurement_system ?? "imperial"
                              }
                            />
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
