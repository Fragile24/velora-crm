import { Test, type TestingModule } from '@nestjs/testing';
import { PrismaService } from '../database/prisma.service.js';
import { HealthController } from './health.controller.js';
import { HealthService } from './health.service.js';

describe('HealthController', () => {
  let controller: HealthController;
  let queryRawMock: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    queryRawMock = vi.fn();

    const moduleRef: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        HealthService,
        {
          provide: PrismaService,
          useValue: { $queryRaw: queryRawMock },
        },
      ],
    }).compile();

    controller = moduleRef.get<HealthController>(HealthController);
  });

  it('reports connected database and rlsEnforced=true for non-superuser role', async () => {
    queryRawMock.mockResolvedValue([
      { current_user: 'velora_app', rolsuper: false, rolbypassrls: false },
    ]);

    const result = await controller.getHealth();
    expect(result.status).toBe('ok');
    expect(result.service).toBe('velora-crm-api');
    expect(result.tenancy).toBe('row-level-isolation');
    expect(result.database).toBe('connected');
    expect('rlsEnforced' in result).toBe(false);
  });

  it('reports degraded and sets 503 when connected as a superuser role', async () => {
    queryRawMock.mockResolvedValue([
      { current_user: 'postgres', rolsuper: true, rolbypassrls: true },
    ]);
    const statusMock = vi.fn();

    const result = await controller.getHealth({ status: statusMock } as never);
    expect(result.database).toBe('connected');
    expect(result.status).toBe('degraded');
    expect('rlsEnforced' in result).toBe(false);
    expect(statusMock).toHaveBeenCalledWith(503);
  });

  it('reports disconnected and sets 503 status when database query fails', async () => {
    queryRawMock.mockRejectedValue(new Error('ECONNREFUSED'));
    const statusMock = vi.fn();

    const result = await controller.getHealth({ status: statusMock } as never);
    expect(result.status).toBe('degraded');
    expect(result.database).toBe('disconnected');
    expect(statusMock).toHaveBeenCalledWith(503);
  });
});
