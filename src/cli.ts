#!/usr/bin/env node
import { realpathSync } from "node:fs";
import process from "node:process";
import { pathToFileURL } from "node:url";

import { analyze } from "./analyze.js";
import { diskFS } from "./diskfs.js";
import { renderText } from "./render.js";

function usage(): void {
  process.stderr.write(`repograde — grade a repository's first impression

Usage:
  repograde [path]            grade the repo at <path> (default: current directory)
  repograde --json [path]     machine-readable output
  repograde --fail-under <n> [path]   exit non-zero if the score is below n

What it checks: README (and its quality), license, tests, CI, .gitignore,
a project description, a contributing guide, and basic hygiene (no committed
node_modules, secrets or junk).
`);
}

export function run(argv: string[]): number {
  const args = [...argv];
  let asJSON = false;
  let failUnder = -1;
  const paths: string[] = [];

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--json") {
      asJSON = true;
    } else if (arg === "--fail-under") {
      failUnder = Number.parseInt(args[++i] ?? "", 10);
      if (Number.isNaN(failUnder)) {
        process.stderr.write("repograde: --fail-under needs a number\n");
        return 2;
      }
    } else if (arg === "-h" || arg === "--help") {
      usage();
      return 0;
    } else if (arg && arg.startsWith("-")) {
      process.stderr.write(`repograde: unknown flag ${arg}\n`);
      return 2;
    } else if (arg) {
      paths.push(arg);
    }
  }

  const target = paths[0] ?? ".";
  const grade = analyze(diskFS(target), target);

  if (asJSON) {
    process.stdout.write(JSON.stringify(grade, null, 2) + "\n");
  } else {
    process.stdout.write(renderText(grade) + "\n");
  }

  if (failUnder >= 0 && grade.percent < failUnder) {
    return 1;
  }
  return 0;
}

// Run when invoked directly (not when imported by tests).
function isDirectEntry(entry: string | undefined): boolean {
  if (!entry) return false;
  if (import.meta.url === pathToFileURL(entry).href) return true;
  try {
    // npm links the installed executable; Node usually resolves its module URL.
    return import.meta.url === pathToFileURL(realpathSync(entry)).href;
  } catch {
    // An importing process may not have a filesystem entry point (e.g. stdin).
    return false;
  }
}

if (isDirectEntry(process.argv[1])) {
  process.exit(run(process.argv.slice(2)));
}
