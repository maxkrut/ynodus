import { annotateTime, annotateProfile, annotateCountry, annotateOverview } from "./worker/ancient-evidence";
import { buildIndex, summarizeIndex } from "./worker/index-builder";
import {
  collectTimeMatchResults,
  resetSliceAnalysisCaches,
  signatureOptionsForQuery,
} from "./worker/slice-analysis";
import { createLatestOnlyScheduler } from "./worker/latest-only";
import { collectIntervalDensity } from "./worker/slice-analysis/density";
import { countryEvidenceForBranch, countryOverviewForCountry, subcladeProfileForClade } from "./worker/evidence-profile";
import type {
  HrasIndex,
  TreeIndex,
  WorkerRequest,
  WorkerResponse,
} from "./worker/types";

let index: TreeIndex | null = null;
let activeLoad: { id: number; controller: AbortController } | undefined;
const analyzeScheduler = createLatestOnlyScheduler<Extract<WorkerRequest, { type: "analyze" }>>(
  handleAnalyze,
);
const densityScheduler = createLatestOnlyScheduler<Extract<WorkerRequest, { type: "density" }>>(message => {
  try {
    const result = collectIntervalDensity(ensureIndex(), message.selectedCountries, message.presenceMode,
      message.minSamples, null, message.intervals);
    post({ id: message.id, type: "density", ...result });
  } catch (error) { postError(message.id, error); }
});

self.addEventListener("message", ({ data }: MessageEvent<WorkerRequest>) => {
  if (data.type === "cancelLoad") {
    if (activeLoad?.id === data.loadId) {
      activeLoad.controller.abort();
      activeLoad = undefined;
    }
    return;
  }
  if (data.type === "load") {
    void loadIndex(data);
    return;
  }
  if (data.type === "analyze") {
    analyzeScheduler.enqueue(data);
    return;
  }
  if (data.type === "density") { densityScheduler.enqueue(data); return; }
  handleResearch(data);
});

function handleAnalyze(message: Extract<WorkerRequest, { type: "analyze" }>): void {
  try {
    const value = ensureIndex();
    const result = collectTimeMatchResults(value, {
      target: message.target,
      selectedCountries: message.selectedCountries,
      presenceMode: message.presenceMode,
      maxDeltaYbp: message.maxDeltaYbp,
      minSamples: message.minSamples,
      anchorId: message.anchorId,
      scopeAllCountries: message.scopeAllCountries,
      knownDensityKey: message.knownDensityKey,
      densityIntervals: message.densityIntervals,
      includeCrossing: message.includeCrossing,
    });
    annotateTime(value, result);
    post({
      id: message.id,
      type: "analyze",
      result,
    });
  } catch (error) {
    postError(message.id, error);
  }
}

async function loadIndex(message: Extract<WorkerRequest, { type: "load" }>): Promise<void> {
  activeLoad?.controller.abort();
  const load = { id: message.id, controller: new AbortController() };
  activeLoad = load;
  try {
    const data = await fetchJson<HrasIndex>(message.url, load.controller.signal);
    if (activeLoad !== load) return;
    index = buildIndex(data, message.sampleScope);
    resetSliceAnalysisCaches();
    post({ id: message.id, type: "load", index: summarizeIndex(index) });
  } catch (error) {
    if (activeLoad === load) postError(message.id, error);
  } finally {
    if (activeLoad === load) activeLoad = undefined;
  }
}

function handleResearch(message: Exclude<WorkerRequest, { type: "load" | "cancelLoad" | "analyze" | "density" }>): void {
  try {
    const value = ensureIndex();

    if (message.type === "signatureOptions") {
      post({
        id: message.id,
        type: "signatureOptions",
        options: signatureOptionsForQuery(value, message.query),
      });
      return;
    }

    if (message.type === "subcladeProfile") {
      post({
        id: message.id,
        type: "subcladeProfile",
        profile: annotateProfile(value, subcladeProfileForClade(value, message.clade, message.countries)),
      });
      return;
    }

    if (message.type === "countryEvidence") {
      post({
        id: message.id,
        type: "countryEvidence",
        evidence: annotateCountry(value, countryEvidenceForBranch(value, message.country, message.anchorId)),
        profile: annotateProfile(value, subcladeProfileForClade(value, message.anchorId)),
      });
      return;
    }

    if (message.type === "countryOverview") {
      post({
        id: message.id,
        type: "countryOverview",
        overview: annotateOverview(value, countryOverviewForCountry(value, message.country, message.countries)),
      });
      return;
    }

  } catch (error) {
    postError(message.id, error);
  }
}

async function fetchJson<T>(url: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(url, { cache: "no-cache", signal });
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
  const payload = await response.text();
  try {
    return JSON.parse(payload) as T;
  } catch (error) {
    const received = payload.trimStart().startsWith("<")
      ? "HTML"
      : response.headers.get("content-type") ?? "an unknown response type";
    throw new Error(
      `Runtime dataset request returned ${received} instead of JSON: ${response.url || url}`,
      { cause: error },
    );
  }
}

function ensureIndex(): TreeIndex {
  if (!index) throw new Error("Index is not loaded.");
  return index;
}

function postError(id: number, error: unknown): void {
  post({
    id,
    type: "error",
    message: error instanceof Error ? error.message : String(error),
  });
}

function post(message: WorkerResponse): void {
  self.postMessage(message);
}

export {};
