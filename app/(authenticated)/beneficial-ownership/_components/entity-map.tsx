"use client"

import { AlertTriangle, Search } from "lucide-react"
import { useMemo, useState } from "react"

export type MapSupplier = {
  id: string
  name: string
  form: string
  verified: boolean
  /** Source names, e.g. "SEC GIS, BIR, CSC PDS". */
  sources: string
  owners: { id: string; initials: string; role: string }[]
  /** Companies sharing an owner or director (via `ownerId`). */
  linked: { name: string; ownerId: string; blacklisted: boolean }[]
  /** Public officials matched to an owner (CSC PDS). */
  officials: { initials: string; detail: string; ownerId: string }[]
}

type Kind = "sup" | "own" | "link" | "off"
type Node = { key: string; kind: Kind; name: string; sub: string; x: number; y: number; ownerId?: string; warn?: boolean }

/** Map drawing area (SVG units); node positions are percentages of it. */
const W = 1000
const H = 420
const CX = 500
const CY = 210
const MAX_LINKED = 5

/** Evenly spread `n` angles (degrees) between `from` and `to`. */
const spread = (n: number, from: number, to: number) =>
  n === 1 ? [(from + to) / 2] : Array.from({ length: n }, (_, i) => from + ((to - from) * i) / (n - 1))

function layout(s: MapSupplier): Node[] {
  const nodes: Node[] = [{ key: s.id, kind: "sup", name: s.name, sub: s.form, x: CX, y: CY }]
  const at = (deg: number, r: number) => {
    const a = (deg * Math.PI) / 180
    return { x: CX + Math.cos(a) * r * 1.9, y: CY + Math.sin(a) * r }
  }
  spread(s.owners.length, s.owners.length > 2 ? -150 : -120, s.owners.length > 2 ? -30 : -60).forEach((deg, i) => {
    const o = s.owners[i]
    nodes.push({ key: `o-${o.id}`, kind: "own", name: o.initials, sub: o.role, ownerId: o.id, ...at(deg, 150) })
  })
  const linked = s.linked.slice(0, MAX_LINKED)
  spread(linked.length, 160, 20).forEach((deg, i) => {
    const l = linked[i]
    nodes.push({
      key: `l-${l.name}`,
      kind: "link",
      name: l.name,
      sub: l.blacklisted ? "Linked company · blacklisted" : "Linked company",
      ownerId: l.ownerId,
      warn: l.blacklisted,
      ...at(deg, 150),
    })
  })
  s.officials.forEach((o, i) => {
    nodes.push({
      key: `f-${i}`,
      kind: "off",
      name: o.initials,
      sub: o.detail,
      ownerId: o.ownerId,
      x: i % 2 === 0 ? CX + 330 : CX - 330,
      y: CY - 120 + Math.floor(i / 2) * 70,
    })
  })
  return nodes
}

const SHAPE: Record<Kind, string> = {
  sup: "size-11.5 rounded-full bg-[#1B355B] shadow-[0_0_0_4px_rgba(222,158,54,0.45)]",
  own: "size-7.5 rounded-md bg-[#DE9E36]",
  link: "size-7.5 rounded-full bg-[#A9BBD8]",
  off: "size-6.5 rotate-45 rounded-[3px] bg-[#9E0031]",
}

