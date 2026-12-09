import { ShieldCheck, Tag, UserCheck } from "lucide-react"
import { type ReactNode } from "react"

import { KpiCard, OD, Panel, peso } from "@/components/analytics/od"
import { OdFilterBar } from "@/components/analytics/od-filter-bar"
import { formatAwardDate } from "@/components/ocds/format"
import { asOfDate } from "@/lib/analytics-mock"
import {
  CHANNELS,
  GPP_CATEGORIES,
  getGppSummary,
  GRID_FACTOR,
  parseGppFilter,
  VEHICLE_FACTOR,
} from "@/lib/green-procurement-data"
import { getFiscalYears, resolveFiscalYear } from "@/lib/ocds-fiscal-years"
import { getRegions } from "@/lib/ocds-regions"
import { ComplianceGrid } from "./_components/compliance-grid"
import { DatasetDownloads } from "./_components/dataset-downloads"
import { DenrTable } from "./_components/denr-table"

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>

const fmt = (n: number) => Math.round(n).toLocaleString("en-US")
const pct1 = (ratio: number) => `${(ratio * 100).toFixed(1)}%`

function Placeholder() {
  return (
    <span className="inline-flex h-5 items-center self-start rounded border border-dashed border-[#98A2B3] px-1.5 text-[11px] font-semibold text-[#475467]">
      Placeholder value · to confirm
    </span>
  )
}

