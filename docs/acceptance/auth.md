# Google Auth Acceptance

This runbook validates the Google-only identity and calendar-sync flow.

## Setup

1. Configure one Google OAuth web client as described in [Connect Google Calendar](../self-hosting/google-calendar.md).
2. Start the web, backend, Sync, SuperTokens, and MongoDB services.
3. Use a fresh browser profile or clear Compass cookies and local storage.

## Google-only entry points

1. Open `/day?auth=google`.
2. Confirm the modal contains one `Continue with Google` action and no email, password, signup, login, or password-reset controls.
3. Confirm `/day?auth=login`, `/day?auth=signup`, and `/day?auth=forgot` do not open an auth modal.
4. Confirm the logged-out command palette contains one `Continue with Google` item.

## First authorization

1. Choose `Continue with Google`.
2. Authorize the single Google account intended for this installation.
3. Confirm the browser returns through `/auth/google/callback` and restores the saved Compass path.
4. Confirm the Compass session is authenticated.
5. Confirm the account's calendars begin importing without a second connect step.
6. Refresh Compass and confirm the session and imported calendars remain.

## Single-account behavior

1. Open Settings after the first account is connected.
2. Confirm the connected email and sync status are visible.
3. Confirm there is no `Add account` action.
4. Confirm reconnect remains available if Google authorization is revoked.
5. Confirm disconnect requires confirmation.

## Session recovery and logout

1. Clear the SuperTokens session cookies while leaving local storage intact.
2. Trigger an authenticated request and choose `Continue with Google` from the session-expired toast.
3. Confirm Google authorization restores normal app usage.
4. Log out, reload, and confirm the only authentication action remains `Continue with Google`.

## Persistence and sync

1. Create an event in Compass and confirm it reaches Google Calendar.
2. Restart the full stack and confirm the same account, calendars, and event remain.
3. Edit an event in Google Calendar. On a public HTTPS deployment, confirm push sync; on localhost, allow the periodic reconcile interval.
