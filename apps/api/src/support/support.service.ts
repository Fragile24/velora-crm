import { BadRequestException, Injectable } from '@nestjs/common';
import { MailService } from '../mail/mail.service.js';
import type {
  ContactSupportDto,
  ContactSupportResponseDto,
} from './dto/contact-support.dto.js';
import {
  getSupportEmail,
  MAX_SUPPORT_EMAIL_LENGTH,
  MAX_SUPPORT_MESSAGE_LENGTH,
  MAX_SUPPORT_NAME_LENGTH,
  MAX_SUPPORT_SUBJECT_LENGTH,
  MAX_SUPPORT_WORKSPACE_LENGTH,
} from './support.constants.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function singleLine(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function controlSafe(value: string): string {
  return stripControlCharacters(value, false).trim();
}

function stripControlCharacters(value: string, preserveLines: boolean): string {
  let result = '';
  for (const character of value) {
    const code = character.codePointAt(0) ?? 0;
    if (code !== 0x7f && code >= 0x20) {
      result += character;
      continue;
    }
    if (preserveLines && (code === 0x09 || code === 0x0a || code === 0x0d)) {
      result += character;
    } else if (!preserveLines) {
      result += ' ';
    }
  }
  return result;
}

@Injectable()
export class SupportService {
  constructor(private readonly mailService: MailService) {}

  async sendContactMessage(
    rawInput: ContactSupportDto,
  ): Promise<ContactSupportResponseDto> {
    const input =
      rawInput && typeof rawInput === 'object' && !Array.isArray(rawInput)
        ? rawInput
        : {};

    const name = this.readRequiredString(
      input.name,
      'Name is required',
      MAX_SUPPORT_NAME_LENGTH,
      'Name',
    );
    const email = this.readRequiredString(
      input.email,
      'A valid email address is required',
      MAX_SUPPORT_EMAIL_LENGTH,
      'Email',
    ).toLowerCase();
    if (!EMAIL_PATTERN.test(email)) {
      throw new BadRequestException('A valid email address is required');
    }
    const subject = singleLine(
      this.readRequiredString(
        input.subject,
        'Email subject is required',
        MAX_SUPPORT_SUBJECT_LENGTH,
        'Email subject',
      ),
    );
    const message = this.readRequiredString(
      input.message,
      'Email body is required',
      MAX_SUPPORT_MESSAGE_LENGTH,
      'Email body',
      true,
    );
    const workspace =
      typeof input.workspace === 'string'
        ? controlSafe(input.workspace).slice(0, MAX_SUPPORT_WORKSPACE_LENGTH)
        : '';

    const supportEmail = getSupportEmail();
    const lines = [
      `Name: ${name}`,
      `Email: ${email}`,
      ...(workspace ? [`Workspace: ${workspace}`] : []),
      '',
      message,
    ];
    await this.mailService.send({
      to: supportEmail,
      replyTo: email,
      subject: `[Velora CRM Support] ${subject}`,
      text: lines.join('\n'),
    });

    return { sent: true, supportEmail };
  }

  private readRequiredString(
    value: unknown,
    missingMessage: string,
    maxLength: number,
    fieldName: string,
    preserveLines = false,
  ): string {
    if (value === undefined || value === null) {
      throw new BadRequestException(missingMessage);
    }
    if (typeof value !== 'string') {
      throw new BadRequestException(`${fieldName} must be a string`);
    }
    const normalized = stripControlCharacters(value, preserveLines).trim();
    if (!normalized) {
      throw new BadRequestException(missingMessage);
    }
    if (normalized.length > maxLength) {
      throw new BadRequestException(
        `${fieldName} must be ${maxLength} characters or fewer`,
      );
    }
    return normalized;
  }
}
