import { BarChart3, Building2, ChevronRight, Database, Landmark, Scale } from "lucide-react"
import Link from "next/link"

import { ColumnChart } from "@/components/analytics/charts"
import { SERIES } from "@/components/analytics/palette"
import { change, KpiGrid, KpiTile, pct, pesoCompact, SectionCard } from "@/components/analytics/ui"
import { formatAwardDate, formatCount } from "@/components/ocds/format"
import { Card } from "@/components/ui/card"
import { asOfDate } from "@/lib/analytics-mock"
import {
  type BidsFilter,
  CLASSIFICATIONS,
  getAgencies,
  getModeBoard,
  getOcdsIndicators,
  getTenderOverview,
  getTopEntities,
  parseBidsFilter,
  PROVINCES,
} from "@/lib/bids-awards-data"
import { getFiscalYears, resolveFiscalYear } from "@/lib/ocds-fiscal-years"
import { getProcurementModes } from "@/lib/ocds-procurement-modes"
import { getRegions } from "@/lib/ocds-regions"
import { getSupplierOptions } from "@/lib/ocds-suppliers"
import { cn } from "@/lib/utils"
import { BidsFilters } from "./_components/bids-filters"

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

export default async function BidsAndAwardsAnalytics({ searchParams }: { searchParams: SearchParams }) {
  const [params, fiscalYears, modes, regions] = await Promise.all([
    searchParams,
    getFiscalYears(),
    getProcurementModes(),
    getRegions(),
  ])
  const fiscalYear = resolveFiscalYear(params.fy, fiscalYears)
  const [agencies, suppliers] = await Promise.all([getAgencies(regions), getSupplierOptions(fiscalYear)])
  const filter = parseBidsFilter(params, { fiscalYear, regions, agencies, suppliers, modes })

  const [overview, board, entities, ocds] = await Promise.all([
    getTenderOverview(filter),
    getModeBoard(filter),
    getTopEntities(filter, agencies),
    getOcdsIndicators(filter),
  ])

  /** Link to this page with some filters changed (null removes one). */
  const href = (changes: Partial<Record<keyof BidsFilter, string | number | null>>) => {
    const next = { ...filter, ...changes }
    const qs = new URLSearchParams()
    qs.set("fy", String(next.fiscalYear))
    if (next.fromMonth !== 1) qs.set("fromMonth", String(next.fromMonth))
    if (next.toMonth !== 12) qs.set("toMonth", String(next.toMonth))
    for (const k of ["region", "province", "agency", "supplier", "mode", "classification"] as const) {
      if (next[k]) qs.set(k, String(next[k]))
    }
    return `?${qs}`
  }

  const fy = filter.fiscalYear
  const regionName = regions.find((r) => r.code === filter.region)?.name
  const dateRange =
    filter.fromMonth === 1 && filter.toMonth === 12 ? "Jan – Dec" : `${MONTHS[filter.fromMonth - 1]} – ${MONTHS[filter.toMonth - 1]}`
  const awardedVsAbc = overview.awardedAmount / Math.max(1, overview.awardedAbc)
  const failures = overview.failureReasons
  const maxModeAbc = Math.max(1, ...board.map((m) => m.abc))

  const csvRows: (string | number)[][] = [
    ["Summary", "Bid notices", overview.notices],
    ["Summary", "Lots published", overview.lotsPublished],
    ["Summary", "Lots awarded", overview.lotsAwarded],
    ["Summary", "Total ABC (PHP)", Math.round(overview.totalAbc)],
    ["Summary", "Total awarded (PHP)", Math.round(overview.awardedAmount)],
    ["Summary", "Cancelled bids value (PHP)", Math.round(overview.cancelled.value)],
    ["Summary", "Failed biddings", overview.failed.count],
    ...overview.monthly
      .filter((m) => m.lotsPublished !== null)
      .flatMap((m) => [
        ["Monthly lots published", m.month, m.lotsPublished ?? 0],
        ["Monthly lots awarded", m.month, m.lotsAwarded ?? 0],
      ]),
    ...board.map((m) => ["ABC by mode (PHP)", m.name, Math.round(m.abc)]),
    ...entities.map((e) => ["Awarded by procuring entity (PHP)", e.name, Math.round(e.awardedAmount)]),
  ]

  return (
    <div className="flex flex-col gap-5">
      {/* Header and key figures */}
      <Card className="gap-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-xl font-semibold tracking-tight text-[#313D85]">Bids and Awards Analytics</h1>
            <p className="text-sm text-muted-foreground">
              Tender overview: what was published, what was awarded, and how it compares with the approved budget.
            </p>
          </div>
          {/* <div className="flex flex-wrap gap-2">
            <span className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800">
              Sample data
            </span>
            <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800">
              External · Public
            </span>
            <span className="rounded-md border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs font-medium text-gray-700">
              FY {fy}
            </span>
          </div> */}
        </div>

        <KpiGrid columns={5}>
          <KpiTile
            tone="blue"
            label="Total Bid Notices"
            value={formatCount(overview.notices)}
            caption={`${formatCount(overview.lotsPublished)} lots`}
          />
          <KpiTile tone="plain" label="Total ABC Value" value={pesoCompact(overview.totalAbc)} caption="Approved budget" />
          <KpiTile
            tone="green"
            label="Total Awarded Value"
            value={pesoCompact(overview.awardedAmount)}
            caption={`${formatCount(overview.lotsAwarded)} awards`}
          />
          <KpiTile
            tone="amber"
            label="Cancelled Bids Value"
            value={pesoCompact(overview.cancelled.value)}
            caption={`${formatCount(overview.cancelled.count)} notices`}
          />
          <KpiTile
            tone="red"
            label="Failed Biddings"
            value={formatCount(overview.failed.count)}
            caption={`${pesoCompact(overview.failed.value)} ABC`}
          />
        </KpiGrid>
      </Card>

      {/* Filters */}
      <BidsFilters
        fiscalYear={fy}
        fiscalYears={fiscalYears}
        fromMonth={filter.fromMonth}
        toMonth={filter.toMonth}
        region={filter.region}
        regions={regions}
        province={filter.province}
        provinces={filter.region ? (PROVINCES[filter.region] ?? []) : []}
        agency={filter.agency}
        agencies={agencies
          .filter((a) => (!filter.region || a.region === filter.region) && (!filter.province || a.province === filter.province))
          .map((a) => ({ code: a.id, name: a.name }))}
        supplier={filter.supplier}
        suppliers={suppliers.map((s) => ({ code: s.supplierId, name: s.supplierName }))}
        mode={filter.mode}
        modes={modes}
        classification={filter.classification}
        classifications={CLASSIFICATIONS}
        csv={{ filename: `bids-and-awards-fy${fy}.csv`, header: ["Section", "Item", "Value"], rows: csvRows }}
      />

      {/* 02-A Published vs awarded, awarded vs ABC */}
      <div className="grid gap-5 lg:grid-cols-5">
        <SectionCard
          className="lg:col-span-3"
          icon={BarChart3}
          title="Published vs. Awarded by Month"
          description={`Awards counted per lot; a notice may carry several lots (BR-DA-006) · ${dateRange} ${fy}`}
        >
          <ColumnChart
            data={overview.monthly}
            xKey="month"
            height={280}
            series={[
              { key: "lotsPublished", label: "Published", color: "#93c5fd" },
              { key: "lotsAwarded", label: "Awarded", color: SERIES.blue },
            ]}
          />
        </SectionCard>

        <SectionCard className="lg:col-span-2" icon={Scale} title="Awarded Amount vs. ABC">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-blue-50 px-3 py-2">
              <p className="text-xs text-muted-foreground">Awarded vs. ABC</p>
              <p className="text-lg font-semibold text-blue-700 tabular-nums">{pct(awardedVsAbc)}</p>
              <p className="text-[11px] text-muted-foreground">BR-DA-017</p>
            </div>
            <div className="rounded-lg bg-emerald-50 px-3 py-2">
              <p className="text-xs text-muted-foreground">Difference</p>
              <p className="text-lg font-semibold text-emerald-700 tabular-nums">
                {pesoCompact(Math.abs(overview.awardedAbc - overview.awardedAmount))}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {overview.awardedAmount <= overview.awardedAbc ? "Below" : "Above"} approved budget
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            <AmountBar label="ABC of awarded lots" value={overview.awardedAbc} max={overview.awardedAbc} color="bg-[#93c5fd]" />
            <AmountBar label="Awarded" value={overview.awardedAmount} max={overview.awardedAbc} color="bg-[#0088FE]" />
          </div>

          <p className="mt-5 mb-2 text-sm font-semibold">Unsuccessful outcomes</p>
          <ul className="space-y-1.5 text-sm">
            {[
              { label: "No bidder", value: failures.noBidder, color: "bg-orange-500" },
              { label: "Ineligible", value: failures.ineligible, color: "bg-amber-400" },
              { label: "Disqualified", value: failures.disqualified, color: "bg-red-500" },
            ].map((o) => (
              <li key={o.label} className="flex items-center gap-2">
                <span className={cn("size-2.5 rounded-full", o.color)} aria-hidden />
                <span className="flex-1">{o.label}</span>
                <span className="font-semibold tabular-nums">{formatCount(o.value)}</span>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>

      {/* 02-B ABC by mode + OCDS indicators */}
      <div className="grid gap-5 lg:grid-cols-2">
        <SectionCard
          icon={Landmark}
          title="ABC by Procurement Mode"
          description="02-B summary · click a mode for its breakdown"
        >
          <ul className="space-y-0.5">
            {board.map((m) => {
              const active = m.code === filter.mode
              return (
                <li key={m.code}>
                  <Link
                    href={href({ mode: active ? null : m.code })}
                    scroll={false}
                    title={active ? "Show all modes" : `Show ${m.name} only`}
                    className={cn(
                      "grid grid-cols-[minmax(0,10rem)_1fr_auto] items-center gap-3 rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-muted/60",
                      active && "bg-blue-50 font-semibold hover:bg-blue-50",
                      filter.mode && !active && "opacity-50 hover:opacity-100"
                    )}
                  >
                    <span className="truncate">{m.name}</span>
                    <span className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
                      <span className="block h-full rounded-full bg-[#0088FE]" style={{ width: `${(m.abc / maxModeAbc) * 100}%` }} />
                    </span>
                    <span className="min-w-16 text-right font-medium tabular-nums">{pesoCompact(m.abc)}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </SectionCard>

        <SectionCard
          icon={Database}
          iconClassName="text-teal-600"
          title="OCDS Priority Indicators"
          description="Computed in the OCDS Data Store (Open Data BR A.14.1)"
        >
          <ul className="divide-y">
            {[
              { code: "UC025", title: "Top 10 suppliers' share of contract value", value: ocds.uc025 ? pct(ocds.uc025.top10Share) : "—" },
              { code: "UC036", title: "Awards by region of awardee", value: ocds.uc036 ? `${ocds.uc036.regions.length} regions` : "—" },
              { code: "UC040", title: "Total value awarded per supplier (median)", value: ocds.uc040 ? pesoCompact(ocds.uc040.median) : "—" },
              { code: "UC043", title: "Procuring entities per supplier (mean)", value: ocds.uc043 ? ocds.uc043.mean.toFixed(1) : "—" },
              { code: "UC053", title: "Tenders with short titles", value: ocds.uc053 ? pct(ocds.uc053.share) : "—" },
            ].map((i) => (
              <li key={i.code}>
                <Link
                  href={`/ocds/indicators/${i.code.toLowerCase()}?fy=${fy}`}
                  className="group flex items-center gap-3 py-2.5 text-sm hover:text-[#313D85]"
                >
                  <span className="rounded bg-blue-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-blue-700">
                    {i.code}
                  </span>
                  <span className="flex-1">{i.title}</span>
                  <span className="font-semibold tabular-nums">{i.value}</span>
                  <ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                </Link>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>

      {/* Top procuring entities */}
      <SectionCard
        icon={Building2}
        title="Top Procuring Entities"
        description="Grouped by master-data ID · drill down region → province · click an entity for its view"
        action={
          <nav aria-label="Area" className="flex flex-wrap items-center gap-1 text-sm">
            <Crumb label="Philippines" href={filter.region ? href({ region: null, province: null, agency: null }) : null} />
            {regionName && (
              <>
                <ChevronRight className="size-3.5 text-muted-foreground" aria-hidden />
                <Crumb label={regionName} href={filter.province ? href({ province: null, agency: null }) : null} />
              </>
            )}
            {filter.province && (
              <>
                <ChevronRight className="size-3.5 text-muted-foreground" aria-hidden />
                <Crumb label={filter.province} href={null} />
              </>
            )}
          </nav>
        }
        flush
      >
        <div className="overflow-x-auto border-t">
          <table className="w-full min-w-160 text-sm">
            <thead>
              <tr className="text-left text-xs text-muted-foreground">
                <th className="py-2 pl-4 font-medium">Procuring entity</th>
                <th className="py-2 font-medium">Type</th>
                <th className="py-2 text-right font-medium">Notices</th>
                <th className="py-2 text-right font-medium">Awarded</th>
                <th className="py-2 text-right font-medium">ABC</th>
                <th className="py-2 pr-4 text-right font-medium">Awarded amount</th>
              </tr>
            </thead>
            <tbody>
              {entities.map((e) => {
                const active = e.id === filter.agency
                return (
                  <tr key={e.id} className={cn("border-t hover:bg-muted/40", active && "bg-blue-50")}>
                    <td className="py-2 pl-4">
                      <Link
                        href={href({ agency: active ? null : e.id })}
                        scroll={false}
                        className="font-medium text-[#2a78d6] hover:underline"
                      >
                        {e.name}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {e.province}, {regions.find((r) => r.code === e.region)?.name ?? e.region}
                      </p>
                    </td>
                    <td className="py-2">
                      <span className="rounded bg-muted px-1.5 py-0.5 text-xs font-medium">{e.type}</span>
                    </td>
                    <td className="py-2 text-right tabular-nums">{formatCount(e.notices)}</td>
                    <td className="py-2 text-right tabular-nums">{formatCount(e.lotsAwarded)}</td>
                    <td className="py-2 text-right tabular-nums">{pesoCompact(e.abc)}</td>
                    <td className="py-2 pr-4 text-right font-semibold tabular-nums">{pesoCompact(e.awardedAmount)}</td>
                  </tr>
                )
              })}
              {!entities.length && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-muted-foreground">
                    No procuring entities for this area.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {entities.length > 0 && overview.awardedAmount > 0 && (
          <p className="border-t px-4 py-2.5 text-xs text-muted-foreground">
            These {entities.length} entities account for{" "}
            {pct(Math.min(1, entities.reduce((a, e) => a + e.awardedAmount, 0) / overview.awardedAmount))} of the awarded
            amount
            {overview.noticesPriorYear ? (
              <>
                {" "}
                · bid notices {change(overview.notices, overview.noticesPriorYear) >= 0 ? "up" : "down"}{" "}
                {pct(Math.abs(change(overview.notices, overview.noticesPriorYear)))} on FY {fy - 1}
              </>
            ) : null}
            .
          </p>
        )}
      </SectionCard>

      {/* Footer */}
      <p className="rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-xs text-gray-500">
        Data as of {formatAwardDate(asOfDate(fy))} · Source: OCDS Data Store. KPI definitions follow the shared KPI
        dictionary (BR-DA-014); missing or invalid values are withheld until corrected (BR-DA-016). SAMPLE DATA, not
        official PhilGEPS or PS-DBM values.
      </p>
    </div>
  )
}

function AmountBar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold tabular-nums">{pesoCompact(value)}</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-muted">
        <div className={cn("h-full rounded-full", color)} style={{ width: `${Math.min(100, (value / Math.max(1, max)) * 100)}%` }} />
      </div>
    </div>
  )
}

function Crumb({ label, href }: { label: string; href: string | null }) {
  return href ? (
    <Link href={href} scroll={false} className="text-[#2a78d6] hover:underline">
      {label}
    </Link>
  ) : (
    <span className="font-semibold">{label}</span>
  )
}
