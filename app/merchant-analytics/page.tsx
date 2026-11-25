import { Award, Ban, Globe2, MapPin, Tags, UserPlus } from "lucide-react"

import { ColumnChart } from "@/components/analytics/charts"
import { SERIES } from "@/components/analytics/palette"
import {
  BarList,
  change,
  Delta,
  KpiGrid,
  KpiTile,
  pct,
  SectionCard,
  SplitBar,
  StackedBar,
} from "@/components/analytics/ui"
import { formatAwardDate, formatCount } from "@/components/ocds/format"
import { Card } from "@/components/ui/card"
import {
  asOfDate,
  getBlacklistReport,
  getCategoryAnalysis,
  getGeographicDistribution,
  getMembershipStatus,
  getRegistrationTrends,
  getSupplierOverview,
  LATEST_YEAR,
  type MerchantFilter,
} from "@/lib/merchant-analytics-data"
import { getRegions } from "@/lib/ocds-regions"
import { BlacklistTable } from "./_components/blacklist-table"
// import { ExportButton } from "./_components/export-button"
import { GeoExplorer } from "./_components/geo-explorer"

// No filters: the page always shows the present year, nationwide, local and foreign combined.
const FILTER: MerchantFilter = { fromYear: LATEST_YEAR, toYear: LATEST_YEAR, region: null, orgType: null, category: null }

