/**
 * Record of a completed migration.
 */
export interface MigrationRecord {
  id: string;
  completedAt: string;
}

/**
 * A task row as persisted in the legacy `tasks` table.
 *
 * The Tasks feature was removed (2026-07), but existing rows are retained in
 * IndexedDB so users can recover them on their own. This minimal row type
 * exists so the Dexie schema-upgrade path (see legacy-primary-key.
 * migration.ts) can read and re-insert those rows without data loss, and so
 * the "Export my data" command can surface them before the table is cleared.
 */
export interface StoredTask {
  _id: string;
  dateKey: string;
  title: string;
  status: "todo" | "completed";
  order: number;
  createdAt: string;
  user: string;
}

/**
 * Abstract store for retained browser-local recovery data.
 *
 * This interface defines storage operations independently of the underlying
 * storage technology (IndexedDB, SQLite, etc.). Implementations handle
 * storage-specific details like schema migrations internally.
 *
 * Benefits:
 * - Storage-agnostic application code
 * - Easy to swap implementations (IndexedDB → SQLite)
 * - Testable via mock stores
 */
export interface OfflineDataStore {
  /**
   * Initialize storage and run internal schema migrations.
   * Must be called before any other operations.
   */
  initialize(): Promise<void>;

  /**
   * Check if storage has been initialized and is ready for operations.
   */
  isReady(): boolean;

  /** Close any active storage connection. */
  close?(): void;

  // ─── Task Recovery ─────────────────────────────────────────────────────────

  /**
   * Get all rows from the retained (read-only) legacy tasks table.
   */
  getAllTasks(): Promise<StoredTask[]>;

  /**
   * Cheap existence check for the retained legacy tasks table, without
   * reading every row.
   */
  getTaskCount(): Promise<number>;

  /**
   * Clear all rows from the retained legacy tasks table.
   */
  clearAllTasks(): Promise<void>;

  // ─── Migration Tracking ────────────────────────────────────────────────────

  /**
   * Get all completed migration records.
   */
  getMigrationRecords(): Promise<MigrationRecord[]>;

  /**
   * Record a migration as completed.
   */
  setMigrationRecord(id: string): Promise<void>;
}
