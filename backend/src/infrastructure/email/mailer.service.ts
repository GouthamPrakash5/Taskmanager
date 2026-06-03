import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { config } from '@config/index';
import { logger } from '@infrastructure/logger/winston.logger';

export interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

class MailerService {
  private transporter: Transporter | null = null;

  private getTransporter(): Transporter | null {
    if (!config.SMTP_HOST) {
      return null;
    }

    if (!this.transporter) {
      this.transporter = nodemailer.createTransport({
        host: config.SMTP_HOST,
        port: config.SMTP_PORT,
        secure: config.SMTP_SECURE,
        auth:
          config.SMTP_USER && config.SMTP_PASS
            ? { user: config.SMTP_USER, pass: config.SMTP_PASS }
            : undefined,
      });
    }

    return this.transporter;
  }

  async send(options: SendEmailOptions): Promise<void> {
    const transporter = this.getTransporter();

    if (!transporter) {
      logger.info('Email (dev mode — SMTP not configured)', {
        to: options.to,
        subject: options.subject,
        preview: options.text ?? options.html.slice(0, 200),
      });
      return;
    }

    await transporter.sendMail({
      from: config.EMAIL_FROM,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
    });

    logger.info('Email sent', { to: options.to, subject: options.subject });
  }

  async sendVerificationEmail(to: string, token: string, firstName: string): Promise<void> {
    const verifyUrl = `${config.CLIENT_URL}/verify-email?token=${token}`;

    await this.send({
      to,
      subject: 'Verify your email address',
      html: `
        <h2>Welcome, ${firstName}!</h2>
        <p>Please verify your email address by clicking the link below:</p>
        <p><a href="${verifyUrl}">Verify Email</a></p>
        <p>This link expires in 24 hours.</p>
        <p>If you did not create an account, please ignore this email.</p>
      `,
      text: `Welcome ${firstName}! Verify your email: ${verifyUrl}`,
    });
  }

  async sendPasswordResetEmail(to: string, token: string, firstName: string): Promise<void> {
    const resetUrl = `${config.CLIENT_URL}/reset-password?token=${token}`;

    await this.send({
      to,
      subject: 'Reset your password',
      html: `
        <h2>Password Reset Request</h2>
        <p>Hi ${firstName},</p>
        <p>Click the link below to reset your password:</p>
        <p><a href="${resetUrl}">Reset Password</a></p>
        <p>This link expires in 1 hour.</p>
        <p>If you did not request this, please ignore this email.</p>
      `,
      text: `Reset your password: ${resetUrl}`,
    });
  }

  async sendWelcomeEmail(to: string, firstName: string, organizationName: string): Promise<void> {
    await this.send({
      to,
      subject: `Welcome to ${organizationName}`,
      html: `
        <h2>Welcome to ${organizationName}, ${firstName}!</h2>
        <p>Your account has been created successfully.</p>
        <p><a href="${config.CLIENT_URL}/login">Sign in to your account</a></p>
      `,
      text: `Welcome to ${organizationName}, ${firstName}! Sign in at ${config.CLIENT_URL}/login`,
    });
  }
}

export const mailerService = new MailerService();
