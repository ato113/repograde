/** One graded aspect of a repository. */
export interface Check {
  /** Short name shown in the report, e.g. "README" or "License". */
  name: string;
  /** Points earned. */
  score: number;
  /** Points possible. */
  max: number;
  /** One-line statement of what was found. */
  detail: string;
  /** What to do to earn the missing points, when any are missing. */
  advice?: string;
}

export interface Grade {
  /** Repository path that was analyzed. */
  path: string;
  checks: Check[];
  /** Total points earned across all checks. */
  score: number;
  /** Total points possible. */
  max: number;
  /** 0-100. */
  percent: number;
  /** Letter grade from the percentage. */
  letter: string;
}

/** The minimal view of the filesystem the checks need, so they can be tested
 *  against an in-memory tree instead of real files. */
export interface RepoFS {
  /** True when a path (relative to the repo root) exists. */
  exists(path: string): boolean;
  /** Reads a text file; returns null when absent. */
  read(path: string): string | null;
  /** Lists entries under a directory (non-recursive); [] when absent. */
  list(path: string): string[];
  /** Finds files matching a predicate, walking the tree (skips .git, node_modules). */
  find(predicate: (path: string) => boolean): string[];
}
