import type { MemberRole } from '../generated/prisma/client.js';

export const PERMISSIONS = {
  LEADS_READ: 'leads:read',
  LEADS_CREATE: 'leads:create',
  LEADS_UPDATE: 'leads:update',
  LEADS_DELETE: 'leads:delete',
  LEADS_BULK: 'leads:bulk',
  LEADS_EXPORT: 'leads:export',

  CONTACTS_READ: 'contacts:read',
  CONTACTS_CREATE: 'contacts:create',
  CONTACTS_UPDATE: 'contacts:update',
  CONTACTS_DELETE: 'contacts:delete',
  CONTACTS_BULK: 'contacts:bulk',
  CONTACTS_EXPORT: 'contacts:export',

  ACCOUNTS_READ: 'accounts:read',
  ACCOUNTS_CREATE: 'accounts:create',
  ACCOUNTS_UPDATE: 'accounts:update',
  ACCOUNTS_DELETE: 'accounts:delete',
  ACCOUNTS_BULK: 'accounts:bulk',
  ACCOUNTS_EXPORT: 'accounts:export',

  DEALS_READ: 'deals:read',
  DEALS_CREATE: 'deals:create',
  DEALS_UPDATE: 'deals:update',
  DEALS_DELETE: 'deals:delete',
  DEALS_BULK: 'deals:bulk',
  DEALS_EXPORT: 'deals:export',

  ACTIVITIES_READ: 'activities:read',
  ACTIVITIES_CREATE: 'activities:create',
  ACTIVITIES_UPDATE: 'activities:update',
  ACTIVITIES_DELETE: 'activities:delete',
  ACTIVITIES_BULK: 'activities:bulk',
  ACTIVITIES_EXPORT: 'activities:export',

  CAMPAIGNS_READ: 'campaigns:read',
  CAMPAIGNS_CREATE: 'campaigns:create',
  CAMPAIGNS_UPDATE: 'campaigns:update',
  CAMPAIGNS_DELETE: 'campaigns:delete',
  CAMPAIGNS_BULK: 'campaigns:bulk',
  CAMPAIGNS_EXPORT: 'campaigns:export',

  NOTES_READ: 'notes:read',
  NOTES_CREATE: 'notes:create',
  NOTES_UPDATE: 'notes:update',
  NOTES_DELETE: 'notes:delete',

  DOCUMENTS_READ: 'documents:read',
  DOCUMENTS_CREATE: 'documents:create',
  DOCUMENTS_DELETE: 'documents:delete',

  HISTORY_READ: 'history:read',

  ANALYTICS_READ: 'analytics:read',
  ANALYTICS_MANAGE: 'analytics:manage',

  ORGANIZATION_READ: 'organization:read',
  ORGANIZATION_UPDATE: 'organization:update',

  MEMBERS_READ: 'members:read',
  MEMBERS_UPDATE: 'members:update',
  MEMBERS_REMOVE: 'members:remove',

  INVITATIONS_READ: 'invitations:read',
  INVITATIONS_CREATE: 'invitations:create',
  INVITATIONS_REVOKE: 'invitations:revoke',

  ROLES_READ: 'roles:read',
  ROLES_MANAGE: 'roles:manage',

  AUDIT_READ: 'audit:read',

  BILLING_READ: 'billing:read',
  BILLING_MANAGE: 'billing:manage',
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ALL_PERMISSIONS: readonly Permission[] =
  Object.values(PERMISSIONS);

export const PERMISSION_SET = new Set<string>(ALL_PERMISSIONS);

export interface PermissionGroupDefinition {
  key: string;
  category: 'crm' | 'organization';
  label: string;
  permissions: readonly {
    key: Permission;
    action: string;
    label: string;
  }[];
}

export const PERMISSION_CATALOG: readonly PermissionGroupDefinition[] = [
  {
    key: 'leads',
    category: 'crm',
    label: 'Leads',
    permissions: [
      { key: PERMISSIONS.LEADS_READ, action: 'read', label: 'View' },
      { key: PERMISSIONS.LEADS_CREATE, action: 'create', label: 'Create' },
      { key: PERMISSIONS.LEADS_UPDATE, action: 'update', label: 'Edit' },
      { key: PERMISSIONS.LEADS_DELETE, action: 'delete', label: 'Delete' },
      { key: PERMISSIONS.LEADS_BULK, action: 'bulk', label: 'Bulk Actions' },
      { key: PERMISSIONS.LEADS_EXPORT, action: 'export', label: 'Export' },
    ],
  },
  {
    key: 'contacts',
    category: 'crm',
    label: 'Contacts',
    permissions: [
      { key: PERMISSIONS.CONTACTS_READ, action: 'read', label: 'View' },
      { key: PERMISSIONS.CONTACTS_CREATE, action: 'create', label: 'Create' },
      { key: PERMISSIONS.CONTACTS_UPDATE, action: 'update', label: 'Edit' },
      { key: PERMISSIONS.CONTACTS_DELETE, action: 'delete', label: 'Delete' },
      { key: PERMISSIONS.CONTACTS_BULK, action: 'bulk', label: 'Bulk Actions' },
      { key: PERMISSIONS.CONTACTS_EXPORT, action: 'export', label: 'Export' },
    ],
  },
  {
    key: 'accounts',
    category: 'crm',
    label: 'Accounts',
    permissions: [
      { key: PERMISSIONS.ACCOUNTS_READ, action: 'read', label: 'View' },
      { key: PERMISSIONS.ACCOUNTS_CREATE, action: 'create', label: 'Create' },
      { key: PERMISSIONS.ACCOUNTS_UPDATE, action: 'update', label: 'Edit' },
      { key: PERMISSIONS.ACCOUNTS_DELETE, action: 'delete', label: 'Delete' },
      { key: PERMISSIONS.ACCOUNTS_BULK, action: 'bulk', label: 'Bulk Actions' },
      { key: PERMISSIONS.ACCOUNTS_EXPORT, action: 'export', label: 'Export' },
    ],
  },
  {
    key: 'deals',
    category: 'crm',
    label: 'Deals',
    permissions: [
      { key: PERMISSIONS.DEALS_READ, action: 'read', label: 'View' },
      { key: PERMISSIONS.DEALS_CREATE, action: 'create', label: 'Create' },
      { key: PERMISSIONS.DEALS_UPDATE, action: 'update', label: 'Edit' },
      { key: PERMISSIONS.DEALS_DELETE, action: 'delete', label: 'Delete' },
      { key: PERMISSIONS.DEALS_BULK, action: 'bulk', label: 'Bulk Actions' },
      { key: PERMISSIONS.DEALS_EXPORT, action: 'export', label: 'Export' },
    ],
  },
  {
    key: 'activities',
    category: 'crm',
    label: 'Tasks, Meetings & Calls',
    permissions: [
      { key: PERMISSIONS.ACTIVITIES_READ, action: 'read', label: 'View' },
      { key: PERMISSIONS.ACTIVITIES_CREATE, action: 'create', label: 'Create' },
      { key: PERMISSIONS.ACTIVITIES_UPDATE, action: 'update', label: 'Edit' },
      { key: PERMISSIONS.ACTIVITIES_DELETE, action: 'delete', label: 'Delete' },
      {
        key: PERMISSIONS.ACTIVITIES_BULK,
        action: 'bulk',
        label: 'Bulk Actions',
      },
      { key: PERMISSIONS.ACTIVITIES_EXPORT, action: 'export', label: 'Export' },
    ],
  },
  {
    key: 'campaigns',
    category: 'crm',
    label: 'Campaigns',
    permissions: [
      { key: PERMISSIONS.CAMPAIGNS_READ, action: 'read', label: 'View' },
      { key: PERMISSIONS.CAMPAIGNS_CREATE, action: 'create', label: 'Create' },
      { key: PERMISSIONS.CAMPAIGNS_UPDATE, action: 'update', label: 'Edit' },
      { key: PERMISSIONS.CAMPAIGNS_DELETE, action: 'delete', label: 'Delete' },
      {
        key: PERMISSIONS.CAMPAIGNS_BULK,
        action: 'bulk',
        label: 'Bulk Actions',
      },
      { key: PERMISSIONS.CAMPAIGNS_EXPORT, action: 'export', label: 'Export' },
    ],
  },
  {
    key: 'notes',
    category: 'crm',
    label: 'Notes',
    permissions: [
      { key: PERMISSIONS.NOTES_READ, action: 'read', label: 'View Notes' },
      { key: PERMISSIONS.NOTES_CREATE, action: 'create', label: 'Add Notes' },
      { key: PERMISSIONS.NOTES_UPDATE, action: 'update', label: 'Edit Notes' },
      {
        key: PERMISSIONS.NOTES_DELETE,
        action: 'delete',
        label: 'Delete Notes',
      },
    ],
  },
  {
    key: 'history',
    category: 'crm',
    label: 'Record History',
    permissions: [
      {
        key: PERMISSIONS.HISTORY_READ,
        action: 'read',
        label: 'View Record Timeline',
      },
    ],
  },
  {
    key: 'documents',
    category: 'crm',
    label: 'Documents',
    permissions: [
      {
        key: PERMISSIONS.DOCUMENTS_READ,
        action: 'read',
        label: 'View Documents',
      },
      {
        key: PERMISSIONS.DOCUMENTS_CREATE,
        action: 'create',
        label: 'Upload Documents',
      },
      {
        key: PERMISSIONS.DOCUMENTS_DELETE,
        action: 'delete',
        label: 'Delete Documents',
      },
    ],
  },
  {
    key: 'analytics',
    category: 'crm',
    label: 'Analytics & Dashboards',
    permissions: [
      {
        key: PERMISSIONS.ANALYTICS_READ,
        action: 'read',
        label: 'View Dashboards',
      },
      {
        key: PERMISSIONS.ANALYTICS_MANAGE,
        action: 'manage',
        label: 'Create & Manage Dashboards',
      },
    ],
  },
  {
    key: 'organization',
    category: 'organization',
    label: 'Organization & Localization',
    permissions: [
      {
        key: PERMISSIONS.ORGANIZATION_READ,
        action: 'read',
        label: 'View Settings',
      },
      {
        key: PERMISSIONS.ORGANIZATION_UPDATE,
        action: 'update',
        label: 'Edit Settings',
      },
    ],
  },
  {
    key: 'members',
    category: 'organization',
    label: 'Members Directory',
    permissions: [
      { key: PERMISSIONS.MEMBERS_READ, action: 'read', label: 'View Members' },
      {
        key: PERMISSIONS.MEMBERS_UPDATE,
        action: 'update',
        label: 'Manage Roles & Status',
      },
      {
        key: PERMISSIONS.MEMBERS_REMOVE,
        action: 'remove',
        label: 'Remove Members',
      },
    ],
  },
  {
    key: 'invitations',
    category: 'organization',
    label: 'Invitations',
    permissions: [
      {
        key: PERMISSIONS.INVITATIONS_READ,
        action: 'read',
        label: 'View Invites',
      },
      {
        key: PERMISSIONS.INVITATIONS_CREATE,
        action: 'create',
        label: 'Send & Resend Invites',
      },
      {
        key: PERMISSIONS.INVITATIONS_REVOKE,
        action: 'revoke',
        label: 'Revoke Invites',
      },
    ],
  },
  {
    key: 'roles',
    category: 'organization',
    label: 'Roles & Permissions',
    permissions: [
      { key: PERMISSIONS.ROLES_READ, action: 'read', label: 'View Roles' },
      {
        key: PERMISSIONS.ROLES_MANAGE,
        action: 'manage',
        label: 'Create & Edit Roles',
      },
    ],
  },
  {
    key: 'audit',
    category: 'organization',
    label: 'Security & Audit Log',
    permissions: [
      { key: PERMISSIONS.AUDIT_READ, action: 'read', label: 'View Audit Log' },
    ],
  },
  {
    key: 'billing',
    category: 'organization',
    label: 'Plan & Billing',
    permissions: [
      {
        key: PERMISSIONS.BILLING_READ,
        action: 'read',
        label: 'View Plan & Payments',
      },
      {
        key: PERMISSIONS.BILLING_MANAGE,
        action: 'manage',
        label: 'Manage Plan & Payments',
      },
    ],
  },
];

const CRM_ALL_PERMISSIONS: Permission[] = PERMISSION_CATALOG.filter(
  (group) => group.category === 'crm',
).flatMap((group) => group.permissions.map((perm) => perm.key));

const CRM_READ_PERMISSIONS: Permission[] = PERMISSION_CATALOG.filter(
  (group) => group.category === 'crm',
).flatMap((group) =>
  group.permissions
    .filter((perm) => perm.action === 'read')
    .map((perm) => perm.key),
);

export const DEFAULT_ROLE_PERMISSIONS: Record<
  MemberRole,
  readonly Permission[]
> = {
  OWNER: ALL_PERMISSIONS,
  ADMIN: ALL_PERMISSIONS,
  MEMBER: [
    ...CRM_ALL_PERMISSIONS,
    PERMISSIONS.ORGANIZATION_READ,
    PERMISSIONS.MEMBERS_READ,
    PERMISSIONS.ROLES_READ,
  ],
  VIEWER: [
    ...CRM_READ_PERMISSIONS,
    PERMISSIONS.ORGANIZATION_READ,
    PERMISSIONS.MEMBERS_READ,
    PERMISSIONS.ROLES_READ,
  ],
};

export interface SystemRoleDefinition {
  slug: string;
  name: string;
  description: string;
  baseRole: MemberRole;
  permissions: readonly Permission[];
}

export const SYSTEM_ROLE_DEFINITIONS: readonly SystemRoleDefinition[] = [
  {
    slug: 'owner',
    name: 'Owner',
    description:
      'Full control over the organization, billing plan, ownership transfer, members, roles, and all CRM data.',
    baseRole: 'OWNER',
    permissions: DEFAULT_ROLE_PERMISSIONS.OWNER,
  },
  {
    slug: 'admin',
    name: 'Admin',
    description:
      'Manages organization settings, language, members, invitations, custom roles, audit logs, and all CRM records.',
    baseRole: 'ADMIN',
    permissions: DEFAULT_ROLE_PERMISSIONS.ADMIN,
  },
  {
    slug: 'member',
    name: 'Member',
    description:
      'Standard CRM contributor with full create, edit, bulk, and export access across sales and marketing modules.',
    baseRole: 'MEMBER',
    permissions: DEFAULT_ROLE_PERMISSIONS.MEMBER,
  },
  {
    slug: 'viewer',
    name: 'Viewer',
    description:
      'Read-only workspace visibility across CRM records, team directory, and organization settings.',
    baseRole: 'VIEWER',
    permissions: DEFAULT_ROLE_PERMISSIONS.VIEWER,
  },
];

export const ROLE_RANK: Record<MemberRole, number> = {
  OWNER: 4,
  ADMIN: 3,
  MEMBER: 2,
  VIEWER: 1,
};

export function normalizePermissions(input: readonly string[]): Permission[] {
  const unique = new Set<Permission>();
  for (const item of input) {
    if (PERMISSION_SET.has(item)) {
      unique.add(item as Permission);
    }
  }
  return Array.from(unique);
}

export function resolveEffectivePermissions(
  baseRole: MemberRole,
  customPermissions?: readonly string[] | null,
): Permission[] {
  if (baseRole === 'OWNER') {
    return [...ALL_PERMISSIONS];
  }
  if (customPermissions && customPermissions.length > 0) {
    return normalizePermissions(customPermissions);
  }
  return [...DEFAULT_ROLE_PERMISSIONS[baseRole]];
}
