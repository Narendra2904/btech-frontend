import nodemailer from "nodemailer";

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeHeaderValue(value) {
  return String(value ?? "").replace(/[\r\n"<>]/g, " ").replace(/\s+/g, " ").trim();
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Create a Nodemailer transporter using EMAIL_USER and EMAIL_PASS (app password).
 * Defaults to Gmail SMTP unless SMTP_HOST is explicitly provided.
 */
export function createEmailTransporter() {
  const user = (process.env.EMAIL_USER || "").trim();
  const rawPass = process.env.EMAIL_PASS || "";
  const pass = rawPass.replace(/\s+/g, "");

  if (!user || !pass) {
    return null;
  }

  const smtpHost = (process.env.SMTP_HOST || "").trim();
  const smtpPort = Number(process.env.SMTP_PORT) || 465;

  const transportConfig = smtpHost
    ? {
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: { user, pass }
      }
    : {
        service: "gmail",
        auth: { user, pass }
      };

  return nodemailer.createTransport({
    ...transportConfig,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000
  });
}

/**
 * Send a feedback email using configured SMTP / Gmail App Password credentials.
 */
export async function sendFeedbackEmail({ name, email, roll, feedback, page }) {
  const user = (process.env.EMAIL_USER || "").trim();
  const to = (process.env.EMAIL_TO || user).trim();
  const transporter = createEmailTransporter();

  if (!transporter || !to) {
    const err = new Error("Email credentials (EMAIL_USER, EMAIL_PASS) are not configured");
    err.statusCode = 500;
    throw err;
  }

  const cleanEmail = sanitizeHeaderValue(email).slice(0, 150);
  if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
    const err = new Error("A valid email address is required");
    err.statusCode = 400;
    throw err;
  }

  const cleanPage = String(page || "Backbenchers Portal").trim().slice(0, 120);
  const cleanRoll = String(roll || "Student Visitor").trim().slice(0, 60);
  const cleanName = sanitizeHeaderValue(name || "Anonymous").slice(0, 100) || "Anonymous";
  const cleanFeedback = String(feedback || "").trim().slice(0, 4000);
  const timestamp = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });

  const hasCustomName = cleanName && cleanName.toLowerCase() !== "anonymous";
  const fromLabel = hasCustomName ? `${cleanName} (${cleanEmail})` : cleanEmail;
  const replyToValue = hasCustomName ? `"${cleanName}" <${cleanEmail}>` : cleanEmail;

  const subject = `Backbenchers Feedback from ${cleanEmail} - ${cleanPage}`;
  const text = [
    "New Feedback Received",
    `From Email: ${cleanEmail}`,
    `Page: ${cleanPage}`,
    `Name: ${cleanName}`,
    `Roll: ${cleanRoll}`,
    `Time (IST): ${timestamp}`,
    "",
    "Message:",
    cleanFeedback
  ].join("\n");

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0d0d0d; color: #f4f4f5; border: 1px solid #27272a; border-radius: 12px; overflow: hidden;">
      <div style="background: #facc15; color: #000000; padding: 14px 20px; font-weight: 800; font-size: 16px;">
        New Feedback - Backbenchers Portal
      </div>
      <div style="padding: 20px;">
        <p style="margin: 0 0 8px;"><strong>From Email:</strong> <a href="mailto:${escapeHtml(cleanEmail)}" style="color: #facc15;">${escapeHtml(cleanEmail)}</a></p>
        <p style="margin: 0 0 8px;"><strong>Page:</strong> ${escapeHtml(cleanPage)}</p>
        <p style="margin: 0 0 8px;"><strong>Name:</strong> ${escapeHtml(cleanName)}</p>
        <p style="margin: 0 0 8px;"><strong>Roll / ID:</strong> ${escapeHtml(cleanRoll)}</p>
        <p style="margin: 0 0 16px;"><strong>Time (IST):</strong> ${escapeHtml(timestamp)}</p>
        <div style="background: #18181b; border: 1px solid #27272a; border-radius: 8px; padding: 14px; white-space: pre-wrap; line-height: 1.5; color: #ffffff;">${escapeHtml(cleanFeedback)}</div>
      </div>
    </div>
  `;

  await transporter.sendMail({
    from: `"${fromLabel}" <${user}>`,
    to,
    replyTo: replyToValue,
    headers: {
      "X-Sender-Email": cleanEmail
    },
    subject,
    text,
    html
  });
}

/**
 * Shared HTTP handler for both Express (/api/send-email) and Vercel Serverless.
 */
export async function handleSendEmailRequest(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const { name, email, roll, feedback, page } = req.body || {};
  const trimmedEmail = typeof email === "string" ? email.trim() : "";
  const trimmedFeedback = typeof feedback === "string" ? feedback.trim() : "";

  if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
    return res.status(400).json({ ok: false, error: "A valid email address is required" });
  }

  if (!trimmedFeedback) {
    return res.status(400).json({ ok: false, error: "Feedback message is required" });
  }

  try {
    await sendFeedbackEmail({ name, email: trimmedEmail, roll, feedback: trimmedFeedback, page });
    return res.status(200).json({ ok: true, method: "email" });
  } catch (err) {
    console.error("Email delivery failed:", err.message);
    return res.status(err.statusCode || 500).json({
      ok: false,
      error: err.message || "Failed to send feedback email"
    });
  }
}
