import nodemailer from 'nodemailer'
import env, { isProduction } from '../config/env.js'
import logger from '../utils/logger.js'

function smtpConfigured() {
  return Boolean(process.env.SMTP_HOST?.trim() && process.env.SMTP_FROM?.trim())
}

function createTransport() {
  const port = Number(process.env.SMTP_PORT || 587)
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST.trim(),
    port,
    secure: String(process.env.SMTP_SECURE || '').toLowerCase() === 'true' || port === 465,
    auth: process.env.SMTP_USER
      ? {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS || '',
        }
      : undefined,
  })
}

export function isEmailDeliveryConfigured() {
  return smtpConfigured()
}

export async function sendVerificationEmail({ to, verifyUrl }) {
  if (!smtpConfigured()) {
    if (!isProduction) {
      logger.warn('Email delivery is not configured. Verification link written to the server log.', {
        email: to,
        verifyUrl,
      })
    }
    return { sent: false }
  }

  const transport = createTransport()
  await transport.sendMail({
    from: process.env.SMTP_FROM.trim(),
    to,
    subject: 'Verify your Fuchsius account email',
    text: [
      'Verify your email address to finish creating your clinic account.',
      '',
      verifyUrl,
      '',
      'This link expires in 24 hours and can be used only once.',
      'If you did not request this account, you can ignore this message.',
    ].join('\n'),
  })

  logger.info('Verification email sent.', { email: to })
  return { sent: true }
}

export function verificationUrl(token) {
  return `${env.frontendUrl.replace(/\/$/, '')}/verify-email?token=${encodeURIComponent(token)}`
}
