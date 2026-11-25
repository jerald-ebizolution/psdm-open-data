"use client"

import { Download } from "lucide-react"

import { downloadCsv } from "@/components/ocds/csv"
import { type GppSummary } from "@/lib/green-procurement-data"

/**
 * One open dataset (CSV) with green spend by item, avoided emissions and
 * DENR-certified products. Supplier names and IDs are never included.
 */
export function DatasetButton({
  data,
  fiscalYear,
}: {
  data: Pick<GppSummary, "categories" | "energy" | "denrProducts">
  fiscalYear: number
}) {
  const rows: (string | number)[][] = [
    ...data.categories.flatMap((c) =>
      c.items.map((i) => ["Green spend by item", c.name, i.name, Math.round(i.greenSpend), `${Math.round(c.compliance * 1000) / 10}% compliant`])
    ),
    ...data.energy.map((e) => ["Avoided emissions", e.category, e.name, Math.round(e.tco2e), e.factorBasis]),
    ...data.denrProducts.map((p) => ["Certified product", p.category, p.product, Math.round(p.purchases), `${p.certification}; ${p.agencies} buying agencies`]),
  ]
  return (
    <button
      type="button"
      onClick={() =>
        downloadCsv(`green-procurement-fy${fiscalYear}.csv`, ["Dataset", "Category", "Item", "Value (PHP or tCO2e)", "Notes"], rows)
      }
      className="inline-flex items-center gap-1.5 rounded-md border border-gray-200 bg-white px-2.5 py-0.5 text-xs font-medium text-gray-700 hover:bg-muted"
      title="Supplier names and IDs are left out to protect supplier privacy"
    >
      <Download className="size-3.5" aria-hidden /> Dataset (CSV)
    </button>
  )
}
