import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type { Page } from "playwright";

import { WEB_URL, requireWeb } from "../support/env";
import {
  closeApp,
  dialog,
  fillField,
  openApp,
  openTransaction,
  pickSelect,
  rowFor,
  rowTexts,
  setCheckbox,
  signUpThroughUi,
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

  await page.goto(`${WEB_URL}/wallet`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Create Wallet" }).click();
  await dialog(page).waitFor({ state: "visible" });
  await fillField(dialog(page), "Name", "Checking");
  await pickSelect(page, dialog(page), "Type", "Checking");
  await fillField(dialog(page), "Opening Balance", "500000");
  await page.getByRole("button", { name: "Create wallet" }).click();
  await dialog(page).waitFor({ state: "hidden" });
}, 90_000);

afterAll(async () => {
  await closeApp(session);
}, 30_000);

describe("recurrence lives on the transaction form", () => {
  test("there is no separate recurring screen in the nav", async () => {
    await page.goto(`${WEB_URL}/transaction`, { waitUntil: "networkidle" });

    // A repeating transaction is a transaction, not its own section.
    expect(await page.getByRole("link", { name: "Recurring" }).count()).toBe(0);
  }, 60_000);

  test("a plain transaction stays a one-off", async () => {
    await page.getByRole("button", { name: "Create Transaction" }).click();
    await dialog(page).waitFor({ state: "visible" });
    await fillField(dialog(page), "Description", "Coffee");
    await pickSelect(page, dialog(page), "Wallet", "Checking");
    await fillField(dialog(page), "Amount", "1500");
    await page.getByRole("button", { name: "Create transaction" }).click();
    await dialog(page).waitFor({ state: "hidden", timeout: 10_000 });

    await waitForRowCount(page, 1);

    expect(await rowFor(page, "Coffee")).toContain("One-off");
  }, 60_000);

  test("the recurrence fields stay hidden until the checkbox is ticked", async () => {
    await page.getByRole("button", { name: "Create Transaction" }).click();
    await dialog(page).waitFor({ state: "visible" });

    expect(
      await dialog(page).getByLabel("Recurrence type", { exact: true }).count(),
    ).toBe(0);

    await setCheckbox(dialog(page), "Enable recurrence", true);

    // Monthly by default: a type and an interval, and no end date to fill in —
    // an open-ended series is bounded by the derived 50-year end.
    expect(
      await dialog(page).getByLabel("Recurrence type", { exact: true }).count(),
    ).toBe(1);
    expect(await dialog(page).getByLabel("Every", { exact: true }).count()).toBe(
      1,
    );
    expect(
      await dialog(page).getByLabel("Repeat until", { exact: true }).count(),
    ).toBe(0);
    expect(
      await dialog(page).getByLabel("Ends on", { exact: true }).count(),
    ).toBe(0);

    await pickSelect(
      page,
      dialog(page),
      "Recurrence type",
      "Fixed installments",
    );

    // A fixed series is the one shape that carries a bound of its own.
    expect(
      await dialog(page).getByLabel("Installments", { exact: true }).count(),
    ).toBe(1);

    await setCheckbox(dialog(page), "Enable recurrence", false);

    expect(
      await dialog(page).getByLabel("Recurrence type", { exact: true }).count(),
    ).toBe(0);

    await page.keyboard.press("Escape");
    await dialog(page).waitFor({ state: "hidden" });
  }, 60_000);

  test("adding a schedule turns the same form into a series", async () => {
    await page.getByRole("button", { name: "Create Transaction" }).click();
    await dialog(page).waitFor({ state: "visible" });
    await fillField(dialog(page), "Description", "Sofa");
    await pickSelect(page, dialog(page), "Wallet", "Checking");
    await fillField(dialog(page), "Amount", "60000");
    await setCheckbox(dialog(page), "Enable recurrence", true);
    await pickSelect(
      page,
      dialog(page),
      "Recurrence type",
      "Fixed installments",
    );
    await fillField(dialog(page), "Installments", "6");

    // The submit label reflects what will actually be created.
    await page.getByRole("button", { name: "Create series" }).click();
    await dialog(page).waitFor({ state: "hidden", timeout: 10_000 });

    // The list opens on the current month, which holds the first installment
    // beside the one-off recorded earlier.
    await waitForRowCount(page, 2);

    const cells = (await rowTexts(page)).flat();

    expect(cells).toContain("6× monthly");
    expect(cells).toContain("One-off");
  }, 60_000);

  test("stepping forward reaches the months the series was written into", async () => {
    // The list is never all-time, so a series materialized months ahead is reached
    // by moving the range rather than by widening it. One click of the arrow beside
    // the range is one more month, because the range in view is a whole month.
    await page.getByLabel("Next period", { exact: true }).click();
    await waitForRowCount(page, 1);

    expect((await rowTexts(page)).flat()).toContain("6× monthly");

    await page.getByLabel("Previous period", { exact: true }).click();
    await waitForRowCount(page, 2);
  }, 60_000);

  test("recurring and one-off rows sit side by side in the ledger", async () => {
    const rows = await rowTexts(page);
    const oneOff = rows.filter((cells) => cells.includes("One-off")).length;
    const series = rows.filter((cells) => cells.includes("6× monthly")).length;

    expect(oneOff).toBe(1);
    expect(series).toBe(1);
  }, 60_000);

  test("a series row offers series actions; a one-off does not", async () => {
    const series = await openTransaction(page, "Sofa");
    const seriesActions = await series.getByRole("button").allInnerTexts();

    expect(seriesActions).toContain("Edit");
    expect(seriesActions).toContain("Pause series");
    expect(seriesActions).toContain("Delete");
    expect(seriesActions).not.toContain("Edit series");
    expect(seriesActions).not.toContain("Delete series");

    await page.keyboard.press("Escape");
    await dialog(page).waitFor({ state: "hidden" });

    const oneOff = await openTransaction(page, "Coffee");
    const oneOffActions = await oneOff.getByRole("button").allInnerTexts();

    expect(oneOffActions).toContain("Edit");
    expect(oneOffActions).not.toContain("Pause series");

    await page.keyboard.press("Escape");
    await dialog(page).waitFor({ state: "hidden" });
  }, 60_000);

  test("editing a series row asks for the scope, then edits the series", async () => {
    await openTransaction(page, "Sofa");
    await dialog(page).getByRole("button", { name: "Edit", exact: true }).click();

    const scope = page.getByRole("alertdialog");

    await scope.waitFor({ state: "visible" });
    await scope.getByRole("button", { name: "Whole series" }).click();
    await page
      .getByRole("heading", { name: "Edit series" })
      .waitFor({ state: "visible", timeout: 10_000 });
    await fillField(dialog(page), "Amount", "90000");
    await page.getByRole("button", { name: "Save changes" }).click();
    await dialog(page).waitFor({ state: "hidden", timeout: 10_000 });

    await page.reload({ waitUntil: "networkidle" });
    await waitForRowCount(page, 2);

    const cells = (await rowTexts(page)).flat();

    expect(cells.some((cell) => cell.includes("900,00"))).toBe(true);
  }, 60_000);

  test("deleting a series row asks for the scope, then leaves the one-off behind", async () => {
    await openTransaction(page, "Sofa");
    await dialog(page)
      .getByRole("button", { name: "Delete", exact: true })
      .click();

    // Dropping a rule and every occurrence still ahead of today is the most
    // destructive thing in the app, so it is confirmed like the rest of them.
    const confirm = page.getByRole("alertdialog");

    await confirm.waitFor({ state: "visible" });
    // Titles and buttons are uppercased in CSS, and innerText reports that.
    expect((await confirm.innerText()).toLowerCase()).toContain(
      "delete “sofa”?",
    );

    await confirm.getByRole("button", { name: "Delete series" }).click();

    // Every scheduled row goes, including the one dated today, which was
    // still unpaid.
    await waitForRowCount(page, 1);

    expect(await rowFor(page, "Coffee")).toContain("One-off");
  }, 60_000);

  test("no console or page errors", () => {
    expect(session.consoleErrors).toEqual([]);
  });
});
