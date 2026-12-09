import Link from "next/link"

import { ConicPie, GroupedColumns, KpiCard, OD, Panel, peso } from "@/components/analytics/od"
import { OdFilterBar } from "@/components/analytics/od-filter-bar"
import { change } from "@/components/analytics/ui"
import { formatAwardDate } from "@/components/ocds/format"
import { asOfDate } from "@/lib/analytics-mock"
import { CATALOGUE } from "@/lib/emarketplace-data"
import { getFiscalYears, resolveFiscalYear } from "@/lib/ocds-fiscal-years"
import { getRegions } from "@/lib/ocds-regions"
import { getPriceSearchData, getStoreSummary, parseStoreFilter } from "@/lib/virtual-store-data"
import { PriceSearch } from "./_components/price-search"

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>

const fmt = (n: number) => n.toLocaleString("en-US")
const pct1 = (ratio: number) => `${(ratio * 100).toFixed(1)}%`

/** Heatmap steps: [from %, background, text, legend tip]. */
const STEPS = [
  [0, "#EEF2F8", "#17233A", "Under 25%"],
  [25, "#C9D5E8", "#17233A", "25–34%"],
  [35, "#8FA3C2", "#17233A", "35–44%"],
  [45, "#4A6898", "#FFFFFF", "45–54%"],
  [55, "#1B355B", "#FFFFFF", "55% or more"],
] as const
const stepOf = (v: number) => STEPS.findLast((s) => v >= s[0]) ?? STEPS[0]

const feedTime = (iso: string) =>
  new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Manila",
  })

