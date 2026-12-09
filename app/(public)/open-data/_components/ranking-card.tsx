"use client"

import { useState } from "react"

import { peso } from "@/components/analytics/od"
import { Segmented } from "./segmented"

type Party = { name: string; contracts: number; awarded: number }

/** Top procuring agencies or top awarded suppliers, switched with a pill control. */
export function RankingCard({
  agencies,
  suppliers,
  fiscalYear,
}: {
  agencies: Party[]
  suppliers: Party[]
  fiscalYear: number
}) {
  const [by, setBy] = useState<"ag" | "su">("ag")
  const rows = by === "ag" ? agencies : suppliers
  const max = Math.max(1, ...rows.map((r) => r.awarded))

  return (
    <article aria-labelledby="rank-h" className="overflow-hidden rounded-lg border border-[#D7DCE3] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7EAF0] px-6 py-5">
        <div>
          <h3 id="rank-h" className="m-0 text-lg font-semibold text-[#17233A]">
            {by === "ag" ? "Top procuring agencies" : "Top awarded suppliers"}
          </h3>
          <p className="m-0 mt-1 text-[13px] text-[#667085]">By awarded amount · FY {fiscalYear}</p>
        </div>
        <Segmented
          name="rank"
          legend="Show top"
          value={by}
          onChange={setBy}
          options={[
            { id: "ag", label: "Agencies" },
            { id: "su", label: "Suppliers" },
          ]}
        />
      </div>
      <ol className="m-0 list-none p-0">
        {rows.map((r, i) => (
          <li key={r.name} className="flex items-start gap-3.5 border-b border-[#F0F2F5] px-6 py-3.25 last:border-b-0">
            <span className="w-5 flex-none text-sm font-semibold text-[#667085] tabular-nums">{i + 1}</span>
            <span className="flex min-w-0 flex-auto flex-col gap-1">
              <span className="flex items-baseline justify-between gap-3">
                <span className="text-sm font-semibold text-[#17233A]">{r.name}</span>
                <strong className="text-sm whitespace-nowrap text-[#17233A] tabular-nums">{peso(r.awarded)}</strong>
              </span>
              <span className="text-xs text-[#667085]">{r.contracts.toLocaleString("en-US")} contracts</span>
              <span className="block h-1.5 rounded-full bg-[#EEF1F5]">
                <span className="block h-1.5 rounded-full bg-[#1B355B]" style={{ width: `${(r.awarded / max) * 100}%` }} />
              </span>
            </span>
          </li>
        ))}
      </ol>
    </article>
  )
}
