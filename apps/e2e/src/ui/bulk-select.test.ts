import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type { Page } from "playwright";

import { WEB_URL, requireWeb } from "../support/env";
import { dayThisMonth, seedBasics, transaction } from "../support/fixtures";
import {
  apiForPage,
  closeApp,
  openApp,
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

  for (const name of ["Coffee", "Lunch", "Taxi"]) {
    await api.transaction.create.mutate(
      transaction(seed.checking.id, {
        name,
        occurrenceDate: dayThisMonth(1, today),
      }),
    );
  }

  await page.goto(`${WEB_URL}/transaction`, { waitUntil: "networkidle" });
  await waitForRowCount(page, 3);
}, 60_000);

afterAll(async () => {
  await closeApp(session);
}, 30_000);

describe("bulk selection", () => {
  test("recategorizes and deletes the selected rows", async () => {
    await page.getByRole("button", { name: "Select", exact: true }).click();
    await page.getByRole("button", { name: "Select Coffee" }).click();
    await page.getByRole("button", { name: "Select Lunch" }).click();

    const toolbar = page.getByRole("toolbar", { name: "Selected transactions" });
    expect(await toolbar.innerText()).toContain("2 selected");

    await toolbar.getByRole("button", { name: "Set category" }).click();
    await page.getByRole("dialog").getByLabel("Category", { exact: true }).click();
    await page.getByRole("option", { name: /Groceries/ }).first().click();
    await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
    await page.getByText("2 transactions updated").waitFor();

    await page.getByRole("button", { name: "Select Coffee" }).click();
    await toolbar.getByRole("button", { name: "Delete" }).click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Delete" })
      .click();
    await waitForRowCount(page, 2);

    const texts = await page.locator("[data-list-row]").allInnerTexts();
    expect(texts.join("\n")).not.toContain("Coffee");
    expect(texts.find((text) => text.includes("Lunch"))).toContain("Groceries");
  }, 60_000);
});