export default async function VirtualStoreAnalytics({ searchParams }: { searchParams: SearchParams }) {
  const [params, fiscalYears, regions] = await Promise.all([searchParams, getFiscalYears(), getRegions()])
  const fiscalYear = resolveFiscalYear(params.fy, fiscalYears)
  const filter = parseStoreFilter(
    params,
    fiscalYear,
    regions.map((r) => r.code)
  )
  const [s, search] = await Promise.all([getStoreSummary(filter), getPriceSearchData(filter)])
  const fy = filter.fiscalYear
  const regionName = Object.fromEntries(regions.map((r) => [r.code, r.name]))
  const item = CATALOGUE.find((i) => i.code === filter.item)

  const purchaseChange = s.purchasesPriorYear ? change(s.purchases, s.purchasesPriorYear) : null
  const listingsTotal = s.availability.reduce((a, x) => a + x.value, 0)

  /** Same page with the region toggled (clicking the selected region clears it). */
  const regionHref = (code: string) => {
    const q = new URLSearchParams()
    if (params.fy) q.set("fy", String(fy))
    if (filter.item) q.set("item", filter.item)
    if (filter.region !== code) q.set("region", code)
    const qs = q.toString()
    return `/virtual-store-analytics${qs ? `?${qs}` : ""}#hm-h`
  }

  const heat = s.heatmap.map((r) => {
    const values = r.months.slice(0, s.months.length).map((v) => Math.round((v ?? 0) * 100))
    return {
      code: r.region,
      name: regionName[r.region] ?? r.region,
      values,
      avg: Math.round(values.reduce((a, b) => a + b, 0) / Math.max(1, values.length)),
    }
  })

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
            Virtual Store Analytics
          </h1>
          <p className="m-0 text-[13px] leading-5 text-[#667085]">
            Store purchases, delivery orders, utilization, unmet demand and price benchmarking.
          </p>
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3">
          <KpiCard
            tone="blue"
            label="Product Listings"
            value={fmt(s.listings)}
            caption={item ? item.name : "Items in the store"}
          />
          <KpiCard label="Purchase / Delivery Orders" value={fmt(s.orders)} caption="Agency delivery orders this year" />
          <KpiCard
            tone="green"
            label="Total Purchases"
            value={peso(s.purchases)}
            caption={filter.region ? regionName[filter.region] : "All agencies"}
          />
          <KpiCard
            tone="gold"
            label="Agencies Using the Store"
            value={fmt(s.agenciesUsing)}
            caption={`${pct1(s.agenciesUsing / Math.max(1, s.agenciesWithPlan))} of agencies with an APP-CSE`}
          />
        </div>
      </section>

      {/* Hero: total purchases and plan use */}
      <section aria-label="Total purchases" className="rounded-xl bg-[#17233A] text-white">
        <div className="flex flex-wrap items-center gap-x-10 gap-y-6 px-6 py-7 sm:px-8">
          <div className="flex flex-[1_1_360px] flex-col gap-1.5">
            <span className="inline-flex h-6 items-center self-start rounded-full bg-[#DE9E36] px-2.5 text-[11px] font-bold tracking-[0.06em] text-[#17233A]">
              TOTAL PURCHASES · FY {fy}
            </span>
            <span className="text-[44px] leading-13 font-bold tabular-nums">{peso(s.purchases)}</span>
            {purchaseChange !== null && (
              <span className="flex items-center gap-2 text-sm text-white/85">
                <span
                  className="inline-flex h-6 items-center gap-1 rounded bg-white/12 px-2 font-bold"
                  style={{ color: purchaseChange >= 0 ? "#9FE0BF" : "#F6B3C3" }}
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden
                  >
                    {purchaseChange >= 0 ? (
                      <path d="m22 7-8.5 8.5-5-5L2 17M16 7h6v6" />
                    ) : (
                      <path d="m22 17-8.5-8.5-5 5L2 7M16 17h6v-6" />
                    )}
                  </svg>
                  {purchaseChange >= 0 ? "+" : "−"}
                  {pct1(Math.abs(purchaseChange))}
                </span>
                vs last year
              </span>
            )}
          </div>
          <div className="flex flex-[1_1_360px] flex-col gap-2.5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-sm text-white/85">Share of the APP-CSE plan used through the store</span>
              <strong className="text-2xl tabular-nums">{pct1(s.utilization)}</strong>
            </div>
            <div
              role="img"
              aria-label={`${pct1(s.utilization)} of the APP-CSE plan used`}
              className="h-3 rounded-full bg-white/14"
            >
              <div className="h-3 rounded-full bg-[#DE9E36]" style={{ width: `${Math.min(100, s.utilization * 100)}%` }} />
            </div>
            <span className="text-xs text-white/70">
              Store purchases against the full-year APP-CSE plan of all buying agencies
            </span>
          </div>
        </div>
      </section>

      {/* Utilization heatmap */}
      <Panel
        id="hm-h"
        title="Utilization by Region and Month"
        subtitle="Store purchases as a share of the monthly APP-CSE plan (%) · follows the Region filter"
        action={
          <div className="flex items-center gap-1 text-xs text-[#475467]">
            <span className="mr-1">Lower</span>
            {STEPS.map((st) => (
              <span
                key={st[3]}
                title={st[3]}
                className="box-border h-3 w-5.5 rounded-[3px]"
                style={{ background: st[1], border: st[0] === 0 ? "1px solid #D7DCE3" : undefined }}
              />
            ))}
            <span className="ml-1">Higher</span>
          </div>
        }
        bodyClassName="overflow-x-auto px-5 pt-4 pb-5"
      >
        <div
          role="table"
          aria-label="Utilization percent by region and month"
          className="grid min-w-215 gap-0.75"
          style={{ gridTemplateColumns: `120px repeat(${s.months.length}, minmax(0, 1fr)) 64px` }}
        >
          <div role="row" className="contents">
            <span role="columnheader" className="pb-1 text-xs font-semibold text-[#475467]">
              Region
            </span>
            {s.months.map((m) => (
              <span key={m} role="columnheader" className="pb-1 text-center text-xs font-semibold text-[#475467]">
                {m}
              </span>
            ))}
            <span role="columnheader" className="pb-1 text-center text-xs font-semibold text-[#475467]">
              Avg.
            </span>
          </div>
          {heat.map((r) => {
            const on = filter.region === r.code
            const dim = filter.region !== null && !on
            return (
              <div key={r.code} role="row" className="contents">
                <span role="rowheader" className="flex items-center">
                  <Link
                    href={regionHref(r.code)}
                    scroll={false}
                    aria-current={on ? "true" : undefined}
                    title={on ? `Show all regions` : `Filter to ${r.name}`}
                    className="box-border flex h-8 w-full items-center rounded-md border px-2 text-[13px] font-semibold text-[#17233A] no-underline hover:bg-[#F2F4F7]"
                    style={on ? { background: "#E9EEF6", borderColor: OD.navy } : { borderColor: "transparent" }}
                  >
                    {r.name}
                  </Link>
                </span>
                {r.values.map((v, i) => {
                  const [, bg, color] = stepOf(v)
                  return (
                    <span
                      key={s.months[i]}
                      role="cell"
                      title={`${r.name}, ${s.months[i]}: ${v}% of plan`}
                      className="flex h-8 items-center justify-center rounded text-xs font-semibold tabular-nums"
                      style={{
                        background: bg,
                        color,
                        opacity: dim ? 0.35 : 1,
                        boxShadow: on ? "inset 0 0 0 2px #DE9E36" : undefined,
                      }}
                    >
                      {v}
                    </span>
                  )
                })}
                <span
                  role="cell"
                  title={`${r.name} average: ${r.avg}%`}
                  className="flex h-8 items-center justify-center text-[13px] font-bold text-[#17233A] tabular-nums"
                  style={{ opacity: dim ? 0.35 : 1 }}
                >
                  {r.avg}%
                </span>
              </div>
            )
          })}
        </div>
      </Panel>

      {/* Price search + delivery orders */}
      <div className="flex flex-wrap items-stretch gap-5">
        <PriceSearch
          key={filter.item ?? "all"}
          items={search.items}
          orders={search.orders}
          fiscalYear={fy}
          initialQuery={item?.name ?? "Bond paper"}
        />
        <Panel
          id="af-h"
          title="Actual vs Fulfilled Delivery Orders"
          subtitle={`${pct1(s.fulfilledRate)} of agency delivery orders fulfilled · ${fmt(s.outOfStockOrders)} out of stock`}
          action={
            <div className="flex flex-wrap gap-3.5 text-xs text-[#475467]">
              {[
                ["Ordered", "#A9BBD8"],
                ["Fulfilled", OD.navy],
                ["Out of stock", OD.crimson],
              ].map(([label, color]) => (
                <span key={label} className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-xs" style={{ background: color }} aria-hidden />
                  {label}
                </span>
              ))}
            </div>
          }
          className="flex-[2_1_560px]"
          bodyClassName="px-5 pt-6 pb-5"
        >
          <GroupedColumns
            height={240}
            axisWidth={36}
            barWidth={11}
            labelWidth={36}
            ariaLabel={`Delivery orders per month: ${s.deliveryOrders
              .filter((d) => d.ordered !== null)
              .map((d) => `${d.month} ${fmt(d.ordered ?? 0)} ordered, ${fmt(d.fulfilled ?? 0)} fulfilled`)
              .join("; ")}`}
            series={[
              { label: "Ordered", color: "#A9BBD8" },
              { label: "Fulfilled", color: OD.navy },
              { label: "Out of stock", color: OD.crimson },
            ]}
            data={s.deliveryOrders.map((d) => ({ label: d.month, values: [d.ordered, d.fulfilled, d.outOfStock] }))}
          />
        </Panel>
      </div>

      {/* Unmet demand + stock availability */}
      <div className="flex flex-wrap items-stretch gap-5">
        <Panel
          id="ud-h"
          title="Unmet Demand"
          subtitle="Ordered but out of stock · by value"
          className="flex-[1_1_460px]"
          bodyClassName="px-5 pt-1 pb-2"
        >
          <ol className="m-0 list-none p-0">
            {s.unmet.map((u, n) => (
              <li key={u.code} className="flex items-center gap-3 border-b border-[#F0F2F5] py-3 text-sm last:border-b-0">
                <span className="w-5 flex-none text-sm font-bold text-[#D9622B] tabular-nums">{n + 1}</span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="font-medium text-[#17233A]">{u.name}</span>
                  <span className="text-xs text-[#667085] tabular-nums">
                    {fmt(u.quantity)} {u.unit}
                  </span>
                </span>
                <strong className="flex-none text-right tabular-nums">{peso(u.value)}</strong>
              </li>
            ))}
          </ol>
        </Panel>

        <Panel
          id="sa-h"
          title="Stock Availability"
          subtitle={`${fmt(listingsTotal)} product listing${listingsTotal === 1 ? "" : "s"} by stock level`}
          className="flex-[1_1_460px]"
        >
          <div className="flex grow flex-wrap items-center gap-4">
            <ConicPie
              size={140}
              width={190}
              height={180}
              labelRadius={88}
              ariaLabel={s.availability
                .map((a) => `${a.label} ${fmt(a.value)} (${pct1(a.value / Math.max(1, listingsTotal))})`)
                .join(", ")}
              slices={s.availability.map((a, i) => ({
                value: a.value,
                color: a.color,
                // Label the two largest slices, as in the design.
                label: i < 2 ? `${Math.round((a.value / Math.max(1, listingsTotal)) * 100)}%` : undefined,
                labelColor: a.color === OD.gold ? "#8A5A12" : undefined,
              }))}
            />
            <div className="flex min-w-55 flex-[1_1_0] flex-col">
              {s.availability.map((a) => (
                <div
                  key={a.label}
                  className="flex items-center gap-2 border-b border-[#F0F2F5] py-2.5 text-sm last:border-b-0"
                >
                  <span className="size-2 flex-none rounded-full" style={{ background: a.color }} aria-hidden />
                  <span className="grow whitespace-nowrap">{a.label}</span>
                  <strong className="tabular-nums">{fmt(a.value)}</strong>
                  <span className="w-11 text-right text-[13px] text-[#667085] tabular-nums">
                    {pct1(a.value / Math.max(1, listingsTotal))}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Panel>
      </div>

      {/* Utilization per agency + IAR / FACT feed */}
      <div className="flex flex-wrap items-stretch gap-5">
        <Panel
          id="ua-h"
          title="Utilization per Agency"
          subtitle="Largest APP-CSE plans · store purchases vs plan"
          className="flex-[1_1_460px]"
          bodyClassName="flex flex-col gap-4 p-5"
        >
          {s.agencies.map((a) => {
            const p = Math.round((a.purchased / Math.max(1, a.planned)) * 100)
            return (
              <div key={a.id} className="flex flex-col gap-1.5">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-sm font-medium text-[#17233A]">{a.name}</span>
                  <span className="text-sm font-bold tabular-nums">{p}%</span>
                </div>
                <div className="h-2 rounded-full bg-[#F0F2F5]">
                  <div
                    className="h-2 rounded-full"
                    style={{ width: `${Math.min(100, p)}%`, background: p >= 45 ? OD.navy : "#4A6898" }}
                  />
                </div>
                <span className="text-xs text-[#667085] tabular-nums">
                  {peso(a.purchased)} of {peso(a.planned)} planned
                </span>
              </div>
            )
          })}
          {!s.agencies.length && <p className="m-0 text-sm text-[#667085]">No agencies with an APP-CSE plan.</p>}
        </Panel>

        <Panel
          id="fd-h"
          title="IAR and FACT Updates"
          subtitle="Inspection reports and payment postings"
          action={
            <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-[#E8F3EE] px-2 text-xs font-semibold text-[#236148]">
              <span className="size-1.5 rounded-full bg-[#2E7D5B]" aria-hidden />
              Integrated feed
            </span>
          }
          className="flex-[1_1_460px]"
          bodyClassName="px-5 py-0"
        >
          <ul className="m-0 list-none p-0">
            {search.updates.map((u) => {
              const iar = u.source === "IAR"
              return (
                <li
                  key={u.id}
                  className="flex gap-3 border-b border-[#F0F2F5] py-3 text-[13px] leading-4.75 last:border-b-0"
                >
                  <span
                    className="inline-flex h-6 w-12 flex-none items-center justify-center rounded text-[11px] font-bold tracking-[0.04em]"
                    style={iar ? { background: "#E9EEF6", color: OD.navy } : { background: "#E8F3EE", color: "#236148" }}
                  >
                    {u.source}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="text-[#17233A]">
                      {iar ? "Inspection and acceptance report received for" : "Payment posted for"}{" "}
                      <strong className="font-semibold text-[#1B355B]">{u.po}</strong>
                    </span>
                    <span className="text-[#667085]">{u.agency}</span>
                  </span>
                  <span className="flex-none whitespace-nowrap text-[#667085]">{feedTime(u.at)}</span>
                </li>
              )
            })}
            {!search.updates.length && <li className="py-6 text-center text-sm text-[#667085]">No updates yet.</li>}
          </ul>
        </Panel>
      </div>

      <p className="m-0 text-xs text-[#667085]">
        Source: PS-DBM Virtual Store, IAR and FACT records, APP-CSE submissions · Data as of{" "}
        {formatAwardDate(asOfDate(fy))}
      </p>
    </div>
  )
}
