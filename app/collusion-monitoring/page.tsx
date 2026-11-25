import { KpiGrid, KpiTile } from "@/components/analytics/ui"
import { formatAwardDate, formatCount } from "@/components/ocds/format"
import { Card } from "@/components/ui/card"
import { asOfDate } from "@/lib/analytics-mock"
import {
  COLLUSION_YEARS,
  getCollusionDashboard,
  MIN_SCORES,
  parseCollusionView,
  RANGE_MONTHS,
} from "@/lib/collusion-data"
import { AGENCY_TYPES } from "@/lib/government-agency-data"
import { getRegions } from "@/lib/ocds-regions"
import { CollusionFilters } from "./_components/collusion-filters"
import { CollusionExplorer } from "./_components/network-graph"

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>

export default async function CollusionMonitoring({ searchParams }: { searchParams: SearchParams }) {
  const [params, regions] = await Promise.all([searchParams, getRegions()])
  const view = parseCollusionView(params, regions.map((r) => r.code))
  const { network, clusters, kpis } = await getCollusionDashboard(view)
  const regionNames = Object.fromEntries(regions.map((r) => [r.code, r.name]))
  const fy = COLLUSION_YEARS[0]

  return (
    <div className="flex flex-col gap-5">
      {/* Header and key figures */}
      <Card className="gap-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-xl font-semibold tracking-tight text-[#313D85]">Collusion Monitoring</h1>
            <p className="text-sm text-muted-foreground">
              Bidder network analysis: suppliers who bid together, how often, and which coordination signals appear.
            </p>
          </div>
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
          <KpiTile tone="blue" label="Suppliers in Network" value={formatCount(kpis.suppliers)} caption="Bid together at least twice" />
          <KpiTile tone="plain" label="Clusters Detected" value={formatCount(kpis.clusters)} caption="Groups of 3 or more" />
          <KpiTile tone="red" label="High-Risk Clusters" value={formatCount(kpis.highRisk)} caption="Score 70–100" />
          <KpiTile tone="violet" label="Bids within ±0.5%" value={formatCount(kpis.clusteredLots)} caption="Lots with clustered prices" />
          <KpiTile tone="green" label="Referred to GPPB/PCC" value={formatCount(kpis.referred)} caption="Year to date" />
        </KpiGrid>
      </Card>

      {/* Filters */}
      <CollusionFilters
        q={view.q}
        region={view.region}
        regions={regions}
        months={view.months}
        monthOptions={[...RANGE_MONTHS]}
        agencyType={view.agencyType}
        agencyTypes={AGENCY_TYPES}
        minScore={view.minScore}
        minScores={[...MIN_SCORES]}
      />

      {/* Network, clusters and signals */}
      <CollusionExplorer
        key={`${view.months}-${view.region}-${view.agencyType}-${view.minScore}-${view.q}`}
        network={network}
        clusters={clusters}
        regionNames={regionNames}
        q={view.q}
      />

      {/* Footer */}
      <p className="px-1 text-xs text-gray-500">
        Data as of {formatAwardDate(asOfDate(fy))} · Collusion signals are risk factors only and can be false positives
        (e.g., same name, different industries). Narratives and scores stay internal; graphs may be published only where
        approved. SAMPLE DATA, not official PhilGEPS or PS-DBM values.
      </p>
    </div>
  )
}
