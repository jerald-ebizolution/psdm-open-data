/**
 * Open Data design primitives (PhilGEPS Open Data Figma, Nov 2026).
 * Plain components with no hooks, so server pages and client components can both use them.
 */
import { Info } from "lucide-react"
import { type ReactNode } from "react"

import { cn } from "@/lib/utils"

/** Design palette. */
export const OD = {
  navy: "#1B355B",
  gold: "#DE9E36",
  crimson: "#9E0031",
  green: "#2E7D5B",
  grey: "#D0D5DD",
  ink: "#17233A",
  muted: "#667085",
} as const

const fmt = (n: number) => n.toLocaleString("en-US")
const pct1 = (ratio: number) => `${(ratio * 100).toFixed(1)}%`

/** "Sample data." notice shown at the top of a page. */
export function SampleDataBanner() {
  return (
    <div
      role="status"
      className="flex items-center gap-2.5 rounded-md border border-[#C6D7FB] bg-[#EAF1FE] px-4 py-3 text-sm leading-5 text-[#2257C9]"
    >
      <Info className="size-4.5 flex-none" strokeWidth={1.75} aria-hidden />
      <span>
        <strong className="font-semibold">Sample data.</strong> Figures are generated for layout purposes and are not
        official PhilGEPS or PS-DBM values.
      </span>
    </div>
  )
}

/** White card with a grey title bar. */
export function Panel({
  id,
  title,
  subtitle,
  action,
  children,
  className,
  bodyClassName,
}: {
  id: string
  title: string
  subtitle?: ReactNode
  action?: ReactNode
  children: ReactNode
  className?: string
  /** Body padding/layout; defaults to 20px padding. */
  bodyClassName?: string
}) {
  return (
    <section
      aria-labelledby={id}
      className={cn("flex min-w-0 flex-col overflow-hidden rounded-[10px] border border-[#D7DCE3] bg-white", className)}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7EAF0] bg-[#F8F9FB] px-5 py-4">
        <div className="flex min-w-0 flex-col">
          <h2 id={id} className="m-0 text-[17px] leading-6 font-semibold text-[#17233A]">
            {title}
          </h2>
          {subtitle && <span className="text-xs text-[#667085]">{subtitle}</span>}
        </div>
        {action}
      </div>
      <div className={cn("flex grow flex-col", bodyClassName ?? "p-5")}>{children}</div>
    </section>
  )
}

/** Text-style button used in panel headers ("View all …"). */
export const linkButtonClass =
  "cursor-pointer border-0 bg-transparent p-0 text-[13px] font-semibold whitespace-nowrap text-[#1B355B] underline underline-offset-2 hover:text-[#122640]"

const KPI_TONES = {
  blue: ["#F4F7FB", "#D7E0EE", "#1B355B"],
  green: ["#F1F8F4", "#C6E2D4", "#236148"],
  plain: ["#FFFFFF", "#D7DCE3", "#17233A"],
  gold: ["#FFF8E6", "#F0D29A", "#8A5A12"],
  red: ["#FDF0F2", "#F3C6D1", "#9E0031"],
} as const

export function KpiCard({
  label,
  value,
  caption,
  captionColor = OD.muted,
  delta,
  tone = "plain",
  href,
}: {
  label: string
  value: string
  caption?: ReactNode
  captionColor?: string
  delta?: number
  tone?: keyof typeof KPI_TONES
  href?: string
}) {
  const [bg, border, color] = KPI_TONES[tone]
  const body = (
    <>
      <span className="text-xs font-semibold text-[#475467]">{label}</span>
      <span className="text-xl leading-7 font-bold tabular-nums" style={{ color }}>
        {value}
      </span>
      <span className="text-xs leading-4" style={{ color: captionColor }}>
        {delta !== undefined && (
          <>
            <Trend value={delta} />{" "}
          </>
        )}
        {caption}
      </span>
    </>
  )
  const className = "flex min-w-0 flex-col gap-0.5 rounded-lg border px-3.5 py-2.5 text-[#17233A] no-underline"
  const style = { background: bg, borderColor: border }
  return href ? (
    <a href={href} className={cn(className, "transition-colors hover:border-[#1B355B]!")} style={style}>
      {body}
    </a>
  ) : (
    <div className={className} style={style}>
      {body}
    </div>
  )
}

