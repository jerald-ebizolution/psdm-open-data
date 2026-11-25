import { BarChart3, Globe, Leaf, PieChart, ShieldCheck } from "lucide-react"

import { change, KpiGrid, KpiTile, pct, pesoCompact, SectionCard } from "@/components/analytics/ui"
import { formatAwardDate, formatCount } from "@/components/ocds/format"
import { Card } from "@/components/ui/card"
import { asOfDate } from "@/lib/analytics-mock"
import { type Certification, GPP_CATEGORIES, getGppSummary } from "@/lib/green-procurement-data"
import { getSupplierOverview, LATEST_YEAR } from "@/lib/merchant-analytics-data"
import { getFiscalYears, resolveFiscalYear } from "@/lib/ocds-fiscal-years"
import { cn } from "@/lib/utils"
import { ComplianceGrid } from "./_components/compliance-grid"
// import { DatasetButton } from "./_components/dataset-downloads"

/** How energy-saving categories read in the carbon footprint card. */
const CARBON_LABEL: Record<string, string> = {
  lighting: "Energy-efficient lighting",
  cooling: "Inverter air conditioners",
  it: "Efficient IT equipment",
  vehicles: "Clean vehicles",
}

const CERT_STYLE: Record<Certification, string> = {
  "DENR Green Choice": "bg-green-50 text-green-800 ring-green-200",
  "DOE energy label": "bg-emerald-50 text-emerald-800 ring-emerald-200",
  "Energy efficiency label": "bg-teal-50 text-teal-800 ring-teal-200",
}

