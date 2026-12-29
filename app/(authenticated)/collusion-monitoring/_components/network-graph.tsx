"use client"

import { Search, X } from "lucide-react"
import { useMemo, useState } from "react"

import { GRAPH_H, GRAPH_W } from "./graph-layout"
import { riskColor, riskLevel } from "./risk"

export type GraphSupplier = {
  id: string
  name: string
  tenders: number
  risk: number
  /** Position and dot size; absent when the supplier isn't drawn on the graph. */
  node?: { x: number; y: number; size: number }
}
export type GraphLink = { source: string; target: string; shared: number; signals: string }

export function BidderNetworkPanel({ suppliers, links }: { suppliers: GraphSupplier[]; links: GraphLink[] }) {
  const [sel, setSel] = useState<string | null>(null)
  const [q, setQ] = useState("")
  const byId = useMemo(() => new Map(suppliers.map((s) => [s.id, s])), [suppliers])
  const drawn = suppliers.filter((s) => s.node)

  const selected = sel ? byId.get(sel) : undefined
  const mine = sel ? links.filter((l) => l.source === sel || l.target === sel) : []
  const linked = new Set(mine.flatMap((l) => [l.source, l.target]))
  const seg = (l: GraphLink) => {
    const a = byId.get(l.source)?.node
    const b = byId.get(l.target)?.node
    return a && b ? `M${a.x},${a.y}L${b.x},${b.y}` : ""
  }
  const onPath = mine.map(seg).join(" ")
  const offPath = links
    .filter((l) => !(sel && (l.source === sel || l.target === sel)))
    .map(seg)
    .join(" ")

  const needle = q.trim().toLowerCase()
  const list = needle
    ? suppliers.filter((s) => s.name.toLowerCase().includes(needle)).slice(0, 8)
    : suppliers.slice(0, 8)

  return (
    <div className="flex flex-wrap">
      {/* Graph */}
      <div className="box-border min-w-0 flex-[999_1_600px] overflow-x-auto p-4">
        <div
          role="group"
          aria-label={`Bidder network of ${drawn.length} most-connected suppliers`}
          className="relative h-130 min-w-160 rounded-lg border border-[#E7EAF0] bg-[#F8F9FB]"
        >
          <svg
            aria-hidden
            viewBox={`0 0 ${GRAPH_W} ${GRAPH_H}`}
            preserveAspectRatio="none"
            className="absolute inset-0 size-full"
          >
            {offPath && (
              <path d={offPath} fill="none" stroke="#C3CEDF" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
            )}
            {onPath && (
              <path d={onPath} fill="none" stroke="#1B355B" strokeWidth={2.5} vectorEffect="non-scaling-stroke" />
            )}
          </svg>
          {drawn.map((s) => {
            const n = s.node!
            const on = sel === s.id
            const dim = sel !== null && !linked.has(s.id) && !on
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={on}
                aria-label={`${s.name}, risk score ${s.risk}, ${s.tenders} tenders`}
                onClick={() => setSel(on ? null : s.id)}
                className="absolute flex cursor-pointer flex-col items-center gap-1 border-0 bg-transparent p-0"
                style={{
                  left: `${(n.x / GRAPH_W) * 100}%`,
                  top: `${(n.y / GRAPH_H) * 100}%`,
                  transform: `translate(-50%, -${Math.round(n.size / 2)}px)`,
                  opacity: dim ? 0.3 : 1,
                  zIndex: on ? 3 : 2,
                }}
              >
                <span
                  className="box-border rounded-full border-2 border-white"
                  style={{
                    width: n.size,
                    height: n.size,
                    background: riskColor(s.risk),
                    boxShadow: on ? "0 0 0 3px #DE9E36" : "0 1px 3px rgba(15,23,42,0.25)",
                  }}
                />
                <span
                  className="max-w-30 rounded bg-white/90 px-1.5 py-px text-center text-[11px] leading-3.75 text-[#17233A]"
                  style={{ fontWeight: on ? 700 : 600 }}
                >
                  {s.name}
                </span>
              </button>
            )
          })}
          <span className="absolute bottom-2.5 left-3 text-xs text-[#667085]">
            Showing the {drawn.length} most-connected of {suppliers.length} suppliers
          </span>
        </div>
      </div>

      {/* Side panel */}
      <aside
        aria-label="Supplier details"
        className="box-border flex min-w-0 flex-[1_1_320px] flex-col gap-3.5 border-l border-[#E7EAF0] px-5 py-4"
      >
        <label className="box-border flex h-10 items-center gap-2 rounded-md border border-[#D7DCE3] px-3 focus-within:border-[#1B355B]">
          <Search className="size-4 flex-none text-[#667085]" aria-hidden />
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              setSel(null)
            }}
            placeholder="Search supplier"
            aria-label="Search supplier"
            className="min-w-0 flex-auto border-0 bg-transparent text-sm outline-none"
          />
        </label>

        {selected ? (
          <>
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-0.5">
                <span className="text-[11px] font-semibold tracking-[0.06em] text-[#667085]">SUPPLIER</span>
                <span className="text-lg leading-6 font-bold text-[#17233A]">{selected.name}</span>
                <span className="text-[13px] text-[#667085]">
                  {selected.tenders.toLocaleString("en-US")} tenders · {mine.length} linked supplier
                  {mine.length === 1 ? "" : "s"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSel(null)}
                aria-label="Clear selection"
                className="flex size-8 flex-none cursor-pointer items-center justify-center rounded-md border border-[#D7DCE3] bg-white text-[#475467] hover:bg-[#F5F8FC]"
              >
                <X className="size-3.5" strokeWidth={2.4} />
              </button>
            </div>
            <div className="flex items-center gap-3 rounded-lg border border-[#E7EAF0] px-3.5 py-3">
              <span className="grow text-[13px] text-[#475467]">Risk score</span>
              {(() => {
                const lv = riskLevel(selected.risk)
                return (
                  <span
                    className="inline-flex h-7 items-center rounded-full px-2.5 text-sm font-bold tabular-nums"
                    style={{ background: lv.bg, color: lv.fg }}
                  >
                    {selected.risk} · {lv.label}
                  </span>
                )
              })()}
            </div>
            <div className="flex flex-col gap-0.5">
              <h3 className="m-0 mb-1.5 text-[15px] font-semibold">Linked suppliers</h3>
              {mine
                .map((l) => ({ ...l, other: byId.get(l.source === sel ? l.target : l.source)! }))
                .sort((a, b) => b.shared - a.shared)
                .map((l) => (
                  <button
                    key={l.other.id}
                    type="button"
                    onClick={() => setSel(l.other.id)}
                    className="flex cursor-pointer flex-col items-stretch gap-1 border-0 border-b border-[#F0F2F5] bg-transparent px-2 py-2.5 text-left hover:bg-[#F8F9FB]"
                  >
                    <span className="flex justify-between gap-2 text-sm">
                      <span className="font-semibold text-[#1B355B]">{l.other.name}</span>
                      <span className="text-[13px] whitespace-nowrap text-[#475467]">{l.shared} shared tenders</span>
                    </span>
                    <span className="text-xs text-[#667085]">{l.signals}</span>
                  </button>
                ))}
            </div>
          </>
        ) : (
          <>
            <div className="flex flex-col gap-1">
              <h3 className="m-0 mb-1.5 text-[15px] font-semibold">
                {needle ? `Suppliers matching “${q.trim()}”` : "Highest-risk suppliers"}
              </h3>
              {list.map((s) => {
                const lv = riskLevel(s.risk)
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSel(s.id)}
                    className="flex min-h-9.5 cursor-pointer items-center gap-2.5 rounded-md border-0 bg-transparent px-2 text-left text-sm text-[#17233A] hover:bg-[#F8F9FB]"
                  >
                    <span className="size-2.5 flex-none rounded-full" style={{ background: riskColor(s.risk) }} aria-hidden />
                    <span className="grow font-medium">{s.name}</span>
                    <span
                      className="inline-flex h-6 items-center rounded px-2 text-[13px] font-bold tabular-nums"
                      style={{ background: lv.bg, color: lv.fg }}
                    >
                      {s.risk}
                    </span>
                  </button>
                )
              })}
              {!list.length && <p className="m-0 px-2 text-sm text-[#667085]">No supplier matches the search.</p>}
            </div>
            <div className="rounded-lg border border-[#E7EAF0] bg-[#F8F9FB] px-3.5 py-3 text-[13px] text-[#475467]">
              Select a supplier on the graph or in this list to see its links and risk signals.
            </div>
          </>
        )}
      </aside>
    </div>
  )
}
