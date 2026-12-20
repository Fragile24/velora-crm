import { Injectable, Logger } from '@nestjs/common';
import type { BillingPayment } from '../generated/prisma/client.js';
import { MailService } from '../mail/mail.service.js';
import { getBillingWebUrls } from './billing.config.js';
import { getPlanLabel } from './billing.constants.js';
import { BillingReceiptRepository } from './billing-receipt.repository.js';

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  STRIPE: 'Card (Stripe)',
  BANK: 'Bank transfer (VietQR)',
};

export function formatBillingReceiptAmount(
  amount: number,
  currency: string,
): string {
  const code = currency.toUpperCase();
  const major = code === 'VND' ? amount : amount / 100;
  if (code === 'USD') {
    return `$${major.toFixed(2)} USD`;
  }
  if (code === 'VND') {
    return `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(major)} VND`;
  }
  return `${new Intl.NumberFormat('en-US').format(major)} ${code}`;
}

function formatReceiptDate(value: Date | null): string {
  return value ? value.toISOString().slice(0, 10) : 'Not available';
}

export function buildBillingReceiptEmail(input: {
  payment: BillingPayment;
  tenantName: string;
  recipientName: string | null;
  billingUrl: string;
}): { subject: string; text: string } {
  const planName = getPlanLabel(input.payment.plan);
  const interval = input.payment.interval === 'YEARLY' ? 'Yearly' : 'Monthly';
  const method =
    PAYMENT_METHOD_LABELS[input.payment.provider] ?? input.payment.provider;
  const greeting = input.recipientName
    ? `Hello ${input.recipientName},`
    : 'Hello,';
  const text = [
    'Velora CRM - Payment receipt',
    '',
    greeting,
    '',
    'Your payment has been received and your workspace plan is active.',
    '',
    `Workspace: ${input.tenantName}`,
    `Plan: ${planName} (${interval})`,
    `Amount paid: ${formatBillingReceiptAmount(input.payment.amount, input.payment.currency)}`,
    `Payment method: ${method}`,
    `Payment reference: ${input.payment.reference}`,
    `Paid on: ${formatReceiptDate(input.payment.paidAt)}`,
    `Paid period ends: ${formatReceiptDate(input.payment.periodEnd)}`,
    '',
    `Manage billing: ${input.billingUrl}`,
    '',
    'Thank you for choosing Velora CRM.',
  ].join('\n');
  return {
    subject: `Velora CRM payment receipt - ${planName} (${input.payment.reference})`,
    text,
  };
}

@Injectable()
export class BillingReceiptService {
  private readonly logger = new Logger(BillingReceiptService.name);

  constructor(
    private readonly repository: BillingReceiptRepository,
    private readonly mailService: MailService,
  ) {}

  async sendReceiptForPayment(
    tenantId: string,
    paymentId: string,
  ): Promise<boolean> {
    let claimed = false;
    try {
      const payment = await this.repository.claimPaymentReceipt(
        tenantId,
        paymentId,
      );
      if (!payment) return false;
      claimed = true;

      const recipient = await this.repository.findRecipient(
        tenantId,
        payment.createdById,
      );
      if (!recipient) {
        await this.repository.releasePaymentReceipt(tenantId, paymentId);
        return false;
      }
      const email = buildBillingReceiptEmail({
        payment,
        tenantName: recipient.tenantName,
        recipientName: recipient.name,
        billingUrl: `${getBillingWebUrls().webApp}/organization?tab=billing`,
      });
      await this.mailService.send({
        to: recipient.email,
        subject: email.subject,
        text: email.text,
      });
      return true;
    } catch (error) {
      if (claimed) {
        await this.repository
          .releasePaymentReceipt(tenantId, paymentId)
          .catch(() => undefined);
      }
      this.logger.warn(
        `Could not send billing receipt for payment ${paymentId}: ${
          error instanceof Error ? error.message : 'unknown error'
        }`,
      );
      return false;
    }
  }
}
