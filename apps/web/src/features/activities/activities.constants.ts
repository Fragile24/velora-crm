import { getLocaleTag, type LocaleCode } from "@/lib/i18n/locales";
import type {
  ActivityFilters,
  ActivityFormValues,
  ActivityMassUpdateField,
  ActivityModuleType,
  ActivityPriority,
  ActivityRecord,
  ActivityStatus,
  CallDirection,
} from "./activities.types";

export const ACTIVITY_STATUS_OPTIONS: {
  value: ActivityStatus;
  label: string;
}[] = [
  { value: "NOT_STARTED", label: "Not Started" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "COMPLETED", label: "Completed" },
  { value: "WAITING", label: "Waiting" },
  { value: "DEFERRED", label: "Deferred" },
  { value: "CANCELLED", label: "Cancelled" },
];

export const ACTIVITY_PRIORITY_OPTIONS: {
  value: ActivityPriority;
  label: string;
}[] = [
  { value: "LOW", label: "Low" },
  { value: "NORMAL", label: "Normal" },
  { value: "HIGH", label: "High" },
  { value: "URGENT", label: "Urgent" },
];

export const CALL_DIRECTION_OPTIONS: {
  value: CallDirection;
  label: string;
}[] = [
  { value: "OUTBOUND", label: "Outbound" },
  { value: "INBOUND", label: "Inbound" },
];

const ACTIVITY_STATUS_VI: Record<ActivityStatus, string> = {
  NOT_STARTED: "Chưa bắt đầu",
  IN_PROGRESS: "Đang thực hiện",
  COMPLETED: "Hoàn thành",
  WAITING: "Đang chờ",
  DEFERRED: "Tạm hoãn",
  CANCELLED: "Đã hủy",
};

const ACTIVITY_PRIORITY_VI: Record<ActivityPriority, string> = {
  LOW: "Thấp",
  NORMAL: "Bình thường",
  HIGH: "Cao",
  URGENT: "Khẩn cấp",
};

const CALL_DIRECTION_VI: Record<CallDirection, string> = {
  OUTBOUND: "Gọi đi",
  INBOUND: "Gọi đến",
};

export function getLocalizedActivityStatusOptions(
  locale: LocaleCode,
): { value: ActivityStatus; label: string }[] {
  if (locale !== "vi") return ACTIVITY_STATUS_OPTIONS;
  return ACTIVITY_STATUS_OPTIONS.map((item) => ({
    value: item.value,
    label: ACTIVITY_STATUS_VI[item.value] ?? item.label,
  }));
}

export function getLocalizedActivityPriorityOptions(
  locale: LocaleCode,
): { value: ActivityPriority; label: string }[] {
  if (locale !== "vi") return ACTIVITY_PRIORITY_OPTIONS;
  return ACTIVITY_PRIORITY_OPTIONS.map((item) => ({
    value: item.value,
    label: ACTIVITY_PRIORITY_VI[item.value] ?? item.label,
  }));
}

export function getLocalizedCallDirectionOptions(
  locale: LocaleCode,
): { value: CallDirection; label: string }[] {
  if (locale !== "vi") return CALL_DIRECTION_OPTIONS;
  return CALL_DIRECTION_OPTIONS.map((item) => ({
    value: item.value,
    label: CALL_DIRECTION_VI[item.value] ?? item.label,
  }));
}

export interface ActivityExportColumn {
  key: string;
  label: string;
}

export interface ActivityModuleConfig {
  type: ActivityModuleType;
  singular: string;
  plural: string;
  basePath: string;
  subjectLabel: string;
  description: string;
  dateField: "dueAt" | "startAt";
  dateFilterLabel: string;
  exportColumns: ActivityExportColumn[];
  coreExportKeys: string[];
  massUpdateFields: { value: ActivityMassUpdateField; label: string }[];
}

