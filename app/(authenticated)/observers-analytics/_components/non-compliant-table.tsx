"use client"

import { Download } from "lucide-react"
import { useState } from "react"

import { downloadCsv } from "@/components/ocds/csv"
import { type AgencyCompliance } from "@/lib/observers-data"
import { cn } from "@/lib/utils"
import { Pager } from "./flag-cases-table"

const PAGE_SIZE = 10
const pct = (n: number) => `${Math.round(n * 100)}%`
const fmt = (n: number) => n.toLocaleString("en-US")

export function NonCompliantTable({
  agencies,
  floor,
  regionNames,
}: {
  agencies: AgencyCompliance[]
  floor: number
  regionNames: Record<string, string>
}) {
  const [page, setPage] = useState(1)
  const pageCount = Math.max(1, Math.ceil(agencies.length / PAGE_SIZE))
  const current = Math.min(page, pageCount)
  const visible = agencies.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)
  const context = (a: AgencyCompliance) =>
    `${fmt(a.procurements)} procurement${a.procurements === 1 ? "" : "s"} · mostly ${a.mainMode} · ${a.staff} procurement staff`

  const exportCsv = () =>
    downloadCsv(
      "non-compliant-agencies.csv",
      ["Agency", "Region", "Composite", "Timeliness", "Completeness", "Accuracy", "Procurements", "Main mode", "Procurement staff"],
      agencies.map((a) => [
        a.name,
        regionNames[a.region] ?? a.region,
        pct(a.composite),
        pct(a.timeliness),
        pct(a.completeness),
        pct(a.accuracy),
        a.procurements,
        a.mainMode,
        a.staff,
      ])
    )

  const th = "px-4 py-3 text-xs font-semibold text-[#475467] border-b border-[#E7EAF0]"
  const td = "px-4 py-2.5 border-b border-[#F0F2F5]"

  return (
    <div className="rounded-lg border border-[#D7DCE3] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7EAF0] px-4 py-3.5">
        <div className="flex flex-col">
          <h3 className="m-0 text-[17px] leading-6 font-semibold">Non-Compliant Agencies</h3>
          <span className="text-xs text-[#667085]">
            Auto-flagged: completeness or composite score below {pct(floor)} · {fmt(agencies.length)} agencies
          </span>
        </div>
        <button
          type="button"
          disabled={!agencies.length}
          onClick={exportCsv}
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-[#D7DCE3] bg-white px-3 text-sm font-semibold text-[#344054] hover:bg-[#F5F8FC] disabled:cursor-default disabled:text-[#98A2B3]"
        >
          <Download className="size-4" aria-hidden />
          Export non-compliant list
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-270 border-collapse text-sm">
          <thead>
            <tr className="bg-[#F8F9FB] text-left">
              <th scope="col" className={th}>Agency</th>
              <th scope="col" className={th}>Composite</th>
              <th scope="col" className={th}>Timeliness</th>
              <th scope="col" className={th}>Completeness</th>
              <th scope="col" className={th}>Accuracy</th>
              <th scope="col" className={th}>Context</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((a) => {
              const lowT = a.timeliness < floor
              return (
                <tr key={a.id} className="hover:bg-[#F8F9FB]">
                  <td className={td}>
                    <span className="block font-semibold text-[#1B355B]">{a.name}</span>
                    <span className="block text-xs text-[#667085]">{regionNames[a.region] ?? a.region}</span>
                  </td>
                  <td className={td}>
                    <span className="inline-flex h-6 items-center rounded bg-[#FBEAEE] px-2 text-[13px] font-bold text-[#9E0031] tabular-nums">
                      {pct(a.composite)}
                    </span>
                  </td>
                  <td className={cn(td, "tabular-nums", lowT ? "font-bold text-[#9E0031]" : "text-[#17233A]")}>
                    {pct(a.timeliness)}
                  </td>
                  <td className={cn(td, "tabular-nums", a.completeness < floor && "font-bold text-[#9E0031]")}>
                    {pct(a.completeness)}
                  </td>
                  <td className={cn(td, "tabular-nums")}>{pct(a.accuracy)}</td>
                  <td className={cn(td, "text-[13px] text-[#475467]")}>{context(a)}</td>
                </tr>
              )
            })}
            {!agencies.length && (
              <tr>
                <td colSpan={6} className="py-10 text-center text-[#667085]">
                  No agency is below the compliance floor for the selected filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <Pager
        summary={
          agencies.length
            ? `Showing ${fmt((current - 1) * PAGE_SIZE + 1)}–${fmt((current - 1) * PAGE_SIZE + visible.length)} of ${fmt(agencies.length)} agencies, lowest score first`
            : "No agencies"
        }
        page={current}
        pageCount={pageCount}
        onPage={setPage}
      />
    </div>
  )
}
