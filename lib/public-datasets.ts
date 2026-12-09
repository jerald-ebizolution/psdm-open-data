/**
 * Downloadable open datasets for the public Open Data page (CSV or JSON).
 *
 * Built from the same mock modules as the analytics pages. Where a module has
 * one record per item (agencies, plans, suppliers' ownership profiles,
 * certified products, catalogue items) the file lists every record; where it
 * only has totals (bid notices, awards, merchants) the file is a summary by
 * procurement mode or region, and says so in its `level`.
 * Personal data (owners, officials) and supplier IDs are never included.
 * Backend contract to replace it:
 *   GET /api/public/datasets/{id}?fy=&format=csv|json|ocds
 *
 * SAMPLE DATA — not official PhilGEPS or PS-DBM values.
 */

import { getBoEntities } from "@/lib/beneficial-ownership-data"
import { type BidsFilter, getModeBoard } from "@/lib/bids-awards-data"
import { getEmarketplaceSummary } from "@/lib/emarketplace-data"
import { AGENCY_TYPES, getAgencyRegister } from "@/lib/government-agency-data"
import { getGppSummary } from "@/lib/green-procurement-data"
import { getGeographicDistribution } from "@/lib/merchant-analytics-data"
import { getRegions } from "@/lib/ocds-regions"

export const DATASET_IDS = [
  "bid-notices",
  "awards",
  "procurement-plans",
  "emarketplace-orders",
  "procuring-entities",
  "merchants",
  "beneficial-ownership",
  "green-procurement",
] as const
export type DatasetId = (typeof DATASET_IDS)[number]

type Cell = string | number | boolean | null
export type DatasetFile = {
  id: DatasetId
  title: string
  fiscalYear: number
  /** "records": one row per item; "summary": totals per mode or region. */
  level: "records" | "summary"
  columns: string[]
  rows: Cell[][]
}

const allBids = (fiscalYear: number): BidsFilter => ({
  fiscalYear,
  region: null,
  agency: null,
  supplier: null,
  mode: null,
  province: null,
  fromMonth: 1,
  toMonth: 12,
  classification: null,
})

const round = (n: number) => Math.round(n)

export async function buildDataset(id: DatasetId, fiscalYear: number): Promise<DatasetFile> {
  const regions = await getRegions()
  const regionName = (code: string) => regions.find((r) => r.code === code)?.name ?? code
  const typeName = (code: string) => AGENCY_TYPES.find((t) => t.code === code)?.name ?? code
  const base = { id, fiscalYear }

  switch (id) {
    case "bid-notices": {
      const modes = await getModeBoard(allBids(fiscalYear))
      return {
        ...base,
        title: "Bid notices by procurement mode",
        level: "summary",
        columns: ["Procurement mode", "Bid notices", "Approved budget (PHP)"],
        rows: modes.map((m) => [m.name, m.notices, round(m.abc)]),
      }
    }
    case "awards": {
      const modes = await getModeBoard(allBids(fiscalYear))
      return {
        ...base,
        title: "Approved budgets and awards by procurement mode",
        level: "summary",
        columns: ["Procurement mode", "Approved budget (PHP)", "Lots awarded", "Awarded amount (PHP)"],
        rows: modes.map((m) => [m.name, round(m.abc), m.lotsAwarded, round(m.awardedAmount)]),
      }
    }
    case "procurement-plans": {
      const register = await getAgencyRegister(fiscalYear)
      return {
        ...base,
        title: "Annual procurement plans",
        level: "records",
        columns: ["Agency", "Type", "Region", "APP submitted", "APP budget (PHP)", "Planned common-use orders (PHP)"],
        rows: register
          .filter((a) => a.app !== "missing")
          .map((a) => [a.name, typeName(a.type), regionName(a.region), a.app === "late" ? "Late" : "On time", round(a.budget), round(a.plannedOrders)]),
      }
    }
    case "emarketplace-orders": {
      const emp = await getEmarketplaceSummary({ fiscalYear, region: null, agency: null, item: null })
      return {
        ...base,
        title: "eMarketplace orders by catalogue item",
        level: "records",
        columns: ["UNSPSC", "Item", "Unit", "Orders", "Quantity", "Value (PHP)", "Catalogue price (PHP)"],
        rows: emp.items.map((i) => [i.code, i.name, i.unit, i.orders, i.quantity, round(i.value), i.catalogue]),
      }
    }
    case "procuring-entities": {
      const register = await getAgencyRegister(fiscalYear)
      return {
        ...base,
        title: "Procuring entities",
        level: "records",
        columns: ["Agency", "Type", "Region", "Registered", "Buys through PS-DBM"],
        rows: register.map((a) => [a.name, typeName(a.type), regionName(a.region), a.registeredYear, a.centralized]),
      }
    }
    case "merchants": {
      const geo = await getGeographicDistribution({ fromYear: fiscalYear, toYear: fiscalYear, region: null, orgType: null, category: null })
      return {
        ...base,
        title: "Registered merchants by region",
        level: "summary",
        columns: ["Region", "Registered suppliers", "Active registration (%)", "Top category"],
        rows: geo.regions.map((r) => [regionName(r.code), r.suppliers, Math.round(r.activeRate * 1000) / 10, r.topCategory]),
      }
    }
    case "beneficial-ownership": {
      const entities = await getBoEntities({ fiscalYear, region: null, source: null, flag: null })
      return {
        ...base,
        title: "Beneficial ownership profiles",
        level: "records",
        columns: ["Supplier", "Form", "Region", "Disclosure verified", "Owners and directors", "Linked companies"],
        rows: entities.map((e) => [
          e.name,
          e.form,
          regionName(e.region),
          e.verified,
          e.owners.length,
          new Set(e.owners.flatMap((o) => o.otherCompanies.map((c) => c.name))).size,
        ]),
      }
    }
    case "green-procurement": {
      const gpp = await getGppSummary({ fiscalYear, region: null, channel: null, category: null })
      return {
        ...base,
        title: "DENR-certified products",
        level: "records",
        columns: ["Product", "Category", "Certification", "Certificate", "Valid until"],
        rows: gpp.denrProducts.map((p) => [p.product, p.category, p.certification, p.certificate, p.validUntil]),
      }
    }
  }
}

export function toCsv(file: DatasetFile) {
  const escape = (v: Cell) => (v === null ? "" : `"${String(v).replace(/"/g, '""')}"`)
  return [file.columns, ...file.rows].map((r) => r.map(escape).join(",")).join("\r\n")
}

export function toJson(file: DatasetFile) {
  return JSON.stringify(
    {
      dataset: file.id,
      title: file.title,
      fiscalYear: file.fiscalYear,
      level: file.level,
      source: "PhilGEPS Open Data (sample data, not official values)",
      records: file.rows.map((r) => Object.fromEntries(file.columns.map((c, i) => [c, r[i]]))),
    },
    null,
    2
  )
}
