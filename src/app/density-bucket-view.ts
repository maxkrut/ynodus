import { groupFillColor } from "../shared/group-palette";
import { nodeMacroGroup } from "../shared/haplogroups";
import { escapeHtml } from "../shared/html";
import { ybpToCalendarYear } from "../shared/time";
import type { DensityRow } from "../shared/types";
import { groupDensityFormedLayers } from "./density-model";
import type { TargetControlContext } from "./target-controls";
import { densityIntervalIndex, type DensityInterval } from "./density-intervals";
import { densityIntervalValue, densityValueLabel } from "./density-measure";
import { densityParentGroups, type ParentDating } from "./density-parent-groups";

type DensityMacroGroup = { group: string; units: string[][] };
export type DensityBucketSummary = {
  macroGroups: DensityMacroGroup[];
  uniqueRows: DensityRow[];
  formedLayerCount: number;
  parentGroups: ParentDating[];
  targetYbp: number | null;
};

const noMatches = new Set<string>();

export function renderDensityBucketGrid(
  rows: DensityRow[],
  currentResultIds: ReadonlySet<string>,
  context: TargetControlContext,
  intervals: DensityInterval[],
): { html: string; buckets: DensityBucketSummary[] } {
  const bucketCount = intervals.length;
  const buckets = intervals.map(() => [] as DensityRow[]);
  for (const row of rows) {
    const bucket = densityIntervalIndex(row.node.formed, intervals);
    buckets[bucket].push(row);
  }

  const summaries = buckets.map((bucket, i) => summarizeDensityBucket(bucket, context.densityUnit === "parents", intervals[i]));
  const measure = context.densityMeasure ?? "count";
  const values = summaries.map((summary, i) => densityIntervalValue(context.densityUnit === "parents" ? summary.parentGroups.length : summary.uniqueRows.length, intervals[i], measure));
  const maximum = Math.max(...values, 0) || 1;
  const html = summaries.map((summary, index) => {
    const count = summary.uniqueRows.length;
    const height = count > 0 ? (measure === "per1000" ? Math.max(.1, values[index] / maximum * 100)
      : Math.max(8, Math.round(values[index] / maximum * 100))) : 4;
    const edgeClass = index < 4 ? " edge-start" : index >= bucketCount - 4 ? " edge-end" : "";
    const matched = matchingUnits(summary, currentResultIds);
    const resultClass = matched.subclades > 0 ? " has-current-results" : "";
    const className = `${count > 0 ? "context" : "empty"}${resultClass}${edgeClass}${intervals[index].focused ? " density-focused-interval" : ""}`;
    const targetYbp = summary.targetYbp;
    if (targetYbp === null) {
      if (bucketCount > 256) return "";
      return `<span class="density-cell ${className}" data-density-index="${index}" aria-hidden="true" style="grid-column:${index + 1};grid-row:1;--density-height:${height}%"><span class="density-plot"><span class="density-bar"></span></span></span>`;
    }
    const targetLabel = formatDensityCalendar(targetYbp, context);
    const action = `${context.t("densityJumpToDate")}: ${targetLabel}`;
    const tooltip = densityBucketTooltip(intervals[index], summary, matched, context);
    const accessibleLabel = densityBucketAccessibleLabel(intervals[index], summary, matched, context);
    const countLabel = densityValueLabel(values[index], measure, context.formatNumber);
    return `<button class="density-cell ${className}" type="button" aria-label="${escapeHtml(`${accessibleLabel}; ${action}`)}" data-tooltip="${escapeHtml(`${tooltip}\n${action}`)}" data-density-index="${index}" data-density-count="${count}" data-density-value="${values[index]}" data-target-ybp="${targetYbp}" data-target-label="${escapeHtml(targetLabel)}" style="grid-column:${index + 1};grid-row:1;--density-height:${height}%"><span class="density-plot"><strong class="density-count${countLabel.length > 3 ? " wide" : ""}" aria-hidden="true">${escapeHtml(countLabel)}</strong><span class="density-bar">${renderDensityMacroStack(summary.macroGroups, matched.groups)}</span></span>${renderDensityMacroLabels(summary.macroGroups, matched.groups)}</button>`;
  }).join("");
  return { html: `${html}<span class="density-hit-region" aria-hidden="true"></span><span class="density-target-guide" aria-hidden="true"></span>`, buckets: summaries };
}

function summarizeDensityBucket(
  rows: DensityRow[],
  byParent: boolean,
  interval: DensityInterval,
): DensityBucketSummary {
  const uniqueRows = [...new Map(rows.map((row) => [row.node.id, row])).values()];
  const parentGroups = densityParentGroups(uniqueRows);
  return {
    macroGroups: densityBucketMacroGroups(byParent
      ? parentGroups.map(group => ({ group: group.macroGroup, ids: group.rows.map(row => row.node.id) }))
      : uniqueRows.map(({ node }) => ({ group: nodeMacroGroup(node), ids: [node.id] }))),
    uniqueRows,
    parentGroups,
    formedLayerCount: groupDensityFormedLayers(uniqueRows, noMatches).length,
    targetYbp: uniqueRows.length ? densityBucketTargetYbp(uniqueRows, interval) : null,
  };
}

