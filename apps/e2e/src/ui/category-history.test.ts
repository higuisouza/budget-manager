import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type { Page } from "playwright";

import { WEB_URL, requireWeb } from "../support/env";
import { category, dayThisMonth, transaction, wallet } from "../support/fixtures";
import {
  apiForPage,
  closeApp,
  openApp,
  openRecord,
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
  const checking = await api.wallet.create.mutate(wallet());
  const pets = await api.category.create.mutate(category({ name: "Pet care" }));
  const today = await todayInPage(page);
  await api.transaction.create.mutate(
    transaction(checking.id, {
      categoryId: pets.id,
      amountCents: 60_000,
      occurrenceDate: dayThisMonth(1, today),
    }),
  );

  await page.goto(`${WEB_URL}/category`, { waitUntil: "networkidle" });
}, 60_000);

afterAll(async () => {
  await closeApp(session);
}, 30_000);

describe("category history", () => {
  test("the detail view shows the last six months and their average", async () => {
    const detail = await openRecord(page, "Pet care");
    const history = detail.getByRole("region", { name: "Last 6 months" });
    await history.waitFor();

    expect(await history.locator("[data-history-month]").count()).toBe(6);
    const text = (await history.innerText()).replace(/[\u00a0\u202f]/g, " ");
    expect(text).toContain("Averages R$ 100,00 a month");
    expect(text).toContain("R$ 600,00");
  }, 60_000);
});