const COMMON_EXPORT_COLUMNS: ActivityExportColumn[] = [
  { key: "ownerName", label: "Assigned To" },
  { key: "subject", label: "Subject" },
  { key: "status", label: "Status" },
  { key: "priority", label: "Priority" },
  { key: "accountName", label: "Account" },
  { key: "contactName", label: "Contact" },
  { key: "dealTitle", label: "Deal" },
  { key: "description", label: "Description" },
  { key: "createdAt", label: "Created At" },
];

export const ACTIVITY_MODULE_CONFIG: Record<
  ActivityModuleType,
  ActivityModuleConfig
> = {
  TASK: {
    type: "TASK",
    singular: "Task",
    plural: "Tasks",
    basePath: "/tasks",
    subjectLabel: "Subject",
    description: "Track follow-ups, to-dos, and account actions.",
    dateField: "dueAt",
    dateFilterLabel: "Due Date",
    exportColumns: [
      ...COMMON_EXPORT_COLUMNS,
      { key: "dueAt", label: "Due Date" },
    ],
    coreExportKeys: [
      "subject",
      "status",
      "priority",
      "accountName",
      "contactName",
      "dealTitle",
      "dueAt",
      "ownerName",
    ],
    massUpdateFields: [
      { value: "status", label: "Status" },
      { value: "priority", label: "Priority" },
      { value: "ownerId", label: "Assigned To" },
      { value: "dueAt", label: "Due Date" },
    ],
  },
  MEETING: {
    type: "MEETING",
    singular: "Meeting",
    plural: "Meetings",
    basePath: "/meetings",
    subjectLabel: "Title",
    description: "Schedule and review customer and account meetings.",
    dateField: "startAt",
    dateFilterLabel: "Start Date",
    exportColumns: [
      ...COMMON_EXPORT_COLUMNS,
      { key: "startAt", label: "Start" },
      { key: "endAt", label: "End" },
      { key: "location", label: "Location" },
    ],
    coreExportKeys: [
      "subject",
      "status",
      "priority",
      "accountName",
      "contactName",
      "dealTitle",
      "startAt",
      "endAt",
      "location",
      "ownerName",
    ],
    massUpdateFields: [
      { value: "status", label: "Status" },
      { value: "priority", label: "Priority" },
      { value: "ownerId", label: "Assigned To" },
      { value: "startAt", label: "Start" },
      { value: "location", label: "Location" },
    ],
  },
  CALL: {
    type: "CALL",
    singular: "Call",
    plural: "Calls",
    basePath: "/calls",
    subjectLabel: "Subject",
    description: "Log outbound and inbound calls with outcomes.",
    dateField: "startAt",
    dateFilterLabel: "Call Date",
    exportColumns: [
      ...COMMON_EXPORT_COLUMNS,
      { key: "startAt", label: "Call Start" },
      { key: "durationMinutes", label: "Duration (minutes)" },
      { key: "callDirection", label: "Call Direction" },
      { key: "callResult", label: "Call Result" },
    ],
    coreExportKeys: [
      "subject",
      "status",
      "priority",
      "accountName",
      "contactName",
      "dealTitle",
      "startAt",
      "durationMinutes",
      "callDirection",
      "callResult",
      "ownerName",
    ],
    massUpdateFields: [
      { value: "status", label: "Status" },
      { value: "priority", label: "Priority" },
      { value: "ownerId", label: "Assigned To" },
      { value: "startAt", label: "Call Start" },
      { value: "callResult", label: "Call Result" },
    ],
  },
};

const COMMON_EXPORT_COLUMNS_VI: ActivityExportColumn[] = [
  { key: "ownerName", label: "Người phụ trách" },
  { key: "subject", label: "Tiêu đề" },
  { key: "status", label: "Trạng thái" },
  { key: "priority", label: "Mức ưu tiên" },
  { key: "accountName", label: "Công ty" },
  { key: "contactName", label: "Liên hệ" },
  { key: "dealTitle", label: "Cơ hội" },
  { key: "description", label: "Mô tả" },
  { key: "createdAt", label: "Ngày tạo" },
];

