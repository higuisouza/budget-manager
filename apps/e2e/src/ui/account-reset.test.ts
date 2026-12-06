import { Locale, type MessageKey, translate, type TranslateArgs } from "@budget-manager/i18n";
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type { Page } from "playwright";

import { requireWeb, WEB_URL } from "../support/env";
import {
  apiForPage,
  closeApp,
  openApp,
  signUpThroughUi,
  type Session,
} from "../support/web";

let session: Session;
let page: Page;

beforeAll(async () => {
  await requireWeb();
  session = await openApp();
  page = session.page;
}, 60_000);

afterAll(async () => {
  await closeApp(session);
}, 30_000);

function en<K extends MessageKey>(key: K, ...args: TranslateArgs<K>) {
  return translate(Locale.EN, key, ...args);
}

describe("account reset", () => {
  test("wipes the account behind a typed confirmation and reopens onboarding", async () => {
    await signUpThroughUi(page);
    const api = await apiForPage(page);

    expect((await api.category.getAll.query({})).total).toBeGreaterThan(0);

    await page.goto(`${WEB_URL}/settings/data`, { waitUntil: "networkidle" });
    await page
      .getByRole("button", { name: en("settings.reset.open"), exact: true })
      .click();

    const submit = page.getByRole("button", {
      name: en("settings.reset.submit"),
      exact: true,
    });
    const phrase = en("settings.reset.phrase");
    const confirm = page.getByLabel(en("settings.reset.confirmLabel", { phrase }));

    expect(await submit.isDisabled()).toBe(true);
    await confirm.fill("not it");
    expect(await submit.isDisabled()).toBe(true);
    await confirm.fill(phrase.toLowerCase());
    expect(await submit.isDisabled()).toBe(false);

    await submit.click();
    await page.waitForURL((url) => url.pathname.startsWith("/onboarding"), {
      timeout: 20_000,
    });

    expect((await api.category.getAll.query({})).total).toBe(0);
  });
});
