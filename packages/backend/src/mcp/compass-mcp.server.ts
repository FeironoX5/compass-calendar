import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { ZoneListQuerySchema } from "@core/types/zone.contracts";
import { assertBillingAllowsWrites } from "@backend/billing/billing.guard";
import { listCalendarsFromSync } from "@backend/calendar/controllers/calendar.controller";
import { CONFIG } from "@backend/common/constants/config.constants";
import { assertCloudMutationsAllowed } from "@backend/common/services/sync-service/cloud-mutation-mode";
import {
  createFromSync,
  deleteFromSync,
  readAllFromSync,
  replaceFromSync,
} from "@backend/event/controllers/event.controller";
import userMetadataService from "@backend/user/services/user-metadata.service";
import { mapZoneRecord } from "@backend/zone/zone.mapper";
import { zoneRepository } from "@backend/zone/zone.repository";
import {
  type CompassMcpDependencies,
  CompassMcpService,
} from "./compass-mcp.service";

const DateTimeSchema = z.string().datetime({ offset: true });
const EventIdSchema = z.string().trim().min(1).max(1024);
const EventFieldsSchema = {
  title: z.string().trim().min(1).max(1024),
  description: z.string().max(16_384).default(""),
  location: z.string().max(4096).default(""),
  start: DateTimeSchema,
  end: DateTimeSchema,
};
const TodayInputSchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});
const CalendarEventsInputSchema = z.object({
  calendar: z.enum(["todoist", "log"]),
  start: DateTimeSchema,
  end: DateTimeSchema,
});
const LogCreateInputSchema = z.object(EventFieldsSchema);
const LogUpdateInputSchema = z.object({
  eventId: EventIdSchema,
  expectedStart: DateTimeSchema,
  ...EventFieldsSchema,
});
const LogDeleteInputSchema = z.object({
  eventId: EventIdSchema,
  expectedStart: DateTimeSchema,
});

const DATE_TIME_PROPERTY = { type: "string", format: "date-time" } as const;
const EVENT_FIELDS_PROPERTIES = {
  title: { type: "string", minLength: 1, maxLength: 1024 },
  description: { type: "string", maxLength: 16_384 },
  location: { type: "string", maxLength: 4096 },
  start: DATE_TIME_PROPERTY,
  end: DATE_TIME_PROPERTY,
} as const;

const TOOL_DEFINITIONS = [
  {
    name: "compass_today",
    title: "Compass day context",
    description:
      "Read Todoist and Log calendar events plus Morgen-style frames for a local day.",
    inputSchema: {
      type: "object" as const,
      properties: {
        date: {
          type: "string",
          pattern: "^\\d{4}-\\d{2}-\\d{2}$",
          description: "Local date in YYYY-MM-DD; defaults to today.",
        },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: "compass_calendar_events",
    title: "Compass calendar events",
    description: "Read events from either the Todoist or Log calendar.",
    inputSchema: {
      type: "object" as const,
      properties: {
        calendar: { type: "string", enum: ["todoist", "log"] },
        start: DATE_TIME_PROPERTY,
        end: DATE_TIME_PROPERTY,
      },
      required: ["calendar", "start", "end"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: "compass_log_create",
    title: "Create Compass Log entry",
    description:
      "Create a standalone timed entry in the selected Log calendar. Never writes to Todoist.",
    inputSchema: {
      type: "object" as const,
      properties: EVENT_FIELDS_PROPERTIES,
      required: ["title", "start", "end"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false },
  },
  {
    name: "compass_log_update",
    title: "Update Compass Log entry",
    description:
      "Update a standalone Log entry after verifying its previously read start time.",
    inputSchema: {
      type: "object" as const,
      properties: {
        eventId: { type: "string", minLength: 1, maxLength: 1024 },
        expectedStart: DATE_TIME_PROPERTY,
        ...EVENT_FIELDS_PROPERTIES,
      },
      required: ["eventId", "expectedStart", "title", "start", "end"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: true },
  },
  {
    name: "compass_log_delete",
    title: "Delete Compass Log entry",
    description:
      "Delete a standalone Log entry after verifying its previously read start time.",
    inputSchema: {
      type: "object" as const,
      properties: {
        eventId: { type: "string", minLength: 1, maxLength: 1024 },
        expectedStart: DATE_TIME_PROPERTY,
      },
      required: ["eventId", "expectedStart"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: true },
  },
] as const;

const textResult = (value: unknown) => ({
  content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }],
});

const errorResult = (error: unknown) => ({
  isError: true as const,
  content: [
    {
      type: "text" as const,
      text: error instanceof Error ? error.message : "Compass MCP failed",
    },
  ],
});

const execute = async (operation: () => Promise<unknown>) => {
  try {
    return textResult(await operation());
  } catch (error: unknown) {
    return errorResult(error);
  }
};

const productionDependencies: CompassMcpDependencies = {
  now: () => new Date(),
  getLogCalendarId: async (userId) =>
    (await userMetadataService.getUserPreferences(userId)).logCalendarId,
  listCalendars: async (userId) =>
    (await listCalendarsFromSync(userId)).calendars,
  listEvents: readAllFromSync,
  listZones: async (userId, query) =>
    (await zoneRepository.list(userId, ZoneListQuerySchema.parse(query))).map(
      mapZoneRecord,
    ),
  beforeWrite: async (userId) => {
    assertCloudMutationsAllowed();
    await assertBillingAllowsWrites(userId);
  },
  createEvent: createFromSync,
  replaceEvent: replaceFromSync,
  deleteEvent: deleteFromSync,
};

const compassService = new CompassMcpService(
  {
    userId: CONFIG.MCP_USER_ID ?? new ObjectId().toHexString(),
    timeZone: CONFIG.MCP_TIME_ZONE,
    todoistCalendarName: CONFIG.MCP_TODOIST_CALENDAR_NAME,
    logCalendarName: CONFIG.MCP_LOG_CALENDAR_NAME,
  },
  productionDependencies,
);

export const createCompassMcpServer = (): Server => {
  const server = new Server(
    { name: "compass-dj", version: "1.0.0" },
    { capabilities: { tools: {} } },
  );

  server.setRequestHandler(ListToolsRequestSchema, () => ({
    tools: [...TOOL_DEFINITIONS],
  }));
  server.setRequestHandler(CallToolRequestSchema, (request) => {
    const args = request.params.arguments ?? {};
    switch (request.params.name) {
      case "compass_today":
        return execute(async () => {
          const input = TodayInputSchema.parse(args);
          return compassService.getDayContext(input.date);
        });
      case "compass_calendar_events":
        return execute(async () => {
          const input = CalendarEventsInputSchema.parse(args);
          return compassService.getCalendarEvents(input);
        });
      case "compass_log_create":
        return execute(async () => {
          const input = LogCreateInputSchema.parse(args);
          return compassService.createLogEntry(input);
        });
      case "compass_log_update":
        return execute(async () => {
          const input = LogUpdateInputSchema.parse(args);
          return compassService.updateLogEntry(input);
        });
      case "compass_log_delete":
        return execute(async () => {
          const input = LogDeleteInputSchema.parse(args);
          return compassService.deleteLogEntry(input);
        });
      default:
        return errorResult(
          new Error(`Unknown Compass tool: ${request.params.name}`),
        );
    }
  });

  return server;
};
