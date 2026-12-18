"use client";

import type { ReactNode } from "react";
import { PlanUpgradeNotice } from "@/components/crm/plan-upgrade-notice";
import { useI18n } from "@/lib/i18n/i18n-context";
import { useTenant } from "@/lib/tenant-context";

export function CampaignPlanGate({ children }: { children: ReactNode }) {
  const { hasFeature } = useTenant();
  const { tr } = useI18n();

  if (!hasFeature("campaigns")) {
    return (
      <div className="flex w-full flex-1 flex-col justify-center px-4 py-10 sm:px-6 lg:px-7">
        <PlanUpgradeNotice
          title={tr(
            "Campaigns and lead attribution",
            "Chiến dịch và ghi nhận nguồn khách hàng tiềm năng",
          )}
          description={tr(
            "Plan marketing campaigns, track budgets and expected revenue, and link leads directly to campaigns on the Growth and Scale plans.",
            "Lập kế hoạch chiến dịch tiếp thị, theo dõi ngân sách và doanh thu dự kiến, đồng thời liên kết trực tiếp khách hàng tiềm năng với chiến dịch trên gói Growth và Scale.",
          )}
          requiredPlanName="Growth"
        />
      </div>
    );
  }

  return <>{children}</>;
}
