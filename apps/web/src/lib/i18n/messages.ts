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
  "nav.documents": string;
  "nav.organization": string;
  "header.workspace": string;
  "header.actingAs": string;
  "header.newOrg": string;
  "header.accountMenu": string;
  "header.myAccount": string;
  "header.signOut": string;
  "header.language": string;
  "header.languageUpdateFailed": string;
  "header.loadingWorkspace": string;
  "header.loadingSession": string;
  "header.signedInAs": string;
  "home.kicker": string;
  "home.title": string;
  "home.subtitle": string;
  "home.modulesHeading": string;
  "home.modulesSubheading": string;
  "home.createLead": string;
  "home.orgHeading": string;
  "home.orgSubheading": string;
  "home.openOrg": string;
  "home.welcome": string;
  "home.openAnalytics": string;
  "home.kpi.pipeline": string;
  "home.kpi.closedWon": string;
  "home.kpi.totalLeads": string;
  "home.kpi.openTasks": string;
  "home.kpi.activeDeals": string;
  "home.kpi.winRate": string;
  "home.kpi.hotLeads": string;
  "home.kpi.tasksMeetings": string;
  "home.loading": string;
  "home.noAccount": string;
  "home.unassigned": string;
  "home.pipelineByStage": string;
  "home.pipelineByStageSubtitle": string;
  "home.dealInsights": string;
  "home.topOpenDeals": string;
  "home.topOpenDealsSubtitle": string;
  "home.allDeals": string;
  "home.myOpenActivities": string;
  "home.myOpenActivitiesSubtitle": string;
  "home.stats": string;
  "home.analyticsDashboards": string;
  "home.moduleDesc.analytics": string;
  "home.moduleDesc.leads": string;
  "home.moduleDesc.contacts": string;
  "home.moduleDesc.accounts": string;
  "home.moduleDesc.deals": string;
  "home.moduleDesc.tasks": string;
  "home.moduleDesc.meetings": string;
  "home.moduleDesc.calls": string;
  "home.moduleDesc.campaigns": string;
  "home.orgDesc.invitations": string;
  "home.orgDesc.roles": string;
  "home.orgDesc.localization": string;
  "home.orgDesc.audit": string;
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
  "auth.eyebrow": string;
  "auth.title": string;
  "auth.subtitle": string;
  "auth.email": string;
  "auth.emailPlaceholder": string;
  "auth.password": string;
  "auth.passwordPlaceholder": string;
  "auth.showPassword": string;
  "auth.hidePassword": string;
  "auth.signIn": string;
  "auth.signingIn": string;
  "auth.invalidCredentials": string;
  "auth.signInFailed": string;
  "auth.sessionEnded": string;
  "auth.invitationReady": string;
  "auth.oneDeviceTitle": string;
  "auth.oneDeviceBody": string;
  "auth.demoTitle": string;
  "auth.fillDemo": string;
  "auth.needAccess": string;
  "auth.heroTitle": string;
  "auth.heroSubtitle": string;
  "auth.heroPointAudit": string;
  "auth.heroPointSession": string;
  "auth.heroPointDevice": string;
  "auth.heroFooter": string;
  "auth.redirecting": string;
  "auth.welcomeBack": string;
  "auth.replacedSession": string;
  "auth.orContinueWith": string;
  "auth.signInWithGoogle": string;
  "auth.signInWithMicrosoft": string;
  "auth.providersNotConfigured": string;
  "auth.redirectingProvider": string;
  "auth.oauth.notConfigured": string;
  "auth.oauth.denied": string;
  "auth.oauth.expired": string;
  "auth.oauth.emailUnverified": string;
  "auth.oauth.noAccount": string;
  "auth.oauth.noWorkspace": string;
  "auth.oauth.failed": string;
  "account.title": string;
  "account.back": string;
  "account.loading": string;
  "account.loadFailed": string;
  "account.profile.title": string;
  "account.profile.subtitle": string;
  "account.profile.fullName": string;
  "account.profile.email": string;
  "account.profile.emailHint": string;
  "account.profile.jobTitle": string;
  "account.profile.jobTitlePlaceholder": string;
  "account.profile.department": string;
  "account.profile.departmentPlaceholder": string;
  "account.profile.language": string;
  "account.profile.save": string;
  "account.profile.saving": string;
  "account.profile.updated": string;
  "account.profile.failed": string;
  "account.password.title": string;
  "account.password.subtitle": string;
  "account.password.current": string;
  "account.password.new": string;
  "account.password.confirm": string;
  "account.password.update": string;
  "account.password.updating": string;
  "account.password.updated": string;
  "account.password.failed": string;
  "account.password.tooShort": string;
  "account.password.mismatch": string;
  "account.password.note": string;
  "account.session.title": string;
  "account.session.subtitle": string;
  "account.session.active": string;
  "account.session.device": string;
  "account.session.ip": string;
  "account.session.signedIn": string;
  "account.session.lastActive": string;
  "account.session.none": string;
  "account.session.policy": string;
  "account.session.signOut": string;
  "account.workspaces.title": string;
  "account.workspaces.subtitle": string;
  "account.workspaces.current": string;
  "account.workspaces.switch": string;
  "avatar.label": string;
  "avatar.upload": string;
  "avatar.change": string;
  "avatar.processing": string;
  "avatar.remove": string;
  "avatar.hint": string;
  "avatar.ariaUpload": string;
  "avatar.errorType": string;
  "avatar.errorSize": string;
  "avatar.errorProcess": string;
  "timeline.title": string;
  "timeline.subtitle": string;
  "timeline.search": string;
  "timeline.searchAria": string;
  "timeline.filterAria": string;
  "timeline.filter.all": string;
  "timeline.filter.edits": string;
  "timeline.filter.created": string;
  "timeline.filter.deleted": string;
  "timeline.events": string;
  "timeline.contributors": string;
  "timeline.lastChange": string;
  "timeline.noChangesYet": string;
  "timeline.loading": string;
  "timeline.failed": string;
  "timeline.tryAgain": string;
  "timeline.emptyTitle": string;
  "timeline.emptyBody": string;
  "timeline.noMatchTitle": string;
  "timeline.noMatchBody": string;
  "timeline.clearFilters": string;
  "timeline.showing": string;
  "timeline.today": string;
  "timeline.yesterday": string;
  "timeline.eventOne": string;
  "timeline.eventMany": string;
  "timeline.action.created": string;
  "timeline.action.deleted": string;
  "timeline.action.editedThis": string;
  "timeline.action.editedOne": string;
  "timeline.action.editedMany": string;
  "timeline.action.bulkOne": string;
  "timeline.action.bulkMany": string;
  "timeline.bulkBadge": string;
  "timeline.actionLabel.created": string;
  "timeline.actionLabel.edited": string;
  "timeline.actionLabel.deleted": string;
  "timeline.notSet": string;
  "timeline.entity.lead": string;
  "timeline.entity.account": string;
  "timeline.entity.contact": string;
  "timeline.entity.deal": string;
  "timeline.entity.campaign": string;
  "timeline.entity.record": string;
  "timeline.entity.task": string;
  "timeline.entity.meeting": string;
  "timeline.entity.call": string;
  "common.cancel": string;
  "common.save": string;
  "common.delete": string;
  "common.loading": string;
  "common.noPermission": string;
  "common.system": string;
}

