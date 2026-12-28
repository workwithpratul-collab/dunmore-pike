import { describe, expect, test } from "vitest";
import {
  callOrder,
  keepSafe,
  phoneOk,
  samples,
  today,
  urgency,
  waited,
} from "../../src/domain/cases.js";
import { share } from "../../src/domain/fees.js";

const calm = { what: "car", when: "year", care: "er", insurer: "none" };

describe("who to call first", () => {
  test("a letter to sign or fresh truck records come before everything", () => {
    expect(urgency({ ...calm, insurer: "letter" }).level).toBe(2);
    expect(urgency({ ...calm, what: "truck", when: "week" }).level).toBe(2);
    expect(urgency({ ...calm, when: "two" }).level).toBe(2);
    expect(urgency(calm).level).toBe(0);
  });
  test("equal urgency goes to whoever waited longest", () => {
    const now = 1e12;
    expect(callOrder(samples(now)).map((l) => l.id)).toEqual(["s2", "s1", "s3", "s4"]);
  });
  test("there is always a reason in words", () => {
    expect(urgency(calm).why).toHaveLength(1);
  });
});
describe("what we tell people", () => {
  test("health comes before paperwork", () => {
    expect(today({ when: "week", care: "pain", insurer: "letter" })).toMatch(/doctor today/);
    expect(today({ when: "week", care: "er", insurer: "letter" })).toMatch(/do not sign/);
  });
  test("the list fits the case", () => {
    expect(keepSafe({ ...calm, what: "bike" }).join()).toMatch(/helmet/);
    expect(keepSafe({ ...calm, what: "fall" }).join()).not.toMatch(/crash report/);
    expect(keepSafe({ ...calm, insurer: "signed" }).join()).toMatch(/envelope/);
  });
});
test("phone numbers are read however they are typed", () => {
  expect(phoneOk("+1 210.555.0138")).toBe("(210) 555-0138");
  expect(phoneOk("555-0138")).toBe("");
});
test("waiting time reads naturally", () => {
  expect(waited(0, 30e3)).toBe("just now");
  expect(waited(0, 47 * 60e3)).toBe("47 min");
  expect(waited(0, 205 * 60e3)).toBe("3 h 25 min");
  expect(waited(0, 1500 * 60e3)).toBe("1 day");
});
test("every example split adds up and leaves the client something", () => {
  for (let s = 10000; s <= 300000; s += 2500) {
    const p = share(s);
    expect(p.fee + p.costs + p.medical + p.you).toBe(s);
    expect(p.you).toBeGreaterThan(0);
  }
});
