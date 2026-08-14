import { ObjectId } from "mongodb";
import { DateTimeSchema } from "@core/types/domain-primitives";
import { ZoneListQuerySchema } from "@core/types/zone.contracts";
import {
  cleanupCollections,
  cleanupTestDb,
  setupTestDb,
} from "@backend/__tests__/helpers/mock.db.setup";
import { Collections } from "@backend/common/constants/collections";
import mongoService from "@backend/common/services/mongo.service";
import { ZoneRecordSchema } from "./zone.record";
import { zoneRepository } from "./zone.repository";
import { afterAll, beforeEach, describe, expect, it } from "bun:test";

const range = ZoneListQuerySchema.parse({
  start: DateTimeSchema.parse("2026-08-13T00:00:00.000Z"),
  end: DateTimeSchema.parse("2026-08-14T00:00:00.000Z"),
});

const recordFor = (userId: ObjectId) =>
  ZoneRecordSchema.parse({
    _id: new ObjectId(),
    userId,
    title: "Deep work",
    color: "blue",
    schedule: {
      kind: "timed",
      start: new Date("2026-08-13T09:00:00.000Z"),
      end: new Date("2026-08-13T11:00:00.000Z"),
      timeZone: "Europe/Moscow",
    },
    recurrence: { kind: "series", rules: ["RRULE:FREQ=WEEKLY;BYDAY=TH"] },
    createdAt: new Date("2026-08-01T00:00:00.000Z"),
    updatedAt: null,
  });

describe("ZoneRepository", () => {
  beforeEach(() => setupTestDb(import.meta.url));
  beforeEach(cleanupCollections);
  afterAll(cleanupTestDb);

  it("persists local zone fields and isolates them by owner", async () => {
    const owner = new ObjectId();
    const otherUser = new ObjectId();
    const record = recordFor(owner);
    await zoneRepository.create(record);

    const owned = await zoneRepository.list(owner, range);
    const hidden = await zoneRepository.list(otherUser, range);

    expect(owned).toHaveLength(1);
    expect(owned[0]).toMatchObject({
      title: "Deep work",
      color: "blue",
      recurrence: { kind: "series" },
    });
    expect(hidden).toEqual([]);
  });

  it("lists every owned zone definition without materializing occurrences", async () => {
    const owner = new ObjectId();
    const otherUser = new ObjectId();
    const ownedRecord = recordFor(owner);
    const otherRecord = recordFor(otherUser);
    await zoneRepository.create(ownedRecord);
    await zoneRepository.create(otherRecord);

    const definitions = await zoneRepository.listAll(owner);

    expect(definitions).toHaveLength(1);
    expect(definitions[0]?._id).toEqual(ownedRecord._id);
    expect(definitions[0]?.recurrence).toEqual(ownedRecord.recurrence);
  });

  it("replaces and deletes only an owned zone", async () => {
    const owner = new ObjectId();
    const record = recordFor(owner);
    await zoneRepository.create(record);
    await mongoService.db
      .collection(Collections.ZONE)
      .updateOne({ _id: record._id }, { $set: { calendarId: new ObjectId() } });

    const updated = await zoneRepository.replace(record._id, owner, {
      title: "Exercise",
      color: "coral",
      schedule: record.schedule,
      recurrence: { kind: "single" },
      updatedAt: new Date("2026-08-13T12:00:00.000Z"),
    });

    expect(updated?.title).toBe("Exercise");
    expect(
      await mongoService.db
        .collection(Collections.ZONE)
        .findOne({ _id: record._id }),
    ).not.toHaveProperty("calendarId");
    expect(await zoneRepository.delete(record._id, new ObjectId())).toBe(false);
    expect(await zoneRepository.delete(record._id, owner)).toBe(true);
  });
});
