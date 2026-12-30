import { ageOn, today } from '../shared/dates';
import { InvalidInputError, requireText } from '../shared/form-error';
import { WeightUnit } from '../shared/weight';
import { WeighInFrequency } from '../weigh-ins/weigh-in-schedule';
import { HeightText, HeightUnit, parseHeight, toHeightText } from './height';

const MIN_HEIGHT = 500;
const MAX_HEIGHT = 2_500;
const MAX_AGE = 120;

/** What the app knows about the user. */
export interface Profile {
  birthDate: string;
  /** Height in millimeters. */
  height: number;
  heightUnit: HeightUnit;
  weightUnit: WeightUnit;
  weighInFrequency: WeighInFrequency;
}

/** What the user types about themselves. */
export interface ProfileDraft {
  birthDate: string;
  heightText: HeightText;
  heightUnit: HeightUnit;
  weightUnit: WeightUnit;
}

/** Fields before the user types anything. */
export const EMPTY_PROFILE_DRAFT: ProfileDraft = {
  birthDate: '',
  heightText: { centimeters: '', feet: '', inches: '' },
  heightUnit: 'cm',
  weightUnit: 'kg',
};

/** Fields to edit a profile. */
export function toProfileDraft(profile: Profile): ProfileDraft {
  const { birthDate, height, heightUnit, weightUnit } = profile;
  return { birthDate, heightText: toHeightText(height), heightUnit, weightUnit };
}

/**
 * Checks what the user typed.
 *
 * @throws InvalidInputError if something is missing or impossible
 */
export function toProfile(draft: ProfileDraft, weighInFrequency: WeighInFrequency): Profile {
  const { birthDate, heightUnit, weightUnit } = draft;
  requireText(birthDate, 'Enter your date of birth');
  if (validAge(birthDate) === null) {
    throw new InvalidInputError('Check your date of birth');
  }
  const height = validHeight(draft);
  if (height === null) {
    throw new InvalidInputError('Check your height');
  }
  return { birthDate, height, heightUnit, weightUnit, weighInFrequency };
}

/** Age of someone born on a day, or `null` if it is empty or impossible. */
export function validAge(birthDate: string): number | null {
  const age = birthDate ? ageOn(today(), birthDate) : -1;
  return age >= 0 && age <= MAX_AGE ? age : null;
}

/** Height typed by the user in millimeters, or `null` if it is not the one of a person. */
export function validHeight({ heightText, heightUnit }: ProfileDraft): number | null {
  const height = parseHeight(heightText, heightUnit);
  return height !== null && height >= MIN_HEIGHT && height <= MAX_HEIGHT ? height : null;
}

/**
 * Changes the unit of the height and converts what is already typed. Feet and inches are less
 * precise, so nothing changes if both units already say the same: coming back from feet must not
 * alter the centimeters.
 */
export function changeHeightUnit(draft: ProfileDraft, heightUnit: HeightUnit): ProfileDraft {
  const height = parseHeight(draft.heightText, draft.heightUnit);
  const heightText =
    height === null || unitsAgree(draft.heightText) ? draft.heightText : toHeightText(height);
  return { ...draft, heightUnit, heightText };
}

function unitsAgree(text: HeightText): boolean {
  const height = parseHeight(text, 'cm');
  if (height === null) {
    return false;
  }
  const { feet, inches } = toHeightText(height);
  return text.feet === feet && text.inches === inches;
}
