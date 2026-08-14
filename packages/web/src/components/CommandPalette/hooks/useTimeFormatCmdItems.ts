import { ClockIcon } from "@phosphor-icons/react";
import {
  selectTimeFormat,
  selectUserMetadataStatus,
  useUserMetadataStore,
} from "@web/auth/state/user-metadata.store";
import { type CommandItem } from "@web/components/CommandPalette/command-palette.types";
import { saveTimeFormatPreference } from "@web/settings/time-format/time-format.preference";

export function useTimeFormatCmdItems(): CommandItem[] {
  const timeFormat = useUserMetadataStore(selectTimeFormat);
  const metadataStatus = useUserMetadataStore(selectUserMetadataStatus);
  const hasMetadata = useUserMetadataStore((state) => state.current !== null);
  const nextTimeFormat = timeFormat === "12-hour" ? "24-hour" : "12-hour";

  return [
    {
      id: "toggle-time-format",
      label: `Switch to ${nextTimeFormat} format`,
      icon: ClockIcon,
      keywords: ["clock", "time", "hours", "12 hour", "24 hour"],
      disabled: metadataStatus !== "loaded" || !hasMetadata,
      onClick: () => void saveTimeFormatPreference(nextTimeFormat),
    },
  ];
}
