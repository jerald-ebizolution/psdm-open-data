"use client"

import { Clock } from "lucide-react"
import { useState } from "react"

import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"

type Row = { label: string; rate: number }

/** Share of APP-CSE allocation already ordered, by region or agency type. Orange below 50%. */
export function UtilizationCard({ byRegion, byType }: { byRegion: Row[]; byType: Row[] }) {
  const [by, setBy] = useState<"region" | "type">("region")
  const rows = by === "region" ? byRegion : byType

  return (
    <Card className="h-full gap-0 py-0">
      <div className="flex flex-wrap items-start justify-between gap-3 px-4 pt-3.5 pb-3">
        <div className="space-y-0.5">
          <h2 className="flex items-center text-sm font-semibold text-gray-900">
            <Clock className="mr-2 size-4 text-blue-600" aria-hidden />
            Utilization
          </h2>
          <p className="pl-6 text-xs text-gray-500">Share of APP-CSE allocation already ordered</p>
        </div>
        <div role="tablist" aria-label="Group by" className="flex rounded-lg bg-muted p-1">
          {(
            [
              ["region", "Region"],
              ["type", "Agency type"],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={by === k}
              onClick={() => setBy(k)}
              className={cn(
                "rounded-md px-3 py-1 text-sm transition-colors",
                by === k ? "bg-white font-semibold text-[#313D85] shadow-sm" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <ul className="max-h-80 space-y-2.5 overflow-y-auto px-4 pb-4">
        {rows.map((r) => (
          <li key={r.label} className="grid grid-cols-[7rem_1fr_3rem] items-center gap-3 text-sm" title={`${r.label}: ${Math.round(r.rate * 100)}%`}>
            <span className="truncate">{r.label}</span>
            <span className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
              <span
                className={cn("block h-full rounded-full", r.rate < 0.5 ? "bg-[#f97316]" : "bg-[#0088FE]")}
                style={{ width: `${Math.min(1, r.rate) * 100}%` }}
              />
            </span>
            <span className="text-right font-semibold tabular-nums">{Math.round(r.rate * 100)}%</span>
          </li>
        ))}
      </ul>
    </Card>
  )
}
