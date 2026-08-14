import { type EventId } from "@core/types/domain-primitives";
import {
  type CreateEventInput,
  type EventListQuery,
} from "@core/types/event-command.contracts";
import { createMockEvent } from "@web/__tests__/utils/factories/event.factory";
import { type EventApi } from "@web/events/event.api";
import { RemoteEventRepository } from "./remote.event.repository";
import { beforeEach, describe, expect, it, mock } from "bun:test";

const api = {
  create: mock(),
  list: mock(),
  replace: mock(),
  delete: mock(),
} satisfies Record<keyof typeof EventApi, ReturnType<typeof mock>>;

const repository = new RemoteEventRepository(api as unknown as typeof EventApi);

describe("RemoteEventRepository", () => {
  beforeEach(() => {
    for (const operation of Object.values(api)) operation.mockClear();
  });

  it("passes list and create through to the API", async () => {
    const event = createMockEvent();
    const query = {
      kind: "range",
      start: "2026-08-01T00:00:00.000Z",
      end: "2026-09-01T00:00:00.000Z",
    } as EventListQuery;
    const input: CreateEventInput = {
      calendarId: event.calendarId,
      content: event.content as CreateEventInput["content"],
      schedule: event.schedule,
      recurrence: { kind: "single" },
    };
    api.list.mockResolvedValue([event]);
    api.create.mockResolvedValue(event);

    await expect(repository.list(query)).resolves.toEqual([event]);
    await expect(repository.create(input)).resolves.toEqual(event);
    expect(api.list).toHaveBeenCalledWith(query);
    expect(api.create).toHaveBeenCalledWith(input);
  });

  it("passes replace and delete through to the API", async () => {
    const event = createMockEvent();
    const input = {
      content: event.content as CreateEventInput["content"],
      schedule: event.schedule,
      recurrence: { kind: "preserve" as const },
      scope: "this" as const,
    };
    api.replace.mockResolvedValue(event);
    api.delete.mockResolvedValue(undefined);

    await expect(repository.replace(event.id, input)).resolves.toEqual(event);
    await expect(
      repository.delete("event-1" as EventId, "all"),
    ).resolves.toBeUndefined();
    expect(api.replace).toHaveBeenCalledWith(event.id, input);
    expect(api.delete).toHaveBeenCalledWith("event-1", "all");
  });
});
