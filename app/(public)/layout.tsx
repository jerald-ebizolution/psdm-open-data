import { SiteFooter } from "@/components/public/site-footer"
import { SiteHeader } from "@/components/public/site-header"

/** Public PhilGEPS portal pages: site header and footer, no analyst sidebar. */
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col bg-white text-[#17233A] antialiased">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <SiteHeader />
      <div className="grow">{children}</div>
      <SiteFooter />
    </div>
  )
}
