"use client"

import { Search } from "lucide-react"
import { useMemo, useState } from "react"

import { formatAwardDate } from "@/components/ocds/format"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  PO_STATUS_LABEL,
  type PurchaseOrder,
  type SearchItem,
  type StockStatus,
} from "@/lib/virtual-store-data"
import { cn } from "@/lib/utils"

const peso = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP", minimumFractionDigits: 2, maximumFractionDigits: 2 })

const STOCK: Record<StockStatus, { label: string; className: string }> = {
  in: { label: "In stock", className: "text-foreground" },
  low: { label: "Low stock", className: "text-amber-700" },
  out: { label: "Out of stock", className: "text-red-700" },
}

type PriceItem = SearchItem & { storePrice: number; stock: StockStatus }

/** Look up an item (name or UNSPSC code) or a PO number; compare against external benchmarks. */
export function PriceSearch({
  items,
  orders,
  initialQuery = "bond paper",
}: {
  items: PriceItem[]
  orders: PurchaseOrder[]
  initialQuery?: string
}) {
  const [q, setQ] = useState(initialQuery)

  const { po, rows } = useMemo(() => {
    const needle = q.trim().toLowerCase()
    if (!needle) return { po: null, rows: items }
    const po = orders.find((o) => o.number.toLowerCase().includes(needle)) ?? null
    if (po) {
      const codes = new Set(po.lines.map((l) => l.code))
      return { po, rows: items.filter((i) => codes.has(i.code)) }
    }
    return { po: null, rows: items.filter((i) => i.name.toLowerCase().includes(needle) || i.code.includes(needle)) }
  }, [q, items, orders])

  return (
    <Card className="gap-0 py-0">
      <div className="flex flex-wrap items-start justify-between gap-3 px-4 pt-3.5 pb-3">
        <div className="space-y-0.5">
          <h2 className="flex items-center text-sm font-semibold text-gray-900">
            <Search className="mr-2 size-4 text-blue-600" aria-hidden />
            Price Search
          </h2>
          <p className="pl-6 text-xs text-gray-500">Look up a PO or item; compare against external e-commerce benchmarks</p>
        </div>
        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={`Item, UNSPSC code or PO number (e.g. ${orders[0]?.number ?? "PO-…"})`}
            aria-label="Search item or PO number"
            className="pl-9"
          />
        </div>
      </div>

      {po && (
        <p className="border-t bg-blue-50/60 px-4 py-2 text-xs">
          <span className="font-semibold">{po.number}</span> · {po.agency} · {formatAwardDate(po.date)} ·{" "}
          {PO_STATUS_LABEL[po.status]} · {peso.format(po.total)}
        </p>
      )}

      <div className="overflow-x-auto border-t">
        <table className="w-full min-w-180 text-sm">
          <thead className="bg-muted/50">
            <tr className="text-left text-xs text-muted-foreground">
              <th className="py-2.5 pl-4 font-medium">Item</th>
              <th className="py-2.5 font-medium">Unit</th>
              <th className="py-2.5 text-right font-medium">Virtual Store price</th>
              <th className="py-2.5 text-right font-medium">External benchmark</th>
              <th className="py-2.5 text-right font-medium">Difference</th>
              <th className="py-2.5 pr-4 pl-6 font-medium">Stock</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((i) => {
              const diff = i.external ? i.storePrice / i.external - 1 : null
              return (
                <tr key={i.code} className="border-t">
                  <td className="py-2.5 pl-4">
                    <p className="font-medium">{i.name}</p>
                    <p className="text-xs text-muted-foreground">UNSPSC {i.code}</p>
                  </td>
                  <td className="py-2.5">{i.unit}</td>
                  <td className="py-2.5 text-right tabular-nums">{peso.format(i.storePrice)}</td>
                  <td className="py-2.5 text-right tabular-nums">
                    {i.external ? peso.format(i.external) : <span className="text-muted-foreground">No match</span>}
                  </td>
                  <td
                    className={cn(
                      "py-2.5 text-right font-semibold tabular-nums",
                      diff === null ? "text-muted-foreground" : diff <= 0 ? "text-green-700" : "text-red-700"
                    )}
                  >
                    {diff === null ? "—" : `${diff > 0 ? "+" : "−"}${Math.abs(diff * 100).toFixed(1)}%`}
                  </td>
                  <td className={cn("py-2.5 pr-4 pl-6", STOCK[i.stock].className)}>{STOCK[i.stock].label}</td>
                </tr>
              )
            })}
            {!rows.length && (
              <tr>
                <td colSpan={6} className="py-8 text-center text-muted-foreground">
                  No item or PO matches “{q}”.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Card>
  )
}
