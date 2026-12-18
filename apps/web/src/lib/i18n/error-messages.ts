import type { LocaleCode } from "./locales";

const LOCAL_LOCALE_KEY = "velora:locale-preview";

export type ApiErrorFallbackKind = "request" | "upload" | "download" | "export";

export function getActiveLocale(): LocaleCode {
  if (typeof document !== "undefined") {
    const lang = document.documentElement.lang?.toLowerCase();
    if (lang === "vi") return "vi";
    if (lang === "en") return "en";
  }
  if (typeof window !== "undefined") {
    try {
      const saved = window.localStorage.getItem(LOCAL_LOCALE_KEY);
      if (saved === "vi") return "vi";
    } catch {
      // Ignore storage access errors
    }
  }
  return "en";
}

const PLAN_NAMES_VI: Record<string, string> = {
  FREE: "Starter",
  PRO: "Growth",
  ENTERPRISE: "Scale",
};

const FEATURE_LABELS_VI: Record<string, string> = {
  campaigns: "Chiến dịch",
  bulkActions: "Thao tác hàng loạt",
  massEmail: "Gửi email hàng loạt",
  dataExport: "Xuất dữ liệu CSV và JSON",
  customDashboards: "Bảng điều khiển phân tích tùy chỉnh",
  dashboardRoleVisibility: "Phân quyền hiển thị bảng điều khiển theo vai trò",
  customRoles: "Vai trò và phân quyền tùy chỉnh",
  auditLogs: "Nhật ký kiểm toán tổ chức",
};

const ENTITY_NAMES_VI: Record<string, string> = {
  lead: "Khách hàng tiềm năng",
  contact: "Liên hệ",
  account: "Tổ chức / Công ty",
  deal: "Cơ hội",
  campaign: "Chiến dịch",
  task: "Công việc",
  meeting: "Cuộc họp",
  call: "Cuộc gọi",
  document: "Tài liệu",
  note: "Ghi chú",
  record: "Bản ghi",
  role: "Vai trò",
  invitation: "Lời mời",
  payment: "Thanh toán",
  organization: "Tổ chức",
};

