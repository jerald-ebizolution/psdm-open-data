import { AGENCY_TYPES, getAgencyPage, type SubmissionStatus } from "@/lib/government-agency-data"
import { resolveAgencyQuery } from "../query"

const STATUS: Record<SubmissionStatus, string> = {
  "on-time": "On time",
  late: "Late",
  missing: "Not submitted",
  "n/a": "Not required",
  "not-due": "Not yet due",
}

/** CSV of every agency in the current table view (same filters, tab and search as the page). */
export async function GET(request: Request) {
  const params = Object.fromEntries(new URL(request.url).searchParams)
  const { filter, view, q, regions } = await resolveAgencyQuery(params)
  const { rows } = await getAgencyPage(filter, { view, q, page: 1, pageSize: 100_000 })
  const regionName = (code: string) => regions.find((r) => r.code === code)?.name ?? code

  const header = [
    "Agency",
    "Type",
    "Region",
    "Buyer",
    "APP",
    "APP-CSE",
    "Total budget (PHP)",
    "Planned orders (PHP)",
    "Actual orders (PHP)",
    "Procurements",
  ]
  const body = rows.map((a) => [
    a.name,
    AGENCY_TYPES.find((t) => t.code === a.type)?.name ?? a.type,
    regionName(a.region),
    a.centralized ? "Centralized" : "Decentralized",
    STATUS[a.app],
    STATUS[a.appCse],
    Math.round(a.budget),
    Math.round(a.plannedOrders),
    Math.round(a.actualOrders),
    a.procurements,
  ])
  const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`
  const csv = [header, ...body].map((r) => r.map(escape).join(",")).join("\r\n")

  return new Response(`﻿${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="government-agencies-fy${filter.fiscalYear}-${view}.csv"`,
    },
  })
}
