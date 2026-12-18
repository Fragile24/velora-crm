export interface MassEmailRecipient {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string;
  company: string;
  title: string | null;
}

export const MAX_MASS_EMAIL_RECIPIENTS = 200;

export function renderMassEmail(
  template: string,
  recipient: MassEmailRecipient,
): string {
  return template
    .replaceAll('{{firstName}}', recipient.firstName ?? 'there')
    .replaceAll('{{lastName}}', recipient.lastName ?? '')
    .replaceAll('{{company}}', recipient.company ?? '')
    .replaceAll('{{title}}', recipient.title ?? '');
}
