import { ChevronRight, FileText, Flag, LayoutGrid, X } from "lucide-react"
import Link from "next/link"

import { KpiGrid, KpiTile, SectionCard } from "@/components/analytics/ui"
import { formatAwardDate, formatCount } from "@/components/ocds/format"
import { Card } from "@/components/ui/card"
import { asOfDate } from "@/lib/analytics-mock"
import { getFiscalYears, resolveFiscalYear } from "@/lib/ocds-fiscal-years"
import {
  FLAG_STAGES,
  type FlagStage,
  getRedFlagTracker,
  RISK_LEVELS,
  type RiskLevel,
} from "@/lib/observers-data"
import { cn } from "@/lib/utils"
import { FlagList, StageTabs } from "./_components/flag-list"

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)

// Fixed colour per severity column, as in the design (always labelled by the column header).
const CELL: Record<RiskLevel, string> = {
  low: "bg-red-50 text-red-900",
  medium: "bg-red-200 text-red-950",
  high: "bg-red-700 text-white",
}

export default async function ObserversAnalytics({ searchParams }: { searchParams: SearchParams }) {
  const [params, fiscalYears] = await Promise.all([searchParams, getFiscalYears()])
  // No filters: the present fiscal year. Only the matrix cell and status tab live in the URL.
  const fy = resolveFiscalYear(undefined, fiscalYears)
  const levelParam = first(params.level)
  const stageParam = first(params.stage)
  const view = {
    flag: first(params.flag) ?? null,
    level: RISK_LEVELS.some((l) => l.code === levelParam) ? (levelParam as RiskLevel) : null,
    stage: FLAG_STAGES.some((s) => s.code === stageParam) ? (stageParam as FlagStage) : null,
  }

  const t = await getRedFlagTracker(fy, view)
  const k = t.kpis

  /** Link that keeps the status tab and changes the matrix selection. */
  const cellHref = (flag: string | null, level: RiskLevel | null) => {
    const qs = new URLSearchParams()
    if (flag) qs.set("flag", flag)
    if (level) qs.set("level", level)
    if (view.stage) qs.set("stage", view.stage)
    return `?${qs}`
  }
  const selectedName = t.matrix.find((m) => m.code === view.flag)?.name ?? t.ocds.find((o) => o.code === view.flag)?.name ?? view.flag
  const selectedLevel = RISK_LEVELS.find((l) => l.code === view.level)?.name

  return (
    <div className="flex flex-col gap-5">
      {/* Header and key figures */}
      <Card className="gap-4 p-4 sm:p-5">
        <div className="space-y-2">
          <h1 className="text-xl font-semibold tracking-tight text-[#313D85]">Procurement Red Flag Tracker</h1>
          <p className="text-sm text-muted-foreground">
            Unusual patterns flagged for review, with the threshold and basis behind each one. A red flag is not a finding
            of wrongdoing.
          </p>
          {/* <div className="flex flex-wrap gap-2">
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
              Sample data
            </span>
            <span className="rounded-full border border-purple-200 bg-purple-50 px-2.5 py-0.5 text-xs font-medium text-purple-800">
              Internal · Access logged
            </span>
            <span className="rounded-md border border-gray-200 bg-white px-2.5 py-0.5 text-xs font-medium text-gray-700">
              FY {fy}
            </span>
          </div> */}
        </div>

        <KpiGrid columns={5}>
          <KpiTile tone="blue" label="Open Flags" value={formatCount(k.open)} caption={`+${formatCount(k.openThisWeek)} this week`} />
          <KpiTile tone="red" label="High Severity" value={formatCount(k.high)} caption="Risk score 70–100" />
          <KpiTile
            tone="plain"
            label="Under Investigation"
            value={formatCount(k.investigating)}
            caption={`Median age ${formatCount(k.investigationMedianAgeDays)} days`}
          />
          <KpiTile tone="green" label="Cleared (YTD)" value={formatCount(k.cleared)} caption="Explained, no action" />
          <KpiTile
            tone="violet"
            label="Referred (YTD)"
            value={formatCount(k.referred)}
            caption={`GPPB ${formatCount(k.referredTo.GPPB)} · PCC ${formatCount(k.referredTo.PCC)}`}
          />
        </KpiGrid>
      </Card>

      {/* Severity matrix + OCDS priority red flags */}
      <div className="grid gap-5 lg:grid-cols-2">
        <SectionCard
          icon={LayoutGrid}
          title="Risk Severity Matrix"
          description="Open flags by type and severity · click a cell to filter the list"
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-105 border-separate border-spacing-1.5 text-sm">
              <thead>
                <tr>
                  <th className="w-[38%]" />
                  {RISK_LEVELS.map((l) => (
                    <th key={l.code} className="pb-1 text-xs font-medium text-muted-foreground">
                      {l.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {t.matrix.map((row) => (
                  <tr key={row.code}>
                    <th className="pr-2 text-left font-normal">
                      <Link
                        href={cellHref(view.flag === row.code && !view.level ? null : row.code, null)}
                        scroll={false}
                        className={cn("hover:underline", view.flag === row.code && !view.level && "font-semibold text-[#313D85]")}
                      >
                        {row.name}
                      </Link>
                    </th>
                    {RISK_LEVELS.map((l) => {
                      const active = view.flag === row.code && view.level === l.code
                      const n = row.counts[l.code]
                      return (
                        <td key={l.code} className="p-0">
                          <Link
                            href={active ? cellHref(null, null) : cellHref(row.code, l.code)}
                            scroll={false}
                            aria-current={active ? "true" : undefined}
                            title={`${row.name} · ${l.name} (score ${l.range}): ${formatCount(n)} open flags`}
                            className={cn(
                              "flex h-11 items-center justify-center rounded-md font-semibold tabular-nums transition hover:ring-2 hover:ring-[#313D85]/40",
                              CELL[l.code],
                              active && "ring-2 ring-[#313D85] ring-offset-1",
                              view.flag && !active && "opacity-60"
                            )}
                          >
                            {formatCount(n)}
                          </Link>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>

        <SectionCard
          icon={FileText}
          title="OCDS Priority Red Flags"
          description="Threshold and basis shown per flag · set per procurement modality (BR-DA-011)"
        >
          <ul className="divide-y border-t">
            {t.ocds.map((o) => (
              <li key={o.code}>
                <Link href={o.href} className="group flex items-center gap-4 py-3.5 hover:text-[#313D85]">
                  <span className="w-14 shrink-0 rounded-md bg-red-50 px-1.5 py-1 text-center font-mono text-xs font-semibold text-red-700">
                    {o.code}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{o.name}</span>
                    <span className="block text-xs text-muted-foreground">{o.threshold}</span>
                  </span>
                  <span className="font-semibold tabular-nums">{formatCount(o.count)}</span>
                  <ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                </Link>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>

      {/* Flag list */}
      <SectionCard
        icon={Flag}
        title="Flag List"
        description={
          view.flag || view.level ? (
            <span className="inline-flex flex-wrap items-center gap-1.5">
              Showing
              <span className="inline-flex items-center gap-1 rounded-full bg-[#313D85]/10 py-0.5 pr-1 pl-2.5 font-medium text-[#313D85]">
                {[selectedName, selectedLevel].filter(Boolean).join(" · ")}
                <Link href={cellHref(null, null)} scroll={false} aria-label="Clear selection" className="rounded-full p-0.5 hover:bg-[#313D85]/15">
                  <X className="size-3" />
                </Link>
              </span>
            </span>
          ) : (
            "Every flag links to its source record"
          )
        }
        action={<StageTabs stage={view.stage} counts={t.stageCounts} rows={t.rows} fiscalYear={fy} />}
        flush
      >
        <FlagList key={`${view.flag}-${view.level}-${view.stage}`} rows={t.rows} />
      </SectionCard>

      {/* Footer */}
      <p className="px-1 text-xs text-gray-500">
        Data as of {formatAwardDate(asOfDate(fy))} · Flags computed in the OCDS Data Store on a scheduled run. Risk scores
        are advisory, show their factors and never trigger a sanction automatically (BR-DA-004, NFR-DA-010). SAMPLE DATA,
        not official PhilGEPS or PS-DBM values.
      </p>
    </div>
  )
}
