import { describe, expect, it } from "vitest";
import { activeHref, NAV_ITEMS } from "./nav-items";

const hrefs = NAV_ITEMS.map((item) => item.href);

describe("activeHref", () => {
  it.each([
    ["/dashboard", "/dashboard"],
    ["/assistant", "/assistant"],
    ["/assistant/event-planner", "/assistant/event-planner"],
    ["/assistant/event-planner/12", "/assistant/event-planner"],
    ["/generator-lain", undefined],
    ["/history", undefined],
  ])("%s mengaktifkan %s", (pathname, expected) => {
    expect(activeHref(pathname, hrefs)).toBe(expected);
  });
});
