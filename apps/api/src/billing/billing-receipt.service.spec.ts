import { Logger } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { BillingPayment } from '../generated/prisma/client.js';
import type { MailService } from '../mail/mail.service.js';
import type { BillingReceiptRepository } from './billing-receipt.repository.js';
import {
  BillingReceiptService,
  buildBillingReceiptEmail,
  formatBillingReceiptAmount,
} from './billing-receipt.service.js';

const PAID_PAYMENT = {
  id: 'pay_1',
  tenantId: 'tenant_1',
  reference: 'VL9A2B3C4D5E',
  provider: 'STRIPE',
  status: 'PAID',
  plan: 'PRO',
  interval: 'MONTHLY',
  amount: 2900,
  currency: 'USD',
  createdById: 'user_1',
  paidAt: new Date('2026-12-18T10:00:00.000Z'),
  periodEnd: new Date('2027-01-18T10:00:00.000Z'),
  receiptEmailedAt: null,
} as unknown as BillingPayment;

describe('billing receipt formatting', () => {
  it('formats USD minor units and VND whole amounts', () => {
    expect(formatBillingReceiptAmount(2900, 'USD')).toBe('$29.00 USD');
    expect(formatBillingReceiptAmount(690000, 'VND')).toBe('690,000 VND');
  });

  it('builds a receipt with workspace, plan, amount, method, reference, and period end', () => {
    const email = buildBillingReceiptEmail({
      payment: PAID_PAYMENT,
      tenantName: 'Billing Test Co',
      recipientName: 'Billing Test',
      billingUrl: 'https://app.example.com/organization?tab=billing',
    });
    expect(email.subject).toContain('Growth');
    expect(email.subject).toContain('VL9A2B3C4D5E');
    expect(email.text).toContain('Hello Billing Test,');
    expect(email.text).toContain('Workspace: Billing Test Co');
    expect(email.text).toContain('Plan: Growth (Monthly)');
    expect(email.text).toContain('Amount paid: $29.00 USD');
    expect(email.text).toContain('Payment method: Card (Stripe)');
    expect(email.text).toContain('Payment reference: VL9A2B3C4D5E');
    expect(email.text).toContain('Paid on: 2026-12-18');
    expect(email.text).toContain('Paid period ends: 2027-01-18');
    expect(email.text).toContain(
      'https://app.example.com/organization?tab=billing',
    );
  });

  it('uses the bank transfer method label for VND bank receipts', () => {
    const email = buildBillingReceiptEmail({
      payment: {
        ...PAID_PAYMENT,
        provider: 'BANK',
        amount: 690000,
        currency: 'VND',
      } as BillingPayment,
      tenantName: 'Billing Test Co',
      recipientName: null,
      billingUrl: 'http://localhost:3000/organization?tab=billing',
    });
    expect(email.text).toContain('Hello,');
    expect(email.text).toContain('Amount paid: 690,000 VND');
    expect(email.text).toContain('Payment method: Bank transfer (VietQR)');
  });
});

describe('BillingReceiptService', () => {
  function makeService() {
    const repository = {
      claimPaymentReceipt: vi.fn(),
      releasePaymentReceipt: vi.fn().mockResolvedValue(undefined),
      findRecipient: vi.fn(),
    };
    const mailService = { send: vi.fn().mockResolvedValue(undefined) };
    const service = new BillingReceiptService(
      repository as unknown as BillingReceiptRepository,
      mailService as unknown as MailService,
    );
    return { service, repository, mailService };
  }

  it('claims the payment, sends the receipt, and returns true', async () => {
    const { service, repository, mailService } = makeService();
    repository.claimPaymentReceipt.mockResolvedValue(PAID_PAYMENT);
    repository.findRecipient.mockResolvedValue({
      tenantName: 'Billing Test Co',
      email: 'owner@example.com',
      name: 'Owner',
    });

    await expect(
      service.sendReceiptForPayment('tenant_1', 'pay_1'),
    ).resolves.toBe(true);
    expect(mailService.send).toHaveBeenCalledWith({
      to: 'owner@example.com',
      subject: expect.stringContaining('Velora CRM payment receipt'),
      text: expect.stringContaining('Workspace: Billing Test Co'),
    });
  });

  it('does nothing when the payment was already emailed or is not paid', async () => {
    const { service, repository, mailService } = makeService();
    repository.claimPaymentReceipt.mockResolvedValue(null);
    await expect(
      service.sendReceiptForPayment('tenant_1', 'pay_1'),
    ).resolves.toBe(false);
    expect(repository.findRecipient).not.toHaveBeenCalled();
    expect(mailService.send).not.toHaveBeenCalled();
  });

  it('releases the claim and logs when email delivery fails', async () => {
    const warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
    const { service, repository, mailService } = makeService();
    repository.claimPaymentReceipt.mockResolvedValue(PAID_PAYMENT);
    repository.findRecipient.mockResolvedValue({
      tenantName: 'Billing Test Co',
      email: 'owner@example.com',
      name: 'Owner',
    });
    mailService.send.mockRejectedValue(new Error('SMTP unavailable'));

    await expect(
      service.sendReceiptForPayment('tenant_1', 'pay_1'),
    ).resolves.toBe(false);
    expect(repository.releasePaymentReceipt).toHaveBeenCalledWith(
      'tenant_1',
      'pay_1',
    );
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('Could not send billing receipt'),
    );
    warn.mockRestore();
  });
});
