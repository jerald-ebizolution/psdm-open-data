import { AppHeader } from "@/components/layout/app-header";
import { AppSidebar } from "@/components/ui/app-sidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

/** Analyst pages: sidebar, top header and the scrolling content area. */
export default function AuthenticatedLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="h-svh min-w-0 overflow-hidden bg-[#F3F5F8]">
        <AppHeader />
        <div className="min-h-0 flex-1 overflow-y-auto bg-[#F3F5F8] px-4 pt-5 pb-8 text-[#17233A] md:px-6 md:pt-6 md:pb-12">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
