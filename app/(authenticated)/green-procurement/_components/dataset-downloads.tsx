"use client"

import { Download, FileText } from "lucide-react"

import { downloadCsv } from "@/components/ocds/csv"
import { type CategoryRow, type EnergyRow } from "@/lib/green-procurement-data"

/** Certified product without supplier details (never included in downloads). */
type PublicProduct = { product: string; category: string; certification: string; certificate: string; validUntil: string }

/** Open datasets as CSV. Supplier names and IDs are left out to protect supplier privacy. */
export function DatasetDownloads({
  fiscalYear,
  categories,
  energy,
  products,
}: {
  fiscalYear: number
  categories: Pick<CategoryRow, "name" | "spend" | "greenSpend" | "compliance">[]
  energy: Pick<EnergyRow, "name" | "units" | "mwhSaved" | "tco2e" | "factorBasis">[]
  products: PublicProduct[]
}) {
  const sets = [
    {
      label: "Green spend by category",
      run: () =>
        downloadCsv(
          `green-spend-by-category-fy${fiscalYear}.csv`,
          ["Category", "Total spend (PHP)", "Green spend (PHP)", "GPP compliance"],
          categories.map((c) => [c.name, Math.round(c.spend), Math.round(c.greenSpend), `${(c.compliance * 100).toFixed(1)}%`])
        ),
    },
    {
      label: "Avoided emissions by item",
      run: () =>
        downloadCsv(
          `avoided-emissions-by-item-fy${fiscalYear}.csv`,
          ["Item", "Units", "Energy saved (MWh)", "Avoided (tCO2e)", "Method"],
          energy.map((e) => [e.name, e.units, e.mwhSaved === null ? "" : Math.round(e.mwhSaved), Math.round(e.tco2e), e.factorBasis])
        ),
    },
    {
      label: "DENR-certified products",
      run: () =>
        downloadCsv(
          `denr-certified-products-fy${fiscalYear}.csv`,
          ["Product", "Category", "Certification", "Certificate", "Valid until"],
          products.map((p) => [p.product, p.category, p.certification, p.certificate, p.validUntil])
        ),
    },
  ]

  return (
    <div className="flex grow flex-col gap-2 px-5 py-4">
      {sets.map((d) => (
        <button
          key={d.label}
          type="button"
          onClick={d.run}
          className="flex min-h-12 cursor-pointer items-center gap-3 rounded-md border border-[#D7DCE3] bg-white px-3.5 text-left text-[#17233A] hover:bg-[#F5F8FC]"
        >
          <FileText className="size-4.5 flex-none text-[#1B355B]" strokeWidth={1.8} aria-hidden />
          <span className="grow text-sm font-semibold">{d.label}</span>
          <span className="text-xs font-semibold text-[#475467]">CSV</span>
          <Download className="size-4 flex-none text-[#1B355B]" aria-hidden />
        </button>
      ))}
      <p className="m-0 mt-auto flex gap-2 pt-2 text-xs leading-4.5 text-[#667085]">
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
          className="mt-0.5 flex-none"
        >
          <rect width="18" height="11" x="3" y="11" rx="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
        Datasets leave out supplier names and IDs to protect supplier privacy.
      </p>
    </div>
  )
}
