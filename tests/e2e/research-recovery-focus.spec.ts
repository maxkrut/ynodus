import { expect, test } from "@playwright/test";
import { branchCountriesFixture } from "../fixtures/branch-countries.mjs";
import { layoutFixture } from "../fixtures/layout.mjs";

const indexUrl = "**/data/hras-index.json";
const branch = "view=country&country=RUS&clade=R-SYN-ROOT&scope=POL,RUS&countries=RUS";
const overview = "view=country-overview&country=RUS&scope=POL,RUS&countries=RUS";
const indexFailed = (locale: string) => locale === "ru"
  ? "Не удалось загрузить набор данных yNodus."
  : "The yNodus dataset could not be loaded.";

for (const { width, locale } of [{ width: 390, locale: "ru" }, { width: 1440, locale: "en" }]) {
  const url = (query: string) => `/?lang=${locale}&${query}`;
  test(`comparison bulk actions keep keyboard focus (${locale}, ${width})`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.route(indexUrl, route => route.fulfill({ json: branchCountriesFixture() }));
    const opener = page.locator(".country-comparison-open");
    await page.goto(url(overview.replace("scope=POL,RUS&", "")));
    await opener.press("Enter");
    const dialog = page.locator("[data-comparison-dialog][open]");
    const selected = dialog.locator("[data-country-code]:checked");
    const selectAll = dialog.locator('[data-country-action="all"]');
    const clear = dialog.locator('[data-country-action="none"]');
    await selectAll.press("Enter");
    await expect(selected).toHaveCount(3);
    await expect(selectAll).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(clear).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(selected).toHaveCount(1);
    await expect(clear).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(opener).toBeFocused();
  });

  test(`applying branch countries returns focus across both render paths (${locale}, ${width})`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.route(indexUrl, route => route.fulfill({ json: branchCountriesFixture() }));
    await page.goto(url(branch));
    const drawer = page.locator(".branch-country-filter-drawer");
    const summary = drawer.locator(":scope > summary");
    const total = page.locator('[data-tree-node="R-SYN-ROOT"] [data-branch-tree-selected]');
    const polish = drawer.locator('[data-branch-country-choice="POL"]');
    const russian = drawer.locator('[data-branch-country-choice="RUS"]');
    const apply = drawer.locator("[data-branch-country-apply]");
    const back = page.locator("#country-evidence-workspace [data-research-back]");
    await expect(total).toHaveText("15");
    const origin = await back.innerText();
    await summary.press("Enter");
    await polish.press("Space");
    await apply.press("Enter");
    await expect(total).toHaveText("7");
    await expect(summary).toBeFocused();
    await summary.press("Enter");
    await polish.press("Space");
    await russian.press("Space");
    await apply.press("Enter");
    await expect(total).toHaveText("8");
    await expect(summary).toBeFocused();
    await expect(back).toHaveText(origin);
    const params = new URL(page.url()).searchParams;
    expect(params.get("scope")).toBe("POL");
    expect(params.get("country")).toBe("POL");
    expect(params.get("countries")).toBe("RUS");
  });

  for (const [view, query, section] of [
    ["country", branch, "#country-evidence-workspace"],
    ["country-overview", overview, "#country-overview-workspace"],
  ]) {
    test(`direct ${view} link distinguishes index failure from empty evidence (${locale}, ${width})`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height: 900 });
      let failed = true;
      await page.route(indexUrl, route => failed ? route.fulfill({ status: 503 }) : route.fulfill({ json: branchCountriesFixture() }));
      await page.goto(url(query));
      const workspace = page.locator(section);
      const status = workspace.getByRole("alert");
      const retry = status.locator("[data-retry-load]");
      await expect(status.locator(".empty-title")).toHaveText(indexFailed(locale));
      await expect(workspace.locator(".research-empty-panel")).toHaveCount(0);
      await expect(retry).toBeVisible();
      if (width === 390) expect((await retry.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await workspace.screenshot({ path: testInfo.outputPath("index-failure.png") });

      const historyLength = await page.evaluate(() => history.length);
      failed = false;
      await retry.press("Enter");
      await expect(status).toHaveCount(0);
      const total = view === "country"
        ? workspace.locator('[data-tree-node="R-SYN-ROOT"] [data-branch-tree-selected]')
        : workspace.locator(".country-overview-total > strong");
      await expect(total).toHaveText("15");
      const params = new URL(page.url()).searchParams;
      expect(params.get("scope")).toBe("POL,RUS");
      expect(params.get("country")).toBe("RUS");
      expect(params.get("countries")).toBe("RUS");
      expect(params.get("view")).toBe(view);
      expect(await page.evaluate(() => history.length)).toBe(historyLength);
    });
  }

  test(`profile search retries in place and resumes its submitted draft (${locale}, ${width})`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    let unblock = () => {};
    const beforeFailure = new Promise<void>(resolve => { unblock = resolve; });
    let attempts = 0;
    await page.route(indexUrl, async route => {
      if (++attempts === 1) {
        await beforeFailure;
        await route.fulfill({ status: 503 });
      } else {
        await route.fulfill({ json: layoutFixture() });
      }
    });
    await page.goto(url("view=profile&countries=RUS"), { waitUntil: "domcontentloaded" });
    const input = page.locator("#profile-clade-search");
    await input.fill("R-SYN-100");
    await input.press("Enter");
    await expect(page.locator("#profile-lookup-status")).toHaveText(locale === "ru"
      ? /загружается/i : /loading/i);
    unblock();
    const workspace = page.locator("#profile-workspace");
    const status = workspace.getByRole("alert");
    await expect(status.locator(".empty-title")).toHaveText(indexFailed(locale));
    await expect(input).toHaveValue("R-SYN-100");
    await workspace.screenshot({ path: testInfo.outputPath("index-failure.png") });
    await status.locator("[data-retry-load]").press("Enter");
    await expect(workspace.locator(".profile-compact-header h3")).toHaveText("R-SYN-100");
    await expect(status).toHaveCount(0);
    await expect(input).toHaveValue("R-SYN-100");
    expect(attempts).toBe(2);
    expect(new URL(page.url()).searchParams.get("countries")).toBe("RUS");
  });
}

