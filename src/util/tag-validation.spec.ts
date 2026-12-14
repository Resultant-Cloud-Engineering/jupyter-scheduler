import {
  emailTagErrors,
  isEmailTag,
  MAX_EMAIL_TAGS,
  OWNER_PREFIX
} from './tag-validation';

const owner = (email: string) => `${OWNER_PREFIX}${email}`;

describe('email tags', () => {
  it('accepts a single address and rejects malformed ones', () => {
    expect(isEmailTag('user@state.co.us')).toBe(true);
    expect(isEmailTag('  user@state.co.us  ')).toBe(true);
    expect(isEmailTag('not-an-email')).toBe(false);
    expect(isEmailTag('user@')).toBe(false);
    expect(isEmailTag('a b@state.co.us')).toBe(false);
    expect(isEmailTag('')).toBe(false);
  });

  it('requires 1 to 5 owner emails and leaves other tags free-form', () => {
    expect(emailTagErrors(undefined, true).list).toBe('required');
    expect(emailTagErrors([], true).list).toBe('required');
    expect(emailTagErrors(['weekly-report'], true).list).toBe('required');
    expect(emailTagErrors([owner('user@state.co.us')], true).list).toBe(null);
    expect(
      emailTagErrors(
        [owner('user@state.co.us'), 'weekly-report', 'user@state.co.us'],
        true
      ).list
    ).toBe(null);
    expect(
      emailTagErrors(
        Array.from({ length: MAX_EMAIL_TAGS }, (_, i) =>
          owner(`u${i}@state.co.us`)
        ),
        true
      ).list
    ).toBe(null);
    expect(
      emailTagErrors(
        Array.from({ length: MAX_EMAIL_TAGS + 1 }, (_, i) =>
          owner(`u${i}@state.co.us`)
        ),
        true
      ).list
    ).toBe('max');
  });

  it('flags a bad owner address, a duplicate, and a blank free-form tag', () => {
    expect(emailTagErrors([owner('user@')], true).owners[0]).toBe('format');
    expect(emailTagErrors([owner('')], true).owners[0]).toBe('blank');
    expect(
      emailTagErrors(
        [owner('user@state.co.us'), owner('user@state.co.us')],
        true
      ).owners[1]
    ).toBe('duplicate');
    expect(
      emailTagErrors([owner('user@state.co.us'), ' '], true).freeform[0]
    ).toBe('blank');
  });
});
