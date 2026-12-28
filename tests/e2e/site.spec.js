import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PAGES = ["", "cases/", "trucks/", "fees/", "next/", "people/", "check/", "es/", "desk/"];

/** @param {import("@playwright/test").Page} page @param {string} url */
async function visit(page, url) {
  await page.addInitScript(() => (sessionStorage.seen = "1"));
  await page.goto(`/${url}`);
}

for (const url of PAGES)
  test(`/${url} reads well, fits the screen and has no errors`, async ({ page }) => {
    /** @type {string[]} */
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await visit(page, url);
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(1600);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBeLessThanOrEqual(0);
    expect(await page.locator("h1").count()).toBe(1);
    await expect(page.getByText("Concept website", { exact: false }).last()).toBeAttached();
    // On the home page this label lies on a dark photo, which the checker cannot see in Safari.
    const axe = await new AxeBuilder({ page })
      .exclude(url ? "#none" : ".brand > span")
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      axe.violations.map(
        (v) =>
          `${v.id}: ${v.nodes.map((n) => `${n.target} ${n.any[0]?.message ?? ""}`).join(" | ")}`,
      ),
    ).toEqual([]);
    expect(errors).toEqual([]);
  });

test("morning comes once, nothing covers it, and the words wait for the light", async ({
  page,
  isMobile,
}) => {
  await page.goto("/");
  const h1 = page.locator("h1");
  if (!(await page.evaluate(() => document.documentElement.classList.contains("lit")))) {
    expect(Number(await h1.evaluate((n) => getComputedStyle(n).opacity))).toBeLessThan(0.2);
    if (isMobile) await expect(page.locator(".reach")).not.toHaveClass(/\bon\b/);
  }
  await expect(page.locator("html")).toHaveClass(/shown/, { timeout: 12000 });
  await expect(h1).toBeVisible();
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/shown/, { timeout: 1000 });
});

test("scrolling during the morning skips it", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => scrollTo(0, 200));
  await expect(page.locator("html")).toHaveClass(/shown/, { timeout: 1500 });
});

test("the table is put in order by scrolling, and each step can be picked", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "a phone has its own short film");
  await visit(page, "");
  await page.waitForTimeout(800);
  await page.evaluate(() => {
    const t = /** @type {HTMLElement} */ (document.querySelector("#table"));
    scrollTo(0, (t.offsetHeight - innerHeight) * 0.94);
  });
  await expect(page.locator(".table-line")).toContainText("one file");
  await page.locator(".table-tabs").getByRole("button", { name: "The offer" }).click();
  await expect(page.locator(".table-line")).toContainText("Do not sign it yet", { timeout: 6000 });
});

test("on a phone the film is one screen and moves by tapping", async ({ page, isMobile }) => {
  test.skip(!isMobile, "a wide screen scrolls the film");
  await visit(page, "");
  const order = page.locator("#order");
  await order.scrollIntoViewIfNeeded();
  await order.getByRole("button", { name: "The offer" }).click();
  await expect(order.getByRole("button", { name: "The offer" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(order.locator(".order-line")).toContainText("Do not sign");
  // It plays that part and stops there.
  const film = order.locator("video");
  const at = () =>
    film.evaluate((v) =>
      /** @type {HTMLVideoElement} */ (v).paused
        ? /** @type {HTMLVideoElement} */ (v).currentTime /
          /** @type {HTMLVideoElement} */ (v).duration
        : 0,
    );
  await expect.poll(at, { timeout: 8000 }).toBeGreaterThan(0.6);
  expect(await at()).toBeLessThan(0.75);
  const screens = await page.evaluate(() => document.documentElement.scrollHeight / innerHeight);
  expect(screens).toBeLessThan(11);
});

test("a tap on the phone film holds while the film is still loading", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "a wide screen scrolls the film");
  await page.route("**/sort-t.mp4", async (r) => {
    await new Promise((ok) => setTimeout(ok, 1500));
    await r.continue();
  });
  await visit(page, "");
  const order = page.locator("#order");
  await order.scrollIntoViewIfNeeded();
  const offer = order.getByRole("button", { name: "The offer" });
  await offer.click();
  await page.waitForTimeout(700);
  await expect(offer).toHaveAttribute("aria-pressed", "true");
  await page.waitForTimeout(2500);
  await expect(offer).toHaveAttribute("aria-pressed", "true");
});

test("each home section fits on one screen", async ({ page, isMobile }) => {
  if (!isMobile) await page.setViewportSize({ width: 1366, height: 650 });
  await visit(page, "");
  await page.waitForTimeout(900);
  for (const s of ["#closer", "#letter", "#hundred", "#ask"]) {
    const h = await page.locator(s).evaluate((n) => n.getBoundingClientRect().height / innerHeight);
    expect(h, s).toBeLessThan(1.16);
  }
});

test("a photo is chosen by name and by arrow key", async ({ page }) => {
  await visit(page, "");
  await page.locator("#closer").scrollIntoViewIfNeeded();
  await page.locator("#closer").getByRole("button", { name: "The bills" }).click();
  await expect(page.locator("#piece-bill")).toContainText("line by line");
  await page.keyboard.press("ArrowDown");
  await expect(
    page.locator("#closer").getByRole("button", { name: "Your pay slip" }),
  ).toBeFocused();
  await expect(
    page.locator("#closer").getByRole("button", { name: "Your pay slip" }),
  ).toHaveAttribute("aria-expanded", "true");
});

test("the letter opens a line at a time", async ({ page }) => {
  await visit(page, "");
  await page.locator("#letter").scrollIntoViewIfNeeded();
  const days = page.getByRole("button", { name: "Ten (10) days" });
  await days.click();
  await expect(days).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator('.letter-marks [data-mark="days"]')).toHaveClass(/on/);
});

