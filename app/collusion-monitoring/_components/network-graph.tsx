"use client"

import * as echarts from "echarts"
import { AlertCircle, ArrowUpRight, Minus, Network, X } from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"

import { useIsMobile } from "@/hooks/use-mobile"

import { downloadCsv } from "@/components/ocds/csv"
import { formatCount } from "@/components/ocds/format"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { type BidderNetwork, type Cluster, type ClusterBand, SIGNALS } from "@/lib/collusion-data"
import { cn } from "@/lib/utils"

/** Cluster risk colours (status palette, always shown with a label or score). */
export const BAND: Record<ClusterBand, { label: string; color: string; badge: string }> = {
  high: { label: "High", color: "#b91c1c", badge: "bg-red-700 text-white" },
  medium: { label: "Medium", color: "#f97316", badge: "bg-orange-100 text-orange-900" },
  low: { label: "Low", color: "#93c5fd", badge: "bg-blue-100 text-blue-900" },
}
const signalLabel = Object.fromEntries(SIGNALS.map((s) => [s.key, s.label]))

export function CollusionExplorer({
  network,
  clusters,
  regionNames,
  q,
}: {
  network: BidderNetwork
  clusters: Cluster[]
  regionNames: Record<string, string>
  /** Supplier search from the filter card. */
  q: string
}) {
  const isMobile = useIsMobile()
  const byId = useMemo(() => new Map(network.suppliers.map((s) => [s.id, s])), [network])
  const clusterOf = useMemo(() => {
    const m = new Map<string, Cluster>()
    for (const c of clusters) for (const id of c.members) m.set(id, c)
    return m
  }, [clusters])

  // Initial selection: the searched supplier (or its cluster), else the top cluster.
  const initial = useMemo(() => {
    const needle = q.toLowerCase()
    const hit = needle
      ? network.suppliers.find((s) => s.name.toLowerCase().includes(needle) || s.id.toLowerCase().includes(needle))
      : undefined
    if (hit) return clusterOf.get(hit.id) ? { cluster: clusterOf.get(hit.id)!.id, supplier: hit.id } : { cluster: null, supplier: hit.id }
    return { cluster: clusters[0]?.id ?? null, supplier: null }
  }, [q, network, clusters, clusterOf])
  const [clusterId, setClusterId] = useState<string | null>(initial.cluster)
  const [supplierId, setSupplierId] = useState<string | null>(initial.supplier)
  const [showHistory, setShowHistory] = useState(false)
  const cluster = clusters.find((c) => c.id === clusterId) ?? null
  const supplier = supplierId ? byId.get(supplierId) ?? null : null

  const elRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<echarts.ECharts | null>(null)
  const clickRef = useRef<(id: string) => void>(() => {})
  useEffect(() => {
    clickRef.current = (id: string) => {
      const c = clusterOf.get(id)
      if (c) {
        setClusterId(c.id)
        setSupplierId(null)
      } else {
        setSupplierId(id)
      }
      setShowHistory(false)
    }
  }, [clusterOf])

  useEffect(() => {
    if (!elRef.current) return
    const chart = echarts.init(elRef.current)
    chartRef.current = chart
    chart.on("click", (p) => {
      if (p.dataType === "node") clickRef.current((p.data as { id: string }).id)
    })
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
    if (!chart) return
    const maxTenders = Math.max(1, ...network.suppliers.map((s) => s.tenders))
    chart.setOption(
      {
        tooltip: {
          borderColor: "#e5e7eb",
          textStyle: { fontSize: 12, color: "#111827" },
          formatter: (p: { dataType: string; data: Record<string, unknown> }) => {
            if (p.dataType === "node") {
              const s = byId.get(p.data.id as string)!
              const c = clusterOf.get(s.id)
              return `<b>${s.name}</b><br/>${formatCount(s.tenders)} bids · ${formatCount(s.wins)} won${c ? `<br/>${c.label} · score ${c.score}` : ""}`
            }
            const e = p.data as { source: string; target: string; sharedTenders: number; signals: string[] }
            return `<b>${byId.get(e.source)?.name}</b> ↔ <b>${byId.get(e.target)?.name}</b><br/>${e.sharedTenders} shared tenders${
              e.signals.length ? `<br/>${e.signals.map((k) => signalLabel[k]).join(", ")}` : ""
            }`
          },
        },
        series: [
          {
            type: "graph",
            layout: "force",
            roam: !isMobile,
            draggable: !isMobile,
            force: isMobile ? { repulsion: 90, edgeLength: [30, 80], gravity: 0.12 } : { repulsion: 170, edgeLength: [45, 130], gravity: 0.08 },
            emphasis: { focus: "adjacency", lineStyle: { width: 4 } },
            data: network.suppliers.map((s) => {
              const c = clusterOf.get(s.id)
              const lead = c && c.members[0] === s.id
              return {
                id: s.id,
                name: s.name,
                symbolSize: 9 + (s.tenders / maxTenders) * 24,
                itemStyle: {
                  color: BAND[c?.band ?? "low"].color,
                  borderColor: c && c.id === clusterId ? "#1e3a8a" : "#fff",
                  borderWidth: c && c.id === clusterId ? 2.5 : 1.5,
                },
                label: lead
                  ? { show: true, position: "top", formatter: c.label, fontSize: 12, fontWeight: "bold", color: "#111827", distance: 8 }
                  : { show: false },
              }
            }),
            links: network.edges.map((e) => {
              const c = clusterOf.get(e.source)
              const inside = c && clusterOf.get(e.target)?.id === c.id
              return {
                ...e,
                lineStyle: inside
                  ? { color: BAND[c.band].color, width: 2.5, opacity: 0.95 }
                  : { color: "#cbd5e1", width: 1, opacity: 0.8 },
              }
            }),
          },
        ],
      },
      { notMerge: true }
    )
  }, [network, byId, clusterOf, clusterId, isMobile])

  const reviewCluster = (c: Cluster) =>
    downloadCsv(
      `${c.label.toLowerCase().replace(" ", "-")}-review.csv`,
      ["Cluster", "Score", "Row type", "Name", "Region / found", "Bids / detail", "Won"],
      [
        ...c.members.map((id) => {
          const s = byId.get(id)
          return [c.label, c.score, "Supplier", s?.name ?? id, regionNames[s?.region ?? ""] ?? s?.region ?? "", s?.tenders ?? 0, s?.wins ?? 0]
        }),
        ...c.signals.map((sig) => [c.label, c.score, "Signal", sig.label, sig.found ? "Found" : "Not observed", sig.detail, ""]),
      ]
    )

  const supplierLinks = supplier
    ? network.edges
        .filter((e) => e.source === supplier.id || e.target === supplier.id)
        .map((e) => ({ ...e, other: byId.get(e.source === supplier.id ? e.target : e.source)! }))
        .sort((a, b) => b.sharedTenders - a.sharedTenders)
    : []

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_24rem]">
      {/* Network */}
      <Card className="gap-0 py-0">
        <div className="flex flex-wrap items-start justify-between gap-3 px-4 pt-3.5 pb-3">
          <div className="space-y-0.5">
            <h2 className="flex items-center text-sm font-semibold text-gray-900">
              <Network className="mr-2 size-4 text-blue-600" aria-hidden />
              Bidder Network
            </h2>
            <p className="pl-6 text-xs text-gray-500">Nodes = suppliers · links = shared bidding history · colour = cluster risk</p>
          </div>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            {(Object.keys(BAND) as ClusterBand[]).map((b) => (
              <li key={b} className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full" style={{ background: BAND[b].color }} aria-hidden />
                {BAND[b].label}
              </li>
            ))}
          </ul>
        </div>
        <div className="px-4">
          <div ref={elRef} className="h-90 w-full rounded-lg bg-slate-50 sm:h-130" role="img" aria-label="Bidder network graph" />
        </div>
        <p className="px-4 py-3 text-center text-xs text-muted-foreground">
          Node size = bids submitted · click a cluster for its signals, a supplier for its bid history
        </p>
      </Card>

      <div className="flex flex-col gap-5">
        {/* Clusters */}
        <Card className="gap-3 p-4">
          <h2 className="text-sm font-semibold text-gray-900">Clusters</h2>
          {clusters.length ? (
            <ul className="max-h-80 space-y-2 overflow-y-auto">
              {clusters.map((c) => {
                const active = c.id === clusterId && !supplier
                return (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setClusterId(c.id)
                        setSupplierId(null)
                        setShowHistory(false)
                      }}
                      aria-pressed={active}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors",
                        active ? "border-[#1d4ed8] bg-blue-50/60" : "border-gray-200 hover:bg-muted/50"
                      )}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold">{c.label}</span>
                        <span className="block text-xs text-muted-foreground">
                          {c.members.length} suppliers · {formatCount(c.sharedTenders)} shared tenders · {regionNames[c.region] ?? c.region}
                        </span>
                      </span>
                      <span className={cn("rounded-md px-3 py-1 text-sm font-semibold tabular-nums", BAND[c.band].badge)}>{c.score}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">No clusters at or above the minimum risk score.</p>
          )}
        </Card>

        {/* Signals for the cluster, or a supplier's bid history */}
        {supplier ? (
          <Card className="gap-3 p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-gray-900">{supplier.name}</h2>
                <p className="text-xs text-muted-foreground">
                  {supplier.id} · {regionNames[supplier.region] ?? supplier.region}
                </p>
              </div>
              <button type="button" aria-label="Close supplier" onClick={() => setSupplierId(null)} className="rounded p-1 hover:bg-muted">
                <X className="size-4" />
              </button>
            </div>
            <dl className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-muted/60 px-3 py-2">
                <dt className="text-xs text-muted-foreground">Bids submitted</dt>
                <dd className="text-base font-semibold tabular-nums">{formatCount(supplier.tenders)}</dd>
              </div>
              <div className="rounded-lg bg-muted/60 px-3 py-2">
                <dt className="text-xs text-muted-foreground">Won</dt>
                <dd className="text-base font-semibold tabular-nums">{formatCount(supplier.wins)}</dd>
              </div>
            </dl>
            <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Bids together with</p>
            <ul className="divide-y text-sm">
              {supplierLinks.map((l) => (
                <li key={l.other.id} className="py-2">
                  <button type="button" className="font-medium hover:underline" onClick={() => clickRef.current(l.other.id)}>
                    {l.other.name}
                  </button>
                  <p className="text-xs text-muted-foreground">
                    {l.sharedTenders} shared tenders{l.signals.length ? ` · ${l.signals.map((k) => signalLabel[k]).join(", ")}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          </Card>
        ) : cluster ? (
          <Card className="gap-2 p-4">
            <div className="flex items-baseline justify-between gap-2 border-b pb-3">
              <h2 className="text-sm font-semibold text-gray-900">Signals · {cluster.label}</h2>
              <span className="text-xs text-muted-foreground">
                {cluster.signals.filter((s) => s.found).length} of {cluster.signals.length} found
              </span>
            </div>
            {showHistory ? (
              <ul className="divide-y text-sm">
                {cluster.members.map((id) => {
                  const s = byId.get(id)
                  return (
                    <li key={id} className="flex items-center justify-between gap-3 py-2.5">
                      <button type="button" className="min-w-0 truncate text-left font-medium hover:underline" onClick={() => setSupplierId(id)}>
                        {s?.name ?? id}
                      </button>
                      <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                        {formatCount(s?.tenders ?? 0)} bids · {formatCount(s?.wins ?? 0)} won
                      </span>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <ul className="divide-y">
                {cluster.signals.map((sig) => (
                  <li key={sig.key} className="flex gap-3 py-3">
                    {sig.found ? (
                      <AlertCircle className="mt-0.5 size-5 shrink-0 fill-red-700 text-white" aria-label="Found" />
                    ) : (
                      <Minus className="mt-0.5 size-5 shrink-0 rounded-full bg-muted p-1 text-muted-foreground" aria-label="Not observed" />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{sig.label}</p>
                      <p className="text-xs text-muted-foreground">{sig.detail}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Button className="bg-[#1e3a8a] hover:bg-[#1e3a8a]/90" onClick={() => reviewCluster(cluster)} title="Download the cluster's members and signals for review">
                Review cluster
              </Button>
              <Button variant="outline" onClick={() => setShowHistory((v) => !v)} aria-pressed={showHistory}>
                {showHistory ? "Signals" : (
                  <>
                    Bid history <ArrowUpRight className="size-3.5" />
                  </>
                )}
              </Button>
            </div>
          </Card>
        ) : null}
      </div>
    </div>
  )
}
