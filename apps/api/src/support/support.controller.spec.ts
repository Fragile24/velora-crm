import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SupportService } from './support.service.js';
import { SupportController } from './support.controller.js';

describe('SupportController', () => {
  const previousSupportEmail = process.env.SUPPORT_EMAIL;

  afterEach(() => {
    if (previousSupportEmail === undefined) delete process.env.SUPPORT_EMAIL;
    else process.env.SUPPORT_EMAIL = previousSupportEmail;
  });

  it('exposes the configured support inbox', () => {
    process.env.SUPPORT_EMAIL = 'Help@Example.com';
    const controller = new SupportController({} as unknown as SupportService);
    expect(controller.getContactInfo()).toEqual({
      supportEmail: 'help@example.com',
    });
  });

  it('falls back to the default support inbox', () => {
    delete process.env.SUPPORT_EMAIL;
    const controller = new SupportController({} as unknown as SupportService);
    expect(controller.getContactInfo()).toEqual({
      supportEmail: 'support@veloracrm.com',
    });
  });

  it('delegates contact submissions to the service', () => {
    const sendContactMessage = vi.fn().mockResolvedValue({
      sent: true,
      supportEmail: 'help@example.com',
    });
    const controller = new SupportController({
      sendContactMessage,
    } as unknown as SupportService);
    const dto = {
      name: 'Maya',
      email: 'maya@example.com',
      subject: 'Help',
      message: 'Hello',
    };
    return controller.contact(dto).then((result) => {
      expect(sendContactMessage).toHaveBeenCalledWith(dto);
      expect(result).toEqual({ sent: true, supportEmail: 'help@example.com' });
    });
  });
});
