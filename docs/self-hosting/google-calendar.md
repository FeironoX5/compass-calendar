# Connect Google Calendar

Compass uses one Google account for both identity and calendar sync:

- Google OAuth authentication
- Two-way sync between Compass Calendar and Google Calendar

Compass Sync — the same service that runs Google Calendar sync for the hosted `compasscalendar.com` — is part of every self-host install by default (the `sync` container in your `docker compose ps` output). It owns the whole calendar-sync lifecycle: connecting, importing, watching for changes, and pushing your edits back to Google. The first Google authorization signs the user in and hands the refresh token to Sync, so there is no separate signup or calendar-connect step.

## The three modes

| Mode | What it does | What you need | Who it's for |
| --- | --- | --- | --- |
| **Unconfigured** | The app can be explored anonymously, but authentication and durable Google sync are unavailable. | Nothing. | Initial setup only. |
| **Local Google auth & sync** | Google authorization signs in the single user and imports calendars. Google can't reach `localhost`, so later changes made directly in Google Calendar arrive on the periodic reconcile rather than immediately. | A Google Cloud OAuth client that allows `http://localhost:9080` and both callback URIs below, plus `google.clientId` and `google.clientSecret` in `compass.yaml`. | Personal local installs. |
| **Public, fully-live sync** | Two-way sync: your Compass edits reach Google and Google's changes arrive in Compass, usually within seconds via push notifications (a periodic catch-up covers any it misses). | A public HTTPS URL Google can reach (`sync.callbackBaseUrl`), real Google OAuth credentials, and `google.notificationToken` set. | Server installs. See [Server hosting guide](./server-guide.md). |

Continuous push sync needs a public server because Google sends notifications over the public internet. Local installs still reconcile periodically.

## Unconfigured state

The installer writes placeholder Google OAuth values to `~/compass/compass.yaml`. Compass treats those placeholders as not configured and explains that Google OAuth must be configured. There is no email/password fallback.

## Local Google auth & sync

Authentication and calendar authorization work over `localhost`; push notifications do not, because Google can't reach `localhost`. Once connected, Compass still catches up on later Google-side changes periodically (every ~10 minutes) even without push — just not immediately.

Add real Google OAuth values to `compass.yaml`:

```yaml
google:
  clientId: <your-google-client-id>
  clientSecret: <your-google-client-secret>
```

Then rebuild so the web app picks up the new values:

```bash
cd ~/compass
./compass rebuild
```

In your Google Cloud OAuth client, use **Web application** as the client type and configure:

```text
Authorized JavaScript origins:
  http://localhost:9080

Authorized redirect URIs:
  http://localhost:9080/auth/google/callback   # sign-in
  http://localhost:3010/sync/google            # connect a calendar
```

The initial Google flow returns through `/auth/google/callback` and signs the user in while starting calendar sync. `/sync/google` remains registered for reconnect recovery handled by the Sync service.

This path doesn't make your local backend public.

## Public, fully-live sync

For Google to notify Compass when something changes in Google Calendar, Google must be able to send HTTPS `POST` requests to:

```text
/sync/notifications/google
```

Local setups do not create a public HTTPS URL, so they can't receive these. Run Compass on a public server — see [Server hosting guide](./server-guide.md), which includes the Caddy configuration that proxies `/sync/*` (both the OAuth callback and this webhook path) to the `sync` container.

### Google Cloud setup

For a public server install, create a Google OAuth client with **Web application** as the client type.

Use your public Compass origin for sign-in, and the same origin's `/sync/google` path for connect:

```text
Authorized JavaScript origins:
  https://cal.example.com

Authorized redirect URIs:
  https://cal.example.com/auth/google/callback   # sign-in
  https://cal.example.com/sync/google            # connect a calendar
```

Replace `https://cal.example.com` with your own Compass URL. Do not add `/api` to either redirect URI.

Also check these in Google Cloud:

- The Google Calendar API is enabled for the same project as the OAuth client.
- The OAuth consent screen is configured.
- If the app is in Testing mode, the Google account you use in Compass is listed under **Audience -> Test users**.

If Google shows `Error 403: access_denied` and says the app has not completed verification, the account is usually missing from the test-user list. Add it there, then retry the Compass connect flow.

### Configure Compass

On the server, add the real Google OAuth values to `~/compass/compass.yaml`:

```yaml
google:
  clientId: <your-google-client-id>
  clientSecret: <your-google-client-secret>
```

Then point Sync's `callbackBaseUrl` at your public origin (the installer defaults it to `http://localhost:3010`, which only works for local connect, not Google push):

```yaml
sync:
  callbackBaseUrl: https://cal.example.com
```

Next, check the notification secret Compass uses to verify Google webhook calls. Keep `google.notificationToken` set:

- If you installed with the self-host installer, leave the generated value in place.
- If you are creating `compass.yaml` manually, set it to a long random secret.

This is a Compass webhook secret, not a Google credential.

Then restart so both changes take effect (`callbackBaseUrl` and rebuilding the web image for the OAuth values):

```bash
cd ~/compass
./compass rebuild
./compass restart
```

After that, check that the public app sees Google as configured:

```bash
curl -fsS https://cal.example.com/api/config
```

The response should include:

```json
{"google":{"isConfigured":true}}
```

### Single-account deployment

Authorize the one Google account intended for this Compass installation. Once connected, the UI does not offer an additional-account action; it retains reconnect and disconnect controls for that account.

Before you call continuous Google Calendar sync "working" on any self-host install, verify all of these on that specific install:

- real Google OAuth credentials configured
- `sync.callbackBaseUrl` reachable by Google over public HTTPS
- `google.notificationToken` set
- the `sync` container healthy (`docker compose ps`)

To confirm sync is live: create or edit one event directly in Google Calendar and confirm it appears in Compass without reconnecting Google. Then restart Compass and confirm the connection still works after restart.

Sync manages its own push-notification channels and their renewal — no separate cron or maintenance step needed, unlike the older backend-only sync engine. Google push delivery is still not guaranteed (notifications can be delayed or dropped), so Compass never depends on push alone: every connected calendar also converges through a periodic reconcile pass (roughly every 10 minutes) that catches up on anything a missed webhook would have delivered.

## What to read next

If you need public Google watch notifications, continue with [Server hosting guide](./server-guide.md).

----

Have an idea on how we can make self-hosting easier? Let us know in [this GitHub Discussion](https://github.com/SwitchbackTech/compass/discussions/1694).
