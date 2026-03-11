const nodemailer = require("nodemailer");
const env = require("./env");

const transporter = nodemailer.createTransport({
  host: env.smtpHost,
  port: env.smtpPort,
  secure: env.smtpSecure,
  auth:
    env.smtpUser && env.smtpPass
      ? {
          user: env.smtpUser,
          pass: env.smtpPass
        }
      : undefined
});

async function verifyMailerConnection() {
  if (!env.smtpHost || !env.smtpPort) {
    console.warn("Mailer is not fully configured. Skipping mailer verification.");
    return;
  }

  try {
    await transporter.verify();
    console.log("Mailer is ready");
  } catch (error) {
    console.error("Mailer verification failed:", error.message);
  }
}

async function sendEmail({ to, subject, text, html }) {
  return transporter.sendMail({
    from: env.mailFrom,
    to,
    subject,
    text,
    html
  });
}

async function sendPasswordResetEmail({
  to,
  fullName,
  resetUrl,
  expiresInMinutes
}) {
  const safeName = fullName || "User";

  const subject = "Reset your password";
  const text = [
    `Hello ${safeName},`,
    "",
    "We received a request to reset your password.",
    `This link will expire in ${expiresInMinutes} minutes.`,
    "",
    `Reset link: ${resetUrl}`,
    "",
    "If you did not request this, you can ignore this email."
  ].join("\n");

  const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #111827;">
      <h2 style="margin-bottom: 12px;">Password Reset Request</h2>
      <p>Hello ${safeName},</p>
      <p>We received a request to reset your password.</p>
      <p>This link will expire in <strong>${expiresInMinutes} minutes</strong>.</p>
      <p style="margin: 24px 0;">
        <a
          href="${resetUrl}"
          style="background: #111827; color: #ffffff; padding: 12px 18px; text-decoration: none; border-radius: 6px; display: inline-block;"
        >
          Reset Password
        </a>
      </p>
      <p>If the button does not work, copy and paste this URL into your browser:</p>
      <p><a href="${resetUrl}">${resetUrl}</a></p>
      <p>If you did not request this, you can safely ignore this email.</p>
    </div>
  `;

  return sendEmail({
    to,
    subject,
    text,
    html
  });
}

module.exports = {
  transporter,
  verifyMailerConnection,
  sendEmail,
  sendPasswordResetEmail
};