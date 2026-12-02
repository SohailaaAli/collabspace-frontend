import { useId, useState } from 'react';
import type { CSSProperties } from 'react';
import styles from './monthly-plot.module.css';

export type MonthlyPoint = {
  label: string;
  detail?: string;
  value: number;
  future?: boolean;
};

export function MonthlyPlot({
  points,
  title,
  format,
  futureLabel,
  maxValue,
}: {
  points: readonly MonthlyPoint[];
  title: string;
  format: (value: number) => string;
  futureLabel: string;
  maxValue?: number;
}) {
  const gradient = useId();
  const [active, setActive] = useState<number>();
  const step =
    maxValue === undefined
      ? Math.max(1, Math.ceil(Math.max(0, ...points.map((p) => p.value)) / 4))
      : maxValue / 4;
  const ticks = [4, 3, 2, 1, 0];
  const positions = points.map((point, index) => ({
    x: ((index + 0.5) * 100) / points.length,
    y: 98 - (point.value / (step * 4)) * 96,
  }));
  const segments: { line: string; first: number; last: number }[] = [];
  for (const [index, { x, y }] of positions.entries()) {
    if (points[index].future) continue;
    if (!index || points[index - 1].future) {
      segments.push({ line: `M ${x} ${y}`, first: x, last: x });
    } else {
      const segment = segments[segments.length - 1];
      const previous = positions[index - 1];
      const mid = (x + previous.x) / 2;
      // Both control points stay within the adjacent values, so each segment is monotone.
      segment.line += ` C ${mid} ${previous.y}, ${mid} ${y}, ${x} ${y}`;
      segment.last = x;
    }
  }
  const describe = (point: MonthlyPoint) =>
    `${point.detail ?? point.label} ${format(point.value)}${point.future ? ` (${futureLabel})` : ''}`;
  return (
    <figure className={styles.chart}>
      <div
        className={styles.axis}
        aria-hidden="true"
        style={{
          inlineSize: `${Math.max(...ticks.map((level) => format(level * step).length)) + 1}ch`,
        }}
      >
        {ticks.map((level) => (
          <span
            key={level}
            data-secondary={level % 2 || undefined}
            style={{ insetBlockStart: `${98 - level * 24}%` }}
          >
            {format(level * step)}
          </span>
        ))}
      </div>
      <div className={styles.plot}>
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          role="img"
          aria-label={title + ': ' + points.map((p) => describe(p)).join(', ')}
        >
          <defs>
            <linearGradient id={gradient} x2="0" y2="1">
              <stop stopColor="var(--color-primary-100)" stopOpacity=".45" />
              <stop offset="1" stopColor="var(--color-white)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {ticks.map((level) => (
            <path
              key={level}
              data-secondary={level % 2 || undefined}
              className={styles.gridLine}
              d={`M 0 ${98 - level * 24} H 100`}
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {segments.map(({ line, first, last }) => (
            <g key={first}>
              {first !== last && (
                <path
                  d={`${line} L ${last} 98 L ${first} 98 Z`}
                  fill={`url(#${gradient})`}
                />
              )}
              <path
                d={line}
                className={styles.line}
                vectorEffect="non-scaling-stroke"
              />
            </g>
          ))}
          {positions.map(({ x, y }, index) => (
            <path
              key={index}
              d={`M ${x} ${y} h 0`}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              className={styles.marker}
              data-future={points[index].future || undefined}
            />
          ))}
        </svg>
        {positions.map(({ x, y }, index) => (
          <button
            key={index}
            type="button"
            className={styles.point}
            style={{ insetInlineStart: `${x}%`, insetBlockStart: `${y}%` }}
            aria-label={describe(points[index])}
            onFocus={() => setActive(index)}
            onBlur={() => setActive(undefined)}
            onMouseEnter={() => setActive(index)}
            onMouseLeave={(event) => {
              if (document.activeElement !== event.currentTarget)
                setActive(undefined);
            }}
            onClick={() => setActive(index)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') setActive(undefined);
            }}
          />
        ))}
        {active !== undefined && points[active] && (
          <span className={styles.tooltip} aria-hidden="true">
            {describe(points[active])}
          </span>
        )}
      </div>
      <figcaption
        aria-hidden="true"
        style={{ '--columns': points.length } as CSSProperties}
      >
        {points.map((point, index) => (
          <span
            key={index}
            style={{ gridColumn: index + 1 }}
            data-future={point.future || undefined}
            data-skip-narrow={
              (points.length > 4 &&
                index % Math.ceil(points.length / 4) !== 0) ||
              undefined
            }
            data-skip-medium={
              (points.length > 6 &&
                index % Math.ceil(points.length / 6) !== 0) ||
              undefined
            }
          >
            {point.label}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
