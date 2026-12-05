import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type { Page } from "playwright";

import { WEB_URL, requireWeb } from "../support/env";
import { dayThisMonth, seedBasics, transaction } from "../support/fixtures";
import {
  apiForPage,
  closeApp,
  openApp,
  openRecord,
  rowTexts,
  signUpThroughUi,
  todayInPage,
  waitForRowCount,
  type Session,
} from "../support/web";

let session: Session;
let page: Page;
let groceriesId: string;

beforeAll(async () => {
  await requireWeb();
  session = await openApp();
  page = session.page;
  await signUpThroughUi(page);

  const api = await apiForPage(page);
  const seed = await seedBasics(api);
  const day = dayThisMonth(3, await todayInPage(page));
  groceriesId = seed.groceries.id;

  await api.transaction.create.mutate(
    transaction(seed.checking.id, {
      name: "Coffee beans",
      amountCents: 4_590,
      occurrenceDate: day,
      categoryId: seed.groceries.id,
    }),
  );
  await api.transaction.create.mutate(
    transaction(seed.savings.id, {
      name: "Bus fare",
      amountCents: 500,
      occurrenceDate: day,
      categoryId: null,
    }),
  );
}, 60_000);

afterAll(async () => {
  await closeApp(session);
}, 30_000);

async function onlyRow() {
  await waitForRowCount(page, 1);
  return (await rowTexts(page))[0]?.[0];
}

describe("ledger links", () => {
  test("filters live in the URL and survive a reload", async () => {
    await page.goto(`${WEB_URL}/transaction?category=${groceriesId}`, {
      waitUntil: "networkidle",
    });
    expect(await onlyRow()).toBe("Coffee beans");

    await page.reload({ waitUntil: "networkidle" });
    expect(await onlyRow()).toBe("Coffee beans");
  });

  test("a wallet opens its own transactions", async () => {
    await page.goto(`${WEB_URL}/wallet`, { waitUntil: "networkidle" });
    await openRecord(page, "Savings");
    await page.getByRole("link", { name: "View transactions" }).click();
    await page.waitForURL(/\/transaction\?account=wallet/);
    expect(await onlyRow()).toBe("Bus fare");
  });

  test("a spending category on the dashboard opens its transactions", async () => {
    await page.goto(`${WEB_URL}/dashboard`, { waitUntil: "networkidle" });
    await page
      .getByRole("link", { name: "View Groceries transactions" })
      .click();
    await page.waitForURL(/\/transaction\?category=/);
    expect(await onlyRow()).toBe("Coffee beans");
  });
});