/** "↗ +4.3%" in green, or "↘ −3.6%" in crimson. */
export function Trend({ value, className }: { value: number; className?: string }) {
  const up = value >= 0
  return (
    <strong className={cn("font-semibold tabular-nums", className)} style={{ color: up ? OD.green : OD.crimson }}>
      {up ? "↗ +" : "↘ −"}
      {Math.abs(value * 100).toFixed(1)}%
    </strong>
  )
}

/** Small figure box: label, big value, optional note. */
export function StatBox({
  label,
  value,
  note,
  tone = "grey",
  className,
}: {
  label: string
  value: ReactNode
  note?: ReactNode
  tone?: "grey" | "blue" | "green" | "gold"
  className?: string
}) {
  const tones = {
    grey: "border-[#E7EAF0] bg-[#F8F9FB]",
    blue: "border-[#D7E0EE] bg-[#F4F7FB]",
    green: "border-[#C6E2D4] bg-[#F1F8F4]",
    gold: "border-[#F0D29A] bg-[#FFF6E5]",
  }
  return (
    <div className={cn("rounded-lg border px-3.5 py-3", tones[tone], className)}>
      <span className="block text-xs font-semibold text-[#667085]">{label}</span>
      <span className="mt-0.5 block text-xl leading-7 font-bold tabular-nums">{value}</span>
      {note && <span className="block text-xs text-[#667085]">{note}</span>}
    </div>
  )
}

/** Legend row: dot · label · count · share. */
export function LegendRow({
  color,
  label,
  value,
  total,
}: {
  color: string
  label: string
  value: number
  total: number
}) {
  return (
    <div className="flex items-center gap-2 text-[13px]">
      <span className="size-2 flex-none rounded-full" style={{ background: color }} aria-hidden />
      <span className="grow">{label}</span>
      <strong className="tabular-nums">{fmt(value)}</strong>
      <span className="w-12 text-right text-[#667085] tabular-nums">{pct1(value / (total || 1))}</span>
    </div>
  )
}

/**
 * Pie drawn with a conic gradient. Slices with `label` get a share label placed
 * `labelRadius` px from the centre (outside the pie when larger than size / 2).
 */
export function ConicPie({
  slices,
  size,
  width,
  height,
  labelRadius,
  ariaLabel,
  children,
}: {
  slices: { value: number; color: string; label?: string; labelColor?: string }[]
  size: number
  width: number
  height: number
  labelRadius?: number
  ariaLabel: string
  /** Extra absolutely positioned content (e.g. a side label). */
  children?: ReactNode
}) {
  const total = slices.reduce((a, s) => a + s.value, 0) || 1
  const left = (width - size) / 2
  const top = (height - size) / 2
  let acc = 0
  const stops: string[] = []
  const labels: { text: string; x: number; y: number; color: string }[] = []
  for (const s of slices) {
    const a0 = (acc / total) * 100
    const a1 = ((acc + s.value) / total) * 100
    acc += s.value
    stops.push(`${s.color} ${a0.toFixed(2)}% ${a1.toFixed(2)}%`)
    if (s.label && labelRadius) {
      const mid = ((a0 + a1) / 200) * Math.PI * 2
      labels.push({
        text: s.label,
        x: left + size / 2 + Math.sin(mid) * labelRadius,
        y: top + size / 2 - Math.cos(mid) * labelRadius,
        color: s.labelColor ?? s.color,
      })
    }
  }
  return (
    <div className="relative flex-none" style={{ width, height }}>
      <div
        role="img"
        aria-label={ariaLabel}
        className="od-sweep absolute rounded-full"
        style={{ left, top, width: size, height: size, background: `conic-gradient(${stops.join(", ")})` }}
      />
      {labels.map((l) => (
        <span
          key={l.text + l.x}
          className="od-fade-up absolute -translate-x-1/2 -translate-y-1/2 text-xs font-semibold whitespace-nowrap"
          style={{ left: l.x, top: l.y, color: l.color, animationDelay: "700ms" }}
          aria-hidden
        >
          {l.text}
        </span>
      ))}
      {children}
    </div>
  )
}

