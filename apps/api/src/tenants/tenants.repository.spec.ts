import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../database/prisma.service.js';
import type { TenantDbService } from '../database/tenant-db.service.js';
import { TenantsRepository } from './tenants.repository.js';

describe('TenantsRepository', () => {
  it('sets app.current_user_id inside the transaction before listing tenants', async () => {
    const order: string[] = [];
    const executeRaw = vi.fn(async (strings: TemplateStringsArray, ...values: unknown[]) => {
      order.push('set_config');
      expect(strings.join('')).toContain("set_config('app.current_user_id'");
      expect(strings.join('')).toContain(', true)');
      expect(values[0]).toBe('user_123');
      return 1;
    });
    const findMany = vi.fn(async () => {
      order.push('findMany');
      return [{ id: 'tenant_1' }];
    });
    const tx = {
      $executeRaw: executeRaw,
      tenant: { findMany },
    };
    const transaction = vi.fn(async (callback: (client: typeof tx) => unknown) =>
      callback(tx),
    );
    const prisma = {
      $transaction: transaction,
    } as unknown as PrismaService;
    const repository = new TenantsRepository(
      prisma,
      {} as TenantDbService,
    );

    const result = await repository.findAllActiveForUser('user_123');

    expect(result).toEqual([{ id: 'tenant_1' }]);
    expect(transaction).toHaveBeenCalledTimes(1);
    expect(order).toEqual(['set_config', 'findMany']);
    expect(executeRaw).toHaveBeenCalledTimes(1);
    expect(findMany).toHaveBeenCalledWith({
      where: {
        status: 'ACTIVE',
        members: { some: { userId: 'user_123', status: 'ACTIVE' } },
      },
      orderBy: { createdAt: 'asc' },
    });
  });
});
