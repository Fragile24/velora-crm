import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import { AppShellFrame } from "@/components/crm/crm-shell";
import { API_BASE_URL } from "@/lib/api-client";
import { TenantProvider } from "@/lib/tenant-context";
import { THEME_INIT_SCRIPT, ThemeProvider } from "@/lib/theme-context";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Velora CRM",
  description:
    "Track leads, contacts, accounts, deals, tasks, and campaigns in one workspace.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-color-scheme="system"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <meta name="color-scheme" content="light dark" />
        {Boolean(API_BASE_URL) ? (
          <>
            <link rel="preconnect" href={API_BASE_URL} />
            <link rel="dns-prefetch" href={API_BASE_URL} />
          </>
        ) : null}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        <ThemeProvider>
          <TenantProvider>
            <Suspense
              fallback={
                <div className="min-h-dvh bg-[var(--surface-canvas)]" />
              }
            >
              <AppShellFrame>{children}</AppShellFrame>
            </Suspense>
          </TenantProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
