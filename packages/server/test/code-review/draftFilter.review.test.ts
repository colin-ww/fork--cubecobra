import Card from '@utils/datatypes/Card';
import { compileFilter, compileSlotFilter, matchingCards } from '@utils/drafting/draftFilter';

import { createCard, createCardDetails } from '../test-utils/data';

// Code-review tests (fork only, see /code-review/README.md). draftFilter.ts (custom draft-format slot filters) had no
// direct tests; createdraft.ts is the only caller. Tests marked "(current behaviour)" pin down something that may be
// surprising rather than something that is clearly a bug.

const card = (name: string, type: string, colors: string[], board: string, tags: string[] = []): Card =>
  createCard({
    details: createCardDetails({ name, name_lower: name.toLowerCase(), type, colors: colors as any }),
    board,
    tags,
  } as Partial<Card>);

const bolt = card('Lightning Bolt', 'Instant', ['R'], 'mainboard', ['removal']);
const elf = card('Llanowar Elves', 'Creature — Elf Druid', ['G'], 'mainboard', ['must have']);
const goblin = card('Goblin Guide', 'Creature — Goblin Scout', ['R'], 'mainboard');
const relic = card('Sol Ring', 'Artifact', [], 'mainboard');
const sideGoblin = card('Mogg Fanatic', 'Creature — Goblin', ['R'], 'maybeboard');
const sideArtifact = card('Mana Vault', 'Artifact', [], 'maybeboard');
const pool = [bolt, elf, goblin, relic, sideGoblin, sideArtifact];

const names = (cards: Card[]) => cards.map((c) => c.details?.name).sort();
const match = (filter: { fn: (c: Card) => boolean }) => names(pool.filter(filter.fn));

describe('compileFilter', () => {
  it.each(['', '*'])('%j matches every card and uses no fields', (text) => {
    const filter = compileFilter(text);
    expect(match(filter)).toEqual(names(pool));
    expect(filter.fieldsUsed).toEqual([]);
  });

  it('treats text without any operator as an exact tag', () => {
    expect(match(compileFilter('removal'))).toEqual(['Lightning Bolt']);
  });

  it('quotes a multi-word tag', () => {
    expect(match(compileFilter('must have'))).toEqual(['Llanowar Elves']);
  });

  it('uses text with an operator as a normal card filter', () => {
    expect(match(compileFilter('t:goblin'))).toEqual(['Goblin Guide', 'Mogg Fanatic']);
  });

  it('exposes the fields the filter reads', () => {
    expect(compileFilter('t:goblin c:r').fieldsUsed.sort()).toEqual(['colors', 'type_line']);
  });

  it.each(['(t:goblin', 't:goblin)', '"unclosed', 'o:/[/'])('throws for the unparsable filter %s', (text) => {
    expect(() => compileFilter(text)).toThrow(`Invalid card filter: ${text}`);
  });

  it('throws when every term is an unknown keyword', () => {
    expect(() => compileFilter('colr:green')).toThrow('Invalid card filter: colr:green');
  });

  // (current behaviour) Search is deliberately forgiving about unknown keywords (Scryfall does the same), but a slot
  // filter is written once and used silently at draft time: a typo in one clause widens the slot instead of failing.
  it('silently ignores a misspelled clause next to a valid one (current behaviour)', () => {
    expect(match(compileFilter('t:creature colr:green'))).toEqual(match(compileFilter('t:creature')));
    expect(match(compileFilter('t:creature colr:green'))).toContain('Goblin Guide');
  });
});

describe('compileSlotFilter', () => {
  it.each(['', '  ', '*', undefined])('%j draws from the mainboard only', (text) => {
    const filter = compileSlotFilter(text);
    expect(match(filter)).toEqual(['Goblin Guide', 'Lightning Bolt', 'Llanowar Elves', 'Sol Ring']);
    expect(filter.fieldsUsed).toContain('board');
  });

  it('uses the legacy board as the default scope', () => {
    expect(match(compileSlotFilter('', 'maybeboard'))).toEqual(['Mana Vault', 'Mogg Fanatic']);
    expect(match(compileSlotFilter('t:goblin', 'maybeboard'))).toEqual(['Mogg Fanatic']);
  });

  it('ignores an empty legacy board name', () => {
    expect(match(compileSlotFilter('t:goblin', ''))).toEqual(['Goblin Guide']);
  });

  it('scopes a filter without board= to the mainboard', () => {
    expect(match(compileSlotFilter('t:goblin'))).toEqual(['Goblin Guide']);
  });

  it('scopes both sides of a top-level "or" to the mainboard', () => {
    expect(match(compileSlotFilter('t:goblin or t:artifact'))).toEqual(['Goblin Guide', 'Sol Ring']);
  });

  it('trusts an explicit board= completely', () => {
    expect(match(compileSlotFilter('t:goblin board=maybeboard'))).toEqual(['Mogg Fanatic']);
    expect(match(compileSlotFilter('t:goblin (board=mainboard or board=maybeboard)'))).toEqual([
      'Goblin Guide',
      'Mogg Fanatic',
    ]);
  });

  it('a board= inside a negation still counts as the user choosing the board scope (current behaviour)', () => {
    // -board=maybeboard keeps every board except maybeboard, not "mainboard only".
    expect(match(compileSlotFilter('t:goblin -board=maybeboard'))).toEqual(['Goblin Guide']);
  });

  it('throws for an unparsable slot filter', () => {
    expect(() => compileSlotFilter('(t:goblin')).toThrow('Invalid card filter: (t:goblin');
  });
});

describe('matchingCards', () => {
  it('returns the input when there is no filter', () => {
    expect(matchingCards(pool, null)).toBe(pool);
  });

  it('filters with the compiled function', () => {
    expect(names(matchingCards(pool, compileFilter('t:artifact')))).toEqual(['Mana Vault', 'Sol Ring']);
  });
});
