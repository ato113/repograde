import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, describe, expect, it, vi } from "vitest";

import { run } from "../src/cli.js";

let captured = "";
const originalWrite = process.stdout.write.bind(process.stdout);

function capture() {
  captured = "";
  vi.spyOn(process.stdout, "write").mockImplementation((chunk: any) => {
    captured += chunk;
    return true;
  });
}

afterEach(() => {
  vi.restoreAllMocks();
  process.stdout.write = originalWrite;
});

function makeRepo(): string {
  const dir = mkdtempSync(join(tmpdir(), "repograde-"));
  writeFileSync(join(dir, "README.md"), "# Tool\n\n## Install\n\n```\nx\n```\n" + "d ".repeat(300));
  writeFileSync(join(dir, "LICENSE"), "MIT");
  mkdirSync(join(dir, "tests"));
  writeFileSync(join(dir, "tests", "a.test.ts"), "");
  mkdirSync(join(dir, ".github", "workflows"), { recursive: true });
  writeFileSync(join(dir, ".github", "workflows", "ci.yml"), "name: CI");
  writeFileSync(join(dir, ".gitignore"), "dist");
  writeFileSync(join(dir, "package.json"), '{"description":"a tool"}');
  writeFileSync(join(dir, "CONTRIBUTING.md"), "help");
  return dir;
}

describe("cli", () => {
  it("prints a text report", () => {
    const dir = makeRepo();
    capture();
    const code = run([dir]);
    expect(code).toBe(0);
    expect(captured).toContain("Grade: A");
    rmSync(dir, { recursive: true, force: true });
  });

  it("prints JSON with --json", () => {
    const dir = makeRepo();
    capture();
    run(["--json", dir]);
    const parsed = JSON.parse(captured);
    expect(parsed.letter).toBe("A");
    expect(parsed.checks.length).toBeGreaterThan(0);
    rmSync(dir, { recursive: true, force: true });
  });

  it("fails under the threshold", () => {
    const dir = mkdtempSync(join(tmpdir(), "repograde-empty-"));
    capture();
    const code = run(["--fail-under", "50", dir]);
    expect(code).toBe(1);
    rmSync(dir, { recursive: true, force: true });
  });

  it("rejects an unknown flag", () => {
    expect(run(["--wat"])).toBe(2);
  });
});
