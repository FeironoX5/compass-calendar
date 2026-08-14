import { ZoneSchema } from "@core/types/zone.contracts";
import { GRID_MARGIN_LEFT } from "@web/grid/grid.constants";
import { type RenderedZone } from "./zone.query";
import {
  createZoneHeaderLayout,
  ZONE_HEADER_LANE_WIDTH,
} from "./zone-header.layout";
import { describe, expect, it } from "bun:test";

function renderedZone({
  end,
  id,
  start,
  title,
}: {
  end: string;
  id: string;
  start: string;
  title: string;
}): RenderedZone {
  const source = ZoneSchema.parse({
    color: "indigo",
    createdAt: "2026-08-14T00:00:00.000Z",
    id,
    recurrence: { kind: "single" },
    schedule: {
      end,
      kind: "timed",
      start,
      timeZone: "Europe/Moscow",
    },
    title,
    updatedAt: null,
  });

  return { ...source, occurrenceKey: id, source };
}

describe("createZoneHeaderLayout", () => {
  it("uses separate lanes only while zones overlap", () => {
    const first = renderedZone({
      end: "2026-08-14T11:00:00.000Z",
      id: "000000000000000000000001",
      start: "2026-08-14T09:00:00.000Z",
      title: "Deep work",
    });
    const overlapping = renderedZone({
      end: "2026-08-14T10:30:00.000Z",
      id: "000000000000000000000002",
      start: "2026-08-14T09:30:00.000Z",
      title: "Exercise",
    });
    const later = renderedZone({
      end: "2026-08-14T13:00:00.000Z",
      id: "000000000000000000000003",
      start: "2026-08-14T11:00:00.000Z",
      title: "Lunch",
    });

    const layout = createZoneHeaderLayout([overlapping, later, first]);
    const firstPlacement = layout.placements.get(first.occurrenceKey);
    const overlappingPlacement = layout.placements.get(
      overlapping.occurrenceKey,
    );
    const laterPlacement = layout.placements.get(later.occurrenceKey);

    expect(firstPlacement?.laneOffset).toBe(0);
    expect(overlappingPlacement?.laneOffset).toBe(firstPlacement?.laneWidth);
    expect(laterPlacement?.laneOffset).toBe(0);
    expect(layout.gridMarginLeft).toBe(
      GRID_MARGIN_LEFT + 2 * ZONE_HEADER_LANE_WIDTH,
    );
  });

  it("uses one fixed-width vertical lane per simultaneous zone", () => {
    const layout = createZoneHeaderLayout([
      renderedZone({
        end: "2026-08-14T11:00:00.000Z",
        id: "000000000000000000000004",
        start: "2026-08-14T09:00:00.000Z",
        title: "A much longer zone title",
      }),
    ]);

    expect(layout.gridMarginLeft).toBe(
      GRID_MARGIN_LEFT + ZONE_HEADER_LANE_WIDTH,
    );
  });
});