export default async function MerchantAnalytics() {
  const filter = FILTER
  const year = filter.toYear
  const regions = await getRegions()
  const [overview, trends, geo, membership, blacklist, categories] = await Promise.all([
    getSupplierOverview(filter),
    // The trend chart covers the last five years (2022–2026) plus the next-year forecast.
    getRegistrationTrends({ ...filter, fromYear: LATEST_YEAR - 4 }),
    getGeographicDistribution(filter),
    getMembershipStatus(filter),
    getBlacklistReport(filter),
    getCategoryAnalysis(filter),
  ])
  console.log(filter, "trendstrends")
  const regionNames = Object.fromEntries(regions.map((r) => [r.code, r.name]))
  // Local vs foreign for the present year (excludes the forecast row).
  const thisYear = trends.years.find((y) => !y.forecast && y.year.startsWith(String(year)))
  const local = thisYear?.local ?? 0
  const foreign = thisYear?.foreign ?? 0
  const foreignTotal = geo.foreign.reduce((a, c) => a + c.suppliers, 0)

  // const exportRows: (string | number)[][] = [
  //   ["Registered suppliers", overview.registered],
  //   ["Active suppliers", overview.active],
  //   ["Inactive suppliers", overview.inactive],
  //   ["Platinum members", overview.platinum],
  //   ["Red members", overview.red],
  //   ["Currently blacklisted", blacklist.current],
  //   ...trends.years.map((y) => [`New registrations ${y.year}`, y.local + y.foreign]),
  //   ...geo.regions.map((r) => [`Suppliers in ${regionNames[r.code] ?? r.code}`, r.suppliers]),
  //   ["Suppliers outside the Philippines", foreignTotal],
  //   ...categories.categories.map((c) => [`Suppliers in UNSPSC ${c.code} ${c.title}`, c.suppliers]),
  // ]

  return (
    <div className="flex flex-col gap-5">
      {/* Header and key figures */}
      <Card className="gap-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-xl font-semibold tracking-tight text-[#313D85]">Merchant Analytics</h1>
            <p className="text-sm text-muted-foreground">
              Registered suppliers, where they are, their membership and categories, and who is blacklisted.
            </p>
          </div>
          {/* <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800">
              Sample data
            </span>
            <span className="rounded-md border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs font-medium text-gray-700">
              FY {year} · year-to-date
            </span>
            <ExportButton filename={`merchant-analytics-${year}.csv`} header={["Measure", "Value"]} rows={exportRows} />
          </div> */}
        </div>

        <KpiGrid columns={5}>
          <KpiTile
            tone="blue"
            label="Registered Suppliers"
            value={formatCount(overview.registered)}
            delta={{ value: change(overview.registered, overview.registeredAtStart), label: `vs ${year - 1}` }}
          />
          <KpiTile
            tone="green"
            label="Active Suppliers"
            value={formatCount(overview.active)}
            caption={`${pct(overview.active / overview.registered)} active rate`}
          />
          <KpiTile
            tone="plain"
            label="Inactive Suppliers"
            value={formatCount(overview.inactive)}
            caption="Registered, not renewed"
          />
          <KpiTile
            tone="violet"
            label="Platinum Members"
            value={formatCount(overview.platinum)}
            caption={`${pct(overview.platinum / overview.active)} of active suppliers`}
          />
          <KpiTile tone="red" label="Blacklisted" value={formatCount(blacklist.current)} caption="Currently disqualified" />
        </KpiGrid>
      </Card>

      {/* 01-B Registration trends */}
      <div className="grid gap-5 lg:grid-cols-5">
        <SectionCard
          className="lg:col-span-3"
          icon={UserPlus}
          title="New Registrations by Year"
          description={`${LATEST_YEAR - 4}–${year} (${year} year-to-date), local and foreign, with the ${year + 1} forecast`}
        >
          <ColumnChart
            data={trends.years}
            xKey="year"
            stacked
            height={300}
            series={[
              { key: "local", label: "Local", color: SERIES.blue },
              { key: "foreign", label: "Foreign", color: SERIES.orange },
            ]}
          />
        </SectionCard>

        <SectionCard className="lg:col-span-2" icon={UserPlus} title="Registration Growth">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-muted/60 px-3 py-2">
              <p className="text-xs text-muted-foreground">
                {trends.yoy ? `${trends.yoy.year} vs ${trends.yoy.year - 1}` : "Year-on-year"}
              </p>
              <p className="text-lg font-semibold tabular-nums">{trends.yoy ? <Delta value={trends.yoy.rate} /> : "—"}</p>
              <p className="text-[11px] text-muted-foreground">Annualized from year-to-date</p>
            </div>
            <div className="rounded-lg bg-blue-50 px-3 py-2">
              <p className="text-xs text-muted-foreground">
                {trends.forecast ? `${trends.forecast.year} forecast` : "Forecast"}
              </p>
              <p className="text-lg font-semibold text-blue-700 tabular-nums">
                {trends.forecast ? formatCount(trends.forecast.value) : "—"}
              </p>
              {trends.forecast && (
                <p className="text-[11px]">
                  <Delta value={trends.forecast.rate} label="vs this year" />
                </p>
              )}
            </div>
          </div>

          <p className="mt-4 mb-1 text-sm font-semibold">Local vs. Foreign · new registrations {year}</p>
          <SplitBar
            donut={{ value: pct(local / (local + foreign || 1), 0), caption: "local" }}
            parts={[
              { label: "Local", value: local, color: SERIES.blue },
              { label: "Foreign", value: foreign, color: SERIES.orange },
            ]}
          />
        </SectionCard>
      </div>

      {/* 01-C Geographic distribution — map, ranking and area details */}
      <SectionCard
        icon={MapPin}
        title="Where Suppliers Are Located"
        description="Click the map or a row to drill down from region to province, city or municipality, and barangay"
        flush
      >
        <GeoExplorer
          regions={geo.regions}
          regionNames={regionNames}
          seed={String(year)}
          outsidePhilippines={foreignTotal}
        />
      </SectionCard>

      {/* 01-E Membership + 01-F Categories */}
      <div className="grid gap-5 lg:grid-cols-2">
        <SectionCard
          icon={Award}
          iconClassName="text-purple-600"
          title="Membership Status"
          description="Active suppliers by membership; inactive = registration not renewed"
        >
          <StackedBar
            parts={[
              { label: "Platinum", value: membership.platinum, color: "#8884D8" },
              { label: "Red", value: membership.red, color: "#e34948" },
              { label: "Inactive", value: membership.inactive, color: "#d1d5db" },
            ]}
          />
          <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
            <span className="font-semibold tabular-nums">{formatCount(membership.expiringNext90)}</span> memberships
            expire in the next 90 days; {formatCount(membership.expiredLast90)} expired in the last 90 days.
          </p>
        </SectionCard>

        <SectionCard
          icon={Tags}
          iconClassName="text-teal-600"
          title="Top Supplier Categories"
          description="By UNSPSC segment; a supplier can register in several"
        >
          <BarList
            label="Suppliers"
            color={SERIES.aqua}
            items={categories.categories.slice(0, 6).map((c) => ({ label: c.title, value: c.suppliers }))}
          />
        </SectionCard>
      </div>

      {/* 01-D Blacklisted merchants */}
      <SectionCard
        icon={Ban}
        iconClassName="text-red-600"
        title="Blacklisted Merchants"
        description={`Suppliers blacklisted at any time in ${year}. Click a row for the full history and beneficial-owner links.`}
        flush
      >
        <BlacklistTable report={blacklist} regionNames={regionNames} />
      </SectionCard>

      {/* Footer */}
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-xs text-gray-500">
        <Globe2 className="size-3.5" aria-hidden />
        Data as of {formatAwardDate(asOfDate(year))} · Sources: Subscriber Registry (DS-OD-07), Blacklisted and
        Suspended Merchants (DS-OD-08), Beneficial Ownership Registry (DS-OD-09) · SAMPLE DATA, not official PhilGEPS or
        PS-DBM values.
      </p>
    </div>
  )
}
