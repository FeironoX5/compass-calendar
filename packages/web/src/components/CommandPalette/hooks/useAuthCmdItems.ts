import { SignInIcon } from "@phosphor-icons/react";
import { useSession } from "@web/auth/compass/session/useSession";
import { track } from "@web/auth/posthog/track";
import { useAuthModal } from "@web/components/AuthModal/hooks/useAuthModal";
import { type CommandItem } from "@web/components/CommandPalette/command-palette.types";

/**
 * Returns command palette items for authentication actions.
 * Items are only returned when the user is not authenticated.
 */
export const useAuthCmdItems = (): CommandItem[] => {
  const { authenticated } = useSession();
  const { openModal } = useAuthModal();

  if (authenticated) {
    return [];
  }

  return [
    {
      id: "continue-with-google",
      label: "Continue with Google",
      icon: SignInIcon,
      keywords: ["google", "calendar", "connect", "sync"],
      onClick: () => {
        track("signup_started", { source: "command_palette" });
        openModal();
      },
    },
  ];
};
