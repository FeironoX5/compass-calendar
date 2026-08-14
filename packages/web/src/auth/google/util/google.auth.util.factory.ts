import { type GoogleReconnectTarget } from "@web/auth/google/state/google.reconnect.state";

export type GoogleRevokedContext = {
  calendarId?: string | null;
  connectionId?: string | null;
  accountEmail?: string | null;
};

type GoogleAuthUtilDependencies = {
  closeStream: () => void;
  openStream: () => void;
  refreshUserMetadata: () => void;
  resolveRevokedAccount: (
    context?: GoogleRevokedContext,
  ) => GoogleReconnectTarget | null;
  markAccountReconnectRequired: (target: GoogleReconnectTarget) => void;
  showReconnectToast: (target?: GoogleReconnectTarget) => void;
};

export function createGoogleAuthUtil({
  closeStream,
  openStream,
  refreshUserMetadata,
  resolveRevokedAccount,
  markAccountReconnectRequired,
  showReconnectToast,
}: GoogleAuthUtilDependencies) {
  const handleGoogleRevoked = (context?: GoogleRevokedContext) => {
    const target = resolveRevokedAccount(context);
    if (target) {
      // Only sticky-mark when we know which account died — inventing a
      // primary override on multi-account can brick a healthy sibling.
      markAccountReconnectRequired(target);
      showReconnectToast(target);
    }

    // Refresh metadata so Sync's actionRequired row can confirm the account,
    // but keep last-known events and the remote repository so healthy sibling
    // accounts continue CRUD. Named toast also lands from metadata side
    // effects once Sync identifies the broken connection.
    refreshUserMetadata();

    closeStream();
    openStream();
  };

  return {
    handleGoogleRevoked,
  };
}
