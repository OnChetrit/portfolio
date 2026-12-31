import { test, expect } from "@playwright/test";

test("professional work, six projects, no filter, original CV", async ({
  page,
}) => {
  await page.goto("/portfolio/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "CHETRIT",
  );
  await expect(page.locator(".projects .project")).toHaveCount(6);
  await expect(
    page.getByRole("group", { name: "Filter projects" }),
  ).toHaveCount(0);
  for (const name of [
    "Wayfare",
    "Pantros",
    "Snippet Studio",
    "Looper",
    "VinylBox",
    "Kitchen Roulette",
  ])
    await expect(
      page.getByRole("heading", { name, exact: true }),
    ).toBeVisible();
  await expect(page.locator("#side-b")).toHaveCount(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  const response = await page.request.get("/portfolio/On-Chetrit-CV.pdf");
  expect(response.ok()).toBeTruthy();
  const pdf = await response.body();
  expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
  expect(pdf.length).toBe(102004);
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Resume", exact: true }).first().click();
  expect((await download).suggestedFilename()).toBe("On-Chetrit-CV.pdf");
});

test("featured selector and anchor remain reachable", async ({ page }) => {
  await page.goto("/portfolio/");
  const stage = page.locator(".stage");
  await expect(stage.getByText("Wayfare", { exact: true })).toBeVisible();
  await stage.getByRole("button", { name: "Next featured project" }).click();
  await expect(
    stage.getByText("Snippet Studio", { exact: true }),
  ).toBeVisible();
  await stage
    .getByRole("link", { name: "View Snippet Studio project" })
    .click();
  await expect(page.locator("#project-snippet-generator")).toBeInViewport();
  await expect(
    page
      .locator("#project-snippet-generator")
      .getByRole("link", { name: "Source code" }),
  ).toHaveAttribute("href", "https://github.com/OnChetrit/snippet-generator");
  await page.goto("/portfolio/#project-wayfare");
  await expect(page.locator("#project-wayfare")).toBeInViewport();
});

test("menu and contact actions on all viewport sizes", async ({ page }) => {
  await page.goto("/portfolio/");
  await page.getByRole("button", { name: "Open menu" }).click();
  const dialog = page.getByRole("dialog", { name: "NAVIGATION / INDEX" });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(page.getByRole("button", { name: "Open menu" })).toBeFocused();
  await page.getByRole("button", { name: "Open menu" }).click();
  await dialog.getByRole("link", { name: /Contact/ }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.locator("#contact")).toBeInViewport();
  await expect(
    page.getByRole("link", { name: "Email On Chetrit" }),
  ).toHaveAttribute("href", "mailto:onchetrit@gmail.com");
  await expect(
    page.getByRole("button", { name: "Copy email address" }),
  ).toBeVisible();
  await expect(
    page.locator("#contact").getByRole("link", { name: /LinkedIn/ }),
  ).toHaveAttribute("href", "https://www.linkedin.com/in/on-chetrit/");
});

test("real animated canvas, pause, smooth parallax and reveal", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/portfolio/");
  await expect(page.locator("html")).toHaveClass(/entrance-ready/);
  const canvas = page.locator(".stage canvas[data-renderer=canvas-2d]");
  await expect(canvas).toBeVisible();
  const pixels = () =>
    canvas.evaluate((el) => {
      const c = el as HTMLCanvasElement;
      const data = c.toDataURL();
      let hash = 0;
      for (let i = 0; i < data.length; i += 47)
        hash = (hash * 31 + data.charCodeAt(i)) | 0;
      return hash;
    });
  const before = await pixels();
  await expect.poll(pixels).not.toBe(before);
  await page.getByRole("button", { name: "Pause motion" }).click();
  await expect(
    page.getByRole("button", { name: "Resume motion" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Resume motion" }).click();
  await page.getByRole("link", { name: "Explore work" }).click();
  await expect(page.locator(".header-location")).toHaveText("01 / WORK");
  const heading = page.locator(".section-head");
  await expect(heading).toHaveAttribute("data-reveal-state", "shown");
  await expect(heading).toHaveCSS("opacity", "1");
  const card = page.locator(".project").first();
  await card.scrollIntoViewIfNeeded();
  await expect(card).toHaveAttribute("data-reveal-state", "shown");
  const visual = card.locator(".project-visual");
  const offset = () =>
    visual.evaluate((e) => e.style.getPropertyValue("--art-travel"));
  await expect.poll(offset).not.toBe("");
  const from = await offset();
  await page.evaluate(() => window.scrollBy({ top: 160, behavior: "instant" }));
  await expect.poll(offset).not.toBe(from);
  await visual.hover({ position: { x: 160, y: 180 } });
  await expect
    .poll(() => visual.evaluate((e) => e.style.getPropertyValue("--card-ry")))
    .not.toBe("");
  await expect
    .poll(() =>
      page
        .locator(".page-progress-fill")
        .evaluate((e) =>
          parseFloat(e.style.getPropertyValue("--reading-progress")),
        ),
    )
    .toBeGreaterThan(0);
});

test("reduced motion shows all work with pause control disabled", async ({
  page,
}) => {
  await page.goto("/portfolio/");
  await expect(page.locator("html")).not.toHaveClass(/motion-ready/);
  await expect(page.locator("[data-reveal-state=pending]")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Pause motion" }),
  ).toBeDisabled();
});

test("mobile live canvas, manual selector and footer", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "mobile");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/portfolio/");
  await expect(
    page.locator(".stage canvas[data-renderer=canvas-2d]"),
  ).toBeVisible();
  await page.getByRole("button", { name: "Next featured project" }).tap();
  await expect(page.locator(".stage-project strong")).toHaveText(
    "Snippet Studio",
  );
  await expect(
    page.locator("#contact canvas[data-renderer=canvas-2d]"),
  ).toBeAttached();
});
