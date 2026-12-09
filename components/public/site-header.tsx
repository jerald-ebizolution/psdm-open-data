"use client"

import { ChevronDown } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useRef, useState } from "react"

import { cn } from "@/lib/utils"
import { container } from "./container"

const NAV = [
  { label: "Home", href: "/home" },
  { label: "About", href: "/about" },
  { label: "Services", href: null },
  { label: "Announcements", href: "/announcements" },
  { label: "Open Data", href: "/open-data" },
] as const

/** Services menu: headings with their entries (the first group is set larger). */
const SERVICES: { heading: string; items: string[] }[] = [
  { heading: "Explore Services", items: ["eBidding Facility", "Virtual Store", "eMarketplace", "ePayment", "All services"] },
  {
    heading: "For Procuring Entities",
    items: ["Agency registration", "Post a bid notice", "Order from the Virtual Store", "Common-use Supplies and Equipment", "PS Product Catalogue"],
  },
  {
    heading: "For Merchants",
    items: ["Merchant Registry", "Find bid opportunities", "Submit bids electronically", "Notices of award", "Beneficial ownership"],
  },
  { heading: "Support", items: ["Help Center", "User guides", "Contact us", "System status"] },
]

const navItem =
  "inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-md border-0 bg-transparent px-2.5 text-[13px] font-medium tracking-[0.08em] text-[#17233A] uppercase no-underline hover:bg-[#F3F5F8]"

export function SiteHeader() {
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)
  const ref = useRef<HTMLElement>(null)

  // Close the Services menu on Escape or a click outside the header.
  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false)
    const onClick = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setMenuOpen(false)
    document.addEventListener("keydown", onKey)
    document.addEventListener("mousedown", onClick)
    return () => {
      document.removeEventListener("keydown", onKey)
      document.removeEventListener("mousedown", onClick)
    }
  }, [menuOpen])

  return (
    <header ref={ref} className="relative z-30 border-b border-[#E7EAF0] bg-white">
      <div className={cn(container, "flex min-h-18 flex-wrap items-center gap-x-7 gap-y-2 py-2")}>
        <Link href="/open-data" aria-label="PhilGEPS home" className="flex items-center gap-2.5 no-underline">
          <Image src="/philgeps-logo.png" alt="" width={64} height={36} className="h-9 w-auto" />
          <span className="flex flex-col leading-[1.15]">
            <span className="text-[17px] font-bold text-[#1B355B]">PhilGEPS</span>
            <span className="text-[10px] font-semibold tracking-[0.12em] text-[#9A6514]">PROCUREMENT SERVICE</span>
          </span>
        </Link>

        <nav aria-label="Primary" className="flex grow flex-wrap items-center gap-0.5">
          {NAV.map((n) => {
            if (n.href === null)
              return (
                <button
                  key={n.label}
                  type="button"
                  aria-expanded={menuOpen}
                  aria-controls="services-menu"
                  onClick={() => setMenuOpen(!menuOpen)}
                  className={cn(navItem, menuOpen && "bg-[#F3F5F8]")}
                >
                  {n.label}
                  <ChevronDown
                    className={cn("size-4 flex-none transition-transform", menuOpen && "rotate-180")}
                    strokeWidth={1.75}
                    aria-hidden
                  />
                </button>
              )
            const on = pathname === n.href
            return (
              <Link
                key={n.label}
                href={n.href}
                aria-current={on ? "page" : undefined}
                className={cn(navItem, on && "bg-[#E9EEF6] font-semibold text-[#1B355B] hover:bg-[#E9EEF6]")}
              >
                {n.label}
              </Link>
            )
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/merchant-analytics"
            className="box-border inline-flex min-h-10 items-center justify-center rounded-md border border-[#D7DCE3] bg-white px-4 text-sm font-semibold text-[#1B355B] no-underline hover:bg-[#F5F8FC]"
          >
            Log In
          </Link>
        </div>
      </div>

      {menuOpen && (
        <div
          id="services-menu"
          className="absolute inset-x-0 top-full border-b border-[#D7DCE3] bg-white shadow-[0_12px_24px_rgba(15,23,42,0.08)]"
        >
          <div className={cn(container, "grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-8 pt-8 pb-10")}>
            {SERVICES.map((g, i) => (
              <div key={g.heading}>
                <p className="m-0 mb-2.5 text-xs font-medium text-[#667085]">{g.heading}</p>
                <ul className="m-0 list-none p-0">
                  {g.items.map((item) => (
                    <li
                      key={item}
                      className={
                        i === 0
                          ? "py-1.25 text-xl font-semibold tracking-[-0.01em] text-[#17233A]"
                          : "py-1.5 text-sm text-[#17233A]"
                      }
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </header>
  )
}
