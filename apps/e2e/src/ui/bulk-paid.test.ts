import { TransactionStatus } from "@budget-manager/schemas";
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type { Page } from "playwright";

import { WEB_URL, requireWeb } from "../support/env";
import { seedBasics, transaction } from "../support/fixtures";
import {
  apiForPage,
  closeApp,
  openApp,
  signUpThroughUi,
  todayIsoInPage,
  waitForRowCount,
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
  const today = await todayIsoInPage(page);

  for (const name of ["Water bill", "Phone bill"]) {
    await api.transaction.create.mutate(
      transaction(seed.checking.id, {
        name,
        status: TransactionStatus.WAITING_PAYMENT,
        occurrenceDate: today,
      }),
    );
  }

  await page.goto(`${WEB_URL}/transaction`, { waitUntil: "networkidle" });
  await waitForRowCount(page, 2);
}, 60_000);

afterAll(async () => {
  await closeApp(session);
}, 30_000);

describe("bulk mark as paid", () => {
  test("settles every past-due row on the page after a confirmation", async () => {
    const trigger = page.getByRole("button", { name: "Mark 2 past due as paid" });
    await trigger.click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Mark as paid", exact: true })
      .click();
    await page
      .locator("[data-list-row]")
      .filter({ hasText: "Waiting payment" })
      .first()
      .waitFor({ state: "detached" });

    expect(await page.locator("[data-list-row]").count()).toBe(2);
    expect(await trigger.count()).toBe(0);
  }, 60_000);
});
