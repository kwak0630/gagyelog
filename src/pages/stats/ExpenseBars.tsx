import {
  Bar,
  BarChart,
  LabelList,
  Rectangle,
  ReferenceLine,
  ResponsiveContainer,
  YAxis,
  type BarShapeProps,
} from 'recharts'
import type { DateString } from '@/domain/model'
import { formatCompactMoney, formatMoney } from '@/domain/money'
import { cn } from '@/lib/utils'
import type { Stats } from './statsSummary'

interface ExpenseBarsProps {
  title: string
  stats: Stats
  onSelect: (start: DateString) => void
}

/** 막대를 누르면 그 기간의 통계로 바뀐다. */
export function ExpenseBars({ title, stats, onSelect }: ExpenseBarsProps) {
  const { bars, selected, projected, average } = stats
  const data = bars.map((bar) => {
    // 환불이 더 많은 기간은 막대를 그리지 않고 금액만 보여준다.
    const spent = Math.max(0, bar.expense)
    const total = bar.isCurrent && projected ? projected : bar.expense
    return {
      spent,
      rest: Math.max(0, total - spent),
      label: formatCompactMoney(total),
      isSelected: bar.start === selected.start,
    }
  })
  type Datum = (typeof data)[number]

  return (
    <section aria-label={title} className="rounded-lg bg-surface p-4">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="font-semibold">{title}</h2>
        {average !== undefined && (
          <p className="flex items-center gap-1.5 text-caption text-ink-muted tabular-nums">
            <span
              aria-hidden
              className="w-4 border-t-[1.5px] border-dashed border-ink-muted"
            />
            평균 {formatMoney(average)}원
          </p>
        )}
      </div>

      <div className="relative">
        {/* 값은 아래 버튼이 모두 읽어 주므로 그림은 숨긴다. */}
        <div aria-hidden className="pointer-events-none h-36">
          <ResponsiveContainer
            width="100%"
            height="100%"
            initialDimension={{ width: 320, height: 144 }}
          >
            <BarChart
              data={data}
              margin={{ top: 20, right: 0, bottom: 0, left: 0 }}
              accessibilityLayer={false}
              maxBarSize={32}
            >
              <YAxis hide domain={[0, 'dataMax']} />
              <Bar
                dataKey="spent"
                stackId="expense"
                isAnimationActive={false}
                shape={(props: BarShapeProps) => {
                  const { rest, isSelected } = props.payload as Datum
                  return (
                    <Rectangle
                      {...props}
                      radius={rest > 0 ? 0 : [6, 6, 0, 0]}
                      className={
                        isSelected ? 'fill-primary' : 'fill-ink-muted/35'
                      }
                    />
                  )
                }}
              />
              <Bar
                dataKey="rest"
                stackId="expense"
                isAnimationActive={false}
                shape={(props: BarShapeProps) =>
                  (props.payload as Datum).rest > 0 ? (
                    <Rectangle
                      {...props}
                      radius={[6, 6, 0, 0]}
                      className="fill-transparent stroke-ink-muted"
                      strokeWidth={1.5}
                      strokeDasharray="4 3"
                    />
                  ) : (
                    <g />
                  )
                }
              >
                <LabelList
                  dataKey="label"
                  position="top"
                  // 평균선이 지나가도 읽히게 글자 둘레를 바탕색으로 두른다.
                  className="fill-ink-muted stroke-surface stroke-4 text-[min(0.6875rem,3.4vw)] tabular-nums [paint-order:stroke]"
                />
              </Bar>
              {average !== undefined && (
                <ReferenceLine
                  y={average}
                  className="[&_line]:stroke-ink-muted"
                  strokeWidth={1.5}
                  strokeDasharray="6 4"
                />
              )}
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="h-tap" />

        <div
          className="absolute inset-0 grid"
          style={{
            gridTemplateColumns: `repeat(${bars.length}, minmax(0, 1fr))`,
          }}
        >
          {bars.map((bar) => {
            const isSelected = bar.start === selected.start
            return (
              <button
                key={bar.start}
                type="button"
                aria-pressed={isSelected}
                aria-label={[
                  `${bar.name} 지출 ${formatMoney(bar.expense)}원`,
                  bar.isCurrent &&
                    projected !== undefined &&
                    `예상 ${formatMoney(projected)}원`,
                ]
                  .filter(Boolean)
                  .join(', ')}
                onClick={() => onSelect(bar.start)}
                className={cn(
                  'flex items-end justify-center rounded-md pb-2.5 text-[min(0.8125rem,3.6vw)] whitespace-nowrap text-ink-muted tabular-nums',
                  isSelected && 'font-semibold text-ink',
                )}
              >
                {bar.shortName}
              </button>
            )
          })}
        </div>
      </div>
    </section>
  )
}
