import { test, expect } from "@playwright/test";

test("home shows brand and COD cue", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("img", { name: "Wansi" }).first()).toBeVisible();
  await expect(page.getByText(/Cash on delivery/i).first()).toBeVisible();
});

test("browse PLP to PDP and add to cart", async ({ page }) => {
  await page.goto("/collections/ready-to-wear");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const firstProduct = page.locator("a[href^='/products/']").first();
  await firstProduct.click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const add = page.getByRole("button", { name: /Add to bag|Choose a size|Sold out/i });
  await expect(add).toBeVisible();
  if (await add.isEnabled()) {
    await add.click();
    await expect(page.getByRole("dialog", { name: "Shopping bag" })).toBeVisible({ timeout: 15000 });
  }
});

test("empty cart shows shop CTA", async ({ page }) => {
  await page.goto("/cart");
  await expect(page.getByRole("heading", { name: /cart/i }).or(page.getByText(/empty/i))).toBeVisible();
});

test("checkout page renders", async ({ page }) => {
  await page.goto("/checkout");
  await expect(page.getByRole("heading", { name: "Checkout" })).toBeVisible();
});

test("track order form and admin login render", async ({ page }) => {
  await page.goto("/track-order");
  await expect(page.getByRole("heading", { name: /Track your order/i })).toBeVisible();
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible({ timeout: 15000 });
});
