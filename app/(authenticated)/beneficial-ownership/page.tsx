import { Link2 } from "lucide-react"

import { KpiCard, OD, Panel } from "@/components/analytics/od"
import { OdFilterBar } from "@/components/analytics/od-filter-bar"
import { formatAwardDate } from "@/components/ocds/format"
import { asOfDate } from "@/lib/analytics-mock"
import {
  BO_SOURCES,
  getBoEntities,
  getBoSummary,
  parseBoFilter,
  RELATIONSHIP_LABEL,
  reviewSuppliers,
} from "@/lib/beneficial-ownership-data"
import { getFiscalYears, resolveFiscalYear } from "@/lib/ocds-fiscal-years"
import { getRegions } from "@/lib/ocds-regions"
import { type CoiRow, CoiTable } from "./_components/coi-table"
import { EntityMap, type MapSupplier } from "./_components/entity-map"
import { ShellList } from "./_components/shell-list"

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>

const fmt = (n: number) => n.toLocaleString("en-US")
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)
const sourceName = Object.fromEntries(BO_SOURCES.map((s) => [s.code, s.name]))
const STATUS_ORDER = { review: 0, referred: 1, cleared: 2 } as const

export default async function BeneficialOwnership({ searchParams }: { searchParams: SearchParams }) {
  const [params, fiscalYears, regions] = await Promise.all([searchParams, getFiscalYears(), getRegions()])
  const fiscalYear = resolveFiscalYear(params.fy, fiscalYears)
  const filter = parseBoFilter(
    params,
    fiscalYear,
    regions.map((r) => r.code)
  )
  const [s, entities] = await Promise.all([getBoSummary(filter), getBoEntities(filter)])
  const fy = filter.fiscalYear

  // Suppliers in review order (officials and other signals first).
  const ordered = reviewSuppliers(entities)
  const supplierParam = first(params.supplier)
  const supplierId = ordered.some((e) => e.id === supplierParam) ? supplierParam : undefined

  const mapSuppliers: MapSupplier[] = ordered.map((e) => ({
    id: e.id,
    name: e.name,
    form: e.form,
    verified: e.verified,
    sources: e.sources.map((c) => sourceName[c]).join(", "),
    owners: e.owners.map((o) => ({ id: o.id, initials: o.initials, role: o.role })),
    linked: [
      ...new Map(
        e.owners.flatMap((o) =>
          o.otherCompanies.map((c) => [c.name, { name: c.name, ownerId: o.id, blacklisted: !!c.blacklisted }] as const)
        )
      ).values(),
    ],
    officials: e.coi
      .filter((m) => m.relationship !== "Same name")
      .map((m) => ({
        initials: m.official.initials,
        detail: `${m.official.position} · ${RELATIONSHIP_LABEL[m.relationship].toLowerCase()}`,
        ownerId: m.owner.id,
      })),
  }))

  const coiRows: CoiRow[] = entities
    .filter((e) => !supplierId || e.id === supplierId)
    .flatMap((e) =>
      e.coi.map((m) => ({
        key: `${e.id}-${m.official.id}`,
        supplier: e.name,
        owner: m.owner.initials,
        official: m.official.initials,
        position: m.official.position,
        agency: m.official.agency,
        relationship: RELATIONSHIP_LABEL[m.relationship],
        awards: m.awards,
        awardValue: m.awardValue,
        saln: m.saln,
        status: m.status,
      }))
    )
    .sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status])

  const shells = entities
    .filter((e) => e.shell.length >= 2)
    .sort((a, b) => b.shell.length - a.shell.length)
    .map((e) => ({ id: e.id, name: e.name, form: e.form, indicators: e.shell }))

  const maxOwner = Math.max(1, ...s.topOwners.map((o) => o.companies))
  const salnTotal = s.saln.recorded + s.saln.pending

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
              clears: ["supplier"],
            },
            {
              param: "source",
              label: "Source",
              value: filter.source,
              allLabel: "All sources",
              width: "170px",
              options: BO_SOURCES.map((x) => ({ code: x.code, name: x.name })),
              clears: ["supplier"],
            },
            {
              param: "supplier",
              label: "Supplier",
              value: supplierId ?? null,
              allLabel: "All suppliers",
              width: "200px",
              options: ordered.map((e) => ({ code: e.id, name: e.name })),
            },
          ]}
        />
        <div className="flex min-w-0 flex-col gap-0.5">
          <h1 id="pg-h" className="m-0 text-[22px] leading-7.5 font-bold text-[#17233A]">
            Beneficial Ownership
          </h1>
          <p className="m-0 text-[13px] leading-5 text-[#667085]">
            Who owns and controls suppliers, their linked companies, and conflicts of interest with public officials.
          </p>
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3">
          <KpiCard tone="blue" label="Suppliers Profiled" value={fmt(s.profiled)} caption="With an ownership profile" />
          <KpiCard
            tone="green"
            label="Verified BO Disclosures"
            value={fmt(s.verified)}
            caption={`${((s.verified / Math.max(1, s.profiled)) * 100).toFixed(1)}% of profiles cross-checked`}
          />
          <KpiCard label="Linked Entities" value={fmt(s.linkedEntities)} caption="Companies sharing an owner or director" />
          <KpiCard
            tone="red"
            label="Conflict-of-Interest Flags"
            value={fmt(s.coiFlags)}
            caption={`${fmt(s.coiForReview)} for review`}
            captionColor={OD.crimson}
          />
        </div>
      </section>

      {/* Relationship map + data sources / SALN */}
      <div className="flex flex-wrap items-stretch gap-5">
        <Panel
          id="em-h"
          title="Entity Relationship Map"
          subtitle="Owners, directors, linked companies and public officials · pick a supplier to centre the map"
          className="flex-[999_1_640px]"
          bodyClassName="flex grow flex-col"
        >
          {mapSuppliers.length ? (
            <EntityMap key={`${fy}-${filter.region}-${filter.source}-${supplierId}`} suppliers={mapSuppliers} initialId={supplierId} />
          ) : (
            <p className="m-0 p-10 text-center text-sm text-[#667085]">No profiled suppliers for the selected filters.</p>
          )}
        </Panel>

        <div className="flex min-w-0 flex-[1_1_340px] flex-col gap-5">
          <Panel
            id="ds-h"
            title="Data Sources"
            subtitle="Share of profiled suppliers found in each source"
            bodyClassName="px-5 pt-1 pb-2"
          >
            {BO_SOURCES.map((src) => {
              const share = s.sourceCoverage.find((c) => c.code === src.code)?.share ?? 0
              const ok = src.status === "connected"
              return (
                <div key={src.code} className="flex flex-col gap-1.5 border-b border-[#F0F2F5] py-3 last:border-b-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#17233A]">{src.name}</span>
                    <span
                      className="inline-flex h-6 items-center gap-1.5 rounded-full px-2 text-xs font-semibold whitespace-nowrap"
                      style={ok ? { background: "#E8F3EE", color: "#236148" } : { background: "#FFF6E5", color: "#6B4A00" }}
                    >
                      <span className="size-1.5 rounded-full" style={{ background: ok ? "#2E7D5B" : "#B7791F" }} aria-hidden />
                      {ok ? "Connected" : "Under coordination"}
                    </span>
                  </div>
                  <span className="text-xs leading-4.25 text-[#667085]">{src.covers}</span>
                  <div className="flex items-center gap-2.5">
                    <div className="h-2 grow rounded-full bg-[#F0F2F5]">
                      <div className="h-2 rounded-full bg-[#1B355B]" style={{ width: `${share * 100}%` }} />
                    </div>
                    <strong className="w-10 text-[13px] tabular-nums">{Math.round(share * 100)}%</strong>
                  </div>
                </div>
              )
            })}
          </Panel>

          <Panel
            id="sl-h"
            title="SALN Linkage"
            subtitle="Statements of Assets, Liabilities and Net Worth"
            bodyClassName="flex flex-col gap-3 p-5"
          >
            <div className="flex items-center gap-2.5 text-sm text-[#344054]">
              <Link2 className="size-4.5 flex-none text-[#1B355B]" aria-hidden />
              <span>
                <strong className="text-base font-bold text-[#17233A]">{s.saln.recorded}</strong> of {salnTotal} flagged
                officials have a SALN link recorded
              </span>
            </div>
            <p className="m-0 text-xs leading-4.5 text-[#667085]">
              Links are recorded now and will be used once CSC centralized SALN data is available.
            </p>
          </Panel>
        </div>
      </div>

      {/* Conflict-of-interest screening */}
      <section aria-labelledby="coi-h" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="coi-h" className="m-0 text-[17px] leading-6 font-semibold text-[#17233A]">
            Conflict-of-Interest Screening
          </h2>
          <span className="text-[13px] text-[#667085]">
            Supplier owners matched to officials and their relatives (CSC PDS)
          </span>
        </div>
        <CoiTable key={`${fy}-${filter.region}-${filter.source}-${supplierId}`} rows={coiRows} />
      </section>

      {/* Shell companies + most-connected owners */}
      <div className="flex flex-wrap items-stretch gap-5">
        <ShellList rows={shells} total={s.shellSuspects} />
        <Panel
          id="mc-h"
          title="Most-Connected Owners"
          subtitle="People who own or direct several suppliers"
          className="flex-[1_1_340px]"
          bodyClassName="flex grow flex-col"
        >
          <ol className="m-0 list-none px-5 pt-1 pb-2">
            {s.topOwners.map((o, i) => (
              <li
                key={`${o.initials}-${i}`}
                className="flex items-center gap-3 border-b border-[#F0F2F5] py-2.5 text-sm last:border-b-0"
              >
                <span className="w-5 flex-none text-[13px] font-semibold text-[#667085] tabular-nums">{i + 1}</span>
                <span className="w-16 flex-none text-[13px] font-semibold tracking-[0.04em] text-[#17233A]">
                  {o.initials}
                </span>
                <span className="h-1.5 grow rounded-full bg-[#F0F2F5]">
                  <span
                    className="block h-1.5 rounded-full bg-[#4A6898]"
                    style={{ width: `${(o.companies / maxOwner) * 100}%` }}
                  />
                </span>
                <strong className="w-26 tabular-nums">{o.companies} companies</strong>
              </li>
            ))}
            {!s.topOwners.length && <li className="py-6 text-sm text-[#667085]">No owner holds more than one supplier.</li>}
          </ol>
          <p className="m-0 mt-auto px-5 pb-4 text-xs text-[#667085]">Names are masked to initials on this page.</p>
        </Panel>
      </div>

      <p className="m-0 text-xs text-[#667085]">
        Source: SEC GIS, DTI, BIR, PCAB, CSC PDS · Data as of {formatAwardDate(asOfDate(fy))}
      </p>
    </div>
  )
}
