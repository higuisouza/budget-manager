import { describe, expect, test } from "bun:test";

import { shortcutFor } from "./shortcuts";

const key = (k: string, mods: Partial<KeyboardEvent> = {}) => ({
  key: k,
  metaKey: false,
  ctrlKey: false,
  altKey: false,
  shiftKey: false,
  ...mods,
});

describe("shortcutFor", () => {
  test("opens search on Cmd/Ctrl+K and slash", () => {
    expect(shortcutFor(key("k", { metaKey: true }), false)).toEqual({
      type: "panel",
      panel: "search",
    });
    expect(shortcutFor(key("K", { ctrlKey: true }), false)).toEqual({
      type: "panel",
      panel: "search",
    });
    expect(shortcutFor(key("/"), false)).toEqual({ type: "panel", panel: "search" });
  });

  test("n creates, ? helps, g leads", () => {
    expect(shortcutFor(key("n"), false)).toEqual({ type: "panel", panel: "create" });
    expect(shortcutFor(key("?", { shiftKey: true }), false)).toEqual({
      type: "panel",
      panel: "help",
    });
    expect(shortcutFor(key("g"), false)).toEqual({ type: "leader" });
  });

  test("a page key after g navigates, anything else is dropped", () => {
    expect(shortcutFor(key("t"), true)).toEqual({ type: "go", to: "/transaction" });
    expect(shortcutFor(key("z"), true)).toBeNull();
    expect(shortcutFor(key("t"), false)).toBeNull();
  });

  test("leaves browser shortcuts alone", () => {
    expect(shortcutFor(key("n", { ctrlKey: true }), false)).toBeNull();
    expect(shortcutFor(key("k", { altKey: true, metaKey: true }), false)).toBeNull();
  });
});
