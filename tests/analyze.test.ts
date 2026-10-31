import { describe, expect, it } from "vitest";

import { analyze, letterFor } from "../src/analyze.js";
import { fakeFS } from "./fakefs.js";

describe("letterFor", () => {
  it("maps percentages to letters", () => {
    expect(letterFor(95)).toBe("A");
    expect(letterFor(80)).toBe("B");
    expect(letterFor(65)).toBe("C");
    expect(letterFor(45)).toBe("D");
    expect(letterFor(10)).toBe("F");
  });
});

describe("analyze", () => {
  it("gives a near-empty repo a failing grade", () => {
    const grade = analyze(fakeFS({ "main.go": "package main" }), ".");
    expect(grade.letter).toBe("F");
    expect(grade.percent).toBeLessThan(40);
  });

  it("gives a well-equipped repo a top grade", () => {
    const grade = analyze(
      fakeFS({
        "README.md": "# Tool\n\n## Install\n\n```sh\ngo install\n```\n\n" + "Detail. ".repeat(60),
        LICENSE: "MIT",
        "tests/x_test.go": "",
        ".github/workflows/ci.yml": "name: CI",
        ".gitignore": "dist",
        "package.json": '{"description":"a tool"}',
        "CONTRIBUTING.md": "help",
        "src/main.go": "",
      }),
      ".",
    );
    expect(grade.letter).toBe("A");
    expect(grade.percent).toBe(100);
  });

  it("totals scores and caps at the max", () => {
    const grade = analyze(fakeFS({ "README.md": "# Hi" }), ".");
    expect(grade.score).toBeLessThanOrEqual(grade.max);
    expect(grade.percent).toBe(Math.round((grade.score / grade.max) * 100));
  });

  it("catches committed node_modules in an otherwise ok repo", () => {
    const grade = analyze(
      fakeFS({ "README.md": "# Hi", "node_modules/dep/i.js": "" }),
      ".",
    );
    const hygiene = grade.checks.find((c) => c.name === "Hygiene")!;
    expect(hygiene.score).toBeLessThan(hygiene.max);
  });
});
