import { createMockOfflineDataStore } from "@web/__tests__/utils/storage/mock-offline-data-store.util";
import {
  runAllMigrations,
  runDataMigrations,
  runExternalMigrations,
} from "@web/common/storage/migrations/migrations";
import { describe, expect, it } from "bun:test";

describe("storage migrations", () => {
  it("has no calendar-data migrations", async () => {
    const store = createMockOfflineDataStore();

    await expect(runDataMigrations(store)).resolves.toBeUndefined();
    await expect(runExternalMigrations(store)).resolves.toBeUndefined();
    await expect(runAllMigrations(store)).resolves.toBeUndefined();
    expect(store.setMigrationRecord).not.toHaveBeenCalled();
  });
});
