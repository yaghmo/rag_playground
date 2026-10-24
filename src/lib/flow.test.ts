import { describe, it, expect } from "vitest";
import { line } from "./flow";

describe("line", () => {
  it("draws one arrow between each pair of boxes, ending before the next box", () => {
    const { wide, tall, edges } = line(["a", "b", "c", "d"]);
    expect(Object.keys(wide.boxes)).toEqual(["a", "b", "c", "d"]);
    expect(wide.paths).toHaveLength(3);
    expect(tall.paths).toHaveLength(3);
    expect(edges.map((e) => e.step)).toEqual([0, 1, 2]);
    const [bx] = wide.boxes.b;
    expect(wide.paths[0]).toBe(`M${wide.boxes.a[0] + wide.boxes.a[2]} 50 H${bx - 2}`);
  });

  it("keeps every box inside the drawing", () => {
    for (const n of [2, 3, 4, 5]) {
      const { wide, tall } = line(Array.from({ length: n }, (_, i) => `k${i}`));
      for (const [x, y, w] of Object.values(wide.boxes)) expect(x >= 0 && x + w <= wide.view[0] && y + 60 <= wide.view[1]).toBe(true);
      for (const [x, y, w] of Object.values(tall.boxes)) expect(x >= 0 && x + w <= tall.view[0] && y + 60 <= tall.view[1]).toBe(true);
    }
  });
});