const EXACT_VI_ERRORS: Record<string, string> = {
  // Auth & sessions
  "Sign in required": "Vui lòng đăng nhập để tiếp tục.",
  "Invalid email or password": "Email hoặc mật khẩu không đúng.",
  "An account with this email already exists":
    "Email này đã được sử dụng cho một tài khoản khác.",
  "Full name is required": "Vui lòng nhập họ và tên.",
  "Workspace name is required": "Vui lòng nhập tên không gian làm việc.",
  "Password is required": "Vui lòng nhập mật khẩu.",
  "Password must include at least one letter and one number":
    "Mật khẩu phải bao gồm ít nhất một chữ cái và một chữ số.",
  "Your session expired. Sign in again.":
    "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
  "This sign-in provider is not configured":
    "Phương thức đăng nhập này chưa được cấu hình.",
  "Your account is not an active member of any workspace":
    "Tài khoản của bạn không phải thành viên hoạt động của không gian làm việc nào.",
  "You do not have access to that workspace":
    "Bạn không có quyền truy cập không gian làm việc đó.",
  "Current password is required": "Vui lòng nhập mật khẩu hiện tại.",
  "Current password is incorrect": "Mật khẩu hiện tại không đúng.",
  "New password must be different from the current password":
    "Mật khẩu mới phải khác mật khẩu hiện tại.",
  "Preferred language is invalid": "Ngôn ngữ ưa thích không hợp lệ.",
  "User is not a member of this organization":
    "Người dùng không phải thành viên của tổ chức này.",
  "Your membership in this organization is suspended":
    "Tư cách thành viên của bạn trong tổ chức này đã bị tạm ngưng.",
  "Tenant workspace not found": "Không tìm thấy không gian làm việc.",
  "Platform administrator access is required":
    "Yêu cầu quyền quản trị viên hệ thống.",
  "Workspace name must be 1 to 120 characters":
    "Tên không gian làm việc phải có từ 1 đến 120 ký tự.",
  "Invalid workspace status": "Trạng thái không gian làm việc không hợp lệ.",
  "Select a valid plan (FREE, PRO, or ENTERPRISE)":
    "Vui lòng chọn gói dịch vụ hợp lệ (FREE, PRO hoặc ENTERPRISE).",
  "Invalid subscription status": "Trạng thái đăng ký không hợp lệ.",
  "Invalid subscription period end date": "Ngày kết thúc chu kỳ không hợp lệ.",
  "Status must be PAID, FAILED, CANCELLED, or EXPIRED":
    "Trạng thái phải là PAID, FAILED, CANCELLED hoặc EXPIRED.",
  "Billing payment not found": "Không tìm thấy giao dịch thanh toán.",
  "This payment is already marked as PAID. Use Plan Override to adjust the workspace plan.":
    "Giao dịch này đã được đánh dấu PAID. Hãy dùng tính năng ghi đè gói để điều chỉnh.",
  "Payment does not correspond to a paid plan":
    "Giao dịch này không tương ứng với gói trả phí.",
  "A valid member email is required": "Vui lòng nhập email thành viên hợp lệ.",
  "Invalid member role": "Vai trò thành viên không hợp lệ.",
  "Invalid member status": "Trạng thái thành viên không hợp lệ.",
  "Password must be at least 8 characters long":
    "Mật khẩu phải có ít nhất 8 ký tự.",
  "New password must be at least 8 characters long":
    "Mật khẩu mới phải có ít nhất 8 ký tự.",
  "Organization role not found": "Không tìm thấy vai trò tổ chức.",
  "Promote another active Owner before demoting or suspending the last Owner":
    "Hãy thăng cấp một Chủ sở hữu hoạt động khác trước khi hạ cấp hoặc tạm ngưng Chủ sở hữu cuối cùng.",
  "Promote another active Owner before removing the last Owner":
    "Hãy thăng cấp một Chủ sở hữu hoạt động khác trước khi xóa Chủ sở hữu cuối cùng.",
  "Select at least one valid repair action":
    "Vui lòng chọn ít nhất một thao tác sửa lỗi hợp lệ.",
  "User not found": "Không tìm thấy người dùng.",
  "Velora CRM is launching soon. Check back shortly.":
    "Velora CRM sắp ra mắt. Vui lòng quay lại sau ít phút.",
  "Headline must be between 1 and 140 characters":
    "Tiêu đề phải có từ 1 đến 140 ký tự.",
  "Message must be between 1 and 600 characters":
    "Nội dung thông báo phải có từ 1 đến 600 ký tự.",
  "Invalid launch date": "Ngày dự kiến ra mắt không hợp lệ.",
  "Tenant workspace is suspended": "Không gian làm việc này đã bị tạm ngưng.",
  "This organization workspace is suspended":
    "Không gian làm việc của tổ chức này đã bị tạm ngưng.",
  "Organization not found": "Không tìm thấy tổ chức.",
  "Tenant context is required": "Thiếu thông tin không gian làm việc.",
  "Tenant context is not initialized": "Chưa khởi tạo ngữ cảnh tổ chức.",
  "Active tenant not resolved on request":
    "Không xác định được không gian làm việc hiện tại.",
  "Actor context is not initialized": "Chưa xác định được người dùng hiện tại.",
  "Active organization member is required":
    "Cần có tư cách thành viên tổ chức đang hoạt động.",
  "Active organization member not resolved":
    "Không xác định được thành viên tổ chức hiện tại.",

  // Billing & plans
  "Choose the Growth or Scale plan.": "Vui lòng chọn gói Growth hoặc Scale.",
  "Choose a monthly or yearly plan.": "Vui lòng chọn chu kỳ tháng hoặc năm.",
  "Choose a payment method.": "Vui lòng chọn phương thức thanh toán.",
  "Card payments are not available yet.":
    "Thanh toán bằng thẻ hiện chưa khả dụng.",
  "Card billing is not available yet.":
    "Thanh toán bằng thẻ hiện chưa khả dụng.",
  "MoMo payments are not available yet.":
    "Thanh toán qua MoMo hiện chưa khả dụng.",
  "MoMo rejected this payment request.":
    "MoMo đã từ chối yêu cầu thanh toán này.",
  "Bank transfer is not available yet.":
    "Chuyển khoản ngân hàng hiện chưa khả dụng.",
  "Bank transfer details are not available yet.":
    "Thông tin chuyển khoản ngân hàng hiện chưa khả dụng.",
  "Bank transfer payment not found.":
    "Không tìm thấy giao dịch chuyển khoản ngân hàng.",
  "This workspace already has a card subscription. Use Manage billing to change or cancel it.":
    "Không gian làm việc này đã có gói thẻ đang hoạt động. Hãy dùng mục Quản lý thẻ để thay đổi hoặc hủy.",
  "This workspace has no card subscription.":
    "Không gian làm việc này chưa có gói thanh toán bằng thẻ.",
  "This workspace is on the Starter plan.":
    "Không gian làm việc này đang ở gói Starter.",
  "This workspace is already on a higher active plan. Wait until the current billing period ends before switching to a lower tier.":
    "Không gian làm việc đang ở gói cao hơn còn hiệu lực. Vui lòng đợi hết chu kỳ hiện tại trước khi chuyển sang gói thấp hơn.",
  "You already have pending bank transfers awaiting review. Wait for review or complete an existing request first.":
    "Bạn đang có các yêu cầu chuyển khoản chờ xác nhận. Vui lòng chờ duyệt hoặc hoàn tất yêu cầu hiện có trước.",
  "Could not reserve a payment reference. Please try again.":
    "Không thể tạo mã tham chiếu thanh toán. Vui lòng thử lại.",
  "The payment could not be started. Please try again.":
    "Không thể khởi tạo thanh toán. Vui lòng thử lại.",
  "This bank transfer request is closed. Start a new payment to try again.":
    "Yêu cầu chuyển khoản này đã đóng. Hãy tạo giao dịch thanh toán mới.",
  "Only platform billing reviewers can confirm or reject bank transfers.":
    "Chỉ nhân sự duyệt thanh toán của hệ thống mới có quyền xác nhận hoặc từ chối chuyển khoản.",
  "Only bank transfers are confirmed manually. Card and MoMo payments confirm automatically.":
    "Chỉ chuyển khoản ngân hàng mới cần xác nhận thủ công. Thanh toán thẻ và MoMo được xác nhận tự động.",
  "Only bank transfers can be rejected manually.":
    "Chỉ giao dịch chuyển khoản ngân hàng mới có thể từ chối thủ công.",
  "This payment is not waiting for review.":
    "Giao dịch thanh toán này không ở trạng thái chờ duyệt.",
  "This payment is no longer eligible for activation.":
    "Giao dịch thanh toán này không còn đủ điều kiện kích hoạt.",
  "Payment is not linked to a paid plan.":
    "Giao dịch này không gắn với gói trả phí.",
  "Payment amount does not match.": "Số tiền thanh toán không khớp.",
  "Payment not found": "Không tìm thấy giao dịch thanh toán.",
  "Payment not found.": "Không tìm thấy giao dịch thanh toán.",
  "Invalid webhook signature.": "Chữ ký webhook không hợp lệ.",
  "Invalid webhook payload.": "Dữ liệu webhook không hợp lệ.",
  "Missing payment reference.": "Thiếu mã tham chiếu thanh toán.",
  "Missing request body.": "Thiếu nội dung yêu cầu.",
  "Stripe checkout amount does not match.":
    "Số tiền thanh toán Stripe không khớp.",
  "Stripe checkout session does not match an existing payment record.":
    "Phiên thanh toán Stripe không khớp với giao dịch hiện có.",
  "Invalid member capacity increment": "Số lượng thành viên tăng thêm không hợp lệ.",
  "Invalid record capacity increment": "Số lượng bản ghi tăng thêm không hợp lệ.",
  "Invalid file size": "Kích thước tệp không hợp lệ.",

  // Invitations, members, roles & org settings
  "A valid email address is required": "Vui lòng nhập địa chỉ email hợp lệ.",
  "Enter a valid email address": "Vui lòng nhập địa chỉ email hợp lệ.",
  "Provide at least one email address": "Vui lòng nhập ít nhất một địa chỉ email.",
  "Invitation not found": "Không tìm thấy lời mời.",
  "Invitation not found or invalid link":
    "Không tìm thấy lời mời hoặc liên kết không hợp lệ.",
  "Invitation token is required": "Thiếu mã lời mời.",
  "This invitation has already been accepted": "Lời mời này đã được chấp nhận.",
  "This invitation link has expired": "Liên kết lời mời này đã hết hạn.",
  "This invitation was revoked by an administrator":
    "Lời mời này đã bị quản trị viên thu hồi.",
  "Accepted invitations cannot be revoked":
    "Không thể thu hồi lời mời đã được chấp nhận.",
  "Cannot resend an invitation that has already been accepted":
    "Không thể gửi lại lời mời đã được chấp nhận.",
  "Create a password to finish joining this workspace":
    "Hãy tạo mật khẩu để hoàn tất việc tham gia không gian làm việc.",
  "This email is already a member of this workspace":
    "Email này đã là thành viên của không gian làm việc.",
  "Selected role does not exist": "Vai trò đã chọn không tồn tại.",
  "Role not found": "Không tìm thấy vai trò.",
  "Role name must be between 2 and 60 characters":
    "Tên vai trò phải có từ 2 đến 60 ký tự.",
  "Custom roles must use ADMIN, MEMBER, or VIEWER as their base tier":
    "Vai trò tùy chỉnh phải sử dụng cấp cơ bản Quản trị viên, Thành viên hoặc Người xem.",
  "System roles cannot be deleted": "Không thể xóa vai trò hệ thống.",
  "System roles cannot be renamed": "Không thể đổi tên vai trò hệ thống.",
  "Owner role permissions cannot be modified":
    "Không thể thay đổi quyền của vai trò Chủ sở hữu.",
  "Only an Owner can assign or change Owner memberships":
    "Chỉ Chủ sở hữu mới có thể gán hoặc thay đổi vai trò Chủ sở hữu.",
  "Only an Owner can create custom roles with the Admin tier":
    "Chỉ Chủ sở hữu mới có thể tạo vai trò tùy chỉnh thuộc cấp Quản trị viên.",
  "Only an Owner can create Owner accounts":
    "Chỉ Chủ sở hữu mới có thể tạo tài khoản Chủ sở hữu.",
  "Only an Owner can invite another Owner":
    "Chỉ Chủ sở hữu mới có thể mời thêm Chủ sở hữu khác.",
  "Only an Owner can modify Admin-tier role permissions":
    "Chỉ Chủ sở hữu mới có thể chỉnh sửa quyền vai trò cấp Quản trị viên.",
  "Only an Owner can remove another Owner":
    "Chỉ Chủ sở hữu mới có thể xóa Chủ sở hữu khác.",
  "Only an Owner can suspend an Owner":
    "Chỉ Chủ sở hữu mới có thể tạm ngưng Chủ sở hữu khác.",
  "Only an Owner can transfer organization ownership":
    "Chỉ Chủ sở hữu mới có thể chuyển quyền sở hữu tổ chức.",
  "Organization must retain at least one active Owner. Transfer ownership first.":
    "Tổ chức phải có ít nhất một Chủ sở hữu hoạt động. Hãy chuyển quyền sở hữu trước.",
  "Cannot remove the last active Owner. Transfer ownership first.":
    "Không thể xóa Chủ sở hữu hoạt động cuối cùng. Hãy chuyển quyền sở hữu trước.",
  "Cannot suspend the last active Owner of the organization":
    "Không thể tạm ngưng Chủ sở hữu hoạt động cuối cùng của tổ chức.",
  "Ownership can only be transferred to an active member":
    "Chỉ có thể chuyển quyền sở hữu cho thành viên đang hoạt động.",
  "Select another active member to transfer ownership to":
    "Vui lòng chọn một thành viên đang hoạt động khác để chuyển quyền sở hữu.",
  "You cannot remove your own membership from the organization":
    "Bạn không thể tự xóa tư cách thành viên của chính mình khỏi tổ chức.",
  "You cannot suspend your own organization membership":
    "Bạn không thể tự tạm ngưng tư cách thành viên của chính mình.",
  "Organization member not found": "Không tìm thấy thành viên tổ chức.",
  "Target member not found": "Không tìm thấy thành viên đích.",
  "Member profile not found": "Không tìm thấy hồ sơ thành viên.",
  "targetMemberId is required": "Vui lòng chọn thành viên nhận quyền sở hữu.",
  "permissions must be an array of strings": "Danh sách quyền không hợp lệ.",
  "Organization name must be between 1 and 120 characters":
    "Tên tổ chức phải có từ 1 đến 120 ký tự.",
  "Tenant name is required": "Vui lòng nhập tên tổ chức.",
  "Tenant slug must contain lowercase letters, numbers, and hyphens only":
    "Mã định danh tổ chức chỉ được chứa chữ thường, chữ số và dấu gạch ngang.",
  "fiscalYearStartMonth must be an integer between 1 and 12":
    "Tháng bắt đầu năm tài chính phải là số nguyên từ 1 đến 12.",
  "weekStartsOn must be 0 (Sunday), 1 (Monday), or 6 (Saturday)":
    "Ngày đầu tuần phải là Chủ nhật (0), Thứ Hai (1) hoặc Thứ Bảy (6).",

  // Documents, notes, analytics & CRM records
  "Choose a file to upload": "Vui lòng chọn tệp để tải lên.",
  "Documents must be 5 MB or smaller": "Tài liệu phải có dung lượng từ 5 MB trở xuống.",
  "Document not found": "Không tìm thấy tài liệu.",
  "Note content is required": "Vui lòng nhập nội dung ghi chú.",
  "Note content cannot be empty": "Nội dung ghi chú không được để trống.",
  "Note content is too long": "Nội dung ghi chú quá dài.",
  "Note not found": "Không tìm thấy ghi chú.",
  "Analytics dashboard not found": "Không tìm thấy bảng điều khiển phân tích.",
  "Dashboard component not found": "Không tìm thấy thành phần bảng điều khiển.",
  "Dashboard name is required and must be 100 characters or fewer":
    "Tên bảng điều khiển là bắt buộc và tối đa 100 ký tự.",
  "Dashboard name must be between 1 and 100 characters":
    "Tên bảng điều khiển phải có từ 1 đến 100 ký tự.",
  "Component title is required and must be 120 characters or fewer":
    "Tiêu đề thành phần là bắt buộc và tối đa 120 ký tự.",
  "Visibility of system-defined dashboards cannot be changed":
    "Không thể thay đổi quyền hiển thị của bảng điều khiển hệ thống.",
  "System-defined dashboards cannot be deleted; clone to customize or remove widgets instead":
    "Không thể xóa bảng điều khiển hệ thống; hãy nhân bản để tùy chỉnh.",
  "widgetIds must be a non-empty array": "Danh sách thành phần không được rỗng.",
  "Lead not found": "Không tìm thấy khách hàng tiềm năng.",
  "Contact not found": "Không tìm thấy liên hệ.",
  "Account not found": "Không tìm thấy tổ chức / công ty.",
  "Deal not found": "Không tìm thấy cơ hội.",
  "Campaign not found": "Không tìm thấy chiến dịch.",
  "Record not found": "Không tìm thấy bản ghi.",
  "Account not found in this workspace":
    "Không tìm thấy tổ chức / công ty trong không gian làm việc này.",
  "Contact not found in this workspace":
    "Không tìm thấy liên hệ trong không gian làm việc này.",
  "Deal not found in this workspace":
    "Không tìm thấy cơ hội trong không gian làm việc này.",
  "Owner not found in this workspace":
    "Không tìm thấy người phụ trách trong không gian làm việc này.",
  "Lead owner not found in this workspace":
    "Không tìm thấy người phụ trách khách hàng tiềm năng trong không gian làm việc này.",
  "Contact owner not found in this workspace":
    "Không tìm thấy người phụ trách liên hệ trong không gian làm việc này.",
  "Account owner not found in this workspace":
    "Không tìm thấy người phụ trách tổ chức trong không gian làm việc này.",
  "Deal owner not found in this workspace":
    "Không tìm thấy người phụ trách cơ hội trong không gian làm việc này.",
  "Campaign owner not found in this workspace":
    "Không tìm thấy người phụ trách chiến dịch trong không gian làm việc này.",
  "Campaign is not linked to this lead":
    "Chiến dịch này chưa được liên kết với khách hàng tiềm năng.",
  "Deal is not linked to this lead":
    "Cơ hội này chưa được liên kết với khách hàng tiềm năng.",
  "First Name is required": "Vui lòng nhập Tên.",
  "First Name cannot be empty": "Tên không được để trống.",
  "Last Name is required": "Vui lòng nhập Họ.",
  "Last Name cannot be empty": "Họ không được để trống.",
  "Name is required": "Vui lòng nhập tên.",
  "Name cannot be empty": "Tên không được để trống.",
  "Name must be a string": "Tên phải là chuỗi ký tự hợp lệ.",
  "Company is required": "Vui lòng nhập tên công ty.",
  "Company cannot be empty": "Tên công ty không được để trống.",
  "Account Name is required": "Vui lòng nhập tên tổ chức / công ty.",
  "Account Name cannot be empty": "Tên tổ chức / công ty không được để trống.",
  "Campaign Name is required": "Vui lòng nhập tên chiến dịch.",
  "Campaign Name cannot be empty": "Tên chiến dịch không được để trống.",
  "Deal Title is required": "Vui lòng nhập tên cơ hội.",
  "Deal Title cannot be empty": "Tên cơ hội không được để trống.",
  "Subject is required": "Vui lòng nhập tiêu đề.",
  "Subject cannot be empty": "Tiêu đề không được để trống.",
  "Email is required": "Vui lòng nhập địa chỉ email.",
  "Email cannot be empty": "Địa chỉ email không được để trống.",
  "Email must be a valid email address": "Email phải là địa chỉ email hợp lệ.",
  "Secondary Email must be a valid email address":
    "Email phụ phải là địa chỉ email hợp lệ.",
  "Email subject is required": "Vui lòng nhập tiêu đề email.",
  "Email body is required": "Vui lòng nhập nội dung email.",
  "Currency is required": "Vui lòng chọn đơn vị tiền tệ.",
  "Currency must be a 3-letter code": "Mã tiền tệ phải gồm 3 ký tự.",
  "Invalid currency": "Đơn vị tiền tệ không hợp lệ.",
  "Deal value must be a non-negative number":
    "Giá trị cơ hội phải là số không âm.",
  "Date must be a valid date": "Ngày không hợp lệ.",
  "Expected Close Date must be a valid date":
    "Ngày dự kiến chốt không hợp lệ.",
  "End Date must be after Start Date": "Ngày kết thúc phải sau ngày bắt đầu.",
  "End must be after Start": "Thời điểm kết thúc phải sau thời điểm bắt đầu.",
  "emailOptOut must be a boolean": "Tùy chọn từ chối email không hợp lệ.",
  "entityId is required": "Thiếu mã định danh bản ghi.",
  "entityId must be a valid record identifier":
    "Mã định danh bản ghi không hợp lệ.",
  "entityType is required when entityId is provided":
    "Cần chỉ định loại bản ghi khi cung cấp mã bản ghi.",
  "Invalid entityType": "Loại bản ghi không hợp lệ.",
  "Invalid Account Type": "Loại tổ chức không hợp lệ.",
  "Invalid account type value": "Giá trị loại tổ chức không hợp lệ.",
  "Invalid Call Direction": "Chiều cuộc gọi không hợp lệ.",
  "Invalid Campaign Status": "Trạng thái chiến dịch không hợp lệ.",
  "Invalid campaign status value": "Giá trị trạng thái chiến dịch không hợp lệ.",
  "Invalid Campaign Type": "Loại chiến dịch không hợp lệ.",
  "Invalid campaign type value": "Giá trị loại chiến dịch không hợp lệ.",
  "Invalid Contact Status": "Trạng thái liên hệ không hợp lệ.",
  "Invalid contact status value": "Giá trị trạng thái liên hệ không hợp lệ.",
  "Invalid Deal Stage": "Giai đoạn cơ hội không hợp lệ.",
  "Invalid deal stage value": "Giá trị giai đoạn cơ hội không hợp lệ.",
  "Invalid Lead Source": "Nguồn khách hàng tiềm năng không hợp lệ.",
  "Invalid lead source value": "Giá trị nguồn khách hàng không hợp lệ.",
  "Invalid Lead Status": "Trạng thái khách hàng tiềm năng không hợp lệ.",
  "Invalid lead status value": "Giá trị trạng thái khách hàng không hợp lệ.",
  "Invalid lead rating value": "Giá trị xếp hạng khách hàng không hợp lệ.",
  "Invalid Rating": "Xếp hạng không hợp lệ.",
  "Invalid Priority": "Mức ưu tiên không hợp lệ.",
  "Invalid priority value": "Giá trị mức ưu tiên không hợp lệ.",
  "Invalid Status": "Trạng thái không hợp lệ.",
  "Invalid status value": "Giá trị trạng thái không hợp lệ.",
  "Select at least one account or enable selectAllMatching":
    "Vui lòng chọn ít nhất một tổ chức hoặc chọn tất cả kết quả phù hợp.",
  "Select at least one campaign or enable selectAllMatching":
    "Vui lòng chọn ít nhất một chiến dịch hoặc chọn tất cả kết quả phù hợp.",
  "Select at least one contact or enable selectAllMatching":
    "Vui lòng chọn ít nhất một liên hệ hoặc chọn tất cả kết quả phù hợp.",
  "Select at least one deal or enable selectAllMatching":
    "Vui lòng chọn ít nhất một cơ hội hoặc chọn tất cả kết quả phù hợp.",
  "Select at least one lead or enable selectAllMatching":
    "Vui lòng chọn ít nhất một khách hàng tiềm năng hoặc chọn tất cả kết quả phù hợp.",
  "Select at least one record or enable selectAllMatching":
    "Vui lòng chọn ít nhất một bản ghi hoặc chọn tất cả kết quả phù hợp.",

  // Global exception filter & infrastructure fallbacks
  "Resource already exists": "Dữ liệu này đã tồn tại.",
  "Resource not found": "Không tìm thấy dữ liệu yêu cầu.",
  "Referenced record does not exist": "Bản ghi được liên kết không tồn tại.",
  "Invalid request data": "Dữ liệu yêu cầu không hợp lệ.",
  "Invalid JSON request body": "Định dạng dữ liệu gửi lên không hợp lệ.",
  "Email delivery is not configured.": "Chưa cấu hình dịch vụ gửi email.",
  "Email subject must be a string": "Tiêu đề email phải là chuỗi ký tự.",
  "Email body must be a string": "Nội dung email phải là chuỗi ký tự.",
  "Email must be a string": "Email phải là chuỗi ký tự.",
  "Invalid file upload": "Tệp tải lên không hợp lệ.",
  "Request payload is too large": "Dữ liệu gửi lên vượt quá dung lượng cho phép.",
  "Service is temporarily unavailable. Please try again.":
    "Dịch vụ tạm thời gián đoạn. Vui lòng thử lại sau giây lát.",
  "Something went wrong on our end. Please try again.":
    "Hệ thống đang gặp sự cố. Vui lòng thử lại sau.",
  "sortOrder must be asc or desc": "Thứ tự sắp xếp phải là tăng dần hoặc giảm dần.",
  "Value must be a string": "Giá trị phải là chuỗi ký tự.",
  "All email addresses must be strings": "Tất cả địa chỉ email phải là chuỗi ký tự.",
  "targetMemberId must be a string": "Mã thành viên nhận quyền sở hữu phải là chuỗi ký tự.",
  "organizationRoleId must be a string": "Mã vai trò tổ chức phải là chuỗi ký tự.",
  "Widget config must be an object": "Cấu hình thành phần phải là một đối tượng.",
  "Invalid widget aggregation": "Cách tổng hợp của thành phần không hợp lệ.",
  "Invalid widget unit": "Đơn vị hiển thị của thành phần không hợp lệ.",
  "Invalid widget filter values": "Giá trị bộ lọc của thành phần không hợp lệ.",
  "Invalid widget limit": "Giới hạn hiển thị của thành phần không hợp lệ.",
  "Invalid widget config field": "Trường cấu hình thành phần không hợp lệ.",
  "Invalid widget field": "Trường dữ liệu thành phần không hợp lệ.",

};

