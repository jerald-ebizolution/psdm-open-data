"use client"

import { useMemo } from "react"
import { createColumnHelper } from "@tanstack/react-table"

import { AlertCell, DateCell, RefCell } from "@/components/ocds/cells"
import { type DataTableFeatures } from "@/components/ocds/data-table/features"
import { daysBetween, formatDays } from "@/components/ocds/format"
import { ListIndicatorCard, type FilterOption } from "@/components/ocds/list-indicator-card"
import { type R003Response, type R003Tender } from "@/lib/ocds-red-flags/types"

type Row = R003Tender & { periodDays: number; shortByDays: number }

const col = createColumnHelper<DataTableFeatures, Row>()

const muted = "text-[13px] whitespace-nowrap text-[#475467] tabular-nums"

const columns = col.columns([
  col.accessor("bidReferenceNo", { header: "Bid ref. no.", cell: (c) => <RefCell>{c.getValue()}</RefCell> }),
  col.accessor("noticeTitle", {
    header: "Notice title and procuring entity",
    cell: (c) => (
      <div className="flex max-w-105 min-w-56 flex-col gap-0.5 whitespace-normal">
        <span className="leading-snug font-semibold text-[#17233A]">{c.getValue()}</span>
        <span className="text-xs text-[#667085]">{c.row.original.procuringEntity}</span>
      </div>
    ),
  }),
  col.accessor("procurementMode", {
    header: "Mode",
    cell: (c) => <div className="max-w-36 min-w-24 text-[13px] leading-snug whitespace-normal text-[#475467]">{c.getValue()}</div>,
  }),
  col.accessor("publishedDate", { header: "Published", cell: (c) => <span className={muted}><DateCell value={c.getValue()} /></span> }),
  col.accessor("closingDate", { header: "Closing", cell: (c) => <span className={muted}><DateCell value={c.getValue()} /></span> }),
  col.accessor("periodDays", {
    header: "Period",
    cell: (c) => <span className="font-semibold whitespace-nowrap text-[#17233A] tabular-nums">{formatDays(c.getValue())}</span>,
  }),
  col.accessor("minimumDays", { header: "Minimum", cell: (c) => <span className={muted}>{formatDays(c.getValue())}</span> }),
  col.accessor("shortByDays", {
    header: "Short by",
    cell: (c) => <AlertCell align="left">{formatDays(c.getValue())}</AlertCell>,
  }),
])

export function R003Card({
  fiscalYear,
  fiscalYears,
  q,
  mode,
  modes,
  viewAll,
  data,
}: {
  fiscalYear: number
  fiscalYears: number[]
  q: string
  mode: string | null
  modes: FilterOption[]
  viewAll: boolean
  data: R003Response
}) {
  const rows = useMemo<Row[]>(
    () =>
      data.items.map((t) => {
        const periodDays = daysBetween(t.publishedDate, t.closingDate)
        return { ...t, periodDays, shortByDays: t.minimumDays - periodDays }
      }),
    [data.items]
  )

  return (
    <ListIndicatorCard
      code="R003"
      badges={["red-flag"]}
      severity="Critical"
      title="Submission Period Is Too Short"
      description="Bid notices whose time between publishing and the closing date is shorter than the minimum posting period for their procurement mode."
      fiscalYear={fiscalYear}
      fiscalYears={fiscalYears}
      search={{ value: q, placeholder: "Search title, entity or reference no." }}
      mode={{ value: mode, options: modes }}
      columns={columns}
      rows={rows}
      total={data.total}
      page={data.page}
      pageSize={data.pageSize}
      viewAll={viewAll}
      noun="flagged tenders"
      viewAllLabel="View all flagged tenders"
      csv={{
        filename: `r003-short-submission-period-fy${fiscalYear}.csv`,
        header: ["Bid reference no.", "Notice title", "Procuring entity", "Mode", "Published", "Closing", "Period (days)", "Minimum (days)", "Short by (days)"],
        row: (r) => [r.bidReferenceNo, r.noticeTitle, r.procuringEntity, r.procurementMode, r.publishedDate, r.closingDate, r.periodDays, r.minimumDays, r.shortByDays],
      }}
      notes={[
        {
          title: "How it’s computed",
          body: "Flag when (Closing date − Published date) < minimum posting period for the procurement mode. Public Bidding: 7 calendar days. Small Value Procurement: 3 calendar days (placeholder). Shopping: 3 calendar days (placeholder). Negotiated modes are not checked.",
        },
        {
          title: "Basis",
          body: "The Invitation to Bid is posted for 7 calendar days on PhilGEPS (RA 9184 Revised IRR, Sec. 21.2.1). The 3-day RFQ posting period for alternative modes is a placeholder until confirmed against the RA 12009 IRR and GPPB manual.",
        },
      ]}
    />
  )
}
