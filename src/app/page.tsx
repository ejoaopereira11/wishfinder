import { AddProductForm } from "@/components/AddProductForm";
import { AlertsPanel } from "@/components/AlertsPanel";
import { ProductCard } from "@/components/ProductCard";
import { listAlerts, listProducts } from "@/lib/products";
import type { Alert, Product } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function Home() {
  let products: Product[] = [];
  let alerts: Alert[] = [];
  let loadError: string | null = null;

  try {
    [products, alerts] = await Promise.all([listProducts(), listAlerts()]);
  } catch (error) {
    console.error(error);
    loadError =
      "Não consegui acessar o banco de dados. Confira o DATABASE_URL no .env.local e rode `npm run db:migrate`.";
  }

  const falling = products.filter((p) => p.currentPrice < p.initialPrice).length;

  return (
    <main className="container">
      <header className="header">
        <div>
          <h1>Wishfinder</h1>
          <p>Cadastre pelo link e receba um aviso quando o preço cair.</p>
        </div>
        <div className="stats">
          <div className="stat">
            <strong>{products.length}</strong>
            <span>monitorados</span>
          </div>
          <div className="stat">
            <strong>{falling}</strong>
            <span>abaixo do cadastro</span>
          </div>
        </div>
      </header>

      {loadError && (
        <section className="panel alerts">
          <p className="error" style={{ margin: 0 }}>{loadError}</p>
        </section>
      )}

      <AlertsPanel alerts={alerts} />
      <AddProductForm />

      {products.length === 0 && !loadError ? (
        <div className="empty">Nenhum produto ainda. Cole o link de um produto acima para começar.</div>
      ) : (
        <div className="grid">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </main>
  );
}
