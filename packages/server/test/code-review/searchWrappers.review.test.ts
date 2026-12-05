import { makeFilter } from '@utils/filtering/FilterCards';
import { budgetRegexFilter } from 'serverutils/filterBudget';
import { applyUniversesBeyondSetting, excludeUniversesBeyond } from 'serverutils/universesBeyond';

// Code-review tests (fork only, see /code-review/README.md). `it.failing` = confirmed bug, see filterAmbiguity.review.test.ts.
//
// searchAllCards() reads `filter.directives` (unique:, ++, order:, direction:, prefer:), but the two wrappers the
// search routes put around a parsed filter rebuild it with Object.assign and copy only fieldsUsed/stringify/describe
// (+ regexes). The directives are lost, so these queries silently stop sorting / de-duplicating.

const PLAIN = 't:goblin order:cmc unique:prints prefer:oldest';
const WITH_REGEX = 'o:/draw a card/ order:cmc unique:prints';

const parse = (text: string) => {
  const { filter, err } = makeFilter(text);
  expect(err).toBeFalsy();
  return filter!;
};

describe('parsed filters carry search directives', () => {
  it('for a plain query', () => {
    expect(parse(PLAIN).directives).toEqual({ order: 'Mana Value', unique: 'prints', prefer: 'first' });
  });

  it('for a regex query', () => {
    expect(parse(WITH_REGEX).directives).toEqual({ order: 'Mana Value', unique: 'prints' });
  });
});

describe('budgetRegexFilter (used by every search route)', () => {
  it('returns a filter without regex untouched', () => {
    const filter = parse(PLAIN);
    expect(budgetRegexFilter(filter)).toBe(filter);
  });

  it('keeps fieldsUsed, stringify, describe and regexes on a regex filter', () => {
    const filter = parse(WITH_REGEX);
    const wrapped = budgetRegexFilter(filter)!;
    expect(wrapped).not.toBe(filter);
    expect(wrapped.fieldsUsed).toEqual(filter.fieldsUsed);
    expect(wrapped.stringify).toBe(filter.stringify);
    expect(wrapped.describe).toBe(filter.describe);
    expect(wrapped.regexes).toEqual(filter.regexes);
  });

  it.failing('keeps directives on a regex filter', () => {
    const filter = parse(WITH_REGEX);
    expect(budgetRegexFilter(filter)!.directives).toEqual(filter.directives);
  });
});

describe('applyUniversesBeyondSetting (the "Hide Universes Beyond" account setting)', () => {
  it('returns the filter itself when the user does not hide Universes Beyond', () => {
    const filter = parse(PLAIN);
    expect(applyUniversesBeyondSetting(filter, { hideUniversesBeyond: false }, PLAIN)).toBe(filter);
    expect(applyUniversesBeyondSetting(filter, undefined, PLAIN)).toBe(filter);
  });

  it('returns the filter itself when the query asks for Universes Beyond outright', () => {
    const filter = parse('is:ub order:cmc');
    expect(applyUniversesBeyondSetting(filter, { hideUniversesBeyond: true }, 'is:ub order:cmc')).toBe(filter);
  });

  it('keeps fieldsUsed, stringify and describe when hiding', () => {
    const filter = parse(PLAIN);
    const wrapped = excludeUniversesBeyond(filter);
    expect(wrapped.fieldsUsed).toEqual(filter.fieldsUsed);
    expect(wrapped.stringify).toBe(filter.stringify);
    expect(wrapped.describe).toBe(filter.describe);
  });

  it.failing('keeps directives when hiding', () => {
    const filter = parse(PLAIN);
    expect(applyUniversesBeyondSetting(filter, { hideUniversesBeyond: true }, PLAIN)!.directives).toEqual(
      filter.directives,
    );
  });

  it.failing(
    'keeps regexes when hiding (latent: every route applies budgetRegexFilter first, so nothing reads them yet)',
    () => {
      const filter = parse(WITH_REGEX);
      expect(excludeUniversesBeyond(filter).regexes).toEqual(filter.regexes);
    },
  );

  it.failing('keeps directives through both wrappers, in the order searchcards.ts applies them', () => {
    const filter = parse(WITH_REGEX);
    const wrapped = applyUniversesBeyondSetting(budgetRegexFilter(filter), { hideUniversesBeyond: true }, WITH_REGEX);
    expect(wrapped!.directives).toEqual(filter.directives);
  });
});
