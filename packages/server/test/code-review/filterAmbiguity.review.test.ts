import { makeFilter } from '@utils/filtering/FilterCards';
import filterCardGrammar from '@utils/generated/filtering/cardFilters';
import { Grammar, Parser } from 'nearley';

// Code-review tests (fork only, see /code-review/README.md).
// `it.failing` marks a confirmed bug: the test passes while the bug exists and fails once it is fixed, which is the
// signal to turn it into a plain `it`. Plain `it` tests pin down behaviour that already works.

const grammar = Grammar.fromCompiled(filterCardGrammar as any);

// Number of complete parse trees nearley produces: 0 = syntax error, 1 = fine, >1 = ambiguous grammar.
const parseCount = (text: string): number => {
  const parser = new Parser(grammar);
  parser.feed(text);
  return parser.results.length;
};

describe('bare multi-digit numbers in mana-cost filters (m, mana, cost, cw, cast)', () => {
  // `{10}` is a single symbol, but a bare `10` can be read as {10} or as {1}{0} (values.ne: innerManaSymbol -> [0-9]:+
  // under manaSymbol:+), so the parse is ambiguous and makeFilter rejects the whole query.
  it.failing.each(['m>=10', 'm:12', 'm=33', 'mana>20', 'cost>10', 'cw:10', 'cast:12'])(
    '%s parses exactly once',
    (q) => {
      expect(parseCount(q)).toBe(1);
    },
  );

  it.failing.each(['m>=10', 'm:12', 'cost>10', 'cw:10'])('makeFilter accepts %s', (q) => {
    const { err, filter } = makeFilter(q);
    expect(err).toBeFalsy();
    expect(filter).not.toBeNull();
  });

  // Same query, braces make the symbol explicit, so these work today.
  it.each(['m:{10}', 'm>={10}', 'cw:{10}', 'm:{3}{3}', 'm>={2}{R}', 'm:3', 'm>=r', 'cw:{2}{R}'])(
    '%s parses exactly once',
    (q) => {
      expect(parseCount(q)).toBe(1);
    },
  );
});

describe('makeFilter error values', () => {
  // When the grammar is ambiguous, makeFilter hands back the array of parse results (functions) as `err`, typed `any`.
  // Callers only test it for truthiness, but anything that shows `err` to a person would render function bodies.
  it.failing('never returns the parse results as err', () => {
    expect(Array.isArray(makeFilter('m>=10').err)).toBe(false);
  });

  // Every syntax error gets the same generic message: no position, no expected token, no hint about regexes.
  it.each(['(a', 'a)', '"unclosed', 'o:/[/', 'c:', 'mv>=', 'a or', 'is:foo', 'f:notaformat'])(
    'gives %s the generic "Invalid filter"',
    (q) => {
      const { err, filter } = makeFilter(q);
      expect(filter).toBeNull();
      expect(err).toBe('Invalid filter');
    },
  );
});

describe('filter value validation gaps', () => {
  // `date>2020-13-45` is accepted: only the shape YYYY-MM-DD is checked, not that the date exists.
  it.failing('rejects a date that is not on the calendar', () => {
    expect(makeFilter('date>2020-13-45').err).toBeTruthy();
  });

  // popularity is a float percentage of cubes (update_metadata_dict.ts), but the grammar only takes integers, so a
  // fractional threshold, the useful range for rarely played cards, is a syntax error. (Fork PR #2 changes this.)
  it.failing('accepts a fractional popularity threshold', () => {
    expect(makeFilter('pop>12.5').err).toBeFalsy();
  });

  it('accepts a whole-number popularity threshold', () => {
    expect(makeFilter('pop>12').err).toBeFalsy();
  });
});

describe('typos in a filter', () => {
  it('drops an unknown keyword term next to valid ones and reports it as ignored', () => {
    const { err, filter } = makeFilter('t:goblin colr:red');
    expect(err).toBeFalsy();
    expect(filter?.ignored).toEqual(['colr:red']);
    expect(filter?.describe).toBe('type contains "goblin"');
  });

  it('rejects a query where every term was dropped instead of matching every card', () => {
    expect(makeFilter('colr:red').err).toBe('Invalid filter');
  });

  it('strict mode turns a dropped term into an error', () => {
    expect(makeFilter('t:goblin colr:red', { strict: true }).err).toBe('Invalid filter');
  });
});