function matchingUnits(summary: DensityBucketSummary, ids: ReadonlySet<string>) {
  const groups = summary.macroGroups.map(({ units }) =>
    ids.size ? units.filter(unit => unit.some(id => ids.has(id))).length : 0);
  return {
    groups,
    subclades: ids.size ? summary.uniqueRows.filter(row => ids.has(row.node.id)).length : 0,
    total: groups.reduce((sum, count) => sum + count, 0),
  };
}

type BucketMatches = ReturnType<typeof matchingUnits>;

function outsideShare(count: number, matches: number): string {
  return `${(count - matches) / count * 100}%`;
}

function renderDensityMacroStack(groups: DensityMacroGroup[], matches: number[]): string {
  return `<span class="density-macro-stack" aria-hidden="true">${groups.map((group, index) =>
    `<i style="flex:${group.units.length};--density-group-color:${groupFillColor(group.group)};--density-outside:${outsideShare(group.units.length, matches[index])}"></i>`,
  ).join("")}</span>`;
}

function renderDensityMacroLabels(groups: DensityMacroGroup[], matches: number[]): string {
  return `<span class="density-macro-labels" aria-hidden="true">${groups.map((group, index) =>
    `<span class="density-macro-letter${group.group.length > 3 ? " density-long-letter" : group.group.length === 3 ? " density-medium-letter" : ""}${matches[index] ? "" : " density-macro-outside"}" style="--density-group-color:${groupFillColor(group.group)}">${escapeHtml(group.group)}</span>`,
  ).join("")}</span>`;
}

export function updateDensityBucketHighlights(
  root: HTMLElement,
  buckets: DensityBucketSummary[],
  currentResultNodes: ReadonlyMap<string, number>,
  intervals: DensityInterval[],
  context: TargetControlContext,
): void {
  const idsByInterval = new Map<number, Set<string>>();
  for (const [id, date] of currentResultNodes) {
    const index = densityIntervalIndex(date, intervals);
    const ids = idsByInterval.get(index) ?? new Set<string>();
    ids.add(id);
    idsByInterval.set(index, ids);
  }
  for (const cell of root.querySelectorAll<HTMLButtonElement>("button[data-density-index]")) {
    const index = Number(cell.dataset.densityIndex);
    const summary = buckets[index];
    const matched = matchingUnits(summary, idsByInterval.get(index) ?? noMatches);
    cell.classList.toggle("has-current-results", matched.subclades > 0);
    const signature = `${matched.subclades}|${matched.groups.join(",")}|${context.densityStatus}`;
    if (cell.dataset.densityHighlight === signature) continue;
    cell.dataset.densityHighlight = signature;
    cell.querySelectorAll<HTMLElement>(".density-macro-stack i").forEach((segment, i) => {
      segment.style.setProperty("--density-outside", outsideShare(summary.macroGroups[i].units.length, matched.groups[i]));
    });
    cell.querySelectorAll(".density-macro-letter").forEach((label, i) => {
      label.classList.toggle("density-macro-outside", matched.groups[i] === 0);
    });
    const action = `${context.t("densityJumpToDate")}: ${cell.dataset.targetLabel}`;
    const tooltip = `${densityBucketTooltip(intervals[index], summary, matched, context)}\n${action}`;
    if (cell.dataset.tooltip !== tooltip) cell.dataset.tooltip = tooltip;
    cell.setAttribute("aria-label", `${densityBucketAccessibleLabel(intervals[index], summary, matched, context)}; ${action}`);
  }
}

export function densityMatchSummary(
  bucket: DensityBucketSummary,
  ids: ReadonlySet<string>,
  context: TargetControlContext,
): string {
  return densityWindowLine(bucket, matchingUnits(bucket, ids), context);
}

function densityWindowLine(summary: DensityBucketSummary, matched: BucketMatches, context: TargetControlContext): string {
  const byParent = context.densityUnit === "parents";
  return context.t(byParent ? "densityWindowParents" : "densityWindowSubclades")
    .replace("{matched}", context.formatNumber(matched.total))
    .replace("{total}", context.formatNumber(byParent ? summary.parentGroups.length : summary.uniqueRows.length));
}

function densityBucketTooltip(
  interval: DensityInterval,
  summary: DensityBucketSummary,
  matched: BucketMatches,
  context: TargetControlContext,
): string {
  return [
    ...densityBucketFacts(interval, summary, matched, context),
    ...parentBreakdown(summary, context),
  ].filter(Boolean).join("\n");
}

