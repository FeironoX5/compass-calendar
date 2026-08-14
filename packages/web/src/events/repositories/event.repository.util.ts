/**
 * Repository selection entry point. Google-backed API data is the only event
 * source; there is no IndexedDB calendar or backend-unavailable write fallback.
 * Per-account Google reconnect-required is handled by write gates / read-only UI, not by
 * flipping the whole app onto IndexedDB.
 * Reads flow through TanStack Query (see event.query.options.ts + the useXEventsQuery
 * hooks, which resolve the source via event.repository.source.store); mutations flow
 * through the event operations/listeners. The reactive source store must be refreshed at
 * every auth transition so query keys re-key correctly.
 * Start debugging "why isn't this event saving?" here.
 * Related: docs/frontend/frontend-runtime-flow.md
 */

import {
  createGetEventRepositoryBySource,
  createGetEventRepositorySource,
} from "./event.repository.factory";
import { RemoteEventRepository } from "./remote.event.repository";

/** The Google-backed API is the sole event repository source. */
export const getEventRepositorySource = createGetEventRepositorySource();

/**
 * Returns the remote repository. The source remains in query keys to avoid
 * invalidating unrelated cache code, but it never selects local storage.
 */
export const getEventRepositoryBySource = createGetEventRepositoryBySource({
  createRemoteEventRepository: () => new RemoteEventRepository(),
});
