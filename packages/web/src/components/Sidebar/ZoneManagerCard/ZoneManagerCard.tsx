import { PlusIcon, RepeatIcon } from "@phosphor-icons/react";
import { type Zone } from "@core/types/zone.contracts";
import dayjs from "@core/util/date/dayjs";
import { shouldShowContextualLoadError } from "@web/api/util/api.util";
import { useTimeFormat } from "@web/auth/state/user-metadata.store";
import { calendarToolActions } from "@web/calendar-tools/calendar-tool.store";
import { EVENT_COLOR_SLOT_HEX } from "@web/common/styles/theme.util";
import { getTimesLabel } from "@web/common/utils/datetime/web.date.util";
import { useZoneDefinitionsQuery } from "@web/zones/zone.query";
import { zoneEditorActions } from "@web/zones/zone-editor.store";

export function ZoneManagerCard() {
  const {
    data: zones = [],
    error,
    isError,
    isPending,
    refetch,
  } = useZoneDefinitionsQuery();
  const showLoadError = shouldShowContextualLoadError(isError, error);

  const createZone = () => {
    calendarToolActions.setMode("zone");
  };

  const editZone = (zone: Zone) => {
    calendarToolActions.setMode("zone");
    zoneEditorActions.edit(zone);
  };

  return (
    <section
      aria-label="Zones"
      className="flex flex-col gap-2 rounded-lg bg-surface-overlay p-3"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold text-sm text-text">Zones</h2>
        <button
          aria-label="Create zone"
          className="c-focus-ring flex size-7 items-center justify-center rounded text-text-muted hover:bg-surface-raised hover:text-text"
          onClick={createZone}
          title="Create zone"
          type="button"
        >
          <PlusIcon aria-hidden="true" size={16} />
        </button>
      </div>

      {isPending ? (
        <p className="text-text-muted text-xs">Loading zones…</p>
      ) : showLoadError ? (
        <div className="flex items-center justify-between gap-2 text-xs">
          <p className="text-error">Couldn't load zones.</p>
          <button
            className="c-focus-ring rounded-xs px-1.5 py-0.5 text-accent hover:brightness-110"
            onClick={() => void refetch()}
            type="button"
          >
            Retry
          </button>
        </div>
      ) : zones.length > 0 ? (
        <ul className="flex max-h-52 flex-col gap-1 overflow-y-auto">
          {zones.map((zone) => (
            <ZoneRow key={zone.id} onEdit={editZone} zone={zone} />
          ))}
        </ul>
      ) : null}
    </section>
  );
}

function ZoneRow({
  onEdit,
  zone,
}: {
  onEdit: (zone: Zone) => void;
  zone: Zone;
}) {
  const timeFormat = useTimeFormat();
  const start = dayjs(zone.schedule.start);
  const time = getTimesLabel(
    zone.schedule.start,
    zone.schedule.end,
    timeFormat,
  );
  const date = start.format("MMM D");

  return (
    <li>
      <button
        aria-label={`Edit zone ${zone.title}`}
        className="c-focus-ring flex w-full min-w-0 items-center gap-2 rounded px-1.5 py-1 text-left hover:bg-surface-raised"
        onClick={() => onEdit(zone)}
        type="button"
      >
        <span
          aria-hidden="true"
          className="size-3 shrink-0 rounded-full"
          style={{ backgroundColor: EVENT_COLOR_SLOT_HEX[zone.color] }}
        />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-medium text-text text-xs">
            {zone.title}
          </span>
          <span className="flex items-center gap-1 text-[11px] text-text-muted">
            {zone.recurrence.kind === "series" ? (
              <RepeatIcon aria-hidden="true" size={11} />
            ) : null}
            <span>{`${date} · ${time}`}</span>
          </span>
        </span>
      </button>
    </li>
  );
}
