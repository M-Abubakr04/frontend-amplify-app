/** Distinct metric categories, stable insertion order. */
export function uniqueAccountMetricCategories<T extends { category: string }>(
  metrics: T[],
): string[] {
  return Array.from(new Set(metrics.map((m) => m.category)));
}
