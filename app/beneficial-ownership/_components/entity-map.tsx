"use client"

import * as echarts from "echarts"
import { Link2, Search } from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"

import { useIsMobile } from "@/hooks/use-mobile"

import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { type ReviewLevel, type ReviewSupplier } from "@/lib/beneficial-ownership-data"
import { cn } from "@/lib/utils"

const COLORS = { supplier: "#1d4ed8", owner: "#7e22ce", linked: "#93c5fd", official: "#b91c1c" }
const LEGEND = [
  { label: "Supplier", color: COLORS.supplier, shape: "rounded-sm" },
  { label: "Owner", color: COLORS.owner, shape: "rounded-full" },
  { label: "Linked company", color: COLORS.linked, shape: "rounded-sm" },
  { label: "Official / relative", color: COLORS.official, shape: "rounded-full" },
]

const LEVEL: Record<ReviewLevel, { label: string; className: string }> = {
  high: { label: "High", className: "bg-red-700 text-white" },
  medium: { label: "Medium", className: "bg-red-100 text-red-900" },
  low: { label: "Low", className: "bg-muted text-muted-foreground" },
}

export function BoExplorer({ suppliers }: { suppliers: ReviewSupplier[] }) {
  const isMobile = useIsMobile()
  const [q, setQ] = useState("")
  const [selectedId, setSelectedId] = useState(suppliers[0]?.id)
  const entity = suppliers.find((e) => e.id === selectedId) ?? suppliers[0]

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return needle
      ? suppliers.filter(
          (e) => e.name.toLowerCase().includes(needle) || e.owners.some((o) => o.initials.toLowerCase().includes(needle))
        )
      : suppliers
  }, [suppliers, q])

  const elRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<echarts.ECharts | null>(null)
  useEffect(() => {
    if (!elRef.current) return
    const chart = echarts.init(elRef.current)
    chartRef.current = chart
    const ro = new ResizeObserver(() => chart.resize())
    ro.observe(elRef.current)
    return () => {
      ro.disconnect()
      chart.dispose()
      chartRef.current = null
    }
  }, [])

  useEffect(() => {
    const chart = chartRef.current
    if (!chart || !entity) return
    type Node = Record<string, unknown> & { id: string }
    type Edge = { source: string; target: string; lineStyle?: Record<string, unknown> }
    const nodes = new Map<string, Node>()
    const edges: Edge[] = []
    const add = (n: Node) => nodes.set(n.id, nodes.get(n.id) ?? n)
    const box = (id: string, name: string, color: string, text: string, border?: string): Node => ({
      id,
      name,
      symbol: "roundRect",
      symbolSize: [isMobile ? 110 : 140, 38],
      itemStyle: { color, borderColor: border ?? color, borderWidth: border ? 2 : 0 },
      label: { show: true, position: "inside", color: text, fontSize: 11, width: isMobile ? 100 : 130, overflow: "truncate", lineHeight: 14 },
    })

    add(box(entity.id, entity.name, COLORS.supplier, "#fff"))
    entity.owners.forEach((o, i) => {
      add({
        id: o.id,
        name: `Owner ${i + 1}${o.share !== null ? ` · ${o.share}%` : ` · ${o.role}`}`,
        symbolSize: 34,
        itemStyle: { color: COLORS.owner },
        label: { show: true, position: "bottom", fontSize: 11, color: "#111827" },
      })
      edges.push({ source: o.id, target: entity.id })
      for (const c of o.otherCompanies) {
        const id = `C-${c.name}`
        add(
          c.blacklisted
            ? box(id, `${c.name}\nblacklisted`, "#fee2e2", "#991b1b", "#b91c1c")
            : box(id, c.name, COLORS.linked, "#0f172a")
        )
        edges.push({ source: o.id, target: id })
      }
    })
    for (const m of entity.coi.filter((x) => x.relationship !== "Same name")) {
      const off = `OFF-${m.official.id}`
      const pe = `PE-${m.official.agency}`
      add({
        id: off,
        name: m.relationship === "Self" ? `Official (${m.official.position})` : "Official (relative)",
        symbolSize: 34,
        itemStyle: { color: COLORS.official },
        label: { show: true, position: "bottom", fontSize: 11, color: "#111827" },
      })
      add(box(pe, m.official.agency, "#ffffff", "#111827", "#cbd5e1"))
      const risk = { color: COLORS.official, width: 2, type: "dashed" }
      edges.push({ source: m.owner.id, target: off, lineStyle: risk })
      edges.push({ source: off, target: pe, lineStyle: risk })
    }

    chart.setOption(
      {
        tooltip: {
          formatter: (p: { dataType: string; data: { name?: string } }) => (p.dataType === "node" ? (p.data.name ?? "").replace("\n", " · ") : ""),
        },
        series: [
          {
            type: "graph",
            layout: "force",
            roam: !isMobile,
            draggable: !isMobile,
            force: isMobile ? { repulsion: 260, edgeLength: [60, 100], gravity: 0.1 } : { repulsion: 520, edgeLength: [90, 150], gravity: 0.06 },
            lineStyle: { color: "#94a3b8", width: 1.5 },
            emphasis: { focus: "adjacency" },
            data: [...nodes.values()],
            links: edges,
          },
        ],
      },
      { notMerge: true }
    )
  }, [entity, isMobile])

  return (
    <div className="grid gap-5 lg:grid-cols-[22rem_1fr]">
      {/* Suppliers to review */}
      <Card className="gap-3 p-4">
        <h2 className="text-sm font-semibold text-gray-900">Suppliers to Review</h2>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Supplier or owner" aria-label="Search supplier or owner" className="pl-9" />
        </div>
        <ul className="max-h-104 space-y-2 overflow-y-auto">
          {list.map((e) => {
            const active = e.id === entity?.id
            return (
              <li key={e.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(e.id)}
                  aria-pressed={active}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors",
                    active ? "border-[#1d4ed8] bg-blue-50/60" : "border-gray-200 hover:bg-muted/50"
                  )}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{e.name}</span>
                    <span className="block text-xs text-muted-foreground">
                      {e.owners.length} owner{e.owners.length > 1 ? "s" : ""} · {e.linkedCount} linked
                    </span>
                  </span>
                  <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", LEVEL[e.level].className)}>{LEVEL[e.level].label}</span>
                </button>
              </li>
            )
          })}
          {!list.length && <li className="text-sm text-muted-foreground">No supplier or owner matches “{q}”.</li>}
        </ul>
      </Card>

      {/* Relationship map */}
      <Card className="gap-0 py-0">
        <div className="space-y-2 px-4 pt-3.5 pb-3">
          <div className="space-y-0.5">
            <h2 className="flex items-center text-sm font-semibold text-gray-900">
              <Link2 className="mr-2 size-4 text-blue-600" aria-hidden />
              Entity Relationship Map{entity ? ` · ${entity.name}` : ""}
            </h2>
            <p className="pl-6 text-xs text-gray-500">Owners, linked companies and matches to public officials</p>
          </div>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            {LEGEND.map((l) => (
              <li key={l.label} className="flex items-center gap-1.5">
                <span className={cn("size-2.5", l.shape)} style={{ background: l.color }} aria-hidden />
                {l.label}
              </li>
            ))}
          </ul>
        </div>
        <div className="px-4">
          <div
            ref={elRef}
            className="h-80 w-full rounded-lg bg-slate-50 sm:h-96"
            role="img"
            aria-label={entity ? `Ownership map of ${entity.name}` : "Ownership map"}
          />
        </div>
        <div className="flex flex-wrap gap-2 px-4 py-3">
          {entity?.findings.length ? (
            entity.findings.map((f) => (
              <span key={f} className="rounded-md bg-red-50 px-2.5 py-1 text-xs text-red-800">
                {f}
              </span>
            ))
          ) : (
            <span className="text-xs text-muted-foreground">No risk findings for this supplier.</span>
          )}
        </div>
      </Card>
    </div>
  )
}
