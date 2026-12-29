'use client'

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"
import { SIDEBAR_DATA } from "@/lib/side-bar-menus"
import { cn } from "@/lib/utils"
import { ChevronRight, ChevronsLeft } from "lucide-react"
import { usePathname } from 'next/navigation'
import Image from "next/image"
import Link from 'next/link'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible"

// Menu item styles (PhilGEPS Open Data design): 40px rows, 14px text, 20px icons.
const ITEM =
  "h-10 gap-2.5 rounded-md px-2.5 text-sm font-medium text-[#344054] hover:bg-[#F2F5F9] hover:text-[#344054] active:bg-[#F2F5F9] [&_svg]:size-5 [&_svg]:stroke-[1.8] group-data-[collapsible=icon]:size-10! group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:gap-0 group-data-[collapsible=icon]:p-0! group-data-[collapsible=icon]:[&>span]:hidden"
const ITEM_ACTIVE = "bg-[#E9EEF6] font-semibold text-[#1B355B] hover:bg-[#E9EEF6] hover:text-[#1B355B]"
const SUB_ITEM = "h-9 rounded-md text-[13px] font-medium text-[#344054] hover:bg-[#F2F5F9] hover:text-[#344054] [&>svg]:size-4"
const SUB_ACTIVE = "bg-[#E9EEF6] font-semibold text-[#1B355B] hover:bg-[#E9EEF6] hover:text-[#1B355B]"

export function AppSidebar() {
  const pathName = usePathname()
  const { isMobile, setOpenMobile, state, toggleSidebar } = useSidebar()
  const collapsed = state === "collapsed" && !isMobile

  const isPathActive = (url: string) => Boolean(url) && pathName === url

  return (
    <TooltipProvider delayDuration={0}>
      <Sidebar collapsible="icon">
        {/* Collapse / expand toggle on the sidebar edge (desktop only) */}
        <button
          type="button"
          onClick={toggleSidebar}
          aria-expanded={!collapsed}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="absolute top-5.5 -right-3.5 z-30 hidden size-7 cursor-pointer items-center justify-center rounded-full border border-[#D7DCE3] bg-white p-0 text-[#475467] shadow-[0_1px_3px_rgba(15,23,42,0.12)] hover:border-[#1B355B] hover:bg-[#F5F8FC] hover:text-[#1B355B] md:flex"
        >
          <ChevronsLeft className={cn("size-4 transition-transform duration-200", collapsed && "rotate-180")} aria-hidden />
        </button>

        <SidebarHeader className="px-3 pt-4 pb-0">
          <Link
            href="/merchant-analytics"
            className="mb-1 flex items-center gap-2.5 border-b border-[#E7EAF0] px-2 pb-4 no-underline group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
          >
            <Image
              src="/philgeps-logo.png"
              alt="PhilGEPS"
              width={40}
              height={40}
              className="h-auto w-10 flex-none group-data-[collapsible=icon]:w-9"
            />
            <span className="flex flex-col group-data-[collapsible=icon]:hidden">
              <span className="text-[17px] leading-5 font-bold text-[#1B355B]">PhilGEPS</span>
              <span className="text-[10px] leading-3.5 font-semibold tracking-[0.08em] text-[#8A6418]">
                PSDBM OPEN DATA
              </span>
            </span>
          </Link>
        </SidebarHeader>

        <SidebarContent
          // On mobile the sidebar is a drawer: close it once a page link is tapped.
          onClickCapture={(e) => {
            if (isMobile && (e.target as HTMLElement).closest("a[href]")) setOpenMobile(false)
          }}
        >
          {SIDEBAR_DATA.navMain.admin.map((group) => (
            <SidebarGroup key={group.id} className="px-3 pt-2 pb-6 group-data-[collapsible=icon]:px-4">
              <nav aria-label="Main menu">
                <SidebarMenu className="gap-0.5">
                  {group.items.map((item) => {
                    const ItemIcon = item.icon

                    if (item.subItems?.length) {
                      const groupActive = item.subItems.some(
                        (sub) => isPathActive(sub.url) || sub.subItems?.some((s) => isPathActive(s.url))
                      )
                      return (
                        <SidebarMenuItem key={item.title}>
                          <Collapsible defaultOpen={groupActive} className="group/collapsible">
                            <CollapsibleTrigger asChild>
                              <SidebarMenuButton tooltip={item.title} className={cn(ITEM, groupActive && ITEM_ACTIVE)}>
                                <ItemIcon />
                                <span>{item.title}</span>
                                <ChevronRight className="ml-auto size-4! transition-transform duration-200 group-data-[collapsible=icon]:hidden group-data-[state=open]/collapsible:rotate-90" />
                              </SidebarMenuButton>
                            </CollapsibleTrigger>
                            <CollapsibleContent>
                              <SidebarMenuSub>
                                {item.subItems.map((subItem) => {
                                  const SubItemIcon = subItem.icon
                                  const subActive = subItem.subItems?.some((s) => isPathActive(s.url))
                                  return (
                                    <SidebarMenuSubItem className="mt-1" key={subItem.title}>
                                      <Collapsible defaultOpen={subActive} className="group/sub">
                                        <CollapsibleTrigger asChild>
                                          <SidebarMenuSubButton className={cn(SUB_ITEM, subActive && SUB_ACTIVE)}>
                                            <SubItemIcon className="shrink-0" />
                                            <span>{subItem.title}</span>
                                            <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/sub:rotate-90" />
                                          </SidebarMenuSubButton>
                                        </CollapsibleTrigger>
                                        <CollapsibleContent>
                                          <SidebarMenuSub>
                                            {subItem.subItems?.map((leaf) => {
                                              const LeafIcon = leaf.icon
                                              return (
                                                <SidebarMenuSubItem className="mt-1" key={leaf.title}>
                                                  <SidebarMenuSubButton
                                                    asChild
                                                    className={cn(SUB_ITEM, isPathActive(leaf.url) && SUB_ACTIVE)}
                                                  >
                                                    <Link
                                                      href={leaf.url || ""}
                                                      aria-current={isPathActive(leaf.url) ? "page" : undefined}
                                                    >
                                                      <LeafIcon className="shrink-0" />
                                                      <span>{leaf.title}</span>
                                                    </Link>
                                                  </SidebarMenuSubButton>
                                                </SidebarMenuSubItem>
                                              )
                                            })}
                                          </SidebarMenuSub>
                                        </CollapsibleContent>
                                      </Collapsible>
                                    </SidebarMenuSubItem>
                                  )
                                })}
                              </SidebarMenuSub>
                            </CollapsibleContent>
                          </Collapsible>
                        </SidebarMenuItem>
                      )
                    }

                    if (!item.url) return null
                    const active = isPathActive(item.url)
                    return (
                      <SidebarMenuItem key={item.title}>
                        <SidebarMenuButton asChild tooltip={item.title} className={cn(ITEM, active && ITEM_ACTIVE)}>
                          <Link href={item.url} aria-current={active ? "page" : undefined}>
                            <ItemIcon />
                            <span>{item.title}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    )
                  })}
                </SidebarMenu>
              </nav>
            </SidebarGroup>
          ))}
        </SidebarContent>
      </Sidebar>
    </TooltipProvider>
  )
}
