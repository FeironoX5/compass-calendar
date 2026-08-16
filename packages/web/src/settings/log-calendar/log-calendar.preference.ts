import { type CalendarId } from "@core/types/domain-primitives";
import { UserApi } from "@web/api/user.api";
import {
  userMetadataActions,
  useUserMetadataStore,
} from "@web/auth/state/user-metadata.store";
import { showErrorToast } from "@web/common/utils/toast/error-toast.util";

export const LOG_CALENDAR_SAVE_ERROR =
  "Couldn't save the Log calendar. Please try again.";

export async function saveLogCalendarPreference(
  logCalendarId: CalendarId,
): Promise<void> {
  const metadata = useUserMetadataStore.getState().current;
  if (!metadata) return;

  const previousId = metadata.preferences?.logCalendarId;
  userMetadataActions.setLogCalendarId(logCalendarId);

  try {
    await UserApi.updateMetadata({ preferences: { logCalendarId } });
  } catch {
    if (
      useUserMetadataStore.getState().current?.preferences?.logCalendarId ===
      logCalendarId
    ) {
      userMetadataActions.setLogCalendarId(previousId);
    }
    showErrorToast(LOG_CALENDAR_SAVE_ERROR);
  }
}
