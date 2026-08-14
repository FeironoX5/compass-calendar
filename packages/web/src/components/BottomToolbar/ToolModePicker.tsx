import {
  BoundingBoxIcon,
  CalendarPlusIcon,
  type Icon,
  SelectionAllIcon,
} from "@phosphor-icons/react";
import {
  type CalendarToolMode,
  calendarToolActions,
  selectCalendarToolMode,
  useCalendarToolStore,
} from "@web/calendar-tools/calendar-tool.store";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@web/components/Tooltip/Tooltip";

type ToolModeOption = {
  id: CalendarToolMode;
  label: string;
  icon: Icon;
};

const CREATE_TOOL_MODES: ToolModeOption[] = [
  {
    id: "edit",
    label: "Create event",
    icon: CalendarPlusIcon,
  },
  {
    id: "zone",
    label: "Create zone",
    icon: BoundingBoxIcon,
  },
];

const SELECTION_TOOL_MODES: ToolModeOption[] = [
  {
    id: "multiselect",
    label: "Multiselect",
    icon: SelectionAllIcon,
  },
];

/** Selects how a timeline drag is interpreted. */
export function ToolModePicker() {
  const selectedMode = useCalendarToolStore(selectCalendarToolMode);

  return (
    <fieldset className="mx-auto flex w-fit items-center gap-1.5 p-1.5">
      <legend className="sr-only">Calendar tools</legend>
      <fieldset className="flex items-center gap-0.5 rounded-lg bg-surface-overlay p-0.5">
        <legend className="sr-only">Create tools</legend>
        {CREATE_TOOL_MODES.map((mode) => (
          <ToolModeButton
            isSelected={mode.id === selectedMode}
            key={mode.id}
            mode={mode}
          />
        ))}
      </fieldset>
      {SELECTION_TOOL_MODES.map((mode) => (
        <ToolModeButton
          isSelected={mode.id === selectedMode}
          key={mode.id}
          mode={mode}
        />
      ))}
    </fieldset>
  );
}

function ToolModeButton({
  isSelected,
  mode,
}: {
  isSelected: boolean;
  mode: ToolModeOption;
}) {
  const IconComponent = mode.icon;

  return (
    <Tooltip placement="top">
      <TooltipTrigger asChild>
        <button
          aria-label={mode.label}
          aria-pressed={isSelected}
          className="c-focus-ring flex size-9 items-center justify-center rounded-md text-text-muted transition-colors hover:bg-surface-raised hover:text-text aria-pressed:bg-accent aria-pressed:text-on-accent aria-pressed:hover:bg-accent-hover"
          onClick={() => calendarToolActions.setMode(mode.id)}
          type="button"
        >
          <IconComponent
            aria-hidden
            size={18}
            weight={isSelected ? "fill" : "regular"}
          />
        </button>
      </TooltipTrigger>
      <TooltipContent>{mode.label}</TooltipContent>
    </Tooltip>
  );
}
