import { describe, expect, test } from "bun:test";
import { TransactionStatus } from "@budget-manager/schemas";

import { pastDuePendingIds } from "./transaction";

const row = (
  id: string,
  occurrenceDate: string,
  status = TransactionStatus.WAITING_PAYMENT,
  transferGroupId: string | null = null,
) => ({ id, occurrenceDate, status, transferGroupId });

describe("pastDuePendingIds", () => {
  test("keeps waiting rows dated today or earlier", () => {
    expect(
      pastDuePendingIds(
        [
          row("a", "2026-07-01"),
          row("b", "2026-07-15"),
          row("c", "2026-07-16"),
          row("d", "2026-07-02", TransactionStatus.PAID),
          row("e", "2026-07-02", TransactionStatus.CANCELLED),
        ],
        "2026-07-15",
      ),
    ).toEqual(["a", "b"]);
  });

  test("sends one leg per transfer", () => {
    expect(
      pastDuePendingIds(
        [row("out", "2026-07-01", undefined, "g"), row("in", "2026-07-01", undefined, "g")],
        "2026-07-15",
      ),
    ).toEqual(["out"]);
  });
});
