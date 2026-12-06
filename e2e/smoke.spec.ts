import { expect, test } from "@playwright/test";

const GUIDE = "/#/g/example-demo.en/guide";

test("checked cards survive a reload", async ({ page }) => {
  await page.goto(GUIDE);
  await page.getByRole("button", { name: "Starting fresh" }).click();

  const card = page.getByRole("checkbox", { name: 'Mark "Activate the first bench" as done' });
  await card.check();
  await expect(page.getByText("1/6 tasks (17%)").first()).toBeVisible();

  await page.waitForTimeout(400); // Writes are debounced.
  await page.reload();
  await expect(card).toBeChecked();
  await expect(page.getByRole("button", { name: "Starting fresh" })).toHaveCount(0);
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

test("clean profile picks a checkpoint, reviews missables, and checks the right cards", async ({ page }) => {
  await page.goto(GUIDE);
  await page.getByRole("button", { name: "Already playing" }).click();
  await page.getByRole("button", { name: /Bought the lantern/ }).click();

  await expect(page.getByText("This marks 2 cards as done.")).toBeVisible();
  await page.getByRole("button", { name: "Missed", exact: true }).click();
  await expect(page.getByText("This marks 3 cards as done.")).toBeVisible();
  await page.getByRole("button", { name: "Done or missed" }).click();

  await expect(page.getByText("3/6 tasks (50%)").first()).toBeVisible();
  await expect(page.getByRole("checkbox", { name: 'Mark "Activate the first bench" as done' })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: 'Mark "Get the Dash Cloak" as done' })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: 'Mark "Buy the merchant\'s lantern" as done' })).toBeChecked();
  await expect(page.getByRole("button", { name: /Continue here/ })).toBeVisible();
});

test("pasting a resume code in Sync applies the checkpoint and leaves unsure missables open", async ({ page }) => {
  await page.goto(GUIDE);
  await page.getByRole("button", { name: "Starting fresh" }).click();

  await page.getByRole("button", { name: "Sync JSON" }).click();
  await page.getByLabel("Paste resume code").fill("Here is your code: CH1_example-demo.en_cp-lantern");
  await page.getByRole("button", { name: "Use code" }).click();

  await expect(page.getByText("This marks 2 cards as done.")).toBeVisible();
  await page.getByRole("button", { name: "Done or missed" }).click();

  await expect(page.getByText("2/6 tasks (33%)").first()).toBeVisible();
  await expect(page.getByRole("checkbox", { name: 'Mark "Activate the first bench" as done' })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: 'Mark "Get the Dash Cloak" as done' })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: 'Mark "Buy the merchant\'s lantern" as done' })).not.toBeChecked();
});

test("an out-of-date resume link falls back to the checkpoint picker", async ({ page }) => {
  await page.goto(`${GUIDE}?resume=CH1_other-game.en_cp-old`);
  await expect(page.getByText(/This code is out of date/)).toBeVisible();
  await expect(page.getByRole("button", { name: /Got the Dash Cloak/ })).toBeVisible();
});

test("the app and guides work offline after the first visit", async ({ page, context }) => {
  await page.goto("/");
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);

  await context.setOffline(true);
  await page.goto(GUIDE);
  await page.reload();
  await page.getByRole("button", { name: "Starting fresh" }).click();
  await expect(page.getByRole("heading", { name: "Crypt Echoes (Demo)" })).toBeVisible();
  await expect(page.getByRole("checkbox", { name: 'Mark "Get the Dash Cloak" as done' })).toBeVisible();
});
