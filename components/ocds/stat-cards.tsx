import { Suspense } from "react"

import { KpiCard, peso } from "@/components/analytics/od"
import { Skeleton } from "@/components/ui/skeleton"
import {
  getBidNoticesPublished,
  getSuppliersAwarded,
  getTendersWithRedFlags,
  getTotalContract,
} from "@/lib/ocds-statistics"

const fullPeso = new Intl.NumberFormat("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const count = (n: number) => n.toLocaleString("en-US")

type Tone = "blue" | "plain" | "green" | "red"

function StatCardSkeleton() {
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-[#D7DCE3] px-3.5 py-2.5">
      <Skeleton className="h-3 w-28" />
      <Skeleton className="h-6 w-20" />
      <Skeleton className="h-3 w-40" />
    </div>
  )
}

const unavailable = (label: string, tone: Tone) => (
  <KpiCard tone={tone} label={label} value="—" caption="Not available for this fiscal year" />
)

// ---------------------------------------------------------------------------
// One async card per endpoint
// ---------------------------------------------------------------------------

async function TotalContractCard({ fiscalYear }: { fiscalYear: number }) {
  const label = "Total Contract Value"
  const data = await getTotalContract(fiscalYear)
  if (!data) return unavailable(label, "blue")
  return (
    <KpiCard
      tone="blue"
      label={label}
      value={peso(data.amount)}
      caption={`₱${fullPeso.format(data.amount)} across all awards`}
    />
  )
}

async function SuppliersAwardedCard({ fiscalYear }: { fiscalYear: number }) {
  const label = "Suppliers Awarded"
  const data = await getSuppliersAwarded(fiscalYear)
  if (!data) return unavailable(label, "plain")
  return <KpiCard label={label} value={count(data.count)} caption="Distinct awardee organizations" />
}

async function BidNoticesPublishedCard({ fiscalYear }: { fiscalYear: number }) {
  const label = "Bid Notices Published"
  const data = await getBidNoticesPublished(fiscalYear)
  if (!data) return unavailable(label, "green")
  return <KpiCard tone="green" label={label} value={count(data.count)} caption="All procurement modes" />
}

async function TendersWithRedFlagsCard({ fiscalYear }: { fiscalYear: number }) {
  const label = "Tenders with Red Flags"
  const data = await getTendersWithRedFlags(fiscalYear)
  if (!data) return unavailable(label, "red")
  return (
    <KpiCard
      tone="red"
      label={label}
      value={count(data.count)}
      caption={`Across ${data.checkCount} OCDS red-flag checks`}
    />
  )
}

const CARDS = [TotalContractCard, SuppliersAwardedCard, BidNoticesPublishedCard, TendersWithRedFlagsCard]

/**
 * Sample-data notice and the "OCDS Indicators" heading card with four key
 * figures. Each figure has its own Suspense boundary, so the four endpoints
 * are requested in parallel and each appears as soon as its API responds.
 */
export function OcdsStatCards({ fiscalYear }: { fiscalYear: number }) {
  return (
    <>
      <section
        aria-labelledby="pg-h"
        className="flex flex-col gap-3.5 rounded-[10px] border border-[#D7DCE3] bg-white px-5 py-4"
      >
        <div className="flex min-w-0 flex-col gap-0.5">
          <h1 id="pg-h" className="m-0 text-[22px] leading-7.5 font-bold text-[#17233A]">
            OCDS Indicators
          </h1>
          <p className="m-0 text-[13px] leading-5 text-[#667085]">
            Open Contracting Data Standard priority indicators on competition, concentration and data quality. Select an
            indicator under Indicators in the sidebar to see its detail.
          </p>
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3">
          {CARDS.map((StatCardComponent, i) => (
            <Suspense key={`${i}-${fiscalYear}`} fallback={<StatCardSkeleton />}>
              <StatCardComponent fiscalYear={fiscalYear} />
            </Suspense>
          ))}
        </div>
      </section>
    </>
  )
}
