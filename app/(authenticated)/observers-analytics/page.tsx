import {
  ConicPie,
  KpiCard,
  LegendKey,
  LegendKeys,
  OD,
  Panel,
  peso,
  StackedMonthly,
} from "@/components/analytics/od"
import { OdFilterBar } from "@/components/analytics/od-filter-bar"
import { formatAwardDate } from "@/components/ocds/format"
import { asOfDate } from "@/lib/analytics-mock"
import { getFiscalYears, resolveFiscalYear } from "@/lib/ocds-fiscal-years"
import { getProcurementModes } from "@/lib/ocds-procurement-modes"
import { getRegions } from "@/lib/ocds-regions"
import {
  COMPLETENESS_FLOOR,
  COMPLIANCE_WEIGHTS,
  FLAG_STATUSES,
  getAwardConcentration,
  getCompliance,
  getFlagSummary,
  getPriceDisparity,
  IMPACT,
  LIKELIHOOD,
  parseObserversFilter,
  severityOf,
} from "@/lib/observers-data"
import { cn } from "@/lib/utils"
import { FlagCasesTable } from "./_components/flag-cases-table"
import { FlagsTracked, type TrackedFlag } from "./_components/flags-tracked"
import { NonCompliantTable } from "./_components/non-compliant-table"
import { SEVERITY, SEVERITY_ORDER, ToConfirm } from "./_components/severity"

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>

const fmt = (n: number) => n.toLocaleString("en-US")
const pct1 = (ratio: number) => `${(ratio * 100).toFixed(1)}%`
const pct0 = (ratio: number) => `${Math.round(ratio * 100)}%`
const php = (n: number) => `₱${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)

/** Matrix zones by likelihood + impact score: [background, text]. */
const ZONES: [string, string][] = [
  ["#E8F3EE", "#236148"],
  ["#FFF6E5", "#6B4A00"],
  ["#F6D3DC", "#7A0026"],
  ["#9E0031", "#FFFFFF"],
]
const zoneOf = (score: number) => (score <= 1 ? 0 : score <= 3 ? 1 : score <= 4 ? 2 : 3)

/** Geographic risk ramp: #FDF0F2 → #E7A6B5 → #C2456A → #9E0031. */
function riskColor(t: number) {
  const stops = [
    [253, 240, 242],
    [231, 166, 181],
    [194, 69, 106],
    [158, 0, 49],
  ]
  const x = Math.max(0, Math.min(1, t)) * 3
  const seg = Math.min(2, Math.floor(x))
  const k = x - seg
  const [a, b] = [stops[seg], stops[seg + 1]]
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(", ")})`
}

