import {
  AreaLine,
  HBarChart,
  KpiCard,
  OD,
  Panel,
  peso,
} from "@/components/analytics/od"
import { OdFilterBar } from "@/components/analytics/od-filter-bar"
import { change } from "@/components/analytics/ui"
import { formatAwardDate } from "@/components/ocds/format"
import { asOfDate } from "@/lib/analytics-mock"
import { CATALOGUE, getBuyerOptions, getEmarketplaceSummary, parseEmpFilter } from "@/lib/emarketplace-data"
import { getFiscalYears, resolveFiscalYear } from "@/lib/ocds-fiscal-years"
import { getRegions } from "@/lib/ocds-regions"
import { MostOrderedItems } from "./_components/items-table"
import { RecentUploads } from "./_components/uploads"

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>

const fmt = (n: number) => n.toLocaleString("en-US")
const pct1 = (ratio: number) => `${(ratio * 100).toFixed(1)}%`
const pct0 = (ratio: number) => `${Math.round(ratio * 100)}%`

/** Plan-use colour: green ≥ 70%, blue 50–69%, gold below 50%. */
const useColor = (ratio: number) => (ratio >= 0.7 ? OD.green : ratio >= 0.5 ? "#4A6898" : OD.gold)

function PlanUseRow({ name, actual, planned }: { name: string; actual: number; planned: number }) {
  const ratio = actual / Math.max(1, planned)
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-semibold text-[#17233A]">{name}</span>
        <span className="text-base font-bold tabular-nums" style={{ color: ratio < 0.5 ? "#8A5A12" : "#17233A" }}>
          {pct0(ratio)}
        </span>
      </div>
      <div className="h-2.5 rounded-full bg-[#F0F2F5]">
        <div
          className="h-2.5 rounded-full"
          style={{ width: `${Math.min(100, ratio * 100)}%`, background: useColor(ratio) }}
        />
      </div>
      <span className="text-xs text-[#667085] tabular-nums">
        {peso(actual)} of {peso(planned)} planned
      </span>
    </div>
  )
}

