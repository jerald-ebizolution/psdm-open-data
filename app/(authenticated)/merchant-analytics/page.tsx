import {
  ConicPie,
  KpiCard,
  LegendRow,
  OD,
  Panel,
  StackedColumns,
  StatBox,
  Trend,
} from "@/components/analytics/od"
import { change, pct } from "@/components/analytics/ui"
import { formatAwardDate } from "@/components/ocds/format"
import { isPartialYear } from "@/lib/analytics-mock"
import {
  asOfDate,
  FIRST_YEAR,
  getBlacklistReport,
  getCategoryAnalysis,
  getGeographicDistribution,
  getMembershipStatus,
  getRegistrationTrends,
  getSupplierOverview,
  type MerchantFilter,
  REGISTRATION_YEARS,
} from "@/lib/merchant-analytics-data"
import { getRegions } from "@/lib/ocds-regions"
import { BlacklistTable } from "./_components/blacklist-table"
import { CategoryPanel, ForeignCountriesPanel } from "./_components/expandable-panels"
import { GeoExplorer } from "./_components/geo-explorer"
import { MerchantFilters } from "./_components/merchant-filters"

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>

const fmt = (n: number) => n.toLocaleString("en-US")
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)

export default async function MerchantAnalytics({ searchParams }: { searchParams: SearchParams }) {
  const [params, regions] = await Promise.all([searchParams, getRegions()])

  // ?fy= (default: latest year) and ?region= (default: nationwide).
  const fyParam = Number(first(params.fy))
  const year = REGISTRATION_YEARS.includes(fyParam) ? fyParam : REGISTRATION_YEARS[0]
  const regionParam = first(params.region)
  const region = regions.some((r) => r.code === regionParam) ? regionParam! : null
  const filter: MerchantFilter = { fromYear: year, toYear: year, region, orgType: null, category: null }

  const [overview, trends, geo, membership, blacklist, categories] = await Promise.all([
    getSupplierOverview(filter),
    // The trend chart covers five years up to the selected one, plus the next-year forecast.
    getRegistrationTrends({ ...filter, fromYear: Math.max(FIRST_YEAR, year - 4) }),
    getGeographicDistribution(filter),
    getMembershipStatus(filter),
    getBlacklistReport(filter),
    getCategoryAnalysis(filter),
  ])

  const regionNames = Object.fromEntries(regions.map((r) => [r.code, r.name]))
  const partial = isPartialYear(year)
  const trendFrom = Math.max(FIRST_YEAR, year - 4)

  // Local vs foreign for the selected year (excludes the forecast row).
  const thisYear = trends.years.find((y) => !y.forecast && y.year.startsWith(String(year)))
  const local = thisYear?.local ?? 0
  const foreign = thisYear?.foreign ?? 0
  const newTotal = local + foreign

  const thin = categories.categories.filter((c) => c.suppliers < categories.thinThreshold)
  const membershipTotal = membership.platinum + membership.red + membership.inactive
  const share0 = (n: number) => `${Math.round((n / (membershipTotal || 1)) * 100)}%`

  return (
    <div className="flex flex-col gap-5">

      {/* Page heading, filters and key figures */}
      <section
        aria-labelledby="pg-h"
        className="flex flex-col gap-3.5 rounded-[10px] border border-[#D7DCE3] bg-white px-5 py-4"
      >
        <MerchantFilters
          fiscalYear={year}
          fiscalYears={REGISTRATION_YEARS}
          region={region}
          regions={regions}
        />
        <div className="flex min-w-0 flex-col gap-0.5">
          <h1 id="pg-h" className="m-0 text-[22px] leading-7.5 font-bold text-[#17233A]">
            Merchant Analytics
          </h1>
          <p className="m-0 text-[13px] leading-5 text-[#667085]">
            Registered suppliers, where they are, their membership and categories, and who is blacklisted.
          </p>
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3">
          <KpiCard
            tone="blue"
            label="Registered Suppliers"
            value={fmt(overview.registered)}
            delta={change(overview.registered, overview.registeredAtStart)}
            caption="vs last year"
          />
          <KpiCard
            tone="green"
            label="Active Suppliers"
            value={fmt(overview.active)}
            caption={`${pct(overview.active / (overview.registered || 1))} active rate`}
          />
          <KpiCard
            label="Inactive Suppliers"
            value={fmt(overview.inactive)}
            caption="Registration expired or not renewed"
          />
          <KpiCard
            tone="gold"
            label="Platinum Members"
            value={fmt(overview.platinum)}
            caption={`${pct(overview.platinum / (overview.active || 1))} of active suppliers`}
          />
          <KpiCard
            tone="red"
            label="Blacklisted"
            value={fmt(blacklist.current)}
            caption="Currently disqualified"
            href="#blacklist"
          />
        </div>
      </section>

      {/* Registrations + growth */}
      <div className="flex flex-wrap items-stretch gap-5">
        <Panel
          id="reg-h"
          title="New Registrations by Year"
          subtitle={`Suppliers registered ${trendFrom}–${year}${partial ? ` (${year} year-to-date)` : ""}${
            trends.forecast ? ` and the ${trends.forecast.year} forecast` : ""
          }`}
          className="flex-[999_1_560px]"
          bodyClassName="px-5 pt-6 pb-4"
        >
          <StackedColumns
            ariaLabel={trends.years.map((y) => `${y.year}: ${fmt(y.local + y.foreign)}`).join(", ")}
            series={[
              { label: "Local", color: OD.navy },
              { label: "Foreign", color: OD.gold },
            ]}
            data={trends.years.map((y) => ({ label: y.year, a: y.local, b: y.foreign, forecast: y.forecast }))}
          />
        </Panel>

        <Panel
          id="gr-h"
          title="Registration Growth"
          subtitle={
            trends.forecast ? `Change this year and the outlook for ${trends.forecast.year}` : `Change in ${year} over ${year - 1}`
          }
          className="flex-[1_1_380px]"
          bodyClassName="flex flex-col gap-4 p-5"
        >
          <div className="grid grid-cols-2 gap-3">
            <StatBox
              label={trends.yoy ? `Growth in ${year} vs ${year - 1}` : "Growth"}
              value={trends.yoy ? <Trend value={trends.yoy.rate} className="font-bold" /> : "—"}
              note={partial ? `${year} annualized from year-to-date` : "Full-year registrations"}
            />
            {trends.forecast ? (
              <StatBox
                tone="blue"
                label={`${trends.forecast.year} forecast`}
                value={fmt(trends.forecast.value)}
                note={
                  <>
                    <Trend value={trends.forecast.rate} /> vs this year
                  </>
                }
              />
            ) : (
              <StatBox tone="blue" label={`New registrations ${year}`} value={fmt(newTotal)} note="Local and foreign" />
            )}
          </div>

          <div className="flex flex-col gap-2">
            <h3 className="m-0 text-[15px] font-semibold">Local vs. Foreign</h3>
            <div className="flex items-center gap-4">
              <ConicPie
                size={120}
                width={170}
                height={160}
                ariaLabel={`New registrations in ${year}: local ${fmt(local)} (${pct(local / (newTotal || 1))}), foreign ${fmt(foreign)} (${pct(foreign / (newTotal || 1))})`}
                slices={[
                  { value: local, color: OD.navy },
                  { value: foreign, color: OD.gold },
                ]}
              >
                <span
                  aria-hidden
                  className="absolute top-1/2 left-0 -translate-y-1/2 text-[13px] font-semibold"
                  style={{ color: OD.navy }}
                >
                  {pct(local / (newTotal || 1), 0)}
                </span>
              </ConicPie>
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <LegendRow color={OD.navy} label="Local" value={local} total={newTotal} />
                <LegendRow color={OD.gold} label="Foreign" value={foreign} total={newTotal} />
              </div>
            </div>
          </div>
          <p className="m-0 mt-auto text-xs leading-4.5 text-[#667085]">
            Registrations in {year}
            {partial ? " so far" : ""}.
            {trends.forecast && ` The forecast uses a linear trend of ${year - 4}–${year} registrations.`}
          </p>
        </Panel>
      </div>

      {/* Location */}
      <Panel
        id="loc-h"
        title="Where Suppliers Are Located"
        subtitle="Click an area on the map to drill down from region to province, city or municipality, and barangay."
        // bodyClassName="p-0"
      >
        <GeoExplorer
          key={`${year}-${region ?? "ph"}`}
          regions={geo.regions}
          regionNames={regionNames}
          seed={String(year)}
          initialRegion={region ? geo.regions.find((r) => r.code === region) : undefined}
        />
      </Panel>

      {/* Foreign + membership */}
      <div className="flex flex-wrap items-stretch gap-5">
        <ForeignCountriesPanel countries={geo.foreign} />

        <Panel
          id="mb-h"
          title="Membership Status"
          subtitle={`All ${fmt(membershipTotal)} registered suppliers by membership tier`}
          className="flex-[1_1_460px]"
          bodyClassName="flex flex-col gap-4 p-5"
        >
          <div className="flex grow flex-wrap items-center justify-center gap-5">
            <ConicPie
              size={150}
              width={220}
              height={200}
              labelRadius={98}
              ariaLabel={`Platinum ${fmt(membership.platinum)}, Red ${fmt(membership.red)}, Inactive ${fmt(membership.inactive)}`}
              slices={[
                { value: membership.platinum, color: OD.gold, label: share0(membership.platinum), labelColor: "#8A5A12" },
                { value: membership.red, color: OD.crimson, label: share0(membership.red) },
                { value: membership.inactive, color: OD.grey, label: share0(membership.inactive), labelColor: OD.muted },
              ]}
            />
            <div className="flex max-w-75 min-w-50 flex-1 flex-col gap-2.5">
              <LegendRow color={OD.gold} label="Platinum" value={membership.platinum} total={membershipTotal} />
              <LegendRow color={OD.crimson} label="Red" value={membership.red} total={membershipTotal} />
              <LegendRow color={OD.grey} label="Inactive" value={membership.inactive} total={membershipTotal} />
            </div>
          </div>
          <div className="mt-auto grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1 rounded-lg border border-[#F0D29A] bg-[#FFF6E5] p-3.5">
              <span className="text-xs font-semibold text-[#6B4A00]">Expiring in the next 90 days</span>
              <span className="text-2xl leading-7.5 font-bold tabular-nums">{fmt(membership.expiringNext90)}</span>
            </div>
            <div className="flex flex-col gap-1 rounded-lg border border-[#E4E7EC] bg-[#F2F4F7] p-3.5">
              <span className="text-xs font-semibold text-[#475467]">Expired in the last 90 days</span>
              <span className="text-2xl leading-7.5 font-bold tabular-nums">{fmt(membership.expiredLast90)}</span>
            </div>
          </div>
        </Panel>
      </div>

      {/* Categories */}
      <div className="flex flex-wrap items-stretch gap-5">
        <CategoryPanel categories={categories.categories} />

        <Panel
          id="few-h"
          title="Categories with Few Suppliers"
          subtitle={`Segments with fewer than ${categories.thinThreshold} active suppliers`}
          className="flex-[1_1_320px]"
          bodyClassName="flex grow flex-col gap-3 px-5 pt-4 pb-5"
        >
          {thin.map((c) => (
            <div
              key={c.code}
              className="flex items-center gap-3 rounded-lg border border-[#F0D29A] bg-[#FFF8E6] px-3.5 py-3"
            >
              <span className="min-w-0 flex-1 text-sm leading-5 font-semibold text-[#17233A]">{c.title}</span>
              <span className="flex flex-col items-end">
                <strong className="text-xl leading-6.5 font-bold text-[#8A5A12] tabular-nums">{fmt(c.suppliers)}</strong>
                <span className="text-[11px] text-[#8A5A12]">suppliers</span>
              </span>
            </div>
          ))}
          <p className="m-0 text-xs leading-4.5 text-[#667085]">
            {thin.length
              ? `${thin.length} UNSPSC segment${thin.length > 1 ? "s have" : " has"} fewer than ${categories.thinThreshold} active suppliers for the selected period and region. Agencies buying in ${thin.length > 1 ? "these segments" : "this segment"} may get few bids.`
              : `Every UNSPSC segment has at least ${categories.thinThreshold} active suppliers for the selected period and region.`}
          </p>
        </Panel>
      </div>

      {/* Blacklisted */}
      <section id="blacklist" aria-labelledby="bl-h" className="flex scroll-mt-6 flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="bl-h" className="m-0 text-[17px] leading-6 font-semibold">
            Blacklisted Merchants
          </h2>
          <span className="text-[13px] text-[#667085]">Suppliers blacklisted at any time in {year}</span>
        </div>
        <BlacklistTable key={`${year}-${region ?? "ph"}`} report={blacklist} regionNames={regionNames} />
      </section>

      <p className="m-0 text-xs text-[#667085]">
        Source: PhilGEPS supplier registry · OCDS 1.1 · Data as of {formatAwardDate(asOfDate(year))}
      </p>
    </div>
  )
}
