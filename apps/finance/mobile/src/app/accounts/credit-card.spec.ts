import { CARD, WALLET } from '../../testing/fixtures';
import { availableCredit, nextClosingDate, parseClosingDay } from './credit-card';

describe('availableCredit', () => {
  const card = { ...CARD, creditLimit: 50_000 };

  it('is the limit minus what is owed', () => {
    expect(availableCredit({ ...card, balance: -30_000 })).toBe(20_000);
  });

  it('is negative over the limit', () => {
    expect(availableCredit({ ...card, balance: -50_001 })).toBe(-1);
  });

  it('is unknown without a limit', () => {
    expect(availableCredit({ ...WALLET, balance: 100 })).toBeNull();
  });
});

describe('nextClosingDate', () => {
  it.each([
    [20, '2026-12-19', '2026-12-20'],
    [20, '2026-12-20', '2026-12-20'],
    [20, '2026-12-21', '2027-01-20'],
    [5, '2026-03-01', '2026-03-05'],
    [31, '2026-02-10', '2026-02-28'],
    [30, '2026-01-31', '2026-02-28'],
  ])('of day %i from %s is %s', (closingDay, from, expected) => {
    expect(nextClosingDate(closingDay, from)).toBe(expected);
  });
});

describe('parseClosingDay', () => {
  it('is optional', () => {
    expect(parseClosingDay(' ')).toBeNull();
    expect(parseClosingDay('31')).toBe(31);
  });

  it.each(['0', '32', '1.5', '-1', 'x'])('rejects %s', (text) => {
    expect(() => parseClosingDay(text)).toThrow('closing day');
  });
});
