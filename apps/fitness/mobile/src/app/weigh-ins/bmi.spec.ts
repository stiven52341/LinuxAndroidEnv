import { bmiCategory, bodyMassIndex } from './bmi';

describe('body mass index', () => {
  it('is the weight divided by the square of the height', () => {
    expect(bodyMassIndex(80_000, 1_750)).toBe(26.1);
    expect(bodyMassIndex(70_000, 2_000)).toBe(17.5);
  });

  it.each([
    [18.4, 'Underweight'],
    [18.5, 'Normal weight'],
    [24.9, 'Normal weight'],
    [25, 'Overweight'],
    [29.9, 'Overweight'],
    [30, 'Obesity'],
  ])('%f is %s', (index, category) => {
    expect(bmiCategory(index, 20)).toBe(category);
  });

  it('has no category before adulthood', () => {
    expect(bmiCategory(22, 19)).toBeNull();
  });
});
