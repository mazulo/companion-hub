import { expect, test } from "@playwright/test";

const GUIDE = "/#/g/example-demo.en/guide";

test("checked cards survive a reload", async ({ page }) => {
  await page.goto(GUIDE);
  const card = page.getByRole("checkbox", { name: 'Mark "Activate the first bench" as done' });
  await card.check();
  await expect(page.getByText("1/6 tasks (17%)").first()).toBeVisible();

  await page.waitForTimeout(400); // Writes are debounced.
  await page.reload();
  await expect(card).toBeChecked();
});

test("a card deep link opens that card", async ({ page }) => {
  await page.goto(`${GUIDE}?card=c-merchant-lantern`);
  const toggle = page.getByRole("button", { name: /Buy the merchant's lantern/ });
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByText("The merchant leaves once the elevator goes down.")).toBeVisible();
});

test("an area deep link opens its map", async ({ page }) => {
  await page.goto("/#/g/example-demo.en/atlas?area=sunken-gate");
  const map = page.getByRole("img", { name: "Map: Sunken Gate" });
  await expect(map).toBeVisible();
  expect(await map.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
});

test("the app and guides work offline after the first visit", async ({ page, context }) => {
  await page.goto("/");
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);

  await context.setOffline(true);
  await page.goto(GUIDE);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Crypt Echoes (Demo)" })).toBeVisible();
  await expect(page.getByRole("checkbox", { name: 'Mark "Get the Dash Cloak" as done' })).toBeVisible();
});
