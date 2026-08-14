import classNames from "classnames";
import { type CSSProperties, type MouseEvent } from "react";
import { ZIndex } from "@web/common/constants/web.constants";
import { theme } from "@web/common/styles/theme";
import {
  ZONE_HEADER_FOLDER_WIDTH,
  ZONE_HEADER_LANE_WIDTH,
} from "./zone-header.layout";

interface ZoneFrameHeaderProps {
  color: string;
  isInteractive?: boolean;
  isSelected?: boolean;
  label: string;
  laneOffset?: number;
  laneWidth?: number;
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
  onMouseDown?: (event: MouseEvent<HTMLButtonElement>) => void;
}

type ZoneInlineHeaderProps = Omit<
  ZoneFrameHeaderProps,
  "laneOffset" | "laneWidth"
>;

export function getZoneHeaderBorderWidth(devicePixelRatio: number): number {
  if (!Number.isFinite(devicePixelRatio) || devicePixelRatio <= 0) return 1;
  return Math.round((1 / devicePixelRatio) * 1000) / 1000;
}

const ZONE_HEADER_BORDER_WIDTH = getZoneHeaderBorderWidth(
  typeof window === "undefined" ? 1 : window.devicePixelRatio,
);
const ZONE_HEADER_RECTANGLE_OVERHANG = 0.5;

/** A non-overlapping gutter lane with a sticky, folder-tab title. */
export function ZoneFrameHeader({
  color,
  isInteractive = true,
  isSelected = false,
  label,
  laneOffset = 0,
  laneWidth = ZONE_HEADER_LANE_WIDTH,
  onClick,
  onMouseDown,
}: ZoneFrameHeaderProps) {
  const headerWidth = laneOffset + laneWidth;
  const bridgeWidth = Math.max(0, headerWidth - ZONE_HEADER_FOLDER_WIDTH);
  const headerStyle = {
    bottom: -(ZONE_HEADER_BORDER_WIDTH + ZONE_HEADER_RECTANGLE_OVERHANG),
    right: "100%",
    top: 0,
    width: headerWidth,
  } satisfies CSSProperties;
  const bridgeStyle = {
    backgroundColor: `color-mix(in srgb, ${color} 13%, transparent)`,
    bottom: ZONE_HEADER_BORDER_WIDTH,
    borderColor: color,
    top: -ZONE_HEADER_RECTANGLE_OVERHANG,
    width: bridgeWidth,
    zIndex: Math.max(
      ZIndex.LAYER_1,
      ZIndex.MAX - Math.ceil(headerWidth / ZONE_HEADER_LANE_WIDTH),
    ),
  } satisfies CSSProperties;
  const folderStyle = {
    backgroundColor: color,
    color: color.startsWith("var(")
      ? "var(--on-accent)"
      : theme.getContrastText(color),
    maxHeight: "100%",
    top: 0,
    transform: `translateY(-${ZONE_HEADER_BORDER_WIDTH}px)`,
    width: ZONE_HEADER_FOLDER_WIDTH,
    zIndex: ZIndex.MAX,
  } satisfies CSSProperties;

  return (
    <button
      aria-label={`Select zone: ${label}`}
      className="pointer-events-none absolute inset-y-0 flex items-start overflow-visible font-semibold text-xs leading-none"
      onClick={isInteractive ? onClick : undefined}
      onMouseDown={isInteractive ? onMouseDown : undefined}
      style={headerStyle}
      tabIndex={isInteractive ? 0 : -1}
      title={label}
      type="button"
    >
      <span
        aria-hidden="true"
        className={classNames(
          "absolute right-0 block border-y border-l border-solid",
          isInteractive && "pointer-events-auto",
        )}
        data-zone-header-rectangle="true"
        style={bridgeStyle}
      />
      <span
        className={classNames(
          "sticky flex h-max shrink-0 items-center justify-center overflow-hidden rounded-l-xs px-1 py-2.5 text-center leading-tight",
          isInteractive && "pointer-events-auto",
          isSelected && "outline-2 outline-text outline-offset-1",
        )}
        data-zone-header-folder="true"
        style={folderStyle}
      >
        <span className="block max-h-full truncate whitespace-nowrap [text-orientation:mixed] [writing-mode:vertical-rl]">
          {label}
        </span>
      </span>
    </button>
  );
}

/** A compact horizontal zone title used when the timeline has no zone gutter. */
export function ZoneInlineHeader({
  color,
  isInteractive = true,
  isSelected = false,
  label,
  onClick,
  onMouseDown,
}: ZoneInlineHeaderProps) {
  const style = {
    backgroundColor: color,
    color: color.startsWith("var(")
      ? "var(--on-accent)"
      : theme.getContrastText(color),
  } satisfies CSSProperties;

  return (
    <button
      aria-label={`Select zone: ${label}`}
      className={classNames(
        "absolute top-0.5 left-1 z-3 max-h-[calc(100%-0.25rem)] max-w-[calc(100%-0.5rem)] overflow-hidden truncate whitespace-nowrap rounded-xs px-1 py-0.5 font-semibold text-[10px] leading-none",
        isInteractive ? "pointer-events-auto" : "pointer-events-none",
        isSelected && "outline-2 outline-text outline-offset-1",
      )}
      onClick={isInteractive ? onClick : undefined}
      onMouseDown={isInteractive ? onMouseDown : undefined}
      style={style}
      tabIndex={isInteractive ? 0 : -1}
      title={label}
      type="button"
    >
      {label}
    </button>
  );
}
