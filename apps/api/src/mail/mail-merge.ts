export interface MassEmailRecipient {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string;
  company: string;
  title: string | null;
}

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
