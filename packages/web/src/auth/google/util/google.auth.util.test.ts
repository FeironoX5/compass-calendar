import {
  clearAllGoogleReconnectRequired,
  hasGoogleReconnectRequired,
  isAccountReconnectRequired,
  markAccountReconnectRequired,
} from "@web/auth/google/state/google.reconnect.state";
import { createGoogleAuthUtil } from "./google.auth.util.factory";
import { beforeEach, describe, expect, it, mock } from "bun:test";

const closeStream = mock();
const openStream = mock();
const refreshUserMetadata = mock();
const showReconnectToast = mock();
const markReconnect = mock((target) => markAccountReconnectRequired(target));
const resolveRevokedAccount = mock(
  (): { connectionId: string; accountEmail: string } | null => ({
    connectionId: "connection-1",
    accountEmail: "user@example.com",
  }),
);

const { handleGoogleRevoked } = createGoogleAuthUtil({
  closeStream,
  openStream,
  refreshUserMetadata,
  resolveRevokedAccount,
  markAccountReconnectRequired: markReconnect,
  showReconnectToast,
});

describe("Google auth revocation", () => {
  beforeEach(() => {
    clearAllGoogleReconnectRequired();
    closeStream.mockClear();
    openStream.mockClear();
    refreshUserMetadata.mockClear();
    showReconnectToast.mockClear();
    markReconnect.mockClear();
    resolveRevokedAccount.mockClear();
  });

  it("marks and reconnects the affected Google account", () => {
    handleGoogleRevoked({ calendarId: "calendar-1" });

    expect(isAccountReconnectRequired("user@example.com")).toBe(true);
    expect(hasGoogleReconnectRequired()).toBe(true);
    expect(showReconnectToast).toHaveBeenCalledTimes(1);
    expect(refreshUserMetadata).toHaveBeenCalledTimes(1);
    expect(closeStream).toHaveBeenCalledTimes(1);
    expect(openStream).toHaveBeenCalledTimes(1);
  });

  it("refreshes metadata without guessing an ambiguous account", () => {
    resolveRevokedAccount.mockReturnValueOnce(null);
    handleGoogleRevoked();

    expect(markReconnect).not.toHaveBeenCalled();
    expect(showReconnectToast).not.toHaveBeenCalled();
    expect(refreshUserMetadata).toHaveBeenCalledTimes(1);
  });
});