function formatLimitBytes(bytes: number): string {
  const gb = 1024 * 1024 * 1024;
  if (bytes >= gb) {
    const val = bytes / gb;
    return `${Number.isInteger(val) ? val : val.toFixed(1)} GB`;
  }
  return `${Math.round(bytes / (1024 * 1024))} MB`;
}

function translateStructuredPlanError(
  record: Record<string, unknown>,
  locale: LocaleCode,
): string | null {
  if (locale !== "vi") return null;

  if (record.code === "PLAN_UPGRADE_REQUIRED") {
    const feature =
      typeof record.feature === "string"
        ? (FEATURE_LABELS_VI[record.feature] ?? record.feature)
        : "Tính năng này";
    const requiredPlan =
      typeof record.requiredPlan === "string"
        ? (PLAN_NAMES_VI[record.requiredPlan] ?? record.requiredPlan)
        : "cao hơn";
    return `${feature} có sẵn từ gói ${requiredPlan} trở lên.`;
  }

  if (record.code === "PLAN_LIMIT_REACHED") {
    const plan =
      typeof record.currentPlan === "string"
        ? (PLAN_NAMES_VI[record.currentPlan] ?? record.currentPlan)
        : "hiện tại";
    const limit = typeof record.limit === "number" ? record.limit : null;
    if (record.limitKey === "maxMembers" && limit !== null) {
      return `Gói ${plan} hỗ trợ tối đa ${limit} thành viên (bao gồm lời mời đang chờ). Vui lòng nâng cấp gói để thêm thành viên.`;
    }
    if (record.limitKey === "maxRecords" && limit !== null) {
      return `Gói ${plan} hỗ trợ tối đa ${limit.toLocaleString("vi-VN")} bản ghi CRM. Vui lòng nâng cấp gói để thêm bản ghi.`;
    }
    if (record.limitKey === "maxStorageBytes" && limit !== null) {
      return `Tệp này vượt quá giới hạn dung lượng lưu trữ ${formatLimitBytes(limit)} của gói ${plan}. Vui lòng nâng cấp gói để có thêm dung lượng.`;
    }
    if (record.limitKey === "maxCustomDashboards" && limit !== null) {
      return `Gói ${plan} hỗ trợ tối đa ${limit} bảng điều khiển phân tích tùy chỉnh. Nâng cấp lên gói Scale để không giới hạn.`;
    }
  }

  return null;
}

