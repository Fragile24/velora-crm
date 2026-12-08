import type { LocaleCode } from "./locales";

export interface TranslationDictionary {
  "nav.overview": string;
  "nav.analytics": string;
  "nav.leads": string;
  "nav.contacts": string;
  "nav.accounts": string;
  "nav.deals": string;
  "nav.tasks": string;
  "nav.meetings": string;
  "nav.calls": string;
  "nav.campaigns": string;
  "nav.organization": string;
  "header.workspace": string;
  "header.actingAs": string;
  "header.newOrg": string;
  "home.kicker": string;
  "home.title": string;
  "home.subtitle": string;
  "home.modulesHeading": string;
  "home.modulesSubheading": string;
  "home.createLead": string;
  "home.orgHeading": string;
  "home.orgSubheading": string;
  "home.openOrg": string;
  "org.title": string;
  "org.subtitle": string;
  "org.tabs.general": string;
  "org.tabs.members": string;
  "org.tabs.invitations": string;
  "org.tabs.roles": string;
  "org.tabs.localization": string;
  "org.tabs.audit": string;
  "org.stats.activeMembers": string;
  "org.stats.pendingInvites": string;
  "org.stats.customRoles": string;
  "org.stats.language": string;
  "org.readonlyNotice": string;
  "org.general.title": string;
  "org.general.subtitle": string;
  "org.general.save": string;
  "org.general.createOrg": string;
  "org.members.title": string;
  "org.members.subtitle": string;
  "org.members.searchPlaceholder": string;
  "org.members.transferOwnership": string;
  "org.invites.title": string;
  "org.invites.subtitle": string;
  "org.invites.sendInvite": string;
  "org.invites.bulkInvite": string;
  "org.invites.copyLink": string;
  "org.invites.copied": string;
  "org.invites.resend": string;
  "org.invites.revoke": string;
  "org.roles.title": string;
  "org.roles.subtitle": string;
  "org.roles.createRole": string;
  "org.roles.savePermissions": string;
  "org.roles.systemBadge": string;
  "org.roles.customBadge": string;
  "org.localization.personalTitle": string;
  "org.localization.personalSubtitle": string;
  "org.localization.followOrg": string;
  "org.localization.orgTitle": string;
  "org.localization.orgSubtitle": string;
  "org.localization.previewTitle": string;
  "org.localization.save": string;
  "org.audit.title": string;
  "org.audit.subtitle": string;
  "org.audit.empty": string;
  "invite.title": string;
  "invite.subtitle": string;
  "invite.acceptCta": string;
  "invite.joining": string;
  "invite.expiredTitle": string;
  "invite.revokedTitle": string;
  "invite.acceptedTitle": string;
  "invite.backToWorkspace": string;
  "common.cancel": string;
  "common.save": string;
  "common.delete": string;
  "common.loading": string;
  "common.noPermission": string;
}

export type TranslationKey = keyof TranslationDictionary;

