import { createHash } from 'node:crypto';
import {
  BadRequestException,
  Injectable,
  Optional,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { isPaidPlan } from './billing.constants.js';
import { getBankConfig, getBankWebhookConfig } from './billing.config.js';
import { BillingReceiptService } from './billing-receipt.service.js';
import { BillingRepository } from './billing.repository.js';
import {
  extractBankPaymentReference,
  hasExplicitIncomingMarker,
  looksLikeOutgoingTransfer,
  normalizeBankAccountNumber,
  parseBankRelayPayload,
  parseVndAmountFromText,
} from './billing.webhook.util.js';
import { safeEqualText } from './providers/signature.util.js';

@Injectable()
export class BillingBankWebhookService {
  constructor(
    private readonly repository: BillingRepository,
    @Optional() private readonly receipts?: BillingReceiptService,
  ) {}

  async handleWebhook(input: {
    rawBody: Buffer | undefined;
    webhookKey: string | undefined;
  }): Promise<{ success: true }> {
    const config = getBankWebhookConfig();
    if (!config.enabled) {
      throw new ServiceUnavailableException(
        'Bank transfer reconciliation is not available yet.',
      );
    }
    if (
      !input.webhookKey ||
      !safeEqualText(input.webhookKey, config.apiKey)
    ) {
      throw new UnauthorizedException('Invalid webhook key.');
    }
    if (!input.rawBody) {
      throw new BadRequestException('Missing request body.');
    }
    const payload = parseBankRelayPayload(input.rawBody.toString('utf8'));
    if (!payload) {
      throw new BadRequestException('Invalid webhook payload.');
    }

    const bank = getBankConfig();
    const configuredAccount = normalizeBankAccountNumber(bank.accountNumber);
    const providedAccount = normalizeBankAccountNumber(payload.accountNumber);
    const allText = [payload.text, payload.content, payload.description]
      .filter(Boolean)
      .join(' ');
    const accountMatches =
      providedAccount.length > 0
        ? providedAccount === configuredAccount
        : configuredAccount.length > 0 && allText.includes(configuredAccount);
    if (!accountMatches) return { success: true };

    if (payload.transferType && payload.transferType.toLowerCase() !== 'in') {
      return { success: true };
    }
    if (looksLikeOutgoingTransfer(allText)) return { success: true };
    if (
      !payload.transferType &&
      !hasExplicitIncomingMarker(allText)
    ) {
      return { success: true };
    }

    const reference = extractBankPaymentReference(
      payload.content,
      payload.description,
      payload.text,
    );
    if (!reference) return { success: true };

    const resolved = await this.repository.resolveBankPaymentReference(reference);
    if (!resolved) return { success: true };

    const amount =
      payload.amount !== null && payload.amount > 0
        ? payload.amount
        : parseVndAmountFromText(allText);
    if (amount === null) {
      throw new BadRequestException('Could not read the transfer amount.');
    }

    const eventId =
      payload.transactionId?.trim() ||
      `hash:${createHash('sha256')
        .update([configuredAccount, amount, allText].join('|'))
        .digest('hex')}`;
    const { event, isNew } = await this.repository.beginEvent({
      provider: 'BANK',
      eventId,
      type: 'bank.transfer',
      tenantId: resolved.tenantId,
      payload: payload.raw as Prisma.InputJsonValue,
    });
    if (!isNew && event.processedAt) return { success: true };

    const activated: Array<{ tenantId: string; paymentId: string }> = [];
    const execute = async (tx?: Prisma.TransactionClient): Promise<void> => {
      if (tx && typeof this.repository.findEventById === 'function') {
        const current = await this.repository.findEventById(event.id, tx);
        if (current?.processedAt) return;
      }
      const match = await this.repository.resolveBankPaymentReference(
        reference,
        tx,
      );
      if (!match) {
        await this.markProcessed(event.id, tx);
        return;
      }
      const payment = await this.repository.findPayment(
        match.tenantId,
        match.paymentId,
        tx,
      );
      if (!payment || payment.provider !== 'BANK') {
        await this.markProcessed(event.id, tx);
        return;
      }
      if (
        payment.status === 'PAID' ||
        payment.status === 'CANCELLED' ||
        payment.status === 'EXPIRED' ||
        payment.status === 'FAILED'
      ) {
        await this.markProcessed(event.id, tx);
        return;
      }
      if (
        payment.currency.toUpperCase() !== 'VND' ||
        payment.amount !== amount
      ) {
        throw new BadRequestException('Bank transfer amount does not match.');
      }
      if (!isPaidPlan(payment.plan)) {
        await this.markProcessed(event.id, tx);
        return;
      }
      const activation = {
        tenantId: match.tenantId,
        paymentId: payment.id,
        plan: payment.plan,
        interval: payment.interval,
        provider: 'BANK' as const,
        providerRef: `relay:${event.eventId}`,
        startAtExistingEnd: true,
        auditAction: 'BILLING_PAYMENT_CONFIRMED',
      };
      if (tx) await this.repository.activatePayment(activation, tx);
      else await this.repository.activatePayment(activation);
      activated.push({ tenantId: match.tenantId, paymentId: payment.id });
      await this.markProcessed(event.id, tx);
    };

    try {
      await this.repository.runWithEventLock('BANK', event.id, execute);
    } catch (error) {
      await this.repository.markEventFailed(
        event.id,
        error instanceof Error ? error.message : 'Unknown webhook error',
      );
      throw error;
    }
    for (const receipt of activated) {
      void this.receipts?.sendReceiptForPayment(
        receipt.tenantId,
        receipt.paymentId,
      );
    }
    return { success: true };
  }

  private markProcessed(
    eventId: string,
    tx?: Prisma.TransactionClient,
  ): Promise<void> {
    return tx
      ? this.repository.markEventProcessed(eventId, tx)
      : this.repository.markEventProcessed(eventId);
  }
}
