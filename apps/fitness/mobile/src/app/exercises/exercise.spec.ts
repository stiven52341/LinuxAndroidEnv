import { LEGS } from '../../testing/fixtures';
import {
  ExerciseDraft,
  describeExercise,
  newExerciseDraft,
  toExercise,
  toExerciseDraft,
} from './exercise';

const [SQUAT, LUNGE] = LEGS.exercises;

describe('exercise', () => {
  it('keeps its values when it is edited', () => {
    expect(toExercise(toExerciseDraft(SQUAT, 'kg'), 'kg')).toEqual(SQUAT);
    expect(toExercise(toExerciseDraft(LUNGE, 'lb'), 'lb')).toEqual(LUNGE);
  });

  it('has no weight if it is zero', () => {
    expect(toExercise({ ...toExerciseDraft(SQUAT, 'kg'), weight: '0' }, 'kg').weight).toBeNull();
  });

  it.each<[Partial<ExerciseDraft>, string]>([
    [{ name: ' ' }, 'name'],
    [{ sets: '' }, 'sets and reps of Squat'],
    [{ reps: '0' }, 'sets and reps of Squat'],
    [{ weight: '-5' }, 'weight of Squat'],
  ])('rejects %o', (changes, message) => {
    const draft = { ...newExerciseDraft(), ...toExerciseDraft(SQUAT, 'kg'), ...changes };

    expect(() => toExercise(draft, 'kg')).toThrow(message);
  });

  it('is described with its work', () => {
    expect(describeExercise(SQUAT, 'kg')).toBe('4 × 8 · 61.25 kg');
    expect(describeExercise(LUNGE, 'kg')).toBe('3 × 12');
  });
});
