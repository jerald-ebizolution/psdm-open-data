"use client"

import Link from "next/link"
import { useState, useTransition } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { ArrowUpRight, ChevronLeft, ChevronRight, Download } from "lucide-react"

import { downloadCsv } from "@/components/ocds/csv"
import { formatCount } from "@/components/ocds/format"
import { Button } from "@/components/ui/button"
import { FLAG_STAGES, type FlagStage, type RiskLevel, type TrackerRow } from "@/lib/observers-data"
import { cn } from "@/lib/utils"

const PAGE_SIZE = 10
const STAGE_NAME = Object.fromEntries(FLAG_STAGES.map((s) => [s.code, s.name])) as Record<FlagStage, string>

const LEVEL: Record<RiskLevel, { label: string; className: string }> = {
  high: { label: "High", className: "bg-red-700 text-white" },
  medium: { label: "Medium", className: "bg-red-100 text-red-900" },
  low: { label: "Low", className: "bg-gray-100 text-gray-700" },
}

export function LevelBadge({ level }: { level: RiskLevel }) {
  return (
    <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", LEVEL[level].className)}>{LEVEL[level].label}</span>
  )
}

/** Stage tabs: All · For Verification · Under Investigation · Cleared · Referred (in the URL). */
export function StageTabs({
  stage,
  counts,
  rows,
  fiscalYear,
}: {
  stage: FlagStage | null
  counts: Record<FlagStage | "all", number>
  rows: TrackerRow[]
  fiscalYear: number
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()

  const setStage = (next: FlagStage | null) => {
    const params = new URLSearchParams(searchParams.toString())
    if (next) params.set("stage", next)
    else params.delete("stage")
    const qs = params.toString()
    startTransition(() => router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false }))
  }

  const tabs: { code: FlagStage | null; name: string; count: number }[] = [
    { code: null, name: "All", count: counts.all },
    ...FLAG_STAGES.map((s) => ({ code: s.code, name: s.name, count: counts[s.code] })),
  ]

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div role="tablist" aria-label="Status" className={cn("flex flex-wrap rounded-lg bg-muted p-1", isPending && "opacity-70")}>
        {tabs.map((t) => {
          const active = t.code === stage
          return (
            <button
              key={t.name}
              type="button"
              role="tab"
              aria-selected={active}
              title={`${formatCount(t.count)} flags`}
              onClick={() => setStage(t.code)}
              className={cn(
                "rounded-md px-3 py-1 text-sm transition-colors",
                active ? "bg-white font-semibold text-[#313D85] shadow-sm" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {t.name}
            </button>
          )
        })}
      </div>
      <Button
        variant="outline"
        disabled={!rows.length}
        onClick={() =>
          downloadCsv(
            `red-flags-fy${fiscalYear}.csv`,
            ["Flag ID", "Severity", "Flag", "Detail", "Notice ref.", "Procuring entity", "Mode", "Risk score", "Status", "Referred to", "Detected", "Source"],
            rows.map((r) => [
              r.id, LEVEL[r.level].label, r.flagName, r.detail, r.ref, r.agency, r.mode, r.riskScore,
              STAGE_NAME[r.stage], r.referredTo ?? "", r.detectedOn, r.source.url,
            ])
          )
        }
      >
        <Download /> Export CSV
      </Button>
    </div>
  )
}

export function FlagList({ rows }: { rows: TrackerRow[] }) {
  const [page, setPage] = useState(1)
  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const current = Math.min(page, pageCount)
  const visible = rows.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)

  return (
    <div>
      <div className="overflow-x-auto border-t">
        <table className="w-full min-w-[860px] text-sm">
          <thead className="bg-muted/50">
            <tr className="text-left text-xs text-muted-foreground">
              <th className="py-2.5 pl-4 font-medium">Severity</th>
              <th className="py-2.5 font-medium">Flag</th>
              <th className="py-2.5 font-medium">Notice / procuring entity</th>
              <th className="py-2.5 font-medium">Mode</th>
              <th className="py-2.5 text-right font-medium">Risk score</th>
              <th className="py-2.5 pl-6 font-medium">Status</th>
              <th className="py-2.5 pr-4 font-medium">Source</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => (
              <tr key={r.id} className="border-t align-top hover:bg-muted/30">
                <td className="py-3 pl-4">
                  <LevelBadge level={r.level} />
                </td>
                <td className="max-w-72 py-3 pr-3">
                  <Link href={`?flag=${r.flag}`} scroll={false} className="font-medium text-[#2a78d6] underline-offset-2 hover:underline">
                    {r.flag.startsWith("R") ? `${r.flag} ${r.flagName}` : r.flagName}
                  </Link>
                  <p className="text-xs text-muted-foreground">{r.detail}</p>
                </td>
                <td className="max-w-64 py-3 pr-3">
                  <p className="tabular-nums">Notice {r.ref}</p>
                  <p className="truncate text-xs text-muted-foreground" title={r.agency}>
                    {r.agency}
                  </p>
                </td>
                <td className="py-3 pr-3">{r.mode}</td>
                <td className="py-3 text-right font-semibold tabular-nums">{r.riskScore}</td>
                <td className="py-3 pl-6 whitespace-nowrap">
                  {STAGE_NAME[r.stage]}
                  {r.referredTo && <span className="text-xs text-muted-foreground"> · {r.referredTo}</span>}
                </td>
                <td className="py-3 pr-4 whitespace-nowrap">
                  {r.source.external ? (
                    <a href={r.source.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 text-[#2a78d6] hover:underline">
                      Open record <ArrowUpRight className="size-3.5" />
                    </a>
                  ) : (
                    <Link href={r.source.url} className="inline-flex items-center gap-0.5 text-[#2a78d6] hover:underline">
                      Open record <ArrowUpRight className="size-3.5" />
                    </Link>
                  )}
                </td>
              </tr>
            ))}
            {!visible.length && (
              <tr>
                <td colSpan={7} className="py-10 text-center text-muted-foreground">
                  No flags match this view.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
        <p className="text-sm text-muted-foreground">
          {rows.length
            ? `Showing ${formatCount((current - 1) * PAGE_SIZE + 1)}–${formatCount((current - 1) * PAGE_SIZE + visible.length)} of ${formatCount(rows.length)} flags, highest risk first`
            : "No flags"}
        </p>
        {pageCount > 1 && (
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" aria-label="Previous page" disabled={current <= 1} onClick={() => setPage(current - 1)}>
              <ChevronLeft />
            </Button>
            <span className="text-sm text-muted-foreground tabular-nums">
              Page {formatCount(current)} of {formatCount(pageCount)}
            </span>
            <Button variant="outline" size="icon" aria-label="Next page" disabled={current >= pageCount} onClick={() => setPage(current + 1)}>
              <ChevronRight />
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
