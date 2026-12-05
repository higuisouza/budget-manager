import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type { Page } from "playwright";

import { WEB_URL, requireWeb } from "../support/env";
import { dayLastMonth, seedBasics, transaction } from "../support/fixtures";
import {
  apiForPage,
  closeApp,
  dialog,
  openApp,
  signUpThroughUi,
  todayInPage,
  type Session,
} from "../support/web";

let session: Session;
let page: Page;

beforeAll(async () => {
  await requireWeb();
  session = await openApp();
  page = session.page;
  await signUpThroughUi(page);

  const api = await apiForPage(page);
  const seed = await seedBasics(api);

  await api.transaction.create.mutate(
    transaction(seed.checking.id, {
      name: "Dentist visit",
      occurrenceDate: dayLastMonth(5, await todayInPage(page)),
      notes: "Cleaning",
    }),
  );

  await page.goto(`${WEB_URL}/dashboard`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Search" }).first().waitFor();
}, 60_000);

async function pressUntil(key: string, visible: () => Promise<boolean>) {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    await page.keyboard.press(key);
    await page.waitForTimeout(200);
    if (await visible()) return;
  }
}

afterAll(async () => {
  await closeApp(session);
}, 30_000);

describe("quick actions", () => {
  test("Ctrl+K finds a transaction outside the current month and opens it", async () => {
    await pressUntil("Control+k", async () => (await dialog(page).count()) > 0);
    const search = dialog(page);
    await search.getByLabel("Search by description or note").fill("clean");
    await search.locator("[data-list-row]").filter({ hasText: "Dentist visit" }).click();

    await page
      .getByRole("dialog")
      .getByText("Dentist visit")
      .first()
      .waitFor({ state: "visible" });
    expect(await page.getByLabel("Search by description or note").count()).toBe(0);
    await page.keyboard.press("Escape");
    await dialog(page).waitFor({ state: "hidden" });
  }, 60_000);

  test("g then t goes to transactions, n opens the create dialog", async () => {
    await page.locator("body").click({ position: { x: 5, y: 5 } });
    await page.keyboard.press("g");
    await page.keyboard.press("t");
    await page.waitForURL(/\/transaction/);

    await page.keyboard.press("n");
    await page
      .getByRole("heading", { name: "Create Transaction" })
      .waitFor({ state: "visible" });
    await page.keyboard.press("Escape");
    await dialog(page).waitFor({ state: "hidden" });
  }, 60_000);

  test("? lists the shortcuts", async () => {
    await page.keyboard.press("Shift+?");
    await page
      .getByRole("heading", { name: "Keyboard shortcuts" })
      .waitFor({ state: "visible" });
  }, 60_000);
});
