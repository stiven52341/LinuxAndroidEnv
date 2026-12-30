import { vi } from 'vitest';

import { InvalidInputError, requireText, toFormError } from './form-error';

describe('toFormError', () => {
  it('shows problems the user can fix', () => {
    expect(toFormError(new InvalidInputError('Enter a name'))).toBe('Enter a name');
  });

  it('logs unexpected errors and hides their details', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(toFormError(new Error('SQLITE_FULL'))).not.toContain('SQLITE_FULL');
    expect(log).toHaveBeenCalledOnce();
    log.mockRestore();
  });
});

describe('requireText', () => {
  it('trims the text and rejects blanks', () => {
    expect(requireText(' Bank ', 'Enter a name')).toBe('Bank');
    expect(() => requireText('  ', 'Enter a name')).toThrow('Enter a name');
  });
});
