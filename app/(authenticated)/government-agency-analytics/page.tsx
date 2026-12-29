import { CalendarDays } from "lucide-react"
import Link from "next/link"

import {
  ConicPie,
  GroupedColumns,
  HBarChart,
  KpiCard,
  LegendRow,
  OD,
  Panel,
  peso,
  ValueColumns,
} from "@/components/analytics/od"
import { OdFilterBar } from "@/components/analytics/od-filter-bar"
import { change } from "@/components/analytics/ui"
import { formatAwardDate } from "@/components/ocds/format"
import { asOfDate } from "@/lib/analytics-mock"
import { AGENCY_TYPES, getAgencyPage, getAgencySummary, SUBMISSION_RULES } from "@/lib/government-agency-data"
import { cn } from "@/lib/utils"
import { AgencyTable } from "./_components/agency-table"
import { resolveAgencyQuery } from "./query"

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>

const PAGE_SIZE = 10
const fmt = (n: number) => n.toLocaleString("en-US")
const pct1 = (ratio: number) => `${(ratio * 100).toFixed(1)}%`
const pct0 = (ratio: number) => `${Math.round(ratio * 100)}%`

/** #E9EEF6 → navy on a square-root scale (region tiles). */
function tile(t: number) {
  const a = [0xe9, 0xee, 0xf6]
  const b = [0x1b, 0x35, 0x5b]
  const k = Math.sqrt(Math.max(0, Math.min(1, t)))
  return `#${a.map((x, i) => Math.round(x + (b[i] - x) * k).toString(16).padStart(2, "0")).join("")}`
}

