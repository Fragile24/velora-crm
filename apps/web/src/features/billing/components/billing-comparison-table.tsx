"use client";

import type { CSSProperties } from "react";
import { CheckIcon, MinusIcon } from "lucide-react";
import { useI18n } from "@/lib/i18n/i18n-context";
import { formatBillingAmount, formatStorageBytes } from "../billing.format";
import type {
  BillingInterval,
  BillingPlan,
  BillingPlanId,
  BillingPriceCurrency,
} from "../billing.types";

interface BillingComparisonTableProps {
  plans: BillingPlan[];
  currentPlan: BillingPlanId;
  interval: BillingInterval;
  currency: BillingPriceCurrency;
  locale?: string;
}

type CellValue = boolean | string;
type TranslateFn = (en: string, vi: string) => string;

interface ComparisonRow {
  id: string;
  label: string;
  values: (plan: BillingPlan) => CellValue;
}

function renderCell(value: CellValue, tr: TranslateFn) {
  if (typeof value === "boolean") {
    return value ? (
      <span className="inline-flex items-center gap-1.5 text-[var(--text-primary)]">
        <CheckIcon
          className="h-4 w-4 text-[var(--accent-text)]"
          aria-hidden="true"
        />
        <span className="sr-only">{tr("Included", "Có bao gồm")}</span>
      </span>
    ) : (
      <span className="inline-flex items-center text-[var(--text-placeholder)]">
        <MinusIcon className="h-4 w-4" aria-hidden="true" />
        <span className="sr-only">{tr("Not included", "Không bao gồm")}</span>
      </span>
    );
  }
  return <span className="tabular-nums">{value}</span>;
}

