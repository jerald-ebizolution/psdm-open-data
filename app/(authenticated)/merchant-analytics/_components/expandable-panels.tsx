"use client"

import { useState } from "react"

import { HBarChart, linkButtonClass, Panel } from "@/components/analytics/od"
import { type CategoryRow, type ForeignCountry } from "@/lib/merchant-analytics-data"

const TOP_COUNTRIES = 8
const TOP_SEGMENTS = 8

export function ForeignCountriesPanel({ countries }: { countries: ForeignCountry[] }) {
  const [all, setAll] = useState(false)
  const rows = all ? countries : countries.slice(0, TOP_COUNTRIES)
  const th = "px-4 py-3 text-xs font-semibold text-[#475467] border-b border-[#E7EAF0]"
  const td = "px-4 py-2.5 border-b border-[#F0F2F5]"
  return (
    <Panel
      id="fx-h"
      title="Foreign Suppliers by Country"
      subtitle="Including embassies and international organizations"
      className="flex-[1_1_460px]"
      bodyClassName="p-0"
      action={
        countries.length > TOP_COUNTRIES && (
          <button type="button" className={linkButtonClass} onClick={() => setAll(!all)} aria-expanded={all}>
            {all ? `Show top ${TOP_COUNTRIES}` : "View all countries"}
          </button>
        )
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-90 border-collapse text-sm">
          <thead>
            <tr className="text-left">
              <th scope="col" className={`${th} pl-5`}>
                Country
              </th>
              <th scope="col" className={`${th} text-right`}>
                Suppliers
              </th>
              <th scope="col" className={`${th} pr-5 text-right`}>
                Embassies / Int&apos;l Orgs
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.country} className="hover:bg-[#F8F9FB]">
                <td className={`${td} pl-5 font-medium`}>{c.country}</td>
                <td className={`${td} text-right`}>
                  <strong className="tabular-nums">{c.suppliers.toLocaleString("en-US")}</strong>
                </td>
                <td className={`${td} pr-5 text-right text-[#475467] tabular-nums`}>{c.embassies || "—"}</td>
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td colSpan={3} className="px-5 py-8 text-center text-[#667085]">
                  No foreign suppliers for the selected filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Panel>
  )
}

export function CategoryPanel({ categories }: { categories: CategoryRow[] }) {
  const [all, setAll] = useState(false)
  const rows = all ? categories : categories.slice(0, TOP_SEGMENTS)
  return (
    <Panel
      id="cat-h"
      title="Suppliers by Category"
      subtitle="Top UNSPSC segments · a supplier can belong to more than one"
      className="flex-[999_1_560px]"
      bodyClassName="px-6 pt-5 pb-4"
      action={
        categories.length > TOP_SEGMENTS && (
          <button type="button" className={linkButtonClass} onClick={() => setAll(!all)} aria-expanded={all}>
            {all ? `Show top ${TOP_SEGMENTS}` : "View all segments"}
          </button>
        )
      }
    >
      <HBarChart
        rows={rows.map((c) => ({ label: c.title, value: c.suppliers }))}
        barHeight={20}
        labelColumn="minmax(140px, 190px)"
      />
    </Panel>
  )
}
