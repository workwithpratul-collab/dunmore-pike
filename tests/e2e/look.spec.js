import { expect, test } from "@playwright/test";

test.describe("first look", () => {
  test.setTimeout(90000);
  test("the words wait for the wiper, and time moves under a finger", async ({ page }) => {
    /** @type {string[]} */
    const wrong = [];
    page.on("pageerror", (e) => wrong.push(e.message));
    await page.goto("/first-look/");
    const has3d = await page.evaluate(() =>
      Boolean(document.createElement("canvas").getContext("webgl2")),
    );
    test.skip(!has3d, "no WebGL 2 on this machine: the still version is shown");
    const html = page.locator("html");
    await expect(html).not.toHaveClass(/is-read/);
    await expect(html).toHaveClass(/is-read/, { timeout: 45000 });
    await expect(page.locator(".low .ask")).toBeInViewport({ ratio: 1 });
    await page.evaluate(() => scrollTo(0, innerHeight * 1.8));
    await expect(html).toHaveClass(/is-two/, { timeout: 20000 });
    await expect(page.locator("[data-fact] strong")).toHaveText("Your light is green.");
    const box = await page.locator("[data-stage]").boundingBox();
    if (!box) throw new Error("no stage");
    const y = box.y + box.height * 0.5;
    for (let k = 0; k < 2; k++) {
      await page.mouse.move(box.x + 12, y);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width - 8, y, { steps: 12 });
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