export function BillingComparisonTable({
  plans,
  currentPlan,
  interval,
  currency,
  locale,
}: BillingComparisonTableProps) {
  const { tr, locale: ctxLocale } = useI18n();
  const activeLocale = locale ?? ctxLocale;
  const numLocale = activeLocale === "vi" ? "vi-VN" : "en-US";
  const unlimited = tr("Unlimited", "Không giới hạn");

  const rows: ComparisonRow[] = [
    {
      id: "price",
      label:
        interval === "YEARLY"
          ? tr(
              "Yearly workspace price",
              "Giá theo năm (mỗi không gian làm việc)",
            )
          : tr(
              "Monthly workspace price",
              "Giá theo tháng (mỗi không gian làm việc)",
            ),
      values: (plan) =>
        plan.id === "FREE"
          ? formatBillingAmount(0, currency, activeLocale)
          : `${formatBillingAmount(plan.prices[currency][interval], currency, activeLocale)} / ${
              interval === "YEARLY"
                ? tr("yr", "năm")
                : tr("mo", "tháng")
            }`,
    },
    {
      id: "members",
      label: tr("Team members", "Thành viên trong nhóm"),
      values: (plan) =>
        plan.limits.maxMembers === null
          ? unlimited
          : tr(
              `Up to ${plan.limits.maxMembers}`,
              `Tối đa ${plan.limits.maxMembers}`,
            ),
    },
    {
      id: "records",
      label: tr("CRM records", "Bản ghi CRM"),
      values: (plan) =>
        plan.limits.maxRecords === null
          ? unlimited
          : tr(
              `Up to ${plan.limits.maxRecords.toLocaleString(numLocale)}`,
              `Tối đa ${plan.limits.maxRecords.toLocaleString(numLocale)}`,
            ),
    },
    {
      id: "storage",
      label: tr("Document storage", "Dung lượng lưu trữ tài liệu"),
      values: (plan) =>
        plan.limits.maxStorageBytes === null
          ? unlimited
          : formatStorageBytes(plan.limits.maxStorageBytes),
    },
    {
      id: "core",
      label: tr(
        "Leads, contacts, accounts, deals, activities, notes",
        "Khách hàng tiềm năng, liên hệ, tổ chức, cơ hội, hoạt động, ghi chú",
      ),
      values: () => true,
    },
    {
      id: "built-in-analytics",
      label: tr(
        "Built-in analytics dashboards",
        "Bảng điều khiển phân tích mặc định",
      ),
      values: () => true,
    },
    {
      id: "campaigns",
      label: tr(
        "Campaigns and lead attribution",
        "Chiến dịch và gắn nguồn khách hàng tiềm năng",
      ),
      values: (plan) => plan.entitlements.campaigns,
    },
    {
      id: "bulk-actions",
      label: tr("Bulk updates and mass delete", "Cập nhật và xóa hàng loạt"),
      values: (plan) => plan.entitlements.bulkActions,
    },
    {
      id: "mass-email",
      label: tr("Mass email outreach", "Gửi email hàng loạt"),
      values: (plan) => plan.entitlements.massEmail,
    },
    {
      id: "export",
      label: tr("CSV and JSON data export", "Xuất dữ liệu CSV và JSON"),
      values: (plan) => plan.entitlements.dataExport,
    },
    {
      id: "custom-dashboards",
      label: tr(
        "Custom analytics dashboards",
        "Bảng điều khiển phân tích tùy chỉnh",
      ),
      values: (plan) => {
        if (!plan.entitlements.customDashboards) return false;
        return plan.limits.maxCustomDashboards === null
          ? unlimited
          : tr(
              `Up to ${plan.limits.maxCustomDashboards}`,
              `Tối đa ${plan.limits.maxCustomDashboards}`,
            );
      },
    },
    {
      id: "dashboard-visibility",
      label: tr(
        "Role-scoped dashboard visibility",
        "Phân quyền hiển thị bảng điều khiển theo vai trò",
      ),
      values: (plan) => plan.entitlements.dashboardRoleVisibility,
    },
    {
      id: "custom-roles",
      label: tr("Custom roles and permissions", "Vai trò và phân quyền tùy chỉnh"),
      values: (plan) => plan.entitlements.customRoles,
    },
    {
      id: "audit-logs",
      label: tr("Organization audit log", "Nhật ký kiểm toán tổ chức"),
      values: (plan) => plan.entitlements.auditLogs,
    },
    {
      id: "support",
      label: tr("Support", "Hỗ trợ"),
      values: (plan) =>
        plan.id === "ENTERPRISE"
          ? tr("Priority support", "Hỗ trợ ưu tiên")
          : plan.id === "PRO"
            ? tr("Standard email", "Hỗ trợ qua email")
            : tr("Community", "Cộng đồng"),
    },
  ];

  const columnLabelVars = {
    "--label-2": `"${plans[0]?.name ?? "Starter"}"`,
    "--label-3": `"${plans[1]?.name ?? "Growth"}"`,
    "--label-4": `"${plans[2]?.name ?? "Scale"}"`,
  } as CSSProperties;

  return (
    <section
      aria-labelledby="plan-comparison-heading"
      className="crm-deferred-section space-y-3"
    >
      <div>
        <h2
          id="plan-comparison-heading"
          className="text-base font-semibold text-[var(--text-primary)]"
        >
          {tr("Compare plans", "So sánh các gói")}
        </h2>
        <p className="mt-0.5 text-sm text-[var(--text-muted)]">
          {tr(
            "Limits and modules included in each tier.",
            "Hạn mức và tính năng đi kèm theo từng gói dịch vụ.",
          )}
        </p>
      </div>

      <div className="crm-surface-card overflow-hidden rounded-xl border border-[var(--border-card)] bg-[var(--surface-card)]">
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="plan-comparison-caption"
          className="plan-compare-wrapper"
        >
          <table className="plan-compare-table" style={columnLabelVars}>
            <caption id="plan-comparison-caption" className="sr-only">
              {tr(
                "Comparison of limits and features across Starter, Growth, and Scale plans",
                "So sánh hạn mức và tính năng giữa các gói Starter, Growth và Scale",
              )}
            </caption>
            <thead>
              <tr>
                <th scope="col" className="w-[46%]">
                  {tr("Capability", "Tính năng")}
                </th>
                {plans.map((plan) => (
                  <th
                    key={plan.id}
                    scope="col"
                    className={
                      plan.id === currentPlan
                        ? "text-[var(--accent-text)]"
                        : undefined
                    }
                  >
                    {plan.name}
                    {plan.id === currentPlan
                      ? tr(" (Current)", " (Hiện tại)")
                      : ""}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <th scope="row">{row.label}</th>
                  {plans.map((plan) => (
                    <td key={plan.id}>{renderCell(row.values(plan), tr)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
