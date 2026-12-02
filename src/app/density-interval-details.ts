import { escapeHtml as h } from "../shared/html";
import { pluralLabel } from "../shared/plural";
import { densityMatchSummary, formatDensityCalendar, type DensityBucketSummary } from "./density-bucket-view";
import { densityIntervalIndex, type DensityInterval } from "./density-intervals";
import { densityIntervalValue, densityValueLabel } from "./density-measure";
import type { TargetControlContext } from "./target-controls";

const PAGE_SIZE = 50;

type IntervalView = {
  buckets: DensityBucketSummary[];
  intervals: DensityInterval[];
  currentResultIds: ReadonlySet<string>;
  context: TargetControlContext;
  target: number;
};

const inspectors = new WeakMap<HTMLDetailsElement, ReturnType<typeof createIntervalDetails>>();

export function renderDensityIntervalDetails(root?: HTMLDetailsElement | null, view?: IntervalView): void {
  if (!root) return;
  let inspector = inspectors.get(root);
  if (!inspector) {
    inspector = createIntervalDetails(root);
    inspectors.set(root, inspector);
  }
  inspector.update(view);
}

function createIntervalDetails(root: HTMLDetailsElement) {
  const reader = root.closest<HTMLElement>("#density-interval-reader")!;
  const toggle = root.querySelector<HTMLElement>("summary")!;
  const count = root.querySelector<HTMLElement>("#density-interval-count")!;
  const rate = root.querySelector<HTMLElement>("#density-interval-rate")!;
  const body = root.querySelector<HTMLElement>(".density-interval-body")!;
  const picker = reader.querySelector<HTMLSelectElement>("#density-interval-picker")!;
  const older = reader.querySelector<HTMLButtonElement>("#density-interval-older")!;
  const younger = reader.querySelector<HTMLButtonElement>("#density-interval-younger")!;
  const navigation = reader.querySelector<HTMLElement>(".density-interval-navigation")!;
  const search = reader.querySelector<HTMLButtonElement>("#density-interval-search")!;
  const list = root.querySelector<HTMLUListElement>("#density-estimates")!;
  const noEstimates = root.querySelector<HTMLElement>("#density-interval-empty")!;
  const more = root.querySelector<HTMLButtonElement>("#density-interval-more")!;
  let view: IntervalView | undefined;
  let lastTarget: number | undefined;
  let selectedAge: number | undefined;
  let optionMarkup = "";
  let rowMarkup = "";
  let limit = PAGE_SIZE;
  let available: number[] = [];
  let position = 0;

  root.addEventListener("toggle", () => {
    if (root.open) render();
  });
  picker.addEventListener("change", () => inspect(Number(picker.value)));
  older.addEventListener("click", () => inspect(available[position - 1]));
  younger.addEventListener("click", () => inspect(available[position + 1]));
  more.addEventListener("click", () => {
    if (!view || body.hidden) return;
    limit += PAGE_SIZE;
    render();
    if (more.hidden) toggle.focus({ preventScroll: true });
  });

  function update(next?: IntervalView): void {
    if (!next && !view && reader.hidden) return;
    view = next;
    render();
  }

  function render(): void {
    if (!view?.buckets.some(bucket => bucket.uniqueRows.length)) {
      reader.hidden = true;
      root.open = false;
      selectedAge = lastTarget = undefined;
      limit = PAGE_SIZE;
      list.replaceChildren();
      rowMarkup = "";
      return;
    }
    const { buckets, intervals, currentResultIds, context, target } = view;
    const { t, formatNumber } = context;
    reader.hidden = false;
    const pending = context.densityStatus === "pending";
    body.hidden = pending;
    root.setAttribute("aria-busy", String(pending));
    if (pending) {
      setText(count, t("densityIntervalPending"));
      picker.disabled = older.disabled = younger.disabled = true;
      search.hidden = rate.hidden = true;
      setText(rate, "");
      return;
    }
    if (lastTarget !== target) {
      lastTarget = target;
      selectedAge = undefined;
      limit = PAGE_SIZE;
    }
    const index = densityIntervalIndex(selectedAge ?? target, intervals);
    const bucket = buckets[index];
    setText(count, densityMatchSummary(bucket, currentResultIds, context));
    const showRate = context.densityMeasure === "per1000";
    const total = context.densityUnit === "parents" ? bucket.parentGroups.length : bucket.uniqueRows.length;
    rate.hidden = !showRate;
    setText(rate, showRate ? t("densityIntervalRate").replace("{value}",
      densityValueLabel(densityIntervalValue(total, intervals[index], "per1000"), "per1000", formatNumber)) : "");

    available = buckets.flatMap((entry, i) => i === index || entry.uniqueRows.length ? [i] : []);
    position = available.indexOf(index);
    const options = available.map(i =>
      `<option value="${i}">${h(intervalRange(intervals[i], context))}</option>`).join("");
    if (optionMarkup !== options) picker.innerHTML = optionMarkup = options;
    picker.value = String(index);
    picker.disabled = navigation.hidden = available.length === 1;
    older.disabled = position === 0;
    younger.disabled = position === available.length - 1;
    search.hidden = bucket.targetYbp === null || bucket.targetYbp === target;
    if (!search.hidden && bucket.targetYbp !== null) {
      search.dataset.densityDate = String(bucket.targetYbp);
      setText(search, t("densityApplyEstimate").replace("{date}", formatDensityCalendar(bucket.targetYbp, context)));
    }

    if (!root.open) return;

    const rows = [...bucket.uniqueRows].sort((a, b) =>
      Number(currentResultIds.has(b.node.id)) - Number(currentResultIds.has(a.node.id))
      || b.node.formed - a.node.formed || a.node.id.localeCompare(b.node.id));
    const shown = rows.slice(0, limit);
    const groups = new Map<number, typeof shown>();
    for (const row of shown) {
      const date = row.node.formed;
      if (!groups.has(date)) groups.set(date, []);
      groups.get(date)!.push(row);
    }
    const markup = [...groups].map(([date, entries]) => {
      const label = formatDensityCalendar(date, context);
      const jump = date === target ? "" :
        `<button type="button" class="small-button density-date-action" data-density-date="${date}" aria-label="${h(t("densitySearchAt").replace("{date}", label))}">${h(t("densityJumpToDate"))}</button>`;
      const estimates = entries.map(row => {
        const match = currentResultIds.has(row.node.id);
        const unit = pluralLabel(context.locale, row.total, t("sample"), t("samplesFew"), t("samples"));
        return `<li class="density-estimate" data-density-subclade="${h(row.node.id)}"><strong>${h(row.node.id)}</strong><span>${h(`${formatNumber(row.total)} ${unit}`)}</span><span data-in-window="${match}">${h(t(match ? "densityInWindow" : "densityOutsideWindow"))}</span></li>`;
      }).join("");
      return `<li class="density-estimate-group">
        <strong class="density-estimate-date">${h(label)}</strong>
        <ul class="density-estimate-members">${estimates}</ul>
        ${jump}
      </li>`;
    }).join("");
    if (rowMarkup !== markup) list.innerHTML = rowMarkup = markup;
    noEstimates.hidden = rows.length > 0;
    more.hidden = shown.length >= rows.length;
    setText(more, t("densityMoreEstimates").replace("{count}", formatNumber(Math.min(PAGE_SIZE, rows.length - shown.length))));
  }

  function inspect(index: number | undefined): void {
    if (!view || body.hidden || index === undefined || !available.includes(index)) return;
    const focused = document.activeElement;
    selectedAge = view.intervals[index].older;
    limit = PAGE_SIZE;
    root.open = true;
    render();
    if (focused instanceof HTMLButtonElement && focused.disabled) picker.focus({ preventScroll: true });
  }
  return { update };
}

function intervalRange(interval: DensityInterval, context: TargetControlContext): string {
  return `${formatDensityCalendar(interval.older, context)} – ${formatDensityCalendar(interval.younger, context)}`;
}

function setText(element: HTMLElement, text: string): void {
  if (element.textContent !== text) element.textContent = text;
}
