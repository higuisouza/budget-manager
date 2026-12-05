import { describe, expect, test } from "bun:test";

import { preferredWalletId } from "./wallet";

describe("preferredWalletId", () => {
  const wallets = [{ id: "a" }, { id: "b" }];

  test("starts on the wallet used last", () => {
    expect(preferredWalletId(wallets, "b")).toBe("b");
  });

  test("falls back to the first when the last one is gone", () => {
    expect(preferredWalletId(wallets, "archived")).toBe("a");
    expect(preferredWalletId(wallets, null)).toBe("a");
  });

  test("has nothing to offer before the wallets load", () => {
    expect(preferredWalletId(undefined, "b")).toBe("");
  });
});
