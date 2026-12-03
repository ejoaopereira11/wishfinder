"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatDateTime, formatMoney } from "@/lib/format";
import type { Product } from "@/lib/types";
import { callApi } from "./api";
import { Sparkline } from "./Sparkline";

export function ProductCard({ product }: { product: Product }) {
  const router = useRouter();
  const [busy, setBusy] = useState<null | "check" | "delete" | "target">(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [editingTarget, setEditingTarget] = useState(false);
  const [targetInput, setTargetInput] = useState(product.targetPrice?.toString().replace(".", ",") ?? "");

  const money = (value: number) => formatMoney(value, product.currency);
  const changePct = ((product.currentPrice - product.initialPrice) / product.initialPrice) * 100;
  const badgeClass = changePct < -0.005 ? "badge-down" : changePct > 0.005 ? "badge-up" : "badge-flat";
  const badgeText =
    Math.abs(changePct) < 0.005
      ? "sem variação"
      : `${changePct > 0 ? "▲" : "▼"} ${Math.abs(changePct).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}% desde o cadastro`;

  async function run(kind: "check" | "delete" | "target", path: string, init: RequestInit) {
    setBusy(kind);
    setError(null);
    const result = await callApi(path, init);
    setBusy(null);
    if (!result.ok) setError(result.error ?? "Algo deu errado.");
    if (kind === "target" && result.ok) setEditingTarget(false);
    router.refresh();
  }

  return (
    <article className="card">
      <div className="card-top">
        {product.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="thumb" src={product.imageUrl} alt="" />
        ) : (
          <div className="thumb" aria-hidden>🛍️</div>
        )}
        <div>
          <div className="store">{product.store}</div>
          <a className="card-title" href={product.url} target="_blank" rel="noreferrer">
            {product.title}
          </a>
        </div>
      </div>

      <div className="price-row">
        <span className="price">{money(product.currentPrice)}</span>
        <span className={`badge ${badgeClass}`}>{badgeText}</span>
      </div>

      <div className="meta">
        <div>
          <span>No cadastro</span>
          <strong>{money(product.initialPrice)}</strong>
        </div>
        <div>
          <span>Menor preço</span>
          <strong>{money(product.lowestPrice)}</strong>
        </div>
        <div>
          <span>Preço-alvo</span>
          {editingTarget ? (
            <form
              className="target-edit"
              onSubmit={(e) => {
                e.preventDefault();
                run("target", `/api/products/${product.id}`, {
                  method: "PATCH",
                  body: JSON.stringify({ targetPrice: targetInput }),
                });
              }}
            >
              <input
                autoFocus
                inputMode="decimal"
                value={targetInput}
                onChange={(e) => setTargetInput(e.target.value)}
                aria-label="Preço-alvo"
              />
              <button className="btn-link" type="submit" disabled={busy !== null}>ok</button>
            </form>
          ) : (
            <button className="btn-link" onClick={() => setEditingTarget(true)}>
              {product.targetPrice !== null ? money(product.targetPrice) : "definir"}
            </button>
          )}
        </div>
      </div>

      <Sparkline points={product.history} />

      {(error || product.lastError) && <p className="error">{error ?? product.lastError}</p>}

      <div className="card-foot">
        <span>Checado em {formatDateTime(product.lastCheckedAt)}</span>
        <div className="card-actions">
          <button
            className="btn-ghost"
            disabled={busy !== null}
            onClick={() => run("check", `/api/products/${product.id}/check`, { method: "POST" })}
          >
            {busy === "check" ? "Checando..." : "Checar agora"}
          </button>
          {confirmDelete ? (
            <button
              className="btn-ghost btn-danger"
              disabled={busy !== null}
              onClick={() => run("delete", `/api/products/${product.id}`, { method: "DELETE" })}
              onBlur={() => setConfirmDelete(false)}
            >
              Confirmar
            </button>
          ) : (
            <button className="btn-ghost" disabled={busy !== null} onClick={() => setConfirmDelete(true)}>
              Remover
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