export default async function GovernmentAgencyAnalytics({ searchParams }: { searchParams: SearchParams }) {
  const { fiscalYears, regions, filter, view, q, page } = await resolveAgencyQuery(await searchParams)
  const fy = filter.fiscalYear

  const [s, agencyPage] = await Promise.all([
    getAgencySummary(filter),
    getAgencyPage(filter, { view, q, page, pageSize: PAGE_SIZE }),
  ])

  const regionNames = Object.fromEntries(regions.map((r) => [r.code, r.name]))
  const regChange = s.registeredPriorYear ? change(s.registered, s.registeredPriorYear) : null
  const ordersRate = s.orders.actual / Math.max(1, s.orders.planned)
  const cent = s.buyers.centralized
  const dec = s.buyers.decentralized
  const agenciesTotal = cent.agencies + dec.agencies
  const budgetTotal = cent.budget + dec.budget
  const appDeadline = formatAwardDate(SUBMISSION_RULES.app.deadline(fy))
  const cseDeadline = formatAwardDate(SUBMISSION_RULES.appCse.deadline(fy))
  const regMax = Math.max(1, ...s.byRegion.map((r) => r.agencies))
  const firstYear = s.registrationsByYear[0]?.year
  const lastYear = s.registrationsByYear.at(-1)?.year.replace(" YTD", "")

  const app = s.submissions.app
  const cse = s.submissions.appCse
  const submissions = [
    {
      title: SUBMISSION_RULES.app.name,
      note: SUBMISSION_RULES.app.manner,
      deadline: appDeadline,
      rows: [
        { label: "Submitted on time", value: app.onTime, color: OD.green },
        { label: "Submitted late", value: app.late, color: OD.gold, labelColor: "#8A5A12" },
        { label: "Not submitted", value: app.missing, color: OD.crimson },
      ],
    },
    {
      title: SUBMISSION_RULES.appCse.name,
      note: SUBMISSION_RULES.appCse.manner,
      deadline: cseDeadline,
      rows: [
        { label: "Submitted on time", value: cse.onTime, color: OD.green },
        { label: "Submitted late", value: cse.late, color: OD.gold, labelColor: "#8A5A12" },
        { label: "Not submitted", value: cse.missing, color: OD.crimson },
        { label: "Not required (decentralized)", value: cse.notRequired, color: OD.grey, labelColor: OD.muted },
      ],
    },
  ]

  const complianceNotes: Record<string, string> = {
    APP: `${fmt(app.onTime)} of ${fmt(s.registered)} agencies · deadline ${appDeadline}`,
    "APP-CSE": `${fmt(cse.onTime)} of ${fmt(cent.agencies)} centralized agencies · deadline ${cseDeadline}`,
    "PMR – 1st semester": "Procurement Monitoring Report, January–June",
    "PMR – 2nd semester": "Procurement Monitoring Report, July–December",
  }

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
              clears: ["page"],
            },
            {
              param: "region",
              label: "Region",
              value: filter.region,
              allLabel: "All regions",
              width: "170px",
              options: regions,
              clears: ["page"],
            },
            {
              param: "type",
              label: "Agency type",
              value: filter.type,
              allLabel: "All agency types",
              width: "200px",
              options: AGENCY_TYPES,
              clears: ["page"],
            },
          ]}
        />
        <div className="flex min-w-0 flex-col gap-0.5">
          <h1 id="pg-h" className="m-0 text-[22px] leading-7.5 font-bold text-[#17233A]">
            Government Agency Analytics
          </h1>
          <p className="m-0 text-[13px] leading-5 text-[#667085]">
            Registered agencies, Annual Procurement Plans and budgets, centralized and decentralized buyers, and report
            compliance.
          </p>
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3">
          <KpiCard
            tone="blue"
            label="Registered Agencies"
            value={fmt(s.registered)}
            caption={
              regChange === null
                ? "No prior-year data"
                : `${regChange >= 0 ? "+" : "−"}${pct1(Math.abs(regChange))} vs last year`
            }
            captionColor={regChange === null ? OD.muted : regChange >= 0 ? OD.green : OD.crimson}
          />
          <KpiCard
            tone="green"
            label="Active Agencies"
            value={fmt(s.active)}
            caption={`${pct1(s.active / Math.max(1, s.registered))} procured this year`}
          />
          <KpiCard
            label="APP Submitted"
            value={fmt(s.appSubmitted)}
            caption={`${pct1(s.appSubmitted / Math.max(1, s.registered))} of registered agencies`}
          />
          <KpiCard
            tone="gold"
            label="Linked Reports Filed"
            value={fmt(s.linkedReports)}
            caption="APP-CSE and PMRs linked to an APP"
          />
          <KpiCard label="Total APP Budget" value={peso(s.totalBudget)} caption="All submitted APPs" />
        </div>
      </section>

      {/* Orders / buyers / no procurement */}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,330px),1fr))] items-stretch gap-5">
        <Panel
          id="po-h"
          title="Planned vs Actual Orders"
          subtitle="Common-use supply orders placed against the APP-CSE"
          bodyClassName="flex grow flex-col gap-4 p-5"
        >
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex flex-col">
              <span className="text-[32px] leading-9.5 font-bold tabular-nums">{pct1(ordersRate)}</span>
              <span className="text-[13px] text-[#667085]">of planned orders placed</span>
            </div>
            <div className="ml-auto flex flex-col gap-1 text-[13px]">
              <span className="flex items-center gap-2">
                <span className="box-border size-2.5 rounded-xs border border-[#A9BBD8] bg-[#D3DDEC]" aria-hidden />
                Planned <strong className="tabular-nums">{peso(s.orders.planned)}</strong>
              </span>
              <span className="flex items-center gap-2">
                <span className="size-2.5 rounded-xs bg-[#1B355B]" aria-hidden />
                Actual <strong className="tabular-nums">{peso(s.orders.actual)}</strong>
              </span>
            </div>
          </div>
          <GroupedColumns
            ariaLabel={s.orders.quarterly
              .map((q) => `${q.quarter}: planned ${peso(q.planned)}, actual ${q.actual === null ? "not yet" : peso(q.actual)}`)
              .join("; ")}
            height={180}
            axisWidth={44}
            barWidth={22}
            barGap={4}
            labelWidth={52}
            tickFormat={peso}
            valueFormat={peso}
            series={[
              { label: "Planned", color: "#D3DDEC", border: "#A9BBD8" },
              { label: "Actual", color: OD.navy },
            ]}
            data={s.orders.quarterly.map((q, i, all) => {
              // The last quarter with orders is still in progress in a partial year.
              const current = q.actual !== null && all[i + 1]?.actual === null
              return { label: current ? `${q.quarter} (to date)` : q.quarter, values: [q.planned, q.actual] }
            })}
          />
        </Panel>

        <Panel
          id="cd-h"
          title="Centralized vs Decentralized"
          subtitle="Centralized agencies buy common-use supplies through PS-DBM"
          bodyClassName="flex grow flex-col gap-3.5 px-5 pt-4 pb-5"
        >
          <div className="flex items-start gap-4">
            {[
              {
                title: "Agencies",
                a: cent.agencies,
                b: dec.agencies,
                total: agenciesTotal,
                show: fmt,
              },
              { title: "APP budget", a: cent.budget, b: dec.budget, total: budgetTotal, show: peso },
            ].map((g, i) => (
              <div key={g.title} className="contents">
                {i > 0 && <div aria-hidden className="w-px self-stretch bg-[#E7EAF0]" />}
                <div className="flex min-w-0 flex-1 flex-col items-center gap-2">
                  <h3 className="m-0 self-stretch text-sm font-semibold">{g.title}</h3>
                  <ConicPie
                    size={100}
                    width={144}
                    height={128}
                    labelRadius={66}
                    ariaLabel={`${g.title}: centralized ${g.show(g.a)} (${pct1(g.a / Math.max(1, g.total))}), decentralized ${g.show(g.b)} (${pct1(g.b / Math.max(1, g.total))})`}
                    slices={[
                      { value: g.a, color: OD.navy, label: pct0(g.a / Math.max(1, g.total)) },
                      { value: g.b, color: OD.gold, label: pct0(g.b / Math.max(1, g.total)), labelColor: "#8A5A12" },
                    ]}
                  />
                  <div className="flex flex-col gap-1 self-stretch">
                    {[
                      { label: "Centralized", v: g.a, color: OD.navy },
                      { label: "Decentralized", v: g.b, color: OD.gold },
                    ].map((r) => (
                      <div key={r.label} className="flex items-center gap-1.5 text-xs">
                        <span className="size-2 flex-none rounded-full" style={{ background: r.color }} aria-hidden />
                        <span className="grow text-[#475467]">{r.label}</span>
                        <strong className="tabular-nums">{g.show(r.v)}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <p className="m-0 border-t border-[#E7EAF0] pt-2.5 text-xs leading-4.5 text-[#667085]">
            Centralized agencies order common-use supplies through PS-DBM (Procurement Service – Department of Budget
            and Management); decentralized agencies procure on their own.
          </p>
        </Panel>

        <Panel
          id="np-h"
          title="APP but No Procurement"
          subtitle={`${fmt(s.idle.count)} agencies submitted an APP but have not procured`}
          bodyClassName="flex grow flex-col"
          action={
            s.idle.count > 0 && (
              <Link
                href="?view=idle#agencies"
                scroll={false}
                className="text-[13px] font-semibold whitespace-nowrap text-[#1B355B] underline underline-offset-3"
              >
                View all
              </Link>
            )
          }
        >
          <ol className="m-0 list-none px-5 pt-1 pb-2">
            {s.idle.top.map((a, i) => (
              <li key={a.id} className="flex items-center gap-3 border-b border-[#F0F2F5] py-3 text-sm">
                <span className="flex size-7 flex-none items-center justify-center rounded-full bg-[#FFF6E5] text-xs font-bold text-[#6B4A00]">
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1 font-semibold text-[#1B355B]">{a.name}</span>
                <strong className="tabular-nums">{peso(a.budget)}</strong>
              </li>
            ))}
            {!s.idle.top.length && (
              <li className="py-6 text-center text-sm text-[#667085]">Every agency with an APP has procured.</li>
            )}
          </ol>
          <p className="m-0 mt-auto px-5 pb-4 text-xs leading-4.5 text-[#667085]">
            Ranked by APP budget. No bid notice or order has been posted against these plans this year.
          </p>
        </Panel>
      </div>

      {/* Submissions */}
      <section aria-labelledby="sub-h" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="sub-h" className="m-0 text-[17px] leading-6 font-semibold">
            APP and APP-CSE Submissions
          </h2>
          <span className="text-[13px] text-[#667085]">
            FY {fy} · {fmt(s.registered)} registered agencies
          </span>
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,440px),1fr))] gap-5">
          {submissions.map((sub) => {
            const total = sub.rows.reduce((a, r) => a + r.value, 0)
            return (
              <div key={sub.title} className="flex flex-col gap-3.5 rounded-[10px] border border-[#D7DCE3] bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex flex-col gap-0.5">
                    <h3 className="m-0 text-[15px] font-semibold">{sub.title}</h3>
                    <span className="text-[13px] text-[#667085]">{sub.note}</span>
                  </div>
                  <span className="inline-flex h-6.5 items-center gap-1.5 rounded-md border border-[#E7EAF0] bg-[#F8F9FB] px-2.5 text-xs font-semibold text-[#344054]">
                    <CalendarDays className="size-3.5" aria-hidden />
                    Deadline {sub.deadline}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-5">
                  <ConicPie
                    size={140}
                    width={210}
                    height={190}
                    labelRadius={92}
                    ariaLabel={sub.rows.map((r) => `${r.label} ${fmt(r.value)} (${pct1(r.value / Math.max(1, total))})`).join(", ")}
                    slices={sub.rows.map((r) => ({
                      value: r.value,
                      color: r.color,
                      label: pct0(r.value / Math.max(1, total)),
                      labelColor: r.labelColor,
                    }))}
                  />
                  <div className="flex flex-[1_1_220px] flex-col gap-2">
                    {sub.rows.map((r) => (
                      <LegendRow key={r.label} color={r.color} label={r.label} value={r.value} total={total} />
                    ))}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Agencies table */}
      <section id="agencies" aria-labelledby="tb-h" className="flex scroll-mt-6 flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="tb-h" className="m-0 text-[17px] leading-6 font-semibold">
            Agencies, APPs and Budgets
          </h2>
          <span className="text-[13px] text-[#667085]">Search an agency or pick a view</span>
        </div>
        <AgencyTable
          key={`${fy}-${filter.region}-${filter.type}`}
          data={agencyPage}
          view={view}
          counts={s.viewCounts}
          q={q}
          regionNames={regionNames}
        />
      </section>

      {/* Registrations + types */}
      <div className="flex flex-wrap items-stretch gap-5">
        <Panel
          id="ry-h"
          title="Agency Registrations by Year"
          subtitle={`New agencies registered each year, ${firstYear}–${lastYear}`}
          className="flex-[999_1_560px]"
          bodyClassName="px-5 pt-6 pb-5"
        >
          <ValueColumns
            ariaLabel={`New agency registrations per year: ${s.registrationsByYear.map((y) => `${y.year} ${y.agencies}`).join(", ")}`}
            data={s.registrationsByYear.map((y) => ({
              label: y.year,
              value: y.agencies,
              muted: y.year.endsWith("YTD"),
            }))}
          />
        </Panel>

        <Panel
          id="ty-h"
          title="Agencies by Type"
          subtitle={`${fmt(s.registered)} registered agencies`}
          className="flex-[1_1_440px]"
          bodyClassName="px-6 pt-5 pb-4"
        >
          <HBarChart
            rows={s.byType.map((t) => ({ label: t.label, value: t.value }))}
            barHeight={22}
            rowHeight={36}
            labelColumn="minmax(130px, 170px)"
          />
        </Panel>
      </div>

      {/* Regions + compliance */}
      <div className="flex flex-wrap items-stretch gap-5">
        <Panel
          id="rg-h"
          title="Agencies by Region"
          subtitle="Registered agencies in each region · darker tiles have more agencies"
          className="flex-[999_1_560px]"
          bodyClassName="grid grid-cols-[repeat(auto-fill,minmax(118px,1fr))] content-start gap-2 px-5 pt-4 pb-5"
        >
          {s.byRegion.map((r) => {
            const t = Math.sqrt(r.agencies / regMax)
            const on = r.code === filter.region
            const qs = new URLSearchParams()
            if (fy !== fiscalYears[0]) qs.set("fy", String(fy))
            if (filter.type) qs.set("type", filter.type)
            if (!on) qs.set("region", r.code)
            return (
              <Link
                key={r.code}
                href={`?${qs}`}
                scroll={false}
                title={`${regionNames[r.code] ?? r.code}: ${fmt(r.agencies)} agencies${on ? " (selected; click to clear)" : ""}`}
                className={cn(
                  "box-border flex flex-col gap-0.5 rounded-md px-2.5 py-2 no-underline hover:opacity-90",
                  on && "ring-2 ring-[#DE9E36] ring-offset-1"
                )}
                style={{ background: tile(r.agencies / regMax), color: t > 0.55 ? "#FFFFFF" : "#17233A" }}
              >
                <span className="text-xs font-semibold">{regionNames[r.code] ?? r.code}</span>
                <span className="text-[17px] leading-5.5 font-bold tabular-nums">{fmt(r.agencies)}</span>
              </Link>
            )
          })}
        </Panel>

        <Panel
          id="rc-h"
          title="Report Compliance"
          subtitle="Share of required agencies that filed on time"
          className="flex-[1_1_440px]"
          bodyClassName="flex grow flex-col gap-4.5 p-5"
        >
          {s.compliance.map((c) => {
            const due = c.rate !== null
            const color = !due ? "#D7DCE3" : c.rate! >= 0.7 ? OD.green : OD.gold
            return (
              <div key={c.report} className="flex flex-col gap-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-medium">{c.report}</span>
                  {due ? (
                    <span className="text-lg font-bold text-[#17233A] tabular-nums">{pct1(c.rate!)}</span>
                  ) : (
                    <span className="inline-flex h-6 items-center rounded bg-[#F2F4F7] px-2 text-xs font-semibold text-[#475467]">
                      Not yet due
                    </span>
                  )}
                </div>
                <div className="h-2 rounded-full bg-[#F0F2F5]">
                  <div className="h-2 rounded-full" style={{ width: `${due ? c.rate! * 100 : 0}%`, background: color }} />
                </div>
                <span className="text-xs text-[#667085]">{complianceNotes[c.report]}</span>
              </div>
            )
          })}
          <p className="m-0 mt-auto text-xs leading-4.5 text-[#667085]">
            APP-CSE compliance counts centralized agencies only; decentralized agencies are not required to file one.
          </p>
        </Panel>
      </div>

      <p className="m-0 text-xs text-[#667085]">
        Source: PhilGEPS agency registry, APP and APP-CSE submissions, PMRs · Data as of {formatAwardDate(asOfDate(fy))}
      </p>
    </div>
  )
}
