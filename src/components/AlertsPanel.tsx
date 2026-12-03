"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatDateTime, formatMoney } from "@/lib/format";
import type { Alert } from "@/lib/types";
import { callApi } from "./api";

export function AlertsPanel({ alerts }: { alerts: Alert[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const unread = alerts.filter((a) => !a.readAt);
  if (unread.length === 0) return null;

  async function markRead(path: string) {
    setBusy(true);
    await callApi(path, { method: "PATCH" });
    setBusy(false);
    router.refresh();
  }

  return (
    <section className="panel alerts" aria-live="polite">
      <div className="alerts-head">
        <h2>🔔 {unread.length === 1 ? "1 produto baixou de preço" : `${unread.length} produtos baixaram de preço`}</h2>
        {unread.length > 1 && (
          <button className="btn-link" disabled={busy} onClick={() => markRead("/api/alerts")}>
            Marcar todos como lidos
          </button>
        )}
      </div>
      {unread.map((alert) => (
        <div className="alert-item" key={alert.id}>
          <div>
            <a href={alert.productUrl} target="_blank" rel="noreferrer">
              <strong>{alert.productTitle}</strong>
            </a>
            <div>
              {alert.reason === "target" ? "Chegou ao seu preço-alvo" : `Caiu ${alert.dropPct.toLocaleString("pt-BR")}%`}
              : {formatMoney(alert.referencePrice)} → <strong>{formatMoney(alert.newPrice)}</strong>
              <span className="hint"> · {formatDateTime(alert.createdAt)}</span>
            </div>
          </div>
          <button className="btn-ghost" disabled={busy} onClick={() => markRead(`/api/alerts/${alert.id}`)}>
            Ok, vi
          </button>
        </div>
      ))}
    </section>
  );
}
