import Dexie, { type Table } from "dexie";
import {
  deleteCompassLocalDb,
  extractDataFromLegacySchema,
  isPrimaryKeyUpgradeError,
} from "./legacy-primary-key.migration";
import {
  type MigrationRecord,
  type OfflineDataStore,
  type StoredTask,
} from "./offline-data.store";

/**
 * Dexie database schema for Compass local storage.
 *
 * Schema versioning is handled by Dexie's built-in version() method.
 */
class CompassDB extends Dexie {
  // The Tasks feature was removed (2026-07). This table is intentionally kept
  // in the version chain so existing task rows are preserved (never dropped)
  // and users can recover their data via the "Export my data" command.
  tasks!: Table<StoredTask, string>;
  _migrations!: Table<MigrationRecord, string>;

  constructor() {
    super("compass-local");

    // Version 1: events table only
    this.version(1).stores({
      events: "_id, startDate, endDate, isSomeday",
    });

    // Version 2: add tasks table
    this.version(2).stores({
      events: "_id, startDate, endDate, isSomeday",
      tasks: "_id, dateKey, status, order",
    });

    // Version 3: add migrations tracking table
    this.version(3).stores({
      events: "_id, startDate, endDate, isSomeday",
      tasks: "_id, dateKey, status, order",
      _migrations: "id",
    });

    // Historical schema retained in the version chain so Dexie can upgrade
    // existing databases before version 6 removes the events table.
    this.version(4).stores({
      events:
        "id, event.schedule.kind, event.schedule.start, event.schedule.end",
      tasks: "_id, dateKey, status, order",
      _migrations: "id",
    });

    this.version(5).stores({
      events:
        "id, event.schedule.kind, event.schedule.start, event.schedule.end",
      tasks: "_id, dateKey, status, order",
      _migrations: "id",
    });

    // Version 6 removes browser-local calendars/events. Google is the sole
    // calendar source; IndexedDB remains only for legacy task recovery.
    this.version(6).stores({
      events: null,
      tasks: "_id, dateKey, status, order",
      _migrations: "id",
    });
  }
}

/**
 * IndexedDB implementation of OfflineDataStore using Dexie.
 *
 * This store encapsulates all IndexedDB-specific logic, including:
 * - Schema versioning via Dexie
 * - Dexie transaction management
 * - Query optimization using indexes
 */
export class IndexedDbOfflineDataStore implements OfflineDataStore {
  private db = new CompassDB();
  private initialized = false;

  async initialize(): Promise<void> {
    if (this.initialized && this.db.isOpen()) {
      return;
    }

    try {
      await this.db.open();
    } catch (error) {
      if (!isPrimaryKeyUpgradeError(error)) {
        throw error;
      }

      await this.migrateFromLegacySchema();
    }

    this.initialized = true;
  }

  /**
   * Handle UpgradeError from a legacy DB whose primary key(s) Dexie cannot
   * rename in place: tasks used "id" instead of "_id". Read data with the
   * legacy schema, delete the DB, re-open it, and re-insert retained tasks.
   */
  private async migrateFromLegacySchema(): Promise<void> {
    const { tasks, migrations } = await extractDataFromLegacySchema();
    await deleteCompassLocalDb();
    await this.db.open();

    if (tasks.length > 0 || migrations.length > 0) {
      await this.db.transaction(
        "rw",
        this.db.tasks,
        this.db._migrations,
        async () => {
          if (tasks.length > 0) {
            await this.db.tasks.bulkPut(tasks);
          }
          if (migrations.length > 0) {
            await this.db._migrations.bulkPut(migrations);
          }
        },
      );
      // biome-ignore lint/suspicious/noConsole: Preserve local migration summary output.
      console.log(
        `[Migration] Migrated ${tasks.length} tasks from legacy schema`,
      );
    }
  }

  isReady(): boolean {
    return this.initialized && this.db.isOpen();
  }

  close(): void {
    this.db.close();
    this.initialized = false;
  }

  // ─── Task Recovery ─────────────────────────────────────────────────────────

  async getAllTasks(): Promise<StoredTask[]> {
    return this.db.tasks.toArray();
  }

  async getTaskCount(): Promise<number> {
    return this.db.tasks.count();
  }

  async clearAllTasks(): Promise<void> {
    await this.db.tasks.clear();
  }

  // ─── Migration Tracking ────────────────────────────────────────────────────

  async getMigrationRecords(): Promise<MigrationRecord[]> {
    return this.db._migrations.toArray();
  }

  async setMigrationRecord(id: string): Promise<void> {
    await this.db._migrations.put({
      id,
      completedAt: new Date().toISOString(),
    });
  }
}
