import {
  BadRequestException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Prisma } from '../generated/prisma/client.js';
import { BillingBankWebhookService } from './billing-bank-webhook.service.js';
import type { BillingReceiptService } from './billing-receipt.service.js';
import type { BillingRepository } from './billing.repository.js';

const ENV_KEYS = [
  'BILLING_BANK_BIN',
  'BILLING_BANK_NAME',
  'BILLING_BANK_ACCOUNT_NUMBER',
  'BILLING_BANK_ACCOUNT_NAME',
  'BILLING_BANK_WEBHOOK_KEY',
] as const;

function makeService(receipts?: {
  sendReceiptForPayment: ReturnType<typeof vi.fn>;
}) {
  const repository = {
    resolveBankPaymentReference: vi.fn(),
    beginEvent: vi.fn(),
    findEventById: vi.fn(),
    findPayment: vi.fn(),
    activatePayment: vi.fn().mockResolvedValue({}),
    markEventProcessed: vi.fn().mockResolvedValue(undefined),
    markEventFailed: vi.fn().mockResolvedValue(undefined),
    runWithEventLock: vi.fn(
      async (
        _provider: string,
        _scope: string,
        op: (tx: Prisma.TransactionClient) => Promise<void>,
      ) => op({ tx: 'lock' } as unknown as Prisma.TransactionClient),
    ),
  };
  const service = new BillingBankWebhookService(
    repository as unknown as BillingRepository,
    receipts as unknown as BillingReceiptService | undefined,
  );
  return { service, repository, receipts };
}

const PENDING_BANK_PAYMENT = {
  id: 'pay_1',
  provider: 'BANK',
  status: 'AWAITING_REVIEW',
  plan: 'PRO',
  interval: 'MONTHLY',
  amount: 690000,
  currency: 'VND',
  reference: 'VL9A2B3C4D5E',
};

function notificationPayload(overrides: Record<string, unknown> = {}) {
  return {
    accountNumber: '9704051028195496',
    text: 'Agribank: TK 9704051028195496 bien dong +690,000 VND ND: VELORA VL9A2B3C4D5E',
    ...overrides,
  };
}

function request(payload: Record<string, unknown>, key = 'relay_key') {
  return {
    rawBody: Buffer.from(JSON.stringify(payload)),
    webhookKey: key,
  };
}

