import { InvalidInputError } from '../shared/form-error';
import { EMPTY_PROFILE_DRAFT, ProfileDraft, changeHeightUnit, toProfile } from './profile';

const DRAFT: ProfileDraft = {
  ...EMPTY_PROFILE_DRAFT,
  birthDate: '1998-05-10',
  heightText: { centimeters: '175.5', feet: '', inches: '' },
};

describe('profile', () => {
  it('is created from what the user types', () => {
    expect(toProfile(DRAFT, 'monthly')).toEqual({
      birthDate: '1998-05-10',
      height: 1755,
      heightUnit: 'cm',
      weightUnit: 'kg',
      weighInFrequency: 'monthly',
    });
  });

  it.each<[string, Partial<ProfileDraft>]>([
    ['no date of birth', { birthDate: '' }],
    ['a date of birth in the future', { birthDate: '2999-01-01' }],
    ['an impossible age', { birthDate: '1800-01-01' }],
    ['no height', { heightText: EMPTY_PROFILE_DRAFT.heightText }],
    ['a height in meters', { heightText: { ...DRAFT.heightText, centimeters: '1.75' } }],
  ])('rejects %s', (_, changes) => {
    expect(() => toProfile({ ...DRAFT, ...changes }, 'monthly')).toThrow(InvalidInputError);
  });

  it('converts the height when its unit changes, and back without losing precision', () => {
    const inFeet = changeHeightUnit(DRAFT, 'ft');
    expect(inFeet.heightText).toMatchObject({ feet: '5', inches: '9' });

    expect(changeHeightUnit(inFeet, 'cm').heightText.centimeters).toBe('175.5');
  });

  it('uses the new height if it changed in the other unit', () => {
    const inFeet = changeHeightUnit(DRAFT, 'ft');
    const taller = { ...inFeet, heightText: { ...inFeet.heightText, inches: '10' } };

    expect(changeHeightUnit(taller, 'cm').heightText.centimeters).toBe('177.8');
  });

  it('uses the new centimeters if they changed after converting them', () => {
    const converted = changeHeightUnit(changeHeightUnit(DRAFT, 'ft'), 'cm');
    const taller = { ...converted, heightText: { ...converted.heightText, centimeters: '180' } };

    expect(changeHeightUnit(taller, 'ft').heightText).toMatchObject({ feet: '5', inches: '11' });
  });
});
