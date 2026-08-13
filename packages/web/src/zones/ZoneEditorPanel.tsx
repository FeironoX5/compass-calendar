import classNames from "classnames";
import fastDeepEqual from "fast-deep-equal/react";
import {
  type Dispatch,
  type FormEvent,
  type SetStateAction,
  useRef,
  useState,
} from "react";
import { DateTimeSchema, TimeZoneSchema } from "@core/types/domain-primitives";
import { type EventColorSlot } from "@core/types/event-color.contracts";
import { type ZoneRecurrence } from "@core/types/zone.contracts";
import dayjs from "@core/util/date/dayjs";
import { useCalendarLookup } from "@web/calendars/useCalendarLookup";
import { useEventPalette } from "@web/common/styles/theme.util";
import { type SelectOption } from "@web/common/types/component.types";
import {
  getBrowserTimeZone,
  getTimeOptionByValue,
} from "@web/common/utils/datetime/web.date.util";
import {
  Focusable,
  INPUT_RESET_CLASSNAME,
} from "@web/components/Focusable/Focusable";
import { type GridEventDraft } from "@web/events/event-draft.types";
import {
  createGridEventDraft,
  timedGridSchedule,
} from "@web/events/grid-event-draft.adapter";
import { isFloatingLayerOpen } from "@web/shortcuts/floating-layer";
import { useAppShortcut } from "@web/shortcuts/useAppShortcut";
import { ActionsMenu } from "@web/views/Forms/ActionsMenu/ActionsMenu";
import { TimePickers } from "@web/views/Forms/EventForm/DateControlsSection/DateTimeSection/TimePicker/TimePickers";
import { RecurrenceSection } from "@web/views/Forms/EventForm/DateControlsSection/RecurrenceSection/RecurrenceSection";
import { DeleteMenuButton } from "@web/views/Forms/EventForm/DeleteMenuButton";
import { DiscardUnsavedChangesDialog } from "@web/views/Forms/EventForm/DiscardUnsavedChangesDialog";
import { EventColorPicker } from "@web/views/Forms/EventForm/EventColorPicker/EventColorPicker";
import { SaveSection } from "@web/views/Forms/EventForm/SaveSection";
import { TitleActionsRow } from "@web/views/Forms/EventForm/TitleActionsRow";
import { EventFormShell } from "@web/views/Forms/EventFormShell";
import { useZoneMutations } from "./zone.query";
import {
  useZoneEditorStore,
  type ZoneEditorState,
  zoneEditorActions,
} from "./zone-editor.store";

type NewGridEventDraft = Extract<GridEventDraft, { kind: "create" }>;
type OpenZoneEditorState = Exclude<ZoneEditorState, { kind: "closed" }>;
type TimedGridScheduleDraft = Extract<
  GridEventDraft["values"]["schedule"],
  { kind: "timed" }
>;

const FormCard = ({ children }: { children: React.ReactNode }) => (
  <div className="flex flex-col gap-2.5 rounded-md bg-surface-overlay p-3">
    {children}
  </div>
);

function createInitialDraft(state: OpenZoneEditorState): NewGridEventDraft {
  const source =
    state.kind === "edit"
      ? {
          calendarId: state.zone.calendarId,
          color: state.zone.color,
          end: new Date(state.zone.schedule.end),
          recurrence: state.zone.recurrence,
          start: new Date(state.zone.schedule.start),
          title: state.zone.title,
        }
      : {
          calendarId: state.calendarId,
          color: "blue" as const,
          end: state.end,
          recurrence: { kind: "single" as const },
          start: state.start,
          title: "Focus zone",
        };
  const draft = createGridEventDraft(
    timedGridSchedule(source.start, source.end),
    undefined,
    source.calendarId,
  );
  if (draft.kind !== "create") {
    throw new Error("A zone editor must start from a create draft");
  }

  return {
    ...draft,
    values: {
      ...draft.values,
      title: source.title,
      color: source.color,
      recurrence:
        source.recurrence.kind === "series"
          ? { kind: "series", rules: [...source.recurrence.rules] }
          : { kind: "single" },
    },
  };
}

function getTimedSchedule(draft: NewGridEventDraft): TimedGridScheduleDraft {
  if (draft.values.schedule.kind !== "timed") {
    throw new Error("Zones require a timed schedule");
  }
  return draft.values.schedule;
}

export function ZoneEditorPanel() {
  const state = useZoneEditorStore();
  if (state.kind === "closed") return null;

  const key =
    state.kind === "edit"
      ? state.zone.id
      : `${state.start.toISOString()}-${state.end.toISOString()}`;
  return <ZoneEditor key={key} state={state} />;
}

