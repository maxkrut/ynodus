import { expect, test } from "@playwright/test";
import { compact } from "../../scripts/semantic-audit/fixtures.mjs";

function intervalFixture() {
  const parents = [-1, 0, 0, 1, -1];
  const dates = [5100, 5000, 5000, 4995, 5300];
  const ids = ["R-SYN-PARENT", "R-SYN-HIT-A", "R-SYN-HIT-B", "R-SYN-EDGE", "R-SYN-OTHER-INTERVAL"];
  const samples = [[0, 0, 50], [1, 0, 1], [2, 0, 2], [3, 0, 1], [4, 0, 5]];
  for (let index = 0; index < 52; index += 1) {
    samples.push([ids.length, 0, 10]);
    parents.push(-1);
    dates.push(5075);
    ids.push(`R-SYN-CONTEXT-${String(index).padStart(2, "0")}`);
  }
  const data = compact(parents, dates, samples);
  data.countryCodes = ["RUS", "POL", "FRA"];
  data.nodeIds = ids;
  data.projectIds = ["R"];
  return data;
}

for (const { locale, width } of [{ locale: "ru", width: 1440 }, { locale: "en", width: 390 }]) {
  test.describe(`interval composition at ${width}px in ${locale}`, () => {
    test.use({ viewport: { width, height: 940 }, hasTouch: width === 390, isMobile: width === 390 });

    test("distinguishes mixed membership, reveals all estimates and jumps to an exact date", async ({ page }) => {
      await page.addInitScript(() => {
        localStorage.setItem("ynodus-density-settings-v2", JSON.stringify({
          step: 300, anchor: "target", sync: false, unit: "subclades", measure: "per1000",
        }));
        const original = Worker.prototype.postMessage;
        let paused = false;
        let deliver: (() => void) | undefined;
        window.addEventListener("hold-interval-analysis", () => { paused = true; });
        window.addEventListener("release-interval-analysis", () => {
          paused = false;
          deliver?.();
          deliver = undefined;
        });
        Worker.prototype.postMessage = function(message, ...rest: unknown[]) {
          const send = () => Reflect.apply(original, this, [message, ...rest]);
          if (paused && message.type === "analyze") deliver = send;
          else send();
        };
      });
      await page.route("**/data/hras-index.json", route => route.fulfill({ json: intervalFixture() }));
      await page.goto(`/?lang=${locale}&countries=RUS&presence=all&target=5000&window=5&min=0`);

      const grid = page.locator("#target-density");
      const mixed = grid.locator("button[data-density-count='56']");
      const details = page.locator("#density-interval-details");
      const summary = details.locator("summary");
      const matches = details.locator("#density-interval-count");
      const composition = details.locator("[data-density-subclade]");
      const picker = page.locator("#density-interval-picker");
      await expect(mixed).toHaveClass(/has-current-results/);
      const outsideShare = () => mixed.locator(".density-macro-stack i").evaluate((element: HTMLElement) =>
        parseFloat(element.style.getPropertyValue("--density-outside")));
      expect(await outsideShare()).toBeCloseTo(53 / 56 * 100, 6);
      await expect(matches).toContainText(locale === "ru" ? "3 из 56" : "3 of 56");
      await expect(picker).toBeVisible();
      await expect(details.locator("#density-interval-rate")).toBeVisible();
      await expect(page.locator("#density-interval-search")).toHaveAttribute("data-density-date", (await mixed.getAttribute("data-target-ybp"))!);
      if (width === 390) {
        expect((await picker.boundingBox())!.height).toBeGreaterThanOrEqual(44);
        expect((await page.locator("#density-interval-younger").boundingBox())!.width).toBeGreaterThanOrEqual(44);
      }
      await expect(page.locator("#result-count")).toHaveText("2");
      await expect(page.locator("#result-subclades-in-window")).toContainText("3");
      if (width === 390) await summary.tap();
      else {
        await summary.focus();
        await summary.press("Enter");
      }
      await expect(composition).toHaveCount(50);
      await expect(details.locator(".density-sample-note")).toBeVisible();
      await expect(composition.nth(0)).toHaveAttribute("data-density-subclade", "R-SYN-HIT-A");
      await expect(composition.nth(2)).toHaveAttribute("data-density-subclade", "R-SYN-EDGE");
      await expect(composition.locator("[data-in-window='true']")).toHaveCount(3);
      await expect(composition.locator("[data-in-window='false']")).toHaveCount(47);
      const parentGroup = details.locator(".density-estimate-group").filter({
        has: page.locator("[data-density-subclade='R-SYN-PARENT']"),
      });
      const parentAction = parentGroup.locator("button[data-density-date='5100']");
      const geometry = await parentGroup.evaluate(group => {
        const date = group.querySelector(".density-estimate-date")!.getBoundingClientRect();
        const member = group.querySelector(".density-estimate")!.getBoundingClientRect();
        const action = group.querySelector("button")!.getBoundingClientRect();
        const center = (rect: DOMRect) => rect.y + rect.height / 2;
        return {
          actionDrift: Math.abs(center(date) - center(action)),
          memberDrift: Math.abs(center(date) - center(member)),
          stackedMember: member.top >= date.bottom,
        };
      });
      expect(geometry.actionDrift).toBeLessThan(1);
      expect(Math.abs((await parentAction.boundingBox())!.height -
        (await details.locator("#density-interval-more").boundingBox())!.height)).toBeLessThan(1);
      if (width === 390) expect(geometry.stackedMember).toBe(true);
      else expect(geometry.memberDrift).toBeLessThan(1);
      await details.locator("#density-interval-more").click();
      await expect(composition).toHaveCount(56);
      await expect(details.locator("#density-interval-more")).toBeHidden();
      await expect(summary).toBeFocused();
      await expect(page).toHaveURL(/target=5000/);

      const other = await grid.locator("button[data-target-ybp='5300']").getAttribute("data-density-index");
      await page.locator("#density-interval-older").click();
      await expect(picker).toHaveValue(other!);
      await expect(composition).toHaveCount(1);
      await expect(matches).toContainText(locale === "ru" ? "0 из 1" : "0 of 1");
      await expect(page).toHaveURL(/target=5000/);
      await picker.selectOption((await mixed.getAttribute("data-density-index"))!);

      await page.locator("#density-unit").selectOption("parents");
      await expect(matches).toContainText(locale === "ru" ? "2 из 55" : "2 of 55");
      expect(await outsideShare()).toBeCloseTo(53 / 55 * 100, 6);
      const windowField = page.locator("#max-delta-ybp");
      await page.evaluate(() => dispatchEvent(new Event("hold-interval-analysis")));
      await windowField.fill("4");
      await windowField.press("Tab");
      await expect(details).toHaveAttribute("aria-busy", "true");
      await expect(picker).toBeDisabled();
      await expect(page.locator("#density-interval-search")).toBeHidden();
      await expect(details.locator(".density-interval-body")).toBeHidden();
      await expect(page.locator("#result-subclades-in-window")).toBeHidden();
      await expect(grid).toHaveAttribute("inert", "");
      await page.evaluate(() => dispatchEvent(new Event("release-interval-analysis")));
      await expect(matches).toContainText(locale === "ru" ? "1 из 55" : "1 of 55");
      await expect(composition.locator("[data-in-window='true']")).toHaveCount(2);
      expect(await outsideShare()).toBeCloseTo(54 / 55 * 100, 6);

      const jump = details.locator("button[data-density-date='5100']");
      if (width === 390) await jump.tap();
      else await jump.press("Enter");
      await expect(page).toHaveURL(/target=5100/);
      await expect(page).toHaveURL(/window=4/);
      await expect(page).toHaveURL(/countries=RUS/);
      await expect(page.locator("#result-body")).toContainText("R-SYN-PARENT");
      await expect(summary).toBeFocused();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 1);
    });
  });
}
