import type { Check, Grade, RepoFS } from "./types.js";
import { ALL_CHECKS } from "./checks.js";

/** Convert a percentage into a letter grade. */
export function letterFor(percent: number): string {
  if (percent >= 90) return "A";
  if (percent >= 75) return "B";
  if (percent >= 60) return "C";
  if (percent >= 40) return "D";
  return "F";
}

/** Run every check against a repository and total the result. */
export function analyze(fs: RepoFS, path: string): Grade {
  const checks: Check[] = ALL_CHECKS.map((check) => check(fs));
  const score = checks.reduce((sum, c) => sum + c.score, 0);
  const max = checks.reduce((sum, c) => sum + c.max, 0);
  const percent = max === 0 ? 0 : Math.round((score / max) * 100);
  return { path, checks, score, max, percent, letter: letterFor(percent) };
}
