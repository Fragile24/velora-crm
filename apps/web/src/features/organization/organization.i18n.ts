import { localizeText } from "@/lib/i18n/i18n-context";
import type { LocaleCode } from "@/lib/i18n/locales";

const SYSTEM_ROLE_VI: Record<string, string> = {
  owner: "Chủ sở hữu",
  admin: "Quản trị viên",
  member: "Thành viên",
  viewer: "Người xem",
};

const SYSTEM_ROLE_DESC_VI: Record<string, string> = {
  owner:
    "Toàn quyền kiểm soát tổ chức, gói dịch vụ, chuyển quyền sở hữu, thành viên, vai trò và mọi dữ liệu CRM.",
  admin:
    "Quản lý cài đặt tổ chức, ngôn ngữ, thành viên, lời mời, vai trò tùy chỉnh, nhật ký kiểm toán và mọi bản ghi CRM.",
  member:
    "Thành viên CRM tiêu chuẩn với đầy đủ quyền tạo, sửa, thao tác hàng loạt và xuất dữ liệu bán hàng và tiếp thị.",
  viewer:
    "Quyền chỉ xem trên toàn bộ bản ghi CRM, danh bạ thành viên và cài đặt tổ chức.",
};

export function getSystemRoleLabel(
  role: {
    slug?: string | null;
    baseRole?: string | null;
    isSystem?: boolean;
    name: string;
  },
  locale: LocaleCode,
): string {
  if (locale !== "vi") return role.name;
  const slugKey = role.slug?.toLowerCase() ?? "";
  const baseKey = role.baseRole?.toLowerCase() ?? "";
  const nameKey = role.name.trim().toLowerCase();
  const isKnownSystemName =
    nameKey === "owner" ||
    nameKey === "admin" ||
    nameKey === "member" ||
    nameKey === "viewer";

  if (role.isSystem || (role.isSystem === undefined && isKnownSystemName)) {
    return (
      SYSTEM_ROLE_VI[slugKey] ??
      SYSTEM_ROLE_VI[nameKey] ??
      SYSTEM_ROLE_VI[baseKey] ??
      role.name
    );
  }
  return role.name;
}

export function getSystemRoleDescription(
  slug: string | null | undefined,
  fallback: string | null,
  locale: LocaleCode,
): string | null {
  if (locale !== "vi" || !slug) return fallback;
  return SYSTEM_ROLE_DESC_VI[slug.toLowerCase()] ?? fallback;
}

const PERMISSION_GROUP_VI: Record<string, string> = {
  leads: "Khách hàng tiềm năng",
  contacts: "Liên hệ",
  accounts: "Công ty",
  deals: "Cơ hội",
  activities: "Công việc, Cuộc họp & Cuộc gọi",
  campaigns: "Chiến dịch",
  notes: "Ghi chú",
  history: "Lịch sử bản ghi",
  documents: "Tài liệu",
  analytics: "Phân tích & Bảng điều khiển",
  organization: "Tổ chức & Bản địa hóa",
  members: "Danh bạ thành viên",
  invitations: "Lời mời",
  roles: "Vai trò & Phân quyền",
  audit: "Bảo mật & Nhật ký kiểm toán",
  billing: "Gói dịch vụ & Thanh toán",
};

const PERMISSION_ACTION_VI: Record<string, string> = {
  "notes:read": "Xem ghi chú",
  "notes:create": "Thêm ghi chú",
  "notes:update": "Sửa ghi chú",
  "notes:delete": "Xóa ghi chú",
  "history:read": "Xem dòng thời gian bản ghi",
  "documents:read": "Xem tài liệu",
  "documents:create": "Tải lên tài liệu",
  "documents:delete": "Xóa tài liệu",
  "analytics:read": "Xem bảng điều khiển",
  "analytics:manage": "Tạo & quản lý bảng điều khiển",
  "organization:read": "Xem cài đặt",
  "organization:update": "Chỉnh sửa cài đặt",
  "members:read": "Xem thành viên",
  "members:update": "Quản lý vai trò & trạng thái",
  "members:remove": "Xóa thành viên",
  "invitations:read": "Xem lời mời",
  "invitations:create": "Gửi & gửi lại lời mời",
  "invitations:revoke": "Thu hồi lời mời",
  "roles:read": "Xem vai trò",
  "roles:manage": "Tạo & chỉnh sửa vai trò",
  "audit:read": "Xem nhật ký kiểm toán",
  "billing:read": "Xem gói & thanh toán",
  "billing:manage": "Quản lý gói & thanh toán",
};

