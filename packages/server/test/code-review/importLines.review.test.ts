import { MAX_IMPORT_LINE_COUNT, parseNonCSVLine } from '@utils/importParsing';

// Code-review tests (fork only, see /code-review/README.md). `it.failing` = confirmed bug, see filterAmbiguity.review.test.ts.
// "(current behaviour)" marks something surprising that may be intended.

describe('Moxfield finish markers', () => {
  // Moxfield's text export marks foils with a trailing *F* and etched with *E*. serverutils/mlPlayground.ts strips them
  // before calling parseNonCSVLine, but the cube bulk upload (serverutils/cube.ts), the voucher/printing import
  // (cubefn.ts) and the decklist parser (decklistParsing.ts) don't. The suffix then defeats the set/number match, so the
  // whole line, set and number included, becomes the "card name" and the card can't be found.
  it.failing('reads a *F* foil line as name, set and collector number', () => {
    expect(parseNonCSVLine('1 Lightning Bolt (M11) 149 *F*')).toMatchObject({
      name: 'Lightning Bolt',
      set: 'M11',
      collectorNumber: '149',
    });
  });

  it.failing('reads an *E* etched line as name, set and collector number', () => {
    expect(parseNonCSVLine('1 Mountain (UNF) 235 *E*')).toMatchObject({
      name: 'Mountain',
      set: 'UNF',
      collectorNumber: '235',
    });
  });

  it('shows what happens today: the whole line becomes the name', () => {
    expect(parseNonCSVLine('1 Lightning Bolt (M11) 149 *F*')).toEqual({
      count: 1,
      name: 'Lightning Bolt (M11) 149 *F*',
      set: undefined,
      collectorNumber: undefined,
    });
  });

  it('works without the marker', () => {
    expect(parseNonCSVLine('1 Lightning Bolt (M11) 149')).toMatchObject({
      name: 'Lightning Bolt',
      set: 'M11',
      collectorNumber: '149',
    });
  });
});

describe('a trailing [tag] after "(set) number"', () => {
  // Only one bracket group is understood, and it is always the last one, so a category/tag suffix is read as the set
  // and "(m11) 149" stays in the name.
  it.failing('is not mistaken for the set', () => {
    expect(parseNonCSVLine('1x Lightning Bolt (m11) 149 [Burn]')).toMatchObject({
      name: 'Lightning Bolt',
      set: 'm11',
      collectorNumber: '149',
    });
  });

  it('shows what happens today: the tag becomes the set', () => {
    expect(parseNonCSVLine('1x Lightning Bolt (m11) 149 [Burn]')).toMatchObject({
      name: 'Lightning Bolt (m11) 149',
      set: 'Burn',
    });
  });
});

describe('quantity edge cases (current behaviour)', () => {
  it('a card whose name starts with a year is read as a count + a shorter name', () => {
    // "1996 World Champion" is a real card name; 1996 is taken as the count and capped.
    expect(parseNonCSVLine('1996 World Champion')).toMatchObject({
      count: MAX_IMPORT_LINE_COUNT,
      name: 'World Champion',
    });
  });

  it('writing the count first avoids that', () => {
    expect(parseNonCSVLine('1 1996 World Champion')).toMatchObject({ count: 1, name: '1996 World Champion' });
  });

  it('a spaced multiplier ("2 x Name") keeps the x in the name', () => {
    expect(parseNonCSVLine('2 x Lightning Bolt')).toMatchObject({ count: 2, name: 'x Lightning Bolt' });
  });

  it('a trailing multiplier ("Name x2") stays part of the name', () => {
    expect(parseNonCSVLine('Lightning Bolt x2')).toMatchObject({ count: 1, name: 'Lightning Bolt x2' });
  });

  it('a full-width digit is not a count', () => {
    expect(parseNonCSVLine('１ Lightning Bolt')).toMatchObject({ count: 1, name: '１ Lightning Bolt' });
  });

  it('a "SB:" prefix is not understood here', () => {
    expect(parseNonCSVLine('SB: 1 Lightning Bolt')).toMatchObject({ count: 1, name: 'SB: 1 Lightning Bolt' });
  });
});

describe('formats that already work', () => {
  it.each([
    ['1 Lightning Bolt [M11] 149', { name: 'Lightning Bolt', set: 'M11', collectorNumber: '149' }],
    ['1 Lightning Bolt\t(M11)\t149', { name: 'Lightning Bolt', set: 'M11', collectorNumber: '149' }],
    ['1 Fire // Ice (MH2) 290', { name: 'Fire // Ice', set: 'MH2', collectorNumber: '290' }],
    ['1 Fire // Ice', { name: 'Fire // Ice', set: undefined }],
    ['1 Lightning Bolt (PLST) M11-149', { name: 'Lightning Bolt', set: 'PLST', collectorNumber: 'M11-149' }],
    [
      '1 B.F.M. (Big Furry Monster) (UNH) 28',
      { name: 'B.F.M. (Big Furry Monster)', set: 'UNH', collectorNumber: '28' },
    ],
    ["1 Erase (Not the Urza's Legacy One) (PRM) 1", { name: "Erase (Not the Urza's Legacy One)", set: 'PRM' }],
  ])('%j', (line, expected) => {
    expect(parseNonCSVLine(line)).toMatchObject(expected);
  });
});
