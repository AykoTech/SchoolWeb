import { describe, expect, it } from "vitest";

describe("esempio banale", () => {
  it("somma due numeri", () => {
    expect(1 + 1).toBe(2);
  });

  it("espone una utilità di dominio", () => {
    const add = (a: number, b: number) => a + b;
    expect(add(2, 3)).toBe(5);
  });
});
