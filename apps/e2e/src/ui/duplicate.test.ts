import { TransactionStatus } from "@budget-manager/schemas";
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type { Page } from "playwright";

import { WEB_URL, requireWeb } from "../support/env";
import { dayThisMonth, seedBasics, transaction } from "../support/fixtures";
import {
  apiForPage,
  closeApp,
  dialog,
  openApp,
  openFromDetail,
  openTransaction,
  rowTexts,
  signUpThroughUi,
  todayInPage,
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
  const day = dayThisMonth(3, await todayInPage(page));

  await api.transaction.create.mutate(
    transaction(seed.checking.id, {
      name: "Coffee beans",
      amountCents: 4_590,
      status: TransactionStatus.WAITING_PAYMENT,
      occurrenceDate: day,
      categoryId: seed.groceries.id,
      notes: "Two bags",
    }),
  );
  await api.transaction.createTransfer.mutate({
    status: TransactionStatus.PAID,
    name: "To savings",
    amountCents: 10_000,
    occurrenceDate: day,
    fromWalletId: seed.checking.id,
    toWalletId: seed.savings.id,
    notes: null,
  });

  await page.goto(`${WEB_URL}/transaction`, { waitUntil: "networkidle" });
  await waitForRowCount(page, 3);
}, 60_000);

afterAll(async () => {
  await closeApp(session);
}, 30_000);

describe("duplicate", () => {
  test("copies an expense into a new one dated today and paid", async () => {
    await openTransaction(page, "Coffee beans");
    const form = await openFromDetail(page, "Duplicate", "Create Transaction");

    expect(await form.getByLabel("Description", { exact: true }).inputValue()).toBe(
      "Coffee beans",
    );
    expect(await form.getByLabel("Amount", { exact: true }).inputValue()).toContain(
      "45,90",
    );
    expect(await form.getByLabel("Category", { exact: true }).innerText()).toContain(
      "Groceries",
    );

    await form.getByRole("button", { name: "Create transaction" }).click();
    await dialog(page).waitFor({ state: "hidden" });
    await waitForRowCount(page, 4);

    const copies = (await rowTexts(page)).filter(
      (cells) => cells[0] === "Coffee beans",
    );

    expect(copies).toHaveLength(2);
    expect(copies.some((cells) => cells.join(" ").includes("Paid"))).toBe(true);
  }, 60_000);

  test("copies a transfer with both of its wallets", async () => {
    await openTransaction(page, "To savings");
    const form = await openFromDetail(page, "Duplicate", "New Transfer");

    expect(await form.getByLabel("From wallet", { exact: true }).innerText()).toContain(
      "Checking",
    );
    expect(await form.getByLabel("To wallet", { exact: true }).innerText()).toContain(
      "Savings",
    );

    await form.getByRole("button", { name: "Create transfer" }).click();
    await dialog(page).waitFor({ state: "hidden" });
    await waitForRowCount(page, 6);
  }, 60_000);

  test("no console or page errors", () => {
    expect(session.consoleErrors).toEqual([]);
  });
});
