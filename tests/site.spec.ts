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
