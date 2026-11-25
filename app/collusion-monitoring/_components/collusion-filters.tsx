"use client"

import { useEffect, useRef, useState, useTransition } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { Loader2, Search } from "lucide-react"

import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"

const ALL = "all"
type Option = { code: string; name: string }

/** Search supplier · Region · Date range · Agency type · Min. risk score (all in the URL). */
export function CollusionFilters(props: {
  q: string
  region: string | null
  regions: Option[]
  months: number
  monthOptions: number[]
  agencyType: string | null
  agencyTypes: Option[]
  minScore: number
  minScores: number[]
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()
  const [text, setText] = useState(props.q)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const set = (key: string, value: string | null) => {
    const params = new URLSearchParams(searchParams.toString())
    if (value) params.set(key, value)
    else params.delete(key)
    const qs = params.toString()
    startTransition(() => router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false }))
  }

  const selects: { key: string; label: string; value: string; options: Option[] }[] = [
    { key: "region", label: "Region", value: props.region ?? ALL, options: [{ code: ALL, name: "All regions" }, ...props.regions] },
    {
      key: "months",
      label: "Date range",
      value: String(props.months),
      options: props.monthOptions.map((m) => ({ code: String(m), name: `Last ${m} months` })),
    },
    {
      key: "agencyType",
      label: "Agency type",
      value: props.agencyType ?? ALL,
      options: [{ code: ALL, name: "All types" }, ...props.agencyTypes],
    },
    {
      key: "minScore",
      label: "Min. risk score",
      value: String(props.minScore),
      options: props.minScores.map((s) => ({ code: String(s), name: String(s) })),
    },
  ]

  return (
    <Card className={cn("p-4 transition-opacity sm:p-5", isPending && "opacity-70")}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr_1fr_1fr]">
        <div className="min-w-0 space-y-1 sm:col-span-2 xl:col-span-1">
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            Search supplier {isPending && <Loader2 className="size-3 animate-spin" aria-label="Loading" />}
          </p>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              type="search"
              value={text}
              placeholder="Name or master-data ID"
              aria-label="Search supplier"
              className="bg-white pl-9"
              onChange={(e) => {
                const next = e.target.value
                setText(next)
                clearTimeout(timer.current)
                timer.current = setTimeout(() => set("q", next.trim() || null), 400)
              }}
            />
          </div>
        </div>
        {selects.map((s) => (
          <div key={s.key} className="min-w-0 space-y-1">
            <p className="text-xs text-muted-foreground">{s.label}</p>
            <Select
              value={s.value}
              onValueChange={(v) => set(s.key, v === ALL ? null : v)}
              disabled={isPending}
            >
              <SelectTrigger className="w-full min-w-0 bg-white" aria-label={s.label}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {s.options.map((o) => (
                  <SelectItem key={o.code} value={o.code}>
                    {o.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ))}
      </div>
    </Card>
  )
}
