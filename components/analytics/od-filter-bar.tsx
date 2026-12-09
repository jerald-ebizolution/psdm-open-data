"use client"

import { ChevronDown, Loader2, RotateCcw } from "lucide-react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { Fragment, useTransition } from "react"

import { cn } from "@/lib/utils"

export type OdSelect = {
  /** Query parameter, e.g. "region". */
  param: string
  label: string
  value: string | null
  options: { code: string; name: string }[]
  /** First option meaning "no filter", e.g. "All regions". Omit for a required pick (e.g. fiscal year). */
  allLabel?: string
  /** CSS width, e.g. "170px". */
  width: string
  /** Params cleared when this one changes (e.g. province when the region changes). */
  clears?: string[]
  /** Short text shown before the dropdown, e.g. "to" in a year range. */
  before?: string
}

/**
 * Filter bar from the Open Data design: native dropdowns on a grey strip, Reset on the right.
 * Values live in the URL; Reset removes every param listed in `selects`.
 */
export function OdFilterBar({ selects }: { selects: OdSelect[] }) {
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

  const filtered = selects.some((s) => searchParams.has(s.param))

  return (
    <div
      role="group"
      aria-label="Filters"
      aria-busy={pending}
      className="flex flex-wrap items-center gap-2 rounded-lg border border-[#E7EAF0] bg-[#F8F9FB] p-3"
    >
      {selects.map((s) => (
        <Fragment key={s.param}>
          {s.before && <span className="text-[13px] text-[#667085]">{s.before}</span>}
          <span className="relative inline-flex max-w-full max-sm:flex-1" style={{ width: s.width }}>
            <select
              aria-label={s.label}
              value={s.value ?? ""}
              disabled={pending}
              onChange={(e) =>
                go({ [s.param]: e.target.value || null, ...Object.fromEntries((s.clears ?? []).map((c) => [c, null])) })
              }
              className="h-9 w-full cursor-pointer appearance-none truncate rounded-md border border-[#D7DCE3] bg-white pr-10 pl-3 text-sm text-[#17233A] disabled:opacity-60"
            >
              {s.allLabel !== undefined && <option value="">{s.allLabel}</option>}
              {s.options.map((o) => (
                <option key={o.code} value={o.code}>
                  {o.name}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-[#475467]"
              aria-hidden
            />
          </span>
        </Fragment>
      ))}
      {pending && <Loader2 className="size-4 animate-spin text-[#667085]" aria-label="Loading" />}
      <button
        type="button"
        disabled={pending || !filtered}
        onClick={() => go(Object.fromEntries(selects.flatMap((s) => [s.param, ...(s.clears ?? [])]).map((p) => [p, null])))}
        className={cn(
          "ml-auto inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-[#D7DCE3] bg-white px-3 text-sm font-semibold text-[#344054] hover:bg-[#F5F8FC]",
          "disabled:cursor-default disabled:text-[#98A2B3] disabled:hover:bg-white"
        )}
      >
        <RotateCcw className="size-4" aria-hidden />
        Reset
      </button>
    </div>
  )
}
