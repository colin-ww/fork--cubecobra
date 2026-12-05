import filterCardGrammar from '@utils/generated/filtering/cardFilters';
import { Grammar, Parser } from 'nearley';

// Code-review test (fork only, see /code-review/README.md).
//
// Nearley returns every derivation of an input, and makeFilter treats anything but exactly one as invalid, so an
// ambiguous rule is both a functional bug (valid-looking queries are rejected) and a parse-cost risk (the number of
// derivations multiplies). This builds keyword x operator x value-shape queries and counts derivations for each, so a
// new ambiguous rule shows up here instead of in production. The cases are shapes that real queries contain.

const grammar = Grammar.fromCompiled(filterCardGrammar as any);

const parseCount = (text: string): number => {
  const parser = new Parser(grammar);
  try {
    parser.feed(text);
  } catch {
    return 0;
  }
  return parser.results.length;
};

const KEYWORDS = [
  'mv',
  'cmc',
  'c',
  'color',
  'ci',
  'id',
  'cc',
  't',
  'type',
  'o',
  'fo',
  'n',
  'name',
  'm',
  'mana',
  'cost',
  'cw',
  'cast',
  'd',
  'dev',
  'devotion',
  'p',
  'usd',
  'np',
  'fp',
  'pe',
  'tix',
  'r',
  'pow',
  'tou',
  'pt',
  'loy',
  'a',
  'artist',
  'artists',
  's',
  'set',
  'e',
  'st',
  'f',
  'ban',
  'restricted',
  'is',
  'not',
  'kw',
  'otag',
  'atag',
  'function',
  'art',
  'tag',
  'notes',
  'game',
  'in',
  'year',
  'fy',
  'date',
  'cn',
  'layout',
  'border',
  'lang',
  'produces',
  'unique',
  'order',
  'direction',
  'prefer',
  'include',
  'quantity',
  'count',
  'board',
  'words',
  'elo',
  'pop',
  'cubes',
  'picks',
  'edhrec',
  'salt',
  'fin',
  'stat',
];
const OPERATORS = [':', '>=', '='];
const VALUE_SHAPES = {
  digits: '11111111',
  letters: 'aaaaaaaa',
  colors: 'rgrgrgrg',
  braces: '{r}{r}{r}{r}{r}{r}',
  parens: '(r)(r)(r)(r)(r)',
  decimals: '1.55555',
  hyphens: 'a-a-a-a-a',
  slashes: 'r/g/r/g',
  digitsAndLetters: '1a1a1a1a',
};

// The one known ambiguity: bare digit runs in the mana-cost keywords (see the filter ambiguity issue in this fork).
const KNOWN_AMBIGUOUS = /^(m|mana|cost|cw|cast)[:>=]+(11111111|1a1a1a1a)$/;

describe('filter grammar ambiguity matrix', () => {
  const ambiguous: string[] = [];
  for (const keyword of KEYWORDS) {
    for (const operator of OPERATORS) {
      for (const value of Object.values(VALUE_SHAPES)) {
        const query = `${keyword}${operator}${value}`;
        if (parseCount(query) > 1) ambiguous.push(query);
      }
    }
  }

  it('finds no ambiguous keyword/operator/value combination beyond the known one', () => {
    expect(ambiguous.filter((query) => !KNOWN_AMBIGUOUS.test(query))).toEqual([]);
  });

  it('still reproduces the known ambiguity (delete KNOWN_AMBIGUOUS and this test once it is fixed)', () => {
    expect(ambiguous.filter((query) => KNOWN_AMBIGUOUS.test(query)).length).toBeGreaterThan(0);
  });

  it.each([
    'a b c d e f g h',
    'a or b or c or d or e',
    '-a -b -c -d -e',
    '(a)(b)(c)',
    '!a!b!c',
    '"a""b""c"',
    'a:b:c:d',
    '/a/ /b/ /c/',
    'o:/a//b//c/',
    '1 1 1 1 1 1',
    '11111111',
    '$1$1$1',
  ])('structural shape %j is unambiguous', (query) => {
    expect(parseCount(query)).toBeLessThanOrEqual(1);
  });
});
