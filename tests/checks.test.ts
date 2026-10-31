import { describe, expect, it } from "vitest";

import {
  checkCI,
  checkContributing,
  checkDescription,
  checkGitignore,
  checkHygiene,
  checkLicense,
  checkReadme,
  checkTests,
} from "../src/checks.js";
import { fakeFS } from "./fakefs.js";

describe("checkReadme", () => {
  it("gives zero when there is no README", () => {
    const check = checkReadme(fakeFS({}));
    expect(check.score).toBe(0);
    expect(check.advice).toBeTruthy();
  });

  it("rewards a rich README", () => {
    const content =
      "# Title\n\n## Install\n\n```bash\nnpm i\n```\n\n" + "Lots of explanation here. ".repeat(30);
    const check = checkReadme(fakeFS({ "README.md": content }));
    expect(check.score).toBe(30);
  });

  it("partially credits a thin README", () => {
    const check = checkReadme(fakeFS({ "README.md": "# Hi" }));
    expect(check.score).toBeGreaterThan(0);
    expect(check.score).toBeLessThan(30);
    expect(check.advice).toContain("example");
  });
});

describe("checkLicense", () => {
  it("passes with a LICENSE", () => {
    expect(checkLicense(fakeFS({ LICENSE: "MIT" })).score).toBe(15);
  });
  it("accepts COPYING too", () => {
    expect(checkLicense(fakeFS({ COPYING: "GPL" })).score).toBe(15);
  });
  it("fails without one", () => {
    expect(checkLicense(fakeFS({})).score).toBe(0);
  });
});

describe("checkTests", () => {
  it("finds a tests directory", () => {
    expect(checkTests(fakeFS({ "tests/foo.py": "" })).score).toBe(15);
  });
  it("finds *.test.ts files", () => {
    expect(checkTests(fakeFS({ "src/x.test.ts": "" })).score).toBe(15);
  });
  it("finds Go _test.go files", () => {
    expect(checkTests(fakeFS({ "pkg/x_test.go": "" })).score).toBe(15);
  });
  it("fails with no tests", () => {
    expect(checkTests(fakeFS({ "src/x.ts": "" })).score).toBe(0);
  });
});

describe("checkCI", () => {
  it("finds a GitHub Actions workflow", () => {
    expect(checkCI(fakeFS({ ".github/workflows/ci.yml": "" })).score).toBe(15);
  });
  it("finds other CI systems", () => {
    expect(checkCI(fakeFS({ ".travis.yml": "" })).score).toBe(15);
  });
  it("fails with none", () => {
    expect(checkCI(fakeFS({})).score).toBe(0);
  });
});

describe("checkGitignore", () => {
  it("passes when present", () => {
    expect(checkGitignore(fakeFS({ ".gitignore": "node_modules" })).score).toBe(10);
  });
});

describe("checkDescription", () => {
  it("reads package.json", () => {
    expect(checkDescription(fakeFS({ "package.json": '{"description":"a tool"}' })).score).toBe(5);
  });
  it("reads pyproject.toml", () => {
    expect(checkDescription(fakeFS({ "pyproject.toml": 'description = "a tool"' })).score).toBe(5);
  });
  it("ignores an empty description", () => {
    expect(checkDescription(fakeFS({ "package.json": '{"description":""}' })).score).toBe(0);
  });
  it("survives malformed package.json", () => {
    expect(checkDescription(fakeFS({ "package.json": "{not json" })).score).toBe(0);
  });
});

describe("checkContributing", () => {
  it("passes with a guide", () => {
    expect(checkContributing(fakeFS({ "CONTRIBUTING.md": "help" })).score).toBe(5);
  });
});

describe("checkHygiene", () => {
  it("is full marks when clean", () => {
    expect(checkHygiene(fakeFS({ "src/x.ts": "" })).score).toBe(5);
  });
  it("penalises committed node_modules", () => {
    const check = checkHygiene(fakeFS({ "node_modules/dep/index.js": "" }));
    expect(check.score).toBeLessThan(5);
    expect(check.detail).toContain("node_modules");
  });
  it("flags a committed .env", () => {
    expect(checkHygiene(fakeFS({ ".env": "SECRET=1" })).detail).toContain(".env");
  });
  it("flags key files", () => {
    expect(checkHygiene(fakeFS({ "deploy/server.pem": "" })).detail).toContain("key");
  });

  it("ignores node_modules when it is in .gitignore", () => {
    const check = checkHygiene(
      fakeFS({ "node_modules/dep/i.js": "", ".gitignore": "node_modules/\ndist/" }),
    );
    expect(check.score).toBe(5);
  });

  it("ignores a gitignored .env", () => {
    const check = checkHygiene(fakeFS({ ".env": "SECRET=1", ".gitignore": ".env" }));
    expect(check.score).toBe(5);
  });
});
