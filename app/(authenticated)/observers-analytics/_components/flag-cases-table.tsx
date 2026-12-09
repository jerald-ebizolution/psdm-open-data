"use client"

import { Download, ExternalLink, X } from "lucide-react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useState } from "react"

import { peso } from "@/components/analytics/od"
import { downloadCsv } from "@/components/ocds/csv"
import { formatAwardDate } from "@/components/ocds/format"
import { FLAG_STATUSES, type FlagCase, type FlagStatus } from "@/lib/observers-data"
import { cn } from "@/lib/utils"
import { SEVERITY, SeverityChip, StatusChip } from "./severity"

const PAGE_SIZE = 10
const fmt = (n: number) => n.toLocaleString("en-US")
const statusName = Object.fromEntries(FLAG_STATUSES.map((s) => [s.code, s.name])) as Record<FlagStatus, string>

export type CaseRow = Pick<
  FlagCase,
  "id" | "flag" | "title" | "agency" | "region" | "mode" | "amount" | "detectedOn" | "severity" | "status" | "source"
>

/**
 * Flagged cases, newest first. Status tabs and the flag filter live in the URL (?status=, ?flag=)
 * so the page filter bar and the Red Flags Tracked codes stay in sync; paging is local.
 */
export function FlagCasesTable({
  cases,
  status,
  statusCounts,
  flag,
  regionNames,
  modeNames,
}: {
  cases: CaseRow[]
  status: FlagStatus | null
  statusCounts: Record<FlagStatus, number>
  /** Selected flag code and its name. */
  flag: { code: string; name: string } | null
  regionNames: Record<string, string>
  modeNames: Record<string, string>
}) {
  const searchParams = useSearchParams()
  const [page, setPage] = useState(1)

  const hrefWith = (changes: Record<string, string | null>) => {
    const qs = new URLSearchParams(searchParams.toString())
    for (const [k, v] of Object.entries(changes)) {
      if (v) qs.set(k, v)
      else qs.delete(k)
    }
    const s = qs.toString()
    return `${s ? `?${s}` : "?"}#cases`
  }

  const allCount = Object.values(statusCounts).reduce((a, b) => a + b, 0)
  const tabs: { code: FlagStatus | null; label: string; n: number }[] = [
    { code: null, label: "All", n: allCount },
    ...FLAG_STATUSES.map((s) => ({ code: s.code, label: s.name, n: statusCounts[s.code] })),
  ]

  const pageCount = Math.max(1, Math.ceil(cases.length / PAGE_SIZE))
  const current = Math.min(page, pageCount)
  const visible = cases.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)
  const meta = (c: CaseRow) => `${c.agency} · ${regionNames[c.region] ?? c.region} · ${modeNames[c.mode] ?? c.mode}`

  const exportCsv = () =>
    downloadCsv(
      "flagged-cases.csv",
      ["Flag", "Project", "Agency", "Region", "Mode", "Amount (PHP)", "Detected", "Severity", "Status", "Source"],
      cases.map((c) => [
        c.flag,
        c.title,
        c.agency,
        regionNames[c.region] ?? c.region,
        modeNames[c.mode] ?? c.mode,
        Math.round(c.amount),
        c.detectedOn,
        SEVERITY[c.severity].label,
        statusName[c.status],
        c.source.label,
      ])
    )

  const th = "px-4 py-3 text-xs font-semibold text-[#475467] border-b border-[#E7EAF0]"
  const td = "px-4 py-2.5 border-b border-[#F0F2F5]"

  return (
    <div className="rounded-lg border border-[#D7DCE3] bg-white">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#E7EAF0] px-4">
        <div role="tablist" aria-label="Case status" className="flex flex-wrap gap-1">
          {tabs.map((t) => {
            const on = t.code === status
            return (
              <Link
                key={t.label}
                href={hrefWith({ status: t.code })}
                scroll={false}
                role="tab"
                aria-selected={on}
                onClick={() => setPage(1)}
                className={cn(
                  "-mb-px inline-flex h-10.5 items-center gap-2 border-b-2 px-3.5 text-sm whitespace-nowrap no-underline",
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
                  {fmt(t.n)}
                </span>
              </Link>
            )
          })}
        </div>
        <div className="flex flex-wrap items-center gap-2 py-2">
          {flag && (
            <Link
              href={hrefWith({ flag: null })}
              scroll={false}
              aria-label="Remove flag filter"
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#1B355B] bg-[#E9EEF6] px-2.5 text-[13px] font-semibold text-[#1B355B] no-underline"
            >
              Flag: {flag.code} · {flag.name}
              <X className="size-3.5" aria-hidden />
            </Link>
          )}
          <button
            type="button"
            disabled={!cases.length}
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
              <th scope="col" className={cn(th, "w-17.5")}>Flag</th>
              <th scope="col" className={th}>Project</th>
              <th scope="col" className={th}>Amount</th>
              <th scope="col" className={th}>Detected</th>
              <th scope="col" className={th}>Severity</th>
              <th scope="col" className={th}>Status</th>
              <th scope="col" className={th}>Source</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((c) => (
              <tr key={c.id} className="hover:bg-[#F8F9FB]">
                <td className={td}>
                  <span className="box-border inline-flex h-6 min-w-11 items-center justify-center rounded bg-[#E9EEF6] px-1.5 text-xs font-bold text-[#1B355B]">
                    {c.flag}
                  </span>
                </td>
                <td className={td}>
                  <span className="block font-semibold text-[#17233A]">{c.title}</span>
                  <span className="block text-xs text-[#667085]">{meta(c)}</span>
                </td>
                <td className={cn(td, "font-semibold tabular-nums")}>{peso(c.amount)}</td>
                <td className={cn(td, "whitespace-nowrap text-[#475467]")}>{formatAwardDate(c.detectedOn)}</td>
                <td className={td}>
                  <SeverityChip severity={c.severity} />
                </td>
                <td className={td}>
                  <StatusChip status={c.status} label={statusName[c.status]} />
                </td>
                <td className={td}>
                  <a
                    href={c.source.url}
                    {...(c.source.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className="inline-flex items-center gap-1 text-[13px] font-semibold whitespace-nowrap text-[#1B355B]"
                  >
                    {c.source.label}
                    <ExternalLink className="size-3" strokeWidth={2.2} aria-hidden />
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!cases.length && (
          <div className="flex flex-col items-center gap-2 px-5 py-8 text-center">
            <strong className="text-[15px] font-semibold">No cases match the filters</strong>
            <span className="text-[13px] text-[#667085]">Try another status or remove the flag filter.</span>
            <Link
              href={hrefWith({ status: null, flag: null })}
              scroll={false}
              className="mt-1 inline-flex h-9 items-center rounded-md border border-[#1B355B] bg-white px-3.5 text-sm font-semibold text-[#1B355B] no-underline"
            >
              Clear filters
            </Link>
          </div>
        )}
      </div>

      <Pager
        summary={
          cases.length
            ? `Showing ${fmt((current - 1) * PAGE_SIZE + 1)}–${fmt((current - 1) * PAGE_SIZE + visible.length)} of ${fmt(cases.length)} cases, newest first`
            : "No cases"
        }
        page={current}
        pageCount={pageCount}
        onPage={setPage}
      />
    </div>
  )
}

/** Footer: summary · Previous · Page x of y · Next (shared with the non-compliant table). */
export function Pager({
  summary,
  page,
  pageCount,
  onPage,
}: {
  summary: string
  page: number
  pageCount: number
  onPage: (page: number) => void
}) {
  const btn =
    "h-8 cursor-pointer rounded-md border border-[#D7DCE3] bg-white px-3 text-[13px] font-semibold text-[#1B355B] hover:bg-[#F5F8FC] disabled:cursor-default disabled:border-[#E7EAF0] disabled:bg-[#F8F9FB] disabled:text-[#98A2B3]"
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E7EAF0] px-4 py-3 text-[13px] text-[#667085]">
      <span>{summary}</span>
      <div className="flex items-center gap-1.5">
        <button type="button" className={btn} disabled={page <= 1} onClick={() => onPage(page - 1)}>
          Previous
        </button>
        <span className="px-2 text-[#475467] tabular-nums">
          Page {fmt(page)} of {fmt(pageCount)}
        </span>
        <button type="button" className={btn} disabled={page >= pageCount} onClick={() => onPage(page + 1)}>
          Next
        </button>
      </div>
    </div>
  )
}