const EN: TranslationDictionary = {
  "nav.overview": "Home",
  "nav.analytics": "Analytics",
  "nav.leads": "Leads",
  "nav.contacts": "Contacts",
  "nav.accounts": "Accounts",
  "nav.deals": "Deals",
  "nav.tasks": "Tasks",
  "nav.meetings": "Meetings",
  "nav.calls": "Calls",
  "nav.campaigns": "Campaigns",
  "nav.organization": "Organization",
  "header.workspace": "Workspace",
  "header.actingAs": "Acting as",
  "header.newOrg": "New Org",
  "home.kicker": "Multi-Tenant PostgreSQL RLS · Next.js · NestJS · ui-sdk · Bun",
  "home.title": "Velora CRM Workspace",
  "home.subtitle":
    "A full CRM covering sales, relationships, activities, marketing, and organization governance across tenant-isolated workspaces.",
  "home.modulesHeading": "CRM Modules",
  "home.modulesSubheading":
    "Open any module to filter, sort, bulk update, export, or print its records.",
  "home.createLead": "Create a lead",
  "home.orgHeading": "Organization & Access Control",
  "home.orgSubheading":
    "Manage member invitations, granular RBAC roles, workspace language, regional formatting, and security audit trails.",
  "home.openOrg": "Open Organization Settings",
  "org.title": "Organization Settings",
  "org.subtitle":
    "Configure workspace identity, team invitations, role-based access control, language preferences, and audit history.",
  "org.tabs.general": "General",
  "org.tabs.members": "Members",
  "org.tabs.invitations": "Invitations",
  "org.tabs.roles": "Roles & RBAC",
  "org.tabs.localization": "Language & Regional",
  "org.tabs.audit": "Audit Log",
  "org.stats.activeMembers": "Active Members",
  "org.stats.pendingInvites": "Pending Invites",
  "org.stats.customRoles": "Custom Roles",
  "org.stats.language": "Active Language",
  "org.readonlyNotice":
    "You are viewing this section in read-only mode based on your current role permissions.",
  "org.general.title": "Organization Profile",
  "org.general.subtitle":
    "Workspace identity and contact metadata visible across your tenant.",
  "org.general.save": "Save Profile",
  "org.general.createOrg": "Create Organization",
  "org.members.title": "Team Members",
  "org.members.subtitle":
    "Assign system or custom RBAC roles, update titles, suspend accounts, or transfer ownership.",
  "org.members.searchPlaceholder": "Search by name, email, title, or department…",
  "org.members.transferOwnership": "Transfer Ownership",
  "org.invites.title": "Member Invitations",
  "org.invites.subtitle":
    "Invite teammates by email, copy shareable join links, rotate expired tokens, or revoke pending access.",
  "org.invites.sendInvite": "Invite Member",
  "org.invites.bulkInvite": "Bulk Invite",
  "org.invites.copyLink": "Copy link",
  "org.invites.copied": "Copied",
  "org.invites.resend": "Resend",
  "org.invites.revoke": "Revoke",
  "org.roles.title": "Roles & Permission Matrix",
  "org.roles.subtitle":
    "Inspect built-in system roles or create custom roles with granular CRM and governance permissions.",
  "org.roles.createRole": "New Custom Role",
  "org.roles.savePermissions": "Save Permissions",
  "org.roles.systemBadge": "System",
  "org.roles.customBadge": "Custom",
  "org.localization.personalTitle": "Personal Language Preference",
  "org.localization.personalSubtitle":
    "Override the interface language for your own account without changing your organization's default.",
  "org.localization.followOrg": "Follow organization default",
  "org.localization.orgTitle": "Organization Language & Regional Defaults",
  "org.localization.orgSubtitle":
    "Applies default language, timezone, currency, date/time format, and fiscal calendar across this workspace.",
  "org.localization.previewTitle": "Live Regional Preview",
  "org.localization.save": "Save Localization",
  "org.audit.title": "Security & Audit Log",
  "org.audit.subtitle":
    "Chronological log of role edits, invitation activity, member changes, and workspace updates.",
  "org.audit.empty": "No audit events recorded yet.",
  "invite.title": "You're invited to join",
  "invite.subtitle": "Confirm your profile details to activate your workspace access.",
  "invite.acceptCta": "Accept Invitation & Join",
  "invite.joining": "Joining workspace…",
  "invite.expiredTitle": "Invitation Expired",
  "invite.revokedTitle": "Invitation Revoked",
  "invite.acceptedTitle": "Invitation Already Accepted",
  "invite.backToWorkspace": "Go to Workspace",
  "common.cancel": "Cancel",
  "common.save": "Save",
  "common.delete": "Delete",
  "common.loading": "Loading…",
  "common.noPermission": "You do not have permission to view this section.",
};

