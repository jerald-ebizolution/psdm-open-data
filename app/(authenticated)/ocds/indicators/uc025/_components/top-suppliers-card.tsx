"use client"

import { useMemo, useTransition } from "react"
import { usePathname, useRouter } from "next/navigation"
import { ChevronDown, Download } from "lucide-react"

import { DataTable } from "@/components/ocds/data-table/data-table"
import { downloadCsv } from "@/components/ocds/csv"
import { formatCount, formatPercent } from "@/components/ocds/format"
import { cn } from "@/lib/utils"

import { columns } from "./columns"
import { type SupplierRow, type Uc025Supplier } from "./types"

const FIELDS_USED = ["Award Reference No.", "Awardee Organization Name", "Contract Amount", "Award Date"]

const peso = (n: number) => `₱${n.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

function toRows(suppliers: Uc025Supplier[], totalContractValue: number): SupplierRow[] {
  const max = Math.max(...suppliers.map((s) => s.totalContractAmount), 1)
  return suppliers.map((s) => ({
    ...s,
    share: totalContractValue ? s.totalContractAmount / totalContractValue : 0,
    relativeShare: s.totalContractAmount / max,
  }))
}

function exportCsv(rows: SupplierRow[], fiscalYear: number) {
  downloadCsv(
    `uc025-top-10-suppliers-fy${fiscalYear}.csv`,
    ["Rank", "Supplier ID", "Supplier", "Region", "Contracts", "Total contract amount (PHP)", "Share of total value (%)"],
    rows.map((r) => [
      r.rank,
      r.supplierId,
      r.supplierName,
      r.region,
      r.contractCount,
      r.totalContractAmount.toFixed(2),
      (r.share * 100).toFixed(2),
    ])
  )
}

type TopSuppliersCardProps = {
  fiscalYear: number
  /** From GET /api/ocds/fiscal-years. */
  fiscalYears: number[]
  /** From GET /api/ocds/indicators/uc025?fy= */
  suppliers: Uc025Supplier[]
  /** From GET /api/ocds/total-contract?fy= → `amount`. */
  totalContractValue: number
  /** From GET /api/ocds/suppliers-awarded?fy= → `count` (for the footer). */
  awardedSuppliers?: number
}

export function TopSuppliersCard({
  fiscalYear,
  fiscalYears,
  suppliers,
  totalContractValue,
  awardedSuppliers,
}: TopSuppliersCardProps) {
  const router = useRouter()
  const pathname = usePathname()
  const [isPending, startTransition] = useTransition()

  const rows = useMemo(() => toRows(suppliers, totalContractValue), [suppliers, totalContractValue])
  const top10Total = rows.reduce((sum, r) => sum + r.totalContractAmount, 0)
  const top10Share = totalContractValue ? top10Total / totalContractValue : 0

  const changeYear = (fy: string) => startTransition(() => router.push(`${pathname}?fy=${fy}`, { scroll: false }))

  return (
    <section
      aria-labelledby="si-h"
      className={cn(
        "overflow-hidden rounded-[10px] border border-[#D7DCE3] bg-white transition-opacity",
        isPending && "opacity-60"
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E7EAF0] p-5">
        <div className="flex min-w-0 flex-[1_1_360px] flex-col gap-1.5">
          <span className="flex items-center gap-2">
            <span className="inline-flex h-6 items-center rounded bg-[#1B355B] px-2 text-xs font-bold tracking-[0.04em] text-white">
              UC025
            </span>
            <span className="inline-flex h-5.5 items-center rounded-full bg-[#EAF1FE] px-2 text-xs font-semibold text-[#2257C9]">
              Indicator
            </span>
          </span>
          <h2 id="si-h" className="m-0 text-[22px] leading-7.5 font-bold text-[#17233A]">
            Top 10 Suppliers by Contract Value
          </h2>
          <p className="m-0 max-w-205 text-sm leading-5.25 text-[#475467]">
            The 10 suppliers with the largest total contracted amount nationwide, and their share of all contracted value.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-[13px] text-[#475467]">
            Fiscal year
            <span className="relative inline-flex">
              <select
                value={String(fiscalYear)}
                disabled={isPending}
                onChange={(e) => changeYear(e.target.value)}
                className="h-9 cursor-pointer appearance-none rounded-md border border-[#D7DCE3] bg-white pr-9 pl-3 text-sm text-[#17233A] disabled:opacity-60"
              >
                {fiscalYears.map((fy) => (
                  <option key={fy} value={String(fy)}>
                    FY {fy}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-[#475467]"
                aria-hidden
              />
            </span>
          </label>
          <button
            type="button"
            onClick={() => exportCsv(rows, fiscalYear)}
            disabled={!rows.length}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-[#D7DCE3] bg-white px-3 text-sm font-semibold text-[#344054] hover:bg-[#F5F8FC] disabled:cursor-default disabled:text-[#98A2B3]"
          >
            <Download className="size-4" aria-hidden />
            Export CSV
          </button>
        </div>
      </div>

      {/* Headline figure */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-[#E7EAF0] bg-[#F8F9FB] px-5 py-3.5">
        <div className="flex min-w-37.5 flex-col gap-0.5 rounded-lg border border-[#E7EAF0] bg-white px-3.5 py-2.5">
          <span className="text-xs font-semibold text-[#667085]">Top 10 share of contract value</span>
          <span className="text-[22px] leading-7 font-bold text-[#17233A] tabular-nums">
            {formatPercent(top10Share, 1)}
          </span>
        </div>
        <span className="text-[13px] text-[#475467] tabular-nums">
          {peso(top10Total)} of {peso(totalContractValue)} · FY {fiscalYear}
        </span>
      </div>

      {/* Table */}
      <DataTable columns={columns} data={rows} />

      {/* Status */}
      <div className="border-t border-[#E7EAF0] px-5 py-3 text-[13px] text-[#667085]">
        {rows.length
          ? `Top ${rows.length}${awardedSuppliers ? ` of ${formatCount(awardedSuppliers)} awarded suppliers` : " suppliers"}, largest contract value first`
          : "No awarded suppliers for this fiscal year"}
      </div>

      {/* Footer notes */}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,360px),1fr))] gap-x-8 gap-y-3 border-t border-[#E7EAF0] bg-[#F8F9FB] px-5 py-3.5">
        <div className="flex flex-col gap-0.5">
          <span className="text-xs font-semibold text-[#17233A]">How it’s computed</span>
          <span className="text-xs leading-4.5 text-[#475467]">
            Rank suppliers by total Contract Amount; add up the top 10 and divide by total contracted value × 100.
          </span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-xs font-semibold text-[#17233A]">Fields used</span>
          <span className="text-xs leading-4.5 text-[#475467]">{FIELDS_USED.join(" · ")}</span>
        </div>
      </div>
    </section>
  )
}
