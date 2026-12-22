const nodemailer = require('nodemailer');

const isSmtpConfigured = () =>
  Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

const createTransporter = () =>
  nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: String(process.env.SMTP_SECURE).toLowerCase() === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

const sendEmail = async ({ to, subject, html, text }) => {
  if (!isSmtpConfigured()) {
    console.warn(`[Email] SMTP not configured. Would have sent "${subject}" to ${to}`);
    return { delivered: false, reason: 'smtp_not_configured' };
  }

  const transporter = createTransporter();
  const info = await transporter.sendMail({
    from: process.env.EMAIL_FROM || 'Finora <no-reply@finora.app>',
    to,
    subject,
    text,
    html,
  });

  return { delivered: true, messageId: info.messageId };
};

module.exports = { sendEmail, isSmtpConfigured };
