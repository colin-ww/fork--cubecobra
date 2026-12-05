# Findings

Legend: **V** = verified by running code or a test, **R** = read only (no runtime check). File references are on `master` at `75980b0`.

## A. Filed as issues in this fork

| Issue | Sev        | Status | Summary                                                                                                                                                                                                                                                                                                                                                                      | Tests                                                                    |
| ----- | ---------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `#4`  | high       | V      | `manaCostValue -> manaSymbol:+` with `innerManaSymbol -> [0-9]:+` (`packages/utils/nearley/values.ne:565,573`; same shape at `588,594` for `cw:`/`cast:`) makes `10` read as `{10}` or `{1}{0}`. `m>=10`, `m:12`, `mana>20`, `cost>10`, `cw:10` are rejected; `m:{10}` works. Also fails the "exactly one parse" rule that `filterParser.test.ts` enforces for other shapes. | `filterAmbiguity.review.test.ts`, `filterAmbiguityMatrix.review.test.ts` |
| `#5`  | medium     | V      | `budgetRegexFilter` (`filterBudget.ts:29`) and `excludeUniversesBeyond` (`universesBeyond.ts:33`) rebuild the filter with an allow-list of properties and drop `directives`. Five routes chain both wrappers.                                                                                                                                                                | `searchWrappers.review.test.ts`                                          |
| `#6`  | medium     | R      | `updateCards` (`CubeDynamoDao.ts:883`) has no version check and writes S3 and DynamoDB independently; `commitCards` (`:963`) does it properly but six callers still use `updateCards`.                                                                                                                                                                                       | none (needs DAO mocks, test idea in the issue)                           |
| `#7`  | low-medium | R      | `restore.ts:89-116`: mainboard-only diff keyed by `cardID`, and `updateCards` + `createChangelog` are two writes.                                                                                                                                                                                                                                                            | none                                                                     |
| `#8`  | low-medium | V      | `importParsing.ts:47` handles one trailing set group; `*F*` / `*E*` and a trailing `[tag]` break it. `mlPlayground.ts:122` strips the marker, three other callers don't.                                                                                                                                                                                                     | `importLines.review.test.ts`                                             |
| `#9`  | low-medium | V      | `compileFilter` (`draftFilter.ts:18`) uses non-strict `makeFilter`; a misspelled clause is dropped and the slot widens. Saving a format only checks length.                                                                                                                                                                                                                  | `draftFilter.review.test.ts`                                             |
| `#10` | low-medium | V      | Every syntax error is `'Invalid filter'` (`FilterCards.ts:171,176,210`); ambiguous parses return the array of parse functions as `err` (`:224`); API returns a bare 400.                                                                                                                                                                                                     | `filterAmbiguity.review.test.ts`                                         |

## B. Smaller bugs and gotchas (notes only)

- **`date>2020-13-45` is accepted** (V). Only the shape is checked. `it.failing` in `filterAmbiguity.review.test.ts`.
- **`pop>12.5` is a syntax error** (V). `popularityCondition` uses `integerOpValue` (`cardFilters.ne:253`) while popularity is a float percentage; `saltCondition` right below it already uses `floatOpValue`. Fork PR `filter-tweaks` (draft) fixes this. `it.failing` test will flip once merged.
- **`FilterContext.tsx`** (R): the effect callback declares an `(overrideFilter?: string)` parameter React never passes, and an invalid filter keeps the previous results on screen (may be intended; at least say so to the user).
- **`MainLayout.tsx:45`** (V, `tsc` TS2339): `user.email_token` is set server-side (`render.ts:238,311`) but missing from the client user type, and `nitroAds.addUserToken` is a side effect inside `useMemo`.
- **Import gotchas** (V, pinned as "current behaviour" in `importLines.review.test.ts`): a name that starts with a year (`1996 World Champion`) becomes 100 x `World Champion`; `2 x Name` keeps the `x` in the name; `Name x2` is not a count; counts above 100 are clamped without a warning.
- **Ad telemetry** (R, `router/routes/api/adtelemetry.ts`, `serverutils/adTelemetry.ts`): the sampling `rate` comes from the client and a failed flush drops the buffered events. Low impact (revenue metrics only).
- **Standings tiebreakers** (`packages/utils/src/records/standings.ts`): I suspected float noise in the tiebreak sort but did not confirm it. Not reported.
- **Test noise** (V): `test/p1p1/api/votep1p1.test.ts` reaches the real `SiteActivityDynamoDao.increment`, so the AWS SDK credential chain runs after Jest tears the environment down ("You are trying to `require` a file after the Jest environment has been torn down", seen in both full runs; the suite still passes). The global mock only covers `src/dynamo/util`.

- **Cleanup > Remove Duplicates** (R, `utils/src/cubeCleanup.ts`, `client/.../CubeCleanupModal.tsx`): it groups by oracle id and has no exemption for basic lands or "any number of copies" cards (Relentless Rats, Persistent Petitioners, ...), and neither the code, the 49 tests nor the modal text mention them. Low risk, because the changes are staged in the change list for review before saving, but a cube that deliberately has several copies sees them all proposed for removal except one. A one-line hint in the modal ("narrow the filter first") or an exemption would do.

## C. Lint, typecheck, CI