test("the same index status follows the active workspace and locale during an outage", async ({ page }) => {
  await page.route(indexUrl, route => route.fulfill({ status: 503 }));
  await page.goto(`/?lang=en&${overview}`);
  const status = page.locator("#empty-state");
  await expect(page.locator("#country-overview-workspace").getByRole("alert")).toHaveText(/dataset could not be loaded/i);
  await page.locator('[data-research-view="time"]').click();
  await expect(page.locator("#time-workspace > #empty-state + .query-zone")).toBeVisible();
  await page.locator("#locale-switcher").selectOption("ru");
  await expect(status.locator(".empty-title")).toHaveText(indexFailed("ru"));
  await page.goBack();
  const countryStatus = page.locator("#country-overview-workspace").getByRole("alert");
  await expect(countryStatus.locator(".empty-title")).toHaveText(indexFailed("ru"));
  await countryStatus.locator("[data-retry-load]").press("Enter");
  await expect(countryStatus.locator(".empty-title")).toHaveText(indexFailed("ru"));
  await expect(page.locator("[data-retry-load]")).toBeEnabled();
});

test("the linked profile keeps a pending ambiguous lookup and its choices", async ({ page }) => {
  let release = () => {};
  const pendingIndex = new Promise<void>(resolve => { release = resolve; });
  await page.route(indexUrl, async route => {
    await pendingIndex;
    await route.fulfill({ json: layoutFixture() });
  });
  await page.goto("/?lang=en&view=profile&clade=R-SYN-ROOT&countries=RUS", { waitUntil: "domcontentloaded" });
  const input = page.locator("#profile-clade-search");
  await input.fill("R-SYN-10");
  await input.press("Enter");
  await expect(page.locator("#profile-lookup-status")).toContainText(/loading/i);
  release();
  await expect(page.locator(".profile-compact-header h3")).toHaveText("R-SYN-ROOT");
  await expect(input).toHaveValue("R-SYN-10");
  const choices = page.locator("[data-profile-option]");
  await expect.poll(() => choices.count()).toBeGreaterThan(1);
  await choices.filter({ hasText: /^R-SYN-100$/ }).click();
  await expect(page.locator(".profile-compact-header h3")).toHaveText("R-SYN-100");
});

test("scrolling a research matrix coalesces history saves and survives immediate reload", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.addInitScript(() => {
    const replace = history.replaceState.bind(history);
    let writes = 0;
    history.replaceState = (...args) => { writes++; replace(...args); };
    Object.defineProperty(window, "auditHistoryWrites", { get: () => writes });
  });
  await page.route(indexUrl, route => route.fulfill({ json: layoutFixture() }));
  await page.goto("/?lang=ru&view=profile&clade=R-SYN-100&countries=RUS");
  const matrix = page.locator("#profile-content .tree-sheet-scroll");
  await expect(matrix).toBeVisible();
  const { writes, scrollLeft } = await matrix.evaluate(node => {
    const before = Reflect.get(window, "auditHistoryWrites");
    const max = node.scrollWidth - node.clientWidth;
    for (let step = 1; step <= 20; step++) {
      node.scrollLeft = max * step / 25;
      node.dispatchEvent(new Event("scroll"));
    }
    return { writes: Reflect.get(window, "auditHistoryWrites") - before, scrollLeft: node.scrollLeft };
  });
  expect(writes).toBe(0);
  expect(scrollLeft).toBeGreaterThan(40);
  await page.reload();
  await expect(matrix).toBeVisible();
  await expect.poll(async () => Math.abs(await matrix.evaluate(node => node.scrollLeft) - scrollLeft)).toBeLessThanOrEqual(1);
});
