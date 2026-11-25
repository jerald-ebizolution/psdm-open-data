"use client"

import { BarChart3 } from "lucide-react"
import { useState } from "react"

import { formatCount } from "@/components/ocds/format"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"

const peso = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP", notation: "compact", maximumFractionDigits: 1 })

type Item = { code: string; name: string; orders: number; value: number }

/** Most Ordered Items with an Orders / Value toggle. */
export function MostOrderedItems({ items, limit = 6 }: { items: Item[]; limit?: number }) {
  const [by, setBy] = useState<"orders" | "value">("orders")
  const rows = [...items].sort((a, b) => b[by] - a[by]).slice(0, limit)
  const max = Math.max(1, ...rows.map((r) => r[by]))

  return (
    <Card className="h-full gap-0 py-0">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-3.5 pb-3">
        <h2 className="flex items-center text-sm font-semibold text-gray-900">
          <BarChart3 className="mr-2 size-4 text-blue-600" aria-hidden />
          Most Ordered Items
        </h2>
        <div role="tablist" aria-label="Rank by" className="flex rounded-lg bg-muted p-1">
          {(["orders", "value"] as const).map((k) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={by === k}
              onClick={() => setBy(k)}
              className={cn(
                "rounded-md px-3 py-1 text-sm capitalize transition-colors",
                by === k ? "bg-white font-semibold text-[#313D85] shadow-sm" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {k}
            </button>
          ))}
        </div>
      </div>
      <ul className="space-y-3 px-4 pb-4">
        {rows.map((r) => (
          <li
            key={r.code}
            className="grid grid-cols-[minmax(0,1fr)_minmax(4rem,40%)_auto] items-center gap-4 text-sm"
            title={`${formatCount(r.orders)} orders · ${peso.format(r.value)}`}
          >
            <span className="min-w-0">
              <span className="block truncate">{r.name}</span>
              <span className="block text-xs text-muted-foreground">UNSPSC {r.code}</span>
            </span>
            <span className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
              <span className="block h-full rounded-full bg-[#0088FE]" style={{ width: `${(r[by] / max) * 100}%` }} />
            </span>
            <span className="min-w-14 text-right font-semibold tabular-nums">
              {by === "orders" ? formatCount(r.orders) : peso.format(r.value)}
            </span>
          </li>
        ))}
        {!rows.length && <li className="text-sm text-muted-foreground">No orders for the selected filters.</li>}
      </ul>
    </Card>
  )
}
