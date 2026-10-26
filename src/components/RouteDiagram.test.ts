import { describe, it, expect } from "vitest";
import { STAGES, wide, tall } from "./RouteDiagram";
import { explorer } from "../lib/explorer.content";

describe("the route drawing", () => {
  it("has a box, a stop and a label for every stage, in both drawings and both languages", () => {
    for (const layout of [wide, tall]) {
      expect(Object.keys(layout.boxes).sort()).toEqual([...STAGES].sort());
      expect(Object.keys(layout.stops).sort()).toEqual([...STAGES].sort());
      // 3 + 5 arrows between stages, then the dashed lookup
      expect(layout.paths).toHaveLength(9);
    }
    for (const l of [explorer.en, explorer.fr]) expect(Object.keys(l.route.stages).sort()).toEqual([...STAGES].sort());
  });

  it("keeps every box inside its view", () => {
    for (const { view, boxes } of [wide, tall]) {
      for (const [x, y, w] of Object.values(boxes)) {
        expect(x + w).toBeLessThanOrEqual(view[0]);
        expect(y + 60).toBeLessThanOrEqual(view[1]);
      }
    }
  });
});
