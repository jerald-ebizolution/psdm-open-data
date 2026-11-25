"use client"

import { BarChart3, ChevronDown } from "lucide-react"
import { useState } from "react"

import { Card } from "@/components/ui/card"
import { type GppKind } from "@/lib/green-procurement-data"
import { cn } from "@/lib/utils"

const peso = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP", notation: "compact", maximumFractionDigits: 1 })

type Row = {
  code: string
  name: string
  kind: GppKind
  compliance: number
  greenSpend: number
  items: { name: string; greenSpend: number }[]
}

/** GPP compliance by category with Goods / Services tabs; click a category for its green items. */
export function ComplianceGrid({ rows }: { rows: Row[] }) {
  const [kind, setKind] = useState<GppKind>("goods")
  const [open, setOpen] = useState<string | null>(null)
  const list = rows.filter((r) => r.kind === kind).sort((a, b) => b.compliance - a.compliance)
  const opened = list.find((r) => r.code === open)

  return (
    <Card className="gap-0 py-0">
      <div className="flex flex-wrap items-start justify-between gap-3 px-4 pt-3.5 pb-3">
        <div className="space-y-0.5">
          <h2 className="flex items-center text-sm font-semibold text-gray-900">
            <BarChart3 className="mr-2 size-4 text-blue-600" aria-hidden />
            GPP Compliance by Category
          </h2>
          <p className="pl-6 text-xs text-gray-500">% of purchases meeting green criteria · click a category to drill down</p>
        </div>
        <div role="tablist" aria-label="Category type" className="flex rounded-lg bg-muted p-1">
          {(
            [
              ["goods", "Goods"],
              ["services", "Services"],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={kind === k}
              onClick={() => {
                setKind(k)
                setOpen(null)
              }}
              className={cn(
                "rounded-md px-3 py-1 text-sm transition-colors",
                kind === k ? "bg-white font-semibold text-[#313D85] shadow-sm" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <ul className="grid gap-x-8 gap-y-1 px-4 pb-4 md:grid-cols-2 xl:grid-cols-3">
        {list.map((r) => (
          <li key={r.code}>
            <button
              type="button"
              onClick={() => setOpen(open === r.code ? null : r.code)}
              aria-expanded={open === r.code}
              title={`${peso.format(r.greenSpend)} green spend`}
              className={cn(
                "grid w-full grid-cols-[minmax(0,10rem)_1fr_3rem] items-center gap-3 rounded-md px-2 py-2 text-left text-sm hover:bg-muted/60",
                open === r.code && "bg-green-50"
              )}
            >
              <span className="flex items-center gap-1">
                <span className="truncate">{r.name}</span>
                <ChevronDown className={cn("size-3.5 shrink-0 text-muted-foreground transition-transform", open !== r.code && "-rotate-90")} />
              </span>
              <span className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
                <span
                  className={cn("block h-full rounded-full", r.compliance < 0.2 ? "bg-[#f97316]" : "bg-[#16a34a]")}
                  style={{ width: `${r.compliance * 100}%` }}
                />
              </span>
              <span className="text-right font-semibold tabular-nums">{Math.round(r.compliance * 100)}%</span>
            </button>
          </li>
        ))}
      </ul>

      {opened && (
        <div className="border-t bg-green-50/40 px-4 py-3">
          <p className="mb-2 text-xs font-semibold text-green-900">
            {opened.name}: green items · {peso.format(opened.greenSpend)} green spend
          </p>
          <ul className="grid gap-x-8 gap-y-1 text-sm sm:grid-cols-2 xl:grid-cols-3">
            {opened.items.map((i) => (
              <li key={i.name} className="flex justify-between gap-3">
                <span className="truncate">{i.name}</span>
                <span className="font-medium tabular-nums">{peso.format(i.greenSpend)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="border-t px-4 py-2 text-xs text-muted-foreground">Orange: below 20% of purchases meeting green criteria.</p>
    </Card>
  )
}
