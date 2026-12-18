export interface ContactSupportDto {
  name?: unknown;
  email?: unknown;
  subject?: unknown;
  message?: unknown;
  workspace?: unknown;
}

export interface ContactSupportResponseDto {
  sent: boolean;
  supportEmail: string;
}