- **oxlint**: 80 warnings, 0 errors. 76 are `react/set-state-in-effect` (client); 4 are `eqeqeq` (`client/.../P1P1BuilderModal.tsx:236,249`, `mlPipelineLambda/src/errors.ts:30`, one in utils). Warnings don't fail CI; a ratchet (`--deny-warnings` after fixing) would keep new ones out.
- **tsc is not enforced for the client**: the client build is `vite build` (no typecheck) and `tsc` reports 16 errors. Server reports 1 (needs `write-git-info` first). TypeScript is `^7.0.2` (native port, no JS API), so Jest uses babel type-stripping and types are only checked by a separate `tsc` run.
- **Lambda and script packages don't typecheck** (126 to 1414 errors each in `scripts`, `dailyJobsLambda`, `botDeckbuildLambda`, `cardUpdateMonitorLambda`, `mlPipelineLambda`): looks like path-alias / `rootDir` misconfiguration rather than 1400 real bugs, so type errors there are effectively unchecked.
- **No CI on forks**: every job has `if: github.repository == 'dekkerglen/CubeCobra'`. Fine upstream, but it means nothing runs on this fork's PRs; run `npm test` and lint locally.
- `packages/utils/package.json` has `"test": "echo Error: no test specified && exit 1"`; utils is tested through `packages/server/test`.

## D. Documentation

- **13 broken relative links** in dev docs: `cdk/README.md` (3), `docs/README.md` (`localstack-setup.md` plus two more references), `card-print-decision-making.md` (5 stale `../src` paths), `static-assets-cdn.md`, `testing.md` (`../tests/README.md`; fork PR `fix-links-to-testfolder` fixes this one, the real file is `packages/server/test/README.md`).
- `deckbuild-eval-harness.md` contains contributor-local absolute paths (`/Users/<name>/...`).
- README says Express 4; `package.json` has `express ^5.3.0`.

## E. Dependencies (R)

- `supertest` is in server `dependencies` (production) rather than `devDependencies`.
- `forever-monitor` is unmaintained; `aws-sdk` v2 (EOL) is still in server `devDependencies`.
- 15 of the 17 open upstream PRs are dependabot bumps, several majors; see `upstream-triage.md`.

## F. Test gaps

Server coverage (full run, before the added tests): **48.8 % lines, 42.7 % branches, 42.8 % functions**, 463 source files.

- `packages/utils/src` holds the core logic (filtering, drafting, records, import parsing, about 15k lines) but `collectCoverageFrom` in `packages/server/jest.config.mjs` only lists `src/**` of the server, so utils coverage is never measured. (Pointing `collectCoverageFrom` outside `rootDir` did not work either; measure it by running Jest from the repo root or adding a utils Jest project.)
- Low coverage where mistakes cost data: `dynamo/dao/CubeDynamoDao.ts` 43.8 % (438 uncovered lines, includes `updateCards`/`commitCards`), `dynamo/dao/PackageDynamoDao.ts` 0.8 %, `router/routes/cube/api/seedcrystal.ts` 5.5 % (an `updateCards` caller), `router/routes/cube/api/deckbuild.ts` 6.1 %, `router/routes/content.ts` 24.7 %, `router/routes/cube.ts` 35 %, `dynamo/dao/DraftDynamoDao.ts` 53.9 %, `dynamo/dao/UserDynamoDao.ts` 47 %.
- 0 % covered (40+ lines): `serverutils/dynamo-session-store.ts` (login sessions), `serverutils/updatecards.ts`, `serverutils/downloadModel.ts`, `dynamo/util.ts` (globally mocked in `jest.setup.ts`), and the `dynamo/models/*` files (probably legacy; check whether they are dead code, `knip` is configured).
- `packages/utils/src/drafting/draftFilter.ts` had no direct tests (added).

## G. Security review (public-safe summary)

Positives (the baseline here is strong):

- SSRF guard in `safeFetch.ts`; CSRF guard; CSP; DOMPurify on HTML sinks; `serialize-javascript` for state embedding; sessions have a `sessionVersion`; bcrypt login compares against a dummy hash when the user doesn't exist (no user-enumeration timing).
- Filter inputs are capped (`MAX_FILTER_LENGTH` 4000, `MAX_SEARCH_FILTER_LENGTH` 1000), regex clauses run on RE2 with caps and a CPU budget, import sizes are capped, expensive anonymous endpoints sit behind rate limiters.
- Existing tests already guard one ambiguity class (see the comment in `test/cards/filterParser.test.ts`).

Open items: see the ad-telemetry note above. Nothing else exploitable was found in the areas read.

## H. Probed and fine

- 40k-query seeded fuzz of `makeFilter`: no exceptions, no slow input, no ambiguity outside the mana-cost digit case.
- Swiss pairings with every pair already played (8 to 16 players): no blow-up.
- Custom sort filters are cached (`Sort.ts`), so re-parsing per card is avoided.
- `cubeCleanup.ts` (duplicate / overlap removal): carefully written, edge cases documented in comments (custom cards, vouchers, missing timestamps, stable survivor order) and covered by `test/cards/cubeCleanup.test.ts`.
- CSV/TXT download route builds its filter with `makeFilter` directly (no wrapper), so it isn't affected by `#5`.

## I. Not reviewed

`packages/cdk`, `recommenderService`, `ml`, `annotator`, most of `client` rendering code, the card-update jobs and `integrationTests`; the generated parser (`packages/utils/src/generated/filtering/cardFilters.js`) was not diffed against a fresh `npm run nearley`.
