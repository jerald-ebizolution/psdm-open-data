import {
  ArrowRight,
  Building2,
  ChevronRight,
  Download,
  FileCode2,
  Gavel,
  Leaf,
  type LucideIcon,
  Network,
  PanelsTopLeft,
  Store,
  Users,
} from "lucide-react"
import type { Metadata } from "next"
import { type ReactNode } from "react"

import { peso } from "@/components/analytics/od"
import { formatAwardDate } from "@/components/ocds/format"
import { container } from "@/components/public/container"
import { getFiscalYears, resolveFiscalYear } from "@/lib/ocds-fiscal-years"
import { getPublicOpenData } from "@/lib/public-open-data"
import { cn } from "@/lib/utils"
import { DatasetTable } from "./_components/dataset-table"
import { RankingCard } from "./_components/ranking-card"

export const metadata: Metadata = {
  title: "Open Data · PhilGEPS",
  description: "See how government buys — from plans and bid notices to awards and contracts — and download the datasets.",
}

const fmt = (n: number) => Math.round(n).toLocaleString("en-US")
const pesoFull = (n: number) => `₱${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

function Kicker({ children }: { children: ReactNode }) {
  return <p className="m-0 mb-1.5 text-xs font-semibold tracking-[0.08em] text-[#9A6514] uppercase">{children}</p>
}

function SectionHead({
  kicker,
  title,
  id,
  sub,
  action,
}: {
  kicker: string
  title: string
  id: string
  sub?: string
  action?: ReactNode
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <Kicker>{kicker}</Kicker>
        <h2 id={id} className="m-0 text-[28px] leading-tight font-bold tracking-[-0.01em] text-[#17233A]">
          {title}
        </h2>
        {sub && <p className="m-0 mt-1.5 text-sm text-[#667085]">{sub}</p>}
      </div>
      {action}
    </div>
  )
}

function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B355B] no-underline hover:underline"
    >
      {children}
      <ChevronRight className="size-4" strokeWidth={1.75} aria-hidden />
    </a>
  )
}

type Area = { label: string; value: string; unit: string; icon: LucideIcon; bg: string; fg: string }

export default async function OpenDataPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const [{ fy }, fiscalYears] = await Promise.all([searchParams, getFiscalYears()])
  const fiscalYear = resolveFiscalYear(fy, fiscalYears)
  const d = await getPublicOpenData(fiscalYear)
  const asOf = formatAwardDate(d.asOf)

  const noticeChange = d.noticesPriorYear ? d.notices / d.noticesPriorYear - 1 : null
  const belowBudget = d.glance.awardedAbc ? 1 - d.totalAwarded / d.glance.awardedAbc : 0
  const modeTotal = d.modes.reduce((a, m) => a + m.awarded, 0)
  const modeMax = Math.max(1, ...d.modes.map((m) => m.awarded))

  const areas: Area[] = [
    { label: "Merchants", value: fmt(d.areas.merchants), unit: "registered suppliers", icon: Users, bg: "#EAF1FE", fg: "#1F4FB8" },
    { label: "Bids and Awards", value: fmt(d.notices), unit: "bid notices published", icon: Gavel, bg: "#FDF2DF", fg: "#8A5A0B" },
    { label: "Government Agencies", value: fmt(d.areas.agencies), unit: "registered agencies", icon: Building2, bg: "#E6F3EC", fg: "#22654A" },
    { label: "eMarketplace", value: peso(d.areas.emarketplace), unit: "in transactions", icon: PanelsTopLeft, bg: "#F0EBFA", fg: "#5B3FA0" },
    { label: "Virtual Store", value: fmt(d.areas.virtualStoreOrders), unit: "delivery orders", icon: Store, bg: "#E3F3F0", fg: "#11695E" },
    { label: "Green Procurement", value: peso(d.areas.greenSpend), unit: "green spend", icon: Leaf, bg: "#E8F3EE", fg: "#2E7D5B" },
    { label: "Beneficial Ownership", value: fmt(d.areas.boProfiled), unit: "suppliers profiled", icon: Network, bg: "#FBE9EE", fg: "#9E0031" },
    { label: "OCDS Data", value: fmt(d.areas.ocdsChecks), unit: "indicators and red flags", icon: FileCode2, bg: "#E9EEF6", fg: "#1B355B" },
  ]

  const glance: { label: string; value: string; note: string; noteColor: string }[] = [
    {
      label: "Bid notices",
      value: fmt(d.notices),
      note:
        noticeChange === null
          ? "Published this year"
          : `${noticeChange >= 0 ? "+" : "−"}${Math.abs(noticeChange * 100).toFixed(1)}% vs last year`,
      noteColor: noticeChange === null ? "#667085" : noticeChange >= 0 ? "#2E7D5B" : "#9E0031",
    },
    { label: "Total approved budget", value: peso(d.glance.totalAbc), note: "Approved budget of all notices", noteColor: "#667085" },
    {
      label: "Total awarded",
      value: peso(d.totalAwarded),
      note: `${(belowBudget * 100).toFixed(1)}% below the budget of awarded lots`,
      noteColor: "#667085",
    },
    {
      label: "Failed biddings",
      value: fmt(d.glance.failed.count),
      note: `${peso(d.glance.failed.value)} in approved budget`,
      noteColor: "#9E0031",
    },
  ]

  return (
    <main id="main">
      {/* Hero */}
      <section aria-labelledby="hero-title" className="relative flex min-h-120 items-center overflow-hidden bg-[#1B355B]">
        <div className={cn(container, "grid grid-cols-[repeat(auto-fit,minmax(min(100%,320px),1fr))] items-center gap-12 py-16")}>
          <div className="max-w-155">
            <p className="m-0 mb-5 inline-flex items-center gap-2 rounded-full border border-white/50 px-3 py-1.25 text-xs font-semibold tracking-[0.06em] text-white">
              <span aria-hidden className="size-1.5 rounded-full bg-[#DE9E36]" />
              PHILGEPS OPEN DATA
            </p>
            <h1 id="hero-title" className="m-0 text-[36px] leading-[1.1] font-bold tracking-[-0.02em] text-white md:text-5xl">
              Procurement data, open to everyone
            </h1>
            <p className="m-0 mt-4 text-lg leading-[1.6] text-white/88">
              See how government buys — from plans and bid notices to awards and contracts. Browse the figures, then
              download the datasets free of charge.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="#datasets"
                className="box-border inline-flex min-h-12 items-center justify-center gap-2 rounded-md border border-white bg-white px-5.5 text-sm font-semibold text-[#1B355B] no-underline hover:bg-[#F3F5F8]"
              >
                <Download className="size-4" strokeWidth={1.75} aria-hidden />
                Browse datasets
              </a>
              <a
                href="#ocds"
                className="box-border inline-flex min-h-12 items-center justify-center gap-2 rounded-md border border-white/60 bg-transparent px-5.5 text-sm font-semibold text-white no-underline hover:bg-white/10"
              >
                About the OCDS data
              </a>
            </div>
          </div>
          <div className="flex justify-end">
            <dl className="m-0 grid w-full max-w-110 gap-px overflow-hidden rounded-[10px] border border-white/22 bg-white/18">
              {[
                ["Total contract value awarded", peso(d.totalAwarded)],
                ["Bid notices published", fmt(d.notices)],
                ["Registered suppliers", fmt(d.registeredSuppliers)],
              ].map(([label, value]) => (
                <div key={label} className="bg-[rgba(16,35,63,0.55)] px-6 py-5">
                  <dt className="text-[13px] text-white/78">{label}</dt>
                  <dd className="m-0 mt-1 text-[36px] leading-[1.15] font-bold text-white tabular-nums">{value}</dd>
                </div>
              ))}
              <div className="bg-[rgba(16,35,63,0.7)] px-6 py-3 text-xs text-white/72">
                FY {fiscalYear} · Data as of {asOf} · Sample figures
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* Explore Open Data */}
      <section aria-labelledby="explore-title" className="bg-[#F3F5F8] py-14">
        <div className={container}>
          <div className="mb-8 text-center">
            <Kicker>Eight areas of public procurement</Kicker>
            <h2 id="explore-title" className="m-0 text-[28px] leading-tight font-bold tracking-[-0.01em] text-[#17233A]">
              Explore Open Data
            </h2>
          </div>
          <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-4 p-0">
            {areas.map((a) => (
              <li
                key={a.label}
                className="box-border flex min-h-49 flex-col items-center gap-2.5 rounded-lg border border-[#D7DCE3] bg-white px-4 py-7 text-center"
              >
                <span
                  aria-hidden
                  className="inline-flex size-11 flex-none items-center justify-center rounded-lg"
                  style={{ background: a.bg, color: a.fg }}
                >
                  <a.icon className="size-5.5" strokeWidth={1.75} />
                </span>
                <span className="block text-base font-semibold text-[#17233A]">{a.label}</span>
                <span className="block text-[26px] leading-[1.1] font-bold text-[#1B355B] tabular-nums">{a.value}</span>
                <span className="-mt-1 block text-[13px] leading-normal text-[#667085]">{a.unit}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Procurement at a glance */}
      <section aria-labelledby="gl-title" className="border-t border-[#D7DCE3] pt-14 pb-16">
        <div className={container}>
          <SectionHead
            kicker={`FY ${fiscalYear} · Bids and awards`}
            title="Procurement at a Glance"
            id="gl-title"
            action={<TextLink href="#datasets">Get bids and awards data</TextLink>}
          />
          <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-5">
            {glance.map((g) => (
              <article key={g.label} className="flex flex-col overflow-hidden rounded-lg border border-[#D7DCE3] bg-white">
                <div className="flex grow flex-col gap-1.5 p-5">
                  <span className="text-[13px] font-semibold text-[#667085]">{g.label}</span>
                  <span className="text-[34px] leading-[1.15] font-bold text-[#17233A] tabular-nums">{g.value}</span>
                  <span className="text-[13px]" style={{ color: g.noteColor }}>
                    {g.note}
                  </span>
                </div>
                <a
                  href="#datasets"
                  className="flex items-center justify-between border-t border-[#E7EAF0] bg-[#F8F9FB] px-5 py-3.5 text-sm font-semibold text-[#1B355B] no-underline hover:bg-[#F0F3F8]"
                >
                  Get the data
                  <ChevronRight className="size-4" strokeWidth={1.75} aria-hidden />
                </a>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Who buys and who wins */}
      <section aria-labelledby="who-title" className="pt-2 pb-16">
        <div className={container}>
          <SectionHead
            kicker="Where the money goes"
            title="Who Buys and Who Wins"
            id="who-title"
            sub="Awarded amounts by procurement mode, and the agencies and suppliers with the largest totals."
          />
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,440px),1fr))] gap-5">
            <article aria-labelledby="mode-h" className="overflow-hidden rounded-lg border border-[#D7DCE3] bg-white">
              <div className="border-b border-[#E7EAF0] px-6 py-5">
                <h3 id="mode-h" className="m-0 text-lg font-semibold text-[#17233A]">
                  Awarded by procurement mode
                </h3>
                <p className="m-0 mt-1 text-[13px] text-[#667085]">
                  {peso(modeTotal)} awarded across {d.modes.length} modes · bid notices and awarded amount
                </p>
              </div>
              <ul className="m-0 list-none py-2">
                {d.modes.map((m) => (
                  <li key={m.name} className="flex flex-col gap-2 px-6 py-3">
                    <span className="flex justify-between gap-3 text-sm">
                      <span className="font-semibold text-[#17233A]">{m.name}</span>
                      <strong className="text-[#17233A] tabular-nums">{peso(m.awarded)}</strong>
                    </span>
                    <span className="-mt-1.5 text-xs text-[#667085] tabular-nums">
                      {fmt(m.notices)} notices · {fmt(m.lotsAwarded)} lots awarded
                    </span>
                    <span className="block h-2 rounded-full bg-[#EEF1F5]">
                      <span className="block h-2 rounded-full bg-[#1B355B]" style={{ width: `${(m.awarded / modeMax) * 100}%` }} />
                    </span>
                  </li>
                ))}
              </ul>
            </article>
            <RankingCard agencies={d.topAgencies} suppliers={d.topSuppliers} fiscalYear={fiscalYear} />
          </div>
        </div>
      </section>

      {/* Latest awards + OCDS */}
      <section id="ocds" aria-labelledby="aw-title" className="scroll-mt-4 bg-[#F3F5F8] pt-14 pb-16">
        <div className={cn(container, "flex flex-wrap items-start gap-5")}>
          <div className="min-w-0 flex-[2_1_560px]">
            <SectionHead kicker="Recently published" title="Latest Notices of Award" id="aw-title" />
            <ol className="m-0 list-none overflow-hidden rounded-lg border border-[#D7DCE3] bg-white p-0">
              {d.latestAwards.map((a) => {
                const date = new Date(`${a.date}T00:00:00Z`)
                return (
                  <li key={a.reference} className="flex items-center gap-5 border-b border-[#E7EAF0] px-6 py-5 last:border-b-0">
                    <span className="flex h-16 w-14 flex-none flex-col items-center justify-center rounded-lg border border-[#D7DCE3]">
                      <span className="text-[11px] font-semibold text-[#667085]">
                        {date.toLocaleString("en-US", { month: "short", timeZone: "UTC" }).toUpperCase()}
                      </span>
                      <span className="text-[22px] leading-[1.1] font-bold text-[#17233A]">{date.getUTCDate()}</span>
                      <span className="text-[11px] text-[#667085]">{date.getUTCFullYear()}</span>
                    </span>
                    <span className="min-w-0 grow">
                      <span className="block text-xs font-semibold text-[#667085] tabular-nums">
                        {a.reference} · {a.mode}
                      </span>
                      <span className="mt-1 block text-[15px] leading-[1.4] font-semibold text-[#17233A]">{a.title}</span>
                      <span className="mt-1 block text-[13px] leading-[1.6] text-[#667085]">
                        {a.agency} · Awarded to {a.awardee}
                      </span>
                    </span>
                    <span className="text-[15px] font-bold whitespace-nowrap text-[#17233A] tabular-nums">
                      {pesoFull(a.amount)}
                    </span>
                  </li>
                )
              })}
            </ol>
          </div>

          <article
            aria-labelledby="oc-h"
            className="flex-[1_1_320px] overflow-hidden rounded-lg border border-[#D7DCE3] bg-white min-[1000px]:mt-20.5"
          >
            <div className="flex flex-col gap-3 p-6">
              <p className="m-0 text-xs font-semibold tracking-[0.08em] text-[#9A6514] uppercase">
                Open Contracting Data Standard
              </p>
              <h3 id="oc-h" className="m-0 text-xl leading-[1.3] font-semibold text-[#17233A]">
                Measuring competition and data quality
              </h3>
              <p className="m-0 text-sm leading-[1.6] text-[#667085]">
                PhilGEPS publishes its awards in the OCDS format and computes indicators on them.
              </p>
              <dl className="m-0 mt-1 grid gap-px overflow-hidden rounded-lg border border-[#E7EAF0] bg-[#E7EAF0]">
                {d.ocds.map((o) => (
                  <div key={o.code} className="flex items-center gap-3.5 bg-white px-4 py-3.5">
                    <span className="inline-flex h-6 flex-none items-center rounded bg-[#E9EEF6] px-2 text-xs font-bold tracking-[0.04em] text-[#1B355B]">
                      {o.code}
                    </span>
                    <dt className="flex-auto text-[13px] leading-[1.4] text-[#344054]">{o.label}</dt>
                    <dd className="m-0 text-lg font-bold text-[#17233A] tabular-nums">{o.value}</dd>
                  </div>
                ))}
              </dl>
              <a
                href="#datasets"
                className="mt-2 box-border inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-md border border-[#1B355B] bg-[#1B355B] px-5 text-sm font-semibold text-white no-underline hover:bg-[#122640]"
              >
                <Download className="size-4" strokeWidth={1.75} aria-hidden />
                Download the data
              </a>
            </div>
          </article>
        </div>
      </section>

      {/* Datasets */}
      <section id="datasets" aria-labelledby="ds-title" className="scroll-mt-4 py-16">
        <div className={container}>
          <SectionHead
            kicker="Catalogue"
            title="Datasets"
            id="ds-title"
            sub="Choose a format, then download. All datasets are free to reuse with attribution."
          />
          <DatasetTable datasets={d.datasets} fiscalYear={fiscalYear} />
          <p className="m-0 mt-4 text-[13px] leading-[1.6] text-[#667085]">
            Use open data carefully: check each dataset’s date, scope and definitions before drawing conclusions. Cite
            PhilGEPS as the source when you reuse the data. Figures on this page are sample values for layout.
          </p>
        </div>
      </section>

      {/* Beneficial ownership */}
      <section aria-labelledby="bo-title" className="bg-[#F3F5F8] py-16">
        <div className={container}>
          <div className="flex flex-wrap overflow-hidden rounded-lg border border-[#D7DCE3] bg-white">
            <div className="box-border flex flex-[3_1_440px] flex-col justify-center gap-3.5 p-8 md:p-12">
              <Kicker>Beneficial Ownership</Kicker>
              <h2 id="bo-title" className="m-0 text-[32px] leading-tight font-bold tracking-[-0.01em] text-[#1B355B]">
                See who owns the companies that sell to government
              </h2>
              <p className="m-0 max-w-140 text-base leading-[1.6] text-[#667085]">
                {fmt(d.areas.boProfiled)} suppliers have an ownership profile. Download the ownership dataset to see
                each supplier’s form, region, disclosure status and linked companies.
              </p>
              <a
                href={`/open-data/datasets/beneficial-ownership?fy=${fiscalYear}&format=csv`}
                download
                className="mt-2.5 box-border inline-flex min-h-12 items-center justify-center gap-2 self-start rounded-md border border-[#1B355B] bg-[#1B355B] px-6 text-sm font-semibold text-white no-underline hover:bg-[#122640]"
              >
                Download ownership data
                <ArrowRight className="size-4.5" strokeWidth={1.75} aria-hidden />
              </a>
            </div>
            <div
              aria-hidden
              className="block max-h-95 min-h-75 w-full flex-[2_1_320px] bg-[linear-gradient(135deg,#1B355B_0%,#4A6898_60%,#DE9E36_140%)]"
            />
          </div>
        </div>
      </section>
    </main>
  )
}
