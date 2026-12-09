"use client"

import { useState } from "react"

import { peso } from "@/components/analytics/od"

type Row = { code: string; name: string; compliance: number; greenSpend: number; spend: number; denrProducts: number }

/** GPP compliance per category; bars are dark green at or above the overall share. Select a row to drill down. */
export function ComplianceGrid({ rows, overall }: { rows: Row[]; overall: number }) {
  const [sel, setSel] = useState<string | null>(null)
  const selected = rows.find((r) => r.code === sel)
  // Bars scale to a round ceiling just above the highest category.
  const ceil = Math.max(0.1, Math.ceil((Math.max(...rows.map((r) => r.compliance)) * 100) / 10) / 10)

  return (
    <>
      <div className="flex flex-col gap-0.5 p-3">
        {rows.map((r) => {
          const on = r.code === sel
          return (
            <button
              key={r.code}
              type="button"
              aria-pressed={on}
              onClick={() => setSel(on ? null : r.code)}
              className="box-border flex w-full cursor-pointer flex-col gap-1 rounded-md border px-2.5 py-2 text-left hover:bg-[#F8F9FB]"
              style={on ? { background: "#E9EEF6", borderColor: "#1B355B" } : { borderColor: "transparent" }}
            >
              <span className="flex items-baseline justify-between gap-3">
                <span className="text-sm font-semibold text-[#17233A]">{r.name}</span>
                <strong className="text-sm tabular-nums">{Math.round(r.compliance * 100)}%</strong>
              </span>
              <span className="text-[13px] text-[#475467] tabular-nums">{peso(r.greenSpend)}</span>
              <span className="block h-2 rounded-full bg-[#F0F2F5]">
                <span
                  className="block h-2 rounded-full"
                  style={{
                    width: `${Math.min(100, (r.compliance / ceil) * 100)}%`,
                    background: r.compliance >= overall ? "#2E7D5B" : "#8FBFA8",
                  }}
                />
              </span>
            </button>
          )
        })}
      </div>
      {selected && (
        <div className="mx-5 mb-4 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-lg border border-[#C9D5E8] bg-[#F4F7FB] px-4 py-3.5">
          <span className="flex flex-col">
            <span className="text-[11px] font-semibold tracking-[0.06em] text-[#667085]">SELECTED CATEGORY</span>
            <span className="text-[15px] font-bold text-[#17233A]">{selected.name}</span>
          </span>
          <span className="flex flex-col">
            <span className="text-xs text-[#667085]">Green spend</span>
            <strong className="tabular-nums">{peso(selected.greenSpend)}</strong>
          </span>
          <span className="flex flex-col">
            <span className="text-xs text-[#667085]">Total category spend</span>
            <strong className="tabular-nums">{peso(selected.spend)}</strong>
          </span>
          <span className="flex flex-col">
            <span className="text-xs text-[#667085]">DENR-certified products</span>
            <strong className="tabular-nums">{selected.denrProducts}</strong>
          </span>
          <button
            type="button"
            onClick={() => setSel(null)}
            className="ml-auto h-9 cursor-pointer rounded-md border border-[#1B355B] bg-white px-3 text-[13px] font-semibold text-[#1B355B] hover:bg-[#F5F8FC]"
          >
            Clear selection
          </button>
        </div>
      )}
    </>
  )
}