function ZoneEditor({ state }: { state: OpenZoneEditorState }) {
  const initialDraftRef = useRef<NewGridEventDraft>(createInitialDraft(state));
  const [draft, setDraft] = useState(initialDraftRef.current);
  const [isDiscardConfirmOpen, setIsDiscardConfirmOpen] = useState(false);
  const [startTime, setStartTime] = useState<SelectOption<string>>(() =>
    getTimeOptionByValue(dayjs(getTimedSchedule(draft).start)),
  );
  const [endTime, setEndTime] = useState<SelectOption<string>>(() =>
    getTimeOptionByValue(dayjs(getTimedSchedule(draft).end)),
  );
  const { create, replace, remove } = useZoneMutations();
  const calendarLookup = useCalendarLookup();
  const { base: zoneColor } = useEventPalette(draft.values.color ?? "blue");
  const schedule = getTimedSchedule(draft);
  const calendarId = draft.values.calendarId;
  const title = draft.values.title.trim();
  const isPending = create.isPending || replace.isPending || remove.isPending;
  const isDirty = !fastDeepEqual(draft, initialDraftRef.current);

  const setRecurrenceDraft: Dispatch<SetStateAction<GridEventDraft | null>> = (
    update,
  ) => {
    const next = typeof update === "function" ? update(draft) : update;
    if (next?.kind === "create") setDraft(next);
  };

  const setTimedDraft = (next: GridEventDraft) => {
    if (next.kind === "create" && next.values.schedule.kind === "timed") {
      setDraft(next);
    }
  };

  const close = () => zoneEditorActions.close();
  const requestClose = () => {
    if (state.kind === "edit" && isDirty) {
      setIsDiscardConfirmOpen(true);
      return;
    }
    close();
  };

  const save = () => {
    if (!calendarId || !title || isPending) return;

    const input = {
      calendarId,
      title,
      color: (draft.values.color ?? "blue") as EventColorSlot,
      schedule: {
        kind: "timed" as const,
        start: DateTimeSchema.parse(dayjs(schedule.start).toISOString()),
        end: DateTimeSchema.parse(dayjs(schedule.end).toISOString()),
        timeZone: TimeZoneSchema.parse(
          schedule.timeZone ?? getBrowserTimeZone(),
        ),
      },
      recurrence: draft.values.recurrence as ZoneRecurrence,
    };

    if (state.kind === "create") {
      create.mutate(input, { onSuccess: close });
      return;
    }

    replace.mutate({ id: state.zone.id, input }, { onSuccess: close });
  };

  useAppShortcut(
    "Escape",
    (event) => {
      if (isFloatingLayerOpen()) return;
      event.preventDefault();
      requestClose();
    },
    { ignoreInputs: false },
  );
  useAppShortcut(
    "Shift+Escape",
    (event) => {
      if (isFloatingLayerOpen()) return;
      event.preventDefault();
      close();
    },
    { ignoreInputs: false },
  );
  useAppShortcut(
    "Mod+Enter",
    (event) => {
      event.preventDefault();
      save();
    },
    { ignoreInputs: false },
  );

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    save();
  };

  return (
    <>
      <EventFormShell
        aria-label={state.kind === "create" ? "New zone" : "Edit zone"}
        name="zone-editor-form"
        onMouseDown={(event) => event.stopPropagation()}
        onSubmit={onSubmit}
      >
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 pb-4 [scrollbar-gutter:stable]">
          <TitleActionsRow
            title={
              <Focusable
                Component="input"
                className={classNames(
                  INPUT_RESET_CLASSNAME,
                  "w-full bg-transparent font-semibold text-xl",
                )}
                aria-label="Zone name"
                autoFocus
                maxLength={200}
                name="Zone name"
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    values: {
                      ...current.values,
                      title: event.target.value,
                    },
                  }))
                }
                placeholder="Zone name"
                underlineColor={zoneColor}
                value={draft.values.title}
                withUnderline
              />
            }
            actions={
              state.kind === "edit" ? (
                <ActionsMenu id="zone-editor-action-menu">
                  {(closeMenu) => (
                    <DeleteMenuButton
                      subject="Zone"
                      onClick={() => {
                        closeMenu();
                        remove.mutate(state.zone.id, { onSuccess: close });
                      }}
                    />
                  )}
                </ActionsMenu>
              ) : null
            }
          />

          <FormCard>
            <fieldset
              aria-label="Zone schedule"
              className="min-w-0 border-0 p-0"
            >
              <TimePickers
                draft={draft}
                endTime={endTime}
                selectedEndDate={schedule.end}
                selectedStartDate={schedule.start}
                setDraft={setTimedDraft}
                setEndTime={setEndTime}
                setStartTime={setStartTime}
                startTime={startTime}
              />
            </fieldset>
            <RecurrenceSection draft={draft} setDraft={setRecurrenceDraft} />
          </FormCard>

          <FormCard>
            <p className="text-text-muted text-xs">
              Calendar:{" "}
              {(calendarId ? calendarLookup.get(calendarId)?.name : null) ??
                "Unknown calendar"}
            </p>
            <EventColorPicker
              legend="Zone color"
              name="zone-color"
              value={draft.values.color}
              onChange={(color) =>
                setDraft((current) => ({
                  ...current,
                  values: {
                    ...current.values,
                    color: color ?? "blue",
                  },
                }))
              }
            />
          </FormCard>
        </div>

        <SaveSection disabled={!title || isPending} onSubmit={save} />
      </EventFormShell>
      <DiscardUnsavedChangesDialog
        isOpen={isDiscardConfirmOpen}
        onCancel={() => setIsDiscardConfirmOpen(false)}
        onDiscard={close}
      />
    </>
  );
}
