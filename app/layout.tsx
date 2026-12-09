import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PSDBM Open Data Portal",
  description:
    "Explore yearly regional budget allocation data across the Philippines.",
};

/**
 * Root layout: document shell only. The analyst sidebar lives in
 * app/(authenticated)/layout.tsx and the public site header and footer in
 * app/(public)/layout.tsx.
 */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
