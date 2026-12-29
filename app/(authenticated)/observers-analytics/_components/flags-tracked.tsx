"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useState } from "react"

import { type Severity } from "@/lib/observers-data"
import { cn } from "@/lib/utils"
import { SeverityChip, ToConfirm } from "./severity"

export type TrackedFlag = {
  code: string
  name: string
  group: "operational" | "ocds"
  threshold: string
  basis: string
  toConfirm: boolean
  severity: Severity
  count: number
  /** OCDS Data Store page, for OCDS flags. */
  ocdsHref?: string
}

const GROUPS = [
  { key: "operational", label: "Operational flags" },
  { key: "ocds", label: "OCDS priority red flags" },
] as const

/** Flag definitions with threshold and basis; a code selects that flag in the Flagged Cases table (?flag=). */
export function FlagsTracked({ flags, selected }: { flags: TrackedFlag[]; selected: string | null }) {
  const searchParams = useSearchParams()
  const [group, setGroup] = useState<"operational" | "ocds">(
    flags.find((f) => f.code === selected)?.group ?? "operational"
  )
  const rows = flags.filter((f) => f.group === group)

  const hrefFor = (code: string | null) => {
    const qs = new URLSearchParams(searchParams.toString())
    qs.delete("page")
    if (code) qs.set("flag", code)
    else qs.delete("flag")
    const s = qs.toString()
    return `${s ? `?${s}` : "?"}#cases`
  }

  const th = "sticky top-0 z-[1] bg-white px-3 py-3 text-xs font-semibold text-[#475467] border-b border-[#E7EAF0]"

  return (
    <section
      aria-labelledby="ft-h"
      className="flex min-w-0 flex-[2_1_640px] flex-col overflow-hidden rounded-[10px] border border-[#D7DCE3] bg-white"
    >
      <div className="bg-[#F8F9FB] px-5 py-4">
        <h2 id="ft-h" className="m-0 text-[17px] leading-6 font-semibold">
          Red Flags Tracked
        </h2>
        <span className="text-xs text-[#667085]">
          Each flag with its threshold and the basis for it · select a code to list its cases
        </span>
      </div>
      <div role="tablist" aria-label="Red flag group" className="flex gap-1 border-b border-[#E7EAF0] bg-[#F8F9FB] px-4">
        {GROUPS.map((g) => {
          const on = g.key === group
          return (
            <button
              key={g.key}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setGroup(g.key)}
              className={cn(
                "-mb-px inline-flex h-10.5 cursor-pointer items-center gap-2 border-0 border-b-2 bg-transparent px-3.5 text-sm whitespace-nowrap",
                on ? "border-[#1B355B] font-semibold text-[#1B355B]" : "border-transparent font-medium text-[#475467]"
              )}
            >
              {g.label}
              <span
                className={cn(
                  "box-border h-5 min-w-5 rounded-[10px] px-1.5 text-center text-xs leading-5 font-semibold",
                  on ? "bg-[#1B355B] text-white" : "bg-[#F2F4F7] text-[#475467]"
                )}
              >
                {flags.filter((f) => f.group === g.key).length}
              </span>
            </button>
          )
        })}
      </div>
      <div className="max-h-110 overflow-auto">
        <table className="w-full min-w-160 border-collapse text-sm">
          <thead>
            <tr className="text-left">
              <th scope="col" className={cn(th, "w-18 pl-5")}>Code</th>
              <th scope="col" className={th}>Flag, threshold and basis</th>
              <th scope="col" className={cn(th, "w-25")}>Severity</th>
              <th scope="col" className={cn(th, "w-17.5 pr-5")}>Cases</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((f) => {
              const on = f.code === selected
              return (
                <tr key={f.code} className={on ? "bg-[#F4F7FB]" : "bg-white"}>
                  <td className="border-b border-[#F0F2F5] py-3 pr-3 pl-5 align-top">
                    <Link
                      href={hrefFor(on ? null : f.code)}
                      scroll={false}
                      aria-pressed={on}
                      aria-label={on ? `Show cases for every flag` : `Show cases flagged ${f.code}`}
                      className={cn(
                        "box-border inline-flex h-7 min-w-12 items-center justify-center rounded-md border px-2 text-xs font-bold no-underline",
                        on ? "border-[#1B355B] bg-[#1B355B] text-white" : "border-[#C9D5E8] bg-[#E9EEF6] text-[#1B355B] hover:border-[#1B355B]"
                      )}
                    >
                      {f.code}
                    </Link>
                  </td>
                  <td className="border-b border-[#F0F2F5] p-3 align-top">
                    <span className="flex flex-wrap items-center gap-2 font-semibold text-[#17233A]">
                      {f.name}
                      {f.toConfirm && <ToConfirm>Threshold to confirm</ToConfirm>}
                    </span>
                    <span className="mt-1 block text-[13px] leading-4.75 text-[#344054]">
                      <strong className="font-semibold">Threshold:</strong> {f.threshold}
                    </span>
                    <span className="mt-0.5 block text-[13px] leading-4.75 text-[#667085]">
                      <strong className="font-semibold text-[#475467]">Basis:</strong> {f.basis}
                    </span>
                    {f.ocdsHref && (
                      <Link href={f.ocdsHref} className="mt-1 inline-block text-[13px] font-semibold text-[#1B355B]">
                        Open {f.code} in the OCDS Data Store
                      </Link>
                    )}
                  </td>
                  <td className="border-b border-[#F0F2F5] p-3 align-top">
                    <SeverityChip severity={f.severity} />
                  </td>
                  <td className="border-b border-[#F0F2F5] py-3 pr-5 pl-3 align-top font-bold tabular-nums">
                    {f.count.toLocaleString("en-US")}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
