# Wishfinder: wishlist com monitoramento de preço (MVP)

App para cadastrar produtos pelo link. Ele guarda o preço do momento do cadastro, acompanha o preço ao longo do tempo e avisa quando o produto fica mais barato.

**Stack:** Next.js (App Router) + TypeScript, Postgres no Neon e um cron da Vercel para checar os preços.

## Como funciona

1. Você cola o link do produto. Se quiser, também informa um nome e um preço-alvo.
2. O app normaliza o link (no caso da Amazon, fica `https://www.amazon.com.br/dp/<ASIN>`), busca o preço atual e salva:
   - `initial_price`: o preço no momento do cadastro, que vira a referência;
   - o primeiro ponto do histórico (`price_history`).
3. Uma vez por dia, o cron chama `/api/cron/check-prices`. Você também pode clicar em **Checar agora** no card do produto.
4. A cada checagem, a regra de alerta (`src/lib/alertRule.ts`) decide se o usuário deve ser avisado:
   - **Queda:** o preço caiu pelo menos `ALERT_DROP_PERCENT`% (padrão 5%) em relação à referência. A referência começa sendo o preço do cadastro e, depois de cada alerta, passa a ser o preço desse alerta. Assim, você só é avisado de novo se o preço continuar caindo.
   - **Preço-alvo:** o preço chegou ao valor que você definiu. Esse aviso é dado uma vez.
5. O alerta aparece em um painel no topo da página. Se o Resend estiver configurado, também vai por e-mail.

## Fonte de preço

A API de produtos da Amazon mudou: a **PA-API 5 foi descontinuada em 2026** e foi substituída pela **Creators API**. A Creators API exige uma conta aprovada no Programa de Associados e credenciais OAuth geradas no Associates Central.

Por isso, as fontes de preço são plugáveis (`src/lib/providers/`):

| `PRICE_PROVIDER` | O que faz |
|---|---|
| `mock` (padrão) | Simula preços que oscilam e caem com o tempo. Serve para desenvolver e testar os alertas sem nenhuma conta. |
| `amazon` | Adaptador da Creators API em `amazonCreators.ts`. A estrutura está pronta, mas a chamada `GetItems` ainda precisa ser implementada quando você tiver as credenciais. O resto do app não muda. |

Para adicionar outra loja, crie um arquivo em `providers/` que implemente a interface `PriceProvider` e registre-o em `providers/index.ts`.

## Rodando localmente (Windows)

Você precisa do Node.js 22 ou mais recente e de um projeto no Neon.

```powershell
cd "C:\ideia genial"
npm install
copy .env.example .env.local
# edite o .env.local: DATABASE_URL (Neon > Connect) e CRON_SECRET
npm run db:migrate
npm run dev
```

Abra http://localhost:3000, cole um link da Amazon (por exemplo `https://www.amazon.com.br/dp/B0...`) e clique em **Checar agora** algumas vezes. No modo `mock`, o preço muda a cada `MOCK_PRICE_STEP_MINUTES` minutos (padrão: 1), então logo aparece um alerta.

Para testar o cron no seu computador:

```powershell
curl.exe -H "Authorization: Bearer SEU_CRON_SECRET" http://localhost:3000/api/cron/check-prices
```

Testes da lógica (parse de links, regra de alerta e simulador):

```powershell
npm test
```

## Deploy na Vercel

1. Suba a pasta para um repositório no GitHub e importe o repositório na Vercel.
2. Cadastre as mesmas variáveis do `.env.local` em *Settings → Environment Variables*. Também dá para usar a integração Neon da Vercel, que preenche o `DATABASE_URL` sozinha.
3. O `vercel.json` já agenda o cron para todo dia às 11:00 UTC (08:00 em Brasília). No plano Hobby da Vercel, o cron só pode rodar uma vez por dia. Para checar com mais frequência, é preciso o plano Pro.
4. Para enviar e-mails, crie uma conta no [Resend](https://resend.com), verifique um domínio e preencha `RESEND_API_KEY`, `ALERT_EMAIL_FROM` e `ALERT_EMAIL_TO`.

## Estrutura

```
db/schema.sql                  tabelas: products, price_history, alerts
scripts/migrate.mjs            aplica o schema no Neon
src/lib/url.ts                 valida o link e extrai o ASIN
src/lib/alertRule.ts           regra de alerta (função pura, com testes)
src/lib/providers/             fontes de preço (mock, Amazon Creators API)
src/lib/products.ts            cadastro, checagem, histórico e alertas
src/lib/notify.ts              e-mail via Resend
src/app/api/...                rotas REST e o cron
src/app/page.tsx               interface da wishlist
src/components/                formulário, cards, gráfico e painel de alertas
tests/                         testes com node:test
```

### API

| Método | Rota | Uso |
|---|---|---|
| GET | `/api/products` | Lista os produtos com o histórico |
| POST | `/api/products` | Cadastra `{ url, title?, targetPrice? }` |
| PATCH | `/api/products/:id` | Altera o `targetPrice` |
| DELETE | `/api/products/:id` | Remove o produto |
| POST | `/api/products/:id/check` | Checa o preço agora |
| GET | `/api/alerts` | Lista os alertas |
| PATCH | `/api/alerts` / `/api/alerts/:id` | Marca alertas como lidos |
| GET | `/api/cron/check-prices` | Checa todos os produtos (exige `CRON_SECRET`) |

## Limites do MVP e próximos passos

- **Um usuário só, sem login.** Para ter vários usuários, adicione autenticação (por exemplo, Neon Auth ou Auth.js) e uma coluna `user_id` em `products`.
- **Amazon real:** implementar `GetItems` na Creators API assim que a conta de Associado for aprovada.
- **Outras lojas:** criar novos providers. Prefira sempre APIs oficiais ou de afiliados, porque fazer scraping de lojas costuma violar os termos de uso.
- **Links curtos** (`amzn.to`) ainda não são aceitos. Seria preciso seguir o redirecionamento no servidor.
