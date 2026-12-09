"use client"

import { useEffect, useRef, useState, useTransition, type ReactNode } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { type ColumnDef, type RowData } from "@tanstack/react-table"
import { ArrowRight, ChevronDown, ChevronLeft, ChevronRight, Download, Search } from "lucide-react"

import { downloadCsv } from "@/components/ocds/csv"
import { DataTable } from "@/components/ocds/data-table/data-table"
import { type DataTableFeatures } from "@/components/ocds/data-table/features"
import { formatCount } from "@/components/ocds/format"
import { cn } from "@/lib/utils"

const ALL = "all"
const SEARCH_DEBOUNCE_MS = 350

export type CardBadge = "indicator" | "red-flag" | "possible-irregularity"
export type FilterOption = { code: string; name: string }
type CsvValue = string | number

export type ListIndicatorCardProps<TRow extends RowData> = {
  // Header
  code: string
  badges: CardBadge[]
  /** Red-flag severity shown in the badge, e.g. "Critical red flag". */
  severity?: "Critical" | "High"
  title: string
  description: string

  // Filters (values come from the URL; changes are pushed back to it)
  fiscalYear: number
  fiscalYears: number[]
  search?: { value: string; placeholder: string }
  mode?: { value: string | null; options: FilterOption[] }
  region?: { value: string | null; options: FilterOption[] }
  /** Shown above the table when there is no search box. */
  summary?: ReactNode

  // Table
  columns: ColumnDef<DataTableFeatures, TRow>[]
  rows: TRow[]
  total: number
  page: number
  pageSize: number
  viewAll: boolean

  // Status bar, e.g. "Showing 1–5 of 23 flagged tenders"
  noun: string
  statusSuffix?: string
  viewAllLabel: string

  // Export
  csv: { filename: string; header: string[]; row: (row: TRow) => CsvValue[] }

  // Footer, e.g. [{ title: "How it's computed", body }, { title: "Basis", body }]
  notes: { title: string; body: ReactNode }[]
}

const outlineButton =
  "inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-[#D7DCE3] bg-white px-3 text-sm font-semibold text-[#344054] hover:bg-[#F5F8FC] disabled:cursor-default disabled:text-[#98A2B3] disabled:hover:bg-white"

export function ListIndicatorCard<TRow extends RowData>(props: ListIndicatorCardProps<TRow>) {
  const { setParams, isPending } = useUrlParams()
  const { rows, total, page, pageSize, viewAll } = props

  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  const from = total ? (page - 1) * pageSize + 1 : 0
  const to = (page - 1) * pageSize + rows.length
  const status = total
    ? `Showing ${formatCount(from)}–${formatCount(to)} of ${formatCount(total)} ${props.noun}${props.statusSuffix ?? ""}`
    : `No ${props.noun} for the selected filters`

  return (
    <section
      aria-label={`${props.code} ${props.title}`}
      className={cn(
        "overflow-hidden rounded-[10px] border border-[#D7DCE3] bg-white transition-opacity",
        isPending && "opacity-60"
      )}
    >
      {/* Header: code, badges, title, description; filters and export on the right */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E7EAF0] p-5">
        <div className="flex min-w-0 flex-[1_1_480px] flex-col gap-1.5">
          <span className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-6 items-center rounded bg-[#1B355B] px-2 text-xs font-bold tracking-[0.04em] text-white">
              {props.code}
            </span>
            {props.badges.map((b) => (
              <Badge key={b} kind={b} severity={props.severity} />
            ))}
          </span>
          <h2 className="m-0 text-[22px] leading-7.5 font-bold text-[#17233A]">{props.title}</h2>
          <p className="m-0 max-w-205 text-sm leading-5.25 text-[#475467]">{props.description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <NativeSelect
            label="Fiscal year"
            value={String(props.fiscalYear)}
            options={props.fiscalYears.map((fy) => ({ code: String(fy), name: `FY ${fy}` }))}
            disabled={isPending}
            onChange={(v) => setParams({ fy: v })}
          />
          {props.mode && (
            <NativeSelect
              label="Mode"
              allLabel="All modes"
              className="min-w-37.5"
              value={props.mode.value}
              options={props.mode.options}
              disabled={isPending}
              onChange={(mode) => setParams({ mode })}
            />
          )}
          {props.region && (
            <NativeSelect
              label="Region"
              allLabel="All regions"
              className="min-w-37.5"
              value={props.region.value}
              options={props.region.options}
              disabled={isPending}
              onChange={(region) => setParams({ region })}
            />
          )}
          <button
            type="button"
            className={outlineButton}
            disabled={!rows.length}
            onClick={() => downloadCsv(props.csv.filename, props.csv.header, rows.map(props.csv.row))}
          >
            <Download className="size-4" aria-hidden />
            Export CSV
          </button>
        </div>
      </div>

      {/* Search or summary */}
      {(props.search || props.summary) && (
        <div className="flex flex-wrap items-center gap-4 border-b border-[#E7EAF0] px-5 py-3">
          {props.search ? (
            <SearchBox
              initialValue={props.search.value}
              placeholder={props.search.placeholder}
              onSearch={(q) => setParams({ q })}
            />
          ) : (
            props.summary
          )}
        </div>
      )}

      {/* Table — one server page at a time */}
      <DataTable
        key={`${page}-${pageSize}-${total}`}
        columns={props.columns}
        data={rows}
        pageSize={Math.max(pageSize, rows.length)}
      />

      {/* Status + paging */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E7EAF0] px-5 py-3 text-[13px] text-[#667085]">
        <p className="m-0">{status}</p>
        {viewAll ? (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className={cn(outlineButton, "w-9 justify-center px-0")}
              aria-label="Previous page"
              disabled={page <= 1 || isPending}
              onClick={() => setParams({ page: String(page - 1) })}
            >
              <ChevronLeft className="size-4" />
            </button>
            <span className="tabular-nums">
              Page {formatCount(page)} of {formatCount(pageCount)}
            </span>
            <button
              type="button"
              className={cn(outlineButton, "w-9 justify-center px-0")}
              aria-label="Next page"
              disabled={page >= pageCount || isPending}
              onClick={() => setParams({ page: String(page + 1) })}
            >
              <ChevronRight className="size-4" />
            </button>
            <button type="button" className={outlineButton} onClick={() => setParams({ view: null })}>
              Show fewer
            </button>
          </div>
        ) : (
          total > pageSize && (
            <button
              type="button"
              onClick={() => setParams({ view: "all" })}
              className="box-border inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-[#1B355B] bg-white px-3.5 text-[13px] font-semibold text-[#1B355B] hover:bg-[#F4F7FB]"
            >
              {props.viewAllLabel}
              <ArrowRight className="size-3.5" strokeWidth={2.2} aria-hidden />
            </button>
          )
        )}
      </div>

      {/* Footer notes */}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,360px),1fr))] gap-x-8 gap-y-3 border-t border-[#E7EAF0] bg-[#F8F9FB] px-5 py-3.5">
        {props.notes.map((n) => (
          <div key={n.title} className="flex flex-col gap-0.5">
            <span className="text-xs font-semibold text-[#17233A]">{n.title}</span>
            <span className="text-xs leading-4.5 text-[#475467]">{n.body}</span>
          </div>
        ))}
      </div>
    </section>
  )
}