function MethodStep({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <li className="flex gap-3 border-b border-[#F0F2F5] py-3 last:border-b-0">
      <span className="flex size-6.5 flex-none items-center justify-center rounded-full bg-[#1B355B] text-xs font-bold text-white">
        {n}
      </span>
      <span className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-[#17233A]">{title}</span>
        {children}
      </span>
    </li>
  )
}

export default async function GreenProcurement({ searchParams }: { searchParams: SearchParams }) {
  const [params, fiscalYears, regions] = await Promise.all([searchParams, getFiscalYears(), getRegions()])
  const fiscalYear = resolveFiscalYear(params.fy, fiscalYears)
  const filter = parseGppFilter(
    params,
    fiscalYear,
    regions.map((r) => r.code)
  )
  const s = await getGppSummary(filter)
  const fy = filter.fiscalYear

  const overall = s.greenSpend / Math.max(1, s.totalSpend)
  const channelLabel = filter.channel ? CHANNELS.find((c) => c.code === filter.channel)!.name : "eMarketplace and e-Bidding"
  const [docs, detected, matched] = s.ocr.map((o) => o.value)
  const ocrNotes = [
    "All bid documents, specs and receipts",
    `${pct1(detected / Math.max(1, docs))} of documents`,
    `${pct1(matched / Math.max(1, detected))} of detected specs`,
    "No certificate match yet",
  ]

  // Certificates expiring within 6 months of the data date are highlighted.
  const asOf = new Date(`${asOfDate(fy)}T00:00:00Z`)
  const soon = new Date(asOf)
  soon.setUTCMonth(soon.getUTCMonth() + 6)
  const denrRows = s.denrProducts.map((p) => ({
    product: p.product,
    category: p.category,
    supplier: p.supplier,
    certificate: p.certificate,
    validUntil: p.validUntil,
    expiringSoon: new Date(`${p.validUntil}T00:00:00Z`) <= soon,
  }))
  const denrPerCategory = (name: string) => s.denrProducts.filter((p) => p.category === name).length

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
            },
            {
              param: "channel",
              label: "Channel",
              value: filter.channel,
              allLabel: "All channels",
              width: "170px",
              options: CHANNELS,
            },
            {
              param: "category",
              label: "Category",
              value: filter.category,
              allLabel: "All categories",
              width: "200px",
              options: GPP_CATEGORIES.map((c) => ({ code: c.code, name: c.name })),
            },
          ]}
        />
        <div className="flex min-w-0 flex-col gap-0.5">
          <h1 id="pg-h" className="m-0 text-[22px] leading-7.5 font-bold text-[#17233A]">
            Green Procurement
          </h1>
          <p className="m-0 text-[13px] leading-5 text-[#667085]">
            Green spend and compliance, certified suppliers and products, and the carbon savings of what agencies buy.
          </p>
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3">
          <KpiCard tone="green" label="Green Spend" value={peso(s.greenSpend)} caption={channelLabel} />
          <KpiCard
            tone="blue"
            label="GPP Share of Total"
            value={pct1(overall)}
            caption={`of ${peso(s.totalSpend)} procured`}
          />
          <KpiCard label="Green-Certified Suppliers" value={fmt(s.certifiedSuppliers)} caption="DENR-certified" />
          <KpiCard
            tone="gold"
            label="Compliant Agencies"
            value={fmt(s.compliantAgencies)}
            caption={`${pct1(s.compliantAgencies / Math.max(1, s.agencies))} of agencies meet GPP targets`}
          />
          <KpiCard tone="green" label="Avoided Emissions" value={fmt(s.tco2e)} caption="tCO₂e per year" />
        </div>
      </section>

      {/* Compliance by category + channels / tagging */}
      <div className="flex flex-wrap items-stretch gap-5">
        <Panel
          id="cc-h"
          title="GPP Compliance by Item Category"
          subtitle="Share of spend meeting green criteria · select a category to drill down"
          action={
            <div className="flex flex-wrap gap-3.5 text-xs text-[#475467]">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-xs bg-[#2E7D5B]" aria-hidden />
                At or above overall
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-xs bg-[#8FBFA8]" aria-hidden />
                Below overall
              </span>
              <span className="text-[#667085]">{Math.round(overall * 100)}% overall</span>
            </div>
          }
          className="flex-[999_1_560px]"
          bodyClassName="flex flex-col"
        >
          <ComplianceGrid
            key={`${fy}-${filter.region}-${filter.channel}-${filter.category}`}
            overall={overall}
            rows={s.categories.map((c) => ({
              code: c.code,
              name: c.name,
              compliance: c.compliance,
              greenSpend: c.greenSpend,
              spend: c.spend,
              denrProducts: denrPerCategory(c.name),
            }))}
          />
        </Panel>

        <div className="flex min-w-0 flex-[1_1_360px] flex-col gap-5">
          <Panel
            id="ch-h"
            title="Coverage by Channel"
            subtitle="Green spend and share of transactions checked for green criteria"
            bodyClassName="px-5 pt-1 pb-2"
          >
            {s.channels.map((c) => (
              <div key={c.code} className="flex flex-col gap-2 border-b border-[#F0F2F5] py-3.5 last:border-b-0">
                <div className="flex flex-col gap-0.5">
                  <span className="text-[15px] font-bold text-[#17233A]">{c.name}</span>
                  <span className="text-sm">
                    <strong className="text-lg text-[#236148] tabular-nums">{peso(c.greenSpend)}</strong> green
                  </span>
                </div>
                <span className="text-xs text-[#667085]">
                  {pct1(c.greenSpend / Math.max(1, c.spend))} of {peso(c.spend)} spend
                </span>
                <div className="flex items-center gap-2.5">
                  <span className="w-16 text-xs text-[#475467]">Checked</span>
                  <div className="h-2 grow rounded-full bg-[#F0F2F5]">
                    <div
                      className="h-2 rounded-full"
                      style={{ width: `${c.coverage * 100}%`, background: c.coverage >= 0.7 ? OD.navy : OD.gold }}
                    />
                  </div>
                  <strong className="w-9 text-[13px] tabular-nums">{Math.round(c.coverage * 100)}%</strong>
                </div>
              </div>
            ))}
          </Panel>

          <Panel id="gt-h" title="Green Tagging" subtitle="Where green data is captured" className="grow" bodyClassName="px-5 pt-1 pb-2">
            <ul className="m-0 list-none p-0">
              {[
                {
                  icon: Tag,
                  title: "Green criteria tag on purchase requests",
                  sub: <>{pct1(s.prTaggedShare)} of PRs tagged</>,
                },
                {
                  icon: UserCheck,
                  title: "Supplier tagging at registration",
                  sub: <>{fmt(s.taggedAtRegistration)} suppliers tagged green</>,
                },
                {
                  icon: ShieldCheck,
                  title: "DENR-certified products",
                  sub: (
                    <a href="#denr" className="font-semibold text-[#1B355B] underline underline-offset-2">
                      Listed separately below
                    </a>
                  ),
                },
              ].map((t) => (
                <li key={t.title} className="flex items-center gap-3 border-b border-[#F0F2F5] py-3 last:border-b-0">
                  <span
                    aria-hidden
                    className="flex size-8 flex-none items-center justify-center rounded-md bg-[#E8F3EE] text-[#2E7D5B]"
                  >
                    <t.icon className="size-4" strokeWidth={1.8} />
                  </span>
                  <span className="flex flex-1 flex-col">
                    <span className="text-sm font-semibold text-[#17233A]">{t.title}</span>
                    <span className="text-xs text-[#667085]">{t.sub}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>

      {/* OCR + datasets */}
      <div className="flex flex-wrap items-stretch gap-5">
        <Panel
          id="ocr-h"
          title="OCR Green Data Extraction"
          subtitle="Green specifications read from bid documents, technical specifications and delivery receipts"
          className="flex-[999_1_560px]"
          bodyClassName="px-5 pt-1 pb-2"
        >
          <ul className="m-0 list-none p-0">
            {s.ocr.map((o, i) => (
              <li key={o.label} className="flex items-center gap-4 border-b border-[#F0F2F5] py-3.5 last:border-b-0">
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-sm font-semibold text-[#17233A]">{o.label}</span>
                  <span className="text-xs text-[#667085]">{ocrNotes[i]}</span>
                </span>
                <strong className="flex-none text-lg font-bold tabular-nums">{fmt(o.value)}</strong>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel
          id="dd-h"
          title="Download Datasets"
          subtitle={`FY ${fy}, current filters`}
          className="flex-[1_1_360px]"
          bodyClassName="flex grow flex-col"
        >
          <DatasetDownloads
            fiscalYear={fy}
            categories={s.categories.map((c) => ({ name: c.name, spend: c.spend, greenSpend: c.greenSpend, compliance: c.compliance }))}
            energy={s.energy.map((e) => ({ name: e.name, units: e.units, mwhSaved: e.mwhSaved, tco2e: e.tco2e, factorBasis: e.factorBasis }))}
            products={s.denrProducts.map((p) => ({
              product: p.product,
              category: p.category,
              certification: p.certification,
              certificate: p.certificate,
              validUntil: p.validUntil,
            }))}
          />
        </Panel>
      </div>

      {/* DENR-certified products */}
      <section id="denr" aria-labelledby="dn-h" className="flex scroll-mt-4 flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="dn-h" className="m-0 text-[17px] leading-6 font-semibold text-[#17233A]">
            DENR-Certified Products
          </h2>
          <span className="text-[13px] text-[#667085]">Products with a valid DENR green certification</span>
        </div>
        <DenrTable key={`${fy}-${filter.category}`} rows={denrRows} />
      </section>

      {/* Avoided emissions + method */}
      <div className="flex flex-wrap items-stretch gap-5">
        <Panel
          id="ae-h"
          title="Energy-Efficient Items and Avoided Emissions"
          subtitle={`Per year, from items bought in FY ${fy}`}
          action={
            <span className="box-border inline-flex h-8 items-baseline gap-1.5 rounded-full bg-[#E8F3EE] px-3 leading-8 text-[#236148]">
              <strong className="text-[15px] tabular-nums">{fmt(s.tco2e)}</strong>
              <span className="text-xs font-semibold">tCO₂e avoided</span>
            </span>
          }
          className="flex-[999_1_640px]"
          bodyClassName="overflow-x-auto"
        >
          <table className="w-full min-w-180 border-collapse text-sm">
            <thead>
              <tr className="text-left text-xs font-semibold text-[#475467]">
                <th scope="col" className="border-b border-[#E7EAF0] py-3 pr-3 pl-5 font-semibold">Item</th>
                <th scope="col" className="border-b border-[#E7EAF0] p-3 font-semibold">Units</th>
                <th scope="col" className="border-b border-[#E7EAF0] p-3 font-semibold">Energy Saved</th>
                <th scope="col" className="border-b border-[#E7EAF0] p-3 text-right font-semibold">Avoided (tCO₂e)</th>
                <th scope="col" className="border-b border-[#E7EAF0] py-3 pr-5 pl-3 font-semibold">SDGs</th>
              </tr>
            </thead>
            <tbody>
              {s.energy.map((e) => (
                <tr key={e.name}>
                  <td className="border-b border-[#F0F2F5] py-2.5 pr-3 pl-5">
                    <span className="block font-semibold text-[#17233A]">{e.name}</span>
                    <span className="block text-xs text-[#667085]">{e.factorBasis}</span>
                  </td>
                  <td className="border-b border-[#F0F2F5] px-3 py-2.5 tabular-nums">{fmt(e.units)}</td>
                  <td className="border-b border-[#F0F2F5] px-3 py-2.5 text-[#475467] tabular-nums">
                    {e.mwhSaved === null ? "—" : `${fmt(e.mwhSaved)} MWh`}
                  </td>
                  <td className="border-b border-[#F0F2F5] px-3 py-2.5 text-right">
                    <strong className="tabular-nums">{fmt(e.tco2e)}</strong>
                  </td>
                  <td className="border-b border-[#F0F2F5] py-2.5 pr-5 pl-3">
                    <span className="flex gap-1">
                      {e.sdgs.map((g) => (
                        <span
                          key={g}
                          className="box-border inline-flex h-5.5 min-w-6.5 items-center justify-center rounded bg-[#E9EEF6] px-1 text-[11px] font-bold text-[#1B355B]"
                        >
                          {g}
                        </span>
                      ))}
                    </span>
                  </td>
                </tr>
              ))}
              {!s.energy.length && (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-[#667085]">
                    No energy-efficient items in the selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </Panel>

        <Panel
          id="hm-h"
          title="How Emissions Are Counted"
          subtitle="Sources and factors behind the figures"
          className="flex-[1_1_340px]"
          bodyClassName="px-5 pt-2 pb-4"
        >
          <ol className="m-0 list-none p-0">
            <MethodStep n={1} title="DENR registry">
              <span className="text-[13px] leading-4.75 text-[#475467]">
                Identifies which purchased items are certified green or energy-efficient.
              </span>
            </MethodStep>
            <MethodStep n={2} title="DOE grid emission factor">
              <span className="text-[13px] leading-4.75 text-[#475467]">
                Energy saved (MWh) × {GRID_FACTOR} tCO₂e per MWh
              </span>
              <Placeholder />
            </MethodStep>
            <MethodStep n={3} title="IPCC Tier 1 factors">
              <span className="text-[13px] leading-4.75 text-[#475467]">
                Fuel avoided by clean vehicles: {VEHICLE_FACTOR} tCO₂e per vehicle per year
              </span>
              <Placeholder />
            </MethodStep>
          </ol>
        </Panel>
      </div>

      {/* SDG alignment */}
      <section aria-labelledby="sdg-h" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="sdg-h" className="m-0 text-[17px] leading-6 font-semibold text-[#17233A]">
            Alignment with the UN Sustainable Development Goals
          </h2>
          <span className="text-[13px] text-[#667085]">A purchase can count toward more than one goal</span>
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-4">
          {s.sdgs.map((g) => (
            <div key={g.code} className="flex flex-col gap-3 rounded-[10px] border border-[#D7DCE3] bg-white p-4.5">
              <span className="flex items-center gap-3">
                <span className="flex size-11 flex-none flex-col items-center justify-center rounded-lg bg-[#1B355B] leading-none text-white">
                  <span className="text-[9px] font-bold tracking-[0.06em]">SDG</span>
                  <span className="text-lg font-bold">{g.code}</span>
                </span>
                <span className="text-[15px] leading-5 font-semibold text-[#17233A]">{g.name}</span>
              </span>
              <div className="grid grid-cols-2 gap-2 border-t border-[#E7EAF0] pt-3">
                <span className="flex flex-col">
                  <span className="text-xs text-[#667085]">Green spend</span>
                  <strong className="text-lg tabular-nums">{peso(g.spend)}</strong>
                </span>
                <span className="flex flex-col">
                  <span className="text-xs text-[#667085]">Avoided tCO₂e</span>
                  <strong className="text-lg text-[#236148] tabular-nums">{fmt(g.tco2e)}</strong>
                </span>
              </div>
              <span className="text-[13px] leading-4.75 text-[#475467]">{g.basis}</span>
            </div>
          ))}
        </div>
      </section>

      <p className="m-0 text-xs text-[#667085]">
        Source: PhilGEPS eMarketplace and e-Bidding, DENR green registry, DOE and IPCC factors · Data as of{" "}
        {formatAwardDate(asOfDate(fy))}
      </p>
    </div>
  )
}
