import { BarChart3, CalendarClock, ClipboardCheck, FileText, PieChart, Users } from "lucide-react"

import { ColumnChart } from "@/components/analytics/charts"
import { SERIES } from "@/components/analytics/palette"
import { change, KpiGrid, KpiTile, pct, pesoCompact, SectionCard, SplitBar } from "@/components/analytics/ui"
import { formatAwardDate, formatCount } from "@/components/ocds/format"
import { Card } from "@/components/ui/card"
import { asOfDate } from "@/lib/analytics-mock"
import {
  AGENCY_TYPE_SHORT,
  APP_STATUS_TABS,
  type AgencyFilter,
  type AgencyView,
  getAgencyPage,
  getAgencySummary,
  SUBMISSION_RULES,
} from "@/lib/government-agency-data"
import { getFiscalYears, resolveFiscalYear } from "@/lib/ocds-fiscal-years"
import { AgencyTable, StatusTabs } from "./_components/agency-table"

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>

const PAGE_SIZE = 10
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)

export default async function GovernmentAgencyAnalytics({ searchParams }: { searchParams: SearchParams }) {
  const [params, fiscalYears] = await Promise.all([searchParams, getFiscalYears()])
  // No filters: the page shows the present fiscal year, nationwide, every agency type.
  const filter: AgencyFilter = { fiscalYear: resolveFiscalYear(undefined, fiscalYears), region: null, type: null }
  const fy = filter.fiscalYear

  // Only the table's status tab and page live in the URL.
  const viewParam = first(params.view)
  const view: AgencyView = APP_STATUS_TABS.some((t) => t.view === viewParam) ? (viewParam as AgencyView) : "all"

  const [s, agencyPage] = await Promise.all([
    getAgencySummary(filter),
    getAgencyPage(filter, { view, q: "", page: Number(first(params.page)) || 1, pageSize: PAGE_SIZE }),
  ])

  const quarters = s.orders.quarterly.map((q) => ({
    ...q,
    label: q.actual === null ? q.quarter : `${q.quarter} · ${Math.round((q.actual / Math.max(1, q.planned)) * 100)}%`,
  }))
  const totalBuyers = s.buyers.centralized.agencies + s.buyers.decentralized.agencies
  const maxType = Math.max(1, ...s.byType.map((t) => t.value))

  return (
    <div className="flex flex-col gap-5">
      {/* Header and key figures */}
      <Card className="gap-4 p-4 sm:p-5">
        <div className="space-y-2">
          <h1 className="text-xl font-semibold tracking-tight text-[#313D85]">Government Agency Analytics</h1>
          <p className="text-sm text-muted-foreground">
            Agency registration, annual procurement plans, geographic spread and report compliance.
          </p>
          {/* <div className="flex flex-wrap gap-2">
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
              Sample data
            </span>
            <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-800">
              External · Authenticated (summary public)
            </span>
            <span className="rounded-md border border-gray-200 bg-white px-2.5 py-0.5 text-xs font-medium text-gray-700">
              FY {fy}
            </span>
          </div> */}
        </div>

        <KpiGrid columns={5}>
          <KpiTile
            tone="blue"
            label="Registered Agencies"
            value={formatCount(s.registered)}
            delta={{ value: change(s.registered, s.registeredPriorYear), label: "vs last year" }}
          />
          <KpiTile
            tone="green"
            label="Active Agencies"
            value={formatCount(s.active)}
            caption={`${pct(s.active / Math.max(1, s.registered))} posted this year`}
          />
          <KpiTile
            tone="plain"
            label="APP Submitted"
            value={formatCount(s.appSubmitted)}
            caption={`${pesoCompact(s.totalBudget)} total budget`}
          />
          <KpiTile tone="violet" label="Linked Reports Filed" value={formatCount(s.linkedReports)} caption="PMR, APP-CSE, APP" />
          <KpiTile tone="red" label="APP but No Procurement" value={formatCount(s.idle.count)} caption="Needs follow-up" />
        </KpiGrid>
      </Card>

      {/* Planned vs actual orders + centralized vs decentralized */}
      <div className="grid gap-5 lg:grid-cols-5">
        <SectionCard
          className="lg:col-span-3"
          icon={BarChart3}
          title="Planned vs. Actual Orders"
          description="APP line items planned against orders actually placed, by quarter"
        >
          <ColumnChart
            data={quarters}
            xKey="label"
            format="peso"
            height={280}
            series={[
              { key: "planned", label: "Planned (APP)", color: "#93c5fd" },
              { key: "actual", label: "Actual orders", color: SERIES.blue },
            ]}
          />
        </SectionCard>

        <SectionCard
          className="lg:col-span-2"
          icon={PieChart}
          title="Centralized vs. Decentralized"
          description="Buying via PS-DBM vs. own procurement"
        >
          <SplitBar
            donut={{ value: pct(s.buyers.centralized.agencies / Math.max(1, totalBuyers), 0), caption: "centralized" }}
            parts={[
              { label: "Centralized", value: s.buyers.centralized.agencies, color: SERIES.blue },
              { label: "Decentralized", value: s.buyers.decentralized.agencies, color: SERIES.orange },
            ]}
          />
        </SectionCard>
      </div>

      {/* 03-C organization type + 03-E report compliance */}
      <div className="grid gap-5 lg:grid-cols-2">
        <SectionCard icon={Users} title="Agencies by Organization Type" description="03-C · Registered and active">
          <ul className="space-y-3">
            {s.byType.map((t) => (
              <li
                key={t.code}
                className="grid grid-cols-[6.5rem_1fr_auto] items-center gap-3 text-sm"
                title={`${formatCount(t.active)} active of ${formatCount(t.value)} registered`}
              >
                <span className="truncate">{AGENCY_TYPE_SHORT[t.code]}</span>
                <span className="relative h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden>
                  <span className="absolute inset-y-0 left-0 rounded-full bg-[#bfdbfe]" style={{ width: `${(t.value / maxType) * 100}%` }} />
                  <span className="absolute inset-y-0 left-0 rounded-full bg-[#0088FE]" style={{ width: `${(t.active / maxType) * 100}%` }} />
                </span>
                <span className="min-w-24 text-right tabular-nums">
                  <span className="font-semibold">{formatCount(t.active)}</span>
                  <span className="text-muted-foreground"> / {formatCount(t.value)}</span>
                </span>
              </li>
            ))}
          </ul>
          <Legend
            items={[
              { label: "Registered", color: "bg-[#bfdbfe]" },
              { label: "Active", color: "bg-[#0088FE]" },
            ]}
          />
        </SectionCard>

        <SectionCard
          icon={ClipboardCheck}
          title="Linked Report Compliance"
          description="03-E · Share of active agencies that filed on time"
        >
          <ul className="space-y-4">
            {s.reportCompliance.map((c) => (
              <li key={c.report} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span>{c.report}</span>
                  <span className="whitespace-nowrap tabular-nums">
                    <span className="font-semibold">{pct(c.onTime, 0)}</span>
                    <span className="text-xs text-muted-foreground"> · {pct(c.late, 0)} late</span>
                  </span>
                </div>
                <div className="flex h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden>
                  <span className="h-full bg-[#15803d]" style={{ width: `${c.onTime * 100}%` }} />
                  <span className="h-full bg-[#f97316]" style={{ width: `${c.late * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
          <Legend
            items={[
              { label: "On time", color: "bg-[#15803d]" },
              { label: "Late", color: "bg-[#f97316]" },
            ]}
          />
        </SectionCard>
      </div>

      {/* 03-A landing listing */}
      <SectionCard
        icon={FileText}
        title="Agencies with APP and Total Budget"
        description="03-A · Combined APP and APP-CSE view; each has its own deadline and submission manner"
        action={<StatusTabs view={view} counts={s.viewCounts} />}
        flush
      >
        <div className="flex flex-wrap gap-x-6 gap-y-1 px-4 pb-3 text-xs text-muted-foreground">
          {[SUBMISSION_RULES.app, SUBMISSION_RULES.appCse].map((rule) => (
            <p key={rule.name} className="flex items-center gap-1.5">
              <CalendarClock className="size-3.5" aria-hidden />
              <span className="font-medium text-foreground">{rule.name.match(/\((.+)\)/)?.[1]}</span> due{" "}
              {formatAwardDate(rule.deadline(fy))} · {rule.manner}
            </p>
          ))}
        </div>
        <AgencyTable data={agencyPage} />
        <p className="border-t px-4 py-2.5 text-xs text-muted-foreground">
          Agencies with an APP but no procurement are highlighted for follow-up. Blank APP amounts are withheld until
          corrected (BR-DA-016).
        </p>
      </SectionCard>

      {/* Footer */}
      <p className="px-1 text-xs text-gray-500">
        Data as of {formatAwardDate(asOfDate(fy))} · Source: Subscriber Registry, APP and APP-CSE modules, OCDS planning
        data · SAMPLE DATA, not official PhilGEPS or PS-DBM values.
      </p>
    </div>
  )
}

function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <ul className="mt-4 flex flex-wrap gap-4 text-xs text-muted-foreground">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-1.5">
          <span className={`size-2.5 rounded-sm ${i.color}`} aria-hidden />
          {i.label}
        </li>
      ))}
    </ul>
  )
}
