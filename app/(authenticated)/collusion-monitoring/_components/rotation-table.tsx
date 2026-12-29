"use client"

import { ChevronRight, Download } from "lucide-react"
import { useState } from "react"

import { downloadCsv } from "@/components/ocds/csv"
import { type RotationCase } from "@/lib/collusion-data"
import { HHI_HIGH, REFERRAL_THRESHOLD, riskLevel } from "./risk"

/** Supplier letter chips within one case: [background, text]. */
const LETTERS: [string, string][] = [
  ["#1B355B", "#FFFFFF"],
  ["#DE9E36", "#17233A"],
  ["#4A6898", "#FFFFFF"],
  ["#2E7D5B", "#FFFFFF"],
  ["#9E0031", "#FFFFFF"],
]
const letter = (i: number) => String.fromCharCode(65 + i)

const COLS = "grid grid-cols-[44px_minmax(0,2.2fr)_minmax(0,3fr)_80px_90px_100px_110px_96px] items-center gap-3 px-4"

function Chip({ i }: { i: number }) {
  const [bg, fg] = LETTERS[i % LETTERS.length]
  return (
    <span
      className="inline-flex size-6.5 flex-none items-center justify-center rounded-md text-xs font-bold"
      style={{ background: bg, color: fg }}
    >
      {letter(i)}
    </span>
  )
}

const hhiLevel = (h: number) =>
  h > HHI_HIGH
    ? { label: "High", bg: "#FBEAEE", fg: "#9E0031" }
    : h >= 1500
      ? { label: "Moderate", bg: "#FFF6E5", fg: "#6B4A00" }
      : { label: "Low", bg: "#F2F4F7", fg: "#344054" }

