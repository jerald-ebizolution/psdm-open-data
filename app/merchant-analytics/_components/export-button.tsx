"use client"

import { Download } from "lucide-react"

import { downloadCsv } from "@/components/ocds/csv"
import { Button } from "@/components/ui/button"

/** Downloads the figures currently on screen as a CSV. */
export function ExportButton({
  filename,
  header,
  rows,
}: {
  filename: string
  header: string[]
  rows: (string | number)[][]
}) {
  return (
    <Button variant="outline" className="bg-white max-sm:col-span-2" onClick={() => downloadCsv(filename, header, rows)}>
      <Download /> Export
    </Button>
  )
}
