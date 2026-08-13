import { type AnyRouter, RouterProvider } from "@tanstack/react-router";
import "@testing-library/jest-dom";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createTestRouter } from "@web/__tests__/utils/providers/createTestRouter";
import { markGoogleAuthNeedsConsentRetry } from "@web/auth/google/authorization/google-authorization.storage";
import {
  registerUseStartGoogleAuthorizationForTests,
  resetUseStartGoogleAuthorizationForTests,
} from "@web/auth/google/authorization/useStartGoogleAuthorization";
import {
  resetGoogleAvailabilityForTests,
  setGoogleAvailabilityForTests,
} from "@web/auth/google/hooks/useIsGoogleAvailable/useIsGoogleAvailable";
import { AuthModal } from "./AuthModal";
import { AuthModalProvider } from "./AuthModalProvider";
import { useAuthModal } from "./hooks/useAuthModal";
import { afterAll, beforeEach, describe, expect, it, mock } from "bun:test";

const mockGoogleLogin = mock();
const mockUseStartGoogleAuthorization = mock(() => ({
  loading: false,
  startGoogleAuthorization: mockGoogleLogin,
}));

const actualUseSession = (await import("@web/auth/compass/session/useSession"))
  .useSession;
let isSessionMocked = true;
const mockUseSession = mock(() => ({
  authenticated: false,
  userId: undefined as string | undefined,
}));
mock.module("@web/auth/compass/session/useSession", () => ({
  useSession: (...args: Parameters<typeof actualUseSession>) =>
    isSessionMocked ? mockUseSession(...args) : actualUseSession(...args),
}));

async function waitForRouterIdle(router: AnyRouter) {
  await waitFor(() => {
    expect(router.state.status).toBe("idle");
  });
}

function ModalTrigger() {
  const { openModal } = useAuthModal();
  return (
    <button type="button" onClick={() => openModal()}>
      Connect calendar
    </button>
  );
}

async function renderWithProviders(initialRoute = "/day") {
  const router = createTestRouter(
    <AuthModalProvider>
      <ModalTrigger />
      <AuthModal />
    </AuthModalProvider>,
    { initialEntries: [initialRoute] },
  );
  const result = render(<RouterProvider router={router} />);
  await waitForRouterIdle(router);
  return { router, ...result };
}

describe("AuthModal", () => {
  beforeEach(() => {
    sessionStorage.clear();
    mockGoogleLogin.mockClear();
    mockUseStartGoogleAuthorization.mockClear();
    mockUseSession.mockReset().mockReturnValue({
      authenticated: false,
      userId: undefined,
    });
    registerUseStartGoogleAuthorizationForTests(
      mockUseStartGoogleAuthorization,
    );
    resetGoogleAvailabilityForTests();
    setGoogleAvailabilityForTests("available");
  });

  afterAll(() => {
    isSessionMocked = false;
    resetUseStartGoogleAuthorizationForTests();
    resetGoogleAvailabilityForTests();
  });

  it("offers Google as the only authentication path", async () => {
    const user = userEvent.setup();
    await renderWithProviders();

    await user.click(screen.getByRole("button", { name: "Connect calendar" }));

    expect(
      screen.getByRole("heading", { name: "Connect Google Calendar" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Continue with Google" }),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText(/email/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/password/i)).not.toBeInTheDocument();
  });

  it("starts Google authorization and closes the modal", async () => {
    const user = userEvent.setup();
    const { router } = await renderWithProviders("/day?auth=google");

    await user.click(
      screen.getByRole("button", { name: "Continue with Google" }),
    );

    expect(mockGoogleLogin).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      expect(router.state.location.search).not.toEqual(
        expect.objectContaining({ auth: "google" }),
      );
    });
  });

  it("explains when Google OAuth is not configured", async () => {
    setGoogleAvailabilityForTests("unavailable");
    await renderWithProviders("/day?auth=google");

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Google login is not configured",
    );
    expect(
      screen.queryByRole("button", { name: "Continue with Google" }),
    ).not.toBeInTheDocument();
  });

  it("forces consent once after Google withheld a refresh token", async () => {
    markGoogleAuthNeedsConsentRetry();
    await renderWithProviders("/day?auth=google");

    expect(mockUseStartGoogleAuthorization).toHaveBeenCalledWith(
      expect.objectContaining({ intent: "signIn", prompt: "consent" }),
    );
  });

  it("opens only for the Google auth URL", async () => {
    const { unmount } = await renderWithProviders("/day?auth=signup");
    expect(
      screen.queryByRole("heading", { name: "Connect Google Calendar" }),
    ).not.toBeInTheDocument();

    unmount();
    await renderWithProviders("/day?auth=google");
    expect(
      screen.getByRole("heading", { name: "Connect Google Calendar" }),
    ).toBeInTheDocument();
  });

  it("does not open while a session already exists", async () => {
    mockUseSession.mockReturnValue({
      authenticated: true,
      userId: "user-1",
    });
    const { router } = await renderWithProviders("/day?auth=google");

    expect(
      screen.queryByRole("heading", { name: "Connect Google Calendar" }),
    ).not.toBeInTheDocument();
    await waitFor(() => {
      expect(router.state.location.search).not.toEqual(
        expect.objectContaining({ auth: "google" }),
      );
    });
  });

  it("keeps legal links available", async () => {
    await renderWithProviders("/day?auth=google");

    expect(screen.getByRole("link", { name: "Terms" })).toHaveAttribute(
      "target",
      "_blank",
    );
    expect(screen.getByRole("link", { name: "Privacy" })).toHaveAttribute(
      "target",
      "_blank",
    );
  });
});
