import nodemailer from "nodemailer";

const RESEND_API_URL = "https://api.resend.com/emails";
const EMAIL_SEND_TIMEOUT_MS = 5000;
const DEFAULT_SMTP_HOST = "smtp.gmail.com";
const DEFAULT_SMTP_PORT = 465;

export interface SendOtpEmailParams {
  to: string;
  code: string;
  expiresMinutes: number;
}

function buildOtpHtml(code: string, expiresMinutes: number): string {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; color: #0f172a;">
      <h2 style="color: #0e7490;">Código de recuperación de contraseña</h2>
      <p>Recibimos una solicitud para restablecer tu contraseña en <strong>Higiene Uruguay</strong>.</p>
      <p style="font-size: 28px; font-weight: bold; letter-spacing: 6px; background: #f1f5f9; padding: 16px; text-align: center; border-radius: 8px;">
        ${code}
      </p>
      <p style="font-size: 13px; color: #475569;">
        Este código vence en <strong>${expiresMinutes} minutos</strong> y sirve para un solo uso.
        Si no solicitaste este cambio, podés ignorar este correo.
      </p>
    </div>
  `;
}

async function sendViaResend(params: {
  apiKey: string;
  from: string;
  to: string;
  subject: string;
  html: string;
}): Promise<boolean> {
  const response = await fetch(RESEND_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${params.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: params.from,
      to: [params.to],
      subject: params.subject,
      html: params.html,
    }),
    signal: AbortSignal.timeout(EMAIL_SEND_TIMEOUT_MS),
  });

  if (!response.ok) {
    console.error("[OTP Mailer] Resend returned non-OK status:", response.status);
    return false;
  }

  return true;
}

async function sendViaSmtp(params: {
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
  to: string;
  subject: string;
  html: string;
}): Promise<boolean> {
  const transporter = nodemailer.createTransport({
    host: params.host,
    port: params.port,
    secure: params.port === 465,
    auth: {
      user: params.user,
      pass: params.pass,
    },
    connectionTimeout: EMAIL_SEND_TIMEOUT_MS,
    greetingTimeout: EMAIL_SEND_TIMEOUT_MS,
    socketTimeout: EMAIL_SEND_TIMEOUT_MS,
  });

  await transporter.sendMail({
    from: params.from,
    to: params.to,
    subject: params.subject,
    html: params.html,
  });

  return true;
}

/**
 * Sends a password reset OTP email using Resend when configured, or Gmail/SMTP otherwise.
 * Never logs the OTP code itself.
 */
export async function sendOtpEmail({
  to,
  code,
  expiresMinutes,
}: SendOtpEmailParams): Promise<{ delivered: boolean }> {
  const subject = "Tu código de recuperación — Higiene Uruguay";
  const html = buildOtpHtml(code, expiresMinutes);

  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  const smtpHost = process.env.SMTP_HOST?.trim() || DEFAULT_SMTP_HOST;
  const parsedPort = Number.parseInt(process.env.SMTP_PORT || String(DEFAULT_SMTP_PORT), 10);
  const smtpPort = Number.isFinite(parsedPort) ? parsedPort : DEFAULT_SMTP_PORT;

  try {
    if (resendApiKey) {
      const from =
        process.env.EMAIL_FROM?.trim() || "Higiene Uruguay <no-reply@higieneuruguay.com>";
      const delivered = await sendViaResend({ apiKey: resendApiKey, from, to, subject, html });
      return { delivered };
    }

    if (smtpUser && smtpPass) {
      const from = process.env.EMAIL_FROM?.trim() || `Higiene Uruguay <${smtpUser}>`;
      const delivered = await sendViaSmtp({
        host: smtpHost,
        port: smtpPort,
        user: smtpUser,
        pass: smtpPass,
        from,
        to,
        subject,
        html,
      });
      return { delivered };
    }

    if (process.env.NODE_ENV !== "production") {
      console.info(
        `[OTP Mailer] No email provider configured; OTP generated for recovery (expires in ${expiresMinutes} min).`,
      );
    } else {
      console.warn(
        "[OTP Mailer] Neither RESEND_API_KEY nor SMTP_USER/SMTP_PASS is configured in production.",
      );
    }
    return { delivered: false };
  } catch (error) {
    console.error("[OTP Mailer] Failed to deliver OTP email:", error);
    return { delivered: false };
  }
}
