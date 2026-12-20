import { Injectable } from '@nestjs/common';
import { TenantDbService } from '../database/tenant-db.service.js';
import type { BillingPayment } from '../generated/prisma/client.js';

export interface BillingReceiptRecipient {
  tenantName: string;
  email: string;
  name: string | null;
}

@Injectable()
export class BillingReceiptRepository {
  constructor(private readonly tenantDb: TenantDbService) {}

  claimPaymentReceipt(
    tenantId: string,
    paymentId: string,
  ): Promise<BillingPayment | null> {
    return this.tenantDb.withExplicitTenant(tenantId, async (tx, activeId) => {
      const claim = await tx.billingPayment.updateMany({
        where: {
          id: paymentId,
          tenantId: activeId,
          status: 'PAID',
          receiptEmailedAt: null,
        },
        data: { receiptEmailedAt: new Date() },
      });
      if (claim.count === 0) return null;
      return tx.billingPayment.findFirst({
        where: { id: paymentId, tenantId: activeId },
      });
    });
  }

  async releasePaymentReceipt(
    tenantId: string,
    paymentId: string,
  ): Promise<void> {
    await this.tenantDb.withExplicitTenant(tenantId, async (tx, activeId) => {
      await tx.billingPayment.updateMany({
        where: { id: paymentId, tenantId: activeId, status: 'PAID' },
        data: { receiptEmailedAt: null },
      });
    });
  }

  async findRecipient(
    tenantId: string,
    createdById: string | null,
  ): Promise<BillingReceiptRecipient | null> {
    return this.tenantDb.withExplicitTenant(tenantId, async (tx, activeId) => {
      const tenant = await tx.tenant.findUnique({
        where: { id: activeId },
        select: { name: true },
      });
      if (!tenant) return null;

      let recipient: { email: string; name: string } | null = null;
      if (createdById) {
        const payer = await tx.tenantMember.findUnique({
          where: {
            tenantId_userId: { tenantId: activeId, userId: createdById },
          },
          select: { user: { select: { email: true, name: true } } },
        });
        recipient = payer?.user ?? null;
      }
      if (!recipient) {
        const fallback = await tx.tenantMember.findFirst({
          where: {
            tenantId: activeId,
            status: 'ACTIVE',
            role: { in: ['OWNER', 'ADMIN'] },
          },
          orderBy: { createdAt: 'asc' },
          select: { user: { select: { email: true, name: true } } },
        });
        recipient = fallback?.user ?? null;
      }
      if (!recipient?.email) return null;
      return {
        tenantName: tenant.name,
        email: recipient.email,
        name: recipient.name || null,
      };
    });
  }
}
