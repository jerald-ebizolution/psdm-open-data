import { AlertTriangle, BarChart3, Database } from "lucide-react"

import { KpiGrid, KpiTile, pct, SectionCard } from "@/components/analytics/ui"
import { formatAwardDate, formatCount } from "@/components/ocds/format"
import { Card } from "@/components/ui/card"
import { asOfDate } from "@/lib/analytics-mock"
import {
  BO_SOURCES,
  getBoEntities,
  getBoSummary,
  getShellIndicatorCounts,
  reviewSuppliers,
  type SourceStatus,
} from "@/lib/beneficial-ownership-data"
import { getSupplierOverview, LATEST_YEAR } from "@/lib/merchant-analytics-data"
import { getFiscalYears, resolveFiscalYear } from "@/lib/ocds-fiscal-years"
import { cn } from "@/lib/utils"
import { CoiTable } from "./_components/coi-table"
import { BoExplorer } from "./_components/entity-map"

const STATUS: Record<SourceStatus, { label: string; className: string }> = {
  connected: { label: "Connected", className: "bg-emerald-50 text-emerald-800 ring-emerald-200" },
  pending: { label: "Pending", className: "bg-orange-50 text-orange-800 ring-orange-200" },
  deferred: { label: "Deferred", className: "bg-muted text-muted-foreground ring-gray-200" },
}

export default async function BeneficialOwnership() {
  const fiscalYears = await getFiscalYears()
  // No filters: the present fiscal year, nationwide, every source.
  const fy = resolveFiscalYear(undefined, fiscalYears)
  const filter = { fiscalYear: fy, region: null, source: null, flag: null }
  const [s, entities, suppliers] = await Promise.all([
    getBoSummary(filter),
    getBoEntities(filter),
    getSupplierOverview({ fromYear: LATEST_YEAR, toYear: LATEST_YEAR, region: null, orgType: null, category: null }),
  ])
  const shell = await getShellIndicatorCounts(fy, s.shellSuspects)
  const review = reviewSuppliers(entities)
  const maxShell = Math.max(1, ...shell.map((x) => x.value))
  const awaiting = entities.flatMap((e) => e.coi).filter((m) => m.status !== "cleared").length
  const coiTotal = entities.flatMap((e) => e.coi).length

  return (
    <div className="flex flex-col gap-5">
      {/* Header and key figures */}
      <Card className="gap-4 p-4 sm:p-5">
        <div className="space-y-2">
          <h1 className="text-xl font-semibold tracking-tight text-[#313D85]">Beneficial Ownership</h1>
          <p className="text-sm text-muted-foreground">
            Who ultimately owns suppliers, how companies link to each other, and possible conflicts of interest.
          </p>
          {/* <div className="flex flex-wrap gap-2">
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
              Sample data
            </span>
            <span className="rounded-full border border-purple-200 bg-purple-50 px-2.5 py-0.5 text-xs font-medium text-purple-800">
              Internal · Access logged · Personal data masked
            </span>
            <span className="rounded-md border border-gray-200 bg-white px-2.5 py-0.5 text-xs font-medium text-gray-700">
              FY {fy}
            </span>
          </div> */}
        </div>

        <KpiGrid columns={5}>
          <KpiTile
            tone="blue"
            label="Suppliers Profiled"
            value={formatCount(s.profiled)}
            caption={`${pct(s.profiled / Math.max(1, suppliers.active), 0)} of active suppliers`}
          />
          <KpiTile tone="green" label="Verified BO Disclosures" value={formatCount(s.verified)} caption="Checked against SEC / DTI" />
          <KpiTile tone="plain" label="Linked Entities" value={formatCount(s.linkedEntities)} caption="Share an owner or address" />
          <KpiTile tone="violet" label="Shell Company Candidates" value={formatCount(s.shellSuspects)} caption="Two or more indicators" />
          <KpiTile
            tone="red"
            label="Conflict-of-Interest Flags"
            value={formatCount(Math.round(s.coiFlags * (awaiting / Math.max(1, coiTotal))))}
            caption="Awaiting review"
          />
        </KpiGrid>
      </Card>

      {/* Suppliers to review + relationship map */}
      <BoExplorer suppliers={review} />

      {/* 08-C shell indicators + registry sources */}
      <div className="grid gap-5 lg:grid-cols-2">
        <SectionCard
          icon={BarChart3}
          iconClassName="text-purple-600"
          title="Shell Company Indicators"
          description="08-C · Suppliers matching each indicator"
        >
          <ul className="space-y-3">
            {shell.map((x) => (
              <li key={x.label} className="grid grid-cols-[minmax(0,1fr)_minmax(5rem,38%)_2.5rem] items-center gap-3 text-sm">
                <span>{x.label}</span>
                <span className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
                  <span className="block h-full rounded-full bg-[#7e22ce]" style={{ width: `${(x.value / maxShell) * 100}%` }} />
                </span>
                <span className="text-right font-semibold tabular-nums">{formatCount(x.value)}</span>
              </li>
            ))}
          </ul>
        </SectionCard>

        <SectionCard icon={Database} title="Registry Sources" description="Integration status; dashboards show available data first">
          <ul className="divide-y border-t">
            {BO_SOURCES.map((src) => (
              <li key={src.code} className="flex items-center justify-between gap-3 py-2.5">
                <div>
                  <p className="text-sm font-medium">{src.name}</p>
                  <p className="text-xs text-muted-foreground">{src.covers}</p>
                </div>
                <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1", STATUS[src.status].className)}>
                  {STATUS[src.status].label}
                </span>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>

      {/* 08-D conflict-of-interest screening */}
      <SectionCard
        icon={AlertTriangle}
        iconClassName="text-red-600"
        title="Conflict-of-Interest Screening"
        description="08-D · Matches between owners and officials or their relatives, using CSC PDS (not PSA) · names masked unless authorized"
        flush
      >
        <CoiTable entities={entities} />
        <p className="border-t px-4 py-2.5 text-xs text-muted-foreground">
          A match is a risk signal for review, not a finding. SALN linkage is deferred until a CSC centralized data facility
          exists.
        </p>
      </SectionCard>

      {/* Footer */}
      <p className="px-1 text-xs text-gray-500">
        Data as of {formatAwardDate(asOfDate(fy))} · Source: Subscriber Registry BO data, SEC, DTI, BIR, PCAB, CSC PDS · Data
        Privacy Act of 2012 applies · SAMPLE DATA, not official PhilGEPS or PS-DBM values.
      </p>
    </div>
  )
}
