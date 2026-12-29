import { CURRENCIES, currencyLabel, fractionDigits, searchCurrencies } from './currency';

function codesFor(text: string): string[] {
  return searchCurrencies(text).map(({ code }) => code);
}

describe('searchCurrencies', () => {
  it('finds a currency by code, name or part of it', () => {
    expect(codesFor('dop')).toEqual(['DOP']);
    expect(codesFor('Dominican')).toEqual(['DOP']);
    expect(codesFor('peso')).toEqual(expect.arrayContaining(['COP', 'DOP', 'MXN']));
  });

  it('accepts words in any order, extra spaces and missing accents', () => {
    expect(codesFor('  peso   dom ')).toEqual(['DOP']);
    expect(codesFor('sao tome')).toEqual(['STN']);
  });

  it('returns everything without text and nothing without matches', () => {
    expect(searchCurrencies(' ')).toHaveLength(CURRENCIES.length);
    expect(codesFor('zzz')).toEqual([]);
  });
});

describe('fractionDigits', () => {
  it('follows ISO 4217', () => {
    expect(['DOP', 'JPY', 'KWD'].map(fractionDigits)).toEqual([2, 0, 3]);
  });
});

describe('currencyLabel', () => {
  it('shows the code and the name, or only an unknown code', () => {
    expect(currencyLabel('DOP')).toBe('DOP – Dominican Peso');
    expect(currencyLabel('ABC')).toBe('ABC');
  });
});
