import { type FlagStatus, type Severity } from "@/lib/observers-data"

/** Severity: label, chip background, chip text, bar colour (Open Data design). */
export const SEVERITY: Record<Severity, { label: string; bg: string; fg: string; bar: string }> = {
  critical: { label: "Critical", bg: "#FBEAEE", fg: "#9E0031", bar: "#9E0031" },
  high: { label: "High", bg: "#FDEEE6", fg: "#A13F0B", bar: "#D9622B" },
  medium: { label: "Medium", bg: "#FFF6E5", fg: "#6B4A00", bar: "#DE9E36" },
  low: { label: "Low", bg: "#EEF2F8", fg: "#344054", bar: "#98A2B3" },
}

export const SEVERITY_ORDER: Severity[] = ["critical", "high", "medium", "low"]

export function SeverityChip({ severity }: { severity: Severity }) {
  const s = SEVERITY[severity]
  return (
    <span
      className="box-border inline-flex min-w-23 items-center justify-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[13px] leading-5 font-semibold whitespace-nowrap"
      style={{ background: s.bg, color: s.fg, borderColor: `color-mix(in srgb, ${s.fg} 25%, transparent)` }}
    >
      <span className="size-1.5 rounded-full" style={{ background: s.fg }} aria-hidden />
      {s.label}
    </span>
  )
}

/** Case status chip colours: [background, text]. */
const STATUS: Record<FlagStatus, [string, string]> = {
  unverified: ["#F2F4F7", "#344054"],
  verifying: ["#EAF1FE", "#2257C9"],
  verified: ["#E9EEF6", "#1B355B"],
  investigating: ["#FFF6E5", "#6B4A00"],
  dismissed: ["#F8F9FB", "#667085"],
}

export function StatusChip({ status, label }: { status: FlagStatus; label: string }) {
  const [bg, fg] = STATUS[status]
  return (
    <span
      className="box-border inline-flex h-6 min-w-37.5 items-center justify-center rounded border px-2 text-xs font-semibold whitespace-nowrap"
      style={{ background: bg, color: fg, borderColor: `color-mix(in srgb, ${fg} 20%, transparent)` }}
    >
      {label}
    </span>
  )
}

/** "Threshold to confirm" / "Criteria to be defined" marker. */
export function ToConfirm({ children }: { children: string }) {
  return (
    <span className="inline-flex h-5 items-center rounded border border-dashed border-[#98A2B3] px-1.5 text-[11px] font-semibold text-[#475467]">
      {children}
    </span>
  )
}
