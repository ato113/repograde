import type { Grade } from "./types.js";

function bar(check: { score: number; max: number }): string {
  if (check.score >= check.max) return "[+]";
  if (check.score === 0) return "[ ]";
  return "[~]";
}

/** Render a grade as a report for the terminal. */
export function renderText(grade: Grade): string {
  const lines: string[] = [];
  lines.push(`${grade.path}`);
  lines.push(`Grade: ${grade.letter}  (${grade.percent}/100)`);
  lines.push("");

  for (const check of grade.checks) {
    lines.push(`  ${bar(check)} ${check.name.padEnd(14)} ${check.score}/${check.max}  ${check.detail}`);
  }

  const advice = grade.checks.filter((c) => c.advice && c.score < c.max);
  if (advice.length > 0) {
    lines.push("");
    lines.push("To improve:");
    for (const check of advice) {
      lines.push(`  - ${check.advice}`);
    }
  }
  return lines.join("\n");
}
