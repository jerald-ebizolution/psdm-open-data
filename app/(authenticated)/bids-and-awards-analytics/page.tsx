import Link from "next/link"

import {
  GroupedColumns,
  HBarChart,
  KpiCard,
  LegendKey,
  LegendKeys,
  MonthlyLines,
  OD,
  Panel,
  peso,
  RankedBars,
} from "@/components/analytics/od"
import { OdFilterBar } from "@/components/analytics/od-filter-bar"
import { change } from "@/components/analytics/ui"
import { formatAwardDate } from "@/components/ocds/format"
import { asOfDate } from "@/lib/analytics-mock"
import {
  type BidsFilter,
  getAgencies,
  getBidActivity,
  getBreakdown,
  getModeBoard,
  getOcdsIndicators,
  getRankings,
  getTenderOverview,
  parseBidsFilter,
} from "@/lib/bids-awards-data"
import { getFiscalYears, resolveFiscalYear } from "@/lib/ocds-fiscal-years"
import { getProcurementModes } from "@/lib/ocds-procurement-modes"
import { getRegions } from "@/lib/ocds-regions"
import { getSupplierOptions } from "@/lib/ocds-suppliers"
import { cn } from "@/lib/utils"

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>

const fmt = (n: number) => n.toLocaleString("en-US")
const pct1 = (ratio: number) => `${(ratio * 100).toFixed(1)}%`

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
  const fy = filter.fiscalYear

  const [overview, board, breakdown, activity, rankings, ocds] = await Promise.all([
    getTenderOverview(filter),
    getModeBoard(filter),
    getBreakdown(filter, regions, agencies),
    getBidActivity(filter),
    getRankings(filter, agencies, suppliers),
    getOcdsIndicators(filter),
  ])

  /** Link to this page with some filters changed (null removes one). */
  const href = (changes: Partial<Record<keyof BidsFilter, string | number | null>>) => {
    const next = { ...filter, ...changes }
    const qs = new URLSearchParams()
    if (next.fiscalYear !== fiscalYears[0]) qs.set("fy", String(next.fiscalYear))
    if (next.fromMonth !== 1) qs.set("fromMonth", String(next.fromMonth))
    if (next.toMonth !== 12) qs.set("toMonth", String(next.toMonth))
    for (const k of ["region", "province", "agency", "supplier", "mode", "classification"] as const) {
      if (next[k]) qs.set(k, String(next[k]))
    }
    const s = qs.toString()
    return s ? `?${s}` : "?"
  }

  const regionName = (code: string) => regions.find((r) => r.code === code)?.name ?? code
  const noticesChange = overview.noticesPriorYear ? change(overview.notices, overview.noticesPriorYear) : null
  const belowAbc = 1 - overview.awardedAmount / Math.max(1, overview.awardedAbc)

  // Mode board totals, and the figures for the selected mode (or all modes).
  const total = board.reduce(
    (a, m) => ({
      notices: a.notices + m.notices,
      abc: a.abc + m.abc,
      lotsAwarded: a.lotsAwarded + m.lotsAwarded,
      awardedAmount: a.awardedAmount + m.awardedAmount,
    }),
    { notices: 0, abc: 0, lotsAwarded: 0, awardedAmount: 0 }
  )
  const selectedMode = board.find((m) => m.code === filter.mode)
  const modeSrc = selectedMode ?? { name: "All procurement modes", ...total }
  const maxNotices = Math.max(1, ...board.map((m) => m.notices))
  const awardedVsAbc = modeSrc.awardedAmount / Math.max(1, modeSrc.abc) - 1

  const months = overview.monthly.map((m) => m.month)
  const lastMonth = [...activity.monthly].reverse().find((m) => m.current !== null)?.month
  const failures = overview.failureReasons

  const ocdsCards = [
    {
      code: "UC025",
      title: "Top 10 suppliers’ share of contract value",
      value: ocds.uc025 ? pct1(ocds.uc025.top10Share) : "—",
      sub: ocds.uc025 ? `${peso(ocds.uc025.top10Amount)} awarded to 10 suppliers` : "No data for this year",
    },
    {
      code: "UC036",
      title: "Awards by region of awardee",
      value: ocds.uc036?.regions[0]?.region ?? "—",
      sub: ocds.uc036
        ? ocds.uc036.regions
            .slice(0, 3)
            .map((r) => `${r.region} ${peso(r.amount)}`)
            .join(" · ")
        : "No data for this year",
    },
    {
      code: "UC040",
      title: "Total value awarded per supplier",
      value: ocds.uc040 ? fmt(ocds.uc040.suppliers) : "—",
      sub: ocds.uc040
        ? `Suppliers awarded · top: ${ocds.uc040.topSupplier} (${peso(ocds.uc040.topAmount)})`
        : "No data for this year",
    },
    {
      code: "UC043",
      title: "Procuring entities per supplier",
      value: ocds.uc043 ? fmt(ocds.uc043.procuringEntities) : "—",
      sub: ocds.uc043 ? `Entities supplied by ${ocds.uc043.supplier}` : "No data for this year",
    },
    {
      code: "UC053",
      title: "Tenders with short titles",
      value: ocds.uc053 ? fmt(ocds.uc053.count) : "—",
      sub: ocds.uc053
        ? `${pct1(ocds.uc053.share)} of notices · titles under ${ocds.uc053.thresholdChars} characters`
        : "No data for this year",
    },
  ]

  const th = "px-4 py-3 text-xs font-semibold text-[#475467] border-b border-[#E7EAF0]"
  const td = "px-4 border-b border-[#F0F2F5] tabular-nums"

  return (
    <div className="flex flex-col gap-5">
      {/* Page heading, filters and key figures */}
      <section
        aria-labelledby="pg-h"
        className="flex flex-col gap-3.5 rounded-[10px] border border-[#D7DCE3] bg-white px-5 py-4"
      >
        <OdFilterBar
          selects={[
            {
              param: "fy",
              label: "Fiscal year",
              value: String(fy),
              width: "120px",
              options: fiscalYears.map((y) => ({ code: String(y), name: `FY ${y}` })),
            },
            {
              param: "region",
              label: "Region",
              value: filter.region,
              allLabel: "All regions",
              width: "170px",
              options: regions,
              clears: ["province", "agency"],
            },
            {
              param: "agency",
              label: "Procuring entity",
              value: filter.agency,
              allLabel: "All agencies",
              width: "200px",
              options: agencies
                .filter((a) => !filter.region || a.region === filter.region)
                .map((a) => ({ code: a.id, name: a.name })),
            },
            {
              param: "supplier",
              label: "Supplier",
              value: filter.supplier,
              allLabel: "All suppliers",
              width: "200px",
              options: suppliers.map((s) => ({ code: s.supplierId, name: s.supplierName })),
            },
            {
              param: "mode",
              label: "Procurement mode",
              value: filter.mode,
              allLabel: "All modes",
              width: "170px",
              options: modes,
            },
          ]}
        />
        <div className="flex min-w-0 flex-col gap-0.5">
          <h1 id="pg-h" className="m-0 text-[22px] leading-7.5 font-bold text-[#17233A]">
            Bids and Awards Analytics
          </h1>
          <p className="m-0 text-[13px] leading-5 text-[#667085]">
            Bid notices, approved budgets and awarded amounts, procurement modes, bid activity, and top agencies and
            suppliers.
          </p>
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3">
          <KpiCard
            tone="blue"
            label="Bid Notices"
            value={fmt(overview.notices)}
            caption={
              noticesChange === null
                ? "No prior-year data"
                : `${noticesChange >= 0 ? "+" : "−"}${pct1(Math.abs(noticesChange))} vs last year`
            }
            captionColor={noticesChange === null ? OD.muted : noticesChange >= 0 ? OD.green : OD.crimson}
          />
          <KpiCard label="Total ABC" value={peso(overview.totalAbc)} caption="Approved budget of all notices" />
          <KpiCard
            tone="green"
            label="Total Awarded"
            value={peso(overview.awardedAmount)}
            caption={`${pct1(Math.abs(belowAbc))} ${belowAbc >= 0 ? "below" : "above"} the ABC of awarded lots`}
          />
          <KpiCard
            tone="gold"
            label="Cancelled Bids"
            value={peso(overview.cancelled.value)}
            caption={`${fmt(overview.cancelled.count)} lots cancelled`}
          />
          <KpiCard
            tone="red"
            label="Failed Biddings"
            value={fmt(overview.failed.count)}
            caption={`${peso(overview.failed.value)} in ABC`}
            captionColor={OD.crimson}
          />
        </div>
      </section>

      {/* Monthly charts */}
      <div className="flex flex-wrap items-stretch gap-5">
        <Panel
          id="pa-h"
          title="Published vs Awarded"
          subtitle={`Lots per month · ${fmt(overview.lotsAwarded)} of ${fmt(overview.lotsPublished)} lots awarded (${pct1(
            overview.lotsAwarded / Math.max(1, overview.lotsPublished)
          )})`}
          className="flex-[1_1_520px]"
          bodyClassName="px-5 pt-6 pb-5"
          action={
            <LegendKeys>
              <LegendKey label="Published" color="#A9BBD8" />
              <LegendKey label="Awarded" color={OD.navy} />
            </LegendKeys>
          }
        >
          <GroupedColumns
            ariaLabel={`Lots published and awarded per month, FY ${fy}`}
            series={[
              { label: "Published", color: "#A9BBD8" },
              { label: "Awarded", color: OD.navy },
            ]}
            data={overview.monthly.map((m) => ({ label: m.month, values: [m.lotsPublished, m.lotsAwarded] }))}
          />
        </Panel>

        <Panel
          id="aa-h"
          title="Awarded Amount vs ABC"
          subtitle={`Monthly, for awarded lots · ${pct1(Math.abs(belowAbc))} ${belowAbc >= 0 ? "below" : "above"} ABC overall`}
          className="flex-[1_1_520px]"
          bodyClassName="px-5 pt-6 pb-5"
          action={
            <LegendKeys>
              <LegendKey label="ABC" color="#D3DDEC" border="#A9BBD8" />
              <LegendKey label="Awarded" color={OD.green} />
            </LegendKeys>
          }
        >
          <GroupedColumns
            ariaLabel={`ABC and awarded amount per month, FY ${fy}`}
            axisWidth={48}
            tickFormat={peso}
            valueFormat={peso}
            series={[
              { label: "ABC", color: "#D3DDEC", border: "#A9BBD8" },
              { label: "Awarded", color: OD.green },
            ]}
            data={overview.monthly.map((m) => ({ label: m.month, values: [m.abc, m.awardedAmount] }))}
          />
        </Panel>
      </div>

      {/* Modes + regions */}
      <div className="flex flex-wrap items-stretch gap-5">
        <Panel
          id="md-h"
          title="By Procurement Mode"
          subtitle="Click a mode for its breakdown"
          className="flex-[999_1_640px]"
          bodyClassName="p-0"
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-180 border-collapse text-sm">
              <thead>
                <tr className="text-left">
                  <th scope="col" className={cn(th, "pl-5")}>
                    Mode
                  </th>
                  <th scope="col" className={cn(th, "w-[34%]")}>
                    Notices
                  </th>
                  <th scope="col" className={cn(th, "text-right")}>
                    ABC
                  </th>
                  <th scope="col" className={cn(th, "text-right whitespace-nowrap")}>
                    Lots awarded
                  </th>
                  <th scope="col" className={cn(th, "pr-5 text-right")}>
                    Awarded
                  </th>
                </tr>
              </thead>
              <tbody>
                {board.map((m) => {
                  const on = m.code === filter.mode
                  return (
                    <tr key={m.code} className={on ? "bg-[#E9EEF6]" : "bg-white hover:bg-[#F8F9FB]"}>
                      <td className="h-11.5 border-b border-[#F0F2F5] pr-4 pl-5">
                        <Link
                          href={href({ mode: on ? null : m.code })}
                          scroll={false}
                          aria-current={on ? "true" : undefined}
                          className={cn(
                            "py-1 text-left no-underline hover:underline",
                            on ? "font-bold text-[#1B355B]" : "font-medium text-[#17233A]"
                          )}
                        >
                          {m.name}
                        </Link>
                      </td>
                      <td className={td}>
                        <div className="flex items-center gap-3">
                          <div className="h-1.5 grow rounded-full bg-[#F0F2F5]">
                            <div
                              className="h-1.5 rounded-full"
                              style={{ width: `${(m.notices / maxNotices) * 100}%`, background: on ? OD.navy : "#4A6898" }}
                            />
                          </div>
                          <span className="w-12 text-right">{fmt(m.notices)}</span>
                        </div>
                      </td>
                      <td className={cn(td, "text-right text-[#475467]")}>{peso(m.abc)}</td>
                      <td className={cn(td, "text-right")}>{fmt(m.lotsAwarded)}</td>
                      <td className={cn(td, "pr-5 text-right font-semibold")}>{peso(m.awardedAmount)}</td>
                    </tr>
                  )
                })}
                <tr className="bg-[#F8F9FB] font-bold tabular-nums">
                  <td className="h-11.5 pr-4 pl-5">Total</td>
                  <td className="px-4 text-right">{fmt(total.notices)}</td>
                  <td className="px-4 text-right">{peso(total.abc)}</td>
                  <td className="px-4 text-right">{fmt(total.lotsAwarded)}</td>
                  <td className="pr-5 pl-4 text-right">{peso(total.awardedAmount)}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="mt-auto flex flex-wrap items-center gap-3 border-t border-[#E7EAF0] px-5 py-4">
            <span className="text-xs font-semibold tracking-[0.06em] text-[#667085] uppercase">
              {selectedMode ? "Selected mode" : "All modes"}
            </span>
            <span className="text-[15px] font-semibold text-[#17233A]">{modeSrc.name}</span>
            <div className="ml-auto flex flex-wrap gap-2">
              {[
                { l: "Avg. ABC per notice", v: peso(modeSrc.abc / Math.max(1, modeSrc.notices)) },
                { l: "Lots per notice", v: (modeSrc.lotsAwarded / Math.max(1, modeSrc.notices)).toFixed(2) },
                { l: "Awarded vs ABC", v: `${awardedVsAbc >= 0 ? "+" : "−"}${pct1(Math.abs(awardedVsAbc))}` },
              ].map((s) => (
                <span
                  key={s.l}
                  className="box-border inline-flex h-8 items-baseline gap-1.5 rounded-md border border-[#E7EAF0] bg-[#F8F9FB] px-3 leading-7.5"
                >
                  <span className="text-xs text-[#667085]">{s.l}</span>
                  <strong className="text-[13px] tabular-nums">{s.v}</strong>
                </span>
              ))}
            </div>
          </div>
        </Panel>

        <Panel
          id="rg-h"
          title={
            breakdown.by === "region"
              ? `${selectedMode?.name ?? "All Modes"} by Region`
              : `By Procuring Entity · ${regionName(filter.region ?? "")}`
          }
          subtitle={breakdown.by === "region" ? "Top 10 regions · follows the Region filter" : "Top 10 entities in the selected region"}
          className="flex-[1_1_340px]"
          bodyClassName="p-0"
        >
          <div className="px-5 pt-2 pb-1">
            {breakdown.rows.slice(0, 10).map((r) => {
              const on = breakdown.by === "region" ? r.id === filter.region : r.id === filter.agency
              return (
                <Link
                  key={r.id}
                  href={href(
                    breakdown.by === "region"
                      ? { region: on ? null : r.id, province: null, agency: null }
                      : { agency: on ? null : r.id }
                  )}
                  scroll={false}
                  aria-current={on ? "true" : undefined}
                  className={cn(
                    "-mx-2 flex min-h-10 items-center gap-3 rounded-md border-b border-[#F0F2F5] px-2 text-sm no-underline",
                    on ? "bg-[#E9EEF6] shadow-[inset_0_0_0_1px_#1B355B]" : "hover:bg-[#F8F9FB]"
                  )}
                >
                  <span className="min-w-0 grow truncate font-medium text-[#17233A]" title={r.label}>
                    {r.label}
                  </span>
                  <span className="w-16 text-right text-[#475467] tabular-nums">{fmt(r.notices)}</span>
                  <strong className="w-21 text-right text-[#17233A] tabular-nums">{peso(r.awardedAmount)}</strong>
                </Link>
              )
            })}
            {!breakdown.rows.length && <p className="py-6 text-center text-sm text-[#667085]">No data for this area.</p>}
          </div>
          <p className="m-0 px-5 pt-1 pb-4 text-xs text-[#667085]">Notices · awarded amount</p>
        </Panel>
      </div>

      {/* Bid activity + failures */}
      <div className="flex flex-wrap items-stretch gap-5">
        <Panel
          id="ba-h"
          title="Bid Activity"
          subtitle="Bids submitted per month"
          className="flex-[1_1_560px]"
          bodyClassName="flex flex-col gap-5 p-5"
          action={
            <LegendKeys>
              <LegendKey label={`FY ${fy}`} color={OD.navy} shape="line" />
              <LegendKey label={`FY ${fy - 1}`} color="#98A2B3" shape="dash" />
            </LegendKeys>
          }
        >
          <div className="grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-3">
            <div className="rounded-lg border border-[#E7EAF0] p-3.5">
              <span className="block text-xs font-semibold text-[#667085]">Bids submitted</span>
              <span className="mt-1 block text-2xl leading-7.5 font-bold tabular-nums">{fmt(activity.bidsSubmitted)}</span>
              <span className="block text-xs text-[#667085]">
                {lastMonth ? `${months[0]} – ${lastMonth} ${fy}` : `FY ${fy}`}
              </span>
            </div>
            <div className="rounded-lg border border-[#E7EAF0] p-3.5">
              <span className="block text-xs font-semibold text-[#667085]">Avg. bidders per lot</span>
              <span className="mt-1 block text-2xl leading-7.5 font-bold tabular-nums">
                {activity.avgBidders.toFixed(1)}
              </span>
              <span className="block text-xs text-[#667085]">{selectedMode ? selectedMode.name : "Across all modes"}</span>
            </div>
            <div className="rounded-lg border border-[#F0D29A] bg-[#FFF6E5] p-3.5">
              <span className="block text-xs font-semibold text-[#6B4A00]">Single-bidder lots</span>
              <span className="mt-1 block text-2xl leading-7.5 font-bold tabular-nums">
                {pct1(activity.singleBidderShare)}
              </span>
              <span className="block text-xs text-[#6B4A00]">Lots with only one bid</span>
            </div>
          </div>
          <MonthlyLines
            ariaLabel={`Bids submitted per month, FY ${fy} compared with FY ${fy - 1}`}
            labels={activity.monthly.map((m) => m.month)}
            lines={[
              { label: `FY ${fy}`, values: activity.monthly.map((m) => m.current), color: OD.navy },
              { label: `FY ${fy - 1}`, values: activity.monthly.map((m) => m.prior), color: "#98A2B3", dashed: true },
            ]}
          />
        </Panel>

        <Panel
          id="fl-h"
          title="Why Biddings Failed"
          subtitle={`${fmt(overview.failed.count)} failed lots · ${peso(overview.failed.value)} in ABC`}
          className="flex-[1_1_480px]"
          bodyClassName="flex grow flex-col gap-4 p-5"
        >
          <HBarChart
            color="#D9622B"
            barHeight={22}
            rowHeight={40}
            labelColumn="minmax(110px, 150px)"
            rows={[
              { label: "No bidder", value: failures.noBidder },
              { label: "All bidders ineligible", value: failures.ineligible },
              { label: "All bidders disqualified", value: failures.disqualified },
              { label: "Other reasons", value: failures.other },
            ]}
          />
          <p className="m-0 mt-auto text-xs leading-4.5 text-[#667085]">
            A lot can fail more than once before award or cancellation; each failure is counted.
          </p>
        </Panel>
      </div>

      {/* Top agencies + suppliers */}
      <div className="flex flex-wrap items-stretch gap-5">
        <Panel
          id="ag-h"
          title="Top Procuring Agencies"
          subtitle="By awarded amount · open an agency for its view"
          className="flex-[1_1_460px]"
          bodyClassName="p-0"
        >
          <RankedBars
            items={rankings.agencies.map((a) => ({
              key: a.id,
              name: a.name,
              href: href({ agency: a.id, region: null, province: null }),
              value: peso(a.awarded),
              amount: a.awarded,
              detail: `${fmt(a.contracts)} contracts`,
            }))}
          />
        </Panel>

        <Panel
          id="sp-h"
          title="Top Awarded Suppliers"
          subtitle="By awarded amount · open a supplier for its profile"
          className="flex-[1_1_460px]"
          bodyClassName="p-0"
        >
          <RankedBars
            items={rankings.suppliers.map((s) => ({
              key: s.id,
              name: s.name,
              href: href({ supplier: s.id }),
              value: peso(s.awarded),
              amount: s.awarded,
              detail: (
                <>
                  <span className="font-mono">{s.id}</span> · {fmt(s.contracts)} contracts
                </>
              ),
            }))}
          />
        </Panel>
      </div>

      {/* OCDS indicators */}
      <section aria-labelledby="oc-h" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="oc-h" className="m-0 text-[17px] leading-6 font-semibold">
            OCDS Priority Indicators
          </h2>
          <span className="text-[13px] text-[#667085]">FY {fy} · all agencies and modes</span>
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
          {ocdsCards.map((o) => (
            <div
              key={o.code}
              className="flex flex-col gap-2 rounded-[10px] border border-[#D7DCE3] bg-white p-4.5"
            >
              <span className="inline-flex h-5.5 items-center self-start rounded bg-[#E9EEF6] px-2 text-[11px] font-bold tracking-[0.04em] text-[#1B355B]">
                {o.code}
              </span>
              <span className="text-sm leading-5 font-semibold text-[#17233A]">{o.title}</span>
              <span className="text-2xl leading-7.5 font-bold tabular-nums">{o.value}</span>
              <span className="text-[13px] leading-4.5 text-[#667085]">{o.sub}</span>
              <Link
                href={`/ocds/indicators/${o.code.toLowerCase()}?fy=${fy}`}
                className="mt-auto pt-1 text-[13px] font-semibold text-[#1B355B] underline underline-offset-2"
              >
                View details11
              </Link>
            </div>
          ))}
        </div>
      </section>

      <p className="m-0 text-xs text-[#667085]">
        Source: PhilGEPS bid notices and awards · OCDS 1.1 · Data as of {formatAwardDate(asOfDate(fy))}
      </p>
    </div>
  )
}
