# CubeCobra code review (fork-only notes)

Reviewed `master` at `75980b0` (2026-12-05, identical to upstream `master` that day). Everything here lives in this fork only. Nothing was sent upstream; take what you agree with.

## Start here

- **7 issues** are open in this fork (table below), each with permalinks, a repro and a suggested fix.
- **Extra tests** in `packages/server/test/code-review/` (5 files, 104 tests, all green). `it.failing` marks a confirmed bug: it passes while the bug exists and turns red when someone fixes it, which is the cue to turn it into a plain `it`.
- [`findings.md`](findings.md): everything else (smaller bugs, lint/typecheck/CI, docs, deps, coverage gaps, security review).
- [`upstream-triage.md`](upstream-triage.md): the open upstream PRs (17, inferred over git), what is **not** covered (issues), and a review of the two draft PRs in this fork.
- [`feature-ideas.md`](feature-ideas.md): proposals only, nothing implemented.

## Issues filed in this fork

| Issue | Severity                 | What                                                                                                                  |
| ----- | ------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| `#4`  | high                     | Mana-cost filters reject bare multi-digit numbers (`m>=10`, `m:12`, `cw:10`): the grammar is ambiguous                |
| `#5`  | medium                   | `unique:` / `order:` / `direction:` / `prefer:` / `++` are ignored for regex queries and with "Hide Universes Beyond" |
| `#6`  | medium                   | `CubeDynamoDao.updateCards` is last-write-wins (no version check), six callers                                        |
| `#7`  | low-medium               | Restore: changelog covers mainboard only, collapses duplicates, written separately from the restore                   |
| `#8`  | low-medium               | Text import: Moxfield `*F*` / `*E*` suffix and trailing `[tag]` make the card unfindable                              |
| `#9`  | low-medium               | Draft slot filters: a misspelled clause is silently dropped, so the slot widens                                       |
| `#10` | low-medium (enhancement) | Filter errors are always "Invalid filter"; an ambiguous parse leaks an array as `err`                                 |

## Run the added tests

```bash
cd packages/server
npx jest test/code-review --coverage=false
```

## Baseline (before these tests)

| Check                            | Result                                                                                           |
| -------------------------------- | ------------------------------------------------------------------------------------------------ |
| server jest                      | 229 suites, 3229 tests pass (about 50 s with coverage)                                           |
| client jest                      | 153 suites, 1757 tests pass                                                                      |
| server coverage                  | 48.8 % lines, 42.7 % branches, 42.8 % functions (`packages/utils` is not measured, see findings) |
| oxlint                           | 80 warnings, 0 errors (76 `react/set-state-in-effect`, 4 `eqeqeq`)                               |
| `tsc`                            | client 16 errors, server 1, scripts 130, four lambdas 126 to 1414 (see findings)                 |
| filter fuzz (40k random queries) | 0 throws, 0 slow (max 39 ms), 9 ambiguous inputs, all the mana-cost digits case                  |

## How the review was done

Read the hot paths (filter grammar and `makeFilter`, search routes, cube persistence, import parsing, draft creation, tournament records, auth and fetch guards), ran the baselines, probed the filter parser with a seeded fuzzer and a keyword x operator x value matrix, and confirmed each reported bug with a failing test before writing it up. Items I only read and could not run are labelled "read only" in `findings.md`.
