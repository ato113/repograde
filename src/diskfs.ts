import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

import type { RepoFS } from "./types.js";

const SKIP_DIRS = new Set([".git", "node_modules", "dist", "build", ".venv", "vendor"]);

/** A RepoFS backed by a real directory on disk. */
export function diskFS(root: string): RepoFS {
  const abs = (p: string) => join(root, p);

  return {
    exists: (p) => existsSync(abs(p)),

    read: (p) => {
      try {
        return readFileSync(abs(p), "utf8");
      } catch {
        return null;
      }
    },

    list: (p) => {
      try {
        return readdirSync(abs(p));
      } catch {
        return [];
      }
    },

    find: (predicate) => {
      const matches: string[] = [];
      const walk = (dir: string, depth: number): void => {
        if (depth > 6) return;
        let entries: string[];
        try {
          entries = readdirSync(dir);
        } catch {
          return;
        }
        for (const entry of entries) {
          if (SKIP_DIRS.has(entry)) continue;
          const full = join(dir, entry);
          let isDir = false;
          try {
            isDir = statSync(full).isDirectory();
          } catch {
            continue;
          }
          const rel = relative(root, full).split(sep).join("/");
          if (isDir) {
            walk(full, depth + 1);
          } else if (predicate(rel)) {
            matches.push(rel);
          }
        }
      };
      walk(root, 0);
      return matches;
    },
  };
}
