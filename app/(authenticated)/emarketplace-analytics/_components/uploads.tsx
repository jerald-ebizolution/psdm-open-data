"use client"

import { FileText } from "lucide-react"
import { useState } from "react"

import { formatAwardDate } from "@/components/ocds/format"
import { type DocumentUpload } from "@/lib/emarketplace-data"

/** Document type chip colours: [background, text]. */
const TYPES: Record<string, [string, string]> = {
  "Price notice": ["#FDF3E1", "#8A5A12"],
  "Catalogue update": ["#E9EEF6", "#1B355B"],
  Advisory: ["#EAF1FE", "#2257C9"],
  "Supplier notice": ["#F2F4F7", "#344054"],
  Recall: ["#FBEAEE", "#9E0031"],
  Memorandum: ["#E8F3EE", "#236148"],
}

const TOP = 5

export function RecentUploads({ uploads }: { uploads: DocumentUpload[] }) {
  const [all, setAll] = useState(false)
  const fresh = uploads.filter((u) => u.isNew).length
  const rows = all ? uploads : uploads.slice(0, TOP)

  return (
    <section
      id="uploads"
      aria-labelledby="up-h"
      className="flex min-w-0 flex-[2_1_380px] flex-col overflow-hidden rounded-[10px] border border-[#D7DCE3] bg-white"
    >
      <div className="flex items-center justify-between gap-3 border-b border-[#E7EAF0] bg-[#F8F9FB] px-5 py-4">
        <div className="flex items-center gap-2">
          <h2 id="up-h" className="m-0 text-[17px] leading-6 font-semibold">
            Recent Document Uploads
          </h2>
          {fresh > 0 && (
            <span className="box-border h-5 min-w-5 rounded-[10px] bg-[#1B355B] px-1.5 text-center text-xs leading-5 font-semibold text-white">
              {fresh} new
            </span>
          )}
        </div>
        {uploads.length > TOP && (
          <button
            type="button"
            onClick={() => setAll(!all)}
            aria-expanded={all}
            className="cursor-pointer border-0 bg-transparent p-0 text-[13px] font-semibold whitespace-nowrap text-[#1B355B] underline underline-offset-2"
          >
            {all ? "Show fewer" : "View all"}
          </button>
        )}
      </div>
      <ul className="m-0 list-none px-5 py-0">
        {rows.map((u) => {
          const [bg, fg] = TYPES[u.kind] ?? ["#F2F4F7", "#344054"]
          return (
            <li key={u.id} className="flex items-start gap-3 border-b border-[#F0F2F5] py-3 last:border-b-0">
              <span
                aria-hidden
                className="flex size-8 flex-none items-center justify-center rounded-md bg-[#F2F4F7] text-[#475467]"
              >
                <FileText className="size-4" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="text-sm leading-5 font-semibold text-[#1B355B]">{u.title}</span>
                <span className="flex flex-wrap items-center gap-2 text-xs text-[#667085]">
                  <span
                    className="inline-flex h-5 items-center rounded px-1.5 text-[11px] font-semibold"
                    style={{ background: bg, color: fg }}
                  >
                    {u.kind}
                  </span>
                  {formatAwardDate(u.uploadedOn)}
                </span>
              </span>
              {u.isNew && (
                <span className="box-border inline-flex h-5 flex-none items-center rounded border border-[#F0D29A] bg-[#FFF6E5] px-1.5 text-[11px] font-bold text-[#6B4A00]">
                  NEW
                </span>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
