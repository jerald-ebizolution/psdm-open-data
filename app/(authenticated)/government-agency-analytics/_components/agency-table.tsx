"use client"

import { Download, Loader2, Search } from "lucide-react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useRef, useState, useTransition } from "react"

import { peso } from "@/components/analytics/od"
import {
  AGENCY_TYPE_SHORT,
  type AgencyPage,
  type AgencyView,
  type SubmissionStatus,
} from "@/lib/government-agency-data"
import { cn } from "@/lib/utils"

/** Table views shown as tabs, in the design's order. */
export const TABLE_VIEWS: { view: AgencyView; label: string }[] = [
  { view: "all", label: "All Agencies" },
  { view: "centralized", label: "Centralized (via PS-DBM)" },
  { view: "decentralized", label: "Decentralized" },
  { view: "idle", label: "APP but No Procurement" },
  { view: "no-app", label: "No APP Submitted" },
]

/** Status chip: label, background, text colour. */
const CHIP: Record<SubmissionStatus, [string, string, string]> = {
  "on-time": ["On time", "#E8F3EE", "#236148"],
  late: ["Late", "#FFF6E5", "#6B4A00"],
  missing: ["Not submitted", "#FBEAEE", "#9E0031"],
  "n/a": ["Not required", "#F2F4F7", "#475467"],
  "not-due": ["Not yet due", "#F2F4F7", "#475467"],
}

function StatusChip({ status }: { status: SubmissionStatus }) {
  const [label, bg, fg] = CHIP[status]
  return (
    <span
      className="box-border inline-flex min-w-32 items-center justify-center gap-1.5 rounded-full px-2.5 py-0.5 text-[13px] leading-5 font-semibold whitespace-nowrap"
      style={{ background: bg, color: fg }}
    >
      <span className="size-1.5 rounded-full" style={{ background: fg }} aria-hidden />
      {label}
    </span>
  )
}

const fmt = (n: number) => n.toLocaleString("en-US")

