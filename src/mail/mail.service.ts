import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

// API HTTP de Brevo para correos transaccionales (no usa el puerto SMTP, que Railway bloquea)
const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(private readonly configService: ConfigService) {}

  // envía el link para cambiar la contraseña.
  // Devuelve false si no se pudo enviar: el error queda en el log y no se le muestra al usuario
  async sendPasswordResetEmail(to: string, resetLink: string): Promise<boolean> {
    const apiKey = this.configService.get<string>('BREVO_API_KEY');
    const senderEmail = this.configService.get<string>('MAIL_FROM_EMAIL');
    if (!apiKey || !senderEmail) {
      this.logger.warn('BREVO_API_KEY or MAIL_FROM_EMAIL is not set: the email was not sent');
      return false;
    }

    try {
      const response = await fetch(BREVO_API_URL, {
        method: 'POST',
        headers: {
          'api-key': apiKey,
          'content-type': 'application/json',
          accept: 'application/json',
        },
        body: JSON.stringify({
          sender: {
            name: this.configService.get<string>('MAIL_FROM_NAME') ?? 'Supercoderosos',
            email: senderEmail,
          },
          to: [{ email: to }],
          subject: 'Reset your password',
          htmlContent: `
            <p>We received a request to reset your password.</p>
            <p><a href="${resetLink}">Reset my password</a></p>
            <p>This link expires in 15 minutes. If you did not request it, you can ignore this email.</p>
          `,
          textContent: `Reset your password: ${resetLink}\nThis link expires in 15 minutes. If you did not request it, you can ignore this email.`,
        }),
      });

      if (!response.ok) {
        this.logger.error(`Brevo responded ${response.status}: ${await response.text()}`);
        return false;
      }
      return true;
    } catch (error) {
      this.logger.error(`Could not reach Brevo: ${(error as Error).message}`);
      return false;
    }
  }
}