export function RotationTable({ cases, regionNames }: { cases: RotationCase[]; regionNames: Record<string, string> }) {
  const [open, setOpen] = useState<Set<string>>(() => new Set(cases[0] ? [cases[0].id] : []))
  const toggle = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  return (
    <div className="overflow-x-auto rounded-lg border border-[#D7DCE3] bg-white">
      <div role="table" aria-label="Rotation patterns per agency" className="min-w-270">
        <div
          role="row"
          className={`${COLS} rounded-t-lg border-b border-[#E7EAF0] bg-[#F8F9FB] py-3 text-xs font-semibold text-[#475467]`}
        >
          <span role="columnheader" aria-label="Expand" />
          <span role="columnheader">Agency</span>
          <span role="columnheader">Suppliers Involved</span>
          <span role="columnheader">Tenders</span>
          <span role="columnheader">Rotation Cycles</span>
          <span role="columnheader">Within ±0.5%</span>
          <span role="columnheader">HHI</span>
          <span role="columnheader">Risk Score</span>
        </div>
        {cases.map((c) => {
          const isOpen = open.has(c.id)
          const hl = hhiLevel(c.hhi)
          const sc = riskLevel(c.risk)
          return (
            <div key={c.id} role="rowgroup" className="border-b border-[#F0F2F5] last:border-b-0">
              <div role="row" className={`${COLS} py-3 text-sm`} style={{ background: isOpen ? "#F4F7FB" : "#FFFFFF" }}>
                <span role="cell">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-label={`${isOpen ? "Hide" : "Show"} tender winners for ${c.agency}`}
                    onClick={() => toggle(c.id)}
                    className="flex size-8 cursor-pointer items-center justify-center rounded-md border border-[#D7DCE3] bg-white text-[#1B355B] hover:bg-[#F5F8FC]"
                  >
                    <ChevronRight
                      className="size-3.5 transition-transform duration-150"
                      strokeWidth={2.4}
                      style={{ transform: `rotate(${isOpen ? 90 : 0}deg)` }}
                      aria-hidden
                    />
                  </button>
                </span>
                <span role="cell" className="flex flex-col">
                  <span className="font-semibold text-[#1B355B]">{c.agency}</span>
                  <span className="text-xs text-[#667085]">{regionNames[c.region] ?? c.region}</span>
                </span>
                <span role="cell" className="text-[13px] text-[#475467]">
                  {c.suppliers.join(", ")}
                </span>
                <span role="cell" className="tabular-nums">
                  {c.tenders}
                </span>
                <span role="cell" className="font-semibold tabular-nums">
                  {c.cycles}
                </span>
                <span role="cell" className="tabular-nums">
                  {c.clustered}
                </span>
                <span role="cell">
                  <span
                    className="box-border inline-flex h-6 min-w-31 items-center justify-center rounded px-2 text-xs font-semibold whitespace-nowrap tabular-nums"
                    style={{ background: hl.bg, color: hl.fg }}
                  >
                    {c.hhi.toLocaleString("en-US")} · {hl.label}
                  </span>
                </span>
                <span role="cell">
                  <span
                    className="box-border inline-flex h-6.5 min-w-10 items-center justify-center rounded-full px-2 text-[13px] font-bold tabular-nums"
                    style={{ background: sc.bg, color: sc.fg }}
                  >
                    {c.risk}
                  </span>
                </span>
              </div>
              {isOpen && (
                <div className="mx-4 mb-4 ml-18 flex flex-col gap-3.5 rounded-lg border border-[#E7EAF0] bg-[#F8F9FB] p-4">
                  <span className="text-[13px] font-semibold text-[#344054]">Winner of each tender, in date order</span>
                  <div
                    role="img"
                    aria-label={`Tender winners in order: ${c.sequence.map(letter).join(" ")}`}
                    className="flex flex-wrap gap-1"
                  >
                    {c.sequence.map((w, i) => (
                      <span key={i} title={`Tender ${i + 1}: ${c.suppliers[w]}`}>
                        <Chip i={w} />
                      </span>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-[#344054]">
                    {c.suppliers.map((name, i) => (
                      <span key={name} className="inline-flex items-center gap-2">
                        <Chip i={i} />
                        {name}
                      </span>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {[
                      ["Cover bids", c.coverBids],
                      ["Complementary bids", c.complementaryBids],
                      ["Prices within ±0.5%", c.clustered],
                      ["Rotation cycles", c.cycles],
                    ].map(([l, v]) => (
                      <span
                        key={l}
                        className="box-border inline-flex h-8 items-baseline gap-1.5 rounded-md border border-[#E7EAF0] bg-white px-3 leading-7.5"
                      >
                        <span className="text-xs text-[#667085]">{l}</span>
                        <strong className="text-[13px] tabular-nums">{v}</strong>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )
        })}
        {!cases.length && (
          <p className="m-0 py-10 text-center text-sm text-[#667085]">No rotation patterns detected for the selected filters.</p>
        )}
      </div>
    </div>
  )
}

/** Structured GPPB/PCC referral file for high-risk cases (figures only; narratives are written internally). */
export function ReferralPanel({ cases, regionNames }: { cases: RotationCase[]; regionNames: Record<string, string> }) {
  const eligible = cases.filter((c) => c.risk >= REFERRAL_THRESHOLD)
  return (
    <div className="flex grow flex-col gap-3.5 p-5">
      <div className="flex items-center gap-3 rounded-lg border border-[#F1C7D2] bg-[#FBEAEE] px-3.5 py-3">
        <span className="text-2xl leading-7.5 font-bold text-[#9E0031] tabular-nums">{eligible.length}</span>
        <span className="text-[13px] text-[#7A0026]">
          {eligible.length === 1 ? "case scores" : "cases score"} {REFERRAL_THRESHOLD} or higher and{" "}
          {eligible.length === 1 ? "qualifies" : "qualify"} for referral
        </span>
      </div>
      <button
        type="button"
        disabled={!eligible.length}
        onClick={() =>
          downloadCsv(
            "gppb-pcc-referral.csv",
            ["Case", "Agency", "Region", "Suppliers", "Tenders", "Rotation cycles", "Cover bids", "Complementary bids", "Prices within 0.5%", "HHI", "Risk score"],
            eligible.map((c) => [
              c.id,
              c.agency,
              regionNames[c.region] ?? c.region,
              c.suppliers.join("; "),
              c.tenders,
              c.cycles,
              c.coverBids,
              c.complementaryBids,
              c.clustered,
              c.hhi,
              c.risk,
            ])
          )
        }
        className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-md border-0 bg-[#1B355B] px-4 text-sm font-semibold text-white hover:bg-[#122640] disabled:cursor-default disabled:bg-[#98A2B3]"
      >
        <Download className="size-4" aria-hidden />
        Generate GPPB / PCC referral
      </button>
      <p className="m-0 mt-auto text-xs leading-4.5 text-[#667085]">
        The file holds the figures only. Narrative findings are written internally and are not published.
      </p>
    </div>
  )
}