const GENERIC_ACTION_VI: Record<string, string> = {
  read: "Xem",
  create: "Tạo mới",
  update: "Chỉnh sửa",
  delete: "Xóa",
  bulk: "Thao tác hàng loạt",
  export: "Xuất dữ liệu",
};

export function getPermissionGroupLabel(
  groupKey: string,
  fallback: string,
  locale: LocaleCode,
): string {
  if (locale !== "vi") return fallback;
  return PERMISSION_GROUP_VI[groupKey] ?? fallback;
}

export function getPermissionItemLabel(
  permKey: string,
  fallback: string,
  locale: LocaleCode,
): string {
  if (locale !== "vi") return fallback;
  if (PERMISSION_ACTION_VI[permKey]) {
    return PERMISSION_ACTION_VI[permKey];
  }
  const action = permKey.split(":")[1] ?? "";
  return GENERIC_ACTION_VI[action] ?? fallback;
}

const AUDIT_ACTION_DEFS: readonly {
  value: string;
  en: string;
  vi: string;
}[] = [
  { value: "ALL", en: "All events", vi: "Tất cả sự kiện" },
  {
    value: "ORG_SETTINGS_UPDATED",
    en: "Settings updated",
    vi: "Đã cập nhật cài đặt",
  },
  {
    value: "INVITATION_CREATED",
    en: "Invitation sent",
    vi: "Đã gửi lời mời",
  },
  {
    value: "INVITATION_RESENT",
    en: "Invitation resent",
    vi: "Đã gửi lại lời mời",
  },
  {
    value: "INVITATION_REVOKED",
    en: "Invitation revoked",
    vi: "Đã thu hồi lời mời",
  },
  {
    value: "INVITATION_ACCEPTED",
    en: "Invitation accepted",
    vi: "Đã chấp nhận lời mời",
  },
  {
    value: "MEMBER_ROLE_UPDATED",
    en: "Member role changed",
    vi: "Đã đổi vai trò thành viên",
  },
  {
    value: "MEMBER_STATUS_UPDATED",
    en: "Member status changed",
    vi: "Đã đổi trạng thái thành viên",
  },
  {
    value: "MEMBER_PROFILE_UPDATED",
    en: "Member profile updated",
    vi: "Đã cập nhật hồ sơ thành viên",
  },
  {
    value: "MEMBER_REMOVED",
    en: "Member removed",
    vi: "Đã xóa thành viên",
  },
  {
    value: "OWNERSHIP_TRANSFERRED",
    en: "Ownership transferred",
    vi: "Đã chuyển quyền sở hữu",
  },
  { value: "ROLE_CREATED", en: "Role created", vi: "Đã tạo vai trò" },
  { value: "ROLE_UPDATED", en: "Role updated", vi: "Đã cập nhật vai trò" },
  { value: "ROLE_DELETED", en: "Role deleted", vi: "Đã xóa vai trò" },
  {
    value: "BILLING_PAYMENT_TRANSFERRED",
    en: "Transfer reported",
    vi: "Đã báo cáo chuyển khoản",
  },
  {
    value: "BILLING_PAYMENT_CONFIRMED",
    en: "Payment confirmed",
    vi: "Đã xác nhận thanh toán",
  },
  {
    value: "BILLING_PAYMENT_REJECTED",
    en: "Payment rejected",
    vi: "Đã từ chối thanh toán",
  },
  {
    value: "BILLING_PLAN_CHANGED",
    en: "Plan changed",
    vi: "Đã thay đổi gói dịch vụ",
  },
  {
    value: "BILLING_SUBSCRIPTION_CANCELED",
    en: "Plan cancellation scheduled",
    vi: "Đã lên lịch hủy gói",
  },
  {
    value: "BILLING_SUBSCRIPTION_RESUMED",
    en: "Plan renewal resumed",
    vi: "Đã khôi phục gia hạn gói",
  },
];

export function getAuditActionOptions(
  locale: LocaleCode,
): { value: string; label: string }[] {
  return AUDIT_ACTION_DEFS.map((item) => ({
    value: item.value,
    label: localizeText(locale, item.en, item.vi),
  }));
}

export function getAuditActionLabel(
  action: string,
  locale: LocaleCode,
): string {
  const matched = AUDIT_ACTION_DEFS.find(
    (item) => item.value !== "ALL" && item.value === action,
  );
  if (!matched) return action;
  return localizeText(locale, matched.en, matched.vi);
}