export default async function ObserversAnalytics({ searchParams }: { searchParams: SearchParams }) {
  const [params, fiscalYears, regions, modes] = await Promise.all([
    searchParams,
    getFiscalYears(),
    getRegions(),
    getProcurementModes(),
  ])
  const fy = resolveFiscalYear(params.fy, fiscalYears)
  const filter = parseObserversFilter(params, fy, regions.map((r) => r.code), modes)

  const [summary, prices, compliance, concentration] = await Promise.all([
    getFlagSummary(filter),
    getPriceDisparity(filter),
    getCompliance(filter),
    getAwardConcentration(filter),
  ])

  const regionNames = Object.fromEntries(regions.map((r) => [r.code, r.name]))
  const modeNames = Object.fromEntries(modes.map((m) => [m.code, m.name]))

  // Flag selected from Red Flags Tracked (?flag=) narrows only the cases table.
  const flagParam = first(params.flag)
  const selectedDef = summary.defs.find((d) => d.code === flagParam) ?? null
  const cases = selectedDef ? summary.cases.filter((c) => c.flag === selectedDef.code) : summary.cases

  const tracked: TrackedFlag[] = summary.defs.map((d) => ({
    code: d.code,
    name: d.name,
    group: d.group,
    threshold: d.threshold.replace(/\s*\(to confirm\)$/, ""),
    basis: d.basis,
    toConfirm: /\(to confirm\)$/.test(d.threshold),
    severity: severityOf(d.likelihood, d.impact),
    count: d.count,
    ocdsHref: d.href?.(fy),
  }))

  // Geographic risk: national rate = all flagged cases over all tenders.
  const tenders = summary.byRegion.reduce((a, r) => a + (r.per100 ? (r.cases / r.per100) * 100 : 0), 0)
  const national = (summary.byRegion.reduce((a, r) => a + r.cases, 0) / Math.max(1, tenders)) * 100
  const perMax = Math.max(0.1, ...summary.byRegion.map((r) => r.per100))
  const perMin = Math.min(...summary.byRegion.map((r) => r.per100))
  const lo = Math.max(0, perMin - 2)

  const avg = compliance.averages
  const pmr1 = compliance.pmr[0]
  const pmr2 = compliance.pmr[1]
  const pmr1Total = pmr1.onTime + pmr1.late + pmr1.missing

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
            { param: "region", label: "Region", value: filter.region, allLabel: "All regions", width: "170px", options: regions },
            { param: "mode", label: "Procurement mode", value: filter.mode, allLabel: "All modes", width: "170px", options: modes },
            {
              param: "status",
              label: "Case status",
              value: filter.status,
              allLabel: "All statuses",
              width: "170px",
              options: FLAG_STATUSES,
            },
          ]}
        />
        <div className="flex min-w-0 flex-col gap-0.5">
          <h1 id="pg-h" className="m-0 text-[22px] leading-7.5 font-bold text-[#17233A]">
            Observers Analytics
          </h1>
          <p className="m-0 text-[13px] leading-5 text-[#667085]">
            Procurement red flags, risk severity, cross-agency price gaps and agency compliance.
          </p>
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3">
          <KpiCard
            tone="blue"
            label="Flagged Cases"
            value={fmt(summary.total)}
            caption={`${summary.defs.length} red-flag checks`}
          />
          <KpiCard
            tone="red"
            label="High-Risk Cases"
            value={fmt(summary.highRisk)}
            caption={`${pct1(summary.highRisk / Math.max(1, summary.total))} rated high or critical`}
            captionColor={OD.crimson}
          />
          <KpiCard
            tone="gold"
            label="Under Investigation"
            value={fmt(summary.investigating)}
            caption="Referred after verification"
          />
          <KpiCard label="Agencies Flagged" value={fmt(summary.agencies)} caption="With at least one case" />
          <KpiCard label="Value of Flagged Procurements" value={peso(summary.value)} caption="Total ABC of flagged cases" />
        </div>
      </section>

      {/* Matrix + flags tracked */}
      <div className="flex flex-wrap items-stretch gap-5">
        <Panel
          id="mx-h"
          title="Risk Severity Matrix"
          subtitle="Flagged cases by likelihood and impact"
          className="flex-[1_1_420px]"
          bodyClassName="flex flex-col gap-3 p-5"
        >
          <div className="flex gap-2.5">
            <div className="flex w-4.5 items-center justify-center">
              <span className="-rotate-90 text-xs font-semibold whitespace-nowrap text-[#667085]">Impact →</span>
            </div>
            <div
              role="table"
              aria-label="Flagged cases by impact (rows) and likelihood (columns)"
              className="grid grow grid-cols-[72px_repeat(4,minmax(0,1fr))_56px] gap-1 text-sm"
            >
              <span aria-hidden />
              {[...LIKELIHOOD, "Total"].map((h) => (
                <span key={h} role="columnheader" className="text-center text-xs font-semibold text-[#475467]">
                  {h}
                </span>
              ))}
              {summary.matrix.map((row, ri) => (
                <div key={IMPACT[ri]} role="row" className="contents">
                  <span role="rowheader" className="flex items-center text-xs font-semibold text-[#475467]">
                    {IMPACT[ri]}
                  </span>
                  {row.map((n, li) => {
                    const [bg, fg] = ZONES[zoneOf(3 - ri + li)]
                    return (
                      <span
                        key={li}
                        role="cell"
                        title={`Impact ${IMPACT[ri]}, likelihood ${LIKELIHOOD[li]}: ${fmt(n)} cases`}
                        className="flex h-13 items-center justify-center rounded-md text-base font-bold tabular-nums"
                        style={{ background: bg, color: fg }}
                      >
                        {fmt(n)}
                      </span>
                    )
                  })}
                  <span
                    role="cell"
                    className="box-border flex h-13 items-center justify-center rounded-md border border-[#E7EAF0] bg-[#F8F9FB] text-base font-bold text-[#17233A] tabular-nums"
                  >
                    {fmt(row.reduce((a, b) => a + b, 0))}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap justify-between gap-3 pl-7">
            <span className="text-xs font-semibold text-[#667085]">Likelihood →</span>
            <div className="flex flex-wrap gap-3 text-xs text-[#475467]">
              {[
                ["Low", "#E8F3EE", "#B9DCCB"],
                ["Moderate", "#FFF6E5", "#F0D29A"],
                ["High", "#F6D3DC", "#E7A6B5"],
                ["Severe", "#9E0031", "#9E0031"],
              ].map(([label, bg, border]) => (
                <span key={label} className="inline-flex items-center gap-1.5">
                  <span
                    className="box-border size-3 rounded-[3px] border"
                    style={{ background: bg, borderColor: border }}
                    aria-hidden
                  />
                  {label}
                </span>
              ))}
            </div>
          </div>
        </Panel>

        <FlagsTracked flags={tracked} selected={selectedDef?.code ?? null} />
      </div>

      {/* Monthly + geography */}
      <div className="flex flex-wrap items-stretch gap-5">
        <Panel
          id="mo-h"
          title="Red Flags per Month"
          subtitle="New cases detected, by severity"
          className="flex-[2_1_560px]"
          bodyClassName="px-5 pt-6 pb-5"
          action={
            <LegendKeys>
              {SEVERITY_ORDER.map((s) => (
                <LegendKey key={s} label={SEVERITY[s].label} color={SEVERITY[s].bar} />
              ))}
            </LegendKeys>
          }
        >
          <StackedMonthly
            ariaLabel={`New flagged cases per month by severity, FY ${fy}`}
            height={220}
            barWidth={28}
            showTotals
            series={SEVERITY_ORDER.map((s) => ({ label: SEVERITY[s].label, color: SEVERITY[s].bar }))}
            data={summary.trend.map((m) => ({ label: m.month, values: SEVERITY_ORDER.map((s) => m[s]) }))}
          />
        </Panel>

        <Panel
          id="geo-h"
          title="Geographic Risk"
          subtitle="Flagged cases per 100 tenders by region · follows the Region filter"
          className="flex-[1_1_340px]"
          bodyClassName="flex flex-col gap-3.5 px-5 pt-4 pb-5"
          action={
            <span
              className={cn(
                "inline-flex h-6.5 items-center rounded-full px-2.5 text-xs font-semibold",
                filter.region ? "bg-[#1B355B] text-white" : "bg-[#E9EEF6] text-[#1B355B]"
              )}
            >
              Showing: {filter.region ? (regionNames[filter.region] ?? filter.region) : "All regions"}
            </span>
          }
        >
          <div className="grid grid-cols-[repeat(auto-fill,minmax(92px,1fr))] gap-1.5">
            {summary.byRegion.map((r) => {
              const t = (r.per100 - lo) / Math.max(0.1, perMax - lo)
              const on = r.code === filter.region
              return (
                <div
                  key={r.code}
                  title={`${regionNames[r.code] ?? r.code}: ${fmt(r.cases)} flagged cases · ${r.per100.toFixed(1)} per 100 tenders`}
                  aria-current={on ? "true" : undefined}
                  className="box-border flex flex-col gap-0.5 rounded-md px-2.5 py-2"
                  style={{
                    background: riskColor(t),
                    color: t > 0.45 ? "#FFFFFF" : "#17233A",
                    boxShadow: on ? "0 0 0 2px #FFFFFF, 0 0 0 4px #1B355B" : undefined,
                    opacity: filter.region && !on ? 0.45 : 1,
                  }}
                >
                  <span className="text-xs leading-4 font-semibold">{regionNames[r.code] ?? r.code}</span>
                  <span className="text-lg leading-5.5 font-bold tabular-nums">{r.per100.toFixed(1)}</span>
                </div>
              )
            })}
          </div>
          <div className="flex items-center gap-2 text-xs text-[#667085]">
            <span>Lower</span>
            <span
              aria-hidden
              className="h-2 flex-[0_0_120px] rounded-full bg-[linear-gradient(to_right,#FDF0F2,#E7A6B5,#C2456A,#9E0031)]"
            />
            <span>Higher</span>
            <span className="ml-auto">National rate {national.toFixed(1)}</span>
          </div>
          <p className="m-0 text-xs leading-4.5 text-[#667085]">
            Flagged cases per 100 tenders. Hover a tile for its case count; the selected region is outlined.
          </p>
        </Panel>
      </div>

      {/* Flagged cases */}
      <section id="cases" aria-labelledby="cs-h" className="flex scroll-mt-6 flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="cs-h" className="m-0 text-[17px] leading-6 font-semibold">
            Flagged Cases
          </h2>
          <span className="text-[13px] text-[#667085]">Every case links to its source notice or OCDS red-flag list</span>
        </div>
        <FlagCasesTable
          key={`${fy}-${filter.region}-${filter.mode}-${filter.status}-${selectedDef?.code}`}
          cases={cases.map(({ id, flag, title, agency, region, mode, amount, detectedOn, severity, status, source }) => ({
            id,
            flag,
            title,
            agency,
            region,
            mode,
            amount,
            detectedOn,
            severity,
            status,
            source,
          }))}
          status={filter.status}
          statusCounts={summary.statusCounts}
          flag={selectedDef ? { code: selectedDef.code, name: selectedDef.name } : null}
          regionNames={regionNames}
          modeNames={modeNames}
        />
      </section>

      {/* Price disparity + concentration */}
      <div className="flex flex-wrap items-stretch gap-5">
        <Panel
          id="pd-h"
          title="Cross-Agency Price Disparity"
          subtitle="Unit prices paid by different agencies for identical items"
          className="flex-[999_1_640px]"
          bodyClassName="flex grow flex-col"
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-160 border-collapse text-sm">
              <thead>
                <tr className="text-left">
                  {["Item", "Median", "Range", "Highest vs Median"].map((h, i) => (
                    <th
                      key={h}
                      scope="col"
                      className={cn(
                        "border-b border-[#E7EAF0] px-4 py-3 text-xs font-semibold text-[#475467]",
                        i === 0 && "pl-5",
                        i === 3 && "pr-5"
                      )}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {prices.map((p) => {
                  const flagged = p.disparity > 0.5
                  return (
                    <tr key={p.item} className="hover:bg-[#F8F9FB]">
                      <td className="border-b border-[#F0F2F5] py-2.5 pr-4 pl-5">
                        <span className="block font-semibold text-[#17233A]">{p.item}</span>
                        <span className="block text-xs text-[#667085]">
                          per {p.unit} · {fmt(p.agencies)} agencies · highest: {p.highest[0]?.agency ?? "—"}
                        </span>
                      </td>
                      <td className="border-b border-[#F0F2F5] px-4 py-2.5 font-semibold whitespace-nowrap tabular-nums">
                        {php(p.median)}
                      </td>
                      <td
                        className="border-b border-[#F0F2F5] px-4 py-2.5 whitespace-nowrap text-[#344054] tabular-nums"
                        aria-label={`Lowest ${php(p.min)}, median ${php(p.median)}, highest ${php(p.max)}`}
                      >
                        {php(p.min)} – {php(p.max)}
                      </td>
                      <td className="border-b border-[#F0F2F5] py-2.5 pr-5 pl-4">
                        <span
                          className={cn(
                            "box-border inline-flex h-6 min-w-16 items-center justify-center rounded px-2 text-[13px] font-bold tabular-nums",
                            flagged ? "bg-[#FBEAEE] text-[#9E0031]" : "bg-[#F2F4F7] text-[#344054]"
                          )}
                        >
                          +{Math.round(p.disparity * 100)}%
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <p className="m-0 mt-auto px-5 pt-3 pb-4 text-xs leading-4.5 text-[#667085]">
            Range shows the lowest and highest unit price paid. Prices more than 50% above the median raise flag PD.
          </p>
        </Panel>

        <Panel
          id="ac-h"
          title="Award Concentration"
          subtitle="Agencies where one supplier won most of the contract value"
          className="flex-[1_1_360px]"
          bodyClassName="flex grow flex-col"
        >
          <div className="px-5 pt-4">
            <div className="flex items-center gap-3 rounded-lg border border-[#F0D29A] bg-[#FFF6E5] px-3.5 py-3">
              <span className="text-2xl leading-7.5 font-bold text-[#17233A] tabular-nums">
                {pct1(concentration.concentratedShare)}
              </span>
              <span className="text-[13px] leading-4.5 text-[#6B4A00]">
                of agencies gave over half their contract value to one supplier
              </span>
            </div>
          </div>
          <ol className="m-0 list-none px-5 pt-1 pb-3">
            {concentration.top.map((a, i) => (
              <li key={a.agency} className="flex items-center gap-3 border-b border-[#F0F2F5] py-3 text-sm last:border-b-0">
                <span className="flex size-7 flex-none items-center justify-center rounded-full bg-[#F2F4F7] text-xs font-bold text-[#475467]">
                  {i + 1}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="font-semibold text-[#1B355B]">{a.agency}</span>
                  <span className="text-xs text-[#667085]">
                    {a.supplier} · {fmt(a.contracts)} contracts
                  </span>
                </span>
                <strong className="text-[#9E0031] tabular-nums">{pct1(a.share)}</strong>
              </li>
            ))}
          </ol>
        </Panel>
      </div>

      {/* Compliance monitor */}
      <section aria-labelledby="cm-h" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="cm-h" className="m-0 text-[17px] leading-6 font-semibold">
            Agency Compliance Monitor
          </h2>
          <span className="text-[13px] text-[#667085]">{fmt(compliance.agencies)} active agencies</span>
        </div>

        <div className="flex flex-col gap-4 rounded-[10px] border border-[#D7DCE3] bg-white p-5">
          <div className="flex flex-wrap items-center gap-2 text-[13px] text-[#475467]">
            <strong className="font-semibold text-[#17233A]">Composite score</strong> = timeliness{" "}
            {pct0(COMPLIANCE_WEIGHTS.timeliness)} + completeness {pct0(COMPLIANCE_WEIGHTS.completeness)} + accuracy{" "}
            {pct0(COMPLIANCE_WEIGHTS.accuracy)}
            <ToConfirm>Criteria to be defined</ToConfirm>
          </div>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3">
            {[
              { name: "Composite score", v: avg.composite, main: true },
              { name: "Timeliness", v: avg.timeliness },
              { name: "Completeness", v: avg.completeness },
              { name: "Accuracy", v: avg.accuracy },
            ].map((s) => (
              <div
                key={s.name}
                className={cn(
                  "flex flex-col gap-2 rounded-lg border px-4 py-3.5",
                  s.main ? "border-[#1B355B] bg-[#F4F7FB]" : "border-[#E7EAF0] bg-white"
                )}
              >
                <span className="text-[13px] font-semibold text-[#667085]">{s.name}</span>
                <span className="text-[28px] leading-8.5 font-bold tabular-nums">{pct0(s.v)}</span>
                <div className="h-1.5 rounded-full bg-[#F0F2F5]">
                  <div
                    className="h-1.5 rounded-full"
                    style={{ width: `${s.v * 100}%`, background: s.main ? OD.navy : "#4A6898" }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-stretch gap-5">
          <Panel
            id="pmr-h"
            title="PMR Submissions"
            subtitle={`Procurement Monitoring Reports, FY ${fy}`}
            className="flex-[1_1_380px]"
            bodyClassName="flex flex-col gap-3.5 p-5"
          >
            <h3 className="m-0 text-[15px] font-semibold">{pmr1.semester}</h3>
            {pmr1.notDue ? (
              <p className="m-0 text-[13px] text-[#475467]">Not yet due for FY {fy}</p>
            ) : (
              <div className="flex items-center gap-4">
                <ConicPie
                  size={120}
                  width={170}
                  height={160}
                  labelRadius={76}
                  ariaLabel={`1st semester PMRs: on time ${fmt(pmr1.onTime)}, late ${fmt(pmr1.late)}, not submitted ${fmt(pmr1.missing)}`}
                  slices={[
                    { value: pmr1.onTime, color: OD.green, label: pct0(pmr1.onTime / Math.max(1, pmr1Total)) },
                    {
                      value: pmr1.late,
                      color: OD.gold,
                      label: pct0(pmr1.late / Math.max(1, pmr1Total)),
                      labelColor: "#8A5A12",
                    },
                    { value: pmr1.missing, color: OD.crimson, label: pct0(pmr1.missing / Math.max(1, pmr1Total)) },
                  ]}
                />
                <div className="flex min-w-0 flex-1 flex-col">
                  {[
                    { label: "On time", v: pmr1.onTime, color: OD.green },
                    { label: "Late", v: pmr1.late, color: OD.gold },
                    { label: "Not submitted", v: pmr1.missing, color: OD.crimson },
                  ].map((r) => (
                    <div
                      key={r.label}
                      className="flex items-center gap-2 border-b border-[#F0F2F5] py-2 text-sm last:border-b-0"
                    >
                      <span className="size-2 flex-none rounded-full" style={{ background: r.color }} aria-hidden />
                      <span className="grow whitespace-nowrap">{r.label}</span>
                      <strong className="tabular-nums">{fmt(r.v)}</strong>
                      <span className="w-12 text-right text-[13px] text-[#667085] tabular-nums">
                        {pct1(r.v / Math.max(1, pmr1Total))}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="flex items-center justify-between gap-3 rounded-lg border border-[#E4E7EC] bg-[#F2F4F7] px-3.5 py-3">
              <span className="text-sm font-semibold">{pmr2.semester}</span>
              <span className="text-[13px] text-[#475467]">
                {pmr2.notDue
                  ? `Not yet due for FY ${fy}`
                  : `${fmt(pmr2.onTime)} on time · ${fmt(pmr2.late)} late · ${fmt(pmr2.missing)} not submitted`}
              </span>
            </div>
          </Panel>

          <Panel
            id="aw-h"
            title="Awards Within 60 Calendar Days"
            subtitle={`${pct1(compliance.awardsWithin60)} of awards made within 60 days of bid opening`}
            className="flex-[2_1_560px]"
            bodyClassName="px-5 pt-6 pb-5"
            action={
              <LegendKeys>
                <LegendKey label="Within 60 days" color={OD.green} />
                <LegendKey label="Over 60 days" color={OD.gold} />
              </LegendKeys>
            }
          >
            <StackedMonthly
              ariaLabel={`Awards per month within and over 60 days of bid opening, FY ${fy}`}
              series={[
                { label: "Over 60 days", color: OD.gold },
                { label: "Within 60 days", color: OD.green },
              ]}
              data={compliance.awards.map((m) => ({ label: m.month, values: [m.over, m.within] }))}
            />
          </Panel>
        </div>

        <NonCompliantTable
          key={`${fy}-${filter.region}-${filter.mode}`}
          agencies={compliance.nonCompliant}
          floor={COMPLETENESS_FLOOR}
          regionNames={regionNames}
        />
      </section>

      <p className="m-0 text-xs text-[#667085]">
        Source: PhilGEPS notices and awards, OCDS Data Store red-flag lists, PMRs · Data as of{" "}
        {formatAwardDate(asOfDate(fy))}
      </p>
    </div>
  )
}