function densityBucketAccessibleLabel(
  interval: DensityInterval,
  summary: DensityBucketSummary,
  matched: BucketMatches,
  context: TargetControlContext,
): string {
  return densityBucketFacts(interval, summary, matched, context).filter(Boolean).join("; ");
}

function densityBucketFacts(
  interval: DensityInterval,
  summary: DensityBucketSummary,
  matched: BucketMatches,
  context: TargetControlContext,
): string[] {
  const count = summary.uniqueRows.length;
  const parts = [
    ...densityBucketParameters(interval, context),
    context.densityStatus === "pending" ? "" : densityWindowLine(summary, matched, context),
    `${context.t("densityBucketTotal")}: ${context.formatNumber(count)}`,
    `${context.t("densityParentGroups")}: ${context.formatNumber(summary.parentGroups.length)}`,
    ...densityRateLine(interval, context.densityUnit === "parents" ? summary.parentGroups.length : count, context),
    `${context.t("densityFormedLayers")}: ${context.formatNumber(summary.formedLayerCount)}`,
    densityBucketMacroLine(summary.macroGroups, context),
    densityCountryLine(summary.uniqueRows, context),
  ];
  if (matched.subclades > 0) {
    parts.push(`${context.t("densityCurrentResults")}: ${context.formatNumber(matched.subclades)}`);
  }
  return parts;
}

function densityCountryLine(rows: DensityRow[], context: TargetControlContext): string {
  const countries = rows[0]?.participatingCountries;
  return countries ? `${context.t("densityRequiredCountries")}: ${countries.join(", ")}` : "";
}

function densityBucketMacroGroups(units: { group: string; ids: string[] }[]): DensityMacroGroup[] {
  const groups = new Map<string, string[][]>();
  for (const { group, ids } of units) {
    const current = groups.get(group) ?? [];
    current.push(ids);
    groups.set(group, current);
  }
  return [...groups.entries()]
    .map(([group, units]) => ({ group, units }))
    .sort((a, b) => b.units.length - a.units.length || a.group.localeCompare(b.group));
}

function densityRateLine(interval: DensityInterval, count: number, context: TargetControlContext): string[] {
  if (context.densityMeasure !== "per1000") return [];
  const duration = interval.older - interval.younger;
  const rate = densityIntervalValue(count, interval, "per1000");
  return [`${context.t("densityRateValue")}: ${context.formatNumber(count)} ÷ ${context.formatNumber(duration)} × 1 000 = ${context.formatNumber(rate)}`];
}

function parentBreakdown(summary: DensityBucketSummary, context: TargetControlContext): string[] {
  const known = summary.parentGroups.filter(group => group.parentId);
  const unknown = summary.parentGroups.length - known.length;
  return [
    known.length ? `${context.t("densityParentLargest")}: ${known.slice(0, 3).map(group => `${group.parentId} (${context.formatNumber(group.formed)} YBP): ${group.rows.length}`).join("; ")}` : "",
    unknown ? `${context.t("densityParentUnknown")}: ${context.formatNumber(unknown)}` : "",
  ].filter(Boolean);
}

function densityBucketMacroLine(groups: DensityMacroGroup[], context: TargetControlContext): string {
  if (groups.length === 0) return "";
  const labels = groups.map(group => `${group.group} ${context.formatNumber(group.units.length)}`);
  return `${context.t("densityBucketMacroGroups")}: ${labels.join(", ")}`;
}

function densityBucketTargetYbp(
  rows: DensityRow[],
  interval: DensityInterval,
): number {
  const center = (interval.older + interval.younger) / 2;
  return [...rows].sort((a, b) =>
    b.total - a.total
    || Math.abs(a.node.formed - center) - Math.abs(b.node.formed - center)
    || b.node.formed - a.node.formed
    || a.node.id.localeCompare(b.node.id),
  )[0]?.node.formed ?? Math.round(center);
}

function densityBucketParameters(
  interval: DensityInterval,
  context: TargetControlContext,
): string[] {
  return [
    `${context.t("densityBucketRange")}: ${formatDensityCalendar(interval.older, context)} - ${formatDensityCalendar(interval.younger, context)}`,
    `${context.t("densityDuration")}: ${context.t("densityYears").replace("{n}", context.formatNumber(interval.older - interval.younger))}`,
    `${context.t("densityScale")}: ${context.t(interval.mixed ? "densityMixed" : interval.logarithmic ? "densityLogarithmic" : "densityLinear")}`,
  ];
}

export function formatDensityCalendar(ybp: number, context: TargetControlContext): string {
  const calendarYear = ybpToCalendarYear(Math.round(ybp));
  const era = calendarYear < 0 ? "eraBceShort" : "eraCeShort";
  return `${context.formatNumber(Math.abs(calendarYear))} ${context.t(era)}`;
}
