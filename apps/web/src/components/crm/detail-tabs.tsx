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
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";

export function DetailTabs({
  children,
  timeline,
}: {
  children: ReactNode;
  timeline?: ReactNode;
}) {
  const { can } = useTenant();
  const { t, tr } = useI18n();
  const showTimeline = Boolean(timeline) && can("history:read");

  if (!showTimeline) {
    return <div className="flex flex-col gap-7">{children}</div>;
  }

  return (
    <Tabs defaultValue="overview" className="flex flex-col gap-5">
      <div className="no-print flex items-center justify-between gap-4">
        <TabsList
          aria-label={tr("Record views", "Chế độ xem bản ghi")}
          className="detail-tabs-list"
        >
          <TabsTab value="overview" className="detail-tab">
            <TabsTabIcon>
              <LayoutDashboardIcon className="h-4 w-4" aria-hidden="true" />
            </TabsTabIcon>
            <span>{t("timeline.overviewTab")}</span>
          </TabsTab>
          <TabsTab value="timeline" className="detail-tab">
            <TabsTabIcon>
              <HistoryIcon className="h-4 w-4" aria-hidden="true" />
            </TabsTabIcon>
            <span>{t("timeline.tab")}</span>
          </TabsTab>
        </TabsList>
      </div>

      <TabsPanel value="overview" keepMounted className="detail-tab-panel">
        <div className="flex flex-col gap-7">{children}</div>
      </TabsPanel>

      <TabsPanel value="timeline" className="detail-tab-panel">
        <div>{timeline}</div>
      </TabsPanel>
    </Tabs>
  );
}
