"use client"

import { AlertTriangle } from "lucide-react"
import { useState } from "react"

import { linkButtonClass } from "@/components/analytics/od"

export type ShellRow = { id: string; name: string; form: string; indicators: string[] }

const TOP = 4

/** Suppliers with two or more shell-company indicators; "View all" expands the list in place. */
export function ShellList({ rows, total }: { rows: ShellRow[]; total: number }) {
  const [all, setAll] = useState(false)
  const shown = all ? rows : rows.slice(0, TOP)

  return (
    <section
      aria-labelledby="sh-h"
      className="flex min-w-0 flex-[999_1_560px] flex-col overflow-hidden rounded-[10px] border border-[#D7DCE3] bg-white"
    >
      <div className="flex items-center justify-between gap-3 border-b border-[#E7EAF0] bg-[#F8F9FB] px-5 py-4">
        <div className="flex flex-col">
          <h2 id="sh-h" className="m-0 text-[17px] leading-6 font-semibold text-[#17233A]">
            Possible Shell Companies
          </h2>
          <span className="text-xs text-[#667085]">
            About {total.toLocaleString("en-US")} profiled suppliers show two or more indicators
          </span>
        </div>
        {rows.length > TOP && (
          <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className={linkButtonClass}>
            {all ? "Show fewer" : "View all"}
          </button>
        )}
      </div>
      <ul className="m-0 list-none px-5 py-0">
        {shown.map((s) => {
          const n = s.indicators.length
          return (
            <li key={s.id} className="flex flex-wrap items-start gap-4 border-b border-[#F0F2F5] py-3.5 last:border-b-0">
              <span className="flex flex-[0_0_220px] flex-col gap-0.5">
                <span className="text-sm font-semibold text-[#1B355B]">{s.name}</span>
                <span className="text-xs text-[#667085]">{s.form}</span>
              </span>
              <span className="flex flex-[1_1_280px] flex-wrap gap-1.5">
                {s.indicators.map((t) => (
                  <span
                    key={t}
                    className="box-border inline-flex h-6.5 items-center gap-1.5 rounded-full border border-[#F0D29A] bg-[#FFF6E5] px-2.5 text-xs font-semibold text-[#6B4A00]"
                  >
                    <AlertTriangle className="size-3" strokeWidth={2.4} aria-hidden />
                    {t}
                  </span>
                ))}
              </span>
              <span
                className="ml-auto inline-flex h-6.5 flex-none items-center rounded-full px-2.5 text-xs font-bold"
                style={n >= 3 ? { background: "#FBEAEE", color: "#9E0031" } : { background: "#F2F4F7", color: "#344054" }}
              >
                {n} indicators
              </span>
            </li>
          )
        })}
        {!rows.length && <li className="py-8 text-center text-sm text-[#667085]">No suppliers show two or more indicators.</li>}
      </ul>
    </section>
  )
}
