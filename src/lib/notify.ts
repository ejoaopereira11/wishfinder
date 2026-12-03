import { formatMoney } from "@/lib/format";
import type { AlertReason } from "@/lib/types";

export interface AlertNotification {
  alertId: number;
  title: string;
  url: string;
  currency: string;
  reason: AlertReason;
  referencePrice: number;
  newPrice: number;
  dropPct: number;
}

/** Envia um e-mail via Resend. Sem RESEND_API_KEY, não envia e o alerta fica só na interface. */
export async function sendAlertEmail(alerts: AlertNotification[]): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.ALERT_EMAIL_FROM;
  const to = process.env.ALERT_EMAIL_TO;
  if (!apiKey || !from || !to || alerts.length === 0) return false;

  const subject =
    alerts.length === 1
      ? `Baixou de preço: ${alerts[0].title}`
      : `${alerts.length} produtos da sua wishlist baixaram de preço`;

  const appUrl = process.env.APP_URL ?? "";
  const items = alerts
    .map((a) => {
      const label =
        a.reason === "target"
          ? "chegou ao seu preço-alvo"
          : `caiu ${a.dropPct.toLocaleString("pt-BR")}%`;
      return `<li style="margin-bottom:12px">
        <a href="${escapeHtml(a.url)}"><strong>${escapeHtml(a.title)}</strong></a><br>
        ${label}: de ${formatMoney(a.referencePrice, a.currency)} para
        <strong>${formatMoney(a.newPrice, a.currency)}</strong>
      </li>`;
    })
    .join("");

  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#1f2933">
    <p>Boa notícia! Pode ser uma boa hora para comprar:</p>
    <ul style="padding-left:18px">${items}</ul>
    ${appUrl ? `<p><a href="${escapeHtml(appUrl)}">Abrir minha wishlist</a></p>` : ""}
  </div>`;

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: to.split(",").map((s) => s.trim()), subject, html }),
  });

  if (!response.ok) {
    console.error("Falha ao enviar e-mail de alerta:", response.status, await response.text());
    return false;
  }
  return true;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
