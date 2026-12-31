import { test, expect } from "@playwright/test";
test("public portfolio displays the professional work and resume", async ({
  page,
}) => {
  await page.goto("/portfolio/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "CHETRIT",
  );
  await expect(page.locator(".project")).toHaveCount(6);
  await expect(page.getByText("Pantros", { exact: true })).toBeVisible();
  await expect(
    page.getByText("Kitchen Roulette", { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "VinylBox" })).toBeVisible();
  await expect(page.locator("#side-b")).toHaveCount(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});
test("featured selector and source links", async ({ page }) => {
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
});
test("project filters and resume URL", async ({ page }) => {
  await page.goto("/portfolio/");
  await page.getByRole("button", { name: "Mobile" }).click();
  await expect(page.locator(".project")).toHaveCount(2);
  await page.getByRole("button", { name: "Web" }).click();
  await expect(page.locator(".project")).toHaveCount(4);
  await page.getByRole("button", { name: "All" }).click();
  await expect(page.locator(".project")).toHaveCount(6);
  const response = await page.request.get("/portfolio/On-Chetrit-CV.pdf");
  expect(response.ok()).toBeTruthy();
  expect((await response.body()).subarray(0, 5).toString()).toBe("%PDF-");
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Resume", exact: true }).first().click();
  expect((await download).suggestedFilename()).toBe("On-Chetrit-CV.pdf");
});
test("mobile menu navigates without hiding project content", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "mobile");
  await page.goto("/portfolio/");
  await page.getByRole("button", { name: "Open menu" }).click();
  await page
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: /Work/ })
    .click();
  await expect(page.locator("#work")).toBeInViewport();
  await expect(page.getByRole("button", { name: "Open menu" })).toBeVisible();
});

test("motion enabled: entrance, scroll reveal, parallax and opening menu", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "desktop");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/portfolio/");
  await expect(page.locator("html")).toHaveClass(/entrance-ready/);
  await expect(page.locator(".hero-line > span").first()).toHaveCSS(
    "animation-name",
    "title-in",
  );
  const card = page.locator(".project").first();
  await expect(card).toHaveAttribute("data-reveal-state", "pending");
  await page.getByRole("button", { name: "Open menu" }).click();
  const dialog = page.getByRole("dialog", { name: "NAVIGATION / INDEX" });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(".menu-shell")).toHaveCSS(
    "animation-name",
    "menu-open",
  );
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(page.getByRole("button", { name: "Open menu" })).toBeFocused();
  await page.getByRole("button", { name: "Open menu" }).click();
  await dialog.getByRole("link", { name: /Work/ }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page).toHaveURL(/#work$/);
  await expect(page.locator(".header-location")).toHaveText("02 / WORK");
  await expect(page.locator(".section-head")).toHaveAttribute(
    "data-reveal-state",
    "shown",
  );
  await expect(page.locator(".section-head")).toHaveCSS("opacity", "1");
  await expect(page.locator(".section-head h2")).toHaveCSS(
    "clip-path",
    "inset(-12% -10%)",
  );
  await card.scrollIntoViewIfNeeded();
  await expect(card).toHaveAttribute("data-reveal-state", "shown");
  await expect(card).toHaveCSS("opacity", "1");
  const visual = card.locator(".project-visual");
  await expect
    .poll(() =>
      visual.evaluate((e) => e.style.getPropertyValue("--art-travel")),
    )
    .not.toBe("");
  const before = await visual.evaluate((e) =>
    e.style.getPropertyValue("--art-travel"),
  );
  await page.evaluate(() => window.scrollBy({ top: 115, behavior: "instant" }));
  await expect
    .poll(() =>
      visual.evaluate((e) => e.style.getPropertyValue("--art-travel")),
    )
    .not.toBe(before);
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

test("reduced motion keeps all content visible and menu keyboard-accessible", async ({
  page,
}) => {
  await page.goto("/portfolio/");
  await expect(page.locator("html")).not.toHaveClass(/motion-ready/);
  await expect(page.locator(".hero-line > span").first()).toHaveCSS(
    "animation-name",
    "none",
  );
  await expect(page.locator("[data-reveal-state=pending]")).toHaveCount(0);
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(page.getByRole("button", { name: "Open menu" })).toBeFocused();
});

test("touch hint and project selector work without drag", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "mobile");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/portfolio/");
  await expect(page.getByText("USE THE ARROWS TO EXPLORE")).toBeVisible();
  await page.getByRole("button", { name: "Next featured project" }).tap();
  await expect(page.locator(".stage-project strong")).toHaveText(
    "Snippet Studio",
  );
});
