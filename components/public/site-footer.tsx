import Image from "next/image"
import Link from "next/link"

import { container } from "./container"

type FooterLink = { label: string; href?: string }

const COLUMNS: { heading: string; links: FooterLink[] }[] = [
  {
    heading: "SERVICES",
    links: [
      { label: "Procurement Opportunities" },
      { label: "Awarded Contracts" },
      { label: "Merchant Registry" },
      { label: "Agency Portal" },
      { label: "Open Data", href: "/open-data" },
    ],
  },
  {
    heading: "INFORMATION",
    links: [
      { label: "About PhilGEPS", href: "/about" },
      { label: "Announcements", href: "/announcements" },
      { label: "Government Agency Links" },
      { label: "Help Center" },
      { label: "Contact Us" },
    ],
  },
  {
    heading: "LEGAL",
    links: [
      { label: "Terms & Conditions" },
      { label: "Privacy Policy" },
      { label: "Disclaimer Notice" },
      { label: "RA 12009 (NGPA)" },
    ],
  },
]

export function SiteFooter() {
  return (
    <footer className="bg-[#1B355B] text-white">
      <div className={`${container} pt-14 pb-8`}>
        <div className="flex flex-wrap gap-10">
          <div className="max-w-105 flex-[2_1_320px]">
            <div className="mb-5 flex items-center gap-2.5">
              <Image src="/philgeps-logo.png" alt="" width={64} height={36} className="h-9 w-auto" />
              <span className="flex flex-col leading-[1.15]">
                <span className="text-[17px] font-bold">PhilGEPS</span>
                <span className="text-[10px] font-semibold tracking-[0.12em] text-[#DE9E36]">PROCUREMENT SERVICE</span>
              </span>
            </div>
            <p className="m-0 text-sm leading-[1.6] text-white/80">
              The Philippine Government Electronic Procurement System — the centralized portal for transparent,
              efficient, and accountable public procurement.
            </p>
          </div>
          {COLUMNS.map((col) => (
            <div key={col.heading} className="flex-[1_1_160px]">
              <p className="m-0 mb-4 text-[15px] font-bold tracking-[0.06em] text-[#DE9E36]">{col.heading}</p>
              <ul className="m-0 list-none p-0">
                {col.links.map((l) => (
                  <li key={l.label} className="py-1.5 text-sm text-white/85">
                    {l.href ? (
                      <Link href={l.href} className="text-white/85 no-underline hover:text-white hover:underline">
                        {l.label}
                      </Link>
                    ) : (
                      l.label
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-12 border-t border-white/20 pt-6">
          <p className="m-0 text-[13px] text-white/75">© 2026 Procurement Service – PhilGEPS. All rights reserved.</p>
        </div>
      </div>
    </footer>
  )
}