function translateDynamicViMessage(message: string): string | null {
  const exact = EXACT_VI_ERRORS[message];
  if (exact) return exact;

  let match = /^Missing required permission:\s*(.+)$/i.exec(message);
  if (match) {
    return `Bạn thiếu quyền bắt buộc: ${match[1]}.`;
  }

  match = /^Field "(.+)" is not allowed for mass update$/i.exec(message);
  if (match) {
    return `Trường "${match[1]}" không hỗ trợ cập nhật hàng loạt.`;
  }

  match = /^"(.+)" is already a member of this organization$/i.exec(message);
  if (match) {
    return `"${match[1]}" đã là thành viên của tổ chức này.`;
  }

  match = /^An active invitation has already been sent to "(.+)"\./i.exec(
    message,
  );
  if (match) {
    return `Đã có lời mời đang hoạt động gửi tới "${match[1]}". Hãy gửi lại hoặc thu hồi lời mời cũ trước.`;
  }

  match = /^A role named "(.+)" already exists$/i.exec(message);
  if (match) {
    return `Đã tồn tại vai trò mang tên "${match[1]}".`;
  }

  match = /^Tenant slug "(.+)" is already taken$/i.exec(message);
  if (match) {
    return `Mã định danh tổ chức "${match[1]}" đã được sử dụng.`;
  }

  match = /^Unsupported language(?: locale)? "(.+)"$/i.exec(message);
  if (match) {
    return `Ngôn ngữ "${match[1]}" không được hỗ trợ.`;
  }

  match = /^Unsupported currency "(.+)"$/i.exec(message);
  if (match) {
    return `Đơn vị tiền tệ "${match[1]}" không được hỗ trợ.`;
  }

  match = /^Invalid IANA timezone "(.+)"$/i.exec(message);
  if (match) {
    return `Múi giờ "${match[1]}" không hợp lệ.`;
  }

  match = /^Unsupported date format "(.+)"$/i.exec(message);
  if (match) {
    return `Định dạng ngày "${match[1]}" không được hỗ trợ.`;
  }

  match = /^Unsupported time format "(.+)"$/i.exec(message);
  if (match) {
    return `Định dạng giờ "${match[1]}" không được hỗ trợ.`;
  }

  match = /^Invalid role "(.+)"$/i.exec(message);
  if (match) {
    return `Vai trò "${match[1]}" không hợp lệ.`;
  }

  match = /^Invalid status "(.+)"$/i.exec(message);
  if (match) {
    return `Trạng thái "${match[1]}" không hợp lệ.`;
  }

  match = /^Name must be (\d+) characters or fewer$/i.exec(message);
  if (match) {
    return `Tên tối đa ${match[1]} ký tự.`;
  }

  match = /^You can invite at most (\d+) people at once$/i.exec(message);
  if (match) {
    return `Bạn chỉ có thể mời tối đa ${match[1]} người mỗi lần.`;
  }

  match = /^expiresInDays must be an integer between (\d+) and (\d+)$/i.exec(
    message,
  );
  if (match) {
    return `Số ngày hết hạn phải là số nguyên từ ${match[1]} đến ${match[2]}.`;
  }

  match = /^(.+) must be a non-negative number$/i.exec(message);
  if (match) {
    return `${match[1]} phải là số không âm.`;
  }

  match = /^(.+) must be a valid identifier$/i.exec(message);
  if (match) {
    return `${match[1]} không phải mã định danh hợp lệ.`;
  }

  match = /^([a-z]+) not found$/i.exec(message);
  if (match) {
    const label = ENTITY_NAMES_VI[match[1].toLowerCase()];
    if (label) return `Không tìm thấy ${label.toLowerCase()}.`;
  }

  match = /^Password must be at least (\d+) characters/i.exec(message);
  if (match) {
    return `Mật khẩu phải có ít nhất ${match[1]} ký tự.`;
  }

  match = /^Password must be at most (\d+) characters/i.exec(message);
  if (match) {
    return `Mật khẩu tối đa ${match[1]} ký tự.`;
  }

  match = /^Invalid widget config field "(.+)"$/i.exec(message);
  if (match) {
    return `Trường cấu hình thành phần "${match[1]}" không hợp lệ.`;
  }

  match = /^Invalid widget field "(.+)"$/i.exec(message);
  if (match) {
    return `Trường dữ liệu thành phần "${match[1]}" không hợp lệ.`;
  }

  match = /^Invalid widget config (.+)$/i.exec(message);
  if (match) {
    return `Cấu hình thành phần "${match[1]}" không hợp lệ.`;
  }

  return null;
}

