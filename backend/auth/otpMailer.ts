const RESEND_API_URL = "https://api.resend.com/emails";
const EMAIL_SEND_TIMEOUT_MS = 5000;

export interface SendOtpEmailParams {
  to: string;
  code: string;
  expiresMinutes: number;
}

/**
 * Sends a password reset OTP email via Resend when configured.
 * Never logs the OTP code itself in production.
 */
export async function sendOtpEmail({
  to,
  code,
  expiresMinutes,
}: SendOtpEmailParams): Promise<{ delivered: boolean }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim() || "Higiene Uruguay <no-reply@higieneuruguay.com>";

  if (!apiKey) {
    if (process.env.NODE_ENV !== "production") {
      console.info(
        `[OTP Mailer] RESEND_API_KEY not configured; OTP generated for recovery (expires in ${expiresMinutes} min).`,
      );
    } else {
      console.warn("[OTP Mailer] RESEND_API_KEY is missing in production; email not delivered.");
    }
    return { delivered: false };
  }

  const html = `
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

  try {
    const response = await fetch(RESEND_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject: "Tu código de recuperación — Higiene Uruguay",
        html,
      }),
      signal: AbortSignal.timeout(EMAIL_SEND_TIMEOUT_MS),
    });

    if (!response.ok) {
      console.error("[OTP Mailer] Email provider returned non-OK status:", response.status);
      return { delivered: false };
    }

    return { delivered: true };
  } catch (error) {
    console.error("[OTP Mailer] Failed to deliver OTP email:", error);
    return { delivered: false };
  }
}
