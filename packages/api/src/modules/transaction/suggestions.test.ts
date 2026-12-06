import { describe, expect, test } from "bun:test";

import { buildSuggestions } from "./suggestions";

const row = (name: string, categoryId: string | null, amountCents: number) => ({
  name,
  categoryId,
  amountCents,
});

describe("buildSuggestions", () => {
  test("keeps the most recent use of each description", () => {
    const result = buildSuggestions(
      [row("Market", "food", 5000), row("market ", "home", 9000)],
      "mar",
      5,
    );

    expect(result).toEqual([row("Market", "food", 5000)]);
  });

  test("ranks names starting with the term first", () => {
    const result = buildSuggestions(
      [row("Supermarket", null, 100), row("Market", null, 200)],
      "mar",
      5,
    );

    expect(result.map((r) => r.name)).toEqual(["Market", "Supermarket"]);
  });

  test("caps the result and skips blank names", () => {
    const result = buildSuggestions(
      [row(" ", null, 1), row("a1", null, 1), row("a2", null, 1), row("a3", null, 1)],
      "a",
      2,
    );

    expect(result.map((r) => r.name)).toEqual(["a1", "a2"]);
  });
});
