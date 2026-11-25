"use client"

import { useTransition } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { Download, Loader2 } from "lucide-react"

import { downloadCsv } from "@/components/ocds/csv"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"

const ALL = "all"
type Option = { code: string; name: string }

/** Agency · Item · Region · Year, plus Export. Values live in the URL. */
export function EmpFilters(props: {
  agency: string | null
  agencies: Option[]
  item: string | null
  items: Option[]
  region: string | null
  regions: Option[]
  fiscalYear: number
  fiscalYears: number[]
  csv: { filename: string; header: string[]; rows: (string | number)[][] }
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()

  const set = (key: string, value: string | null) => {
    const params = new URLSearchParams(searchParams.toString())
    if (value) params.set(key, value)
    else params.delete(key)
    const qs = params.toString()
    startTransition(() => router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false }))
  }

  const fields: { key: string; label: string; value: string | null; options: Option[]; allLabel?: string }[] = [
    { key: "agency", label: "Agency", value: props.agency, options: props.agencies, allLabel: "All agencies" },
    { key: "item", label: "Item", value: props.item, options: props.items, allLabel: "All items" },
    { key: "region", label: "Region", value: props.region, options: props.regions, allLabel: "All regions" },
    {
      key: "fy",
      label: "Year",
      value: String(props.fiscalYear),
      options: props.fiscalYears.map((y) => ({ code: String(y), name: String(y) })),
    },
  ]

  return (
    <Card className={cn("p-4 transition-opacity sm:p-5", isPending && "opacity-70")}>
      <div className="flex flex-wrap items-end gap-3">
        <div className="grid min-w-0 flex-1 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {fields.map((f) => (
            <div key={f.key} className="min-w-0 space-y-1">
              <p className="text-xs text-muted-foreground">{f.label}</p>
              <Select
                value={f.value ?? ALL}
                onValueChange={(v) => set(f.key, v === ALL ? null : v)}
                disabled={isPending}
              >
                <SelectTrigger className="w-full min-w-0 bg-white" aria-label={f.label}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {f.allLabel && <SelectItem value={ALL}>{f.allLabel}</SelectItem>}
                  {f.options.map((o) => (
                    <SelectItem key={o.code} value={o.code}>
                      {o.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2">
          {isPending && <Loader2 className="size-4 animate-spin text-muted-foreground" aria-label="Loading" />}
          <Button variant="outline" onClick={() => downloadCsv(props.csv.filename, props.csv.header, props.csv.rows)}>
            <Download /> Export
          </Button>
        </div>
      </div>
    </Card>
  )
}
