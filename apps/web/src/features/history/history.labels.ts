import type { LocaleCode } from "@/lib/i18n/locales";

interface FieldLabel {
  en: string;
  vi: string;
}

const FIELD_LABELS: Record<string, FieldLabel> = {
  ownerId: { en: "Owner", vi: "Người phụ trách" },
  firstName: { en: "First name", vi: "Tên" },
  lastName: { en: "Last name", vi: "Họ" },
  company: { en: "Company", vi: "Công ty" },
  name: { en: "Name", vi: "Tên" },
  avatarUrl: { en: "Avatar", vi: "Ảnh đại diện" },
  title: { en: "Title", vi: "Chức danh" },
  email: { en: "Email", vi: "Email" },
  secondaryEmail: { en: "Secondary email", vi: "Email phụ" },
  phone: { en: "Phone", vi: "Điện thoại" },
  mobile: { en: "Mobile", vi: "Di động" },
  fax: { en: "Fax", vi: "Fax" },
  website: { en: "Website", vi: "Website" },
  leadSource: { en: "Lead source", vi: "Nguồn khách hàng" },
  leadStatus: { en: "Lead status", vi: "Trạng thái khách hàng" },
  industry: { en: "Industry", vi: "Ngành" },
  noOfEmployees: { en: "Employees", vi: "Số nhân viên" },
  annualRevenue: { en: "Annual revenue", vi: "Doanh thu hằng năm" },
  rating: { en: "Rating", vi: "Xếp hạng" },
  emailOptOut: { en: "Email opt out", vi: "Từ chối email" },
  skypeId: { en: "Skype ID", vi: "Skype ID" },
  twitter: { en: "Twitter", vi: "Twitter" },
  country: { en: "Country", vi: "Quốc gia" },
  building: { en: "Building", vi: "Tòa nhà" },
  street: { en: "Street", vi: "Đường" },
  city: { en: "City", vi: "Thành phố" },
  state: { en: "State", vi: "Tỉnh/Bang" },
  zipCode: { en: "ZIP code", vi: "Mã bưu chính" },
  coordinates: { en: "Coordinates", vi: "Tọa độ" },
  description: { en: "Description", vi: "Mô tả" },
  domain: { en: "Domain", vi: "Tên miền" },
  type: { en: "Type", vi: "Loại" },
  accountId: { en: "Account", vi: "Tổ chức/Công ty" },
  contactId: { en: "Contact", vi: "Liên hệ" },
  department: { en: "Department", vi: "Phòng ban" },
  status: { en: "Status", vi: "Trạng thái" },
  valueCents: { en: "Deal value", vi: "Giá trị cơ hội" },
  currency: { en: "Currency", vi: "Tiền tệ" },
  stage: { en: "Stage", vi: "Giai đoạn" },
  expectedCloseAt: { en: "Expected close", vi: "Ngày dự kiến chốt" },
  dealId: { en: "Deal", vi: "Cơ hội" },
  subject: { en: "Subject", vi: "Tiêu đề" },
  body: { en: "Description", vi: "Mô tả" },
  priority: { en: "Priority", vi: "Mức ưu tiên" },
  location: { en: "Location", vi: "Địa điểm" },
  dueAt: { en: "Due date", vi: "Ngày đến hạn" },
  startAt: { en: "Start", vi: "Bắt đầu" },
  endAt: { en: "End", vi: "Kết thúc" },
  durationMinutes: { en: "Duration", vi: "Thời lượng" },
  callDirection: { en: "Call direction", vi: "Chiều cuộc gọi" },
  callResult: { en: "Call result", vi: "Kết quả cuộc gọi" },
  completedAt: { en: "Completed at", vi: "Hoàn thành lúc" },
  expectedRevenue: {
    en: "Expected revenue",
    vi: "Doanh thu dự kiến",
  },
  startDate: { en: "Start date", vi: "Ngày bắt đầu" },
  endDate: { en: "End date", vi: "Ngày kết thúc" },
  budget: { en: "Budget", vi: "Ngân sách" },
};

export function getHistoryFieldLabel(
  field: string,
  fallback: string,
  locale: LocaleCode,
): string {
  return FIELD_LABELS[field]?.[locale] ?? fallback;
}
