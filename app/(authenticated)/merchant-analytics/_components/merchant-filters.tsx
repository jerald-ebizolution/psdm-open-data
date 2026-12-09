"use client"

import { ChevronDown, Loader2, RotateCcw } from "lucide-react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { type ReactNode, useTransition } from "react"

import { cn } from "@/lib/utils"

/** Fiscal year and region pickers (kept in the URL as ?fy= and ?region=), plus Reset. */
export function MerchantFilters({
  fiscalYear,
  fiscalYears,
  region,
  regions,
}: {
  fiscalYear: number
  fiscalYears: number[]
  region: string | null
  regions: { code: string; name: string }[]
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [pending, startTransition] = useTransition()

  const go = (changes: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString())
    for (const [k, v] of Object.entries(changes)) {
      if (v) params.set(k, v)
      else params.delete(k)
    }
    const qs = params.toString()
    startTransition(() => router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false }))
  }

  return (
    <div
      role="group"
      aria-label="Filters"
      aria-busy={pending}
      className="flex flex-wrap items-center gap-2 rounded-lg border border-[#E7EAF0] bg-[#F8F9FB] p-3"
    >
      <NativeSelect
        label="Fiscal year"
        className="w-30"
        value={String(fiscalYear)}
        disabled={pending}
        onChange={(v) => go({ fy: v === String(fiscalYears[0]) ? null : v })}
      >
        {fiscalYears.map((y) => (
          <option key={y} value={y}>
            FY {y}
          </option>
        ))}
      </NativeSelect>
      <NativeSelect
        label="Region"
        className="w-42.5"
        value={region ?? ""}
        disabled={pending}
        onChange={(v) => go({ region: v || null })}
      >
        <option value="">All regions</option>
        {regions.map((r) => (
          <option key={r.code} value={r.code}>
            {r.name}
          </option>
        ))}
      </NativeSelect>
      {pending && <Loader2 className="size-4 animate-spin text-[#667085]" aria-label="Loading" />}
      <button
        type="button"
        onClick={() => go({ fy: null, region: null })}
        disabled={pending || (!region && fiscalYear === fiscalYears[0])}
        className="ml-auto inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-[#D7DCE3] bg-white px-3 text-sm font-semibold text-[#344054] hover:bg-[#F5F8FC] disabled:cursor-default disabled:text-[#98A2B3] disabled:hover:bg-white"
      >
        <RotateCcw className="size-4" aria-hidden />
        Reset
      </button>
    </div>
  )
}

function NativeSelect({
  label,
  value,
  onChange,
  disabled,
  className,
  children,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <span className={cn("relative inline-flex max-sm:flex-1", className)}>
      <select
        aria-label={label}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-full cursor-pointer appearance-none truncate rounded-md border border-[#D7DCE3] bg-white pr-10 pl-3 text-sm text-[#17233A] disabled:opacity-60"
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-[#475467]"
        aria-hidden
      />
    </span>
  )
}