const ACTIVITY_MODULE_CONFIG_VI: Record<
  ActivityModuleType,
  ActivityModuleConfig
> = {
  TASK: {
    ...ACTIVITY_MODULE_CONFIG.TASK,
    singular: "Công việc",
    plural: "Công việc",
    subjectLabel: "Tiêu đề",
    description:
      "Theo dõi công việc, việc cần làm và các hành động với công ty.",
    dateFilterLabel: "Hạn hoàn thành",
    exportColumns: [
      ...COMMON_EXPORT_COLUMNS_VI,
      { key: "dueAt", label: "Hạn hoàn thành" },
    ],
    massUpdateFields: [
      { value: "status", label: "Trạng thái" },
      { value: "priority", label: "Mức ưu tiên" },
      { value: "ownerId", label: "Người phụ trách" },
      { value: "dueAt", label: "Hạn hoàn thành" },
    ],
  },
  MEETING: {
    ...ACTIVITY_MODULE_CONFIG.MEETING,
    singular: "Cuộc họp",
    plural: "Cuộc họp",
    subjectLabel: "Tiêu đề",
    description:
      "Lên lịch và theo dõi các cuộc họp với khách hàng và công ty.",
    dateFilterLabel: "Ngày bắt đầu",
    exportColumns: [
      ...COMMON_EXPORT_COLUMNS_VI,
      { key: "startAt", label: "Bắt đầu" },
      { key: "endAt", label: "Kết thúc" },
      { key: "location", label: "Địa điểm" },
    ],
    massUpdateFields: [
      { value: "status", label: "Trạng thái" },
      { value: "priority", label: "Mức ưu tiên" },
      { value: "ownerId", label: "Người phụ trách" },
      { value: "startAt", label: "Bắt đầu" },
      { value: "location", label: "Địa điểm" },
    ],
  },
  CALL: {
    ...ACTIVITY_MODULE_CONFIG.CALL,
    singular: "Cuộc gọi",
    plural: "Cuộc gọi",
    subjectLabel: "Tiêu đề",
    description: "Ghi nhận các cuộc gọi đi, gọi đến và kết quả.",
    dateFilterLabel: "Ngày gọi",
    exportColumns: [
      ...COMMON_EXPORT_COLUMNS_VI,
      { key: "startAt", label: "Thời điểm gọi" },
      { key: "durationMinutes", label: "Thời lượng (phút)" },
      { key: "callDirection", label: "Hướng gọi" },
      { key: "callResult", label: "Kết quả cuộc gọi" },
    ],
    massUpdateFields: [
      { value: "status", label: "Trạng thái" },
      { value: "priority", label: "Mức ưu tiên" },
      { value: "ownerId", label: "Người phụ trách" },
      { value: "startAt", label: "Thời điểm gọi" },
      { value: "callResult", label: "Kết quả cuộc gọi" },
    ],
  },
};

export function getLocalizedActivityModuleConfig(
  moduleType: ActivityModuleType,
  locale: LocaleCode,
): ActivityModuleConfig {
  return locale === "vi"
    ? ACTIVITY_MODULE_CONFIG_VI[moduleType]
    : ACTIVITY_MODULE_CONFIG[moduleType];
}

export const EMPTY_ACTIVITY_FILTERS: ActivityFilters = {
  search: "",
  status: [],
  priority: [],
  ownerId: "",
  accountId: "",
  dateFrom: "",
  dateTo: "",
};

export function createEmptyActivityForm(
  moduleType: ActivityModuleType,
): ActivityFormValues {
  return {
    ownerId: "",
    accountId: "",
    contactId: "",
    dealId: "",
    subject: "",
    body: "",
    priority: "NORMAL",
    status: moduleType === "CALL" ? "COMPLETED" : "NOT_STARTED",
    location: "",
    dueAt: "",
    startAt: "",
    endAt: "",
    durationMinutes: moduleType === "CALL" ? 15 : null,
    callDirection: moduleType === "CALL" ? "OUTBOUND" : "",
    callResult: "",
  };
}

