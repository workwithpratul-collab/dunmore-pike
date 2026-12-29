import { expect, test } from "@playwright/test";

test.describe("first look", () => {
  test.skip(
    ({ viewport }) => (viewport?.width ?? 0) > (viewport?.height ?? 0),
    "the desktop films are still rendering",
  );
  test.setTimeout(90000);
  test("the office, the case file and the crash all answer", async ({ page }) => {
    /** @type {string[]} */
    const wrong = [];
    page.on("pageerror", (e) => wrong.push(e.message));
    await page.goto("/first-look/");
    const html = page.locator("html");
    await expect(html).toHaveClass(/is-ready/, { timeout: 20000 });
    await expect(page.locator(".words .ask")).toBeInViewport({ ratio: 1 });
    await page.locator("[data-open]").click();
    await expect(html).toHaveClass(/is-case/, { timeout: 30000 });
    for (const name of ["Photos", "Crash report", "Hospital bill"]) {
      await page.getByRole("button", { name, exact: true }).click();
      // The test robot scrolls on its own while buttons still move. A finger does not.
      await page.evaluate(() => scrollTo(0, 0));
      await expect(page.locator("[data-img]")).toBeInViewport({ ratio: 0.99 });
    }
    await page.getByRole("button", { name: "Close the file" }).click();
    await expect(page.locator("h1")).toBeVisible();

    const crash = page.locator("[data-crash]");
    await crash.scrollIntoViewIfNeeded();
    await crash.evaluate((n) => n.scrollIntoView());
    const box = await crash.boundingBox();
    if (!box) throw new Error("no street");
    const y = box.y + box.height * 0.55;
    for (let k = 0; k < 3; k++) {
      await page.mouse.move(box.x + 14, y);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width - 10, y, { steps: 12 });
      await page.mouse.up();
    }
    await expect(page.locator("[data-count]")).toHaveText("0.0", { timeout: 20000 });
    await expect(page.locator(".then")).toBeVisible();
    expect(wrong).toEqual([]);
  });
  test("nothing runs off the side", async ({ page }) => {
    await page.goto("/first-look/");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBeLessThanOrEqual(0);
  });
});
