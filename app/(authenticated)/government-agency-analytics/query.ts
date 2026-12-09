import { AGENCY_VIEWS, type AgencyView, parseAgencyFilter } from "@/lib/government-agency-data"
import { getFiscalYears, resolveFiscalYear } from "@/lib/ocds-fiscal-years"
import { getRegions } from "@/lib/ocds-regions"

type Params = { [key: string]: string | string[] | undefined }
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)

/** Reads ?fy= &region= &type= (filters) and ?view= &q= &page= (agency table) — shared by the page and the CSV export. */
export async function resolveAgencyQuery(params: Params) {
  const [fiscalYears, regions] = await Promise.all([getFiscalYears(), getRegions()])
  const fiscalYear = resolveFiscalYear(params.fy, fiscalYears)
  const filter = parseAgencyFilter(params, fiscalYear, regions.map((r) => r.code))
  const viewParam = first(params.view)
  const view: AgencyView = AGENCY_VIEWS.some((v) => v.code === viewParam) ? (viewParam as AgencyView) : "all"
  return {
    fiscalYears,
    regions,
    filter,
    view,
    q: (first(params.q) ?? "").slice(0, 100),
    page: Math.max(1, Number(first(params.page)) || 1),
  }
}
