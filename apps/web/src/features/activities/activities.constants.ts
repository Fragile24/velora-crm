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
  return value ? value.slice(0, 16) : "";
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

export function getActivityStatusLabel(status: ActivityStatus): string {
  return (
    ACTIVITY_STATUS_OPTIONS.find((item) => item.value === status)?.label ??
    status
  );
}

export function getActivityPriorityLabel(priority: ActivityPriority): string {
  return (
    ACTIVITY_PRIORITY_OPTIONS.find((item) => item.value === priority)?.label ??
    priority
  );
}

export function getCallDirectionLabel(
  direction: CallDirection | null,
): string {
  if (!direction) return "—";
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

export function formatActivityDate(value: string | null): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString();
}

export function formatActivityDateTime(value: string | null): string {
  if (!value) return "—";
  return new Date(value).toLocaleString();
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
