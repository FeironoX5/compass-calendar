import { UtilDriver } from "@backend/__tests__/drivers/util.driver";
import { seedGoogleCalendar } from "@backend/__tests__/helpers/event-propagation.test-helpers";
import {
  cleanupCollections,
  cleanupTestDb,
  setupTestDb,
} from "@backend/__tests__/helpers/mock.db.setup";
import { CalendarRecordSchema } from "@backend/calendar/calendar.record";
import calendarService from "@backend/calendar/services/calendar.service";
import { afterAll, beforeEach, describe, expect, it } from "bun:test";

describe("CalendarService", () => {
  beforeEach(() => setupTestDb(import.meta.url));
  beforeEach(cleanupCollections);
  afterAll(cleanupTestDb);

  describe("list", () => {
    it("returns every calendar owned by the user", async () => {
      const { user } = await UtilDriver.setupTestUser();

      await seedGoogleCalendar(user._id);

      const calendars = await calendarService.list(user._id.toString());

      expect(calendars).toHaveLength(1);
      calendars.forEach((record) => {
        expect(CalendarRecordSchema.safeParse(record).success).toBe(true);
      });
    });
  });

  describe("deleteAllByUser", () => {
    it("removes every calendar for the user", async () => {
      const { user } = await UtilDriver.setupTestUser();
      await seedGoogleCalendar(user._id);

      const result = await calendarService.deleteAllByUser(user._id);

      expect(result.deletedCount).toBeGreaterThan(0);
      const remaining = await calendarService.list(user._id.toString());
      expect(remaining).toHaveLength(0);
    });
  });
});
