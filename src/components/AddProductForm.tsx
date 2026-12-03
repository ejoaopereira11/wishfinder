"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { callApi } from "./api";

export function AddProductForm() {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [targetPrice, setTargetPrice] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    const result = await callApi("/api/products", {
      method: "POST",
      body: JSON.stringify({ url, title, targetPrice }),
    });
    setSaving(false);
    if (!result.ok) {
      setError(result.error ?? "Não foi possível cadastrar.");
      return;
    }
    setUrl("");
    setTitle("");
    setTargetPrice("");
    router.refresh();
  }

  return (
    <section className="panel">
      <h2>Adicionar produto</h2>
      <form className="form" onSubmit={onSubmit}>
        <div className="field">
          <label htmlFor="url">Link do produto</label>
          <input
            id="url"
            type="url"
            required
            placeholder="https://www.amazon.com.br/dp/B0..."
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="title">Nome (opcional)</label>
          <input id="title" placeholder="Ex.: Fone Bluetooth" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="target">Preço-alvo (opcional)</label>
          <input
            id="target"
            inputMode="decimal"
            placeholder="R$ 0,00"
            value={targetPrice}
            onChange={(e) => setTargetPrice(e.target.value)}
          />
        </div>
        <button className="btn-primary" type="submit" disabled={saving}>
          {saving ? "Salvando..." : "Adicionar"}
        </button>
      </form>
      {error && <p className="error">{error}</p>}
      <p className="hint">O preço do momento do cadastro fica salvo como referência para os alertas.</p>
    </section>
  );
}
