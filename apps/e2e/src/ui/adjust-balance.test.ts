import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type { Page } from "playwright";

import { WEB_URL, requireWeb } from "../support/env";
import { balanceOf, wallet } from "../support/fixtures";
import {
  apiForPage,
  bodyText,
  closeApp,
  openApp,
  openFromDetail,
  openRecord,
  signUpThroughUi,
  type Session,
} from "../support/web";

let session: Session;
let page: Page;
let walletId: string;

beforeAll(async () => {
  await requireWeb();
  session = await openApp();
  page = session.page;
  await signUpThroughUi(page);

  const api = await apiForPage(page);
  const created = await api.wallet.create.mutate(
    wallet({ name: "Reconcile me", openingBalanceCents: 100_000 }),
  );
  walletId = created.id;

  await page.goto(`${WEB_URL}/wallet`, { waitUntil: "networkidle" });
}, 60_000);

afterAll(async () => {
  await closeApp(session);
}, 30_000);

describe("adjust wallet balance", () => {
  test("records the gap to the bank's balance as one transaction", async () => {
    await openRecord(page, "Reconcile me");
    const adjust = await openFromDetail(
      page,
      "Adjust balance",
      "Adjust Reconcile me's balance",
    );

    await adjust.getByLabel("Actual balance", { exact: true }).fill("95000");
    expect(await bodyText(page)).toContain("Records an expense of R$ 50,00.");
    await adjust.getByRole("button", { name: "Adjust", exact: true }).click();
    await page.getByText("Balance adjusted").waitFor();

    const api = await apiForPage(page);
    expect((await balanceOf(api, walletId)).settled).toBe(95_000);
  }, 60_000);
});