export function EntityMap({ suppliers, initialId }: { suppliers: MapSupplier[]; initialId?: string }) {
  const [focusId, setFocusId] = useState(initialId ?? suppliers[0]?.id)
  const [q, setQ] = useState("")
  const focus = suppliers.find((s) => s.id === focusId) ?? suppliers[0]

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return needle ? suppliers.filter((s) => s.name.toLowerCase().includes(needle)) : suppliers
  }, [suppliers, q])

  const nodes = focus ? layout(focus) : []
  const byOwner = new Map(nodes.filter((n) => n.kind === "own").map((n) => [n.ownerId, n]))
  const path = (kind: Kind) =>
    nodes
      .filter((n) => n.kind === kind)
      .map((n) => {
        const from = kind === "own" ? nodes[0] : byOwner.get(n.ownerId)
        return from ? `M${Math.round(from.x)},${Math.round(from.y)}L${Math.round(n.x)},${Math.round(n.y)}` : ""
      })
      .join(" ")

  return (
    <div className="flex min-h-0 grow max-md:flex-col">
      {/* Supplier picker */}
      <div className="flex flex-col gap-2 border-[#E7EAF0] p-3 max-md:border-b md:flex-[0_0_200px] md:border-r">
        <label className="box-border flex h-9 items-center gap-2 rounded-md border border-[#D7DCE3] px-2.5 focus-within:border-[#1B355B]">
          <Search className="size-4 flex-none text-[#667085]" aria-hidden />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search supplier"
            aria-label="Search supplier"
            className="min-w-0 flex-auto border-0 bg-transparent text-sm outline-none"
          />
        </label>
        <div role="group" aria-label="Choose supplier" className="flex max-h-100 flex-col gap-0.5 overflow-y-auto">
          {list.map((s) => {
            const on = s.id === focus?.id
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={on}
                onClick={() => setFocusId(s.id)}
                className="flex min-h-8 w-full cursor-pointer items-center gap-1.5 rounded-md border-0 px-2.5 text-left text-[13px] hover:bg-[#F2F4F7]"
                style={{
                  fontWeight: on ? 600 : 400,
                  background: on ? "#E9EEF6" : undefined,
                  color: on ? "#1B355B" : "#344054",
                }}
              >
                <span className="min-w-0 flex-1 truncate">{s.name}</span>
                {s.officials.length > 0 && (
                  <AlertTriangle className="size-3.5 flex-none text-[#9E0031]" aria-label="Linked to a public official" />
                )}
              </button>
            )
          })}
          {!list.length && <p className="m-0 px-2.5 py-2 text-[13px] text-[#667085]">No supplier matches.</p>}
        </div>
      </div>

      {/* Map */}
      {focus && (
        <div className="flex min-w-0 flex-auto flex-col">
          <div className="flex flex-wrap items-start justify-between gap-3 px-4 pt-3">
            <div className="flex flex-col gap-1">
              <span className="text-[15px] font-bold text-[#17233A]">{focus.name}</span>
              <span className="flex flex-wrap items-center gap-2 text-xs text-[#475467]">
                {focus.form}
                <span
                  className="inline-flex h-6 items-center rounded px-2 text-xs font-semibold"
                  style={
                    focus.verified ? { background: "#E8F3EE", color: "#236148" } : { background: "#FFF6E5", color: "#6B4A00" }
                  }
                >
                  {focus.verified ? "Disclosure verified" : "Disclosure not yet verified"}
                </span>
                <span className="text-[#667085]">Sources: {focus.sources}</span>
              </span>
            </div>
            <div className="flex flex-wrap gap-3.5 text-xs text-[#475467]">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-3 rounded-full bg-[#1B355B]" aria-hidden />
                Supplier
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-3 rounded-[3px] bg-[#DE9E36]" aria-hidden />
                Owner or director
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-3 rounded-full bg-[#A9BBD8]" aria-hidden />
                Linked company
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rotate-45 bg-[#9E0031]" aria-hidden />
                Public official
              </span>
            </div>
          </div>
          <div className="overflow-x-auto px-4 pt-2 pb-4">
            <div
              role="img"
              aria-label={`${focus.name}: owned or directed by ${focus.owners.map((o) => o.initials).join(" and ")}${
                focus.linked.length ? `; linked companies ${focus.linked.map((l) => l.name).join(", ")}` : ""
              }${focus.officials.length ? `; connected to public official ${focus.officials.map((o) => `${o.initials} (${o.detail})`).join(", ")}` : ""}`}
              className="relative h-100 min-w-130"
            >
              <svg aria-hidden viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 size-full">
                <path d={path("own")} fill="none" stroke="#DE9E36" strokeWidth={2} vectorEffect="non-scaling-stroke" />
                <path
                  d={path("link")}
                  fill="none"
                  stroke="#A9BBD8"
                  strokeWidth={1.5}
                  strokeDasharray="5 4"
                  vectorEffect="non-scaling-stroke"
                />
                <path d={path("off")} fill="none" stroke="#9E0031" strokeWidth={2} vectorEffect="non-scaling-stroke" />
              </svg>
              {nodes.map((n) => (
                <div
                  key={n.key}
                  className="absolute flex flex-col items-center gap-1.5"
                  style={{
                    left: `${(n.x / W) * 100}%`,
                    top: `${(n.y / H) * 100}%`,
                    transform: `translate(-50%, -${n.kind === "sup" ? 23 : 15}px)`,
                  }}
                >
                  <span
                    className={`box-border flex border-2 border-white ${SHAPE[n.kind]}`}
                    style={n.warn ? { boxShadow: "0 0 0 2px #9E0031" } : undefined}
                  />
                  <span className="flex max-w-37.5 flex-col rounded bg-white/90 px-1.5 py-0.5 text-center">
                    <span className="text-xs leading-4 font-bold text-[#17233A]">{n.name}</span>
                    <span className="text-[11px] leading-3.5" style={{ color: n.warn ? "#9E0031" : "#667085" }}>
                      {n.sub}
                    </span>
                  </span>
                </div>
              ))}
            </div>
            {focus.linked.length > MAX_LINKED && (
              <p className="m-0 text-xs text-[#667085]">
                Showing {MAX_LINKED} of {focus.linked.length} linked companies.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