describe('BillingBankWebhookService', () => {
  const saved = new Map<string, string | undefined>();

  beforeEach(() => {
    for (const key of ENV_KEYS) {
      saved.set(key, process.env[key]);
      delete process.env[key];
    }
  });

  afterEach(() => {
    for (const key of ENV_KEYS) {
      const value = saved.get(key);
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  function configure() {
    process.env.BILLING_BANK_BIN = '970405';
    process.env.BILLING_BANK_NAME = 'Agribank';
    process.env.BILLING_BANK_ACCOUNT_NUMBER = '9704051028195496';
    process.env.BILLING_BANK_ACCOUNT_NAME = 'HUYNH MINH THANG';
    process.env.BILLING_BANK_WEBHOOK_KEY = 'relay_key';
  }

  it('stays disabled until bank details and a webhook key are configured', async () => {
    const { service } = makeService();
    await expect(service.handleWebhook(request(notificationPayload()))).rejects.toThrow(
      ServiceUnavailableException,
    );
  });

  it('rejects a request with a missing or wrong webhook key', async () => {
    configure();
    const { service } = makeService();
    await expect(
      service.handleWebhook(request(notificationPayload(), 'wrong_key')),
    ).rejects.toThrow(UnauthorizedException);
    await expect(
      service.handleWebhook({
        rawBody: Buffer.from(JSON.stringify(notificationPayload())),
        webhookKey: undefined,
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('ignores other accounts, outgoing transfers, and memos without a reference', async () => {
    configure();
    const { service, repository } = makeService();
    await expect(
      service.handleWebhook(
        request(notificationPayload({ accountNumber: '999999999' })),
      ),
    ).resolves.toEqual({ success: true });
    await expect(
      service.handleWebhook(
        request(
          notificationPayload({
            text: 'Agribank: TK 9704051028195496 -690,000 VND ND: VELORA VL9A2B3C4D5E',
          }),
        ),
      ),
    ).resolves.toEqual({ success: true });
    await expect(
      service.handleWebhook(
        request(
          notificationPayload({
            text: 'Chuyen tien 690,000 VND den STK 123456 ND: VELORA VL9A2B3C4D5E',
          }),
        ),
      ),
    ).resolves.toEqual({ success: true });
    await expect(
      service.handleWebhook(
        request(
          notificationPayload({
            text: 'Agribank: TK 9704051028195496 690,000 VND ND: VELORA VL9A2B3C4D5E',
          }),
        ),
      ),
    ).resolves.toEqual({ success: true });
    await expect(
      service.handleWebhook(
        request(notificationPayload({ text: 'Agribank: +690,000 VND tien hang' })),
      ),
    ).resolves.toEqual({ success: true });

    expect(repository.beginEvent).not.toHaveBeenCalled();
    expect(repository.activatePayment).not.toHaveBeenCalled();
  });

  it('parses the amount from the notification text and activates the payment', async () => {
    configure();
    const receipts = { sendReceiptForPayment: vi.fn().mockResolvedValue(true) };
    const { service, repository } = makeService(receipts);
    repository.resolveBankPaymentReference.mockResolvedValue({
      paymentId: 'pay_1',
      tenantId: 'tenant_1',
    });
    repository.beginEvent.mockResolvedValue({
      event: { id: 'be_1', eventId: 'hash:abc', processedAt: null },
      isNew: true,
    });
    repository.findPayment.mockResolvedValue(PENDING_BANK_PAYMENT);

    const result = await service.handleWebhook(request(notificationPayload()));

    expect(result).toEqual({ success: true });
    expect(repository.beginEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        provider: 'BANK',
        tenantId: 'tenant_1',
        type: 'bank.transfer',
      }),
    );
    expect(repository.activatePayment).toHaveBeenCalledWith(
      {
        tenantId: 'tenant_1',
        paymentId: 'pay_1',
        plan: 'PRO',
        interval: 'MONTHLY',
        provider: 'BANK',
        providerRef: 'relay:hash:abc',
        startAtExistingEnd: true,
        auditAction: 'BILLING_PAYMENT_CONFIRMED',
      },
      { tx: 'lock' },
    );
    expect(repository.markEventProcessed).toHaveBeenCalledWith('be_1', {
      tx: 'lock',
    });
    expect(receipts.sendReceiptForPayment).toHaveBeenCalledWith(
      'tenant_1',
      'pay_1',
    );
  });

  it('rejects an unreadable amount and an amount mismatch', async () => {
    configure();
    const { service, repository } = makeService();
    repository.resolveBankPaymentReference.mockResolvedValue({
      paymentId: 'pay_1',
      tenantId: 'tenant_1',
    });
    repository.beginEvent.mockResolvedValue({
      event: { id: 'be_2', eventId: 'tx:1', processedAt: null },
      isNew: true,
    });

    await expect(
      service.handleWebhook(
        request({
          accountNumber: '9704051028195496',
          transferType: 'in',
          text: 'VELORA VL9A2B3C4D5E',
        }),
      ),
    ).rejects.toThrow('Could not read the transfer amount.');
    expect(repository.activatePayment).not.toHaveBeenCalled();

    repository.findPayment.mockResolvedValue({
      ...PENDING_BANK_PAYMENT,
      amount: 2490000,
    });
    await expect(
      service.handleWebhook(
        request(notificationPayload({ transactionId: 'tx-1' })),
      ),
    ).rejects.toThrow(BadRequestException);
    expect(repository.activatePayment).not.toHaveBeenCalled();
    expect(repository.markEventFailed).toHaveBeenCalledWith(
      'be_2',
      'Bank transfer amount does not match.',
    );
  });

  it('does not reprocess duplicate or already-paid payments', async () => {
    configure();
    const { service, repository } = makeService();
    repository.resolveBankPaymentReference.mockResolvedValue({
      paymentId: 'pay_1',
      tenantId: 'tenant_1',
    });
    repository.beginEvent.mockResolvedValue({
      event: { id: 'be_3', processedAt: new Date() },
      isNew: false,
    });

    await expect(
      service.handleWebhook(request(notificationPayload())),
    ).resolves.toEqual({ success: true });
    expect(repository.runWithEventLock).not.toHaveBeenCalled();

    repository.beginEvent.mockResolvedValue({
      event: { id: 'be_4', processedAt: null },
      isNew: true,
    });
    repository.findPayment.mockResolvedValue({
      ...PENDING_BANK_PAYMENT,
      status: 'PAID',
    });
    await expect(
      service.handleWebhook(
        request(notificationPayload({ transactionId: 'tx-2' })),
      ),
    ).resolves.toEqual({ success: true });
    expect(repository.activatePayment).not.toHaveBeenCalled();
    expect(repository.markEventProcessed).toHaveBeenCalledWith('be_4', {
      tx: 'lock',
    });
  });
});
