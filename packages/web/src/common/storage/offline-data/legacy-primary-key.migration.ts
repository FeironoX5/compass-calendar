import Dexie, { type Table } from "dexie";
import { type MigrationRecord, type StoredTask } from "./offline-data.store";

const DB_NAME = "compass-local";

/**
 * Detect a Dexie UpgradeError from a schema change Dexie cannot apply
 * in-place (e.g. a table's primary key changing name/shape). Both the
 * retained tasks "id" → "_id" rename triggers this.
 */
export function isPrimaryKeyUpgradeError(error: unknown): boolean {
  return (
    error instanceof Error &&
    error.name === "UpgradeError" &&
    error.message.includes("changing primary key")
  );
}

/** Tasks table shape from legacy schema (primary key was "id" not "_id"). */
type LegacyStoredTask = Omit<StoredTask, "_id"> & { id: string };

/**
 * Dexie database matching the old task schema. The events table is declared
 * only so Dexie can open the database; its rows are intentionally discarded.
 *
 * @internal Exported for testing
 */
export class LegacyCompassDB extends Dexie {
  events!: Table<unknown, string>;
  tasks!: Table<LegacyStoredTask, string>;
  _migrations!: Table<MigrationRecord, string>;

  constructor(dbName = DB_NAME) {
    super(dbName);
    this.version(1).stores({
      events: "_id, startDate, endDate, isSomeday",
    });
    this.version(2).stores({
      events: "_id, startDate, endDate, isSomeday",
      tasks: "id, dateKey, status, order",
    });
    this.version(3).stores({
      events: "_id, startDate, endDate, isSomeday",
      tasks: "_id, dateKey, status, order",
      _migrations: "id",
    });
  }
}

function legacyTaskToStoredTask(legacy: LegacyStoredTask): StoredTask {
  const { id, ...rest } = legacy;
  return { ...rest, _id: id } as StoredTask;
}

export interface LegacyMigrationResult {
  tasks: StoredTask[];
  migrations: MigrationRecord[];
}

/**
 * Extract retained tasks and completed-migration records from a database
 * whose tasks may still use `id` instead of `_id`.
 */
export async function extractDataFromLegacySchema(): Promise<LegacyMigrationResult> {
  const legacyDb = new LegacyCompassDB();
  await legacyDb.open();

  const [legacyTasks, migrations] = await Promise.all([
    legacyDb.tasks.toArray(),
    legacyDb._migrations ? legacyDb._migrations.toArray() : Promise.resolve([]),
  ]);

  // Tasks may already be keyed by "_id" (post task-migration) or still by
  // "id" (pre-migration); normalize either shape to StoredTask.
  const tasks: StoredTask[] = legacyTasks.map((task) =>
    "id" in task && !("_id" in task)
      ? legacyTaskToStoredTask(task as LegacyStoredTask)
      : (task as unknown as StoredTask),
  );
  legacyDb.close();

  return { tasks, migrations };
}

export async function deleteCompassLocalDb(): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    req.onblocked = () => {
      console.warn(
        "[deleteCompassLocalDb] Deletion blocked: waiting for other connections to close. Ensure all DB connections are closed before retrying.",
      );
    };
  });
}