export default async function GreenProcurement() {
  const fiscalYears = await getFiscalYears()
  // No filters: the present fiscal year, nationwide, every channel.
  const fy = resolveFiscalYear(undefined, fiscalYears)
  const [s, merchants] = await Promise.all([
    getGppSummary({ fiscalYear: fy, region: null, channel: null, category: null }),
    getSupplierOverview({ fromYear: LATEST_YEAR, toYear: LATEST_YEAR, region: null, orgType: null, category: null }),
  ])

  const share = s.greenSpend / Math.max(1, s.totalSpend)
  const maxYear = Math.max(1, ...s.byYear.map((y) => y.greenSpend))
  const carbon = Object.entries(
    s.energy.reduce<Record<string, number>>((acc, e) => ({ ...acc, [e.category]: (acc[e.category] ?? 0) + e.tco2e }), {})
  )
    .map(([code, value]) => ({ label: CARBON_LABEL[code] ?? code, value }))
    .sort((a, b) => b.value - a.value)
  const maxCarbon = Math.max(1, ...carbon.map((c) => c.value))
  const kindOf = Object.fromEntries(GPP_CATEGORIES.map((c) => [c.code, c.kind]))

  return (
    <div className="flex flex-col gap-5">
      {/* Header and key figures */}
      <Card className="gap-4 p-4 sm:p-5">
        <div className="space-y-2">
          <h1 className="text-xl font-semibold tracking-tight text-[#313D85]">Green Procurement</h1>
          <p className="text-sm text-muted-foreground">
            Green Public Procurement compliance, green spend, estimated carbon savings and SDG alignment.
          </p>
          {/* <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
              Sample data
            </span>
            <span className="rounded-full border border-green-200 bg-green-50 px-2.5 py-0.5 text-xs font-medium text-green-800">
              External · Public
            </span>
            <DatasetButton data={{ categories: s.categories, energy: s.energy, denrProducts: s.denrProducts }} fiscalYear={fy} />
            <span className="rounded-md border border-gray-200 bg-white px-2.5 py-0.5 text-xs font-medium text-gray-700">
              FY {fy}
            </span>
          </div> */}
        </div>

        <KpiGrid columns={5}>
          <KpiTile
            tone="green"
            label="Green Spend"
            value={pesoCompact(s.greenSpend)}
            delta={s.greenSpendPriorYear ? { value: change(s.greenSpend, s.greenSpendPriorYear), label: "vs last year" } : undefined}
          />
          <KpiTile tone="blue" label="GPP Share of Total" value={pct(share)} caption="Target: to be set by GPPB" />
          <KpiTile
            tone="plain"
            label="Green-Certified Suppliers"
            value={formatCount(s.certifiedSuppliers)}
            caption={`${pct(s.certifiedSuppliers / Math.max(1, merchants.registered))} of registered`}
          />
          <KpiTile tone="violet" label="Compliant Agencies" value={formatCount(s.compliantAgencies)} caption="Bought at least one green item" />
          <KpiTile tone="green" label="tCO₂e Avoided" value={formatCount(Math.round(s.tco2e))} caption="Estimated, year to date" />
        </KpiGrid>
      </Card>

      {/* Green spend by year + coverage by channel */}
      <div className="grid gap-5 lg:grid-cols-5">
        <SectionCard
          className="lg:col-span-3"
          icon={BarChart3}
          title="Green Spend by Year"
          description="With the GPP share of total procurement above each bar"
        >
          <div className="flex h-64 items-end gap-3 border-b border-gray-200 px-2 sm:gap-6 sm:px-6" role="img" aria-label="Green spend by year">
            {s.byYear.map((y) => (
              <div key={y.year} className="flex h-full flex-1 flex-col items-center justify-end gap-1" title={`${y.year}: ${pesoCompact(y.greenSpend)} green spend, ${pct(y.share)} of total`}>
                <span className="text-xs font-semibold text-green-700 tabular-nums">{pct(y.share)}</span>
                <span className="text-[11px] text-muted-foreground tabular-nums">{pesoCompact(y.greenSpend)}</span>
                <div className="w-full max-w-16 rounded-t bg-[#16a34a]" style={{ height: `${(y.greenSpend / maxYear) * 80}%` }} />
              </div>
            ))}
          </div>
          <div className="flex gap-3 px-2 pt-1.5 sm:gap-6 sm:px-6">
            {s.byYear.map((y) => (
              <span key={y.year} className="flex-1 text-center text-xs text-muted-foreground">
                {y.year}
                {Number(y.year) === fy ? " YTD" : ""}
              </span>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          className="lg:col-span-2"
          icon={PieChart}
          title="Coverage by Channel"
          description="Share of spend carrying the green tag at PR"
        >
          <ul className="space-y-4">
            {s.coverage.map((c) => (
              <li key={c.name} className="space-y-1.5">
                <div className="flex justify-between text-sm">
                  <span>{c.name}</span>
                  <span className="font-semibold tabular-nums">{pct(c.share)}</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-[#16a34a]" style={{ width: `${Math.min(1, c.share) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-5 rounded-lg bg-muted/60 px-3 py-2.5 text-xs text-muted-foreground">
            Green data also comes from documents through OCR, and from supplier tagging at registration.
          </p>
        </SectionCard>
      </div>

      {/* Compliance by category */}
      <ComplianceGrid rows={s.categories.map((c) => ({ ...c, kind: kindOf[c.code] }))} />

      {/* Carbon footprint + SDG alignment */}
      <div className="grid gap-5 lg:grid-cols-2">
        <SectionCard
          icon={Leaf}
          iconClassName="text-green-700"
          title="Carbon Footprint"
          description="09-B · tCO₂e avoided, using DENR registry, DOE and IPCC Tier 1 factors"
        >
          <ul className="space-y-3">
            {carbon.map((c) => (
              <li key={c.label} className="grid grid-cols-[minmax(0,1fr)_minmax(5rem,40%)_4rem] items-center gap-3 text-sm">
                <span>{c.label}</span>
                <span className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
                  <span className="block h-full rounded-full bg-[#16a34a]" style={{ width: `${(c.value / maxCarbon) * 100}%` }} />
                </span>
                <span className="text-right font-semibold tabular-nums">{formatCount(Math.round(c.value))}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-muted-foreground">Estimates only; categories without emission factors are left out.</p>
        </SectionCard>

        <SectionCard icon={Globe} title="SDG Alignment" description="Green spend mapped to Sustainable Development Goals">
          <div className="grid gap-3 sm:grid-cols-2">
            {s.sdgs.map((g) => (
              <div key={g.code} className="flex items-center gap-3 rounded-lg border border-gray-200 p-3" title={g.basis}>
                <span
                  className="flex size-10 shrink-0 items-center justify-center rounded-md text-base font-bold text-white"
                  style={{ background: g.color }}
                >
                  {g.code}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm leading-tight font-medium">{g.name}</span>
                  <span className="block text-base font-semibold tabular-nums">{pesoCompact(g.spend)}</span>
                </span>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

      {/* DENR-certified products */}
      <SectionCard
        icon={ShieldCheck}
        title="DENR-Certified Products"
        description="Posted separately from self-declared green items · supplier details kept private in downloads"
        flush
      >
        <div className="overflow-x-auto border-t">
          <table className="w-full min-w-170 text-sm">
            <thead className="bg-muted/50">
              <tr className="text-left text-xs text-muted-foreground">
                <th className="py-2.5 pl-4 font-medium">Product</th>
                <th className="py-2.5 font-medium">Category</th>
                <th className="py-2.5 font-medium">Certification</th>
                <th className="py-2.5 text-right font-medium">Purchases</th>
                <th className="py-2.5 pr-4 text-right font-medium">Buying agencies</th>
              </tr>
            </thead>
            <tbody>
              {s.denrProducts.map((p) => (
                <tr key={p.certificate} className="border-t">
                  <td className="py-2.5 pl-4 font-medium">{p.product}</td>
                  <td className="py-2.5 text-muted-foreground">{p.category}</td>
                  <td className="py-2.5">
                    <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ring-1", CERT_STYLE[p.certification])}>
                      {p.certification}
                    </span>
                  </td>
                  <td className="py-2.5 text-right font-semibold tabular-nums">{pesoCompact(p.purchases)}</td>
                  <td className="py-2.5 pr-4 text-right tabular-nums">{formatCount(p.agencies)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      {/* Footer */}
      <p className="px-1 text-xs text-gray-500">
        Data as of {formatAwardDate(asOfDate(fy))} · Source: PR green tag, supplier registration, DENR registry, DOE factors ·
        Emission factors are placeholders until confirmed with DOE / IPCC · SAMPLE DATA, not official PhilGEPS or PS-DBM
        values.
      </p>
    </div>
  )
}
