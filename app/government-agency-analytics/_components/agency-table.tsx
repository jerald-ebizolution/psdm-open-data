"use client"

import { useTransition } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { ChevronLeft, ChevronRight } from "lucide-react"

import { formatCount } from "@/components/ocds/format"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { AGENCY_TYPE_SHORT, APP_STATUS_TABS, type AgencyPage, type AgencyView, type SubmissionStatus } from "@/lib/government-agency-data"
import { cn } from "@/lib/utils"

const peso = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  notation: "compact",
  maximumFractionDigits: 1,
})

const APP_STATUS: Partial<Record<SubmissionStatus, { label: string; className: string }>> = {
  "on-time": { label: "Submitted", className: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  late: { label: "Late", className: "bg-orange-50 text-orange-700 ring-orange-200" },
  missing: { label: "Not submitted", className: "bg-red-50 text-red-700 ring-red-200" },
}

function useSetParams() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()
  const setParams = (changes: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString())
    for (const [k, v] of Object.entries(changes)) {
      if (v) params.set(k, v)
      else params.delete(k)
    }
    if (!("page" in changes)) params.delete("page")
    const qs = params.toString()
    startTransition(() => router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false }))
  }
  return { setParams, isPending }
}

/** Segmented control: All · Submitted · Late · Not submitted. */
export function StatusTabs({ view, counts }: { view: AgencyView; counts: Record<AgencyView, number> }) {
  const { setParams, isPending } = useSetParams()
  return (
    <div role="tablist" aria-label="APP status" className={cn("flex flex-wrap rounded-lg bg-muted p-1", isPending && "opacity-70")}>
      {APP_STATUS_TABS.map((t) => {
        const active = t.view === view
        return (
          <button
            key={t.view}
            type="button"
            role="tab"
            aria-selected={active}
            title={`${formatCount(counts[t.view])} agencies`}
            onClick={() => setParams({ view: t.view === "all" ? null : t.view })}
            className={cn(
              "rounded-md px-3 py-1 text-sm transition-colors",
              active ? "bg-white font-semibold text-[#313D85] shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {t.label}
          </button>
        )
      })}
    </div>
  )
}

export function AgencyTable({ data }: { data: AgencyPage }) {
  const { setParams, isPending } = useSetParams()
  const { rows, total, page, pageSize } = data
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  const from = total ? (page - 1) * pageSize + 1 : 0

  return (
    <div className={cn("transition-opacity", isPending && "opacity-60")}>
      <div className="overflow-x-auto border-t">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead className="pl-4">Agency</TableHead>
              <TableHead>Type</TableHead>
              <TableHead className="text-right">APP budget</TableHead>
              <TableHead className="text-right">APP-CSE</TableHead>
              <TableHead>Buyer</TableHead>
              <TableHead>APP status</TableHead>
              <TableHead className="pr-4 text-right">Procurement started</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((a) => {
              const hasApp = a.app !== "missing"
              const idle = hasApp && a.procurements === 0
              const status = APP_STATUS[a.app]
              return (
                <TableRow key={a.id} className={cn(idle && "bg-amber-50/70 hover:bg-amber-50")}>
                  <TableCell className="max-w-80 pl-4 font-medium whitespace-normal">{a.name}</TableCell>
                  <TableCell>{AGENCY_TYPE_SHORT[a.type]}</TableCell>
                  <TableCell className="text-right tabular-nums">{hasApp ? peso.format(a.budget) : "—"}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {a.plannedOrders ? peso.format(a.plannedOrders) : "—"}
                  </TableCell>
                  <TableCell>{a.centralized ? "Centralized" : "Decentralized"}</TableCell>
                  <TableCell>
                    {status && (
                      <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap ring-1", status.className)}>
                        {status.label}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="pr-4 text-right">
                    {!hasApp ? (
                      <span className="text-muted-foreground">—</span>
                    ) : idle ? (
                      <span className="font-semibold text-amber-800">No</span>
                    ) : (
                      "Yes"
                    )}
                  </TableCell>
                </TableRow>
              )
            })}
            {!rows.length && (
              <TableRow>
                <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                  No agencies in this view.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
        <p className="text-sm text-muted-foreground">
          {total
            ? `Showing ${formatCount(from)}–${formatCount(from + rows.length - 1)} of ${formatCount(total)} agencies, largest budget first`
            : "No agencies"}
        </p>
        {pageCount > 1 && (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              aria-label="Previous page"
              disabled={page <= 1 || isPending}
              onClick={() => setParams({ page: String(page - 1) })}
            >
              <ChevronLeft />
            </Button>
            <span className="text-sm text-muted-foreground tabular-nums">
              Page {formatCount(page)} of {formatCount(pageCount)}
            </span>
            <Button
              variant="outline"
              size="icon"
              aria-label="Next page"
              disabled={page >= pageCount || isPending}
              onClick={() => setParams({ page: String(page + 1) })}
            >
              <ChevronRight />
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
