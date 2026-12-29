"use client"

import { Search } from "lucide-react"
import { useMemo, useState } from "react"

import { formatAwardDate } from "@/components/ocds/format"
import { PO_STATUS_LABEL, type PurchaseOrder, type SearchItem } from "@/lib/virtual-store-data"

const php = (n: number) => `₱${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

/** Bar colours for store prices, oldest → latest year; the external price is gold. */
const YEAR_COLORS = ["#A9BBD8", "#4A6898", "#1B355B"]

/** Look up an item (name or UNSPSC code) or a PO number; store price by year vs the external price. */
export function PriceSearch({
  items,
  orders,
  fiscalYear,
  initialQuery,
}: {
  items: SearchItem[]
  orders: PurchaseOrder[]
  fiscalYear: number
  initialQuery: string
}) {
  const [q, setQ] = useState(initialQuery)

  const { po, item } = useMemo(() => {
    const needle = q.trim().toLowerCase()
    if (!needle) return { po: null, item: null }
    const po = needle.length >= 4 ? (orders.find((o) => o.number.toLowerCase().includes(needle)) ?? null) : null
    if (po) return { po, item: items.find((i) => i.code === po.lines[0]?.code) ?? null }
    return { po: null, item: items.find((i) => i.name.toLowerCase().includes(needle) || i.code.includes(needle)) ?? null }
  }, [q, items, orders])

  const latest = item?.prices.at(-1)
  const rows = item
    ? [
        ...item.prices.map((p, n) => ({
          label: String(p.year),
          value: p.price,
          color: YEAR_COLORS[YEAR_COLORS.length - item.prices.length + n] ?? YEAR_COLORS[0],
        })),
        ...(item.external ? [{ label: "External", value: item.external, color: "#DE9E36" }] : []),
      ]
    : []
  const max = Math.max(1, ...rows.map((r) => r.value))
  const diff = item?.external && latest ? latest.price / item.external - 1 : null

  return (
    <section
      aria-labelledby="ps-h"
      className="flex min-w-0 flex-[1_1_380px] flex-col overflow-hidden rounded-[10px] border border-[#D7DCE3] bg-white"
    >
      <div className="border-b border-[#E7EAF0] bg-[#F8F9FB] px-5 py-4">
        <h2 id="ps-h" className="m-0 text-[17px] leading-6 font-semibold text-[#17233A]">
          Price Search
        </h2>
        <span className="text-xs text-[#667085]">Find an item or a purchase order · store vs external price</span>
      </div>
      <div className="flex grow flex-col gap-4 p-5">
        <label className="box-border flex h-10 items-center gap-2 rounded-md border border-[#D7DCE3] px-3 focus-within:border-[#1B355B] focus-within:shadow-[0_0_0_3px_rgba(27,53,91,0.12)]">
          <Search className="size-4 flex-none text-[#667085]" aria-hidden />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Item name, UNSPSC or PO number"
            aria-label="Search item or purchase order"
            className="min-w-0 flex-auto border-0 bg-transparent text-sm text-[#17233A] outline-none"
          />
        </label>

        {po && (
          <p className="m-0 rounded-md bg-[#E9EEF6] px-3 py-2 text-xs leading-4.5 text-[#1B355B]">
            <strong className="font-semibold">{po.number}</strong> · {po.agency} · {formatAwardDate(po.date)} ·{" "}
            {PO_STATUS_LABEL[po.status]} · {php(po.total)}
          </p>
        )}

        {!item || !latest ? (
          <p className="m-0 py-6 text-center text-sm text-[#667085]">
            {q.trim() ? `No item or purchase order matches “${q.trim()}”.` : "Type an item name, UNSPSC code or PO number."}
          </p>
        ) : (
          <>
            <div className="flex flex-col gap-0.5">
              <span className="text-[15px] font-semibold text-[#17233A]">{item.name}</span>
              <span className="text-xs text-[#667085]">
                UNSPSC {item.code} · per {item.unit}
              </span>
            </div>
            <div className="flex flex-wrap items-end justify-between gap-3 rounded-lg border border-[#E7EAF0] bg-[#F8F9FB] p-3.5">
              <div className="flex flex-col">
                <span className="text-xs font-semibold text-[#667085]">Store price, {latest.year}</span>
                <span className="text-[28px] leading-8.5 font-bold text-[#17233A] tabular-nums">{php(latest.price)}</span>
              </div>
              {diff === null ? (
                <span className="inline-flex h-6.5 items-center rounded-full bg-[#F2F4F7] px-2.5 text-[13px] font-semibold text-[#475467]">
                  No external price
                </span>
              ) : (
                <span
                  className="inline-flex h-6.5 items-center rounded-full px-2.5 text-[13px] font-bold"
                  style={diff <= 0 ? { background: "#E8F3EE", color: "#236148" } : { background: "#FBEAEE", color: "#9E0031" }}
                >
                  {Math.round(Math.abs(diff) * 100)}% {diff <= 0 ? "below" : "above"} external price
                </span>
              )}
            </div>
            <div
              role="img"
              aria-label={rows.map((r) => `${r.label === "External" ? "external price" : `${r.label} store price`} ${php(r.value)}`).join(", ")}
              className="flex flex-col gap-2.5"
            >
              {rows.map((r) => (
                <div key={r.label} className="grid grid-cols-[70px_minmax(0,1fr)_76px] items-center gap-3 text-[13px]">
                  <span className="font-semibold text-[#475467]">{r.label}</span>
                  <div className="h-3 rounded-full bg-[#F0F2F5]">
                    <div className="h-3 rounded-full" style={{ width: `${(r.value / max) * 100}%`, background: r.color }} />
                  </div>
                  <strong className="text-right tabular-nums">{php(r.value)}</strong>
                </div>
              ))}
            </div>
            {fiscalYear > (item.prices.at(-1)?.year ?? fiscalYear) && (
              <span className="text-xs text-[#667085]">No store price recorded for {fiscalYear} yet.</span>
            )}
          </>
        )}
      </div>
    </section>
  )
}