export function fallbackStatusMessage(
  status: number,
  kind: ApiErrorFallbackKind,
  locale: LocaleCode = getActiveLocale(),
): string {
  if (locale === "vi") {
    if (status === 401) {
      return "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.";
    }
    if (status === 403) {
      return "Bạn không có quyền thực hiện thao tác này.";
    }
    if (status === 404) {
      return "Không tìm thấy dữ liệu yêu cầu.";
    }
    if (status === 413) {
      return "Tệp tải lên vượt quá dung lượng cho phép.";
    }
    if (status === 429) {
      return "Bạn gửi quá nhiều yêu cầu. Vui lòng thử lại sau giây lát.";
    }
    if (status >= 500) {
      return "Máy chủ đang gặp sự cố. Vui lòng thử lại sau.";
    }
    if (kind === "upload") return `Tải tệp lên thất bại (${status}).`;
    if (kind === "download") return `Tải tệp xuống thất bại (${status}).`;
    if (kind === "export") return `Xuất dữ liệu thất bại (${status}).`;
    return `Yêu cầu thất bại (${status}).`;
  }

  if (kind === "upload") return `Upload failed (${status})`;
  if (kind === "download") return `Download failed (${status})`;
  if (kind === "export") return `Export failed (${status})`;
  return `Request failed (${status})`;
}