const VI: TranslationDictionary = {
  "nav.overview": "Trang chủ",
  "nav.analytics": "Phân tích",
  "nav.leads": "Khách hàng tiềm năng",
  "nav.contacts": "Liên hệ",
  "nav.accounts": "Tổ chức / Công ty",
  "nav.deals": "Cơ hội",
  "nav.tasks": "Công việc",
  "nav.meetings": "Cuộc họp",
  "nav.calls": "Cuộc gọi",
  "nav.campaigns": "Chiến dịch",
  "nav.organization": "Tổ chức",
  "header.workspace": "Không gian",
  "header.actingAs": "Đang thao tác với vai trò",
  "header.newOrg": "Tổ chức mới",
  "home.kicker": "PostgreSQL RLS Đa Tổ Chức · Next.js · NestJS · ui-sdk · Bun",
  "home.title": "Không gian làm việc Velora CRM",
  "home.subtitle":
    "Hệ thống CRM toàn diện quản lý bán hàng, quan hệ khách hàng, hoạt động, tiếp thị và phân quyền tổ chức tách biệt dữ liệu.",
  "home.modulesHeading": "Các phân hệ CRM",
  "home.modulesSubheading":
    "Mở từng phân hệ để lọc, sắp xếp, cập nhật hàng loạt, xuất dữ liệu hoặc in danh sách.",
  "home.createLead": "Tạo khách hàng tiềm năng",
  "home.orgHeading": "Quản trị Tổ chức & Phân quyền",
  "home.orgSubheading":
    "Quản lý lời mời tham gia, vai trò RBAC chi tiết, ngôn ngữ hiển thị, định dạng khu vực và nhật ký bảo mật.",
  "home.openOrg": "Mở Cài đặt Tổ chức",
  "org.title": "Cài đặt Tổ chức",
  "org.subtitle":
    "Cấu hình hồ sơ tổ chức, lời mời thành viên, phân quyền RBAC, cài đặt ngôn ngữ và nhật ký kiểm toán.",
  "org.tabs.general": "Chung",
  "org.tabs.members": "Thành viên",
  "org.tabs.invitations": "Lời mời",
  "org.tabs.roles": "Vai trò & RBAC",
  "org.tabs.localization": "Ngôn ngữ & Khu vực",
  "org.tabs.audit": "Nhật ký",
  "org.stats.activeMembers": "Thành viên hoạt động",
  "org.stats.pendingInvites": "Lời mời đang chờ",
  "org.stats.customRoles": "Vai trò tùy chỉnh",
  "org.stats.language": "Ngôn ngữ hiện tại",
  "org.readonlyNotice":
    "Bạn đang xem mục này ở chế độ chỉ đọc theo quyền của vai trò hiện tại.",
  "org.general.title": "Hồ sơ Tổ chức",
  "org.general.subtitle":
    "Thông tin nhận diện và liên hệ của không gian làm việc.",
  "org.general.save": "Lưu hồ sơ",
  "org.general.createOrg": "Tạo tổ chức mới",
  "org.members.title": "Thành viên trong tổ chức",
  "org.members.subtitle":
    "Gán vai trò hệ thống hoặc tùy chỉnh, cập nhật chức danh, tạm ngưng hoặc chuyển quyền sở hữu.",
  "org.members.searchPlaceholder": "Tìm theo tên, email, chức danh hoặc phòng ban…",
  "org.members.transferOwnership": "Chuyển quyền sở hữu",
  "org.invites.title": "Lời mời tham gia",
  "org.invites.subtitle":
    "Gửi lời mời qua email, sao chép liên kết tham gia, gửi lại hoặc thu hồi lời mời đang chờ.",
  "org.invites.sendInvite": "Mời thành viên",
  "org.invites.bulkInvite": "Mời hàng loạt",
  "org.invites.copyLink": "Sao chép link",
  "org.invites.copied": "Đã sao chép",
  "org.invites.resend": "Gửi lại",
  "org.invites.revoke": "Thu hồi",
  "org.roles.title": "Vai trò & Ma trận Phân quyền",
  "org.roles.subtitle":
    "Xem vai trò mặc định hoặc tạo vai trò tùy chỉnh với quyền chi tiết trên từng phân hệ CRM.",
  "org.roles.createRole": "Tạo vai trò mới",
  "org.roles.savePermissions": "Lưu phân quyền",
  "org.roles.systemBadge": "Hệ thống",
  "org.roles.customBadge": "Tùy chỉnh",
  "org.localization.personalTitle": "Tùy chọn Ngôn ngữ Cá nhân",
  "org.localization.personalSubtitle":
    "Thay đổi ngôn ngữ giao diện riêng cho tài khoản của bạn mà không ảnh hưởng mặc định của tổ chức.",
  "org.localization.followOrg": "Theo mặc định của tổ chức",
  "org.localization.orgTitle": "Ngôn ngữ & Khu vực Mặc định của Tổ chức",
  "org.localization.orgSubtitle":
    "Áp dụng ngôn ngữ, múi giờ, tiền tệ, định dạng ngày giờ và năm tài chính cho toàn không gian.",
  "org.localization.previewTitle": "Xem trước Định dạng Trực tiếp",
  "org.localization.save": "Lưu cài đặt ngôn ngữ",
  "org.audit.title": "Nhật ký Bảo mật & Kiểm toán",
  "org.audit.subtitle":
    "Lịch sử thay đổi vai trò, lời mời tham gia, trạng thái thành viên và cấu hình tổ chức.",
  "org.audit.empty": "Chưa có sự kiện nào được ghi nhận.",
  "invite.title": "Bạn được mời tham gia",
  "invite.subtitle": "Xác nhận thông tin cá nhân để kích hoạt quyền truy cập không gian làm việc.",
  "invite.acceptCta": "Chấp nhận lời mời & Tham gia",
  "invite.joining": "Đang tham gia…",
  "invite.expiredTitle": "Lời mời đã hết hạn",
  "invite.revokedTitle": "Lời mời đã bị thu hồi",
  "invite.acceptedTitle": "Lời mời đã được chấp nhận",
  "invite.backToWorkspace": "Đi tới không gian làm việc",
  "common.cancel": "Hủy",
  "common.save": "Lưu",
  "common.delete": "Xóa",
  "common.loading": "Đang tải…",
  "common.noPermission": "Bạn không có quyền xem mục này.",
};

