import {
  BoundingBoxIcon,
  CursorClickIcon,
  type Icon,
  SelectionAllIcon,
} from "@phosphor-icons/react";
import {
  type CalendarToolMode,
  calendarToolActions,
  selectCalendarToolMode,
  useCalendarToolStore,
} from "@web/calendar-tools/calendar-tool.store";

type ToolModeOption = {
  id: CalendarToolMode;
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
    id: "multiselect",
    label: "Multiselect",
    description: "Drag across the timeline to select events",
    icon: SelectionAllIcon,
  },
  {
    id: "zone",
    label: "Zone",
    description: "Draw a time frame",
    icon: BoundingBoxIcon,
  },
];

/** Selects how an empty-timeline drag is interpreted. */
export function ToolModePicker() {
  const selectedMode = useCalendarToolStore(selectCalendarToolMode);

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
            onClick={() => calendarToolActions.setMode(mode.id)}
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
}
