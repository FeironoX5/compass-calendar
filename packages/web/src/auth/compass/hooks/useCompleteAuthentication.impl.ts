import { queryClient } from "@web/api/query-client";
import { useSession } from "@web/auth/compass/session/useSession";
import { markUserAsAuthenticated } from "@web/auth/compass/state/auth.state.util";
import { refreshUserMetadata } from "@web/auth/compass/user/util/user-metadata.util";
import { eventQueryKeys } from "@web/events/queries/event.query.keys";
import { refreshEventRepositorySource } from "@web/events/repositories/event.repository.source.store";
import { createUseCompleteAuthentication } from "./useCompleteAuthentication.factory";

export const useCompleteAuthenticationImpl = createUseCompleteAuthentication({
  markUserAsAuthenticated,
  // Authentication enables API reads; discard any unauthenticated query state.
  onEventSourceChanged: () => {
    refreshEventRepositorySource(true);
    queryClient.removeQueries({ queryKey: eventQueryKeys.all });
  },
  refreshUserMetadata,
  useSession,
});
