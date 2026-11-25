import { BarChart3, Truck } from "lucide-react"

import { ColumnChart } from "@/components/analytics/charts"
import { change, KpiGrid, KpiTile, pct, pesoCompact, SectionCard } from "@/components/analytics/ui"
import { formatAwardDate, formatCount } from "@/components/ocds/format"
import { Card } from "@/components/ui/card"
import { asOfDate } from "@/lib/analytics-mock"
import { getFiscalYears, resolveFiscalYear } from "@/lib/ocds-fiscal-years"
import { getRegions } from "@/lib/ocds-regions"
import { getStoreDashboard } from "@/lib/virtual-store-data"
import { PriceSearch } from "./_components/price-search"
import { UtilizationCard } from "./_components/utilization-card"

// One colour per year; the latest year is the brand blue.
const YEAR_COLORS = ["#cbd5e1", "#f97316", "#0088FE"]

export default async function VirtualStoreAnalytics() {
  const [fiscalYears, regions] = await Promise.all([getFiscalYears(), getRegions()])
  // No filters: the present fiscal year, nationwide.
  const fy = resolveFiscalYear(undefined, fiscalYears)
  const d = await getStoreDashboard(fy)
  const regionNames = Object.fromEntries(regions.map((r) => [r.code, r.name]))
  const yearColors = d.years.map((_, i) => YEAR_COLORS[YEAR_COLORS.length - d.years.length + i])

  return (
    <div className="flex flex-col gap-5">
      {/* Header and key figures */}
      <Card className="gap-4 p-4 sm:p-5">
        <div className="space-y-2">
          <h1 className="text-xl font-semibold tracking-tight text-[#313D85]">Virtual Store Analytics</h1>
          <p className="text-sm text-muted-foreground">
            Common-use supplies: listings, availability, agency utilization, unmet demand and spending.
          </p>
          {/* <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-green-200 bg-green-50 px-2.5 py-0.5 text-xs font-medium text-green-800">
              <span className="size-1.5 rounded-full bg-green-600" aria-hidden /> Live · IAR and FACT
            </span>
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
          <KpiTile tone="blue" label="Product Listings" value={formatCount(d.listings)} caption="Common-use items" />
          <KpiTile
            tone="plain"
            label="Purchase / Delivery Orders"
            value={formatCount(d.orders)}
            delta={d.ordersPriorYear ? { value: change(d.orders, d.ordersPriorYear), label: "vs last year" } : undefined}
          />
          <KpiTile tone="green" label="Total Purchases" value={pesoCompact(d.purchases)} caption="Year to date" />
          <KpiTile
            tone="violet"
            label="Agencies Using the Store"
            value={formatCount(d.agenciesUsing)}
            caption={`${pct(d.agenciesUsing / Math.max(1, d.activeAgencies), 0)} of active agencies`}
          />
          <KpiTile
            tone="red"
            label="Unmet Demand"
            value={pesoCompact(d.unmetValue)}
            caption={`${formatCount(d.outOfStockOrders)} out-of-stock orders`}
          />
        </KpiGrid>
      </Card>

      {/* Monthly purchases by year */}
      <SectionCard icon={BarChart3} title="Monthly Purchases by Year" description="Colour-coded by year">
        <ColumnChart
          data={d.monthlyByYear}
          xKey="month"
          format="peso"
          height={300}
          series={d.years.map((y, i) => ({ key: String(y), label: String(y), color: yearColors[i] }))}
        />
      </SectionCard>

      {/* Fulfilled vs out of stock + utilization */}
      <div className="grid gap-5 lg:grid-cols-2">
        <SectionCard
          icon={BarChart3}
          title="Actual vs. Fulfilled Orders"
          description="Out-of-stock orders show unmet demand, by quarter"
        >
          <ul className="space-y-3">
            {d.quarters.map((q) => {
              const total = Math.max(1, q.fulfilled + q.outOfStock)
              return (
                <li
                  key={q.quarter}
                  className="grid grid-cols-[2rem_1fr_auto] items-center gap-3 text-sm"
                  title={`${formatCount(q.fulfilled)} fulfilled · ${formatCount(q.outOfStock)} out of stock`}
                >
                  <span>{q.quarter}</span>
                  <span className="flex h-5 overflow-hidden rounded" aria-hidden>
                    <span className="h-full bg-[#0088FE]" style={{ width: `${(q.fulfilled / total) * 100}%` }} />
                    <span className="h-full bg-[#f97316]" style={{ width: `${(q.outOfStock / total) * 100}%` }} />
                  </span>
                  <span className="whitespace-nowrap">
                    <span className="font-semibold tabular-nums">{pct(q.fulfilled / total, 0)}</span>{" "}
                    <span className="text-muted-foreground">fulfilled</span>
                  </span>
                </li>
              )
            })}
          </ul>
          <ul className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
            <li className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-[#0088FE]" aria-hidden /> Fulfilled
            </li>
            <li className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-[#f97316]" aria-hidden /> Out of stock (unmet)
            </li>
          </ul>

          <p className="mt-5 text-sm font-semibold">Most unmet items</p>
          <ul className="mt-1 divide-y text-sm">
            {d.unmetItems.map((u) => (
              <li key={u.code} className="flex items-center justify-between gap-3 py-2.5">
                <span className="truncate">{u.name}</span>
                <span className="font-semibold whitespace-nowrap tabular-nums">{formatCount(u.orders)} orders</span>
              </li>
            ))}
          </ul>
        </SectionCard>

        <UtilizationCard
          byRegion={d.utilizationByRegion.map((r) => ({ label: regionNames[r.code] ?? r.code, rate: r.rate }))}
          byType={d.utilizationByType}
        />
      </div>

      {/* Price search */}
      <PriceSearch items={d.priceItems} orders={d.purchaseOrders} />

      {/* Agency delivery orders */}
      <SectionCard icon={Truck} title="Agency Delivery Orders" description="Top agencies by Virtual Store spend" flush>
        <div className="overflow-x-auto border-t">
          <table className="w-full min-w-170 text-sm">
            <thead className="bg-muted/50">
              <tr className="text-left text-xs text-muted-foreground">
                <th className="py-2.5 pl-4 font-medium">Agency</th>
                <th className="py-2.5 text-right font-medium">Delivery orders</th>
                <th className="py-2.5 text-right font-medium">Purchases</th>
                <th className="py-2.5 text-right font-medium">Out of stock</th>
                <th className="py-2.5 pr-4 pl-6 font-medium">Latest IAR</th>
              </tr>
            </thead>
            <tbody>
              {d.agencyOrders.map((a) => (
                <tr key={a.id} className="border-t">
                  <td className="max-w-72 truncate py-2.5 pl-4" title={a.name}>
                    {a.name}
                  </td>
                  <td className="py-2.5 text-right tabular-nums">{formatCount(a.deliveryOrders)}</td>
                  <td className="py-2.5 text-right font-semibold tabular-nums">{pesoCompact(a.purchases)}</td>
                  <td className="py-2.5 text-right tabular-nums">{formatCount(a.outOfStock)}</td>
                  <td className="py-2.5 pr-4 pl-6 whitespace-nowrap">
                    <span className={a.latestIar.signed ? "text-foreground" : "text-amber-700"}>
                      {a.latestIar.signed ? "Signed" : "Pending"}
                    </span>
                    <span className="text-muted-foreground"> · {formatAwardDate(a.latestIar.date)}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      {/* Footer */}
      <p className="px-1 text-xs text-gray-500">
        Data as of {formatAwardDate(asOfDate(fy))} · Source: Virtual Store orders, IAR and FACT integration. External
        benchmarks are indicative only · SAMPLE DATA, not official PhilGEPS or PS-DBM values.
      </p>
    </div>
  )
}
