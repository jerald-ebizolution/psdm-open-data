"use client"

import { createColumnHelper } from "@tanstack/react-table"

import { type DataTableFeatures } from "@/components/ocds/data-table/features"
import { formatCount, formatPercent } from "@/components/ocds/format"
import { type SupplierRow } from "./types"

const columnHelper = createColumnHelper<DataTableFeatures, SupplierRow>()

const peso = (n: number) => `₱${n.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export const columns = columnHelper.columns([
  columnHelper.accessor("rank", {
    header: "Rank",
    enableSorting: false,
    cell: ({ getValue }) => <span className="text-sm font-semibold text-[#667085] tabular-nums">{getValue()}</span>,
  }),
  columnHelper.accessor("supplierName", {
    header: "Supplier",
    enableSorting: false,
    cell: ({ getValue }) => <span className="font-semibold text-[#17233A]">{getValue()}</span>,
  }),
  columnHelper.accessor("region", {
    header: "Region",
    enableSorting: false,
    cell: ({ getValue }) => <span className="text-[#475467]">{getValue()}</span>,
  }),
  columnHelper.accessor("contractCount", {
    header: "Contracts",
    enableSorting: false,
    cell: ({ getValue }) => <span className="font-semibold text-[#17233A] tabular-nums">{formatCount(getValue())}</span>,
  }),
  columnHelper.accessor("totalContractAmount", {
    header: "Total contract amount",
    enableSorting: false,
    cell: ({ getValue }) => <span className="font-semibold text-[#17233A] tabular-nums">{peso(getValue())}</span>,
  }),
  columnHelper.accessor("share", {
    header: "Share of total value",
    enableSorting: false,
    cell: ({ getValue }) => <span className="font-semibold text-[#17233A] tabular-nums">{formatPercent(getValue())}</span>,
  }),
])