export function AgencyTable({
  data,
  view,
  counts,
  q,
  regionNames,
}: {
  data: AgencyPage
  view: AgencyView
  counts: Record<AgencyView, number>
  q: string
  regionNames: Record<string, string>
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [pending, startTransition] = useTransition()
  const [query, setQuery] = useState(q)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const go = (changes: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString())
    for (const [k, v] of Object.entries(changes)) {
      if (v) params.set(k, v)
      else params.delete(k)
    }
    if (!("page" in changes)) params.delete("page")
    const qs = params.toString()
    startTransition(() => router.push(`${qs ? `${pathname}?${qs}` : pathname}#agencies`, { scroll: false }))
  }

  const pageCount = Math.max(1, Math.ceil(data.total / data.pageSize))
  const from = data.total ? (data.page - 1) * data.pageSize + 1 : 0
  const to = (data.page - 1) * data.pageSize + data.rows.length
  const exportQs = new URLSearchParams(searchParams.toString())
  exportQs.delete("page")

  const th = "px-4 py-3 text-xs font-semibold text-[#475467] border-b border-[#E7EAF0]"
  const td = "px-4 py-2.5 border-b border-[#F0F2F5]"

  return (
    <div className={cn("rounded-lg border border-[#D7DCE3] bg-white", pending && "opacity-70 transition-opacity")}>
      {/* Tabs + search + export */}
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#E7EAF0] px-4">
        <div role="tablist" aria-label="Agency view" className="flex flex-wrap gap-1">
          {TABLE_VIEWS.map((t) => {
            const on = t.view === view
            return (
              <button
                key={t.view}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => go({ view: t.view === "all" ? null : t.view })}
                className={cn(
                  "-mb-px inline-flex h-10.5 cursor-pointer items-center gap-2 border-0 border-b-2 bg-transparent px-3.5 text-sm whitespace-nowrap",
                  on ? "border-[#1B355B] font-semibold text-[#1B355B]" : "border-transparent font-medium text-[#475467] hover:text-[#1B355B]"
                )}
              >
                {t.label}
                <span
                  className={cn(
                    "box-border h-5 min-w-5 rounded-[10px] px-1.5 text-center text-xs leading-5 font-semibold tabular-nums",
                    on ? "bg-[#1B355B] text-white" : "bg-[#F2F4F7] text-[#475467]"
                  )}
                >
                  {fmt(counts[t.view])}
                </span>
              </button>
            )
          })}
        </div>
        <div className="flex flex-wrap items-center gap-2 py-2">
          <label className="box-border flex h-9 w-60 max-w-full items-center gap-2 rounded-md border border-[#D7DCE3] bg-white px-3">
            {pending ? (
              <Loader2 className="size-4 flex-none animate-spin text-[#667085]" aria-hidden />
            ) : (
              <Search className="size-4 flex-none text-[#667085]" aria-hidden />
            )}
            <input
              type="search"
              value={query}
              onChange={(e) => {
                const v = e.target.value
                setQuery(v)
                if (timer.current) clearTimeout(timer.current)
                timer.current = setTimeout(() => go({ q: v.trim() || null }), 350)
              }}
              placeholder="Search agency"
              aria-label="Search agency"
              className="min-w-0 flex-auto border-0 bg-transparent text-sm outline-none"
            />
          </label>
          <a
            href={`${pathname}/export${exportQs.size ? `?${exportQs}` : ""}`}
            download
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#D7DCE3] bg-white px-3 text-sm font-semibold text-[#344054] no-underline hover:bg-[#F5F8FC]"
          >
            <Download className="size-4" aria-hidden />
            Export CSV
          </a>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-270 border-collapse text-sm">
          <thead>
            <tr className="bg-[#F8F9FB] text-left">
              <th scope="col" className={th}>Agency</th>
              <th scope="col" className={th}>Buyer</th>
              <th scope="col" className={th}>APP</th>
              <th scope="col" className={th}>APP-CSE</th>
              <th scope="col" className={th}>Total Budget</th>
              <th scope="col" className={cn(th, "w-42.5")}>Orders vs Plan</th>
              <th scope="col" className={th}>Procurements</th>
            </tr>
          </thead>
          <tbody>
            {data.rows.map((a) => {
              const hasPlan = a.centralized && a.plannedOrders > 0
              const ratio = hasPlan ? a.actualOrders / a.plannedOrders : 0
              return (
                <tr key={a.id} className="hover:bg-[#F8F9FB]">
                  <td className={td}>
                    <span className="block font-semibold text-[#1B355B]">{a.name}</span>
                    <span className="block text-xs text-[#667085]">
                      {AGENCY_TYPE_SHORT[a.type]} · {regionNames[a.region] ?? a.region}
                    </span>
                  </td>
                  <td className={td}>
                    <span
                      className={cn(
                        "box-border inline-flex h-6 min-w-27 items-center justify-center rounded border px-2 text-xs font-semibold whitespace-nowrap",
                        a.centralized
                          ? "border-[#C9D5E8] bg-[#E9EEF6] text-[#1B355B]"
                          : "border-[#E8C98F] bg-[#FDF3E1] text-[#8A5A12]"
                      )}
                    >
                      {a.centralized ? "Centralized" : "Decentralized"}
                    </span>
                  </td>
                  <td className={td}>
                    <StatusChip status={a.app} />
                  </td>
                  <td className={td}>
                    <StatusChip status={a.appCse} />
                  </td>
                  <td className={cn(td, "font-semibold tabular-nums")}>{a.budget ? peso(a.budget) : "—"}</td>
                  <td className={td}>
                    {hasPlan ? (
                      <div className="flex w-35 items-center gap-2.5">
                        <div className="h-1.5 grow rounded-full bg-[#F0F2F5]">
                          <div
                            className="h-1.5 rounded-full"
                            style={{
                              width: `${Math.min(100, ratio * 100)}%`,
                              background: ratio >= 0.6 ? "#2E7D5B" : "#DE9E36",
                            }}
                          />
                        </div>
                        <span className="w-9 text-[13px] font-semibold tabular-nums">{Math.round(ratio * 100)}%</span>
                      </div>
                    ) : (
                      <span className="text-[13px] text-[#667085]">No APP-CSE</span>
                    )}
                  </td>
                  <td className={cn(td, "tabular-nums")}>{fmt(a.procurements)}</td>
                </tr>
              )
            })}
            {!data.rows.length && (
              <tr>
                <td colSpan={7} className="py-10 text-center text-[#667085]">
                  No agencies match the selected filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E7EAF0] px-4 py-3 text-[13px] text-[#667085]">
        <span>
          {data.total
            ? `Showing ${fmt(from)}–${fmt(to)} of ${fmt(data.total)} agencies, largest budget first`
            : "No agencies"}
        </span>
        <div className="flex items-center gap-1.5">
          <PageButton disabled={data.page <= 1 || pending} onClick={() => go({ page: String(data.page - 1) })}>
            Previous
          </PageButton>
          <span className="px-2 text-[13px] text-[#475467] tabular-nums">
            Page {fmt(data.page)} of {fmt(pageCount)}
          </span>
          <PageButton disabled={data.page >= pageCount || pending} onClick={() => go({ page: String(data.page + 1) })}>
            Next
          </PageButton>
        </div>
      </div>
    </div>
  )
}

function PageButton({ disabled, onClick, children }: { disabled: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="h-8 cursor-pointer rounded-md border border-[#D7DCE3] bg-white px-3 text-[13px] font-semibold text-[#1B355B] hover:bg-[#F5F8FC] disabled:cursor-default disabled:border-[#E7EAF0] disabled:bg-[#F8F9FB] disabled:text-[#98A2B3]"
    >
      {children}
    </button>
  )
}
