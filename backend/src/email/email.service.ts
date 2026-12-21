
import {
  Injectable,
  Logger,
  OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

@Injectable()
export class EmailService implements OnModuleDestroy {
  private readonly logger = new Logger(EmailService.name);
  private transporter: Transporter | null = null;
  private sender: string | null = null;

  constructor(private readonly configService: ConfigService) {}

  private async getTransporter(): Promise<Transporter> {
    if (this.transporter) {
      return this.transporter;
    }

    const host = this.configService.get<string>('SMTP_HOST');
    const port = Number(
      this.configService.get<string>('SMTP_PORT') ?? 587,
    );
    const user = this.configService.get<string>('SMTP_USER');
    const pass = this.configService.get<string>('SMTP_PASS');

    if (host && user && pass) {
      this.transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass },
      });

      this.sender =
        this.configService.get<string>('SMTP_FROM') ?? user;

      this.logger.log('SMTP email transporter configured.');
      return this.transporter;
    }

    // Development fallback: create a temporary Ethereal account.
    const testAccount = await nodemailer.createTestAccount();

    this.transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });

    this.sender = `"TripSync" <${testAccount.user}>`;

    this.logger.log(
      `Ethereal test email account created: ${testAccount.user}`,
    );

    return this.transporter;
  }

  async sendInvitationEmail(data: {
    to: string;
    inviterName: string;
    tripTitle: string;
    destination: string;
    startDate: Date;
    endDate: Date;
    token: string;
  }): Promise<string | null> {
    const transporter = await this.getTransporter();

    const frontendUrl =
      this.configService.get<string>('FRONTEND_URL') ??
      'http://localhost:3001';

    const invitationUrl =
      `${frontendUrl}/invitations/accept?token=` +
      encodeURIComponent(data.token);

    const startDate = data.startDate.toLocaleDateString('en-GB');
    const endDate = data.endDate.toLocaleDateString('en-GB');

    const info = await transporter.sendMail({
      from: this.sender ?? '"TripSync" <no-reply@tripsync.local>',
      to: data.to,
      subject: `You're invited to ${data.tripTitle} on TripSync!`,
      text: `
Hi!

${data.inviterName} has invited you to join a trip on TripSync.

Trip: ${data.tripTitle}
Destination: ${data.destination}
Dates: ${startDate} - ${endDate}

Accept your invitation here:
${invitationUrl}

This invitation expires in 7 days.

Happy traveling!
TripSync Team
      `,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px; color: #333;">
          <h1 style="color: #2563eb;">You're invited to TripSync!</h1>
          <p>Hi!</p>
          <p>
            <strong>${this.escapeHtml(data.inviterName)}</strong>
            has invited you to join a trip.
          </p>

          <div style="background: #f3f4f6; padding: 20px; border-radius: 8px;">
            <h2>${this.escapeHtml(data.tripTitle)}</h2>
            <p><strong>Destination:</strong> ${this.escapeHtml(data.destination)}</p>
            <p><strong>Dates:</strong> ${startDate} - ${endDate}</p>
          </div>

          <p style="margin-top: 24px;">
            <a href="${invitationUrl}"
               style="background: #2563eb; color: white; padding: 12px 20px; text-decoration: none; border-radius: 6px;">
              Accept Invitation
            </a>
          </p>

          <p>This invitation expires in 7 days.</p>
          <p>Happy traveling!<br/>TripSync Team</p>
        </div>
      `,
    });

    const previewUrl = nodemailer.getTestMessageUrl(info);

    if (previewUrl) {
      this.logger.log(`Ethereal email preview: ${previewUrl}`);
    }

    return previewUrl || null;
  }

  private escapeHtml(value: string): string {
    return value.replace(/[&<>"']/g, (character) => {
      const entities: Record<string, string> = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      };

      return entities[character];
    });
  }

  async onModuleDestroy() {
    this.transporter?.close();
  }
}
