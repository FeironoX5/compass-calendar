import { afterEach, describe, expect, it } from "bun:test";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const script = join(import.meta.dir, "drive-backup.sh");
const tempDirs: string[] = [];

function tempDir(): string {
  const directory = mkdtempSync(join(tmpdir(), "compass-drive-backup-test-"));
  tempDirs.push(directory);
  return directory;
}

function executable(path: string, content: string): void {
  writeFileSync(path, content, { encoding: "utf8" });
  chmodSync(path, 0o755);
}

interface Harness {
  root: string;
  state: string;
  calls: string;
  run: (
    args?: string[],
    fingerprint?: string,
  ) => Promise<{
    exitCode: number;
    stderr: string;
    stdout: string;
  }>;
}

function harness(): Harness {
  const root = tempDir();
  const bin = join(root, "bin");
  const state = join(root, "state");
  const calls = join(root, "calls");
  const config = join(root, "compass.yaml");
  const envFile = join(root, "self-host.env");
  mkdirSync(bin);
  writeFileSync(config, "runtime:\n  nodeEnv: production\n");
  writeFileSync(envFile, "COMPOSE_PROJECT_NAME=compass-test\n");

  executable(
    join(bin, "docker"),
    `#!/bin/sh
set -eu
printf '%s\\n' "$*" >>"$TEST_CALLS"
if [ "$1" = ps ]; then
  case "$*" in
    *service=mongo*) printf '%s\\n' mongo-container ;;
    *service=supertokens-db*) printf '%s\\n' postgres-container ;;
  esac
  exit 0
fi
if [ "$1" = exec ] && [ "$2" = mongo-container ]; then
  case "$*" in
    *mongodump*) printf '%s' mongo-dump ;;
    *) printf 'prod_calendar:%s\\ncompass_sync:%s\\n' "$TEST_FINGERPRINT" "$TEST_FINGERPRINT" ;;
  esac
  exit 0
fi
if [ "$1" = exec ] && [ "$2" = postgres-container ]; then
  case "$*" in
    *pg_dump*) printf '%s' postgres-dump ;;
    *) printf '2026-01-01|2026-01-01|%s|0|0\\n' "$TEST_FINGERPRINT" ;;
  esac
  exit 0
fi
exit 1
`,
  );

  executable(
    join(bin, "rclone"),
    `#!/bin/sh
set -eu
printf 'rclone %s\\n' "$*" >>"$TEST_CALLS"
if [ "$1" = config ] && [ "$2" = show ]; then
  printf 'type = crypt\\nremote = drive-appdata:encrypted\\n'
  exit 0
fi
if [ "$1" = copyto ]; then
  test -s "$2"
  exit 0
fi
exit 1
`,
  );

  return {
    root,
    state,
    calls,
    run: async (args = [], fingerprint = "one") => {
      const process = Bun.spawn(["sh", script, ...args], {
        env: {
          ...globalThis.process.env,
          COMPASS_BACKUP_CONFIG_FILE: config,
          COMPASS_BACKUP_ENV_FILE: envFile,
          COMPASS_BACKUP_PROJECT_NAME: "compass-test",
          COMPASS_BACKUP_RCLONE_REMOTE: "drive-crypt:backups",
          COMPASS_BACKUP_STATE_DIR: state,
          PATH: `${bin}:${globalThis.process.env.PATH ?? ""}`,
          TEST_CALLS: calls,
          TEST_FINGERPRINT: fingerprint,
        },
        stderr: "pipe",
        stdout: "pipe",
      });
      const [stdout, stderr, exitCode] = await Promise.all([
        new Response(process.stdout).text(),
        new Response(process.stderr).text(),
        process.exited,
      ]);
      return { exitCode, stderr, stdout };
    },
  };
}

afterEach(() => {
  for (const directory of tempDirs.splice(0)) {
    rmSync(directory, { force: true, recursive: true });
  }
});

describe("change-aware Drive backup", () => {
  it("creates and uploads the first encrypted snapshot", async () => {
    const test = harness();

    const result = await test.run();

    expect(result.exitCode).toBe(0);
    expect(result.stderr).toBe("");
    expect(result.stdout).toContain("creating logical dumps");
    expect(result.stdout).toContain("uploaded encrypted snapshot");
    expect(readFileSync(test.calls, "utf8")).toContain("rclone copyto");
    expect(existsSync(join(test.state, "last-successful-backup"))).toBe(true);
  });

  it("skips dumps and upload when the data fingerprint is unchanged", async () => {
    const test = harness();
    expect((await test.run()).exitCode).toBe(0);
    writeFileSync(test.calls, "");

    const result = await test.run();

    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain("unchanged");
    const calls = readFileSync(test.calls, "utf8");
    expect(calls).not.toContain("mongodump");
    expect(calls).not.toContain("pg_dump");
    expect(calls).not.toContain("rclone copyto");
  });

  it("does not advance state in check-only mode", async () => {
    const test = harness();
    expect((await test.run()).exitCode).toBe(0);
    const before = readFileSync(
      join(test.state, "last-successful-backup"),
      "utf8",
    );

    const result = await test.run(["--check"], "two");

    expect(result.exitCode).toBe(3);
    expect(result.stdout).toContain("changes detected");
    expect(
      readFileSync(join(test.state, "last-successful-backup"), "utf8"),
    ).toBe(before);
  });
});