const ES: TranslationDictionary = {
  ...EN,
  "nav.overview": "Inicio",
  "nav.analytics": "Analítica",
  "nav.leads": "Prospectos",
  "nav.contacts": "Contactos",
  "nav.accounts": "Cuentas",
  "nav.deals": "Negocios",
  "nav.tasks": "Tareas",
  "nav.meetings": "Reuniones",
  "nav.calls": "Llamadas",
  "nav.campaigns": "Campañas",
  "nav.organization": "Organización",
  "header.workspace": "Espacio",
  "header.actingAs": "Actuando como",
  "header.newOrg": "Nueva Org",
  "home.title": "Espacio de trabajo Velora CRM",
  "home.modulesHeading": "Módulos CRM",
  "home.createLead": "Crear prospecto",
  "home.orgHeading": "Organización y Control de Acceso",
  "home.openOrg": "Abrir Configuración",
  "org.title": "Configuración de Organización",
  "org.tabs.general": "General",
  "org.tabs.members": "Miembros",
  "org.tabs.invitations": "Invitaciones",
  "org.tabs.roles": "Roles y RBAC",
  "org.tabs.localization": "Idioma y Región",
  "org.tabs.audit": "Auditoría",
  "org.stats.activeMembers": "Miembros Activos",
  "org.stats.pendingInvites": "Invitaciones Pendientes",
  "org.stats.customRoles": "Roles Personalizados",
  "org.stats.language": "Idioma Activo",
  "org.general.save": "Guardar Perfil",
  "org.invites.sendInvite": "Invitar Miembro",
  "org.invites.bulkInvite": "Invitación Masiva",
  "org.invites.copyLink": "Copiar enlace",
  "org.invites.copied": "Copiado",
  "org.roles.createRole": "Nuevo Rol",
  "org.roles.savePermissions": "Guardar Permisos",
  "org.localization.personalTitle": "Preferencia de Idioma Personal",
  "org.localization.followOrg": "Seguir predeterminado de la organización",
  "org.localization.orgTitle": "Idioma y Región de la Organización",
  "org.localization.save": "Guardar Idioma",
  "invite.title": "Te han invitado a unirte a",
  "invite.acceptCta": "Aceptar Invitación y Unirse",
  "common.cancel": "Cancelar",
  "common.save": "Guardar",
  "common.delete": "Eliminar",
};

