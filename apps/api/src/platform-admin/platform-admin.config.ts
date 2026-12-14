function readEnv(name: string): string {
  return process.env[name]?.trim() ?? '';
}

export function getPlatformAdminEmails(): Set<string> {
  const raw = readEnv('PLATFORM_ADMIN_EMAILS');
  if (!raw) return new Set();
  return new Set(
    raw
      .split(',')
      .map((entry) => entry.trim().toLowerCase())
      .filter(Boolean),
  );
}

export function isPlatformAdmin(email: string | null | undefined): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;
  return getPlatformAdminEmails().has(normalized);
}
