import { Decimal } from 'decimal.js';

import { daysBetween } from '../shared/dates';
import { formatNumber } from '../shared/numbers';
import { WeightUnit, toUnit } from '../shared/weight';
import { WeighIn } from './weigh-in';

/** Steps between the lines of the axis that are easy to read. */
const STEPS = [1, 2, 5, 10, 20, 50, 100, 200, 500];
/** Steps that the weights can cover. Rounding the ends can add one more. */
const MAX_STEPS = 4;
const FULL = 100;
const MIDDLE = 50;

/** Weigh-in placed in the chart. The positions are percentages from its top left corner. */
export interface ChartPoint {
  weighIn: WeighIn;
  x: number;
  y: number;
}

/** Line of the weight axis. */
export interface ChartTick {
  label: string;
  y: number;
}

/** What the chart draws. */
export interface WeightChart {
  points: ChartPoint[];
  ticks: ChartTick[];
}

/**
 * Places the weigh-ins, from the oldest one, by their day and weight. The axis does not start at
 * zero: a change of some kilograms would not be visible.
 */
export function toWeightChart(weighIns: WeighIn[], unit: WeightUnit): WeightChart {
  if (weighIns.length === 0) {
    return { points: [], ticks: [] };
  }
  const weights = weighIns.map(({ weight }) => toUnit(weight, unit));
  const axis = toAxis(Decimal.min(...weights), Decimal.max(...weights));
  const [bottom, top] = [axis[0], axis[axis.length - 1]];
  const toY = (weight: Decimal) =>
    top.minus(weight).dividedBy(top.minus(bottom)).times(FULL).toNumber();

  const start = weighIns[0].date;
  const days = daysBetween(start, weighIns[weighIns.length - 1].date);
  return {
    points: weighIns.map((weighIn, index) => ({
      weighIn,
      x: days === 0 ? MIDDLE : (daysBetween(start, weighIn.date) / days) * FULL,
      y: toY(weights[index]),
    })),
    ticks: axis.map((value) => ({ label: formatNumber(value), y: toY(value) })),
  };
}

/** Point closest to a horizontal position, which is all that a finger has to aim at. */
export function nearestPoint(points: ChartPoint[], x: number): ChartPoint {
  return points.reduce((nearest, point) =>
    Math.abs(point.x - x) < Math.abs(nearest.x - x) ? point : nearest,
  );
}

/** Round values that cover the weights, from the lowest one. There are always two at least. */
function toAxis(minimum: Decimal, maximum: Decimal): Decimal[] {
  const range = maximum.minus(minimum);
  const step = STEPS.find((value) => range.dividedBy(value).lessThanOrEqualTo(MAX_STEPS));
  const interval = new Decimal(step ?? STEPS[STEPS.length - 1]);
  const first = minimum.dividedBy(interval).floor();
  const last = Decimal.max(maximum.dividedBy(interval).ceil(), first.plus(1));
  return Array.from({ length: last.minus(first).toNumber() + 1 }, (_, index) =>
    first.plus(index).times(interval),
  );
}
