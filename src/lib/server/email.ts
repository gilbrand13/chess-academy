import "server-only";

/**
 * Sends an email through Resend when RESEND_API_KEY is set.
 * Without a key (local development), the message is printed to the server log instead.
 */
export async function sendEmail(to: string, subject: string, text: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.info(`[email:dev] to=${to} subject=${subject}\n${text}`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM ?? "Chess Academy <onboarding@resend.dev>", to, subject, text }),
  });
  if (!res.ok) throw new Error(`email send failed: ${res.status}`);
}
