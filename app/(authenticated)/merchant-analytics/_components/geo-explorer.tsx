"use client"

import * as echarts from "echarts"
import { Loader2, MapPin, RotateCcw } from "lucide-react"
import { Fragment, useEffect, useMemo, useRef, useState } from "react"

import { useIsMobile } from "@/hooks/use-mobile"

import { HBarChart } from "@/components/analytics/od"
import { formatCount } from "@/components/ocds/format"
import { type RegionStats } from "@/lib/merchant-analytics-data"
import {
  type AreaNode,
  CHILD_LABEL,
  CHILD_PROP,
  cleanAreaName,
  type GeoDepth,
  geoUrl,
  getAreaStats,
  getSectorBreakdown,
} from "@/lib/merchant-geo"

type Crumb = {
  psgc: number
  name: string
  suppliers: number
  activeRate: number
  topCategory: string
  /** Position among its siblings, by suppliers. */
  rank?: number
  of?: number
}
type Feature = { properties: Record<string, string | number> }
type FeatureCollection = { type: "FeatureCollection"; features: Feature[] }

const pctFmt = (n: number) => `${Math.round(n * 100)}%`

/** Light (#E3EBF7) → navy (#1B355B), on a square-root scale so small areas stay visible. */
function shade(t: number) {
  const a = [0xe3, 0xeb, 0xf7]
  const b = [0x1b, 0x35, 0x5b]
  const k = Math.sqrt(Math.max(0, Math.min(1, t)))
  return `#${a.map((x, i) => Math.round(x + (b[i] - x) * k).toString(16).padStart(2, "0")).join("")}`
}

