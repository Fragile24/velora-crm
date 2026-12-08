"use client";

import {
  Tabs,
  TabsList,
  TabsPanel,
  TabsTab,
  TabsTabIcon,
} from "@ui-sdk/react/tabs";
import { HistoryIcon, LayoutDashboardIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useTenant } from "@/lib/tenant-context";

const TAB_CLASS =
  "-mb-px inline-flex items-center gap-2 border-b-2 border-transparent px-1 pb-3 pt-1 text-sm font-medium text-slate-500 transition-colors hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/30 focus-visible:ring-offset-2 data-selected:border-blue-700 data-selected:text-slate-900";

export function DetailTabs({
  children,
  timeline,
}: {
  children: ReactNode;
  timeline?: ReactNode;
}) {
  const { can } = useTenant();
  const showTimeline = Boolean(timeline) && can("history:read");

  return (
    <Tabs defaultValue="overview" className="flex flex-col gap-5">
      <TabsList
        aria-label="Record views"
        className="no-print relative flex w-fit items-center gap-6 border-b border-slate-200"
      >
        <TabsTab value="overview" className={TAB_CLASS}>
          <TabsTabIcon>
            <LayoutDashboardIcon className="h-4 w-4" aria-hidden="true" />
          </TabsTabIcon>
          <span>Overview</span>
        </TabsTab>
        {showTimeline ? (
          <TabsTab value="timeline" className={TAB_CLASS}>
            <TabsTabIcon>
              <HistoryIcon className="h-4 w-4" aria-hidden="true" />
            </TabsTabIcon>
            <span>Timeline</span>
          </TabsTab>
        ) : null}
      </TabsList>

      <TabsPanel value="overview" keepMounted>
        <div className="flex flex-col gap-7">{children}</div>
      </TabsPanel>

      {showTimeline ? (
        <TabsPanel value="timeline">{timeline}</TabsPanel>
      ) : null}
    </Tabs>
  );
}
