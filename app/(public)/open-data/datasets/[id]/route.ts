import { getFiscalYears, resolveFiscalYear } from "@/lib/ocds-fiscal-years"
import { buildDataset, DATASET_IDS, type DatasetId, toCsv, toJson } from "@/lib/public-datasets"

/** GET /open-data/datasets/{id}?fy=&format=csv|json — one open dataset as a file download. */
export async function GET(request: Request, { params: routeParams }: { params: Promise<{ id: string }> }) {
  const { id } = await routeParams
  if (!DATASET_IDS.includes(id as DatasetId)) return new Response("Unknown dataset", { status: 404 })

  const params = new URL(request.url).searchParams
  const format = params.get("format") === "json" ? "json" : "csv"
  const fiscalYear = resolveFiscalYear(params.get("fy") ?? undefined, await getFiscalYears())
  const file = await buildDataset(id as DatasetId, fiscalYear)
  const filename = `philgeps-${id}-fy${fiscalYear}.${format}`

  return new Response(format === "json" ? toJson(file) : `﻿${toCsv(file)}`, {
    headers: {
      "Content-Type": format === "json" ? "application/json; charset=utf-8" : "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  })
}
