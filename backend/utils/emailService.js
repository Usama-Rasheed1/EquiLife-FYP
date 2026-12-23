const nodemailer = require("nodemailer");
const { isProduction } = require("../config/env");

const getTransporter = () => {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;

  if (!SMTP_HOST || !SMTP_PORT) {
    return null;
  }

  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: parseInt(SMTP_PORT, 10),
    secure: parseInt(SMTP_PORT, 10) === 465,
    auth: SMTP_USER
      ? {
          user: SMTP_USER,
          pass: SMTP_PASS,
        }
      : undefined,
  });
};

const COPY = {
  verify: {
    subject: "EquiLife: Email Verification Code",
    heading: "EquiLife Email Verification",
    intro: "Thank you for signing up! Please verify your email address using the code below:",
  },
  reset: {
    subject: "EquiLife: Password Reset Code",
    heading: "EquiLife Password Reset",
    intro: "Use the code below to choose a new password:",
  },
};

const generateOTPTemplate = (otp, copy) => {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; background-color: #f5f5f5; margin: 0; padding: 20px; }
        .container { max-width: 500px; margin: 0 auto; background: white; border-radius: 8px; padding: 30px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
        .header { text-align: center; color: #333; margin-bottom: 30px; }
        .header h1 { margin: 0; font-size: 24px; }
        .content { text-align: center; }
        .otp-box { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 8px; margin: 20px 0; }
        .otp-code { font-size: 32px; font-weight: bold; letter-spacing: 4px; }
        .expiry { color: #666; font-size: 14px; margin-top: 20px; }
        .footer { text-align: center; color: #999; font-size: 12px; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>${copy.heading}</h1>
        </div>
        <div class="content">
          <p>${copy.intro}</p>
          <div class="otp-box">
            <div class="otp-code">${otp}</div>
          </div>
          <p>This code will expire in <strong>5 minutes</strong>.</p>
          <p class="expiry">If you did not request this code, please ignore this email.</p>
        </div>
        <div class="footer">
          <p>&copy; 2026 EquiLife. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `;
};

/** Mails a code. Returns false instead of throwing when it cannot be sent. */
const sendOTPEmail = async (to, otp, purpose = "verify") => {
  const copy = COPY[purpose];
  const transporter = getTransporter();

  if (!transporter) {
    if (isProduction()) {
      console.error("[email] SMTP is not configured, so no code was sent.");
      return false;
    }
    // Development only: lets you sign up without a mail server.
    console.log(`[email] SMTP not configured. Code for ${to}: ${otp}`);
    return true;
  }

  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM || `"EquiLife" <${process.env.SMTP_USER}>`,
      to,
      subject: copy.subject,
      text: `${copy.intro}\n\n${otp}\n\nThis code expires in 5 minutes. If you did not ask for it, ignore this email.`,
      html: generateOTPTemplate(otp, copy),
    });
    return true;
  } catch (err) {
    console.error("[email] sending failed:", err.message);
    return false;
  }
};

module.exports = { sendOTPEmail };
