import { LEGAL_CONFIG } from "./legal-config";

export interface LegalSection {
  id: string;
  heading: string;
  paragraphs?: readonly string[];
  bullets?: readonly string[];
}

export interface LegalDocumentContent {
  title: string;
  subtitle: string;
  sections: readonly LegalSection[];
}

export type LegalDocKey = "notice" | "terms" | "privacy" | "billing";

const EN_DOCS: Record<LegalDocKey, LegalDocumentContent> = {
  notice: {
    title: "Legal notice & data processing terms",
    subtitle:
      "Operator disclosures required under Vietnam e-commerce regulations (Decree 52/2013/ND-CP and Decree 85/2021/ND-CP) and B2B data processing responsibilities under Vietnam's Law on Personal Data Protection.",
    sections: [
      {
        id: "operator",
        heading: "1. Service operator identification",
        paragraphs: [
          `${LEGAL_CONFIG.brandName} is operated by ${LEGAL_CONFIG.entityName}. Official business identification details are published below and in the footer of every legal document in accordance with Vietnamese e-commerce disclosure rules.`,
        ],
        bullets: [
          `Registered entity: ${LEGAL_CONFIG.entityName}`,
          `Enterprise / Tax Code (MST): ${LEGAL_CONFIG.taxCode}`,
          `Legal representative: ${LEGAL_CONFIG.legalRepresentative}`,
          `Head office address: ${LEGAL_CONFIG.address}`,
          `Contact phone: ${LEGAL_CONFIG.phone}`,
          `Legal & compliance email: ${LEGAL_CONFIG.legalEmail}`,
          `Personal data protection contact: ${LEGAL_CONFIG.dpoEmail}`,
        ],
      },
      {
        id: "b2b-dpa",
        heading: "2. B2B Data Processing Addendum (Controller vs. Processor)",
        paragraphs: [
          "When a business workspace uses Velora CRM to store leads, contacts, accounts, deals, activities, notes, or documents, the customer organization acts as the Data Controller and Velora acts as the Data Processor for that workspace data.",
        ],
        bullets: [
          "Customer (Data Controller) is responsible for establishing a lawful basis and obtaining required consent from its own contacts, leads, and employees before uploading their personal data into Velora CRM.",
          "Velora (Data Processor) processes workspace CRM records solely to deliver, secure, back up, and support the subscribed service, and never sells or shares customer CRM records with third-party marketers.",
          "Velora implements tenant-isolated storage, role-based access controls, encryption in transit, and audit logging on eligible tiers to help customers meet security obligations.",
          "Upon workspace termination or written deletion request, Velora deletes or anonymizes customer workspace data within 30 days unless a longer retention period is required by Vietnamese tax, accounting, or cybersecurity law.",
        ],
      },
      {
        id: "cybersecurity",
        heading: "3. Cybersecurity and statutory cooperation",
        paragraphs: [
          "Velora maintains access logs, security controls, and incident response procedures aligned with Vietnam's Law on Cybersecurity, Decree 53/2022/ND-CP, and the Law on Personal Data Protection (effective January 1, 2026).",
          "Where required by valid legal order from competent Vietnamese authorities, we comply in accordance with applicable statutory procedures and notify the affected customer unless legally prohibited.",
        ],
      },
    ],
  },
  terms: {
    title: "Terms of service",
    subtitle:
      "Rules governing access to and use of Velora CRM workspaces, subscription plans, and customer data.",
    sections: [
      {
        id: "scope",
        heading: "1. Acceptance and service scope",
        paragraphs: [
          `These Terms of Service form a binding agreement between your organization and ${LEGAL_CONFIG.entityName} governing your use of ${LEGAL_CONFIG.brandName}. By creating an account, accepting a workspace invitation, or subscribing to a paid plan, you confirm you have authority to bind your organization.`,
        ],
      },
      {
        id: "accounts",
        heading: "2. Workspaces, seats, and account security",
        bullets: [
          "Workspace owners and administrators are responsible for managing team invitations, roles, and access revocations.",
          "Each user account is personal and may not be shared simultaneously across multiple individuals to circumvent plan seat limits.",
          "You must keep credentials confidential and notify us promptly at " +
            LEGAL_CONFIG.legalEmail +
            " if you suspect unauthorized access.",
        ],
      },
      {
        id: "plans",
        heading: "3. Subscription tiers and usage limits",
        paragraphs: [
          "Velora CRM offers Starter (free), Growth, and Scale plans with documented limits on team members, CRM records, document storage, custom analytics dashboards, and gated modules.",
        ],
        bullets: [
          "Attempts to bypass tier limits, manipulate billing flows, or abuse automated requests may result in suspension of the workspace.",
          "If a paid period ends without renewal, the workspace reverts to the Starter tier. Existing records remain readable, while creating new records or using paid-only features requires staying within Starter limits or renewing.",
        ],
      },
      {
        id: "ownership",
        heading: "4. Customer data ownership and acceptable use",
        bullets: [
          "Your organization retains full ownership of all CRM records, notes, and documents uploaded to your workspace.",
          "You must not upload unlawful content, malware, spam lists collected without consent, or prohibited categories of sensitive personal data without appropriate safeguards.",
          "Mass email and campaign features must comply with Vietnam's anti-spam regulations (Decree 91/2020/ND-CP) and applicable recipient opt-out rights.",
        ],
      },
      {
        id: "availability",
        heading: "5. Availability, liability, and governing law",
        paragraphs: [
          "We strive to keep the service reliable and perform maintenance with minimal disruption, but do not guarantee uninterrupted operation. Except where prohibited by law, our aggregate liability for claims arising in any 12-month period is capped at the subscription fees paid by your workspace during that period.",
          "These Terms are governed by the laws of the Socialist Republic of Vietnam. Disputes will first be resolved through good-faith negotiation; if unresolved within 30 days, either party may submit the dispute to a competent court in Vietnam.",
        ],
      },
    ],
  },
  privacy: {
    title: "Privacy & personal data protection policy",
    subtitle:
      "How we collect, process, protect, and store personal data in compliance with Vietnam's Law on Personal Data Protection (effective January 1, 2026) and Decree 13/2023/ND-CP.",
    sections: [
      {
        id: "roles",
        heading: "1. Controller and processor roles",
        bullets: [
          `Data Controller: ${LEGAL_CONFIG.entityName} acts as Data Controller for account registration details, login sessions, workspace administration, support messages, and billing records.`,
          "Data Processor: For customer contact lists, leads, deals, notes, and uploaded files stored inside a workspace, the subscribing business is the Data Controller and Velora acts solely as Data Processor.",
        ],
      },
      {
        id: "categories",
        heading: "2. Categories of personal data processed",
        bullets: [
          "Basic personal data: full name, business email address, phone number, job title, department, profile photo, preferred language, IP address, and authentication/session logs.",
          "Billing metadata: organization billing contact, tax ID (MST) for e-invoices, payment reference, subscription plan, and transaction status. Full payment card numbers are processed directly by payment gateways and are never stored by Velora.",
          "Sensitive personal data: Velora does not require sensitive personal data (such as national ID numbers, health records, or biometrics) to operate the CRM. Customers should not store regulated sensitive personal data in free-text fields unless they hold explicit lawful consent.",
        ],
      },
      {
        id: "purposes",
        heading: "3. Specific purposes of processing",
        bullets: [
          "Authenticating users, enforcing workspace permissions, and delivering requested CRM functionality.",
          "Processing paid subscriptions, verifying bank transfers, and issuing statutory electronic invoices.",
          "Detecting security anomalies, preventing abuse, and maintaining audit trails.",
          "Providing customer support and sending transactional service notices (such as invitations or billing receipts).",
        ],
      },
      {
        id: "sharing",
        heading: "4. Third-party processors and cross-border transfers",
        paragraphs: [
          "We share personal data only with vetted infrastructure and payment providers strictly necessary to run the service (such as cloud hosting, transactional email, MoMo, or Stripe). We do not sell personal data.",
          "If cloud infrastructure or third-party payment processors store or process data outside Vietnam, cross-border transfers are protected by contractual security safeguards and documented in accordance with Vietnam's Personal Data Protection Law and Ministry of Public Security (MPS) impact assessment requirements.",
        ],
      },
      {
        id: "retention",
        heading: "5. Retention and breach notification",
        bullets: [
          "Account and workspace data is retained while your workspace remains active and deleted or anonymized within 30 days after confirmed termination, except billing/invoice records retained as required by Vietnam's Law on Accounting (typically 10 years) and security logs retained under Decree 53/2022/ND-CP (minimum 24 months where applicable).",
          "In the event of a personal data breach affecting your data, we will investigate immediately and notify the competent Vietnamese authority and affected parties within 72 hours of discovery as required by law.",
        ],
      },
      {
        id: "rights",
        heading: "6. Your rights as a data subject",
        paragraphs: [
          "Under Vietnam's Law on Personal Data Protection, you have the right to be informed, give or withdraw consent, access and correct your personal data, request deletion, restrict or object to processing, request a copy of your data, and lodge complaints or seek remedies under law.",
          `To exercise your rights or withdraw consent, email ${LEGAL_CONFIG.dpoEmail}. Verified requests are fulfilled within 72 hours (or the statutory timeframe where legal exceptions apply). Note that withdrawing consent for core account data may require closing your account.`,
        ],
      },
    ],
  },
  billing: {
    title: "Payment, delivery, cancellation & refund policy",
    subtitle:
      "Transparent rules on subscription pricing, payment methods, digital provisioning, electronic invoices, and refunds under Decree 52/2013/ND-CP, Decree 85/2021/ND-CP, and Decree 70/2025/ND-CP.",
    sections: [
      {
        id: "pricing",
        heading: "1. Pricing and currency",
        bullets: [
          "All subscription plans (Starter, Growth, Scale) and limits are displayed publicly before checkout with no hidden per-seat fees.",
          "Domestic transactions within Vietnam are quoted and settled in Vietnamese Dong (VND) in compliance with Vietnam's foreign exchange regulations. USD pricing applies only to international card payments.",
        ],
      },
      {
        id: "methods",
        heading: "2. Payment methods and transaction security",
        bullets: [
          "Bank transfer (VietQR / domestic VND transfer): transfer the exact amount with the generated reference code and mark the transfer sent; our billing team verifies receipt before activating the plan.",
          "MoMo e-wallet: redirects to MoMo's encrypted gateway and activates automatically upon signed payment confirmation.",
          "International card (Stripe): processed over TLS on Stripe's PCI-DSS compliant checkout; Velora never sees or stores your card number or CVV.",
        ],
      },
      {
        id: "delivery",
        heading: "3. Digital service delivery (provisioning)",
        bullets: [
          "Because Velora CRM is cloud-delivered software, no physical shipping applies.",
          "MoMo and card subscriptions activate automatically within seconds of confirmed payment.",
          "Domestic bank transfers are verified and activated within 1 business day (typically within 1–4 business hours during Vietnam business days, Monday–Friday).",
        ],
      },
      {
        id: "invoices",
        heading: "4. Electronic invoices (VAT / e-invoice)",
        paragraphs: [
          `Electronic invoices are issued in accordance with Decree 123/2020/ND-CP and Decree 70/2025/ND-CP for all confirmed paid subscriptions. To receive a company e-invoice, provide your organization's legal name, Tax Code (MST), registered address, and invoice email to ${LEGAL_CONFIG.legalEmail} within the billing month.`,
        ],
      },
      {
        id: "refunds",
        heading: "5. Cancellation and refund policy",
        bullets: [
          "Cancel anytime: workspace administrators can cancel renewal from Organization → Billing. Paid access continues until the end of the already-paid billing cycle, after which the workspace reverts to Starter.",
          "Eligible refunds: we issue a full refund within 7–14 business days for verified duplicate charges, erroneous bank overpayments, unauthorized billing errors, or extended unresolved service outages caused by us.",
          "Non-refundable periods: partially used monthly or yearly periods after normal activation are generally non-refundable, except where required by Vietnamese consumer protection law.",
          `For billing disputes or refund requests, contact ${LEGAL_CONFIG.legalEmail} or ${LEGAL_CONFIG.phone} with your payment reference code.`,
        ],
      },
    ],
  },
};

