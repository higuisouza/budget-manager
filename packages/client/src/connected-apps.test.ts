import { describe, expect, it } from "bun:test";

import { clientHost } from "./connected-apps";

describe("clientHost", () => {
  it("names a metadata-document client by its host", () => {
    expect(clientHost("https://claude.ai/oauth/client.json")).toBe("claude.ai");
  });

  it("echoes an id that is not a URL", () => {
    expect(clientHost("abc123")).toBe("abc123");
  });
});
