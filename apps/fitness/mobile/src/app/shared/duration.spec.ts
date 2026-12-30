import { formatClock, formatDuration, parseDuration, toDurationText } from './duration';

describe('duration', () => {
  it('reads its fields, where an empty one is zero', () => {
    expect(parseDuration({ hours: '1', minutes: '', seconds: '5' })).toBe(3605);
    expect(parseDuration(toDurationText(5025))).toBe(5025);
  });

  it.each([
    { hours: '', minutes: '', seconds: '' },
    { hours: '24', minutes: '0', seconds: '0' },
    { hours: '0', minutes: '60', seconds: '0' },
    { hours: '0', minutes: '1.5', seconds: '0' },
  ])('rejects %o', (text) => {
    expect(parseDuration(text)).toBeNull();
  });

  it('is shown as a clock', () => {
    expect(formatClock(307)).toBe('5:07');
    expect(formatClock(3907)).toBe('1:05:07');
  });

  it('is shown as text', () => {
    expect(formatDuration(1935)).toBe('32 min 15 s');
    expect(formatDuration(3907)).toBe('1 h 5 min');
    expect(formatDuration(0)).toBe('0 min');
  });
});
