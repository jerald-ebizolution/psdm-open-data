/**
 * Public Open Data page (PhilGEPS portal, pf-02) — headline figures, bids and
 * awards at a glance, top buyers and suppliers, OCDS indicators and the
 * dataset catalogue.
 *
 * Every figure is read from the same modules the analytics pages use, so the
 * public numbers match the internal dashboards. Only the "latest notices of
 * award" list is local, because no module lists individual notices yet.
 * Backend contract to replace it:
 *   GET /api/public/open-data?fy=   → PublicOpenData
 *
 * SAMPLE DATA — not official PhilGEPS or PS-DBM figures.
 */

import { asOfDate } from "@/lib/analytics-mock"
import { getBoSummary } from "@/lib/beneficial-ownership-data"
import {
  type BidsFilter,
  getAgencies,
  getModeBoard,
  getOcdsIndicators,
  getRankings,
  getTenderOverview,
} from "@/lib/bids-awards-data"
import { getEmarketplaceSummary } from "@/lib/emarketplace-data"
import { getAgencySummary } from "@/lib/government-agency-data"
import { getGppSummary } from "@/lib/green-procurement-data"
import { getSupplierOverview } from "@/lib/merchant-analytics-data"
import { getRegions } from "@/lib/ocds-regions"
import { getSupplierOptions } from "@/lib/ocds-suppliers"
import { getStoreSummary } from "@/lib/virtual-store-data"

/** OCDS red flags (R003, R059–R062) plus indicators (UC025–UC053) published. */
const OCDS_CHECKS = 10

export type DatasetCategory = "Opportunities" | "Awards and contracts" | "Planning" | "Registries"

export type Dataset = {
  id: string
  name: string
  description: string
  category: DatasetCategory
  records: number
  updated: string
}

export type LatestAward = {
  reference: string
  mode: string
  title: string
  agency: string
  awardee: string
  amount: number
  /** ISO date "YYYY-MM-DD". */
  date: string
}

export type PublicOpenData = {
  fiscalYear: number
  asOf: string
  totalAwarded: number
  notices: number
  noticesPriorYear: number
  registeredSuppliers: number
  areas: {
    merchants: number
    agencies: number
    emarketplace: number
    virtualStoreOrders: number
    greenSpend: number
    boProfiled: number
    ocdsChecks: number
  }
  glance: {
    totalAbc: number
    awardedAbc: number
    failed: { count: number; value: number }
  }
  modes: { name: string; notices: number; lotsAwarded: number; awarded: number }[]
  topAgencies: { name: string; contracts: number; awarded: number }[]
  topSuppliers: { name: string; contracts: number; awarded: number }[]
  ocds: { code: string; label: string; value: string }[]
  latestAwards: LatestAward[]
  datasets: Dataset[]
}

const LATEST_AWARDS: LatestAward[] = [
  {
    reference: "AWD-2026-09-0002",
    mode: "Public Bidding",
    title: "Upgrading of IT Infrastructure and Computer Laboratories (Batch 2026)",
    agency: "Department of Education",
    awardee: "Northwind IT Solutions",
    amount: 48_000,
    date: "2026-09-18",
  },
  {
    reference: "AWD-2026-09-0001",
    mode: "Public Bidding",
    title: "Construction of Additional Classrooms and School Facilities (Batch 2026)",
    agency: "Department of Education",
    awardee: "Acme Supplies Inc.",
    amount: 42_500,
    date: "2026-09-17",
  },
  {
    reference: "AWD-2026-08-0014",
    mode: "Public Bidding",
    title: "Procurement of Textbooks and Learning Materials",
    agency: "Department of Education",
    awardee: "Luzon Educational Supply Co.",
    amount: 37_500,
    date: "2026-08-30",
  },
  {
    reference: "AWD-2026-08-0012",
    mode: "Small Value Procurement",
    title: "Supply of School Furniture for SDO Quezon City",
    agency: "Department of Education",
    awardee: "Mabini Woodcraft Corp.",
    amount: 96_200,
    date: "2026-08-22",
  },
]

