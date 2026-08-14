import userEvent from "@testing-library/user-event";
import { rest } from "msw";
import {
  CalendarIdSchema,
  DateTimeSchema,
  ZoneIdSchema,
} from "@core/types/domain-primitives";
import { ZoneSchema } from "@core/types/zone.contracts";
import {
  cleanup,
  render,
  screen,
  waitFor,
} from "@web/__tests__/__mocks__/mock.render";
import { server } from "@web/__tests__/__mocks__/server/mock.server";
import {
  calendarToolActions,
  useCalendarToolStore,
} from "@web/calendar-tools/calendar-tool.store";
import { ENV_WEB } from "@web/common/constants/env.constants";
import {
  useZoneEditorStore,
  zoneEditorActions,
} from "@web/zones/zone-editor.store";
import { ZoneManagerCard } from "./ZoneManagerCard";
import { afterEach, describe, expect, it } from "bun:test";
import "@testing-library/jest-dom";

const zone = ZoneSchema.parse({
  id: ZoneIdSchema.parse("bbbbbbbbbbbbbbbbbbbbbbbb"),
  calendarId: CalendarIdSchema.parse("aaaaaaaaaaaaaaaaaaaaaaaa"),
  title: "Deep work",
  color: "indigo",
  schedule: {
    kind: "timed",
    start: DateTimeSchema.parse("2026-08-14T09:00:00.000Z"),
    end: DateTimeSchema.parse("2026-08-14T11:00:00.000Z"),
    timeZone: "UTC",
  },
  recurrence: { kind: "series", rules: ["RRULE:FREQ=WEEKLY;BYDAY=FR"] },
  createdAt: DateTimeSchema.parse("2026-08-01T00:00:00.000Z"),
  updatedAt: null,
});

afterEach(() => {
  cleanup();
  zoneEditorActions.close();
  calendarToolActions.setMode("edit");
});

describe("ZoneManagerCard", () => {
  it("lists every saved definition and opens it for editing", async () => {
    const user = userEvent.setup();
    server.use(
      rest.get(`${ENV_WEB.API_BASEURL}/zone`, (request, response, context) => {
        expect(request.url.search).toBe("");
        return response(context.json({ zones: [zone] }));
      }),
    );

    render(<ZoneManagerCard />);

    const edit = await screen.findByRole("button", {
      name: "Edit zone Deep work",
    });
    expect(screen.getByText("Aug 14 · 09:00–11:00")).toBeInTheDocument();

    await user.click(edit);

    await waitFor(() => {
      expect(useZoneEditorStore.getState()).toMatchObject({
        kind: "edit",
        zone: { id: zone.id },
      });
    });
  });

  it("activates Create zone from the card", async () => {
    const user = userEvent.setup();
    server.use(
      rest.get(`${ENV_WEB.API_BASEURL}/zone`, (_request, response, context) =>
        response(context.json({ zones: [] })),
      ),
    );
    render(<ZoneManagerCard />);

    await user.click(screen.getByRole("button", { name: "Create zone" }));

    expect(useCalendarToolStore.getState().mode).toBe("zone");
  });
});
