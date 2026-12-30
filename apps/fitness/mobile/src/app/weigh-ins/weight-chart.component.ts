import { Component, computed, input, linkedSignal } from '@angular/core';

import { formatShortDate } from '../shared/dates';
import { WeightUnit, formatWeight } from '../shared/weight';
import { WeighIn } from './weigh-in';
import { nearestPoint, toWeightChart } from './weight-chart';

const FULL = 100;
/** More dots than these hide the line. */
const MAX_DOTS = 20;

/** Line with the weight over time. Touching it shows the weight of the closest day. */
@Component({
  selector: 'app-weight-chart',
  templateUrl: 'weight-chart.component.html',
  styleUrl: 'weight-chart.component.scss',
})
export class WeightChartComponent {
  /** Weigh-ins from the oldest one. */
  readonly weighIns = input.required<WeighIn[]>();
  readonly unit = input.required<WeightUnit>();

  protected readonly chart = computed(() => toWeightChart(this.weighIns(), this.unit()));
  protected readonly line = computed(() =>
    this.chart()
      .points.map(({ x, y }) => `${x},${y}`)
      .join(' '),
  );
  protected readonly dots = computed(() =>
    this.chart().points.length <= MAX_DOTS ? this.chart().points : [],
  );
  /** The last weigh-in, until the user chooses another one. */
  protected readonly selected = linkedSignal(() => this.chart().points.at(-1));
  protected readonly days = computed(() =>
    [this.weighIns()[0], this.weighIns().at(-1)].map((item) => formatShortDate(item?.date ?? '')),
  );
  protected readonly formatShortDate = formatShortDate;
  protected readonly formatWeight = formatWeight;

  protected select(event: PointerEvent, plot: HTMLElement): void {
    const { left, width } = plot.getBoundingClientRect();
    this.selected.set(nearestPoint(this.chart().points, ((event.clientX - left) / width) * FULL));
  }
}
