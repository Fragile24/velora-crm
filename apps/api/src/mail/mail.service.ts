import { BadGatewayException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import nodemailer, { type Transporter } from 'nodemailer';

const SMTP_CONNECTION_TIMEOUT_MS = 12_000;
const SMTP_GREETING_TIMEOUT_MS = 12_000;
const SMTP_SOCKET_TIMEOUT_MS = 15_000;

interface MailConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string | null;
  password: string | null;
  from: string;
}

@Injectable()
export class MailService {
  private transporter: Transporter | null = null;

  isConfigured(): boolean {
    return Boolean(process.env.SMTP_HOST?.trim() || process.env.SMTP_URL?.trim());
  }

  async send(input: {
    to: string;
    subject: string;
    text: string;
    replyTo?: string | null;
  }): Promise<void> {
    const transporter = this.getTransporter();
    const config = this.getConfig();
    try {
      await transporter.sendMail({
        from: config.from,
        to: input.to,
        ...(input.replyTo ? { replyTo: input.replyTo } : {}),
        subject: input.subject,
        text: input.text,
      });
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code === 'ECONNECTION' || code === 'ETIMEDOUT' || code === 'ESOCKET') {
        throw new ServiceUnavailableException(
          'Email delivery is temporarily unavailable. Please try again shortly.',
        );
      }
      throw new BadGatewayException(
        'Email could not be delivered. Please check the recipient address or try again.',
      );
    }
  }

  async sendInvitation(input: {
    to: string;
    roleName: string;
    invitedByName: string | null;
    inviteUrl: string;
    message: string | null;
    expiresAt: Date;
  }): Promise<void> {
    const inviter = input.invitedByName
      ? `${input.invitedByName} invited you`
      : 'You were invited';
    const lines = [
      `${inviter} to join a workspace on Velora CRM as ${input.roleName}.`,
      '',
      `Accept the invitation: ${input.inviteUrl}`,
      `Expires: ${input.expiresAt.toISOString()}`,
    ];
    if (input.message) {
      lines.push('', input.message);
    }
    await this.send({
      to: input.to,
      subject: 'You have been invited to Velora CRM',
      text: lines.join('\n'),
    });
  }

  async sendMassEmail(input: {
    to: string;
    subject: string;
    text: string;
  }): Promise<void> {
    await this.send(input);
  }

  private getConfig(): MailConfig {
    const url = process.env.SMTP_URL?.trim();
    if (url) {
      const parsed = new URL(url);
      const from =
        process.env.SMTP_FROM?.trim() ||
        decodeURIComponent(parsed.username || 'no-reply@velora.local');
      return {
        host: parsed.hostname,
        port: Number(parsed.port || (parsed.protocol === 'smtps:' ? 465 : 587)),
        secure: parsed.protocol === 'smtps:' || parsed.port === '465',
        user: parsed.username ? decodeURIComponent(parsed.username) : null,
        password: parsed.password ? decodeURIComponent(parsed.password) : null,
        from,
      };
    }
    const host = process.env.SMTP_HOST?.trim() ?? '';
    const port = Number(process.env.SMTP_PORT?.trim() || 587);
    const user = process.env.SMTP_USER?.trim() || null;
    const password = process.env.SMTP_PASSWORD ?? null;
    const secureValue = process.env.SMTP_SECURE?.trim().toLowerCase();
    const secure =
      secureValue === 'true' || secureValue === '1' || port === 465;
    const from =
      process.env.SMTP_FROM?.trim() ||
      user ||
      'Velora CRM <no-reply@velora.local>';
    return { host, port, secure, user, password, from };
  }

  private getTransporter(): Transporter {
    if (!this.isConfigured()) {
      throw new ServiceUnavailableException(
        'Email delivery is not configured.',
      );
    }
    if (!this.transporter) {
      const config = this.getConfig();
      this.transporter = nodemailer.createTransport({
        host: config.host,
        port: config.port,
        secure: config.secure,
        connectionTimeout: SMTP_CONNECTION_TIMEOUT_MS,
        greetingTimeout: SMTP_GREETING_TIMEOUT_MS,
        socketTimeout: SMTP_SOCKET_TIMEOUT_MS,
        auth: config.user
          ? { user: config.user, pass: config.password ?? '' }
          : undefined,
      });
    }
    return this.transporter;
  }
}