function toDateInput(value: string | null): string {
  return value ? value.slice(0, 10) : "";
}

function toDateTimeInput(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.slice(0, 16);
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function activityToFormValues(
  activity: ActivityRecord,
  moduleType: ActivityModuleType,
): ActivityFormValues {
  return {
    ownerId: activity.ownerId ?? "",
    accountId: activity.accountId ?? "",
    contactId: activity.contactId ?? "",
    dealId: activity.dealId ?? "",
    subject: activity.subject,
    body: activity.body ?? "",
    priority: activity.priority,
    status: activity.status,
    location: activity.location ?? "",
    dueAt: toDateInput(activity.dueAt),
    startAt: toDateTimeInput(activity.startAt),
    endAt: toDateTimeInput(activity.endAt),
    durationMinutes: activity.durationMinutes,
    callDirection:
      moduleType === "CALL"
        ? (activity.callDirection ?? "OUTBOUND")
        : "",
    callResult: activity.callResult ?? "",
  };
}

export function getActivityStatusLabel(
  status: ActivityStatus,
  locale: LocaleCode = "en",
): string {
  if (locale === "vi") {
    return ACTIVITY_STATUS_VI[status] ?? status;
  }
  return (
    ACTIVITY_STATUS_OPTIONS.find((item) => item.value === status)?.label ??
    status
  );
}

export function getActivityPriorityLabel(
  priority: ActivityPriority,
  locale: LocaleCode = "en",
): string {
  if (locale === "vi") {
    return ACTIVITY_PRIORITY_VI[priority] ?? priority;
  }
  return (
    ACTIVITY_PRIORITY_OPTIONS.find((item) => item.value === priority)?.label ??
    priority
  );
}

export function getCallDirectionLabel(
  direction: CallDirection | null,
  locale: LocaleCode = "en",
): string {
  if (!direction) return "—";
  if (locale === "vi") {
    return CALL_DIRECTION_VI[direction] ?? direction;
  }
  return (
    CALL_DIRECTION_OPTIONS.find((item) => item.value === direction)?.label ??
    direction
  );
}

export const STATUS_BADGE_CLASSES: Record<ActivityStatus, string> = {
  NOT_STARTED: "bg-slate-100 text-slate-700 border-slate-200",
  IN_PROGRESS: "bg-blue-50 text-blue-700 border-blue-200",
  COMPLETED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  WAITING: "bg-amber-50 text-amber-800 border-amber-200",
  DEFERRED: "bg-violet-50 text-violet-700 border-violet-200",
  CANCELLED: "bg-rose-50 text-rose-700 border-rose-200",
};

export const PRIORITY_BADGE_CLASSES: Record<ActivityPriority, string> = {
  LOW: "bg-slate-100 text-slate-600 border-slate-200",
  NORMAL: "bg-sky-50 text-sky-700 border-sky-200",
  HIGH: "bg-amber-50 text-amber-800 border-amber-200",
  URGENT: "bg-rose-50 text-rose-700 border-rose-200",
};

export function formatActivityDate(
  value: string | null,
  locale: LocaleCode = "en",
): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(getLocaleTag(locale), {
    timeZone: "UTC",
  });
}

export function formatActivityDateTime(
  value: string | null,
  locale: LocaleCode = "en",
): string {
  if (!value) return "—";
  return new Date(value).toLocaleString(getLocaleTag(locale));
}

export function countActiveFilters(
  filters: ActivityFilters,
): number {
  let count = 0;
  if (filters.search.trim()) count += 1;
  if (filters.status.length > 0) count += 1;
  if (filters.priority.length > 0) count += 1;
  if (filters.ownerId) count += 1;
  if (filters.accountId) count += 1;
  if (filters.dateFrom.trim() || filters.dateTo.trim()) count += 1;
  return count;
}
