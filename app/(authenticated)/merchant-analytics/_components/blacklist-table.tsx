"use client"

import { Fragment, useMemo, useState } from "react"
import { ChevronRight, Download, Link2, Search } from "lucide-react"

import { downloadCsv } from "@/components/ocds/csv"
import { daysBetween, formatAwardDate } from "@/components/ocds/format"
import {
  type BlacklistedSupplier,
  type BlacklistOrder,
  type BlacklistReport,
  type BlacklistStatus,
} from "@/lib/merchant-analytics-data"
import { cn } from "@/lib/utils"

const PAGE_SIZE = 10

/** Badge colours: [background, text]. */
const BADGE = {
  Blacklisted: ["#FFF6E5", "#8A5A12"],
  Perpetual: ["#FBEAEE", "#9E0031"],
  Cleared: ["#E8F3EE", "#236148"],
  Flagged: ["#EAF1FE", "#2257C9"],
} as const
type BadgeLabel = keyof typeof BADGE

const STATUS_LABEL: Record<BlacklistStatus, BadgeLabel> = {
  active: "Blacklisted",
  perpetual: "Perpetual",
  delisted: "Cleared",
}

type View = "current" | "perpetual" | "delisted" | "linked" | "all"

/** Tab colours: [background, text, border]. */
const TABS: { key: Exclude<View, "all">; label: string; c: [string, string, string] }[] = [
  { key: "current", label: "Currently blacklisted", c: ["#FDF0F2", "#9E0031", "#F3C6D1"] },
  { key: "perpetual", label: "Perpetually blacklisted", c: ["#FBE3E7", "#7A0026", "#EFB3C0"] },
  { key: "delisted", label: "Delisted / cleared", c: ["#ECF7F1", "#236148", "#C6E2D4"] },
  { key: "linked", label: "New companies of blacklisted owners", c: ["#FFF8E6", "#8A5A12", "#F0D29A"] },
]

function Badge({ label, large }: { label: BadgeLabel; large?: boolean }) {
  const [bg, fg] = BADGE[label]
  return large ? (
    <span
      className="box-border inline-flex min-w-30 items-center justify-center gap-1.5 rounded-full border px-3 py-0.75 text-[13px] leading-5 font-semibold whitespace-nowrap"
      style={{ background: bg, color: fg, borderColor: `color-mix(in srgb, ${fg} 30%, transparent)` }}
    >
      <span className="size-1.5 rounded-full" style={{ background: fg }} aria-hidden />
      {label}
    </span>
  ) : (
    <span
      className="inline-flex h-5.5 items-center rounded-full px-2.5 text-xs font-semibold whitespace-nowrap"
      style={{ background: bg, color: fg }}
    >
      {label}
    </span>
  )
}

const period = (o: BlacklistOrder) =>
  `${formatAwardDate(o.startDate)} – ${o.endDate ? formatAwardDate(o.endDate) : "No end date"}`

function duration(o: BlacklistOrder) {
  if (!o.endDate) return "Perpetual"
  const years = Math.round(daysBetween(o.startDate, o.endDate) / 365)
  return `${years} year${years > 1 ? "s" : ""}`
}

const inView = (s: BlacklistedSupplier, view: View) =>
  view === "all" ||
  (view === "current" && s.status !== "delisted") ||
  (view === "linked" && s.linked.some((l) => l.registeredAfterBlacklisting)) ||
  s.status === view

