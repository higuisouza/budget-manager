import { TransactionKind } from "@budget-manager/schemas";
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { readFile } from "node:fs/promises";
import type { Page } from "playwright";

import { WEB_URL, requireWeb } from "../support/env";
import { dayThisMonth, seedBasics, transaction } from "../support/fixtures";
import {
  apiForPage,
  closeApp,
  openApp,
  pickSelect,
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
  const day = dayThisMonth(4, await todayInPage(page));

  await api.transaction.create.mutate(
    transaction(seed.checking.id, {
      name: "Paycheck",
      kind: TransactionKind.INCOME,
      amountCents: 500_000,
      occurrenceDate: day,
      categoryId: seed.salary.id,
    }),
  );
  await api.transaction.create.mutate(
    transaction(seed.checking.id, {
      name: "Market, weekly",
      amountCents: 15_075,
      occurrenceDate: day,
      categoryId: seed.groceries.id,
    }),
  );

  await page.goto(`${WEB_URL}/transaction`, { waitUntil: "networkidle" });
  await waitForRowCount(page, 2);
}, 60_000);

afterAll(async () => {
  await closeApp(session);
}, 30_000);

async function exportCsv() {
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Export CSV" }).click(),
  ]);
  const path = await download.path();

  return {
    name: download.suggestedFilename(),
    lines: (await readFile(path, "utf8")).replace(/^\uFEFF/, "").trim().split("\n"),
  };
}

describe("export", () => {
  test("downloads every matching row in the import template's columns", async () => {
    const { name, lines } = await exportCsv();

    expect(name).toMatch(/^kivo-transactions-\d{4}-\d{2}-\d{2}-to-\d{4}-\d{2}-\d{2}\.csv$/);
    expect(lines[0]).toBe(
      "description,amount,type,date,category,account,status,currency,notes",
    );
    expect(lines).toHaveLength(3);
    expect(lines.some((line) => line.startsWith("Paycheck,5000.00,income,"))).toBe(
      true,
    );
    expect(
      lines.some((line) => line.startsWith('"Market, weekly",150.75,expense,')),
    ).toBe(true);
  }, 60_000);

  test("follows the filters in the bar", async () => {
    await pickSelect(page, page, "Kind", "Income");
    await waitForRowCount(page, 1);

    const { lines } = await exportCsv();

    expect(lines).toHaveLength(2);
    expect(lines[1]).toStartWith("Paycheck,");
  }, 60_000);

  test("no console or page errors", () => {
    expect(session.consoleErrors).toEqual([]);
  });
});
