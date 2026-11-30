import { escapeHtml as h } from "../shared/html";
import { pluralLabel } from "../shared/plural";
import { densityMatchSummary, formatDensityCalendar, type DensityBucketSummary } from "./density-bucket-view";
import { densityIntervalIndex, type DensityInterval } from "./density-intervals";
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
  const toggle = root.querySelector<HTMLElement>("summary")!;
  const count = root.querySelector<HTMLElement>("#density-interval-count")!;
  const body = root.querySelector<HTMLElement>(".density-interval-body")!;
  const picker = root.querySelector<HTMLSelectElement>("#density-interval-picker")!;
  const pickerLabel = root.querySelector<HTMLElement>(".density-interval-picker")!;
  const range = root.querySelector<HTMLElement>("#density-interval-range")!;
  const list = root.querySelector<HTMLUListElement>("#density-estimates")!;
  const noEstimates = root.querySelector<HTMLElement>("#density-interval-empty")!;
  const more = root.querySelector<HTMLButtonElement>("#density-interval-more")!;
  let view: IntervalView | undefined;
  let lastTarget: number | undefined;
  let selectedAge: number | undefined;
  let optionMarkup = "";
  let rowMarkup = "";
  let limit = PAGE_SIZE;

  root.addEventListener("toggle", () => {
    if (root.open) render();
  });
  picker.addEventListener("change", () => {
    if (!view || body.hidden) return;
    selectedAge = view.intervals[Number(picker.value)].older;
    limit = PAGE_SIZE;
    render();
  });
  more.addEventListener("click", () => {
    if (!view || body.hidden) return;
    limit += PAGE_SIZE;
    render();
    if (more.hidden) toggle.focus({ preventScroll: true });
  });

  function update(next?: IntervalView): void {
    if (!next && !view && root.hidden) return;
    view = next;
    render();
  }

  function render(): void {
    if (!view?.buckets.some(bucket => bucket.uniqueRows.length)) {
      root.hidden = true;
      root.open = false;
      selectedAge = lastTarget = undefined;
      limit = PAGE_SIZE;
      list.replaceChildren();
      rowMarkup = "";
      return;
    }
    const { buckets, intervals, currentResultIds, context, target } = view;
    const { t, formatNumber } = context;
    root.hidden = false;
    const pending = context.densityStatus === "pending";
    body.hidden = pending;
    root.setAttribute("aria-busy", String(pending));
    if (pending) {
      setText(range, "");
      setText(count, t("densityIntervalPending"));
      return;
    }
    if (lastTarget !== target) {
      lastTarget = target;
      selectedAge = undefined;
      limit = PAGE_SIZE;
    }
    const index = densityIntervalIndex(selectedAge ?? target, intervals);
    const bucket = buckets[index];
    setText(range, intervalRange(intervals[index], context));
    setText(count, densityMatchSummary(bucket, currentResultIds, context));
    if (!root.open) return;

    const available = buckets.flatMap((entry, i) => i === index || entry.uniqueRows.length ? [i] : []);
    const options = available.map(i =>
      `<option value="${i}">${h(intervalRange(intervals[i], context))}</option>`).join("");
    if (optionMarkup !== options) picker.innerHTML = optionMarkup = options;
    picker.value = String(index);
    pickerLabel.hidden = available.length === 1;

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
  return { update };
}

function intervalRange(interval: DensityInterval, context: TargetControlContext): string {
  return `${formatDensityCalendar(interval.older, context)} – ${formatDensityCalendar(interval.younger, context)}`;
}

function setText(element: HTMLElement, text: string): void {
  if (element.textContent !== text) element.textContent = text;
}