/** Axis step so that 4 steps cover `max` (1, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 10 × 10ⁿ). */
function niceStep(max: number) {
  const base = Math.pow(10, Math.floor(Math.log10(Math.max(max, 4) / 4)))
  return [1, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 10].map((k) => k * base).find((k) => k * 4 >= max) ?? base * 10
}
const kFmt = (n: number) => (n >= 1000 ? `${+(n / 1000).toFixed(1)}K` : String(n))

/** Horizontal bar chart: labels on the left, dashed quarter gridlines, value at the bar end. */
export function HBarChart({
  rows,
  color = OD.navy,
  barHeight = 18,
  rowHeight = 30,
  labelColumn = "minmax(96px, 130px)",
}: {
  rows: { label: string; value: number }[]
  color?: string
  barHeight?: number
  /** Minimum row height in px. */
  rowHeight?: number
  /** CSS grid track for the label column. */
  labelColumn?: string
}) {
  const step = niceStep(Math.max(1, ...rows.map((r) => r.value)))
  const top = step * 4
  const grid =
    "linear-gradient(#D0D5DD 50%, transparent 50%), linear-gradient(#D0D5DD 50%, transparent 50%), linear-gradient(#D0D5DD 50%, transparent 50%), linear-gradient(#D0D5DD 50%, transparent 50%)"
  const tick = "linear-gradient(#98A2B3, #98A2B3)"
  return (
    <div className="group/bars grid gap-x-2.5" style={{ gridTemplateColumns: `${labelColumn} minmax(0, 1fr)` }}>
      {rows.map((r, i) => (
        <div key={r.label} className="contents">
          <span className="self-center py-1 text-right text-xs leading-3.75 text-[#475467]">{r.label}</span>
          <div
            title={`${r.label}: ${fmt(r.value)}`}
            className="relative flex items-center gap-1.5 border-l border-[#98A2B3] transition-opacity duration-200 group-hover/bars:opacity-45 hover:opacity-100!"
            style={{
              minHeight: rowHeight,
              backgroundImage: grid,
              backgroundSize: "1px 6px",
              backgroundRepeat: "repeat-y",
              backgroundPosition: "25% 0, 50% 0, 75% 0, 100% 0",
            }}
          >
            <div
              className="od-grow-x rounded-r transition-[width] duration-500 ease-out"
              style={{
                width: `${(r.value / top) * 100}%`,
                height: barHeight,
                background: color,
                animationDelay: `${i * 70}ms`,
              }}
            />
            <span
              className="od-fade-up text-xs font-semibold text-[#17233A] tabular-nums"
              style={{ animationDelay: `${i * 70 + 450}ms` }}
            >
              {fmt(r.value)}
            </span>
          </div>
        </div>
      ))}
      <span />
      <div
        aria-hidden
        className="relative h-5.5 border-t border-[#98A2B3]"
        style={{
          backgroundImage: Array(5).fill(tick).join(", "),
          backgroundSize: "1px 5px",
          backgroundRepeat: "no-repeat",
          backgroundPosition: "0 0, 25% 0, 50% 0, 75% 0, 100% 0",
        }}
      >
        {[0, 1, 2, 3, 4].map((k) => (
          <span
            key={k}
            className="absolute top-1.75 text-[11px] text-[#667085] tabular-nums"
            style={{ left: `${k * 25}%`, transform: `translateX(${k === 0 ? "0" : k === 4 ? "-100%" : "-50%"})` }}
          >
            {kFmt(step * k)}
          </span>
        ))}
      </div>
    </div>
  )
}

