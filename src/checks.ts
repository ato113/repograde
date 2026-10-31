import type { Check, RepoFS } from "./types.js";

// Each check is a function from the filesystem to a Check result. They are
// deliberately small and independent so each can be tested on its own.

const README_NAMES = ["README.md", "README.rst", "README.txt", "README"];
const LICENSE_NAMES = ["LICENSE", "LICENSE.md", "LICENSE.txt", "COPYING"];
const CONTRIBUTING_NAMES = ["CONTRIBUTING.md", "CONTRIBUTING.rst", ".github/CONTRIBUTING.md"];

function firstExisting(fs: RepoFS, names: string[]): string | null {
  for (const name of names) {
    if (fs.exists(name)) return name;
  }
  return null;
}

/** README presence and quality — the single biggest driver of first impression,
 *  so it carries the most weight and is scored in tiers. */
export function checkReadme(fs: RepoFS): Check {
  const name = firstExisting(fs, README_NAMES);
  if (!name) {
    return {
      name: "README",
      score: 0,
      max: 30,
      detail: "no README found",
      advice: "Add a README.md — it's the first thing anyone sees.",
    };
  }
  const content = fs.read(name) ?? "";
  const lines = content.split(/\r?\n/);
  let score = 10; // exists
  const missing: string[] = [];

  const hasHeadings = /^#{1,6}\s/m.test(content);
  const hasCodeBlock = content.includes("```");
  const hasInstall = /##?\s*(install|installation|getting started|setup|usage|kurulum)/i.test(content);
  const substantial = content.trim().length >= 400;

  if (hasHeadings) score += 5; else missing.push("section headings");
  if (substantial) score += 5; else missing.push("more detail (it's very short)");
  if (hasCodeBlock) score += 5; else missing.push("a usage/code example");
  if (hasInstall) score += 5; else missing.push("an install or usage section");

  const detail = `${name}, ${lines.length} lines`;
  const check: Check = { name: "README", score, max: 30, detail };
  if (missing.length) check.advice = `Add ${missing.join(", ")}.`;
  return check;
}

export function checkLicense(fs: RepoFS): Check {
  const name = firstExisting(fs, LICENSE_NAMES);
  if (name) {
    return { name: "License", score: 15, max: 15, detail: `${name} present` };
  }
  return {
    name: "License",
    score: 0,
    max: 15,
    detail: "no license file",
    advice: "Add a LICENSE — without one, others legally can't reuse your code.",
  };
}

export function checkTests(fs: RepoFS): Check {
  const testFiles = fs.find(
    (p) =>
      /(^|\/)(test|tests|spec|__tests__)(\/|$)/i.test(p) ||
      /\.(test|spec)\.[a-z]+$/i.test(p) ||
      /_test\.[a-z]+$/i.test(p),
  );
  if (testFiles.length > 0) {
    return { name: "Tests", score: 15, max: 15, detail: `${testFiles.length} test file(s)` };
  }
  return {
    name: "Tests",
    score: 0,
    max: 15,
    detail: "no test files found",
    advice: "Add tests — even a few signal that the code is trustworthy.",
  };
}

export function checkCI(fs: RepoFS): Check {
  const workflows = fs.list(".github/workflows").filter((f) => /\.ya?ml$/.test(f));
  if (workflows.length > 0) {
    return { name: "CI", score: 15, max: 15, detail: `${workflows.length} workflow(s)` };
  }
  const otherCI = [".travis.yml", ".circleci/config.yml", "azure-pipelines.yml"].filter((p) =>
    fs.exists(p),
  );
  if (otherCI.length > 0) {
    return { name: "CI", score: 15, max: 15, detail: otherCI[0]! };
  }
  return {
    name: "CI",
    score: 0,
    max: 15,
    detail: "no CI configuration",
    advice: "Add a GitHub Actions workflow so changes are tested automatically.",
  };
}

export function checkGitignore(fs: RepoFS): Check {
  if (fs.exists(".gitignore")) {
    return { name: ".gitignore", score: 10, max: 10, detail: "present" };
  }
  return {
    name: ".gitignore",
    score: 0,
    max: 10,
    detail: "missing",
    advice: "Add a .gitignore so build output and junk don't get committed.",
  };
}

export function checkDescription(fs: RepoFS): Check {
  // A description in the project manifest, so the repo explains itself.
  const pkg = fs.read("package.json");
  if (pkg) {
    try {
      const parsed = JSON.parse(pkg) as { description?: string };
      if (parsed.description && parsed.description.trim().length > 0) {
        return { name: "Description", score: 5, max: 5, detail: "package.json has a description" };
      }
    } catch {
      // fall through
    }
  }
  const pyproject = fs.read("pyproject.toml") ?? "";
  if (/^\s*description\s*=/m.test(pyproject)) {
    return { name: "Description", score: 5, max: 5, detail: "pyproject.toml has a description" };
  }
  return {
    name: "Description",
    score: 0,
    max: 5,
    detail: "no description in the project manifest",
    advice: "Add a one-line description to package.json / pyproject.toml.",
  };
}

export function checkContributing(fs: RepoFS): Check {
  if (firstExisting(fs, CONTRIBUTING_NAMES)) {
    return { name: "Contributing", score: 5, max: 5, detail: "guide present" };
  }
  return {
    name: "Contributing",
    score: 0,
    max: 5,
    detail: "no CONTRIBUTING guide",
    advice: "Add CONTRIBUTING.md so people know how to help.",
  };
}

/** True when a path is covered by a .gitignore entry, so it wouldn't actually
 *  be committed. A deliberately small matcher: exact names and simple globs,
 *  which covers the cases this check cares about. */
function isIgnored(fs: RepoFS, path: string): boolean {
  const gitignore = fs.read(".gitignore");
  if (!gitignore) return false;
  const base = path.replace(/\/$/, "").split("/").pop() ?? path;
  for (const raw of gitignore.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const entry = line.replace(/^\//, "").replace(/\/$/, "");
    if (entry === path || entry === base) return true;
    if (entry.startsWith("*.") && base.endsWith(entry.slice(1))) return true;
  }
  return false;
}

/** Catches the embarrassing mistakes: committed dependencies, secrets, or an
 *  OS junk file. Items covered by .gitignore don't count — they won't be
 *  committed — so a locally-installed node_modules is not a problem. Full marks
 *  when clean; points come off for each real problem. */
export function checkHygiene(fs: RepoFS): Check {
  const problems: string[] = [];
  const flag = (path: string, message: string) => {
    if (fs.exists(path) && !isIgnored(fs, path)) problems.push(message);
  };
  flag("node_modules", "node_modules is committed");
  flag(".env", ".env is committed (possible secrets)");
  flag(".DS_Store", ".DS_Store is committed");

  const secretLike = fs
    .find((p) => /\.(pem|key)$/i.test(p) || /(^|\/)id_rsa$/.test(p))
    .filter((p) => !isIgnored(fs, p));
  if (secretLike.length > 0) problems.push(`possible key file: ${secretLike[0]}`);

  const max = 5;
  if (problems.length === 0) {
    return { name: "Hygiene", score: max, max, detail: "no committed junk or secrets" };
  }
  const score = Math.max(0, max - problems.length * 2);
  return {
    name: "Hygiene",
    score,
    max,
    detail: problems.join("; "),
    advice: "Remove these and add them to .gitignore.",
  };
}

export const ALL_CHECKS: Array<(fs: RepoFS) => Check> = [
  checkReadme,
  checkLicense,
  checkTests,
  checkCI,
  checkGitignore,
  checkDescription,
  checkContributing,
  checkHygiene,
];