export function BlacklistTable({
  report,
  regionNames,
}: {
  report: BlacklistReport
  regionNames: Record<string, string>
}) {
  const [q, setQ] = useState("")
  const [view, setView] = useState<View>("current")
  const [page, setPage] = useState(1)
  // The newest case starts open, as in the design.
  const [open, setOpen] = useState<Set<string>>(() => {
    const firstId = report.suppliers.find((s) => inView(s, "current"))?.id
    return new Set(firstId ? [firstId] : [])
  })

  const counts: Record<Exclude<View, "all">, number> = {
    current: report.current,
    perpetual: report.perpetual,
    delisted: report.delisted,
    linked: report.newLinkedCompanies,
  }

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return report.suppliers.filter((s) => {
      if (!inView(s, view)) return false
      if (!needle) return true
      return [s.name, s.id, ...s.orders.map((o) => o.agency), ...s.linked.map((l) => l.name)].some((v) =>
        v.toLowerCase().includes(needle)
      )
    })
  }, [report.suppliers, q, view])

  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const current = Math.min(page, pageCount)
  const visible = rows.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)

  const pick = (v: View) => {
    setView(v)
    setPage(1)
  }
  const toggle = (id: string) =>
    setOpen((o) => {
      const n = new Set(o)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })

  const exportCsv = () =>
    downloadCsv(
      "blacklisted-merchants.csv",
      ["Supplier", "Organization type", "Local / Foreign", "Region", "Times blacklisted", "Latest blacklisting by", "Latest period", "Status", "Linked companies"],
      rows.map((s) => {
        const latest = s.orders.at(-1)!
        return [
          s.name,
          s.businessType,
          s.orgType === "local" ? "Local" : "Foreign",
          regionNames[s.region] ?? s.region,
          s.orders.length,
          latest.agency,
          period(latest),
          STATUS_LABEL[s.status],
          s.linked.map((l) => l.name).join("; "),
        ]
      })
    )

  const th = "px-4 py-3 text-xs font-semibold text-[#475467] border-b border-[#E7EAF0]"

  return (
    <div className="rounded-lg border border-[#D7DCE3] bg-white">
      {/* Group tabs */}
      <div
        role="tablist"
        aria-label="Blacklist group"
        className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3 border-b border-[#E7EAF0] p-4"
      >
        {TABS.map((t) => {
          const on = view === t.key
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => pick(t.key)}
              className="box-border flex cursor-pointer flex-col items-start gap-1 rounded-lg text-left"
              style={{
                background: t.c[0],
                border: on ? "2px solid #1B355B" : `1px solid ${t.c[2]}`,
                padding: on ? "11px 13px" : "12px 14px",
              }}
            >
              <span className="text-xs font-semibold" style={{ color: t.c[1] }}>
                {t.label}
              </span>
              <span className="text-2xl leading-7.5 font-bold tabular-nums" style={{ color: t.c[1] }}>
                {counts[t.key].toLocaleString("en-US")}
              </span>
            </button>
          )
        })}
      </div>

      {/* Search + actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <label className="box-border flex h-9 w-72 max-w-full items-center gap-2 rounded-md border border-[#D7DCE3] bg-white px-3">
          <Search className="size-4 flex-none text-[#667085]" aria-hidden />
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              setPage(1)
            }}
            placeholder="Search supplier or agency"
            aria-label="Search supplier or agency"
            className="min-w-0 flex-auto border-0 bg-transparent text-sm outline-none"
          />
        </label>
        <div className="flex flex-wrap items-center gap-4">
          {view !== "all" && (
            <button
              type="button"
              onClick={() => pick("all")}
              className="cursor-pointer border-0 bg-transparent p-0 text-sm font-semibold text-[#1B355B] hover:underline"
            >
              Show all suppliers
            </button>
          )}
          <button
            type="button"
            disabled={!rows.length}
            onClick={exportCsv}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-[#D7DCE3] bg-white px-3 text-sm font-semibold text-[#344054] hover:bg-[#F5F8FC] disabled:cursor-default disabled:text-[#98A2B3]"
          >
            <Download className="size-4" aria-hidden />
            Export CSV
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-270 border-collapse text-sm">
          <thead>
            <tr className="bg-[#F8F9FB] text-left">
              <th scope="col" className="w-10 border-b border-[#E7EAF0] py-3 pl-3">
                <span className="sr-only">Details</span>
              </th>
              <th scope="col" className={th}>
                Supplier
              </th>
              <th scope="col" className={th}>
                Organization Type
              </th>
              <th scope="col" className={cn(th, "text-center")}>
                Times Blacklisted
              </th>
              <th scope="col" className={th}>
                Latest Blacklisting
              </th>
              <th scope="col" className={th}>
                Status
              </th>
              <th scope="col" className={th}>
                Linked Companies
              </th>
            </tr>
          </thead>
          <tbody>
            {visible.map((s) => {
              const latest = s.orders.at(-1)!
              const expanded = open.has(s.id)
              const cell = cn("px-4 py-2.5", !expanded && "border-b border-[#F0F2F5]")
              return (
                <Fragment key={s.id}>
                  <tr className={cn("hover:bg-[#F8F9FB]", expanded && "bg-[#F8F9FB]")}>
                    <td className={cn("w-10 py-2.5 pl-3", !expanded && "border-b border-[#F0F2F5]")}>
                      <button
                        type="button"
                        aria-expanded={expanded}
                        aria-label={`${expanded ? "Hide" : "Show"} details for ${s.name}`}
                        onClick={() => toggle(s.id)}
                        className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent text-[#475467] hover:bg-[#EEF1F5]"
                      >
                        <ChevronRight
                          className={cn("size-4 transition-transform duration-150", expanded && "rotate-90")}
                          aria-hidden
                        />
                      </button>
                    </td>
                    <td className={cell}>
                      <span className="block font-semibold text-[#1B355B]">{s.name}</span>
                      <span className="block text-xs text-[#667085]">{regionNames[s.region] ?? s.region}</span>
                    </td>
                    <td className={cn(cell, "text-[#475467]")}>
                      <span className="block">{s.businessType}</span>
                      <span className="block text-xs text-[#667085]">{s.orgType === "local" ? "Local" : "Foreign"}</span>
                    </td>
                    <td className={cn(cell, "text-center")}>
                      <span className="inline-flex size-6.5 items-center justify-center rounded-full bg-[#FBEAEE] text-[13px] font-bold text-[#9E0031] tabular-nums">
                        {s.orders.length}
                      </span>
                    </td>
                    <td className={cn(cell, "text-[#475467]")}>
                      <span className="block text-[#17233A]">{latest.agency}</span>
                      <span className="block text-xs text-[#667085] tabular-nums">{period(latest)}</span>
                    </td>
                    <td className={cell}>
                      <Badge label={STATUS_LABEL[s.status]} large />
                    </td>
                    <td className={cell}>
                      {s.linked.length ? (
                        <button
                          type="button"
                          onClick={() => !expanded && toggle(s.id)}
                          className="inline-flex h-6 cursor-pointer items-center gap-1.5 rounded border border-[#F0D29A] bg-[#FFF6E5] px-2 text-xs font-semibold text-[#6B4A00]"
                        >
                          <Link2 className="size-3" strokeWidth={2.4} aria-hidden />
                          {s.linked.length} linked
                        </button>
                      ) : (
                        <span className="text-[13px] text-[#667085]">None</span>
                      )}
                    </td>
                  </tr>
                  {expanded && <SupplierDetail supplier={s} />}
                </Fragment>
              )
            })}
            {!visible.length && (
              <tr>
                <td colSpan={7} className="py-10 text-center text-[#667085]">
                  No suppliers match the selected filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Footer + pagination */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E7EAF0] px-4 py-3 text-[13px] text-[#667085]">
        <span>
          {rows.length
            ? `Showing ${(current - 1) * PAGE_SIZE + 1}–${(current - 1) * PAGE_SIZE + visible.length} of ${rows.length} suppliers`
            : "No suppliers"}
        </span>
        <div className="flex gap-1.5">
          <PageButton disabled={current <= 1} onClick={() => setPage(current - 1)}>
            Previous
          </PageButton>
          {Array.from({ length: pageCount }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              type="button"
              aria-current={p === current ? "page" : undefined}
              onClick={() => setPage(p)}
              className={cn(
                "size-8 cursor-pointer rounded-md border text-[13px]",
                p === current
                  ? "border-[#1B355B] bg-[#E9EEF6] font-bold text-[#1B355B]"
                  : "border-[#D7DCE3] bg-white font-semibold text-[#1B355B] hover:bg-[#F5F8FC]"
              )}
            >
              {p}
            </button>
          ))}
          <PageButton disabled={current >= pageCount} onClick={() => setPage(current + 1)}>
            Next
          </PageButton>
        </div>
      </div>
    </div>
  )
}

