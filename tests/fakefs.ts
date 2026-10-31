import type { RepoFS } from "../src/types.js";

/** An in-memory RepoFS for tests: a map of path -> contents. A path that ends
 *  with "/" (or is a prefix of another) is treated as a directory. */
export function fakeFS(files: Record<string, string>): RepoFS {
  const paths = Object.keys(files);

  const isDir = (p: string): boolean =>
    paths.some((f) => f === p + "/" || f.startsWith(p + "/"));

  return {
    exists: (p) => p in files || isDir(p),
    read: (p) => (p in files ? files[p]! : null),
    list: (p) => {
      const prefix = p === "" ? "" : p + "/";
      const names = new Set<string>();
      for (const f of paths) {
        if (f.startsWith(prefix) && f.length > prefix.length) {
          const rest = f.slice(prefix.length);
          names.add(rest.split("/")[0]!);
        }
      }
      return [...names];
    },
    find: (predicate) => paths.filter((p) => !p.endsWith("/") && predicate(p)),
  };
}
