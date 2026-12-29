import { Lock } from "lucide-react"

import { HBarChart, KpiCard, OD, Panel } from "@/components/analytics/od"
import { OdFilterBar } from "@/components/analytics/od-filter-bar"
import {
  COLLUSION_YEARS,
  getBidderNetwork,
  getRotationMonitor,
  parseCollusionFilter,
  SIGNALS,
} from "@/lib/collusion-data"
import { AGENCY_TYPES } from "@/lib/government-agency-data"
import { getRegions } from "@/lib/ocds-regions"
import { layoutGraph } from "./_components/graph-layout"
import { BidderNetworkPanel, type GraphSupplier } from "./_components/network-graph"
import { HHI_HIGH, riskColor } from "./_components/risk"
import { ReferralPanel, RotationTable } from "./_components/rotation-table"

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>

/** Suppliers drawn on the graph (the most-connected ones). */
const GRAPH_NODES = 25
const signalLabel = Object.fromEntries(SIGNALS.map((s) => [s.key, s.label]))
const pct0 = (ratio: number) => `${Math.round(ratio * 100)}%`

export default async function CollusionMonitoring({ searchParams }: { searchParams: SearchParams }) {
  const [params, regions] = await Promise.all([searchParams, getRegions()])
  const filter = parseCollusionFilter(
    params,
    regions.map((r) => r.code)
  )
  const [network, rotation] = await Promise.all([getBidderNetwork(filter), getRotationMonitor(filter)])
  const regionNames = Object.fromEntries(regions.map((r) => [r.code, r.name]))
  const years = [...COLLUSION_YEARS].sort((a, b) => a - b).map((y) => ({ code: String(y), name: String(y) }))

  // Network: draw the most-connected suppliers; the side panel lists everyone.
  const degree = new Map<string, number>()
  for (const e of network.edges) for (const id of [e.source, e.target]) degree.set(id, (degree.get(id) ?? 0) + 1)
  const shown = [...network.suppliers]
    .sort((a, b) => (degree.get(b.id) ?? 0) - (degree.get(a.id) ?? 0) || b.tenders - a.tenders)
    .slice(0, GRAPH_NODES)
  const shownIds = new Set(shown.map((s) => s.id))
  const positions = layoutGraph(
    shown.map((s) => s.id),
    network.edges.filter((e) => shownIds.has(e.source) && shownIds.has(e.target)).map((e) => [e.source, e.target]),
    `07-layout-${filter.fromYear}-${filter.toYear}-${filter.region}-${filter.agencyType}`
  )
  const maxTenders = Math.max(1, ...shown.map((s) => s.tenders))
  const graphSuppliers: GraphSupplier[] = network.suppliers.map((s) => {
    const p = positions.get(s.id)
    return {
      id: s.id,
      name: s.name,
      tenders: s.tenders,
      risk: s.risk,
      node: p && { ...p, size: Math.round(14 + (s.tenders / maxTenders) * 20) },
    }
  })
  const links = network.edges.map((e) => ({
    source: e.source,
    target: e.target,
    shared: e.sharedTenders,
    signals: e.signals.length
      ? e.signals.map((k, i) => (i ? signalLabel[k].charAt(0).toLowerCase() + signalLabel[k].slice(1) : signalLabel[k])).join(" · ")
      : "Co-bidding only · no signals",
  }))

  const highRisk = network.suppliers.filter((s) => s.risk >= 60).length
  const maxSignal = Math.max(1, ...network.signalCounts.map((s) => s.pairs))
  const concentrated = rotation.cases.filter((c) => c.hhi > HHI_HIGH).length
  const overall = Math.round(rotation.overallRisk * 100)
  const overallColor = overall >= 60 ? OD.crimson : overall >= 35 ? "#D9622B" : "#4A6898"
  const overallLevel = overall >= 60 ? "high" : overall >= 35 ? "medium" : "low"

  return (
    <div className="flex flex-col gap-5">

      {/* Page heading, filters and key figures */}
      <section
        aria-labelledby="pg-h"
        className="flex flex-col gap-3.5 rounded-[10px] border border-[#D7DCE3] bg-white px-5 py-4"
      >
        <OdFilterBar
          selects={[
            { param: "from", label: "Period start", value: String(filter.fromYear), width: "100px", options: years },
            { param: "to", label: "Period end", value: String(filter.toYear), width: "100px", options: years, before: "to" },
            {
              param: "region",
              label: "Region",
              value: filter.region,
              allLabel: "All regions",
              width: "170px",
              options: regions,
            },
            {
              param: "agencyType",
              label: "Agency type",
              value: filter.agencyType,
              allLabel: "All agency types",
              width: "200px",
              options: AGENCY_TYPES,
            },
          ]}
        />
        <div className="flex min-w-0 flex-col gap-0.5">
          <h1 id="pg-h" className="m-0 text-[22px] leading-7.5 font-bold text-[#17233A]">
            Collusion Monitoring
          </h1>
          <p className="m-0 text-[13px] leading-5 text-[#667085]">
            Bidder networks, bid rotation, price clustering and market concentration.
          </p>
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3">
          <KpiCard
            tone="blue"
            label="Suppliers in Network"
            value={network.suppliers.length.toLocaleString("en-US")}
            caption={`Co-bidding in ${filter.fromYear}${filter.toYear !== filter.fromYear ? `–${filter.toYear}` : ""}`}
          />
          <KpiCard
            tone="gold"
            label="Supplier Pairs with Signals"
            value={network.flaggedPairs.toLocaleString("en-US")}
            caption={`of ${network.edges.length.toLocaleString("en-US")} linked pairs`}
          />
          <KpiCard
            tone="red"
            label="High-Risk Suppliers"
            value={highRisk.toLocaleString("en-US")}
            caption="Risk score 60 or higher"
            captionColor={OD.crimson}
          />
          <KpiCard
            label="Rotation Patterns"
            value={rotation.cases.length.toLocaleString("en-US")}
            caption={`${concentrated} in highly concentrated markets`}
          />
        </div>
      </section>

      {/* Bidder network */}
      <Panel
        id="nw-h"
        title="Bidder Network Analysis"
        subtitle="Suppliers linked by shared bidding history, coloured by risk · select a supplier to see its links"
        action={
          <div className="flex flex-wrap gap-3.5 text-xs text-[#475467]">
            {[
              ["High risk (60+)", 60],
              ["Medium (35–59)", 35],
              ["Low (under 35)", 0],
            ].map(([label, s]) => (
              <span key={label} className="inline-flex items-center gap-1.5">
                <span className="size-3 rounded-full" style={{ background: riskColor(Number(s)) }} aria-hidden />
                {label}
              </span>
            ))}
            <span className="text-[#667085]">Node size = tenders · line = shared bidding</span>
          </div>
        }
        bodyClassName="p-0"
      >
        <BidderNetworkPanel
          key={`${filter.fromYear}-${filter.toYear}-${filter.region}-${filter.agencyType}`}
          suppliers={graphSuppliers}
          links={links}
        />
      </Panel>

      {/* Signals / overall score / referral */}
      <div className="flex flex-wrap items-stretch gap-5">
        <Panel
          id="rs-h"
          title="Risk Signals Analyzed"
          subtitle={`Supplier pairs showing each signal · ${network.flaggedPairs} of ${network.edges.length} linked pairs have at least one`}
          className="flex-[999_1_560px]"
          bodyClassName="px-5 pt-2 pb-3"
        >
          {network.signalCounts.map((s) => (
            <div key={s.key} className="flex flex-col gap-2 border-b border-[#F0F2F5] py-3 last:border-b-0">
              <span className="flex items-start justify-between gap-4">
                <span className="flex flex-col gap-0.5">
                  <span className="text-sm font-semibold text-[#17233A]">{s.label}</span>
                  <span className="text-xs leading-4.25 text-[#667085]">
                    {SIGNALS.find((x) => x.key === s.key)?.description}
                  </span>
                </span>
                <strong className="text-[15px] tabular-nums">{s.pairs}</strong>
              </span>
              <span className="block h-2 rounded-full bg-[#F0F2F5]">
                <span
                  className="block h-2 rounded-full bg-[#1B355B]"
                  style={{ width: `${(s.pairs / maxSignal) * 100}%` }}
                />
              </span>
            </div>
          ))}
        </Panel>

        <div className="flex min-w-0 flex-[1_1_340px] flex-col gap-5">
          <Panel id="os-h" title="Overall Risk Score" subtitle="Weighted by tenders across detected patterns" bodyClassName="flex flex-col gap-3.5 p-5">
            <div className="flex items-baseline gap-1.5">
              <span className="text-[40px] leading-11.5 font-bold tabular-nums" style={{ color: overallColor }}>
                {overall}
              </span>
              <span className="text-lg font-semibold text-[#475467]">/ 100</span>
            </div>
            <div
              role="img"
              aria-label={`Score ${overall} out of 100, ${overallLevel} risk`}
              className="h-2.5 rounded-full bg-[#F0F2F5]"
            >
              <div className="h-2.5 rounded-full" style={{ width: `${overall}%`, background: overallColor }} />
            </div>
            <span className="text-xs text-[#667085]">0–34 low · 35–59 medium · 60–100 high</span>
          </Panel>

          <Panel
            id="rr-h"
            title="Referral Reports"
            subtitle="For the GPPB and the Philippine Competition Commission"
            className="grow"
            bodyClassName="flex grow flex-col"
          >
            <ReferralPanel cases={rotation.cases} regionNames={regionNames} />
          </Panel>
        </div>
      </div>

      {/* Bid rotation and price fixing monitor */}
      <section aria-labelledby="rt-h" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="rt-h" className="m-0 text-[17px] leading-6 font-semibold text-[#17233A]">
            Bid Rotation and Price Fixing Monitor
          </h2>
          <span className="text-[13px] text-[#667085]">
            Rotation patterns per agency · expand a row to see who won each tender
          </span>
        </div>
        <div className="flex flex-wrap items-stretch gap-5">
          <section
            aria-labelledby="pt-h"
            className="min-w-0 flex-[999_1_560px] overflow-hidden rounded-[10px] border border-[#D7DCE3] bg-white"
          >
            <div className="border-b border-[#E7EAF0] bg-[#F8F9FB] px-5 py-4">
              <h3 id="pt-h" className="m-0 text-[15px] leading-5.5 font-semibold">
                Patterns Found
              </h3>
              <span className="text-xs text-[#667085]">Flagged tenders by pattern</span>
            </div>
            <div className="px-6 py-4">
              <HBarChart
                rows={rotation.patterns.map((p) => ({ label: p.label, value: p.value }))}
                color="#D9622B"
                barHeight={20}
                labelColumn="minmax(120px, 170px)"
              />
            </div>
          </section>
          <div className="flex min-w-0 flex-[1_1_340px] flex-col gap-1.5 rounded-[10px] border border-[#F0D29A] bg-[#FFF6E5] px-4.5 py-4">
            <span className="text-[13px] font-semibold text-[#6B4A00]">Market concentration</span>
            <span className="text-sm text-[#17233A]">
              <strong className="text-[22px] font-bold">
                {pct0(concentrated / Math.max(1, rotation.cases.length))}
              </strong>{" "}
              of flagged agency markets are highly concentrated (HHI above 2,500)
            </span>
            <span className="text-xs leading-4.25 text-[#6B4A00]">
              HHI = sum of squared market shares of the suppliers winning at that agency, from 0 (open market) to
              10,000 (one supplier wins everything).
            </span>
          </div>
        </div>
        <RotationTable
          key={`${filter.fromYear}-${filter.toYear}-${filter.region}-${filter.agencyType}`}
          cases={rotation.cases}
          regionNames={regionNames}
        />
      </section>

      <p className="m-0 flex items-center gap-2 text-xs text-[#667085]">
        <Lock className="size-3.5 flex-none" aria-hidden />
        Graphs on this page are published only where approved. Narrative findings remain internal.
      </p>
    </div>
  )
}
