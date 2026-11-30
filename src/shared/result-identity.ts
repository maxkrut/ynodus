import type { ResultRow } from "./types";

/** Stable identity used as the final ordering tie-breaker in worker and UI. */
export function resultIdentity(row: ResultRow): string {
  if (row.formedEvents) {
    return row.formedEvents
      .flatMap((event) => event.formedMembers.map((member) => member.node.id))
      .join("|");
  }
  return row.formedMembers?.map((member) => member.node.id).join("|") ?? row.node.id;
}

export function formedMemberDates(rows: readonly ResultRow[]): Map<string, number> {
  const dates = new Map<string, number>();
  for (const row of rows) {
    const members = row.formedEvents?.flatMap(event => event.formedMembers)
      ?? row.formedMembers ?? [row];
    for (const { node } of members) dates.set(node.id, node.formed);
  }
  return dates;
}