function PlanUseLegend() {
  return (
    <div className="mt-auto flex flex-wrap gap-4 border-t border-[#E7EAF0] pt-3 text-xs text-[#475467]">
      {[
        ["70% or more of plan", OD.green],
        ["50–69%", "#4A6898"],
        ["Below 50%", OD.gold],
      ].map(([label, color]) => (
        <span key={label} className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-xs" style={{ background: color }} aria-hidden />
          {label}
        </span>
      ))}
    </div>
  )
}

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

  const valueChange = s.transactionValuePriorYear ? change(s.transactionValue, s.transactionValuePriorYear) : null
  const delayedTotal = f.delays.reduce((a, d) => a + d.value, 0)
  const monthsWithData = s.monthly.filter((m) => m.orders !== null)
  const peak = monthsWithData.reduce<(typeof monthsWithData)[number] | null>(
    (m, x) => (!m || (x.orders ?? 0) > (m.orders ?? 0) ? x : m),
    null
  )
  const catalogueShare = 1 - s.savings.rate
  const adoption = s.activeBuyers / Math.max(1, s.centralizedAgencies)
  const ringR = 15.9
  const ringC = 2 * Math.PI * ringR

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
              param: "agency",
              label: "Agency",
              value: filter.agency,
              allLabel: "All agencies",
              width: "200px",
              options: agencies,
            },
            {
              param: "item",
              label: "Item",
              value: filter.item,
              allLabel: "All items",
              width: "200px",
              options: CATALOGUE.map((i) => ({ code: i.code, name: i.name })),
            },
          ]}
        />
        <div className="flex min-w-0 flex-col gap-0.5">
          <h1 id="pg-h" className="m-0 text-[22px] leading-7.5 font-bold text-[#17233A]">
            eMarketplace Analytics
          </h1>
          <p className="m-0 text-[13px] leading-5 text-[#667085]">
            Catalogue, orders, fulfillment, savings and APP budget use by agency.
          </p>
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3">
          <KpiCard tone="blue" label="Active Catalogue Items" value={fmt(s.activeItems)} caption="Currently listed" />
          <KpiCard label="Orders Placed" value={fmt(s.orders)} caption="Checkouts this year" />
          <KpiCard
            tone="green"
            label="Total Transaction Value"
            value={peso(s.transactionValue)}
            caption={
              valueChange === null ? (
                "Gross, all orders"
              ) : (
                <>
                  <strong className="font-semibold" style={{ color: valueChange >= 0 ? OD.green : OD.crimson }}>
                    {valueChange >= 0 ? "+" : "−"}
                    {pct1(Math.abs(valueChange))}
                  </strong>{" "}
                  vs last year · gross, all orders
                </>
              )
            }
          />
          <KpiCard
            tone="gold"
            label="Active Buyer Agencies"
            value={fmt(s.activeBuyers)}
            caption={`${pct1(adoption)} of agencies buying via PS-DBM`}
          />
        </div>
      </section>

      {/* Fulfillment / delays / savings */}
      <div className="flex flex-wrap items-stretch gap-5">
        <Panel
          id="ff-h"
          title="Order Fulfillment"
          subtitle="Checkouts → delivered → paid"
          className="flex-[1_1_320px]"
          bodyClassName="flex grow flex-col gap-3.5 p-5"
        >
          <div
            role="img"
            aria-label={`Checkouts ${fmt(f.checkouts)}; delivered ${fmt(f.delivered)} (${pct1(f.delivered / Math.max(1, f.checkouts))}); paid ${fmt(f.paid)} (${pct1(f.paid / Math.max(1, f.checkouts))})`}
            className="flex flex-col gap-2"
          >
            {[
              { label: "Checkouts", v: f.checkouts, color: OD.navy },
              { label: "Delivered", v: f.delivered, color: "#3A5683" },
              { label: "Paid", v: f.paid, color: "#6E86AD" },
            ].map((b) => (
              <div
                key={b.label}
                className="box-border flex h-8.5 items-center rounded-md px-3 text-[13px] font-semibold whitespace-nowrap text-white tabular-nums"
                style={{ width: `${(b.v / Math.max(1, f.checkouts)) * 100}%`, background: b.color }}
              >
                {b.label} · {fmt(b.v)}
              </div>
            ))}
          </div>
          <div className="mt-auto grid grid-cols-2 gap-3 border-t border-[#E7EAF0] pt-3.5">
            {[
              { label: "Delivered", v: f.delivered / Math.max(1, f.checkouts), note: `avg ${Math.round(f.daysToDeliver)} days after checkout` },
              { label: "Paid", v: f.paid / Math.max(1, f.checkouts), note: `avg ${Math.round(f.daysToPay)} days after delivery` },
            ].map((x) => (
              <div key={x.label} className="flex flex-col gap-0.5">
                <span className="text-xs font-semibold text-[#667085]">{x.label}</span>
                <span className="text-[22px] leading-7 font-bold tabular-nums">{pct1(x.v)}</span>
                <span className="text-xs text-[#667085]">{x.note}</span>
              </div>
            ))}
          </div>
        </Panel>

        <Panel
          id="dr-h"
          title="Delay Reasons"
          subtitle={`${fmt(delayedTotal)} orders past their delivery or payment due date`}
          className="flex-[1_1_320px]"
          bodyClassName="px-5 py-4"
        >
          <HBarChart
            rows={f.delays}
            color={OD.gold}
            barHeight={16}
            labelColumn="minmax(120px, 170px)"
          />
        </Panel>

        <Panel
          id="sv-h"
          title="Procurement Savings"
          subtitle="Catalogue (bulk) price vs open-market price"
          className="flex-[1_1_320px]"
          bodyClassName="flex grow flex-col gap-4.5 p-5"
        >
          <div className="flex flex-col">
            <span className="text-[40px] leading-11.5 font-bold text-[#2E7D5B] tabular-nums">{pct1(s.savings.rate)}</span>
            <span className="text-sm text-[#344054]">
              <strong className="font-semibold">{peso(s.savings.amount)}</strong> saved against open-market prices
            </span>
          </div>
          <div
            role="img"
            aria-label={`Open-market price 100 percent, catalogue price ${Math.round(catalogueShare * 100)} percent`}
            className="flex flex-col gap-2.5"
          >
            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-[13px]">
                <span className="text-[#475467]">Open-market price</span>
                <strong>100%</strong>
              </div>
              <div className="h-3 rounded-full bg-[#D3DDEC]" />
            </div>
            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-[13px]">
                <span className="text-[#475467]">Catalogue price</span>
                <strong>{pct0(catalogueShare)}</strong>
              </div>
              <div className="relative h-3 rounded-full bg-[#F0F2F5]">
                <div className="h-3 rounded-full bg-[#1B355B]" style={{ width: `${catalogueShare * 100}%` }} />
                <span
                  className="absolute -top-0.5 -bottom-0.5 right-0 box-border rounded-r-full border-[1.5px] border-dashed border-[#2E7D5B]"
                  style={{ left: `${catalogueShare * 100}%` }}
                />
              </div>
            </div>
            <span className="self-end text-xs font-semibold text-[#2E7D5B]">Dashed segment = saving</span>
          </div>
          <p className="m-0 mt-auto text-xs leading-4.5 text-[#667085]">
            Based on {s.savings.covered} of {s.savings.itemCount} items with a reference price. Items without one are left
            out.
          </p>
        </Panel>
      </div>

      {/* Volume + uploads */}
      <div className="flex flex-wrap items-stretch gap-5">
        <Panel
          id="ov-h"
          title="Order Volume"
          subtitle={`Orders placed per month, FY ${fy}`}
          className="flex-[3_1_560px]"
          bodyClassName="px-5 pt-6 pb-5"
          action={
            peak && (
              <span className="text-[13px] text-[#475467]">
                Peak:{" "}
                <strong className="text-[#17233A] tabular-nums">
                  {peak.month} · {fmt(peak.orders ?? 0)}
                </strong>
              </span>
            )
          }
        >
          <AreaLine
            ariaLabel={`Orders placed per month, FY ${fy}`}
            valueLabel="orders"
            labels={s.monthly.map((m) => m.month)}
            values={s.monthly.map((m) => m.orders)}
          />
        </Panel>

        <RecentUploads uploads={s.uploads} />
      </div>

      {/* Most ordered */}
      <section aria-labelledby="mo-h" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="mo-h" className="m-0 text-[17px] leading-6 font-semibold">
            Most Ordered Items
          </h2>
          <span className="text-[13px] text-[#667085]">Specific catalogue items by UNSPSC code</span>
        </div>
        <MostOrderedItems
          key={`${fy}-${filter.region}-${filter.agency}-${filter.item}`}
          items={s.items.map(({ code, name, unit, catalogue, orders, quantity, value, savings }) => ({
            code,
            name,
            unit,
            catalogue,
            orders,
            quantity,
            value,
            savings,
          }))}
        />
      </section>

      {/* APP utilization */}
      <div className="flex flex-wrap items-stretch gap-5">
        <Panel
          id="ap-h"
          title="APP Budget Utilization by Agency Classification"
          subtitle="Actual orders against the APP-CSE plan"
          className="flex-[1_1_420px]"
          bodyClassName="flex grow flex-col gap-4 p-5"
        >
          {s.utilization.byType.map((t) => (
            <PlanUseRow key={t.code} name={t.label} actual={t.actual} planned={t.planned} />
          ))}
          <PlanUseLegend />
        </Panel>

        <Panel
          id="apb-h"
          title="Largest Buyer Agencies"
          subtitle="Actual orders against each agency's APP-CSE plan"
          className="flex-[1_1_420px]"
          bodyClassName="flex grow flex-col gap-4 p-5"
        >
          {s.utilization.agencies.map((a) => (
            <PlanUseRow key={a.id} name={a.name} actual={a.actual} planned={a.planned} />
          ))}
          {!s.utilization.agencies.length && (
            <p className="m-0 py-6 text-center text-sm text-[#667085]">No buyer agencies for the selected filters.</p>
          )}
          <PlanUseLegend />
        </Panel>
      </div>

      {/* Suppliers + adoption */}
      <div className="flex flex-wrap items-stretch gap-5">
        <Panel
          id="sp-h"
          title="Supplier Performance"
          subtitle="Delivery record of the most-used suppliers"
          className="flex-[3_1_520px]"
          bodyClassName="p-0"
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-105 border-collapse text-sm">
              <thead>
                <tr className="text-left">
                  <th scope="col" className="border-b border-[#E7EAF0] py-3 pr-3 pl-5 text-xs font-semibold text-[#475467]">
                    Supplier
                  </th>
                  <th scope="col" className="border-b border-[#E7EAF0] p-3 text-xs font-semibold text-[#475467]">
                    Orders
                  </th>
                  <th scope="col" className="w-[34%] border-b border-[#E7EAF0] p-3 text-xs font-semibold text-[#475467]">
                    On-time Delivery
                  </th>
                  <th scope="col" className="border-b border-[#E7EAF0] py-3 pr-5 pl-3 text-xs font-semibold text-[#475467]">
                    Avg. Days
                  </th>
                </tr>
              </thead>
              <tbody>
                {s.suppliers.map((sup) => (
                  <tr key={sup.name} className="hover:bg-[#F8F9FB]">
                    <td className="border-b border-[#F0F2F5] py-2.5 pr-3 pl-5 font-semibold text-[#1B355B]">{sup.name}</td>
                    <td className="border-b border-[#F0F2F5] px-3 py-2.5 tabular-nums">{fmt(sup.orders)}</td>
                    <td className="border-b border-[#F0F2F5] px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 grow rounded-full bg-[#F0F2F5]">
                          <div
                            className="h-1.5 rounded-full"
                            style={{ width: `${sup.onTime * 100}%`, background: sup.onTime >= 0.8 ? OD.green : OD.gold }}
                          />
                        </div>
                        <strong className="w-9 text-[13px] tabular-nums">{pct0(sup.onTime)}</strong>
                      </div>
                    </td>
                    <td className="border-b border-[#F0F2F5] py-2.5 pr-5 pl-3 text-[#475467] tabular-nums">
                      {Math.round(sup.avgDays)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel
          id="ba-h"
          title="Buyer Adoption"
          subtitle="Agencies with an APP-CSE that placed at least one order"
          className="flex-[2_1_340px]"
          bodyClassName="flex grow flex-wrap items-center justify-center gap-6 p-5"
        >
          <svg viewBox="0 0 36 36" className="size-35 flex-none" role="img" aria-label={`${pct1(adoption)} of agencies with an APP-CSE placed an order`}>
            <circle cx="18" cy="18" r={ringR} fill="none" stroke="#E7EAF0" strokeWidth="3.5" />
            <circle
              cx="18"
              cy="18"
              r={ringR}
              fill="none"
              stroke={OD.navy}
              strokeWidth="3.5"
              strokeDasharray={`${(adoption * ringC).toFixed(2)} ${ringC.toFixed(2)}`}
              transform="rotate(-90 18 18)"
            />
            <text x="18" y="20.5" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#17233A">
              {pct1(adoption)}
            </text>
          </svg>
          <div className="flex flex-[1_1_180px] flex-col">
            {[
              { label: "Agencies with an APP-CSE", v: s.centralizedAgencies },
              { label: "Ordering agencies", v: s.activeBuyers },
              { label: "First-time buyers", v: s.firstTimeBuyers, color: OD.green },
            ].map((r) => (
              <div key={r.label} className="flex justify-between border-b border-[#F0F2F5] py-2.25 text-sm last:border-b-0">
                <span className="text-[#475467]">{r.label}</span>
                <strong className="tabular-nums" style={{ color: r.color }}>
                  {fmt(r.v)}
                </strong>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <p className="m-0 text-xs text-[#667085]">
        Source: PS-DBM Virtual Store orders, E-Catalogue, APP-CSE submissions · Data as of {formatAwardDate(asOfDate(fy))}
      </p>
    </div>
  )
}
