import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Wishfinder",
  description: "Cadastre produtos pelo link e receba alertas quando o preço cair.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
