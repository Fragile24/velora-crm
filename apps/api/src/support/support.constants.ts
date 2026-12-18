export const DEFAULT_SUPPORT_EMAIL = 'huynhminhthang246@gmail.com';
export const MAX_SUPPORT_NAME_LENGTH = 120;
export const MAX_SUPPORT_EMAIL_LENGTH = 254;
export const MAX_SUPPORT_SUBJECT_LENGTH = 160;
export const MAX_SUPPORT_MESSAGE_LENGTH = 5_000;
export const MAX_SUPPORT_WORKSPACE_LENGTH = 200;

export function getSupportEmail(): string {
  return (
    process.env.SUPPORT_EMAIL?.trim().toLowerCase() || DEFAULT_SUPPORT_EMAIL
  );
}
