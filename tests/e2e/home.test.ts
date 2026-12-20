import { test, expect } from "@playwright/test";

test("la home segnaposto si carica", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/SchoolWeb/);
  await expect(page.getByRole("heading", { name: /SchoolWeb — in costruzione/i })).toBeVisible();
});