const FR: TranslationDictionary = {
  ...EN,
  "nav.overview": "Accueil",
  "nav.analytics": "Analytique",
  "nav.leads": "Prospects",
  "nav.contacts": "Contacts",
  "nav.accounts": "Comptes",
  "nav.deals": "Affaires",
  "nav.tasks": "Tâches",
  "nav.meetings": "Réunions",
  "nav.calls": "Appels",
  "nav.campaigns": "Campagnes",
  "nav.organization": "Organisation",
  "header.workspace": "Espace",
  "header.actingAs": "Rôle actif",
  "header.newOrg": "Nouvelle Org",
  "home.title": "Espace de travail Velora CRM",
  "home.modulesHeading": "Modules CRM",
  "home.createLead": "Créer un prospect",
  "home.orgHeading": "Organisation et Contrôle d'Accès",
  "home.openOrg": "Ouvrir les Paramètres",
  "org.title": "Paramètres d'Organisation",
  "org.tabs.general": "Général",
  "org.tabs.members": "Membres",
  "org.tabs.invitations": "Invitations",
  "org.tabs.roles": "Rôles et RBAC",
  "org.tabs.localization": "Langue et Région",
  "org.tabs.audit": "Journal d'Audit",
  "org.stats.activeMembers": "Membres Actifs",
  "org.stats.pendingInvites": "Invitations en Attente",
  "org.stats.customRoles": "Rôles Personnalisés",
  "org.stats.language": "Langue Active",
  "org.general.save": "Enregistrer le Profil",
  "org.invites.sendInvite": "Inviter un Membre",
  "org.invites.bulkInvite": "Invitation Groupée",
  "org.invites.copyLink": "Copier le lien",
  "org.invites.copied": "Copié",
  "org.roles.createRole": "Nouveau Rôle",
  "org.roles.savePermissions": "Enregistrer les Permissions",
  "org.localization.personalTitle": "Préférence de Langue Personnelle",
  "org.localization.followOrg": "Suivre la langue de l'organisation",
  "org.localization.orgTitle": "Langue et Région de l'Organisation",
  "org.localization.save": "Enregistrer la Langue",
  "invite.title": "Vous êtes invité à rejoindre",
  "invite.acceptCta": "Accepter et Rejoindre",
  "common.cancel": "Annuler",
  "common.save": "Enregistrer",
  "common.delete": "Supprimer",
};

