import { BadRequestException } from '@nestjs/common';
import type { MailService } from '../mail/mail.service.js';
import { SupportService } from './support.service.js';

describe('SupportService', () => {
  const previousSupportEmail = process.env.SUPPORT_EMAIL;

  afterEach(() => {
    if (previousSupportEmail === undefined) {
      delete process.env.SUPPORT_EMAIL;
    } else {
      process.env.SUPPORT_EMAIL = previousSupportEmail;
    }
  });

  it('sends support messages to the configured support inbox', async () => {
    delete process.env.SUPPORT_EMAIL;
    const send = vi.fn().mockResolvedValue(undefined);
    const service = new SupportService({ send } as unknown as MailService);

    const result = await service.sendContactMessage({
      name: 'Maya Lin',
      email: 'Maya@Example.com',
      subject: 'Billing question\nwith newline',
      message: 'Please help with my workspace billing.',
      workspace: 'Acme (acme)',
    });

    expect(result).toEqual({
      sent: true,
      supportEmail: 'huynhminhthang246@gmail.com',
    });
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'huynhminhthang246@gmail.com',
        replyTo: 'maya@example.com',
        subject: '[Velora CRM Support] Billing question with newline',
      }),
    );
    expect(send.mock.calls[0][0].text).toContain('Workspace: Acme (acme)');
  });

  it('uses SUPPORT_EMAIL when configured', async () => {
    process.env.SUPPORT_EMAIL = 'Help@Example.com';
    const send = vi.fn().mockResolvedValue(undefined);
    const service = new SupportService({ send } as unknown as MailService);

    const result = await service.sendContactMessage({
      name: 'Maya',
      email: 'maya@example.com',
      subject: 'Question',
      message: 'Hello',
    });

    expect(result.supportEmail).toBe('help@example.com');
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({ to: 'help@example.com' }),
    );
  });

  it('validates required fields and limits', async () => {
    const send = vi.fn();
    const service = new SupportService({ send } as unknown as MailService);

    await expect(service.sendContactMessage({})).rejects.toThrow(
      BadRequestException,
    );
    await expect(
      service.sendContactMessage({
        name: 'Maya',
        email: 'not-an-email',
        subject: 'Hello',
        message: 'Message',
      }),
    ).rejects.toThrow(BadRequestException);
    await expect(
      service.sendContactMessage({
        name: 'Maya',
        email: 'maya@example.com',
        subject: '',
        message: 'Message',
      }),
    ).rejects.toThrow(BadRequestException);
    await expect(
      service.sendContactMessage({
        name: 'Maya',
        email: 'maya@example.com',
        subject: 'Hello',
        message: 'x'.repeat(5_001),
      }),
    ).rejects.toThrow(BadRequestException);
    expect(send).not.toHaveBeenCalled();
  });
});
