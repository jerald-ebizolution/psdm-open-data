"use client"

import { Leaf, Search } from "lucide-react"
import { useMemo, useState } from "react"

import { formatAwardDate } from "@/components/ocds/format"
import { cn } from "@/lib/utils"

export type DenrRow = {
  product: string
  category: string
  supplier: string
  certificate: string
  validUntil: string
  /** Certificate expires within 6 months of the data date. */
  expiringSoon: boolean
}

/** DENR-certified products with category tabs and a product / supplier search. */
export function DenrTable({ rows }: { rows: DenrRow[] }) {
  const [tab, setTab] = useState("all")
  const [q, setQ] = useState("")
  const categories = [...new Set(rows.map((r) => r.category))]

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return rows.filter(
      (r) =>
        (tab === "all" || r.category === tab) &&
        (!needle || r.product.toLowerCase().includes(needle) || r.supplier.toLowerCase().includes(needle))
    )
  }, [rows, tab, q])

  const th = "border-b border-[#E7EAF0] px-4 py-3 text-xs font-semibold text-[#475467]"
  const td = "border-b border-[#F0F2F5] px-4 py-2.5"

  return (
    <div className="rounded-lg border border-[#D7DCE3] bg-white">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#E7EAF0] px-4">
        <div role="tablist" aria-label="Product category" className="flex flex-wrap gap-1">
          {[{ key: "all", label: "All", n: rows.length }, ...categories.map((c) => ({ key: c, label: c, n: rows.filter((r) => r.category === c).length }))].map(
            (t) => {
              const on = t.key === tab
              return (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => setTab(t.key)}
                  className={cn(
                    "-mb-px inline-flex h-10.5 cursor-pointer items-center gap-2 border-0 border-b-2 bg-transparent px-3 text-sm whitespace-nowrap",
                    on ? "border-[#1B355B] font-semibold text-[#1B355B]" : "border-transparent font-medium text-[#475467] hover:text-[#1B355B]"
                  )}
                >
                  {t.label}
                  <span
                    className="box-border h-5 min-w-5 rounded-[10px] px-1.5 text-center text-xs leading-5 font-semibold"
                    style={on ? { background: "#1B355B", color: "#FFFFFF" } : { background: "#F2F4F7", color: "#475467" }}
                  >
                    {t.n}
                  </span>
                </button>
              )
            }
          )}
        </div>
        <div className="py-2">
          <label className="box-border flex h-9 w-55 max-w-full items-center gap-2 rounded-md border border-[#D7DCE3] bg-white px-3">
            <Search className="size-4 flex-none text-[#667085]" aria-hidden />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search product or supplier"
              aria-label="Search product or supplier"
              className="min-w-0 flex-auto border-0 bg-transparent text-sm outline-none"
            />
          </label>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-240 border-collapse text-sm">
          <thead>
            <tr className="bg-[#F8F9FB] text-left">
              <th scope="col" className={th}>Product</th>
              <th scope="col" className={th}>Category</th>
              <th scope="col" className={th}>Supplier</th>
              <th scope="col" className={th}>Certificate</th>
              <th scope="col" className={th}>Valid Until</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((p) => (
              <tr key={p.certificate}>
                <td className={td}>
                  <span className="inline-flex items-center gap-2 font-semibold text-[#17233A]">
                    <Leaf className="size-4 flex-none text-[#2E7D5B]" aria-hidden />
                    {p.product}
                  </span>
                </td>
                <td className={cn(td, "text-[#475467]")}>{p.category}</td>
                <td className={cn(td, "font-semibold text-[#1B355B]")}>{p.supplier}</td>
                <td className={td}>
                  <span className="inline-flex h-6 items-center rounded bg-[#F2F4F7] px-2 text-xs font-semibold text-[#344054] tabular-nums">
                    {p.certificate}
                  </span>
                </td>
                <td className={td}>
                  <span
                    className="inline-flex items-center gap-1.5 text-[13px]"
                    style={p.expiringSoon ? { fontWeight: 600, color: "#6B4A00" } : { color: "#475467" }}
                  >
                    {p.expiringSoon && <span className="size-2 rounded-full bg-[#B7791F]" aria-label="Expires within 6 months" />}
                    {formatAwardDate(p.validUntil)}
                  </span>
                </td>
              </tr>
            ))}
            {!shown.length && (
              <tr>
                <td colSpan={5} className="py-10 text-center text-[#667085]">
                  No certified products match.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap justify-between gap-3 border-t border-[#E7EAF0] px-4 py-3 text-[13px] text-[#667085]">
        <span>
          Showing {shown.length} of {rows.length} certified products
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-[#B7791F]" aria-hidden />
          Expires within 6 months
        </span>
      </div>
    </div>
  )
}
