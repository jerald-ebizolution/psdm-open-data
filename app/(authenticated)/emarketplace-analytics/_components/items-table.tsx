"use client"

import { Download, Search } from "lucide-react"
import { useMemo, useState } from "react"

import { peso } from "@/components/analytics/od"
import { downloadCsv } from "@/components/ocds/csv"
import { type CatalogueItemStats } from "@/lib/emarketplace-data"
import { cn } from "@/lib/utils"

type Item = Pick<CatalogueItemStats, "code" | "name" | "unit" | "catalogue" | "orders" | "quantity" | "value" | "savings">

const SORTS = [
  { key: "orders", label: "Most ordered" },
  { key: "value", label: "Highest value" },
  { key: "savings", label: "Biggest savings" },
] as const
type Sort = (typeof SORTS)[number]["key"]

const TOP = 10
const fmt = (n: number) => n.toLocaleString("en-US")
const php = (n: number) => `₱${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export function MostOrderedItems({ items }: { items: Item[] }) {
  const [sort, setSort] = useState<Sort>("orders")
  const [q, setQ] = useState("")
  const [all, setAll] = useState(false)

  const sorted = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const key = (i: Item) => (sort === "savings" ? (i.savings?.amount ?? -1) : i[sort])
    return items
      .filter((i) => !needle || i.name.toLowerCase().includes(needle) || i.code.includes(needle))
      .sort((a, b) => key(b) - key(a))
  }, [items, q, sort])
  const rows = all ? sorted : sorted.slice(0, TOP)
  const maxOrders = Math.max(1, ...items.map((i) => i.orders))

  const exportCsv = () =>
    downloadCsv(
      "most-ordered-items.csv",
      ["Rank", "Item", "UNSPSC", "Orders", "Quantity", "Unit", "Value (PHP)", "Catalogue price (PHP)", "Savings rate", "Savings (PHP)"],
      sorted.map((i, n) => [
        n + 1,
        i.name,
        i.code,
        i.orders,
        i.quantity,
        i.unit,
        Math.round(i.value),
        i.catalogue,
        i.savings ? `${Math.round(i.savings.rate * 100)}%` : "No reference price",
        i.savings ? Math.round(i.savings.amount) : "",
      ])
    )

  const th = "px-4 py-3 text-xs font-semibold text-[#475467] border-b border-[#E7EAF0]"
  const td = "px-4 py-2.5 border-b border-[#F0F2F5]"

  return (
    <div className="rounded-lg border border-[#D7DCE3] bg-white">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#E7EAF0] px-4">
        <div role="tablist" aria-label="Sort items" className="flex flex-wrap gap-1">
          {SORTS.map((s) => {
            const on = s.key === sort
            return (
              <button
                key={s.key}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setSort(s.key)}
                className={cn(
                  "-mb-px inline-flex h-10.5 cursor-pointer items-center border-0 border-b-2 bg-transparent px-3.5 text-sm whitespace-nowrap",
                  on ? "border-[#1B355B] font-semibold text-[#1B355B]" : "border-transparent font-medium text-[#475467] hover:text-[#1B355B]"
                )}
              >
                {s.label}
              </button>
            )
          })}
        </div>
        <div className="flex flex-wrap items-center gap-2 py-2">
          <label className="box-border flex h-9 w-60 max-w-full items-center gap-2 rounded-md border border-[#D7DCE3] bg-white px-3">
            <Search className="size-4 flex-none text-[#667085]" aria-hidden />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search item or UNSPSC"
              aria-label="Search item or UNSPSC"
              className="min-w-0 flex-auto border-0 bg-transparent text-sm outline-none"
            />
          </label>
          <button
            type="button"
            disabled={!sorted.length}
            onClick={exportCsv}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-[#D7DCE3] bg-white px-3 text-sm font-semibold text-[#344054] hover:bg-[#F5F8FC] disabled:cursor-default disabled:text-[#98A2B3]"
          >
            <Download className="size-4" aria-hidden />
            Export CSV
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-270 border-collapse text-sm">
          <thead>
            <tr className="bg-[#F8F9FB] text-left">
              <th scope="col" className={cn(th, "w-12")}>#</th>
              <th scope="col" className={th}>Item</th>
              <th scope="col" className={th}>Orders</th>
              <th scope="col" className={th}>Quantity</th>
              <th scope="col" className={th}>Value</th>
              <th scope="col" className={th}>Catalogue Price</th>
              <th scope="col" className={th}>Savings</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((i, n) => (
              <tr key={i.code} className="hover:bg-[#F8F9FB]">
                <td className={cn(td, "font-semibold text-[#667085] tabular-nums")}>{n + 1}</td>
                <td className={td}>
                  <span className="block font-semibold text-[#17233A]">{i.name}</span>
                  <span className="block text-xs text-[#667085]">UNSPSC {i.code}</span>
                </td>
                <td className={td}>
                  <div className="flex items-center gap-2.5">
                    <div aria-hidden className="h-2 w-40 flex-none rounded-full bg-[#F0F2F5]">
                      <div className="h-2 rounded-full bg-[#1B355B]" style={{ width: `${(i.orders / maxOrders) * 100}%` }} />
                    </div>
                    <strong className="tabular-nums">{fmt(i.orders)}</strong>
                  </div>
                </td>
                <td className={cn(td, "tabular-nums")}>
                  <span className="text-[#17233A]">{fmt(i.quantity)}</span>{" "}
                  <span className="text-xs text-[#667085]">{i.unit}</span>
                </td>
                <td className={cn(td, "font-semibold tabular-nums")}>{peso(i.value)}</td>
                <td className={cn(td, "text-[#475467] tabular-nums")}>{php(i.catalogue)}</td>
                <td className={td}>
                  {i.savings ? (
                    <span className="inline-flex h-6 items-center rounded bg-[#E8F3EE] px-2 text-[13px] font-bold text-[#236148] tabular-nums">
                      {Math.round(i.savings.rate * 100)}%
                    </span>
                  ) : (
                    <span className="text-[13px] text-[#667085]">No reference price</span>
                  )}
                </td>
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td colSpan={7} className="py-10 text-center text-[#667085]">
                  No items match the search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E7EAF0] px-4 py-3 text-[13px] text-[#667085]">
        <span>
          Showing {fmt(rows.length)} of {fmt(sorted.length)} items
        </span>
        {sorted.length > TOP && (
          <button
            type="button"
            onClick={() => setAll(!all)}
            className="h-8 cursor-pointer rounded-md border border-[#D7DCE3] bg-white px-3 text-[13px] font-semibold text-[#1B355B] hover:bg-[#F5F8FC]"
          >
            {all ? `Show top ${TOP}` : `Show all ${sorted.length}`}
          </button>
        )}
      </div>
    </div>
  )
}
