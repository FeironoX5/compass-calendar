import { DotIcon } from "@phosphor-icons/react";
import { useCallback, useState } from "react";
import { consumeGoogleAuthNeedsConsentRetry } from "@web/auth/google/authorization/google-authorization.storage";
import { useStartGoogleAuthorization } from "@web/auth/google/authorization/useStartGoogleAuthorization";
import { useIsGoogleAvailable } from "@web/auth/google/hooks/useIsGoogleAvailable/useIsGoogleAvailable";
import {
  dismissErrorToast,
  SESSION_EXPIRED_TOAST_ID,
} from "@web/common/utils/toast/error-toast.util";
import { GoogleButton } from "@web/components/AuthModal/components/GoogleButton";
import { OverlayPanel } from "@web/components/OverlayPanel/OverlayPanel";
import { useAppLockReason } from "@web/shortcuts/app-lock";
import { useAuthModal } from "./hooks/useAuthModal";

/** Google-only authentication and calendar connection entry point. */
export function AuthModal() {
  const { isOpen, closeModal } = useAuthModal();
  useAppLockReason("authModal", isOpen);
  const [needsConsentRetry] = useState(consumeGoogleAuthNeedsConsentRetry);
  const isGoogleAvailable = useIsGoogleAvailable();
  const googleAuth = useStartGoogleAuthorization({
    intent: "signIn",
    onStart: () => dismissErrorToast(SESSION_EXPIRED_TOAST_ID),
    prompt: needsConsentRetry ? "consent" : undefined,
  });

  const handleGoogleLogin = useCallback(() => {
    void googleAuth.startGoogleAuthorization();
    closeModal();
  }, [closeModal, googleAuth.startGoogleAuthorization]);

  if (!isOpen) {
    return null;
  }

  return (
    <OverlayPanel
      title="Connect Google Calendar"
      message="Use your Google account to continue. Compass will sign you in and sync your calendars in one step."
      onDismiss={closeModal}
      variant="modal"
      widthClassName="w-120"
    >
      <div className="flex w-full flex-col gap-6">
        {isGoogleAvailable ? (
          <GoogleButton
            onClick={handleGoogleLogin}
            disabled={googleAuth.loading}
            label="Continue with Google"
            style={{ width: "100%" }}
          />
        ) : (
          <p className="text-center text-error text-sm" role="alert">
            Google login is not configured. Add a Google OAuth client ID and
            secret to Compass before continuing.
          </p>
        )}
        <div className="flex items-center justify-center text-center text-text-muted text-xs">
          <a
            href="https://www.compasscalendar.com/terms"
            target="_blank"
            rel="noopener noreferrer"
            className="text-text hover:underline"
          >
            Terms
          </a>
          <DotIcon size={26} />
          <a
            href="https://www.compasscalendar.com/privacy"
            target="_blank"
            rel="noopener noreferrer"
            className="text-text hover:underline"
          >
            Privacy
          </a>
        </div>
      </div>
    </OverlayPanel>
  );
}
