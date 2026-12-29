import { formatCount } from "@/components/ocds/format"
import { Skeleton } from "@/components/ui/skeleton"
import { getR003, getR059, getR060, getR061, getR062 } from "@/lib/ocds-red-flags/data"
import { type FlagQuery } from "@/lib/ocds-red-flags/types"

export type FlagSeverity = "Critical" | "High"

type FlagSummary = {
  code: string
  label: string
  unit: string
  href: string
  severity: FlagSeverity
  getTotal: (q: FlagQuery) => Promise<{ total: number } | undefined>
}

// Each count is the `total` of that flag's own list endpoint (pageSize=1),
// so the card always matches the "of N flagged …" text on the flag's page.
export const RED_FLAGS: FlagSummary[] = [
  { code: "R003", label: "Short period", unit: "tenders flagged", href: "/ocds/red-flags/r003", severity: "Critical", getTotal: getR003 },
  { code: "R059", label: "Above budget", unit: "contracts flagged", href: "/ocds/red-flags/r059", severity: "High", getTotal: getR059 },
  { code: "R060", label: "Late signing", unit: "contracts flagged", href: "/ocds/red-flags/r060", severity: "Critical", getTotal: getR060 },
  { code: "R061", label: "Too short", unit: "tenders flagged", href: "/ocds/red-flags/r061", severity: "High", getTotal: getR061 },
  { code: "R062", label: "Too long", unit: "tenders flagged", href: "/ocds/red-flags/r062", severity: "High", getTotal: getR062 },
]

/** Severity pill colours: [background, text]. */
export const SEVERITY_COLORS: Record<FlagSeverity, [string, string]> = {
  Critical: ["#FBEAEE", "#9E0031"],
  High: ["#FDEEE6", "#A13F0B"],
}

function Heading({ fiscalYear }: { fiscalYear: number }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="m-0 text-[30px] leading-9.5 font-bold text-[#17233A]">OCDS Red Flags</h1>
        <span className="inline-flex h-6 items-center rounded-full bg-[#E9EEF6] px-2.5 text-xs font-semibold text-[#1B355B]">
          FY {fiscalYear}
        </span>
      </div>
      <p className="m-0 text-[13px] leading-5 text-[#667085]">
        Open Contracting Data Standard priority red flags computed in the OCDS Data Store. Select a flag under Red Flags in
        the sidebar to see its cases.
      </p>
    </div>
  )
}

/**
 * Page heading plus the "Priority Red Flags" summary for the current flag:
 * its count, its share of all flagged cases and its severity.
 */
export async function RedFlagCards({ fiscalYear, activeCode }: { fiscalYear: number; activeCode: string }) {
  const totals = await Promise.all(
    RED_FLAGS.map((f) => f.getTotal({ fiscalYear, q: "", page: 1, pageSize: 1 }).then((r) => r?.total ?? 0))
  )
  const all = totals.reduce((a, b) => a + b, 0)
  const i = Math.max(0, RED_FLAGS.findIndex((f) => f.code === activeCode))
  const flag = RED_FLAGS[i]
  const n = totals[i]
  const share = all ? n / all : 0
  const [bg, fg] = SEVERITY_COLORS[flag.severity]

  return (
    <>
      <Heading fiscalYear={fiscalYear} />
      <section aria-labelledby="fl-h" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="fl-h" className="m-0 text-[17px] leading-6 font-semibold text-[#17233A]">
            Priority Red Flags
          </h2>
          <span className="text-[13px] text-[#667085]">
            {formatCount(all)} cases across {RED_FLAGS.length} flags
          </span>
        </div>
        <div
          role="group"
          aria-label={`${flag.code} ${flag.label}`}
          className="box-border flex flex-col gap-2 rounded-[10px] border border-[#D7DCE3] bg-white px-5 py-4.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-base leading-5.5 font-bold text-[#17233A]">
              {flag.code} · {flag.label}
            </span>
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-0.75 text-[13px] leading-5 font-semibold whitespace-nowrap"
              style={{ background: bg, color: fg }}
            >
              <span className="size-1.5 rounded-full" style={{ background: fg }} aria-hidden />
              {flag.severity}
            </span>
          </div>
          <span className="text-sm leading-5 text-[#475467]">
            {formatCount(n)} {flag.unit} · {formatCount(n)} of {formatCount(all)} cases across {RED_FLAGS.length} flags
          </span>
          <div className="flex items-center gap-3">
            <div
              role="img"
              aria-label={`${Math.round(share * 100)}% of all flagged cases`}
              className="h-2 flex-auto rounded-full bg-[#EEF1F5]"
            >
              <div className="h-2 rounded-full bg-[#1B355B]" style={{ width: `${share * 100}%` }} />
            </div>
            <strong className="text-[15px] text-[#17233A] tabular-nums">{Math.round(share * 100)}%</strong>
          </div>
        </div>
      </section>
    </>
  )
}

export function RedFlagCardsSkeleton() {
  return (
    <>
      <Skeleton className="h-11 w-full" />
      <div className="flex flex-col gap-2">
        <Skeleton className="h-9 w-72" />
        <Skeleton className="h-4 w-full max-w-2xl" />
      </div>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-6 w-44" />
        <div className="flex flex-col gap-3 rounded-[10px] border border-[#D7DCE3] bg-white px-5 py-4.5">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-4 w-80" />
          <Skeleton className="h-2 w-full" />
        </div>
      </div>
    </>
  )
}
