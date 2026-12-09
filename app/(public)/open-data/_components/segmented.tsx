"use client"

import { cn } from "@/lib/utils"

/** Radio-group pill switch from the design (e.g. Agencies / Suppliers, CSV / JSON). */
export function Segmented<T extends string>({
  name,
  legend,
  options,
  value,
  onChange,
}: {
  name: string
  legend: string
  options: { id: T; label: string }[]
  value: T
  onChange: (v: T) => void
}) {
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="sr-only">{legend}</legend>
      <div className="inline-flex gap-0.5 rounded-lg border border-[#D7DCE3] bg-[#F3F5F8] p-0.75">
        {options.map((o) => {
          const on = o.id === value
          return (
            <label
              key={o.id}
              className={cn(
                "relative inline-flex min-h-9 cursor-pointer items-center justify-center rounded-md px-3.5 text-[13px] whitespace-nowrap transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[#1B355B]",
                on
                  ? "bg-white font-semibold text-[#1B355B] shadow-[0_1px_3px_rgba(15,23,42,0.12),0_0_0_1px_#D7DCE3]"
                  : "font-medium text-[#4A5568]"
              )}
            >
              <input
                type="radio"
                name={name}
                value={o.id}
                checked={on}
                onChange={() => onChange(o.id)}
                className="absolute m-0 size-px opacity-0"
              />
              {o.label}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
