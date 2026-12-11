import { describe, expect, it } from "vitest";
import * as hyperion from "../index";

describe("lista dos componentes", () => {
  it("cada nome da lista existe no pacote, sem repetir", () => {
    for (const name of hyperion.componentNames) expect(hyperion, name).toHaveProperty(name);
    expect(new Set(hyperion.componentNames).size).toBe(hyperion.componentNames.length);
  });
});
