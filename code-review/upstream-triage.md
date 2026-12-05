# Upstream issues and PRs

## What this covers, and what it doesn't

- **Open pull requests: 17, inferred.** The review environment can't reach the upstream issue/PR API (the session's GitHub scope is limited to six repos, and a request to attach `dekkerglen/CubeCobra` was refused). Over anonymous `git` the only signal is `refs/pull/N/merge`, which GitHub keeps for open PRs: 3152 to 3161, 3167, 3170 to 3175. The titles, dates, authors and sizes below come from fetching those refs. "Maintainer commented" and review state are **not** available this way.
- **Open issues: not triaged.** There is no git equivalent. See "Unblocking" at the bottom.

## Open PRs (inferred)

Date = date of the head commit (for dependabot that is when it last (re)built the branch). Size = files changed, lines added/removed against the merge base. The newest commit on every branch is under three weeks old; the 3152 to 3161 batch hasn't moved since 2026-11-17.

| PR     | Date  | Author        | What                                                                 | Size                                                        | Work to land                                                               | Helpful?                                                                                                           |
| ------ | ----- | ------------- | -------------------------------------------------------------------- | ----------------------------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `3152` | 11-17 | dependabot    | `@babel/plugin-transform-optional-chaining` bump                     | 2 files, +356/-2                                            | part of a Babel 8 upgrade with 3155, 3156, 3161                            | low (dev dependency)                                                                                               |
| `3155` | 11-17 | dependabot    | `@babel/plugin-transform-runtime` bump                               | 2 files, +356/-37                                           | same Babel 8 batch                                                         | low                                                                                                                |
| `3156` | 11-17 | dependabot    | `@babel/core` 7.29.13 to 8.1.0                                       | 2 files, +302/-2                                            | same batch; check `babel.config.js` and the Jest transform                 | low                                                                                                                |
| `3161` | 11-17 | dependabot    | `@babel/preset-env` 7.29.7 to 8.0.7                                  | 2 files, +12539/-11821                                      | same batch; lockfile churn                                                 | low                                                                                                                |
| `3153` | 11-17 | dependabot    | `lerna` 9.0.7 to 10.1.1                                              | 2 files, +2263/-3031                                        | small; overlaps 3167, land one                                             | low                                                                                                                |
| `3167` | 11-24 | dependabot    | `js-yaml` and `lerna`                                                | 2 files, +2124/-3059                                        | small; supersedes 3153                                                     | low                                                                                                                |
| `3154` | 11-17 | dependabot    | `tesseract.js` 6.0.1 to 7.0.0                                        | 2 files, +27/-26                                            | check what uses OCR, then run it                                           | low                                                                                                                |
| `3157` | 11-17 | dependabot    | `start-server-and-test` 2.1.5 to 3.0.13                              | 2 files, +56/-64                                            | check where the scripts use it, run once                                   | low                                                                                                                |
| `3158` | 11-17 | dependabot    | `rimraf` 5.0.10 to 6.1.4                                             | 2 files, +104/-7                                            | check the Node engine range                                                | low                                                                                                                |
| `3159` | 11-17 | dependabot    | `d3-cloud` 1.2.9 to 2.0.0                                            | 2 files, +13/-11                                            | major; check the word-cloud code and ESM                                   | low                                                                                                                |
| `3160` | 11-17 | dependabot    | `archiver` 6 to 8 and `@types/archiver`                              | 8 files, +757/-194 (7 `package.json`)                       | major; smoke-test the zip exports                                          | low-medium                                                                                                         |
| `3170` | 12-01 | dependabot    | `terser` 4.8.1 to 4.8.2                                              | 1 file, +129/-25 (lockfile only, transitive dev dependency) | none                                                                       | low-medium (patch release)                                                                                         |
| `3171` | 12-03 | dependabot    | `cross-spawn`                                                        | 1 file, +7/-6 (lockfile only, transitive)                   | none                                                                       | low-medium                                                                                                         |
| `3172` | 12-03 | dependabot    | `ws` 8.22.0 to 8.23.1                                                | 1 file, +4/-3 (lockfile only, transitive)                   | none                                                                       | low-medium (minor bump)                                                                                            |
| `3173` | 12-04 | dependabot    | `dompurify` 3.4.17 to 3.5.0                                          | 2 files, +13/-2                                             | none; skim the release notes                                               | **medium-high**: the XSS sanitizer, minor bump                                                                     |
| `3174` | 12-04 | Brendan Hagan | refactor(client): bulk upload modals use only the cube's real boards | 8 files, +157/-30, with tests                               | done (3 test files updated); touches `serverutils/cube.ts` and `cubefn.ts` | medium: removes the hard-coded mainboard/maybeboard fallback; may overlap by a few lines with a fix for issue `#8` |
| `3175` | 12-04 | Brendan Hagan | fix(client): leave room in the cube sidebar for fixed bottom ads     | 4 files, +74/-3, with a test                                | done                                                                       | medium for users who see ads (controls could not be scrolled clear)                                                |

Reading: apart from the two PRs from a regular contributor (both from 2026-12-04, both with tests), the queue is dependabot. Cheap wins: 3170, 3171, 3172 (lockfile only) and 3173 (one line, and it is the HTML sanitizer, so worth a quick look at the release notes). Babel 8 (3152, 3155, 3156, 3161) only works as one change. Close 3153 once 3167 lands.

## Fork draft PRs

### `#2` filter-tweaks (draft, 2026-10-20, based on `4fc73b5`, stale)

- The `f:` / `format:` alias and the `function:` alias are **already on master** (`legalityCondition` has `f`/`format`, `otagCondition` has `function`): drop those parts when you rebase.
- Still valid: popularity as a float (fixes `pop>12.5`, matches how `salt` is already defined), `kws` alias, `qty` alias.
- Per its own body, `CHANGES.md`, wiki and tests are still to do. A ready-made test: the `it.failing` for `pop>12.5` in `filterAmbiguity.review.test.ts` turns red when the grammar change lands, which tells you to make it a plain `it`.
- Regenerate the parser (`npm run nearley` in `packages/utils`) and commit `src/generated/filtering/cardFilters.js` with the change.

### `#3` fix-links-to-testfolder (draft, 2026-10-20)

- The fix points at the directory; the file that exists is `packages/server/test/README.md`, so link that.
- About 11 other broken relative links remain (list in `findings.md`, section D), so it could grow into one "fix dev-doc links" PR.

## Unblocking the issue triage

Any one of these works:

1. Run locally and give me the files (or paste them):
   ```bash
   gh issue list -R dekkerglen/CubeCobra --state open --limit 500 \
     --json number,title,author,labels,createdAt,updatedAt,comments > issues.json
   gh pr list -R dekkerglen/CubeCobra --state open --limit 200 \
     --json number,title,author,isDraft,createdAt,updatedAt,comments,reviews,additions,deletions,changedFiles > prs.json
   ```
2. Allow this session to attach the upstream repo (the attach request was refused by the permission classifier; a permission rule for it would let it through). Only read access is needed.
3. Skip it.

Rubric I'd use per item: summary of problem and proposed solution/scope, effort (S under 1 h, M under a day, L more), helpfulness (users affected, risk if ignored), whether a maintainer replied (and when), date opened and last activity, verdict (do, close, needs info).
