# Browser Storage And Migrations

Compass uses Google Calendar as its only calendar and event source. It does
not create a Compass-local calendar, store calendar events in IndexedDB, or
fall back to browser-only writes when the backend is unavailable.

## Storage Boundaries

- Calendar/event reads and writes always use the authenticated backend API.
- `BrowserKeyValueStore` owns device-local preferences such as view settings,
  hidden calendar IDs, calendar sets, and the default calendar ID.
- `OfflineDataStore` remains only to recover tasks retained from the removed
  Tasks feature and to track storage migrations.

Primary files:

- `packages/web/src/common/storage/browser-key-value.store.ts`
- `packages/web/src/common/storage/offline-data/offline-data.store.ts`
- `packages/web/src/common/storage/offline-data/indexeddb-offline-data.store.ts`

## IndexedDB

The `compass-local` database currently retains only:

- `tasks`, for one-time legacy task export
- `_migrations`, for migration completion records

Schema version 6 removes the former `events` table. Existing browser-local
event rows are intentionally discarded because Google Calendar is now the
sole source of truth.

## Lifecycle And Failure Model

`initializeOfflineDataStore()` opens IndexedDB and runs registered migrations.
Failure does not block the calendar application: authenticated calendar data
continues through the backend, while the user may be unable to export legacy
tasks until browser storage is available again.

There are currently no registered data or external migrations. Add one only
for retained browser preferences, legacy task recovery, or migration metadata;
calendar-event migrations do not belong in IndexedDB.