export function GeoExplorer({
  regions,
  regionNames,
  seed,
  initialRegion,
}: {
  regions: RegionStats[]
  regionNames: Record<string, string>
  /** Filter key, so child figures change with the slicers. */
  seed: string
  /** Start drilled into this region (from the Region filter). */
  initialRegion?: RegionStats
}) {
  // Phones: no pan/zoom so a swipe scrolls the page; tap still drills down.
  const isMobile = useIsMobile()
  const country: Crumb = useMemo(() => {
    const suppliers = regions.reduce((a, r) => a + r.suppliers, 0)
    const activeRate = regions.reduce((a, r) => a + r.activeRate * r.suppliers, 0) / (suppliers || 1)
    return { psgc: 0, name: "Philippines", suppliers, activeRate, topCategory: regions[0]?.topCategory ?? "—" }
  }, [regions])

  const [path, setPath] = useState<Crumb[]>(() => {
    if (!initialRegion) return []
    const rank = regions.findIndex((r) => r.code === initialRegion.code) + 1
    return [
      { ...initialRegion, name: regionNames[initialRegion.code] ?? initialRegion.code, rank, of: regions.length },
    ]
  })
  const depth = path.length as GeoDepth
  const current = path.at(-1) ?? country
  const parent = path.length > 1 ? path[path.length - 2] : country

  const [geo, setGeo] = useState<{ key: string; json: FeatureCollection } | null>(null)
  const [nodes, setNodes] = useState<AreaNode[]>([])
  const [error, setError] = useState<string | null>(null)
  const mapKey = `ph-${depth}-${current.psgc}`
  const loading = geo?.key !== mapKey && !error

  // Load the boundaries of the current level's children, then their stats.
  useEffect(() => {
    let cancelled = false
    const prop = CHILD_PROP[depth]
    fetch(geoUrl(depth, depth === 0 ? null : current.psgc))
      .then((res) => {
        if (!res.ok) throw new Error(String(res.status))
        return res.json() as Promise<FeatureCollection>
      })
      .then(async (json) => {
        for (const f of json.features) f.properties.name = String(f.properties[`${prop}_psgc`])
        const children = json.features.map((f) => ({
          psgc: Number(f.properties[`${prop}_psgc`]),
          name: cleanAreaName(String(f.properties[`${prop}_en`])),
        }))
        const stats =
          depth === 0
            ? children.map((c) => {
                const r = regions.find((x) => x.psgc === c.psgc)
                return {
                  ...c,
                  name: r ? (regionNames[r.code] ?? c.name) : c.name,
                  suppliers: r?.suppliers ?? 0,
                  activeRate: r?.activeRate ?? 0,
                  topCategory: r?.topCategory ?? "—",
                }
              })
            : await getAreaStats(current, children, seed)
        if (cancelled) return
        echarts.registerMap(mapKey, json as never)
        setNodes(stats.sort((a, b) => b.suppliers - a.suppliers))
        setGeo({ key: mapKey, json })
        setError(null)
      })
      .catch(() => {
        if (!cancelled) setError("Map boundaries could not be loaded for this area.")
      })
    return () => {
      cancelled = true
    }
  }, [mapKey, depth, current, regions, regionNames, seed])

  // Create the chart once; clicks drill into the clicked area.
  const elRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<echarts.ECharts | null>(null)
  const drillRef = useRef<(psgc: number) => void>(() => {})

  useEffect(() => {
    drillRef.current = (psgc: number) => {
      const i = nodes.findIndex((x) => x.psgc === psgc)
      if (i < 0 || depth >= 3) return
      setError(null)
      setPath((p) => [...p, { ...nodes[i], rank: i + 1, of: nodes.length }])
    }
  }, [nodes, depth])

  useEffect(() => {
    if (!elRef.current) return
    const chart = echarts.init(elRef.current)
    chartRef.current = chart
    chart.on("click", (p) => drillRef.current(Number(p.name)))
    const ro = new ResizeObserver(() => chart.resize())
    ro.observe(elRef.current)
    return () => {
      ro.disconnect()
      chart.dispose()
      chartRef.current = null
    }
  }, [])

  const max = Math.max(1, ...nodes.map((n) => n.suppliers))

  useEffect(() => {
    const chart = chartRef.current
    if (!chart || geo?.key !== mapKey) return
    const next = depth < 3 ? CHILD_LABEL[(depth + 1) as GeoDepth].many.toLowerCase() : null
    chart.setOption(
      {
        tooltip: {
          trigger: "item",
          borderColor: "#D7DCE3",
          textStyle: { fontSize: 12, color: "#17233A", fontFamily: "Inter, system-ui, sans-serif" },
          formatter: (p: { data?: AreaNode }) => {
            const d = p.data
            if (!d) return ""
            return `<div style="min-width:180px">
              <div style="font-weight:600;margin-bottom:4px">${d.name}</div>
              <div style="display:flex;justify-content:space-between;gap:12px"><span style="color:#667085">Suppliers</span><b>${formatCount(d.suppliers)}</b></div>
              <div style="display:flex;justify-content:space-between;gap:12px"><span style="color:#667085">Active</span><b>${pctFmt(d.activeRate)}</b></div>
              <div style="color:#667085;margin-top:4px">Top category</div>
              <div style="white-space:normal;max-width:220px">${d.topCategory}</div>
              ${next ? `<div style="color:#1B355B;font-weight:600;margin-top:6px">Click to view ${next}</div>` : ""}
            </div>`
          },
        },
        series: [
          {
            type: "map",
            layoutCenter: ["50%", "50%"],
            layoutSize: "96%",
            map: mapKey,
            roam: !isMobile,
            scaleLimit: { min: 0.8, max: 12 },
            itemStyle: { borderColor: "#FFFFFF", borderWidth: 0.8, areaColor: "#EEF1F5" },
            emphasis: { label: { show: false }, itemStyle: { areaColor: "#DE9E36" } },
            select: { disabled: true },
            label: { show: false },
            data: nodes.map((n) => ({
              ...n,
              name: String(n.psgc),
              value: n.suppliers,
              itemStyle: { areaColor: shade(n.suppliers / max) },
            })),
          },
        ],
      },
      { notMerge: true }
    )
  }, [geo, mapKey, nodes, depth, isMobile, max])

  const sectors = useMemo(
    () => getSectorBreakdown(current.psgc || "ph", current.suppliers),
    [current.psgc, current.suppliers]
  )
  const childLabel = CHILD_LABEL[depth]
  const top = nodes.slice(0, 6)
  const topMax = Math.max(1, ...top.map((n) => n.suppliers))
  const resetDisabled = path.length === 0
  const crumbs = [country, ...path]

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2">
      {/* Map */}
      <div className="flex min-w-0 flex-col gap-2 px-5 pt-4 pb-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav aria-label="Location level" className="flex flex-wrap items-center gap-1.5 text-[13px]">
            <MapPin className="size-4 text-[#667085]" aria-hidden />
            {crumbs.map((c, i) => (
              <Fragment key={c.psgc}>
                {i > 0 && (
                  <span aria-hidden className="text-[#98A2B3]">
                    ›
                  </span>
                )}
                {i < crumbs.length - 1 ? (
                  <button
                    type="button"
                    className="cursor-pointer border-0 bg-transparent px-0.5 py-1 font-semibold text-[#1B355B] hover:underline"
                    onClick={() => {
                      setError(null)
                      setPath(path.slice(0, i))
                    }}
                  >
                    {c.name}
                  </button>
                ) : (
                  <span className="px-0.5 py-1 font-semibold text-[#17233A]">{c.name}</span>
                )}
              </Fragment>
            ))}
          </nav>
          <button
            type="button"
            disabled={resetDisabled}
            onClick={() => {
              setError(null)
              setPath([])
            }}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-[#D7DCE3] bg-white px-3 text-sm font-semibold text-[#344054] hover:bg-[#F5F8FC] disabled:cursor-default disabled:text-[#98A2B3] disabled:hover:bg-white"
          >
            <RotateCcw className="size-4" aria-hidden />
            Reset
          </button>
        </div>

        <div className="relative h-90 md:h-140">
          <div
            aria-hidden
            className="absolute top-1/2 left-0 flex -translate-y-1/2 flex-col items-start gap-1.5 text-[11px] text-[#667085] tabular-nums"
          >
            <span className="font-semibold text-[#475467]">Suppliers</span>
            <span>{formatCount(max)}</span>
            <span className="box-border h-30 w-2.5 rounded-full border border-[#D7DCE3] bg-[linear-gradient(to_bottom,#1B355B,#E3EBF7)]" />
            <span>0</span>
          </div>
          <div
            ref={elRef}
            className="absolute inset-y-0 right-0 left-12"
            role="img"
            aria-label={`Map of ${current.name} by ${childLabel.one.toLowerCase()}, shaded by number of suppliers`}
          />
          {(loading || error) && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/70 text-sm text-[#667085]">
              {error ? (
                <span>{error}</span>
              ) : (
                <span className="flex items-center gap-2">
                  <Loader2 className="size-4 animate-spin" /> Loading map…
                </span>
              )}
            </div>
          )}
        </div>
        <span className="text-xs text-[#667085]">
          {isMobile ? "Tap" : "Click"} an area to drill down{isMobile ? "" : "; scroll to zoom and drag to pan"}.
          Foreign suppliers are listed by country below.
        </span>
      </div>

      {/* Selected area */}
      <aside
        aria-label="Location details"
        className="box-border flex min-w-0 flex-col gap-4 border-t border-[#E7EAF0] p-5 lg:border-t-0 lg:border-l"
      >
        <div className="flex flex-col gap-0.5">
          <span className="text-[11px] font-semibold tracking-[0.06em] text-[#667085] uppercase">
            {depth === 0 ? "Country" : CHILD_LABEL[(depth - 1) as GeoDepth].one}
          </span>
          <span className="text-xl leading-7 font-bold">{current.name}</span>
          <span className="text-[13px] text-[#667085]">
            {depth === 0
              ? "Suppliers with a Philippine business address"
              : `${parent.name} · rank ${current.rank} of ${current.of}`}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <MiniStat label="Suppliers" value={formatCount(current.suppliers)} className="border-[#D7E0EE] bg-[#F4F7FB]" />
          <MiniStat
            label="Active"
            value={pctFmt(current.activeRate)}
            className="border-[#C6E2D4] bg-[#F1F8F4]"
            valueClassName="text-[#2E7D5B]"
          />
          {depth === 0 ? (
            <MiniStat label="Regions" value={String(regions.length)} className="border-[#E7EAF0] bg-[#F8F9FB]" />
          ) : (
            <MiniStat
              label="Share"
              value={`${((current.suppliers / (country.suppliers || 1)) * 100).toFixed(1)}%`}
              className="border-[#E7EAF0] bg-[#F8F9FB]"
            />
          )}
        </div>

        <span className="text-[13px] text-[#475467]">
          Top category: <strong className="font-semibold text-[#17233A]">{current.topCategory}</strong>
        </span>

        <div className="flex flex-col gap-2.5">
          <h3 className="m-0 text-[15px] font-semibold">Industry Sectors</h3>
          <HBarChart rows={sectors} barHeight={16} />
        </div>

        {top.length > 0 && (
          <div className="flex flex-col gap-0.5 border-t border-[#E7EAF0] pt-3.5">
            <h3 className="m-0 mb-1.5 text-[15px] font-semibold">Top {childLabel.many}</h3>
            {depth > 0 && depth < 3 && (
              <span className="-mt-1 mb-1.5 text-xs text-[#667085]">Select one to drill down</span>
            )}
            {top.map((n, i) => (
              <button
                key={n.psgc}
                type="button"
                disabled={depth >= 3}
                onClick={() => drillRef.current(n.psgc)}
                className="flex min-h-8.5 w-full cursor-pointer items-center gap-2.5 rounded-md border-0 bg-transparent px-2 text-left text-[13px] text-[#344054] hover:bg-[#F2F5F9] disabled:cursor-default disabled:hover:bg-transparent"
              >
                <span className="w-4.5 font-semibold text-[#667085]">{i + 1}</span>
                <span className="min-w-0 grow truncate" title={n.name}>
                  {n.name}
                </span>
                {depth > 0 && (
                  <span className="h-1.5 w-18 flex-none rounded-full bg-[#F0F2F5]" aria-hidden>
                    <span
                      className="block h-1.5 rounded-full bg-[#4A6898]"
                      style={{ width: `${(n.suppliers / topMax) * 100}%` }}
                    />
                  </span>
                )}
                <strong className="min-w-12 text-right text-[#17233A] tabular-nums">{formatCount(n.suppliers)}</strong>
              </button>
            ))}
          </div>
        )}
      </aside>
    </div>
  )
}

function MiniStat({
  label,
  value,
  className,
  valueClassName,
}: {
  label: string
  value: string
  className: string
  valueClassName?: string
}) {
  return (
    <div className={`min-w-0 rounded-lg border px-3 py-2.5 ${className}`}>
      <span className="block text-xs text-[#667085]">{label}</span>
      <span className={`block truncate text-lg font-bold tabular-nums ${valueClassName ?? ""}`}>{value}</span>
    </div>
  )
}