const VI_DOCS: Record<LegalDocKey, LegalDocumentContent> = {
  notice: {
    title: "Thông tin pháp lý & Thỏa thuận xử lý dữ liệu",
    subtitle:
      "Thông tin công bố của đơn vị vận hành theo Nghị định 52/2013/NĐ-CP, Nghị định 85/2021/NĐ-CP và phân định trách nhiệm xử lý dữ liệu B2B theo Luật Bảo vệ dữ liệu cá nhân.",
    sections: [
      {
        id: "operator",
        heading: "1. Thông tin đơn vị vận hành dịch vụ",
        paragraphs: [
          `${LEGAL_CONFIG.brandName} được vận hành bởi ${LEGAL_CONFIG.entityName}. Thông tin nhận diện pháp lý được công bố công khai theo quy định về thương mại điện tử tại Việt Nam.`,
        ],
        bullets: [
          `Tên đơn vị đăng ký: ${LEGAL_CONFIG.entityName}`,
          `Mã số doanh nghiệp / Mã số thuế (MST): ${LEGAL_CONFIG.taxCode}`,
          `Người đại diện theo pháp luật: ${LEGAL_CONFIG.legalRepresentative}`,
          `Địa chỉ trụ sở chính: ${LEGAL_CONFIG.address}`,
          `Điện thoại liên hệ: ${LEGAL_CONFIG.phone}`,
          `Email pháp lý & hỗ trợ: ${LEGAL_CONFIG.legalEmail}`,
          `Đầu mối bảo vệ dữ liệu cá nhân: ${LEGAL_CONFIG.dpoEmail}`,
        ],
      },
      {
        id: "b2b-dpa",
        heading: "2. Thỏa thuận xử lý dữ liệu B2B (Bên kiểm soát & Bên xử lý)",
        paragraphs: [
          "Khi doanh nghiệp sử dụng Velora CRM để lưu trữ khách hàng tiềm năng, liên hệ, tài khoản công ty, cơ hội bán hàng, ghi chú hoặc tài liệu, doanh nghiệp khách hàng là Bên kiểm soát dữ liệu cá nhân và Velora là Bên xử lý dữ liệu cá nhân đối với dữ liệu trong không gian làm việc đó.",
        ],
        bullets: [
          "Khách hàng (Bên kiểm soát dữ liệu) chịu trách nhiệm đảm bảo cơ sở pháp lý và sự đồng ý hợp lệ của chủ thể dữ liệu trước khi tải dữ liệu lên Velora CRM.",
          "Velora (Bên xử lý dữ liệu) chỉ xử lý dữ liệu CRM nhằm cung cấp, bảo mật, sao lưu và hỗ trợ dịch vụ theo gói đăng ký; tuyệt đối không bán hoặc chia sẻ dữ liệu khách hàng cho bên thứ ba vì mục đích tiếp thị.",
          "Velora áp dụng cơ chế cô lập dữ liệu theo tổ chức, phân quyền truy cập, mã hóa đường truyền và nhật ký kiểm toán trên các gói phù hợp.",
          "Khi chấm dứt sử dụng hoặc có yêu cầu xóa hợp lệ, Velora xóa hoặc ẩn danh dữ liệu trong vòng 30 ngày trừ trường hợp pháp luật thuế, kế toán hoặc an ninh mạng yêu cầu lưu trữ lâu hơn.",
        ],
      },
      {
        id: "cybersecurity",
        heading: "3. An ninh mạng và phối hợp theo quy định pháp luật",
        paragraphs: [
          "Velora duy trì nhật ký truy cập, biện pháp bảo vệ kỹ thuật và quy trình ứng phó sự cố phù hợp với Luật An ninh mạng, Nghị định 53/2022/NĐ-CP và Luật Bảo vệ dữ liệu cá nhân (có hiệu lực từ ngày 01/01/2026).",
          "Khi có yêu cầu hợp pháp bằng văn bản từ cơ quan nhà nước có thẩm quyền tại Việt Nam, chúng tôi thực hiện đúng trình tự pháp luật và thông báo cho khách hàng liên quan trừ khi pháp luật cấm tiết lộ.",
        ],
      },
    ],
  },
  terms: {
    title: "Điều khoản sử dụng",
    subtitle:
      "Quy định về quyền và nghĩa vụ khi đăng ký, truy cập và sử dụng phần mềm Velora CRM.",
    sections: [
      {
        id: "scope",
        heading: "1. Chấp thuận và phạm vi dịch vụ",
        paragraphs: [
          `Điều khoản sử dụng này là thỏa thuận pháp lý giữa tổ chức của bạn và ${LEGAL_CONFIG.entityName} về việc sử dụng ${LEGAL_CONFIG.brandName}. Khi tạo tài khoản, chấp nhận lời mời tham gia tổ chức hoặc đăng ký gói trả phí, bạn xác nhận có đủ thẩm quyền đại diện tổ chức.`,
        ],
      },
      {
        id: "accounts",
        heading: "2. Tài khoản, thành viên và bảo mật",
        bullets: [
          "Chủ sở hữu và quản trị viên tổ chức chịu trách nhiệm quản lý lời mời, phân quyền và thu hồi quyền truy cập của nhân sự.",
          "Mỗi tài khoản chỉ dành cho một cá nhân, không dùng chung tài khoản để vượt giới hạn thành viên của gói dịch vụ.",
          `Bạn có trách nhiệm bảo mật thông tin đăng nhập và thông báo ngay qua ${LEGAL_CONFIG.legalEmail} nếu phát hiện truy cập trái phép.`,
        ],
      },
      {
        id: "plans",
        heading: "3. Gói dịch vụ và hạn mức sử dụng",
        paragraphs: [
          "Velora CRM cung cấp các gói Starter (miễn phí), Growth và Scale với hạn mức minh bạch về số thành viên, bản ghi CRM, dung lượng lưu trữ tài liệu, bảng phân tích tùy chỉnh và tính năng nâng cao.",
        ],
        bullets: [
          "Mọi hành vi cố tình vượt hạn mức gói, gian lận xác nhận thanh toán hoặc lạm dụng hệ thống có thể dẫn đến tạm khóa không gian làm việc.",
          "Khi chu kỳ trả phí kết thúc mà không gia hạn, tổ chức tự động chuyển về gói Starter. Dữ liệu hiện có vẫn được giữ nguyên để xem, nhưng việc tạo mới vượt hạn mức hoặc dùng tính năng trả phí yêu cầu gia hạn.",
        ],
      },
      {
        id: "ownership",
        heading: "4. Quyền sở hữu dữ liệu và sử dụng hợp lệ",
        bullets: [
          "Tổ chức của bạn giữ toàn bộ quyền sở hữu đối với mọi dữ liệu CRM, ghi chú và tài liệu đã tải lên.",
          "Nghiêm cấm tải lên nội dung vi phạm pháp luật, mã độc, danh sách thư rác không có sự đồng ý hoặc dữ liệu nhạy cảm trái quy định.",
          "Việc sử dụng tính năng gửi email hàng loạt và chiến dịch phải tuân thủ Nghị định 91/2020/NĐ-CP về chống tin nhắn rác, thư điện tử rác và quyền từ chối nhận tin.",
        ],
      },
      {
        id: "availability",
        heading: "5. Giới hạn trách nhiệm và luật áp dụng",
        paragraphs: [
          "Chúng tôi nỗ lực duy trì hệ thống ổn định, tuy nhiên không cam kết dịch vụ hoàn toàn không gián đoạn trong trường hợp bảo trì hoặc sự cố bất khả kháng. Trong phạm vi pháp luật cho phép, tổng trách nhiệm bồi thường trong bất kỳ chu kỳ 12 tháng nào không vượt quá tổng phí dịch vụ tổ chức đã thanh toán trong chu kỳ đó.",
          "Điều khoản này được điều chỉnh bởi pháp luật nước Cộng hòa Xã hội Chủ nghĩa Việt Nam. Mọi tranh chấp ưu tiên giải quyết qua thương lượng trong 30 ngày trước khi đưa ra Tòa án có thẩm quyền tại Việt Nam.",
        ],
      },
    ],
  },
  privacy: {
    title: "Chính sách bảo vệ dữ liệu cá nhân",
    subtitle:
      "Quy định thu thập, xử lý, lưu trữ và bảo vệ dữ liệu cá nhân tuân thủ Luật Bảo vệ dữ liệu cá nhân (hiệu lực từ 01/01/2026) và Nghị định 13/2023/NĐ-CP.",
    sections: [
      {
        id: "roles",
        heading: "1. Vai trò Kiểm soát dữ liệu và Xử lý dữ liệu",
        bullets: [
          `Bên kiểm soát dữ liệu: ${LEGAL_CONFIG.entityName} là Bên kiểm soát dữ liệu đối với thông tin tài khoản người dùng, phiên đăng nhập, quản trị tổ chức, yêu cầu hỗ trợ và hồ sơ thanh toán.`,
          "Bên xử lý dữ liệu: Đối với danh sách khách hàng, liên hệ, cơ hội bán hàng, ghi chú và tệp tin do doanh nghiệp tải lên, doanh nghiệp là Bên kiểm soát dữ liệu và Velora chỉ đóng vai trò Bên xử lý dữ liệu theo chỉ thị hợp đồng.",
        ],
      },
      {
        id: "categories",
        heading: "2. Phân loại dữ liệu cá nhân được xử lý",
        bullets: [
          "Dữ liệu cá nhân cơ bản: họ tên, email công việc, số điện thoại, chức danh, phòng ban, ảnh đại diện, ngôn ngữ hiển thị, địa chỉ IP và nhật ký đăng nhập/đăng xuất.",
          "Thông tin thanh toán: thông tin xuất hóa đơn điện tử (tên doanh nghiệp, MST), mã tham chiếu giao dịch, gói dịch vụ và trạng thái thanh toán. Số thẻ thanh toán được xử lý trực tiếp bởi cổng thanh toán, Velora không lưu giữ.",
          "Dữ liệu cá nhân nhạy cảm: Velora không yêu cầu dữ liệu cá nhân nhạy cảm (như số CCCD, dữ liệu sức khỏe, sinh trắc học) để vận hành CRM. Khách hàng không nên lưu dữ liệu nhạy cảm nếu chưa đáp ứng điều kiện pháp lý và sự đồng ý rõ ràng.",
        ],
      },
      {
        id: "purposes",
        heading: "3. Mục đích xử lý dữ liệu",
        bullets: [
          "Xác thực tài khoản, thực thi phân quyền và cung cấp đầy đủ tính năng CRM.",
          "Xử lý đăng ký gói trả phí, đối soát chuyển khoản và xuất hóa đơn điện tử theo luật thuế.",
          "Phát hiện bất thường bảo mật, ngăn chặn lạm dụng và ghi nhận lịch sử kiểm toán.",
          "Hỗ trợ kỹ thuật và gửi thông báo giao dịch thiết yếu (lời mời tham gia tổ chức, xác nhận thanh toán).",
        ],
      },
      {
        id: "sharing",
        heading: "4. Chia sẻ với bên thứ ba và chuyển dữ liệu ra nước ngoài",
        paragraphs: [
          "Chúng tôi chỉ chia sẻ dữ liệu với các nhà cung cấp hạ tầng đám mây, email giao dịch và cổng thanh toán (MoMo, Stripe) cần thiết để vận hành dịch vụ. Chúng tôi không bán dữ liệu cá nhân.",
          "Trường hợp hạ tầng lưu trữ hoặc cổng thanh toán đặt ngoài lãnh thổ Việt Nam, việc chuyển dữ liệu ra nước ngoài tuân thủ các biện pháp bảo mật hợp đồng và nghĩa vụ đánh giá tác động theo Luật Bảo vệ dữ liệu cá nhân và hướng dẫn của Bộ Công an.",
        ],
      },
      {
        id: "retention",
        heading: "5. Thời gian lưu trữ và thông báo sự cố dữ liệu",
        bullets: [
          "Dữ liệu tài khoản và không gian làm việc được lưu trong suốt thời gian hoạt động và xóa/ẩn danh trong vòng 30 ngày sau khi chấm dứt, trừ chứng từ kế toán/hóa đơn lưu theo Luật Kế toán (10 năm) và nhật ký kỹ thuật theo Nghị định 53/2022/NĐ-CP (tối thiểu 24 tháng nếu thuộc diện áp dụng).",
          "Nếu xảy ra sự cố vi phạm dữ liệu cá nhân, chúng tôi xử lý khẩn cấp và thông báo tới cơ quan chức năng cùng các bên bị ảnh hưởng trong vòng 72 giờ kể từ khi phát hiện.",
        ],
      },
      {
        id: "rights",
        heading: "6. Quyền của chủ thể dữ liệu",
        paragraphs: [
          "Theo Luật Bảo vệ dữ liệu cá nhân, bạn có quyền được biết, quyền đồng ý và rút lại sự đồng ý, quyền truy cập và chỉnh sửa dữ liệu, quyền yêu cầu xóa dữ liệu, quyền hạn chế hoặc phản đối xử lý, quyền yêu cầu cung cấp dữ liệu và quyền khiếu nại, tố cáo, khởi kiện theo quy định pháp luật.",
          `Để thực hiện các quyền này, vui lòng gửi yêu cầu tới ${LEGAL_CONFIG.dpoEmail}. Các yêu cầu hợp lệ được xử lý trong vòng 72 giờ (trừ trường hợp pháp luật có quy định khác). Lưu ý rằng việc rút lại sự đồng ý đối với dữ liệu tài khoản cốt lõi có thể đồng nghĩa với việc đóng tài khoản.`,
        ],
      },
    ],
  },
  billing: {
    title: "Chính sách thanh toán, cung cấp dịch vụ & hoàn tiền",
    subtitle:
      "Quy định minh bạch về giá cước, phương thức thanh toán, cung cấp dịch vụ số, hóa đơn điện tử và hoàn tiền theo Nghị định 52/2013/NĐ-CP, Nghị định 85/2021/NĐ-CP và Nghị định 70/2025/NĐ-CP.",
    sections: [
      {
        id: "pricing",
        heading: "1. Biểu phí và đồng tiền thanh toán",
        bullets: [
          "Giá gói dịch vụ (Starter, Growth, Scale) và hạn mức sử dụng được niêm yết công khai trước khi thanh toán, không thu phí ẩn theo từng người dùng.",
          "Giao dịch trong lãnh thổ Việt Nam được niêm yết và thanh toán bằng Đồng Việt Nam (VND) theo quy định quản lý ngoại hối. Mức giá USD chỉ áp dụng cho thanh toán thẻ quốc tế ngoài lãnh thổ Việt Nam.",
        ],
      },
      {
        id: "methods",
        heading: "2. Phương thức thanh toán và bảo mật giao dịch",
        bullets: [
          "Chuyển khoản ngân hàng (VietQR / chuyển khoản VND): chuyển đúng số tiền cùng nội dung tham chiếu tự động; bộ phận thanh toán đối soát và kích hoạt gói dịch vụ.",
          "Ví điện tử MoMo: thực hiện trực tiếp qua cổng mã hóa của MoMo và tự động kích hoạt ngay khi có xác nhận hợp lệ.",
          "Thẻ quốc tế (Stripe): xử lý qua cổng thanh toán đạt chuẩn PCI-DSS của Stripe; Velora không thu thập hay lưu trữ số thẻ hoặc mã bảo mật CVV.",
        ],
      },
      {
        id: "delivery",
        heading: "3. Chính sách cung cấp dịch vụ (giao nhận dịch vụ số)",
        bullets: [
          "Velora CRM là phần mềm trực tuyến (SaaS), không phát sinh vận chuyển hàng hóa vật lý.",
          "Giao dịch qua MoMo và thẻ quốc tế được kích hoạt tự động trong vài giây sau khi thanh toán thành công.",
          "Giao dịch chuyển khoản ngân hàng được xác nhận và kích hoạt trong vòng 1 ngày làm việc (thường từ 1–4 giờ làm việc, Thứ Hai – Thứ Sáu).",
        ],
      },
      {
        id: "invoices",
        heading: "4. Xuất hóa đơn điện tử",
        paragraphs: [
          `Hóa đơn điện tử được lập và gửi tuân thủ Nghị định 123/2020/NĐ-CP và Nghị định 70/2025/NĐ-CP cho mọi giao dịch trả phí đã xác nhận. Để nhận hóa đơn công ty, vui lòng cung cấp tên pháp nhân, Mã số thuế (MST), địa chỉ đăng ký và email nhận hóa đơn tới ${LEGAL_CONFIG.legalEmail} trong tháng thanh toán.`,
        ],
      },
      {
        id: "refunds",
        heading: "5. Chính sách hủy gói và hoàn tiền",
        bullets: [
          "Hủy gia hạn bất cứ lúc nào tại mục Tổ chức → Thanh toán. Quyền lợi gói trả phí vẫn duy trì đến hết chu kỳ đã thanh toán, sau đó tự động chuyển về gói Starter.",
          "Trường hợp được hoàn tiền: hoàn 100% trong vòng 7–14 ngày làm việc đối với giao dịch bị trừ tiền trùng lặp, chuyển khoản thừa có đối soát, lỗi thu phí từ hệ thống hoặc gián đoạn dịch vụ nghiêm trọng kéo dài do lỗi của chúng tôi.",
          "Trường hợp không hoàn tiền: thời gian đã sử dụng một phần trong chu kỳ tháng hoặc năm sau khi gói đã kích hoạt bình thường không thuộc diện hoàn lại, trừ trường hợp pháp luật bảo vệ người tiêu dùng có quy định khác.",
          `Mọi khiếu nại thanh toán hoặc yêu cầu hoàn tiền vui lòng liên hệ ${LEGAL_CONFIG.legalEmail} hoặc ${LEGAL_CONFIG.phone} kèm mã tham chiếu giao dịch.`,
        ],
      },
    ],
  },
};

export function getLegalDocument(
  key: LegalDocKey,
  locale: string,
): LegalDocumentContent {
  return locale === "vi" ? VI_DOCS[key] : EN_DOCS[key];
}
