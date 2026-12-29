"use client"

import { Download } from "lucide-react"
import { useState } from "react"

import { formatAwardDate } from "@/components/ocds/format"
import { type Dataset, type DatasetCategory } from "@/lib/public-open-data"
import { Segmented } from "./segmented"

type Format = "csv" | "json" | "ocds"

const FORMATS: { id: Format; label: string; note: string }[] = [
  { id: "csv", label: "CSV", note: "CSV opens in Excel or Google Sheets." },
  { id: "json", label: "JSON", note: "JSON is for developers and scripts." },
  {
    id: "ocds",
    label: "OCDS JSON",
    note: "OCDS JSON follows the Open Contracting Data Standard. It covers bid notices and awards, and is served by the OCDS Data Store once it is connected.",
  },
]

/** Category chip colours: [background, text]. */
const CATEGORY: Record<DatasetCategory, [string, string]> = {
  Opportunities: ["#EAF1FE", "#1F4FB8"],
  "Awards and contracts": ["#FDF2DF", "#8A5A0B"],
  Planning: ["#E6F3EC", "#22654A"],
  Registries: ["#F0EBFA", "#5B3FA0"],
}

/** Dataset catalogue with a CSV / JSON / OCDS JSON format switch. */
export function DatasetTable({ datasets, fiscalYear }: { datasets: Dataset[]; fiscalYear: number }) {
  const [format, setFormat] = useState<Format>("csv")
  const current = FORMATS.find((f) => f.id === format)!
  const short = format === "ocds" ? "OCDS" : current.label
  const td = "border-b border-[#E7EAF0] px-5 py-3.5 align-middle text-sm"
  const th = "border-b border-[#E7EAF0] bg-[#F8F9FB] px-5 py-3 text-xs font-semibold text-[#475467]"

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <Segmented name="fmt" legend="Download format" value={format} onChange={setFormat} options={FORMATS} />
        <span className="text-[13px] text-[#667085]">{current.note}</span>
      </div>
      <div className="overflow-x-auto rounded-lg border border-[#D7DCE3] bg-white">
        <table className="w-full min-w-215 border-collapse">
          <caption className="sr-only">Available datasets</caption>
          <thead>
            <tr>
              <th scope="col" className={`${th} text-left`}>Dataset</th>
              <th scope="col" className={`${th} text-left`}>Category</th>
              <th scope="col" className={`${th} text-left`}>Updated</th>
              <th scope="col" className={`${th} text-right`}>Records</th>
              <th scope="col" className={`${th} text-right`}>Download</th>
            </tr>
          </thead>
          <tbody>
            {datasets.map((d) => {
              const [bg, fg] = CATEGORY[d.category]
              const button =
                "inline-flex min-h-9 items-center gap-1.5 rounded-md border border-[#D7DCE3] px-3 text-[13px] font-semibold whitespace-nowrap no-underline"
              return (
                <tr key={d.id} className="hover:bg-[#F8F9FB]">
                  <td className={td}>
                    <span className="block font-semibold text-[#17233A]">{d.name}</span>
                    <span className="mt-0.5 block text-[13px] text-[#667085]">{d.description}</span>
                  </td>
                  <td className={td}>
                    <span
                      className="inline-flex rounded px-2 py-0.5 text-xs font-semibold whitespace-nowrap"
                      style={{ background: bg, color: fg }}
                    >
                      {d.category}
                    </span>
                  </td>
                  <td className={`${td} whitespace-nowrap text-[#475467]`}>{formatAwardDate(d.updated)}</td>
                  <td className={`${td} text-right font-semibold text-[#17233A] tabular-nums`}>
                    {d.records.toLocaleString("en-US")}
                  </td>
                  <td className={`${td} text-right`}>
                    {format === "ocds" ? (
                      <span
                        aria-disabled="true"
                        title="OCDS JSON is not available in this build"
                        className={`${button} cursor-not-allowed text-[#98A2B3]`}
                      >
                        <Download className="size-4" aria-hidden />
                        {short}
                      </span>
                    ) : (
                      <a
                        href={`/open-data/datasets/${d.id}?fy=${fiscalYear}&format=${format}`}
                        download
                        aria-label={`Download ${d.name} (${short})`}
                        className={`${button} text-[#1B355B] hover:bg-[#F5F8FC]`}
                      >
                        <Download className="size-4" aria-hidden />
                        {short}
                      </a>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </>
  )
}