/**
 * Stacked column chart (two series). Forecast columns are faded with a dashed outline.
 */
export function StackedColumns({
  data,
  series,
  height = 240,
  ariaLabel,
}: {
  data: { label: string; a: number; b: number; forecast?: boolean }[]
  /** Bottom (a) and top (b) series. */
  series: [{ label: string; color: string }, { label: string; color: string }]
  height?: number
  ariaLabel: string
}) {
  const step = niceStep(Math.max(1, ...data.map((d) => d.a + d.b)))
  const top = step * 4
  const px = (v: number) => (v / top) * height
  return (
    <div className="flex grow flex-col gap-2.5">
      <div className="flex gap-2">
        <div aria-hidden className="relative w-10 flex-none text-[11px] text-[#667085]" style={{ height }}>
          {[4, 3, 2, 1, 0].map((k) => (
            <span key={k} className="absolute right-1 tabular-nums" style={{ top: ((4 - k) / 4) * height - 7 }}>
              {kFmt(step * k)}
            </span>
          ))}
        </div>
        <div className="flex min-w-0 grow flex-col gap-2">
          <div role="img" aria-label={ariaLabel} className="relative" style={{ height }}>
            {[0, 1, 2, 3].map((k) => (
              <div
                key={k}
                className="absolute inset-x-0 border-t border-dashed border-[#D0D5DD]"
                style={{ top: (k / 4) * height }}
              />
            ))}
            <div className="absolute inset-x-0 bottom-0 border-t border-[#98A2B3]" />
            <div className="absolute inset-y-0 left-0 border-l border-[#98A2B3]" />
            <div className="group/bars absolute inset-0 flex items-end justify-around">
              {data.map((d, i) => {
                const fade = d.forecast ? 0.45 : 1
                // Stagger left to right; the total appears once its column has grown.
                const delay = i * 70
                return (
                  <div
                    key={d.label}
                    title={`${d.label}: ${fmt(d.a)} ${series[0].label.toLowerCase()}, ${fmt(d.b)} ${series[1].label.toLowerCase()}`}
                    className="flex w-18 max-w-[60%] min-w-0 flex-col items-center gap-1 transition-opacity duration-200 group-hover/bars:opacity-45 hover:opacity-100!"
                  >
                    <span
                      className="od-fade-up text-xs font-semibold text-[#17233A] tabular-nums"
                      style={{ animationDelay: `${delay + 450}ms` }}
                    >
                      {fmt(d.a + d.b)}
                    </span>
                    <div className="od-grow flex w-full flex-col" style={{ animationDelay: `${delay}ms` }}>
                      <div
                        className="w-full rounded-t transition-[height] duration-500 ease-out"
                        style={{ height: Math.max(3, Math.round(px(d.b))), background: series[1].color, opacity: fade }}
                      />
                      <div
                        className="box-border w-full transition-[height] duration-500 ease-out"
                        style={{
                          height: Math.round(px(d.a)),
                          background: series[0].color,
                          opacity: fade,
                          border: d.forecast ? `1.5px dashed ${series[0].color}` : undefined,
                        }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
          <div className="flex justify-around">
            {data.map((d) => (
              <span key={d.label} className="w-24 text-center text-xs text-[#475467]">
                {d.label}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-auto flex flex-col items-center gap-1 text-xs text-[#475467]">
        <div className="flex gap-4">
          {series.map((s) => (
            <span key={s.label} className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-xs" style={{ background: s.color }} aria-hidden />
              {s.label}
            </span>
          ))}
        </div>
        {data.some((d) => d.forecast) && <span className="text-[#667085]">Faded bar = forecast</span>}
      </div>
    </div>
  )
}

/** ₱ with B / M / K: 14.45e9 → "₱14.45B", 489e6 → "₱489M". */
export function peso(n: number) {
  const a = Math.abs(n)
  if (a >= 1e12) return `₱${+(n / 1e12).toFixed(2)}T`
  if (a >= 1e9) return `₱${+(n / 1e9).toFixed(2)}B`
  if (a >= 1e6) return `₱${+(n / 1e6).toFixed(2)}M`
  if (a >= 1e3) return `₱${+(n / 1e3).toFixed(1)}K`
  return `₱${Math.round(n)}`
}

/** Header legend item: a swatch (box, line or dashed line) and a label. */
export function LegendKey({
  label,
  color,
  shape = "box",
  border,
}: {
  label: string
  color: string
  shape?: "box" | "line" | "dash"
  border?: string
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {shape === "box" && (
        <span
          className="box-border size-2.5 rounded-xs"
          style={{ background: color, border: border ? `1px solid ${border}` : undefined }}
          aria-hidden
        />
      )}
      {shape === "line" && <span className="h-0.75 w-4 rounded-xs" style={{ background: color }} aria-hidden />}
      {shape === "dash" && <span className="h-0 w-4 border-t-2 border-dashed" style={{ borderColor: color }} aria-hidden />}
      {label}
    </span>
  )
}

export function LegendKeys({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap gap-4 text-xs text-[#475467]">{children}</div>
}

/** Y-axis labels + solid gridlines + x labels shared by the monthly charts. */
function MonthlyFrame({
  labels,
  step,
  height,
  axisWidth,
  tickFormat,
  ariaLabel,
  labelWidth = 26,
  dashed,
  children,
}: {
  labels: string[]
  step: number
  height: number
  axisWidth: number
  tickFormat: (n: number) => string
  ariaLabel: string
  /** Width of each x-axis label in px. */
  labelWidth?: number
  /** Dashed #E7EAF0 gridlines instead of solid #F0F2F5. */
  dashed?: boolean
  children: ReactNode
}) {
  return (
    <div className="flex gap-2">
      <div aria-hidden className="relative flex-none text-[11px] text-[#667085]" style={{ width: axisWidth, height }}>
        {[4, 3, 2, 1, 0].map((k) => (
          <span key={k} className="absolute right-1 tabular-nums" style={{ top: ((4 - k) / 4) * height - 7 }}>
            {tickFormat(step * k)}
          </span>
        ))}
      </div>
      <div className="flex min-w-0 grow flex-col gap-2">
        <div role="img" aria-label={ariaLabel} className="relative" style={{ height }}>
          {[0, 1, 2, 3].map((k) => (
            <div
              key={k}
              className={cn("absolute inset-x-0 border-t", dashed ? "border-dashed border-[#E7EAF0]" : "border-[#F0F2F5]")}
              style={{ top: (k / 4) * height }}
            />
          ))}
          <div className="absolute inset-x-0 bottom-0 border-t border-[#D7DCE3]" />
          {children}
        </div>
        <div className="flex justify-around">
          {labels.map((l) => (
            <span key={l} className="text-center text-xs text-[#475467]" style={{ width: labelWidth }}>
              {l}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

/** Side-by-side columns per month (e.g. published vs awarded). `null` = no data yet. */
export function GroupedColumns({
  data,
  series,
  height = 200,
  axisWidth = 40,
  tickFormat = kFmt,
  valueFormat = fmt,
  barWidth = 12,
  barGap = 2,
  labelWidth,
  ariaLabel,
}: {
  data: { label: string; values: (number | null)[] }[]
  series: { label: string; color: string; border?: string }[]
  height?: number
  axisWidth?: number
  tickFormat?: (n: number) => string
  valueFormat?: (n: number) => string
  barWidth?: number
  barGap?: number
  labelWidth?: number
  ariaLabel: string
}) {
  const step = niceStep(Math.max(1, ...data.flatMap((d) => d.values.map((v) => v ?? 0))))
  const top = step * 4
  return (
    <MonthlyFrame
      labels={data.map((d) => d.label)}
      step={step}
      height={height}
      axisWidth={axisWidth}
      tickFormat={tickFormat}
      ariaLabel={ariaLabel}
      labelWidth={labelWidth}
    >
      <div className="group/bars absolute inset-0 flex items-end justify-around">
        {data.map((d, n) => (
          <div
            key={d.label}
            title={
              d.values.every((v) => v === null)
                ? `${d.label}: no data yet`
                : `${d.label}: ${d.values.map((v, i) => `${series[i].label} ${v === null ? "—" : valueFormat(v)}`).join(", ")}`
            }
            className="od-grow flex h-full items-end transition-opacity duration-200 group-hover/bars:opacity-45 hover:opacity-100!"
            style={{ gap: barGap, animationDelay: `${n * 50}ms` }}
          >
            {d.values.map((v, i) => (
              <div
                key={series[i].label}
                className="box-border rounded-t-[3px] transition-[height] duration-500 ease-out"
                style={{
                  width: barWidth,
                  height: v === null ? 0 : Math.round((v / top) * height),
                  background: series[i].color,
                  border: series[i].border && v ? `1px solid ${series[i].border}` : undefined,
                  borderBottom: "none",
                }}
              />
            ))}
          </div>
        ))}
      </div>
    </MonthlyFrame>
  )
}

/** Monthly line chart: a solid current line and a dashed comparison line. `null` breaks the line. */
export function MonthlyLines({
  labels,
  lines,
  height = 200,
  axisWidth = 40,
  ariaLabel,
}: {
  labels: string[]
  lines: { label: string; values: (number | null)[]; color: string; dashed?: boolean }[]
  height?: number
  axisWidth?: number
  ariaLabel: string
}) {
  const step = niceStep(Math.max(1, ...lines.flatMap((l) => l.values.map((v) => v ?? 0))))
  const top = step * 4
  const w = labels.length * 50
  const points = (values: (number | null)[]) =>
    values
      .map((v, i) => (v === null ? null : `${25 + i * 50},${(height - (v / top) * height).toFixed(1)}`))
      .filter(Boolean)
      .join(" ")
  return (
    <MonthlyFrame labels={labels} step={step} height={height} axisWidth={axisWidth} tickFormat={kFmt} ariaLabel={ariaLabel}>
      <svg
        viewBox={`0 0 ${w} ${height}`}
        preserveAspectRatio="none"
        className="od-reveal absolute inset-0 size-full overflow-visible"
        aria-hidden
      >
        {[...lines].reverse().map((l) => (
          <polyline
            key={l.label}
            points={points(l.values)}
            fill="none"
            stroke={l.color}
            strokeWidth={l.dashed ? 2 : 2.5}
            strokeDasharray={l.dashed ? "6 5" : undefined}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
    </MonthlyFrame>
  )
}

/** Numbered list: rank · linked name + amount · detail · bar. */
export function RankedBars({
  items,
}: {
  items: { key: string; name: string; href?: string; value: string; amount: number; detail: ReactNode }[]
}) {
  const max = Math.max(1, ...items.map((i) => i.amount))
  return (
    <ol className="m-0 list-none px-5 py-0">
      {items.map((it, i) => (
        <li key={it.key} className="flex items-start gap-3 border-b border-[#F0F2F5] py-3 text-sm last:border-b-0">
          <span className="w-5 flex-none pt-px text-[13px] font-semibold text-[#667085] tabular-nums">{i + 1}</span>
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="flex items-baseline justify-between gap-3">
              {it.href ? (
                <a href={it.href} className="min-w-0 font-semibold text-[#1B355B] no-underline hover:underline">
                  {it.name}
                </a>
              ) : (
                <span className="min-w-0 font-semibold text-[#1B355B]">{it.name}</span>
              )}
              <strong className="whitespace-nowrap tabular-nums">{it.value}</strong>
            </span>
            <span className="text-xs text-[#667085]">{it.detail}</span>
            <span className="mt-0.5 block h-1.5 rounded-full bg-[#F0F2F5]" aria-hidden>
              <span
                className="od-grow-x block h-1.5 rounded-full bg-[#1B355B] transition-[width] duration-500 ease-out"
                style={{ width: `${(it.amount / max) * 100}%`, animationDelay: `${i * 70}ms` }}
              />
            </span>
          </span>
        </li>
      ))}
    </ol>
  )
}

/** One column per category with the value printed on top (e.g. registrations per year). */
export function ValueColumns({
  data,
  color = OD.navy,
  height = 200,
  axisWidth = 32,
  barWidth = 28,
  labelWidth = 44,
  ariaLabel,
}: {
  /** `muted` columns (e.g. a partial year) use a lighter colour. */
  data: { label: string; value: number; muted?: boolean }[]
  color?: string
  height?: number
  axisWidth?: number
  barWidth?: number
  labelWidth?: number
  ariaLabel: string
}) {
  const step = niceStep(Math.max(1, ...data.map((d) => d.value)))
  const top = step * 4
  return (
    <MonthlyFrame
      labels={data.map((d) => d.label)}
      step={step}
      height={height}
      axisWidth={axisWidth}
      tickFormat={kFmt}
      ariaLabel={ariaLabel}
      labelWidth={labelWidth}
      dashed
    >
      <div className="group/bars absolute inset-0 flex items-end justify-around">
        {data.map((d, i) => (
          <div
            key={d.label}
            title={`${d.label}: ${fmt(d.value)}`}
            className="flex flex-col items-center gap-1 transition-opacity duration-200 group-hover/bars:opacity-45 hover:opacity-100!"
          >
            <span
              className="od-fade-up text-[11px] font-semibold text-[#17233A] tabular-nums"
              style={{ animationDelay: `${i * 70 + 450}ms` }}
            >
              {fmt(d.value)}
            </span>
            <div
              className="od-grow rounded-t transition-[height] duration-500 ease-out"
              style={{
                width: barWidth,
                height: Math.round((d.value / top) * height),
                background: d.muted ? "#A9BBD8" : color,
                animationDelay: `${i * 70}ms`,
              }}
            />
          </div>
        ))}
      </div>
    </MonthlyFrame>
  )
}

/**
 * Stacked columns per month. `series` and each row's `values` are listed top segment first.
 * Rows whose values are all `null` (months without data yet) are left empty.
 */
export function StackedMonthly({
  data,
  series,
  height = 200,
  axisWidth = 32,
  barWidth = 26,
  showTotals,
  ariaLabel,
}: {
  data: { label: string; values: (number | null)[] }[]
  series: { label: string; color: string }[]
  height?: number
  axisWidth?: number
  barWidth?: number
  showTotals?: boolean
  ariaLabel: string
}) {
  const sum = (v: (number | null)[]) => v.reduce<number>((a, x) => a + (x ?? 0), 0)
  const step = niceStep(Math.max(1, ...data.map((d) => sum(d.values))))
  const top = step * 4
  return (
    <MonthlyFrame
      labels={data.map((d) => d.label)}
      step={step}
      height={height}
      axisWidth={axisWidth}
      tickFormat={kFmt}
      ariaLabel={ariaLabel}
      labelWidth={barWidth}
      dashed
    >
      <div className="group/bars absolute inset-0 flex items-end justify-around">
        {data.map((d, n) => {
          const empty = d.values.every((v) => v === null)
          return (
            <div
              key={d.label}
              title={
                empty
                  ? `${d.label}: no data yet`
                  : `${d.label}: ${d.values.map((v, i) => `${series[i].label} ${fmt(v ?? 0)}`).join(", ")}`
              }
              className="flex flex-col items-center gap-1 transition-opacity duration-200 group-hover/bars:opacity-45 hover:opacity-100!"
              style={{ width: barWidth }}
            >
              {showTotals && !empty && (
                <span
                  className="od-fade-up text-[11px] font-semibold text-[#17233A] tabular-nums"
                  style={{ animationDelay: `${n * 50 + 450}ms` }}
                >
                  {fmt(sum(d.values))}
                </span>
              )}
              <div className="od-grow flex w-full flex-col gap-px" style={{ animationDelay: `${n * 50}ms` }}>
                {d.values.map((v, i) =>
                  v ? (
                    <div
                      key={series[i].label}
                      className={cn(
                        "transition-[height] duration-500 ease-out",
                        i === d.values.findIndex((x) => x) && "rounded-t"
                      )}
                      style={{ height: Math.max(1, Math.round((v / top) * height)), background: series[i].color }}
                    />
                  ) : null
                )}
              </div>
            </div>
          )
        })}
      </div>
    </MonthlyFrame>
  )
}

/** Monthly line with a light area fill and point markers; the peak point is gold. `null` = no data yet. */
export function AreaLine({
  labels,
  values,
  height = 240,
  axisWidth = 40,
  color = OD.navy,
  valueLabel = "",
  ariaLabel,
}: {
  labels: string[]
  values: (number | null)[]
  height?: number
  axisWidth?: number
  color?: string
  /** Unit in tooltips, e.g. "orders". */
  valueLabel?: string
  ariaLabel: string
}) {
  const step = niceStep(Math.max(1, ...values.map((v) => v ?? 0)))
  const top = step * 4
  const w = labels.length * 50
  const y = (v: number) => height - (v / top) * height
  const pts = values.flatMap((v, i) => (v === null ? [] : [{ x: 25 + i * 50, y: y(v), v, i }]))
  const peak = pts.reduce<(typeof pts)[number] | null>((m, p) => (!m || p.v > m.v ? p : m), null)
  const line = pts.map((p) => `${p.x},${p.y.toFixed(1)}`).join(" ")
  const area = pts.length ? `${pts[0].x},${height} ${line} ${pts.at(-1)!.x},${height}` : ""
  return (
    <MonthlyFrame
      labels={labels}
      step={step}
      height={height}
      axisWidth={axisWidth}
      tickFormat={kFmt}
      ariaLabel={ariaLabel}
      dashed
    >
      <div className="absolute inset-y-0 left-0 border-l border-[#98A2B3]" />
      <svg
        viewBox={`0 0 ${w} ${height}`}
        preserveAspectRatio="none"
        className="od-reveal absolute inset-0 size-full"
        aria-hidden
      >
        <polygon points={area} fill={color} fillOpacity={0.08} />
        <polyline
          points={line}
          fill="none"
          stroke={color}
          strokeWidth={2.5}
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div className="absolute inset-0 flex justify-around">
        {labels.map((l, i) => {
          const v = values[i]
          const isPeak = peak?.i === i
          return (
            <div key={l} className="relative w-6.5">
              {v !== null && (
                <span
                  title={`${l}: ${fmt(v)}${valueLabel ? ` ${valueLabel}` : ""}`}
                  className="od-pop absolute left-1/2 box-border -translate-x-1/2 rounded-full border-2"
                  style={{
                    // Each marker appears as the line reaches it.
                    animationDelay: `${Math.round((i / Math.max(1, labels.length - 1)) * 800) + 150}ms`,
                    top: y(v) - (isPeak ? 6 : 4),
                    width: isPeak ? 12 : 8,
                    height: isPeak ? 12 : 8,
                    borderColor: color,
                    background: isPeak ? OD.gold : "#FFFFFF",
                  }}
                />
              )}
            </div>
          )
        })}
      </div>
    </MonthlyFrame>
  )
}
