import { Component, computed, input } from '@angular/core';
import { Series } from '../../core/models/indicators';

@Component({
  selector: 'app-sparkline',
  template: `
    <svg
      [attr.viewBox]="'0 0 100 ' + height()"
      preserveAspectRatio="none"
      class="block w-full"
      aria-hidden="true"
    >
      <path [attr.d]="area()" [attr.fill]="color()" opacity="0.09" />
      <polyline
        [attr.points]="line()"
        fill="none"
        [attr.stroke]="color()"
        stroke-width="1.25"
        vector-effect="non-scaling-stroke"
      />
      @if (last(); as point) {
        <circle
          [attr.cx]="point.x"
          [attr.cy]="point.y"
          r="1.6"
          [attr.fill]="color()"
          vector-effect="non-scaling-stroke"
        />
      }
    </svg>
  `,
})
export class SparklineComponent {
  readonly series = input<Series>([]);
  readonly color = input('#f0b429');
  readonly height = input(40);

  readonly points = computed(() => {
    const series = this.series();
    if (!series.length) return [];
    const values = series.map((point) => point.value);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    const height = this.height();
    return series.map((point, index) => ({
      x: (index / Math.max(series.length - 1, 1)) * 100,
      y: height - 2 - ((point.value - min) / span) * (height - 4),
    }));
  });

  readonly line = computed(() =>
    this.points()
      .map((point) => `${point.x.toFixed(2)},${point.y.toFixed(2)}`)
      .join(' '),
  );

  readonly area = computed(() => {
    const points = this.points();
    if (!points.length) return '';
    const height = this.height();
    const first = points[0];
    const body = points
      .map((point) => `L${point.x.toFixed(2)},${point.y.toFixed(2)}`)
      .join(' ');
    return `M${first.x},${height} ${body} L100,${height} Z`;
  });

  readonly last = computed(() => this.points().at(-1) ?? null);
}