const DE: TranslationDictionary = {
  ...EN,
  "nav.overview": "Startseite",
  "nav.analytics": "Analysen",
  "nav.leads": "Leads",
  "nav.contacts": "Kontakte",
  "nav.accounts": "Konten",
  "nav.deals": "Deals",
  "nav.tasks": "Aufgaben",
  "nav.meetings": "Meetings",
  "nav.calls": "Anrufe",
  "nav.campaigns": "Kampagnen",
  "nav.organization": "Organisation",
  "header.workspace": "Workspace",
  "header.actingAs": "Aktiv als",
  "header.newOrg": "Neue Org",
  "home.title": "Velora CRM Workspace",
  "home.modulesHeading": "CRM-Module",
  "home.orgHeading": "Organisation & Zugriffssteuerung",
  "home.openOrg": "Einstellungen öffnen",
  "org.title": "Organisationseinstellungen",
  "org.tabs.general": "Allgemein",
  "org.tabs.members": "Mitglieder",
  "org.tabs.invitations": "Einladungen",
  "org.tabs.roles": "Rollen & RBAC",
  "org.tabs.localization": "Sprache & Region",
  "org.tabs.audit": "Audit-Protokoll",
  "org.stats.activeMembers": "Aktive Mitglieder",
  "org.stats.pendingInvites": "Offene Einladungen",
  "org.stats.customRoles": "Eigene Rollen",
  "org.stats.language": "Aktive Sprache",
  "org.general.save": "Profil speichern",
  "org.invites.sendInvite": "Mitglied einladen",
  "org.invites.bulkInvite": "Mehrfacheinladung",
  "org.invites.copyLink": "Link kopieren",
  "org.invites.copied": "Kopiert",
  "org.roles.createRole": "Neue Rolle",
  "org.roles.savePermissions": "Rechte speichern",
  "org.localization.personalTitle": "Persönliche Spracheinstellung",
  "org.localization.followOrg": "Organisationsstandard verwenden",
  "org.localization.orgTitle": "Sprache & Region der Organisation",
  "org.localization.save": "Einstellungen speichern",
  "invite.title": "Sie wurden eingeladen zu",
  "invite.acceptCta": "Einladung annehmen",
  "common.cancel": "Abbrechen",
  "common.save": "Speichern",
  "common.delete": "Löschen",
};

const JA: TranslationDictionary = {
  ...EN,
  "nav.overview": "ホーム",
  "nav.analytics": "アナリティクス",
  "nav.leads": "リード",
  "nav.contacts": "連絡先",
  "nav.accounts": "取引先",
  "nav.deals": "商談",
  "nav.tasks": "タスク",
  "nav.meetings": "ミーティング",
  "nav.calls": "通話",
  "nav.campaigns": "キャンペーン",
  "nav.organization": "組織管理",
  "header.workspace": "ワークスペース",
  "header.actingAs": "現在のユーザー",
  "header.newOrg": "新規組織",
  "home.title": "Velora CRM ワークスペース",
  "home.modulesHeading": "CRM モジュール",
  "home.createLead": "リードを作成",
  "home.orgHeading": "組織・アクセス制御",
  "home.openOrg": "組織設定を開く",
  "org.title": "組織設定",
  "org.tabs.general": "一般",
  "org.tabs.members": "メンバー",
  "org.tabs.invitations": "招待",
  "org.tabs.roles": "ロール & RBAC",
  "org.tabs.localization": "言語・地域",
  "org.tabs.audit": "監査ログ",
  "org.stats.activeMembers": "有効メンバー",
  "org.stats.pendingInvites": "保留中の招待",
  "org.stats.customRoles": "カスタムロール",
  "org.stats.language": "表示言語",
  "org.general.save": "プロフィールを保存",
  "org.invites.sendInvite": "メンバーを招待",
  "org.invites.bulkInvite": "一括招待",
  "org.invites.copyLink": "リンクをコピー",
  "org.invites.copied": "コピーしました",
  "org.roles.createRole": "カスタムロール作成",
  "org.roles.savePermissions": "権限を保存",
  "org.localization.personalTitle": "個人言語設定",
  "org.localization.followOrg": "組織のデフォルトに従う",
  "org.localization.orgTitle": "組織の言語・地域設定",
  "org.localization.save": "地域設定を保存",
  "invite.title": "組織への招待",
  "invite.acceptCta": "招待を承諾して参加",
  "common.cancel": "キャンセル",
  "common.save": "保存",
  "common.delete": "削除",
};

export const MESSAGES: Record<LocaleCode, TranslationDictionary> = {
  en: EN,
  vi: VI,
  es: ES,
  fr: FR,
  de: DE,
  ja: JA,
};
