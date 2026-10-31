# Contributing to repograde

Thanks for helping. A new check is the most common contribution.

## Setup

```bash
npm ci
npm test
npm run typecheck
```

## Adding a check

1. Write a function `(fs: RepoFS) => Check` in `src/checks.ts`.
2. Add it to `ALL_CHECKS`.
3. Give it a clear `detail` (what was found) and `advice` (how to earn the rest).
4. Add a test in `tests/checks.test.ts` using the in-memory `fakeFS`.

Keep checks independent and the scoring honest — repograde grades itself, so a
check that's unfair to others is unfair to us too.

## Pull requests

- `npm test` and `npm run typecheck` pass.
- New behaviour has a test.
- AI-assisted contributions are fine as long as you say so and can explain them.
