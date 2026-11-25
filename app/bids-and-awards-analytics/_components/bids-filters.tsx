"use client"

import { useTransition } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { FileDown, FileText, Loader2 } from "lucide-react"

import { downloadCsv } from "@/components/ocds/csv"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"

const ALL = "all"
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

type Option = { code: string; name: string }

/** Filter panel for Bids and Awards. Every value lives in the URL. */
export function BidsFilters(props: {
  fiscalYear: number
  fiscalYears: number[]
  fromMonth: number
  toMonth: number
  region: string | null
  regions: Option[]
  province: string | null
  provinces: string[]
  agency: string | null
  agencies: Option[]
  supplier: string | null
  suppliers: Option[]
  mode: string | null
  modes: Option[]
  classification: string | null
  classifications: Option[]
  csv: { filename: string; header: string[]; rows: (string | number)[][] }
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()

  const set = (changes: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString())
    for (const [k, v] of Object.entries(changes)) {
      if (v) params.set(k, v)
      else params.delete(k)
    }
    const qs = params.toString()
    startTransition(() => router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false }))
  }

  const months = MONTHS.map((name, i) => ({ code: String(i + 1), name }))

  return (
    <Card className={cn("gap-3 p-4 transition-opacity sm:p-5", isPending && "opacity-70")}>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
        <Field label="Year">
          <Pick
            value={String(props.fiscalYear)}
            options={props.fiscalYears.map((y) => ({ code: String(y), name: String(y) }))}
            onChange={(v) => set({ fy: v })}
            disabled={isPending}
            label="Year"
          />
        </Field>
        <Field label="Date range">
          <div className="flex items-center gap-1">
            <Pick
              value={String(props.fromMonth)}
              options={months}
              onChange={(v) => set({ fromMonth: v === "1" ? null : v })}
              disabled={isPending}
              label="From month"
            />
            <span className="text-xs text-muted-foreground">–</span>
            <Pick
              value={String(props.toMonth)}
              options={months}
              onChange={(v) => set({ toMonth: v === "12" ? null : v })}
              disabled={isPending}
              label="To month"
            />
          </div>
        </Field>
        <Field label="Region">
          <Pick
            value={props.region}
            allLabel="All regions"
            options={props.regions}
            onChange={(v) => set({ region: v, province: null, agency: null })}
            disabled={isPending}
            label="Region"
          />
        </Field>
        <Field label="Province">
          <Pick
            value={props.province}
            allLabel={props.region ? "All provinces" : "Pick a region"}
            options={props.provinces.map((p) => ({ code: p, name: p }))}
            onChange={(v) => set({ province: v, agency: null })}
            disabled={isPending || !props.region}
            label="Province"
          />
        </Field>
        <Field label="Procuring entity">
          <Pick
            value={props.agency}
            allLabel="All"
            options={props.agencies}
            onChange={(v) => set({ agency: v })}
            disabled={isPending}
            label="Procuring entity"
          />
        </Field>
        <Field label="Supplier">
          <Pick
            value={props.supplier}
            allLabel="All"
            options={props.suppliers}
            onChange={(v) => set({ supplier: v })}
            disabled={isPending}
            label="Supplier"
          />
        </Field>
        <Field label="Mode">
          <Pick
            value={props.mode}
            allLabel="All modes"
            options={props.modes}
            onChange={(v) => set({ mode: v })}
            disabled={isPending}
            label="Mode"
          />
        </Field>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <Field label="Classification" className="min-w-48 flex-1">
          <Pick
            value={props.classification}
            allLabel="All"
            options={props.classifications}
            onChange={(v) => set({ classification: v })}
            disabled={isPending}
            label="Classification"
          />
        </Field>
        <div className="flex items-center gap-2">
          {isPending && <Loader2 className="size-4 animate-spin text-muted-foreground" aria-label="Loading" />}
          <Button
            variant="outline"
            onClick={() => downloadCsv(props.csv.filename, props.csv.header, props.csv.rows)}
          >
            <FileDown /> CSV
          </Button>
          <Button variant="outline" onClick={() => window.print()}>
            <FileText /> PDF
          </Button>
        </div>
      </div>
    </Card>
  )
}

function Field({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("min-w-0 space-y-1", className)}>
      <p className="text-xs text-muted-foreground">{label}</p>
      {children}
    </div>
  )
}

function Pick({
  value,
  options,
  onChange,
  allLabel,
  disabled,
  label,
}: {
  value: string | null
  options: Option[]
  onChange: (v: string | null) => void
  /** When set, adds an "All …" choice that clears the value. */
  allLabel?: string
  disabled?: boolean
  label: string
}) {
  return (
    <Select
      value={value ?? ALL}
      onValueChange={(v) => onChange(v === ALL ? null : v)}
      disabled={disabled}
    >
      <SelectTrigger className="w-full min-w-0 bg-white" aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {allLabel && <SelectItem value={ALL}>{allLabel}</SelectItem>}
        {options.map((o) => (
          <SelectItem key={o.code} value={o.code}>
            {o.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
