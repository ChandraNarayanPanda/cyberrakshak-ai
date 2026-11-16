const nodemailer = require('nodemailer');

let transporter = null;

function configured() {
  return !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS && process.env.MAIL_FROM);
}

function getTransport() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });
  }
  return transporter;
}

async function sendMail({ to, subject, text }) {
  if (!configured()) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Email is not configured on this server.');
    }
    // Development mode only: show the email in the terminal instead of sending it.
    console.log(`\n[DEV MAIL - not sent] To: ${to}\nSubject: ${subject}\n${text}\n`);
    return { dev: true };
  }
  await getTransport().sendMail({ from: process.env.MAIL_FROM, to, subject, text });
  return { dev: false };
}

module.exports = { sendMail, configured };
