import dayjs from "@core/util/date/dayjs";
import { GRID_MARGIN_LEFT } from "@web/grid/grid.constants";
import { type RenderedZone } from "./zone.query";

export const ZONE_HEADER_FOLDER_WIDTH = 20;
export const ZONE_HEADER_LANE_WIDTH = 28;

export interface ZoneHeaderPlacement {
  laneOffset: number;
  laneWidth: number;
}

export interface ZoneHeaderLayout {
  gridMarginLeft: number;
  placements: ReadonlyMap<string, ZoneHeaderPlacement>;
}

interface AssignedZone {
  occurrenceKey: string;
  lane: number;
}

/**
 * Assigns overlapping zones to distinct gutter lanes. Zone bodies keep their
 * full calendar width; only their headers participate in this interval layout.
 */
export function createZoneHeaderLayout(
  zones: readonly RenderedZone[],
): ZoneHeaderLayout {
  const sortedZones = [...zones].sort((left, right) => {
    const startDifference =
      dayjs(left.schedule.start).valueOf() -
      dayjs(right.schedule.start).valueOf();
    if (startDifference !== 0) return startDifference;

    const endDifference =
      dayjs(left.schedule.end).valueOf() - dayjs(right.schedule.end).valueOf();
    if (endDifference !== 0) return endDifference;

    return left.occurrenceKey.localeCompare(right.occurrenceKey);
  });
  const laneEndTimes: number[] = [];
  const assignedZones: AssignedZone[] = [];

  for (const zone of sortedZones) {
    const start = dayjs(zone.schedule.start).valueOf();
    const end = dayjs(zone.schedule.end).valueOf();
    const reusableLane = laneEndTimes.findIndex((laneEnd) => laneEnd <= start);
    const lane = reusableLane === -1 ? laneEndTimes.length : reusableLane;
    laneEndTimes[lane] = Math.max(start + 1, end);
    assignedZones.push({ lane, occurrenceKey: zone.occurrenceKey });
  }

  const placements = new Map<string, ZoneHeaderPlacement>();
  for (const zone of assignedZones) {
    placements.set(zone.occurrenceKey, {
      laneOffset: zone.lane * ZONE_HEADER_LANE_WIDTH,
      laneWidth: ZONE_HEADER_LANE_WIDTH,
    });
  }

  return {
    gridMarginLeft:
      GRID_MARGIN_LEFT + laneEndTimes.length * ZONE_HEADER_LANE_WIDTH,
    placements,
  };
}
