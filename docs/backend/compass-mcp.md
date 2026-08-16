# Compass MCP

Compass exposes a deliberately narrow local MCP endpoint for DJ at
`POST /api/mcp`. It uses stateless Streamable HTTP and is disabled unless the
`mcp` configuration block is present and enabled.

## Security boundary

- Requests must target a loopback Host (`127.0.0.1`, `localhost`, or `[::1]`).
- Every request requires `Authorization: Bearer <mcp.apiKey>`.
- The configured `mcp.userId` fixes the Compass principal; callers cannot pass
  a different user ID.
- Todoist is read-only. Create, update, and delete tools resolve only the Log
  calendar selected in Compass Settings and fail closed if it is missing,
  inactive, read-only, or the same calendar as Todoist.
- Updates and deletes re-read the standalone Log event and compare its expected
  start time before submitting a Sync command.

Keep the endpoint behind the loopback Docker binding. It is not intended to be
published through Caddy or another reverse proxy.

## Tools

| Tool | Behavior |
| --- | --- |
| `compass_today` | Reads the Todoist and Log events plus expanded zone frames for a local day. |
| `compass_calendar_events` | Reads a bounded range from either Todoist or Log. |
| `compass_log_create` | Creates a standalone timed event in the selected Log calendar. |
| `compass_log_update` | Re-verifies and updates a standalone Log event. |
| `compass_log_delete` | Re-verifies and deletes a standalone Log event. |

The Log calendar is stored in user metadata by **Settings → Log Calendar**.
`mcp.logCalendarName` is only the bootstrap fallback before the user saves a
selection.

## Configuration

```yaml
mcp:
  enabled: true
  apiKey: a-random-secret-of-at-least-32-characters
  userId: 0123456789abcdef01234567
  timeZone: Europe/Moscow
  todoistCalendarName: Todoist
  logCalendarName: Log
```

Restart the backend after changing this block. Pi should read the bearer token
from a protected file rather than storing it in tracked configuration.
