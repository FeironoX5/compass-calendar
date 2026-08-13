import { PlusIcon, TrashIcon } from "@phosphor-icons/react";
import {
  type ChangeEvent,
  type FormEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { type Calendar } from "@core/types/calendar.contracts";
import {
  createCalendarSet,
  deleteCalendarSet,
  useCalendarSets,
} from "@web/calendars/calendar-sets.store";
import {
  applyCalendarSetVisibility,
  useHiddenCalendarIds,
} from "@web/calendars/calendar-visibility.store";
import { showErrorToast } from "@web/common/utils/toast/error-toast.util";

const ALL_CALENDARS_VALUE = "all";
const CUSTOM_CALENDARS_VALUE = "custom";
const CALENDAR_SET_FAILURE_MESSAGE = "Couldn't update calendar sets.";

interface CalendarSetPickerProps {
  calendars: readonly Calendar[];
}

function haveSameCalendarIds(
  savedIds: readonly string[],
  visibleIds: ReadonlySet<string>,
  availableIds: ReadonlySet<string>,
): boolean {
  const availableSavedIds = new Set(
    savedIds.filter((calendarId) => availableIds.has(calendarId)),
  );
  if (availableSavedIds.size !== visibleIds.size) return false;
  return [...visibleIds].every((calendarId) =>
    availableSavedIds.has(calendarId),
  );
}

export function CalendarSetPicker({ calendars }: CalendarSetPickerProps) {
  const calendarSets = useCalendarSets();
  const hiddenCalendarIds = useHiddenCalendarIds();
  const [isCreating, setIsCreating] = useState(false);
  const [name, setName] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const selectId = useId();
  const nameInputId = useId();
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isCreating) nameInputRef.current?.focus();
  }, [isCreating]);

  if (calendars.length < 2 && calendarSets.length === 0) return null;

  const availableCalendarIds = new Set(
    calendars.map((calendar) => calendar.id),
  );
  const visibleCalendarIds = new Set(
    calendars
      .filter((calendar) => !hiddenCalendarIds.has(calendar.id))
      .map((calendar) => calendar.id),
  );
  const matchingSet = calendarSets.find((calendarSet) =>
    haveSameCalendarIds(
      calendarSet.calendarIds,
      visibleCalendarIds,
      availableCalendarIds,
    ),
  );
  const allCalendarsVisible =
    visibleCalendarIds.size === availableCalendarIds.size;
  const selectedValue =
    matchingSet?.id ??
    (allCalendarsVisible ? ALL_CALENDARS_VALUE : CUSTOM_CALENDARS_VALUE);

  const showFailure = () => {
    showErrorToast(CALENDAR_SET_FAILURE_MESSAGE);
    setErrorMessage(CALENDAR_SET_FAILURE_MESSAGE);
  };

  const applyVisibleCalendarIds = (visibleIds: ReadonlySet<string>) => {
    const saved = applyCalendarSetVisibility(
      calendars.map((calendar) => calendar.id),
      visibleIds,
    );
    if (!saved) showFailure();
  };

  const selectCalendarSet = (event: ChangeEvent<HTMLSelectElement>) => {
    const calendarSetId = event.currentTarget.value;
    setErrorMessage("");

    if (calendarSetId === ALL_CALENDARS_VALUE) {
      applyVisibleCalendarIds(availableCalendarIds);
      return;
    }
    if (calendarSetId === CUSTOM_CALENDARS_VALUE) return;

    const calendarSet = calendarSets.find(
      (candidate) => candidate.id === calendarSetId,
    );
    if (calendarSet) {
      applyVisibleCalendarIds(new Set(calendarSet.calendarIds));
    }
  };

  const saveCalendarSet = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorMessage("Enter a name for this calendar set.");
      return;
    }
    if (
      calendarSets.some(
        (calendarSet) =>
          calendarSet.name.toLocaleLowerCase() ===
          trimmedName.toLocaleLowerCase(),
      )
    ) {
      setErrorMessage("A calendar set with this name already exists.");
      return;
    }

    const created = createCalendarSet(trimmedName, [...visibleCalendarIds]);
    if (!created) {
      showFailure();
      return;
    }

    setName("");
    setErrorMessage("");
    setIsCreating(false);
  };

  const removeMatchingSet = () => {
    if (!matchingSet) return;
    if (!deleteCalendarSet(matchingSet.id)) {
      showFailure();
      return;
    }
    setErrorMessage("");
  };

  const cancelCreate = () => {
    setIsCreating(false);
    setName("");
    setErrorMessage("");
  };

  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="sr-only">Calendar sets</legend>
      <div className="flex items-center gap-1">
        <label className="sr-only" htmlFor={selectId}>
          Calendar set
        </label>
        <select
          className="c-focus-ring min-w-0 flex-1 rounded border border-border bg-surface px-2 py-1 text-text text-xs"
          id={selectId}
          onChange={selectCalendarSet}
          value={selectedValue}
        >
          {selectedValue === CUSTOM_CALENDARS_VALUE ? (
            <option value={CUSTOM_CALENDARS_VALUE}>Custom</option>
          ) : null}
          <option value={ALL_CALENDARS_VALUE}>All calendars</option>
          {calendarSets.map((calendarSet) => (
            <option key={calendarSet.id} value={calendarSet.id}>
              {calendarSet.name}
            </option>
          ))}
        </select>
        <button
          aria-label="Save current calendars as a set"
          className="c-focus-ring flex size-7 shrink-0 items-center justify-center rounded text-text-muted hover:bg-surface-panel hover:text-text disabled:cursor-not-allowed disabled:opacity-40"
          disabled={Boolean(matchingSet) || isCreating}
          onClick={() => {
            setIsCreating(true);
            setErrorMessage("");
          }}
          title={
            matchingSet
              ? "This calendar selection is already saved"
              : "Save current calendars as a set"
          }
          type="button"
        >
          <PlusIcon aria-hidden="true" size={16} />
        </button>
        {matchingSet ? (
          <button
            aria-label={`Delete ${matchingSet.name} calendar set`}
            className="c-focus-ring flex size-7 shrink-0 items-center justify-center rounded text-text-muted hover:bg-surface-panel hover:text-error"
            onClick={removeMatchingSet}
            title={`Delete ${matchingSet.name}`}
            type="button"
          >
            <TrashIcon aria-hidden="true" size={15} />
          </button>
        ) : null}
      </div>

      {isCreating ? (
        <form className="flex items-center gap-1" onSubmit={saveCalendarSet}>
          <label className="sr-only" htmlFor={nameInputId}>
            Calendar set name
          </label>
          <input
            className="c-focus-ring min-w-0 flex-1 rounded border border-border bg-surface px-2 py-1 text-text text-xs placeholder:text-text-muted"
            id={nameInputId}
            maxLength={40}
            onChange={(event) => setName(event.currentTarget.value)}
            placeholder="Set name"
            ref={nameInputRef}
            value={name}
          />
          <button
            className="c-focus-ring rounded px-2 py-1 text-accent text-xs hover:bg-surface-panel"
            type="submit"
          >
            Save
          </button>
          <button
            className="c-focus-ring rounded px-2 py-1 text-text-muted text-xs hover:bg-surface-panel hover:text-text"
            onClick={cancelCreate}
            type="button"
          >
            Cancel
          </button>
        </form>
      ) : null}

      <span aria-live="polite" className="text-error text-xs" role="status">
        {errorMessage}
      </span>
    </fieldset>
  );
}
