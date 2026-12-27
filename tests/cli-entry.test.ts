import { spawnSync, execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { afterAll, beforeAll, expect, it } from "vitest";

const dir = mkdtempSync(join(tmpdir(), "repograde entry-"));
const cli = join(dir, "cli.js");

beforeAll(() => {
  writeFileSync(join(dir, "package.json"), '{"type":"module"}');
  const tsc = createRequire(import.meta.url).resolve("typescript/bin/tsc");
  execFileSync(process.execPath, [tsc, "--outDir", dir]);
});

afterAll(() => rmSync(dir, { recursive: true, force: true }));

function checkHelp(entry: string) {
  const result = spawnSync(process.execPath, [entry, "--help"], { encoding: "utf8" });
  expect(result.status).toBe(0);
  expect(result.stderr).toContain("Usage:");
}

it("runs the CLI from a path containing a space", () => {
  checkHelp(cli);
});

it.skipIf(process.platform === "win32")("runs the CLI through a bin symlink", () => {
  const bin = join(dir, "repograde");
  symlinkSync(cli, bin);
  checkHelp(bin);
});

it("remains importable without running the CLI", () => {
  const code = `import { run } from ${JSON.stringify(pathToFileURL(cli).href)};
    if (typeof run !== "function") throw new Error("missing export");`;
  const result = spawnSync(process.execPath, ["--input-type=module", "-e", code, "-"], { encoding: "utf8" });
  expect(result.status).toBe(0);
  expect(result.stdout).toBe("");
  expect(result.stderr).toBe("");
});