function PageButton({
  disabled,
  onClick,
  children,
}: {
  disabled: boolean
  onClick: () => void
  children: string
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="h-8 cursor-pointer rounded-md border border-[#D7DCE3] bg-white px-3 text-[13px] font-semibold text-[#1B355B] hover:bg-[#F5F8FC] disabled:cursor-default disabled:border-[#E7EAF0] disabled:bg-[#F8F9FB] disabled:text-[#98A2B3]"
    >
      {children}
    </button>
  )
}

const CARD = "rounded-lg border border-[#E7EAF0] bg-white px-3.5 py-3"
const KICKER = "text-[11px] font-bold tracking-[0.06em] text-[#667085] uppercase"

function SupplierDetail({ supplier: s }: { supplier: BlacklistedSupplier }) {
  return (
    <tr>
      <td colSpan={7} className="border-b border-[#E7EAF0] bg-[#F8F9FB] pt-1 pr-4 pb-5 pl-13">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,360px),1fr))] gap-6 pt-3">
          <div className="flex flex-col gap-2">
            <span className={KICKER}>Blacklisting history</span>
            {[...s.orders].reverse().map((o) => (
              <div key={o.startDate} className={CARD}>
                <div className="flex justify-between gap-3">
                  <span className="text-sm font-semibold text-[#17233A]">{o.agency}</span>
                  <span className="text-xs whitespace-nowrap text-[#667085]">{duration(o)}</span>
                </div>
                <span className="mt-0.5 block text-xs text-[#667085] tabular-nums">{period(o)}</span>
                <span className="mt-1 block text-[13px] text-[#344054]">{o.reason}</span>
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-2">
            <span className={KICKER}>Companies with the same beneficial owner</span>
            {s.linked.length ? (
              s.linked.map((l) => (
                <div key={l.name} className={CARD}>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-[#1B355B]">{l.name}</span>
                    {l.registeredAfterBlacklisting && <Badge label="Flagged" />}
                  </div>
                  <span className="mt-0.5 block text-xs text-[#667085]">
                    Registered {formatAwardDate(l.registeredOn)} · Shared owner {l.sharedOwner}
                  </span>
                  <span className="mt-1 block text-[13px] text-[#344054]">
                    {l.registeredAfterBlacklisting
                      ? `Registered after ${s.name} was first blacklisted.`
                      : "Shares an owner with this supplier."}
                  </span>
                </div>
              ))
            ) : (
              <span className="text-[13px] text-[#475467]">
                No other registered company shares an owner with this supplier.
              </span>
            )}
          </div>
        </div>
      </td>
    </tr>
  )
}