export async function getPublicOpenData(fiscalYear: number): Promise<PublicOpenData> {
  const bids: BidsFilter = {
    fiscalYear,
    region: null,
    agency: null,
    supplier: null,
    mode: null,
    province: null,
    fromMonth: 1,
    toMonth: 12,
    classification: null,
  }
  const regions = await getRegions()
  const [agencies, suppliers] = await Promise.all([getAgencies(regions), getSupplierOptions(fiscalYear)])
  const [overview, modes, rankings, ocds, merchants, agencySummary, emp, store, gpp, bo] = await Promise.all([
    getTenderOverview(bids),
    getModeBoard(bids),
    getRankings(bids, agencies, suppliers),
    getOcdsIndicators(bids),
    getSupplierOverview({ fromYear: fiscalYear, toYear: fiscalYear, region: null, orgType: null, category: null }),
    getAgencySummary({ fiscalYear, region: null, type: null }),
    getEmarketplaceSummary({ fiscalYear, region: null, agency: null, item: null }),
    getStoreSummary({ fiscalYear, region: null, item: null }),
    getGppSummary({ fiscalYear, region: null, channel: null, category: null }),
    getBoSummary({ fiscalYear, region: null, source: null, flag: null }),
  ])

  const asOf = asOfDate(fiscalYear)
  const topRegion = ocds.uc036?.regions[0]?.region

  return {
    fiscalYear,
    asOf,
    totalAwarded: overview.awardedAmount,
    notices: overview.notices,
    noticesPriorYear: overview.noticesPriorYear,
    registeredSuppliers: merchants.registered,
    areas: {
      merchants: merchants.registered,
      agencies: agencySummary.registered,
      emarketplace: emp.transactionValue,
      virtualStoreOrders: store.orders,
      greenSpend: gpp.greenSpend,
      boProfiled: bo.profiled,
      ocdsChecks: OCDS_CHECKS,
    },
    glance: { totalAbc: overview.totalAbc, awardedAbc: overview.awardedAbc, failed: overview.failed },
    modes: [...modes]
      .sort((a, b) => b.awardedAmount - a.awardedAmount)
      .map((m) => ({ name: m.name, notices: m.notices, lotsAwarded: m.lotsAwarded, awarded: m.awardedAmount })),
    topAgencies: rankings.agencies.slice(0, 5).map((a) => ({ name: a.name, contracts: a.contracts, awarded: a.awarded })),
    topSuppliers: rankings.suppliers.slice(0, 5).map((s) => ({ name: s.name, contracts: s.contracts, awarded: s.awarded })),
    ocds: [
      ...(ocds.uc025
        ? [{ code: "UC025", label: "Top 10 suppliers’ share of contract value", value: `${(ocds.uc025.top10Share * 100).toFixed(1)}%` }]
        : []),
      ...(topRegion ? [{ code: "UC036", label: "Region with the largest awards", value: topRegion }] : []),
      ...(ocds.uc053
        ? [{ code: "UC053", label: "Tenders with short titles", value: `${(ocds.uc053.share * 100).toFixed(1)}%` }]
        : []),
    ],
    latestAwards: LATEST_AWARDS,
    datasets: [
      { id: "bid-notices", name: "Bid notices", description: "Opportunities posted by procuring entities", category: "Opportunities", records: overview.notices, updated: asOf },
      { id: "awards", name: "Approved budgets and awards", description: "Approved budget, awarded amount and awardee per lot", category: "Awards and contracts", records: overview.lotsAwarded, updated: asOf },
      { id: "procurement-plans", name: "Annual procurement plans", description: "Planned procurement by agency and year", category: "Planning", records: agencySummary.appSubmitted, updated: asOf },
      { id: "emarketplace-orders", name: "eMarketplace orders", description: "Checkouts of common-use supplies and equipment", category: "Awards and contracts", records: emp.orders, updated: asOf },
      { id: "procuring-entities", name: "Procuring entities", description: "Government agencies registered on PhilGEPS", category: "Registries", records: agencySummary.registered, updated: asOf },
      { id: "merchants", name: "Registered merchants", description: "Suppliers, contractors and consultants", category: "Registries", records: merchants.registered, updated: asOf },
      { id: "beneficial-ownership", name: "Beneficial ownership", description: "Who ultimately owns or controls suppliers", category: "Registries", records: bo.profiled, updated: asOf },
      { id: "green-procurement", name: "Green procurement", description: "Green-certified suppliers and products", category: "Registries", records: gpp.certifiedSuppliers, updated: asOf },
    ],
  }
}