export function localizeApiErrorPayload(
  payload: unknown,
  status: number,
  kind: ApiErrorFallbackKind = "request",
  locale: LocaleCode = getActiveLocale(),
): { message: string; code?: string } {
  const fallback = fallbackStatusMessage(status, kind, locale);
  if (!payload || typeof payload !== "object") {
    return { message: fallback };
  }

  const record = payload as Record<string, unknown>;
  const code = typeof record.code === "string" ? record.code : undefined;

  const structured = translateStructuredPlanError(record, locale);
  if (structured) {
    return { message: structured, code };
  }

  let rawMessage: string | null = null;
  if (typeof record.message === "string") {
    rawMessage = record.message;
  } else if (
    Array.isArray(record.message) &&
    typeof record.message[0] === "string"
  ) {
    rawMessage = record.message[0];
  }

  if (!rawMessage) {
    return { message: fallback, code };
  }

  if (locale === "vi") {
    const translated = translateDynamicViMessage(rawMessage);
    return { message: translated ?? rawMessage, code };
  }

  return { message: rawMessage, code };
}

export function localizeNetworkError(
  error: unknown,
  locale: LocaleCode = getActiveLocale(),
): Error {
  if (error instanceof DOMException && error.name === "AbortError") {
    return error;
  }
  if (error instanceof Error && error.name === "AbortError") {
    return error;
  }
  if (error instanceof TypeError) {
    return new Error(
      locale === "vi"
        ? "Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại."
        : "Could not reach the server. Check your connection and try again.",
    );
  }
  return error instanceof Error ? error : new Error(String(error));
}

export function getErrorMessage(
  error: unknown,
  fallbackEn: string,
  fallbackVi: string,
  locale: LocaleCode = getActiveLocale(),
): string {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  return locale === "vi" ? fallbackVi : fallbackEn;
}
