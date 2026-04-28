/** Read all `group` query values (supports ?group=1&group=2 for multi-select). */
export function groupIdsFromSearchParams(sp: URLSearchParams): number[] {
  const ids: number[] = [];
  for (const s of sp.getAll("group")) {
    const n = Number(s);
    if (Number.isInteger(n) && n > 0) ids.push(n);
  }
  return [...new Set(ids)];
}