/**
 * Updates query params in the URL (null/"" removes one). Any change other than
 * `page` resets paging to page 1. Runs as a transition so the current table
 * stays visible (dimmed) while the server renders the new one.
 */
function useUrlParams() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()

  const setParams = (changes: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString())
    for (const [key, value] of Object.entries(changes)) {
      if (value === null || value === "") params.delete(key)
      else params.set(key, value)
    }
    if (!("page" in changes)) params.delete("page")
    const qs = params.toString()
    startTransition(() => router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false }))
  }

  return { setParams, isPending }
}

function Badge({ kind, severity }: { kind: CardBadge; severity?: "Critical" | "High" }) {
  const pill = "inline-flex h-5.5 items-center rounded-full px-2 text-xs font-semibold whitespace-nowrap"
  if (kind === "indicator")
    return (
      <span className={pill} style={{ background: "#EAF1FE", color: "#2257C9" }}>
        Indicator
      </span>
    )
  if (kind === "red-flag") {
    const [bg, fg] = severity === "High" ? ["#FDEEE6", "#A13F0B"] : ["#FBEAEE", "#9E0031"]
    return (
      <span className={pill} style={{ background: bg, color: fg }}>
        {severity ? `${severity} red flag` : "Red flag"}
      </span>
    )
  }
  return <span className={cn(pill, "border border-[#F0D29A] bg-[#FFF6E5] text-[#6B4A00]")}>Possible irregularity</span>
}

/** Labelled native dropdown, as in the design. `allLabel` adds a "no filter" first option. */
function NativeSelect({
  label,
  allLabel,
  value,
  options,
  disabled,
  className,
  onChange,
}: {
  label: string
  allLabel?: string
  value: string | null
  options: FilterOption[]
  disabled?: boolean
  className?: string
  onChange: (code: string | null) => void
}) {
  return (
    <label className="flex items-center gap-2 text-[13px] text-[#475467]">
      {label}
      <span className={cn("relative inline-flex", className)}>
        <select
          value={value ?? ALL}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value === ALL ? null : e.target.value)}
          className="h-9 w-full cursor-pointer appearance-none rounded-md border border-[#D7DCE3] bg-white pr-9 pl-3 text-sm text-[#17233A] disabled:opacity-60"
        >
          {allLabel !== undefined && <option value={ALL}>{allLabel}</option>}
          {options.map((o) => (
            <option key={o.code} value={o.code}>
              {o.name}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-[#475467]"
          aria-hidden
        />
      </span>
    </label>
  )
}

function SearchBox({
  initialValue,
  placeholder,
  onSearch,
}: {
  initialValue: string
  placeholder: string
  onSearch: (q: string) => void
}) {
  const [value, setValue] = useState(initialValue)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  return (
    <label className="box-border flex h-9 w-80 max-w-full items-center gap-2 rounded-md border border-[#D7DCE3] bg-white px-3 focus-within:border-[#1B355B]">
      <Search className="size-4 flex-none text-[#667085]" aria-hidden />
      <input
        type="search"
        value={value}
        placeholder={placeholder}
        aria-label={placeholder}
        className="min-w-0 flex-auto border-0 bg-transparent text-sm outline-none"
        onChange={(e) => {
          const next = e.target.value
          setValue(next)
          clearTimeout(timer.current)
          timer.current = setTimeout(() => onSearch(next.trim()), SEARCH_DEBOUNCE_MS)
        }}
      />
    </label>
  )
}
