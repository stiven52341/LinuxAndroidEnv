import { WeighIn } from './weigh-in';
import { nearestPoint, toWeightChart } from './weight-chart';

function weighIn(date: string, weight: number): WeighIn {
  return { id: date, date, weight };
}

describe('weight chart', () => {
  const weighIns = [
    weighIn('2026-01-01', 82_000),
    weighIn('2026-01-02', 81_000),
    weighIn('2026-01-05', 80_000),
  ];

  it('places the weigh-ins by day and weight', () => {
    const { points, ticks } = toWeightChart(weighIns, 'kg');

    expect(points.map(({ x, y }) => [x, y])).toEqual([
      [0, 0],
      [25, 50],
      [100, 100],
    ]);
    expect(ticks.map(({ label }) => label)).toEqual(['80', '81', '82']);
  });

  it('keeps a few round lines for any range', () => {
    const wide = [weighIn('2026-01-01', 140_300), weighIn('2026-06-01', 71_200)];
    const { points, ticks } = toWeightChart(wide, 'kg');

    expect(ticks.map(({ label }) => label)).toEqual(['60', '80', '100', '120', '140', '160']);
    expect(points.every(({ y }) => y >= 0 && y <= 100)).toBe(true);
  });

  it('works when the weight does not change or there is only one', () => {
    expect(toWeightChart(weighIns.slice(0, 1), 'kg').points).toMatchObject([{ x: 50, y: 100 }]);
    expect(toWeightChart([], 'kg').points).toEqual([]);
  });

  it('finds the closest weigh-in', () => {
    const { points } = toWeightChart(weighIns, 'kg');

    expect(nearestPoint(points, 40).weighIn).toBe(weighIns[1]);
    expect(nearestPoint(points, 90).weighIn).toBe(weighIns[2]);
  });
});
