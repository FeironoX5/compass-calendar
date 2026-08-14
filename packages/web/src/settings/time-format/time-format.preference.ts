import { type TimeFormat } from "@core/types/user.types";
import { UserApi } from "@web/api/user.api";
import {
  userMetadataActions,
  useUserMetadataStore,
} from "@web/auth/state/user-metadata.store";
import { showErrorToast } from "@web/common/utils/toast/error-toast.util";

export const TIME_FORMAT_SAVE_ERROR =
  "Couldn't save the time format. Please try again.";

export async function saveTimeFormatPreference(
  timeFormat: TimeFormat,
): Promise<void> {
  const previousTimeFormat =
    useUserMetadataStore.getState().current?.preferences?.timeFormat;
  if (!useUserMetadataStore.getState().current) return;

  userMetadataActions.setTimeFormat(timeFormat);

  try {
    await UserApi.updateMetadata({ preferences: { timeFormat } });
  } catch {
    const currentTimeFormat =
      useUserMetadataStore.getState().current?.preferences?.timeFormat;
    if (currentTimeFormat === timeFormat) {
      userMetadataActions.setTimeFormat(previousTimeFormat);
    }
    showErrorToast(TIME_FORMAT_SAVE_ERROR);
  }
}
