import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type { Page } from "playwright";

import { WEB_URL, requireWeb } from "../support/env";
import { dayThisMonth, seedBasics, transaction } from "../support/fixtures";
import {
  apiForPage,
  closeApp,
  openApp,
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
  const today = await todayInPage(page);

  await api.transaction.create.mutate(
    transaction(seed.checking.id, { name: "Early", occurrenceDate: dayThisMonth(1, today) }),
  );
  await api.transaction.create.mutate(
    transaction(seed.checking.id, { name: "Late", occurrenceDate: dayThisMonth(2, today) }),
  );

  await page.goto(`${WEB_URL}/transaction`, { waitUntil: "networkidle" });
  await waitForRowCount(page, 2);
}, 60_000);

afterAll(async () => {
  await closeApp(session);
}, 30_000);

describe("day totals", () => {
  test("each date heading states what that day did", async () => {
    const totals = await page
      .locator("[data-group-header] [data-day-total]")
      .allInnerTexts();

    expect(totals.map((text) => text.replace(/[\u00a0\u202f]/g, " "))).toEqual([
      "−R$ 250,00",
      "−R$ 250,00",
    ]);
  });
});

describe("ledger order", () => {
  test("flips to newest first and keeps it in the URL", async () => {
    expect((await rowTexts(page)).map((cells) => cells[0])).toEqual(["Early", "Late"]);

    await page.getByRole("button", { name: "Oldest first" }).click();
    await page.getByRole("button", { name: "Newest first" }).waitFor();
    await page.waitForURL(/order=desc/);
    await page.waitForFunction(() =>
      document.querySelector("[data-list-row]")?.textContent?.includes("Late"),
    );

    expect((await rowTexts(page)).map((cells) => cells[0])).toEqual(["Late", "Early"]);

    await page.reload({ waitUntil: "networkidle" });
    await waitForRowCount(page, 2);
    expect((await rowTexts(page)).map((cells) => cells[0])).toEqual(["Late", "Early"]);
  }, 60_000);
});
