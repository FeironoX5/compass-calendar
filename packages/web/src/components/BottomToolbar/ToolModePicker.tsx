import {
  BoundingBoxIcon,
  ClockCountdownIcon,
  CursorClickIcon,
  type Icon,
} from "@phosphor-icons/react";
import { type FC, useState } from "react";

type ToolMode = "edit" | "delay" | "zone";

type ToolModeOption = {
  id: ToolMode;
  label: string;
  description: string;
  icon: Icon;
};

const TOOL_MODES: ToolModeOption[] = [
  {
    id: "edit",
    label: "Edit",
    description: "Create and edit events",
    icon: CursorClickIcon,
  },
  {
    id: "delay",
    label: "Delay",
    description: "Select time to shift what follows",
    icon: ClockCountdownIcon,
  },
  {
    id: "zone",
    label: "Zone",
    description: "Draw a time frame",
    icon: BoundingBoxIcon,
  },
];

/** Visual-only calendar tool picker. Timeline behavior remains in Edit mode. */
export const ToolModePicker: FC = () => {
  const [selectedMode, setSelectedMode] = useState<ToolMode>("edit");

  return (
    <fieldset className="flex items-center gap-1 p-1.5">
      <legend className="sr-only">Calendar tools</legend>
      {TOOL_MODES.map((mode) => {
        const IconComponent = mode.icon;
        const isSelected = mode.id === selectedMode;

        return (
          <button
            aria-pressed={isSelected}
            className="c-focus-ring group flex min-w-0 flex-1 items-center justify-center gap-2 rounded-md px-3 py-2 font-medium text-xs transition-colors hover:bg-surface-overlay aria-pressed:bg-accent aria-pressed:text-on-accent aria-pressed:hover:bg-accent-hover"
            key={mode.id}
            onClick={() => setSelectedMode(mode.id)}
            title={mode.description}
            type="button"
          >
            <IconComponent
              aria-hidden
              className="shrink-0"
              size={17}
              weight={isSelected ? "fill" : "regular"}
            />
            <span>{mode.label}</span>
          </button>
        );
      })}
    </fieldset>
  );
};
