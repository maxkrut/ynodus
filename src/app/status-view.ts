import { escapeHtml } from "../shared/html";
import { byId } from "./dom";
import type { TextKey } from "./i18n";

type StatusContext = {
  t: (key: TextKey) => string;
};

export function renderLiveStatusState(
  analysisBusy: boolean,
  context: Pick<StatusContext, "t">,
  resultsReady = true,
): void {
  const liveStatus = byId<HTMLElement>("live-status");
  liveStatus.textContent = context.t(analysisBusy ? "liveUpdating" : resultsReady ? "liveStatus" : "liveIdle");
  liveStatus.dataset.busy = String(analysisBusy);
  for (const jump of document.querySelectorAll<HTMLButtonElement>("[data-jump-to-result]")) {
    jump.disabled = analysisBusy || !resultsReady;
  }
  if (analysisBusy || !resultsReady) {
    const summary = document.getElementById("query-result-summary");
    if (summary) summary.hidden = true;
    const crossingCount = document.getElementById("query-crossing-count");
    if (crossingCount) crossingCount.textContent = "";
  }
}

export function setEmptyMessage(message: string): void {
  byId("empty-state").innerHTML = `<div class="empty-title">${escapeHtml(message)}</div>`;
}

export function placeIndexStatus(workspace: HTMLElement, status: HTMLElement, failed: boolean): void {
  const anchor = workspace.querySelector?.(failed ? ".query-zone, .research-workspace-heading" : "#results, .research-workspace-heading");
  if (anchor && anchor.previousElementSibling !== status) anchor.before(status);
}
