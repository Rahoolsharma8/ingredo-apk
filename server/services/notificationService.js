import 'dotenv/config';
import nodemailer from 'nodemailer';

export async function sendOtpNotification({ email, code, type = 'registration' }) {
  const gmailUser = (process.env.GMAIL_USER || process.env.SMTP_USER || '').trim();
  const gmailPass = (process.env.GMAIL_APP_PASSWORD || process.env.SMTP_PASS || '').replace(/\s+/g, '');

  if (!gmailUser || !gmailPass) {
    console.log(`\n⚠️ [OTP FALLBACK] GMAIL_USER or GMAIL_APP_PASSWORD missing in .env! Code: ${code}\n`);
    return;
  }

  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      port: 587,
      secure: false,
      auth: {
        user: gmailUser,
        pass: gmailPass
      },
      tls: {
        rejectUnauthorized: false
      }
    });

    const isReset = type === 'password_reset';
    const subject = isReset
      ? `${code} is your Ingredo AI Password Reset Code`
      : `${code} is your Ingredo AI Verification Code`;

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px;">
        <h2 style="color: #065f46; margin-bottom: 8px;">Ingredo AI Kitchen OS</h2>
        <p style="color: #475569; font-size: 14px;">
          ${isReset ? 'Use the code below to reset your password:' : 'Welcome! Use the 6-digit verification code below to activate your account:'}
        </p>
        <div style="background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 12px; padding: 16px; text-align: center; margin: 20px 0;">
          <span style="font-size: 32px; font-weight: 900; letter-spacing: 8px; color: #047857;">${code}</span>
        </div>
        <p style="color: #64748b; font-size: 12px;">This code expires in 10 minutes.</p>
      </div>
    `;

    const info = await transporter.sendMail({
      from: `"Ingredo AI" <${gmailUser}>`,
      to: email,
      subject,
      html
    });

    console.log(`✅ OTP Email successfully sent to ${email} (ID: ${info.messageId})`);
  } catch (err) {
    console.error('❌ Gmail SMTP Error:', err.message);
    throw err;
  }
}