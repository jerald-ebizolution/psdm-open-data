"use client"

import { Download, Search } from "lucide-react"
import { useMemo, useState } from "react"

import { peso } from "@/components/analytics/od"
import { downloadCsv } from "@/components/ocds/csv"
import { COI_STATUS, type CoiStatus } from "@/lib/beneficial-ownership-data"
import { cn } from "@/lib/utils"

export type CoiRow = {
  key: string
  supplier: string
  owner: string
  official: string
  position: string
  agency: string
  relationship: string
  awards: number
  awardValue: number
  saln: "recorded" | "pending"
  status: CoiStatus
}

/** Status chip colours: [background, text, dot]. */
const STATUS: Record<CoiStatus, [string, string, string]> = {
  review: ["#FFF6E5", "#6B4A00", "#B7791F"],
  cleared: ["#E8F3EE", "#236148", "#2E7D5B"],
  referred: ["#FBEAEE", "#9E0031", "#9E0031"],
}
const TABS: { key: CoiStatus | "all"; label: string }[] = [
  { key: "all", label: "All" },
  { key: "review", label: "For Review" },
  { key: "cleared", label: "Cleared" },
  { key: "referred", label: "Referred" },
]
const SALN = { recorded: "Linkage recorded", pending: "Awaiting CSC data" }

function Initials({ text, tone }: { text: string; tone: "owner" | "official" }) {
  return (
    <span
      className="box-border inline-flex h-6 min-w-17.5 items-center justify-center rounded px-2 text-xs font-bold tracking-[0.04em] whitespace-nowrap"
      style={tone === "owner" ? { background: "#E3F3F0", color: "#11695E" } : { background: "#F0EBFA", color: "#5B3FA0" }}
    >
      {text}
    </span>
  )
}

/** Supplier owners matched to officials and their relatives (CSC PDS). Names masked to initials. */
export function CoiTable({ rows }: { rows: CoiRow[] }) {
  const [tab, setTab] = useState<CoiStatus | "all">("all")
  const [q, setQ] = useState("")

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return rows.filter(
      (r) =>
        (tab === "all" || r.status === tab) &&
        (!needle || r.supplier.toLowerCase().includes(needle) || r.agency.toLowerCase().includes(needle))
    )
  }, [rows, tab, q])

  const th = "border-b border-[#E7EAF0] px-4 py-3 text-xs font-semibold text-[#475467]"
  const td = "border-b border-[#F0F2F5] px-4 py-2.5"

  return (
    <div className="rounded-lg border border-[#D7DCE3] bg-white">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#E7EAF0] px-4">
        <div role="tablist" aria-label="Screening status" className="flex flex-wrap gap-1">
          {TABS.map((t) => {
            const on = t.key === tab
            const n = t.key === "all" ? rows.length : rows.filter((r) => r.status === t.key).length
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setTab(t.key)}
                className={cn(
                  "-mb-px inline-flex h-10.5 cursor-pointer items-center gap-2 border-0 border-b-2 bg-transparent px-3.5 text-sm whitespace-nowrap",
                  on ? "border-[#1B355B] font-semibold text-[#1B355B]" : "border-transparent font-medium text-[#475467] hover:text-[#1B355B]"
                )}
              >
                {t.label}
                <span
                  className="box-border h-5 min-w-5 rounded-[10px] px-1.5 text-center text-xs leading-5 font-semibold"
                  style={on ? { background: "#1B355B", color: "#FFFFFF" } : { background: "#F2F4F7", color: "#475467" }}
                >
                  {n}
                </span>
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
              placeholder="Search supplier or agency"
              aria-label="Search supplier or agency"
              className="min-w-0 flex-auto border-0 bg-transparent text-sm outline-none"
            />
          </label>
          <button
            type="button"
            disabled={!shown.length}
            onClick={() =>
              downloadCsv(
                "conflict-of-interest-screening.csv",
                ["Supplier", "Owner", "Linked official", "Position", "Agency", "Relationship", "Awards", "Award value (PHP)", "SALN", "Status"],
                shown.map((r) => [
                  r.supplier,
                  r.owner,
                  r.official,
                  r.position,
                  r.agency,
                  r.relationship,
                  r.awards,
                  Math.round(r.awardValue),
                  SALN[r.saln],
                  COI_STATUS[r.status],
                ])
              )
            }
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
              <th scope="col" className={th}>Supplier</th>
              <th scope="col" className={th}>Owner</th>
              <th scope="col" className={th}>Linked Official</th>
              <th scope="col" className={th}>Relationship</th>
              <th scope="col" className={th}>Awards from Official’s Agency</th>
              <th scope="col" className={th}>SALN</th>
              <th scope="col" className={th}>Status</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => {
              const [bg, fg, dot] = STATUS[r.status]
              return (
                <tr key={r.key}>
                  <td className={cn(td, "font-semibold text-[#1B355B]")}>{r.supplier}</td>
                  <td className={td}>
                    <Initials text={r.owner} tone="owner" />
                  </td>
                  <td className={td}>
                    <span className="flex items-center gap-2">
                      <Initials text={r.official} tone="official" />
                      <span className="font-semibold text-[#17233A]">{r.position}</span>
                    </span>
                    <span className="mt-0.5 block text-xs text-[#667085]">{r.agency}</span>
                  </td>
                  <td className={cn(td, "whitespace-nowrap text-[#17233A]")}>{r.relationship}</td>
                  <td className={cn(td, "whitespace-nowrap tabular-nums")}>
                    <strong className="font-semibold">{r.awards}</strong>{" "}
                    <span className="text-[#667085]">award{r.awards === 1 ? "" : "s"} ·</span>{" "}
                    <strong className="font-semibold">{peso(r.awardValue)}</strong>
                  </td>
                  <td className={cn(td, "text-[13px]")} style={{ color: r.saln === "recorded" ? "#236148" : "#667085" }}>
                    {SALN[r.saln]}
                  </td>
                  <td className={td}>
                    <span
                      className="box-border inline-flex min-w-27 items-center justify-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[13px] leading-5 font-semibold whitespace-nowrap"
                      style={{ background: bg, color: fg, borderColor: `color-mix(in srgb, ${fg} 25%, transparent)` }}
                    >
                      <span className="size-1.5 rounded-full" style={{ background: dot }} aria-hidden />
                      {COI_STATUS[r.status]}
                    </span>
                  </td>
                </tr>
              )
            })}
            {!shown.length && (
              <tr>
                <td colSpan={7} className="py-10 text-center text-[#667085]">
                  No matches for this view.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="m-0 flex gap-2 border-t border-[#E7EAF0] px-4 py-3 text-xs leading-4.5 text-[#667085]">
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
          className="mt-0.5 flex-none"
        >
          <rect width="18" height="11" x="3" y="11" rx="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
        Matches compare owners and directors with officials and their relatives listed in the CSC Personal Data Sheet.
        Names are masked; full identities are available to authorized reviewers only.
      </p>
    </div>
  )
}
