import { FileText, Filter, Landmark, Tag, TrendingUp } from "lucide-react"

import { TrendChart } from "@/components/analytics/charts"
import { SERIES } from "@/components/analytics/palette"
import { change, KpiGrid, KpiTile, pct, pesoCompact, SectionCard } from "@/components/analytics/ui"
import { formatAwardDate, formatCount } from "@/components/ocds/format"
import { Card } from "@/components/ui/card"
import { asOfDate } from "@/lib/analytics-mock"
import { CATALOGUE, getBuyerOptions, getEmarketplaceSummary, parseEmpFilter } from "@/lib/emarketplace-data"
import { getFiscalYears, resolveFiscalYear } from "@/lib/ocds-fiscal-years"
import { getRegions } from "@/lib/ocds-regions"
import { cn } from "@/lib/utils"
import { EmpFilters } from "./_components/emp-filters"
import { MostOrderedItems } from "./_components/items-table"

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>

export default async function EmarketplaceAnalytics({ searchParams }: { searchParams: SearchParams }) {
  const [params, fiscalYears, regions] = await Promise.all([searchParams, getFiscalYears(), getRegions()])
  const fiscalYear = resolveFiscalYear(params.fy, fiscalYears)
  const agencies = await getBuyerOptions(fiscalYear)
  const filter = parseEmpFilter(
    params,
    fiscalYear,
    regions.map((r) => r.code),
    agencies.map((a) => a.code)
  )
  const s = await getEmarketplaceSummary(filter)
  const fy = filter.fiscalYear
  const f = s.fulfillment
  const newUploads = s.uploads.filter((u) => u.isNew).length

  // Savings: overall, and for the bulk items (largest quantities) that have a reference price.
  const withRef = s.items.filter((i) => i.savings)
  const bulk = [...withRef].sort((a, b) => b.quantity - a.quantity).slice(0, 5)
  const bulkSaved = bulk.reduce((a, i) => a + i.savings!.amount, 0)
  const bulkMarket = bulk.reduce((a, i) => a + i.reference! * i.quantity, 0)
  const savingsRows = [...s.items].sort((a, b) => b.value - a.value).slice(0, 5)

  const csvRows: (string | number)[][] = [
    ["Summary", "Active catalogue items", s.activeItems],
    ["Summary", "Orders placed", s.orders],
    ["Summary", "Total transaction value (PHP)", Math.round(s.transactionValue)],
    ["Summary", "Active buyer agencies", s.activeBuyers],
    ["Summary", "Orders delayed", s.delayed],
    ["Fulfillment", "Delivered", f.delivered],
    ["Fulfillment", "Delivered and paid", f.paid],
    ...s.monthly.filter((m) => m.value !== null).map((m) => ["Transaction value by month (PHP)", m.month, m.value ?? 0]),
    ...s.items.map((i) => ["Orders by item", `${i.code} ${i.name}`, i.orders]),
    ...s.utilization.agencies.map((a) => ["Actual vs APP (PHP)", a.name, `${Math.round(a.actual)} / ${Math.round(a.planned)}`]),
  ]

  return (
    <div className="flex flex-col gap-5">
      {/* Header and key figures */}
      <Card className="gap-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-xl font-semibold tracking-tight text-[#313D85]">eMarketplace Analytics</h1>
            <p className="text-sm text-muted-foreground">
              Catalogue, orders, fulfillment, savings and budget utilization across buyer agencies.
            </p>
          </div>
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
            label="Active Catalogue Items"
            value={formatCount(s.activeItems)}
            caption={s.itemsAddedThisQuarter ? `+${formatCount(s.itemsAddedThisQuarter)} this quarter` : "Selected item"}
          />
          <KpiTile
            tone="plain"
            label="Orders Placed"
            value={formatCount(s.orders)}
            delta={s.ordersPriorYear ? { value: change(s.orders, s.ordersPriorYear), label: "vs last year" } : undefined}
          />
          <KpiTile tone="green" label="Total Transaction Value" value={pesoCompact(s.transactionValue)} caption="Gross amount" />
          <KpiTile
            tone="violet"
            label="Active Buyer Agencies"
            value={formatCount(s.activeBuyers)}
            caption={`${pct(s.activeBuyers / Math.max(1, s.activeAgencies), 0)} of active agencies`}
          />
          <KpiTile
            tone="red"
            label="Orders Delayed"
            value={formatCount(s.delayed)}
            caption={`${pct(s.delayed / Math.max(1, f.checkouts))} of checkouts`}
          />
        </KpiGrid>
      </Card>

      {/* Filters */}
      <EmpFilters
        agency={filter.agency}
        agencies={agencies}
        item={filter.item}
        items={CATALOGUE.map((i) => ({ code: i.code, name: i.name }))}
        region={filter.region}
        regions={regions}
        fiscalYear={fy}
        fiscalYears={fiscalYears}
        csv={{ filename: `emarketplace-fy${fy}.csv`, header: ["Section", "Item", "Value"], rows: csvRows }}
      />

      {/* Transaction value trend + fulfillment */}
      <div className="grid gap-5 lg:grid-cols-5">
        <SectionCard
          className="lg:col-span-3"
          icon={TrendingUp}
          title="Total Transaction Value by Month"
          description={`Gross amount (BR-DA-012) · ${fy} vs ${fy - 1}`}
        >
          <TrendChart
            data={s.monthly}
            xKey="month"
            format="peso"
            height={300}
            series={[
              { key: "value", label: String(fy), color: SERIES.blue, variant: "area" },
              { key: "priorValue", label: String(fy - 1), color: SERIES.orange, dashed: true },
            ]}
          />
        </SectionCard>

        <SectionCard
          className="lg:col-span-2"
          icon={Filter}
          title="Fulfillment Efficiency"
          description="Delivered and paid vs. checkouts"
        >
          <div className="space-y-3">
            {[
              { label: "Checkouts", value: f.checkouts, color: "bg-[#93c5fd]" },
              { label: "Delivered", value: f.delivered, color: "bg-[#0088FE]" },
              { label: "Delivered and paid", value: f.paid, color: "bg-[#15803d]" },
            ].map((step, i) => (
              <div key={step.label} className="space-y-1">
                <div className="flex items-baseline justify-between text-sm">
                  <span>{step.label}</span>
                  <span className="tabular-nums">
                    <span className="font-semibold">{formatCount(step.value)}</span>
                    {i > 0 && (
                      <span className="text-xs text-muted-foreground"> {pct(step.value / Math.max(1, f.checkouts))}</span>
                    )}
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn("h-full rounded-full", step.color)}
                    style={{ width: `${(step.value / Math.max(1, f.checkouts)) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <p className="mt-5 text-sm font-semibold">Top delay reasons</p>
          <ul className="mt-1 divide-y text-sm">
            {f.delays.map((d) => (
              <li key={d.label} className="flex items-center justify-between gap-3 py-2.5">
                <span>{d.label}</span>
                <span className="font-semibold tabular-nums">{formatCount(d.value)}</span>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>

      {/* Most ordered items + savings */}
      <div className="grid gap-5 lg:grid-cols-2">
        <MostOrderedItems items={s.items.map((i) => ({ code: i.code, name: i.name, orders: i.orders, value: i.value }))} />

        <SectionCard
          icon={Tag}
          title="Savings"
          description="Formula from the shared KPI dictionary (BR-OD-019); hidden when the reference price is missing"
        >
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-green-100 bg-green-50/70 px-3 py-2.5">
              <p className="text-xs text-gray-600">Catalogue vs. open market</p>
              <p className="text-xl font-semibold text-green-700 tabular-nums">{withRef.length ? pct(s.savings.rate) : "—"}</p>
              <p className="text-xs text-gray-500">{pesoCompact(s.savings.amount)} saved</p>
            </div>
            <div className="rounded-lg border border-blue-100 bg-blue-50/70 px-3 py-2.5">
              <p className="text-xs text-gray-600">Bulk items vs. open market</p>
              <p className="text-xl font-semibold text-blue-700 tabular-nums">{bulkMarket ? pct(bulkSaved / bulkMarket) : "—"}</p>
              <p className="text-xs text-gray-500">Top {bulk.length} items by quantity · live from orders</p>
            </div>
          </div>
          <ul className="mt-3 divide-y text-sm">
            {savingsRows.map((i) => (
              <li key={i.code} className="grid grid-cols-[1fr_auto_4.5rem] items-center gap-3 py-2.5">
                <span className="truncate" title={i.name}>
                  {i.name}
                </span>
                <span className="text-right text-muted-foreground tabular-nums">{pesoCompact(i.value)}</span>
                {i.savings ? (
                  <span className="text-right font-semibold text-green-700 tabular-nums">{pct(i.savings.rate)}</span>
                ) : (
                  <span className="text-right text-xs text-muted-foreground" title="No open-market reference price">
                    Withheld
                  </span>
                )}
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>

      {/* Budget utilization + uploads */}
      <div className="grid gap-5 lg:grid-cols-5">
        <SectionCard
          className="lg:col-span-3"
          icon={Landmark}
          title="Budget Utilization by Agency"
          description="APP allocation vs. actual eMarketplace spend"
          flush
        >
          <div className="overflow-x-auto border-t">
            <table className="w-full min-w-130 text-sm">
              <thead className="bg-muted/50">
                <tr className="text-left text-xs text-muted-foreground">
                  <th className="py-2.5 pl-4 font-medium">Agency</th>
                  <th className="py-2.5 text-right font-medium">APP</th>
                  <th className="py-2.5 text-right font-medium">Actual</th>
                  <th className="w-[34%] py-2.5 pr-4 pl-6 font-medium">Utilization</th>
                </tr>
              </thead>
              <tbody>
                {s.utilization.agencies.map((a) => {
                  const rate = a.planned ? a.actual / a.planned : 0
                  return (
                    <tr key={a.id} className="border-t">
                      <td className="max-w-64 truncate py-2.5 pl-4" title={a.name}>
                        {a.name}
                      </td>
                      <td className="py-2.5 text-right tabular-nums">{pesoCompact(a.planned)}</td>
                      <td className="py-2.5 text-right tabular-nums">{pesoCompact(a.actual)}</td>
                      <td className="py-2.5 pr-4 pl-6">
                        <div className="flex items-center gap-3">
                          <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden>
                            <span
                              className={cn("block h-full rounded-full", rate < 0.5 ? "bg-[#f97316]" : "bg-[#0088FE]")}
                              style={{ width: `${Math.min(1, rate) * 100}%` }}
                            />
                          </span>
                          <span className="w-10 text-right font-semibold tabular-nums">{pct(rate, 0)}</span>
                        </div>
                      </td>
                    </tr>
                  )
                })}
                {!s.utilization.agencies.length && (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-muted-foreground">
                      No APP-CSE for the selected filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <p className="border-t px-4 py-2.5 text-xs text-muted-foreground">Orange: below 50% of the APP allocation.</p>
        </SectionCard>

        <SectionCard
          className="lg:col-span-2"
          icon={FileText}
          title="Recent Document Uploads"
          action={
            newUploads > 0 && (
              <span
                className="flex size-6 items-center justify-center rounded-full bg-[#1d4ed8] text-xs font-semibold text-white"
                aria-label={`${newUploads} new uploads`}
              >
                {newUploads}
              </span>
            )
          }
        >
          <ul className="divide-y text-sm">
            {s.uploads.slice(0, 5).map((u) => (
              <li key={u.id} className="flex items-start gap-3 py-2.5">
                <FileText className={cn("mt-0.5 size-4 shrink-0", u.isNew ? "text-[#1d4ed8]" : "text-muted-foreground")} aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className={cn("leading-snug", u.isNew && "font-semibold")}>{u.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {u.kind} · {formatAwardDate(u.uploadedOn)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>

      {/* Footer */}
      <p className="px-1 text-xs text-gray-500">
        Data as of {formatAwardDate(asOfDate(fy))} · Source: eMarketplace orders, checkouts, deliveries and payments; APP
        module · SAMPLE DATA, not official PhilGEPS or PS-DBM values.
      </p>
    </div>
  )
}
