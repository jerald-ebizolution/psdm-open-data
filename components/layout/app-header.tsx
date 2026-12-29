"use client"

import { Bell, ChevronDown, Menu, Search } from "lucide-react"
import { usePathname } from "next/navigation"

import { useSidebar } from "@/components/ui/sidebar"
import { SIDEBAR_DATA } from "@/lib/side-bar-menus"

type Node = { title: string; url?: string; subItems?: Node[] }

/** Titles from the menu root down to the item whose url matches the path. */
function trail(items: Node[], path: string): string[] {
  for (const item of items) {
    if (item.url && (path === item.url || path.startsWith(`${item.url}/`))) {
      const deeper = item.subItems ? trail(item.subItems, path) : []
      return [item.title, ...deeper]
    }
    if (item.subItems) {
      const deeper = trail(item.subItems, path)
      if (deeper.length) return [item.title, ...deeper]
    }
  }
  return []
}

export function AppHeader() {
  const pathname = usePathname()
  const { toggleSidebar } = useSidebar()
  const crumbs = trail(SIDEBAR_DATA.navMain.admin.flatMap((g) => g.items), pathname)

  return (
    <header className="box-border flex min-h-16 shrink-0 items-center gap-3 border-b border-[#E7EAF0] bg-white px-4 py-2.5 md:min-h-20 md:gap-4 md:px-6 md:py-3">
      <button
        type="button"
        aria-label="Open menu"
        onClick={toggleSidebar}
        className="inline-flex size-11 flex-none cursor-pointer items-center justify-center rounded-lg border border-[#D7DCE3] bg-white text-[#1B355B] md:hidden"
      >
        <Menu className="size-5" aria-hidden />
      </button>

      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-xl leading-7 font-semibold text-[#17233A] md:text-[22px] md:leading-7.5">Open Data</span>
        {crumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="truncate text-[13px] leading-4.5 text-[#667085]">
            {crumbs.join(" · ")}
          </nav>
        )}
      </div>

      <div className="ml-auto flex items-center gap-4">
        {/* Not wired to a search backend yet. */}
        <label className="box-border hidden h-10 w-72 max-w-full items-center gap-2 rounded-md border border-[#D7DCE3] bg-white px-3 text-[#667085] lg:flex">
          <Search className="size-4.5 flex-none" aria-hidden />
          <input
            type="search"
            aria-label="Search"
            placeholder="Search supplier, agency or UNSPSC"
            className="min-w-0 flex-auto border-0 bg-transparent text-sm text-[#17233A] outline-none"
          />
        </label>
        <button
          type="button"
          aria-label="Notifications"
          className="inline-flex size-10 flex-none cursor-pointer items-center justify-center rounded-lg border border-[#D7DCE3] bg-white text-[#1B355B] hover:bg-[#F5F8FC]"
        >
          <Bell className="size-5" aria-hidden />
        </button>
        <button
          type="button"
          aria-label="Account menu"
          className="flex cursor-pointer items-center gap-3 border-0 bg-transparent p-0 text-left text-[#17233A]"
        >
          <span
            aria-hidden
            className="flex size-10 flex-none items-center justify-center rounded-full bg-[#EEF1F5] text-sm font-semibold text-[#344054]"
          >
            DA
          </span>
          <span className="hidden flex-col gap-0.5 sm:flex">
            <span className="text-sm font-semibold">Data Analyst</span>
            <span className="text-xs text-[#667085]">PS-DBM · Open Data</span>
          </span>
          <ChevronDown className="hidden size-4.5 text-[#475467] sm:block" aria-hidden />
        </button>
      </div>
    </header>
  )
}