export type TranslationKey = keyof TranslationDictionary;
export type TranslationParams = Record<string, string | number>;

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
  "nav.documents": "Documents",
  "nav.organization": "Organization",
  "header.workspace": "Workspace",
  "header.actingAs": "Acting as",
  "header.newOrg": "New Org",
  "header.accountMenu": "Account menu",
  "header.myAccount": "My account",
  "header.signOut": "Sign out",
  "header.language": "Language",
  "header.languageUpdateFailed": "Could not change the language.",
  "header.loadingWorkspace": "Loading your workspace",
  "header.loadingSession": "Checking your secure session…",
  "header.signedInAs": "Signed in as",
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
  "home.welcome": "Welcome, {name}",
  "home.openAnalytics": "Open Analytics",
  "home.kpi.pipeline": "My Open Pipeline",
  "home.kpi.closedWon": "Closed Won Revenue",
  "home.kpi.totalLeads": "Total Leads",
  "home.kpi.openTasks": "Open Tasks & Meetings",
  "home.kpi.activeDeals": "{count} active deals",
  "home.kpi.winRate": "{count}% win rate",
  "home.kpi.hotLeads": "{count} hot leads",
  "home.kpi.tasksMeetings": "{tasks} tasks · {meetings} meetings",
  "home.loading": "Loading…",
  "home.noAccount": "No account",
  "home.unassigned": "Unassigned",
  "home.pipelineByStage": "Pipeline by Stage",
  "home.pipelineByStageSubtitle": "Live deal value across sales stages",
  "home.dealInsights": "Deal Insights →",
  "home.topOpenDeals": "Top Open Deals",
  "home.topOpenDealsSubtitle": "Highest-value active opportunities",
  "home.allDeals": "All Deals →",
  "home.myOpenActivities": "My Open Activities",
  "home.myOpenActivitiesSubtitle": "Upcoming tasks, meetings & calls",
  "home.stats": "Stats →",
  "home.analyticsDashboards": "Analytics Dashboards",
  "home.moduleDesc.analytics":
    "Dashboards, KPIs, target meters, funnels, cohorts, and quadrants.",
  "home.moduleDesc.leads":
    "Capture, qualify, and convert prospective customers.",
  "home.moduleDesc.contacts":
    "People, communication preferences, and account links.",
  "home.moduleDesc.accounts":
    "Customer and partner organizations with full profiles.",
  "home.moduleDesc.deals":
    "Pipeline stages, values, close dates, and forecasting.",
  "home.moduleDesc.tasks":
    "Follow-ups and to-dos tied to accounts, contacts, and deals.",
  "home.moduleDesc.meetings":
    "Customer meetings with schedule and location details.",
  "home.moduleDesc.calls": "Inbound and outbound call logs with outcomes.",
  "home.moduleDesc.campaigns":
    "Marketing programs, budgets, and expected revenue.",
  "home.orgDesc.invitations":
    "Send single or bulk invites with expiring join links.",
  "home.orgDesc.roles":
    "Configure custom roles and module permission matrices.",
  "home.orgDesc.localization":
    "Set organization & personal language, timezone, and currency.",
  "home.orgDesc.audit":
    "Review security events, role changes, and team activity.",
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
    "Change the interface language for your own account without affecting the organization default.",
  "org.localization.followOrg": "Follow organization default",
  "org.localization.orgTitle": "Organization Language & Regional Defaults",
  "org.localization.orgSubtitle":
    "Apply language, timezone, currency, date and time formatting, and fiscal year defaults to the whole workspace.",
  "org.localization.previewTitle": "Live Formatting Preview",
  "org.localization.save": "Save Language Settings",
  "org.audit.title": "Security & Audit Log",
  "org.audit.subtitle":
    "History of role changes, invitations, member status, and organization configuration.",
  "org.audit.empty": "No events have been recorded yet.",
  "invite.title": "You are invited to join",
  "invite.subtitle":
    "Confirm your personal details to activate access to the workspace.",
  "invite.acceptCta": "Accept invitation & join",
  "invite.joining": "Joining…",
  "invite.expiredTitle": "Invitation expired",
  "invite.revokedTitle": "Invitation revoked",
  "invite.acceptedTitle": "Invitation accepted",
  "invite.backToWorkspace": "Go to workspace",
  "auth.eyebrow": "Account access",
  "auth.title": "Sign in to your workspace",
  "auth.subtitle":
    "Use the email address and password attached to your organization account.",
  "auth.email": "Email address",
  "auth.emailPlaceholder": "you@company.com",
  "auth.password": "Password",
  "auth.passwordPlaceholder": "Enter your password",
  "auth.showPassword": "Show password",
  "auth.hidePassword": "Hide password",
  "auth.signIn": "Sign in",
  "auth.signingIn": "Signing in…",
  "auth.invalidCredentials": "Invalid email or password.",
  "auth.signInFailed": "Could not sign in. Please try again.",
  "auth.sessionEnded":
    "This account is only online on one device at a time. Your session ended because it signed in somewhere else. Sign in again here to take over this device.",
  "auth.invitationReady":
    "Your invitation is accepted. Sign in with the password you just created.",
  "auth.oneDeviceTitle": "One-device policy",
  "auth.oneDeviceBody":
    "Signing in on a new device immediately ends this account's session everywhere else.",
  "auth.demoTitle": "Demo account",
  "auth.fillDemo": "Fill demo",
  "auth.needAccess":
    "Need access? Ask an organization owner for an invitation.",
  "auth.heroTitle": "The workspace your revenue team remembers.",
  "auth.heroSubtitle":
    "Contacts, deals, activity, and change history in one tenant-safe workspace.",
  "auth.heroPointAudit":
    "Every record change is audited with the person behind it.",
  "auth.heroPointSession":
    "One active session per account, across every device.",
  "auth.heroPointDevice":
    "Your session ends the moment another device signs in.",
  "auth.heroFooter": "Secure account access · Tenant-isolated data",
  "auth.redirecting": "Taking you to your workspace…",
  "auth.welcomeBack": "Welcome back",
  "auth.replacedSession":
    "Signed in. The previous session on another device was ended.",
  "auth.orContinueWith": "Or continue with",
  "auth.signInWithGoogle": "Sign in with Google",
  "auth.signInWithMicrosoft": "Sign in with Microsoft",
  "auth.providersNotConfigured":
    "Some providers are not configured on this server yet.",
  "auth.redirectingProvider": "Redirecting…",
  "auth.oauth.notConfigured":
    "This sign-in method is not configured on this server yet.",
  "auth.oauth.denied": "Sign-in was cancelled.",
  "auth.oauth.expired": "That sign-in attempt expired. Please try again.",
  "auth.oauth.emailUnverified":
    "The provider did not return a verified email address.",
  "auth.oauth.noAccount":
    "No Velora account exists for that email address. Ask an organization owner for an invitation.",
  "auth.oauth.noWorkspace":
    "This account is not an active member of any workspace.",
  "auth.oauth.failed": "Could not complete sign-in. Please try again.",
  "account.title": "My account",
  "account.back": "Back to workspace",
  "account.loading": "Loading your account…",
  "account.loadFailed": "Your account could not be loaded.",
  "account.profile.title": "Profile",
  "account.profile.subtitle":
    "The identity your teammates see on records and activity.",
  "account.profile.fullName": "Full name",
  "account.profile.email": "Email",
  "account.profile.emailHint":
    "Contact an organization owner to change your sign-in email.",
  "account.profile.jobTitle": "Job title",
  "account.profile.jobTitlePlaceholder": "e.g. Account Executive",
  "account.profile.department": "Department",
  "account.profile.departmentPlaceholder": "e.g. Sales",
  "account.profile.language": "Preferred language",
  "account.profile.save": "Save profile",
  "account.profile.saving": "Saving…",
  "account.profile.updated": "Profile updated",
  "account.profile.failed": "Could not update your profile.",
  "account.password.title": "Password",
  "account.password.subtitle":
    "Use at least 8 characters with a letter and a number.",
  "account.password.current": "Current password",
  "account.password.new": "New password",
  "account.password.confirm": "Confirm new password",
  "account.password.update": "Update password",
  "account.password.updating": "Updating…",
  "account.password.updated": "Password changed",
  "account.password.failed": "Could not change your password.",
  "account.password.tooShort":
    "New password must be at least 8 characters.",
  "account.password.mismatch": "New passwords do not match.",
  "account.password.note":
    "Changing your password ends any other active session on this account.",
  "account.session.title": "Active session",
  "account.session.subtitle":
    "This account can be online on one device at a time.",
  "account.session.active": "Active now",
  "account.session.device": "Device",
  "account.session.ip": "IP address",
  "account.session.signedIn": "Signed in",
  "account.session.lastActive": "Last active",
  "account.session.none": "No active session was found.",
  "account.session.policy":
    "For security, signing in on another device immediately ends this session. No second device can stay online at the same time.",
  "account.session.signOut": "Sign out of this device",
  "account.workspaces.title": "Workspaces",
  "account.workspaces.subtitle": "Workspaces your account can access.",
  "account.workspaces.current": "Current",
  "account.workspaces.switch": "Switch",
  "avatar.label": "Profile photo",
  "avatar.upload": "Upload photo",
  "avatar.change": "Change photo",
  "avatar.processing": "Processing…",
  "avatar.remove": "Remove",
  "avatar.hint":
    "Square PNG, JPEG, WebP, or GIF up to 8 MB. Images are resized automatically.",
  "avatar.ariaUpload": "Upload profile photo",
  "avatar.errorType": "Choose a PNG, JPEG, WebP, or GIF image.",
  "avatar.errorSize": "Choose an image smaller than 8 MB.",
  "avatar.errorProcess": "Could not process this image.",
  "timeline.title": "Change history",
  "timeline.subtitle":
    "A permanent audit trail of every edit to this {entity}, including who made the change and what changed.",
  "timeline.search": "Search people or fields",
  "timeline.searchAria": "Search change history",
  "timeline.filterAria": "Filter history by event type",
  "timeline.filter.all": "All events",
  "timeline.filter.edits": "Edits",
  "timeline.filter.created": "Created",
  "timeline.filter.deleted": "Deleted",
  "timeline.events": "Events",
  "timeline.contributors": "Contributors",
  "timeline.lastChange": "Last change",
  "timeline.noChangesYet": "No changes yet",
  "timeline.loading": "Loading change history",
  "timeline.failed": "Failed to load record history",
  "timeline.tryAgain": "Try again",
  "timeline.emptyTitle": "No changes recorded yet",
  "timeline.emptyBody":
    "Edits to this {entity} will appear here with the person who made them and the fields they changed.",
  "timeline.noMatchTitle": "No events match your filters",
  "timeline.noMatchBody": "Try another search term or reset the event type.",
  "timeline.clearFilters": "Clear filters",
  "timeline.showing": "Showing {shown} of {total} events",
  "timeline.today": "Today",
  "timeline.yesterday": "Yesterday",
  "timeline.eventOne": "event",
  "timeline.eventMany": "events",
  "timeline.action.created": "created this",
  "timeline.action.deleted": "deleted this",
  "timeline.action.editedThis": "edited this",
  "timeline.action.editedOne": "edited {count} field",
  "timeline.action.editedMany": "edited {count} fields",
  "timeline.action.bulkOne": "bulk-edited {count} field",
  "timeline.action.bulkMany": "bulk-edited {count} fields",
  "timeline.bulkBadge": "Bulk edit",
  "timeline.actionLabel.created": "Created",
  "timeline.actionLabel.edited": "Edited",
  "timeline.actionLabel.deleted": "Deleted",
  "timeline.notSet": "Not set",
  "timeline.entity.lead": "lead",
  "timeline.entity.account": "account",
  "timeline.entity.contact": "contact",
  "timeline.entity.deal": "deal",
  "timeline.entity.campaign": "campaign",
  "timeline.entity.record": "record",
  "timeline.entity.task": "task",
  "timeline.entity.meeting": "meeting",
  "timeline.entity.call": "call",
  "common.cancel": "Cancel",
  "common.save": "Save",
  "common.delete": "Delete",
  "common.loading": "Loading…",
  "common.noPermission": "You do not have permission to view this section.",
  "common.system": "System",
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
  "nav.documents": "Tài liệu",
  "nav.organization": "Tổ chức",
  "header.workspace": "Không gian",
  "header.actingAs": "Đang thao tác với vai trò",
  "header.newOrg": "Tổ chức mới",
  "header.accountMenu": "Menu tài khoản",
  "header.myAccount": "Tài khoản của tôi",
  "header.signOut": "Đăng xuất",
  "header.language": "Ngôn ngữ",
  "header.languageUpdateFailed": "Không thể đổi ngôn ngữ.",
  "header.loadingWorkspace": "Đang tải không gian làm việc",
  "header.loadingSession": "Đang kiểm tra phiên đăng nhập an toàn…",
  "header.signedInAs": "Đăng nhập với",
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
  "home.welcome": "Chào mừng, {name}",
  "home.openAnalytics": "Mở Phân tích",
  "home.kpi.pipeline": "Cơ hội đang mở của tôi",
  "home.kpi.closedWon": "Doanh thu đã chốt",
  "home.kpi.totalLeads": "Tổng khách hàng tiềm năng",
  "home.kpi.openTasks": "Công việc & cuộc họp đang mở",
  "home.kpi.activeDeals": "{count} cơ hội đang hoạt động",
  "home.kpi.winRate": "Tỷ lệ thắng {count}%",
  "home.kpi.hotLeads": "{count} khách hàng tiềm năng nóng",
  "home.kpi.tasksMeetings": "{tasks} công việc · {meetings} cuộc họp",
  "home.loading": "Đang tải…",
  "home.noAccount": "Chưa gắn tổ chức",
  "home.unassigned": "Chưa phân công",
  "home.pipelineByStage": "Cơ hội theo giai đoạn",
  "home.pipelineByStageSubtitle":
    "Giá trị cơ hội trực tiếp theo từng giai đoạn bán hàng",
  "home.dealInsights": "Phân tích cơ hội →",
  "home.topOpenDeals": "Cơ hội mở giá trị cao",
  "home.topOpenDealsSubtitle": "Các cơ hội đang hoạt động có giá trị lớn nhất",
  "home.allDeals": "Tất cả cơ hội →",
  "home.myOpenActivities": "Hoạt động đang mở của tôi",
  "home.myOpenActivitiesSubtitle":
    "Công việc, cuộc họp và cuộc gọi sắp tới",
  "home.stats": "Thống kê →",
  "home.analyticsDashboards": "Bảng điều khiển phân tích",
  "home.moduleDesc.analytics":
    "Bảng điều khiển, KPI, chỉ tiêu, phễu, nhóm và ma trận.",
  "home.moduleDesc.leads":
    "Thu thập, đánh giá và chuyển đổi khách hàng tiềm năng.",
  "home.moduleDesc.contacts":
    "Thông tin liên hệ, tùy chọn liên lạc và liên kết tổ chức.",
  "home.moduleDesc.accounts":
    "Hồ sơ đầy đủ của khách hàng và đối tác.",
  "home.moduleDesc.deals":
    "Giai đoạn, giá trị, ngày chốt và dự báo bán hàng.",
  "home.moduleDesc.tasks":
    "Công việc theo dõi gắn với tổ chức, liên hệ và cơ hội.",
  "home.moduleDesc.meetings":
    "Cuộc họp khách hàng với lịch trình và địa điểm.",
  "home.moduleDesc.calls":
    "Nhật ký cuộc gọi đến và đi kèm kết quả.",
  "home.moduleDesc.campaigns":
    "Chương trình tiếp thị, ngân sách và doanh thu dự kiến.",
  "home.orgDesc.invitations":
    "Gửi lời mời đơn lẻ hoặc hàng loạt với liên kết có thời hạn.",
  "home.orgDesc.roles":
    "Cấu hình vai trò tùy chỉnh và ma trận quyền theo phân hệ.",
  "home.orgDesc.localization":
    "Đặt ngôn ngữ tổ chức và cá nhân, múi giờ và tiền tệ.",
  "home.orgDesc.audit":
    "Xem sự kiện bảo mật, thay đổi vai trò và hoạt động nhóm.",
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
  "auth.eyebrow": "Truy cập tài khoản",
  "auth.title": "Đăng nhập vào không gian làm việc",
  "auth.subtitle":
    "Sử dụng địa chỉ email và mật khẩu gắn với tài khoản tổ chức của bạn.",
  "auth.email": "Địa chỉ email",
  "auth.emailPlaceholder": "ban@congty.com",
  "auth.password": "Mật khẩu",
  "auth.passwordPlaceholder": "Nhập mật khẩu của bạn",
  "auth.showPassword": "Hiện mật khẩu",
  "auth.hidePassword": "Ẩn mật khẩu",
  "auth.signIn": "Đăng nhập",
  "auth.signingIn": "Đang đăng nhập…",
  "auth.invalidCredentials": "Email hoặc mật khẩu không đúng.",
  "auth.signInFailed": "Không thể đăng nhập. Vui lòng thử lại.",
  "auth.sessionEnded":
    "Mỗi tài khoản chỉ có thể online trên một thiết bị tại một thời điểm. Phiên của bạn đã kết thúc vì tài khoản đăng nhập ở nơi khác. Hãy đăng nhập lại tại đây để tiếp tục trên thiết bị này.",
  "auth.invitationReady":
    "Lời mời đã được chấp nhận. Hãy đăng nhập bằng mật khẩu bạn vừa tạo.",
  "auth.oneDeviceTitle": "Chính sách một thiết bị",
  "auth.oneDeviceBody":
    "Khi đăng nhập trên thiết bị mới, phiên của tài khoản trên tất cả thiết bị khác sẽ kết thúc ngay lập tức.",
  "auth.demoTitle": "Tài khoản dùng thử",
  "auth.fillDemo": "Điền tài khoản mẫu",
  "auth.needAccess":
    "Chưa có quyền truy cập? Hãy yêu cầu chủ sở hữu tổ chức gửi lời mời.",
  "auth.heroTitle": "Không gian làm việc mà đội ngũ doanh thu luôn ghi nhớ.",
  "auth.heroSubtitle":
    "Liên hệ, cơ hội, hoạt động và lịch sử thay đổi trong một không gian an toàn theo tổ chức.",
  "auth.heroPointAudit":
    "Mọi thay đổi hồ sơ đều được ghi nhật ký kèm người thực hiện.",
  "auth.heroPointSession":
    "Mỗi tài khoản chỉ có một phiên hoạt động trên mọi thiết bị.",
  "auth.heroPointDevice":
    "Phiên của bạn kết thúc ngay khi thiết bị khác đăng nhập.",
  "auth.heroFooter": "Truy cập tài khoản an toàn · Dữ liệu tách biệt theo tổ chức",
  "auth.redirecting": "Đang đưa bạn vào không gian làm việc…",
  "auth.welcomeBack": "Chào mừng trở lại",
  "auth.replacedSession":
    "Đã đăng nhập. Phiên trước đó trên thiết bị khác đã kết thúc.",
  "auth.orContinueWith": "Hoặc tiếp tục với",
  "auth.signInWithGoogle": "Đăng nhập bằng Google",
  "auth.signInWithMicrosoft": "Đăng nhập bằng Microsoft",
  "auth.providersNotConfigured":
    "Một số nhà cung cấp đăng nhập chưa được cấu hình trên máy chủ này.",
  "auth.redirectingProvider": "Đang chuyển hướng…",
  "auth.oauth.notConfigured":
    "Phương thức đăng nhập này chưa được cấu hình trên máy chủ.",
  "auth.oauth.denied": "Đã hủy đăng nhập.",
  "auth.oauth.expired": "Lần đăng nhập đó đã hết hạn. Vui lòng thử lại.",
  "auth.oauth.emailUnverified":
    "Nhà cung cấp không trả về địa chỉ email đã xác minh.",
  "auth.oauth.noAccount":
    "Không có tài khoản Velora nào cho email đó. Hãy yêu cầu chủ sở hữu tổ chức gửi lời mời.",
  "auth.oauth.noWorkspace":
    "Tài khoản này không phải thành viên hoạt động của không gian làm việc nào.",
  "auth.oauth.failed":
    "Không thể hoàn tất đăng nhập. Vui lòng thử lại.",
  "account.title": "Tài khoản của tôi",
  "account.back": "Quay lại không gian làm việc",
  "account.loading": "Đang tải tài khoản của bạn…",
  "account.loadFailed": "Không thể tải tài khoản của bạn.",
  "account.profile.title": "Hồ sơ",
  "account.profile.subtitle":
    "Thông tin đồng nghiệp nhìn thấy trên hồ sơ và hoạt động.",
  "account.profile.fullName": "Họ và tên",
  "account.profile.email": "Email",
  "account.profile.emailHint":
    "Liên hệ chủ sở hữu tổ chức để thay đổi email đăng nhập.",
  "account.profile.jobTitle": "Chức danh",
  "account.profile.jobTitlePlaceholder": "Ví dụ: Chuyên viên khách hàng",
  "account.profile.department": "Phòng ban",
  "account.profile.departmentPlaceholder": "Ví dụ: Kinh doanh",
  "account.profile.language": "Ngôn ngữ ưa thích",
  "account.profile.save": "Lưu hồ sơ",
  "account.profile.saving": "Đang lưu…",
  "account.profile.updated": "Đã cập nhật hồ sơ",
  "account.profile.failed": "Không thể cập nhật hồ sơ của bạn.",
  "account.password.title": "Mật khẩu",
  "account.password.subtitle":
    "Sử dụng ít nhất 8 ký tự, bao gồm chữ cái và số.",
  "account.password.current": "Mật khẩu hiện tại",
  "account.password.new": "Mật khẩu mới",
  "account.password.confirm": "Xác nhận mật khẩu mới",
  "account.password.update": "Cập nhật mật khẩu",
  "account.password.updating": "Đang cập nhật…",
  "account.password.updated": "Đã đổi mật khẩu",
  "account.password.failed": "Không thể đổi mật khẩu của bạn.",
  "account.password.tooShort": "Mật khẩu mới phải có ít nhất 8 ký tự.",
  "account.password.mismatch": "Mật khẩu mới không khớp.",
  "account.password.note":
    "Đổi mật khẩu sẽ kết thúc mọi phiên hoạt động khác của tài khoản này.",
  "account.session.title": "Phiên hoạt động",
  "account.session.subtitle":
    "Tài khoản này chỉ có thể online trên một thiết bị tại một thời điểm.",
  "account.session.active": "Đang hoạt động",
  "account.session.device": "Thiết bị",
  "account.session.ip": "Địa chỉ IP",
  "account.session.signedIn": "Đăng nhập lúc",
  "account.session.lastActive": "Hoạt động gần nhất",
  "account.session.none": "Không tìm thấy phiên hoạt động.",
  "account.session.policy":
    "Vì lý do bảo mật, đăng nhập trên thiết bị khác sẽ kết thúc phiên này ngay lập tức. Không thiết bị thứ hai nào có thể online cùng lúc.",
  "account.session.signOut": "Đăng xuất khỏi thiết bị này",
  "account.workspaces.title": "Không gian làm việc",
  "account.workspaces.subtitle":
    "Các không gian làm việc tài khoản của bạn có thể truy cập.",
  "account.workspaces.current": "Hiện tại",
  "account.workspaces.switch": "Chuyển",
  "avatar.label": "Ảnh hồ sơ",
  "avatar.upload": "Tải ảnh lên",
  "avatar.change": "Đổi ảnh",
  "avatar.processing": "Đang xử lý…",
  "avatar.remove": "Xóa",
  "avatar.hint":
    "Ảnh vuông PNG, JPEG, WebP hoặc GIF tối đa 8 MB. Ảnh sẽ được tự động thu nhỏ.",
  "avatar.ariaUpload": "Tải ảnh hồ sơ lên",
  "avatar.errorType": "Chọn ảnh PNG, JPEG, WebP hoặc GIF.",
  "avatar.errorSize": "Chọn ảnh nhỏ hơn 8 MB.",
  "avatar.errorProcess": "Không thể xử lý ảnh này.",
  "timeline.title": "Lịch sử thay đổi",
  "timeline.subtitle":
    "Nhật ký vĩnh viễn của mọi thay đổi trên {entity}, bao gồm người thực hiện và nội dung thay đổi.",
  "timeline.search": "Tìm người hoặc trường",
  "timeline.searchAria": "Tìm lịch sử thay đổi",
  "timeline.filterAria": "Lọc lịch sử theo loại sự kiện",
  "timeline.filter.all": "Tất cả sự kiện",
  "timeline.filter.edits": "Chỉnh sửa",
  "timeline.filter.created": "Đã tạo",
  "timeline.filter.deleted": "Đã xóa",
  "timeline.events": "Sự kiện",
  "timeline.contributors": "Người tham gia",
  "timeline.lastChange": "Thay đổi gần nhất",
  "timeline.noChangesYet": "Chưa có thay đổi",
  "timeline.loading": "Đang tải lịch sử thay đổi",
  "timeline.failed": "Không thể tải lịch sử thay đổi",
  "timeline.tryAgain": "Thử lại",
  "timeline.emptyTitle": "Chưa ghi nhận thay đổi nào",
  "timeline.emptyBody":
    "Các thay đổi trên {entity} sẽ xuất hiện tại đây, kèm người thực hiện và các trường đã thay đổi.",
  "timeline.noMatchTitle": "Không có sự kiện phù hợp với bộ lọc",
  "timeline.noMatchBody":
    "Hãy thử từ khóa khác hoặc đặt lại loại sự kiện.",
  "timeline.clearFilters": "Xóa bộ lọc",
  "timeline.showing": "Đang hiển thị {shown} trên {total} sự kiện",
  "timeline.today": "Hôm nay",
  "timeline.yesterday": "Hôm qua",
  "timeline.eventOne": "sự kiện",
  "timeline.eventMany": "sự kiện",
  "timeline.action.created": "đã tạo",
  "timeline.action.deleted": "đã xóa",
  "timeline.action.editedThis": "đã chỉnh sửa",
  "timeline.action.editedOne": "đã chỉnh sửa {count} trường",
  "timeline.action.editedMany": "đã chỉnh sửa {count} trường",
  "timeline.action.bulkOne": "đã chỉnh sửa hàng loạt {count} trường",
  "timeline.action.bulkMany": "đã chỉnh sửa hàng loạt {count} trường",
  "timeline.bulkBadge": "Chỉnh sửa hàng loạt",
  "timeline.actionLabel.created": "Đã tạo",
  "timeline.actionLabel.edited": "Đã chỉnh sửa",
  "timeline.actionLabel.deleted": "Đã xóa",
  "timeline.notSet": "Chưa đặt",
  "timeline.entity.lead": "khách hàng tiềm năng này",
  "timeline.entity.account": "tổ chức/công ty này",
  "timeline.entity.contact": "liên hệ này",
  "timeline.entity.deal": "cơ hội này",
  "timeline.entity.campaign": "chiến dịch này",
  "timeline.entity.record": "bản ghi này",
  "timeline.entity.task": "công việc này",
  "timeline.entity.meeting": "cuộc họp này",
  "timeline.entity.call": "cuộc gọi này",
  "common.cancel": "Hủy",
  "common.save": "Lưu",
  "common.delete": "Xóa",
  "common.loading": "Đang tải…",
  "common.noPermission": "Bạn không có quyền xem mục này.",
  "common.system": "Hệ thống",
};

export const MESSAGES: Record<LocaleCode, TranslationDictionary> = {
  en: EN,
  vi: VI,
};