test("the records slider empties the truck's file", async ({ page }) => {
  await visit(page, "trucks/");
  const days = page.getByRole("slider");
  await days.focus();
  await page.keyboard.press("End");
  await expect(page.locator(".fade-say")).toHaveText("Only the report is left.");
  await page.keyboard.press("Home");
  await expect(page.locator(".fade-say")).toContainText("Everything is still there");
});

test("five answers reach the desk, in the right place, and can be moved along", async ({
  page,
}) => {
  await visit(page, "check/#truck");
  await expect(page.getByRole("heading", { name: "When was it?" })).toBeFocused();
  await page.locator(".pick", { hasText: "This week" }).click();
  await page.locator(".pick", { hasText: "something hurts" }).click();
  await page.locator(".pick", { hasText: "offer or a form" }).click();
  await page.getByRole("button", { name: "Ask them to call me" }).click();
  await expect(page.getByLabel("Your name")).toBeFocused();
  await expect(page.getByText("It needs ten digits")).toBeVisible();
  await page.getByLabel("Your name").fill("Test Person");
  await page.getByLabel("Phone number").fill("210 555 0199");
  // Going back keeps what was typed.
  await page.getByRole("button", { name: "Back" }).click();
  await page.getByRole("button", { name: "Carry on" }).click();
  await expect(page.getByLabel("Your name")).toHaveValue("Test Person");
  await page.getByRole("button", { name: "Ask them to call me" }).click();
  await expect(page.getByRole("heading", { name: "Thank you, Test. We have it." })).toBeFocused();
  await expect(page.locator(".today")).toContainText("See a doctor today");
  await page.getByRole("link", { name: "See it arrive at the office" }).click();
  const file = page.locator(".desk-file");
  await expect(file.getByRole("heading", { name: "Test Person" })).toBeVisible();
  await expect(file.locator(".whys")).toContainText("Has an offer in hand");
  await expect(file.getByRole("button", { name: "Signed" })).toBeDisabled();
  await file.getByLabel(/Conflict check done/).check();
  await file.getByRole("button", { name: "Signed" }).click();
  await expect(page.locator('[data-list="rest"]')).toContainText("Test Person");
});

test("the questions can be answered by keyboard alone", async ({ page }) => {
  await visit(page, "check/");
  await page.getByRole("radio", { name: /Car crash/ }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("heading", { name: "What happened?" })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "When was it?" })).toBeFocused();
});

test("the top bar never runs off the screen", async ({ page, isMobile }) => {
  test.skip(isMobile, "a phone has one width");
  await visit(page, "cases/");
  for (const width of [820, 1024, 1180, 1240, 1280, 1300, 1366, 1440]) {
    await page.setViewportSize({ width, height: 760 });
    const right = await page.evaluate(() =>
      Math.max(
        ...[...document.querySelectorAll(".top a, .top button")]
          .filter((n) => /** @type {HTMLElement} */ (n).offsetWidth)
          .map((n) => n.getBoundingClientRect().right),
      ),
    );
    expect(right, String(width)).toBeLessThan(width - 15);
  }
});

test("the steps open one at a time and fit one screen", async ({ page }) => {
  await visit(page, "next/");
  const path = page.locator("#path");
  const h = await path.evaluate((n) => n.getBoundingClientRect().bottom / innerHeight);
  expect(h).toBeLessThan(1.01);
  const next = path.getByRole("button", { name: "Next step" });
  for (let i = 0; i < 5; i++) await next.click();
  await expect(next).toBeHidden();
  await expect(path.getByRole("button", { name: "Paid, or to court" })).toHaveAttribute(
    "aria-expanded",
    "true",
  );
  await path.getByRole("button", { name: "You heal, we collect" }).click();
  await expect(path).toContainText("with your doctor");
  await expect(path.locator("[aria-expanded=true]")).toHaveCount(1);
});

test("pages know whether they are later or earlier in the menu", async ({ page }) => {
  await visit(page, "trucks/");
  const turn = () => page.evaluate(() => document.documentElement.dataset.turn);
  await page.goto("/next/");
  await expect.poll(turn).toBe("on");
  await page.goto("/cases/");
  await expect.poll(turn).toBe("back");
  await page.goto("/people/");
  await expect.poll(turn).toBe("on");
  await page.goBack();
  await expect.poll(turn).toBe("back");
});

test("a worry is answered by the right person", async ({ page }) => {
  await visit(page, "people/");
  await page.getByRole("button", { name: "I got a letter with an offer" }).click();
  await expect(page.locator(".crew-note")).toContainText("do not sign it");
  await expect(page.locator('[data-who="attorney"].on')).toHaveCount(1);
  await expect(page.locator(".people .on")).toHaveCount(1);
});

test("the menu opens, holds focus and closes with Escape", async ({ page, isMobile }) => {
  test.skip(!isMobile, "links are visible on a wide screen");
  await visit(page, "people/");
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(page.getByRole("dialog", { name: "Menu" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Open menu" })).toBeFocused();
});

test("everything is still there with motion turned off", async ({ browser }) => {
  const page = await (await browser.newContext({ reducedMotion: "reduce" })).newPage();
  await page.goto("/");
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.locator(".bills i").first()).toHaveCSS("opacity", "1");
  await page.goto("/next/");
  await expect(page.locator(".path-list > li")).toHaveCount(6);
});
