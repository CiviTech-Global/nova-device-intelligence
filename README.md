# NOVA

An online shop for phones, tablets, watches, earbuds and accessories. You can search, filter and compare products, turn phones and watches in 3D, and, once the API is hosted, buy them.

Live site: <https://civitech-global.github.io/nova-device-intelligence/>

The live site is a **browse-only copy**. GitHub Pages can only serve files, so it has no checkout, accounts or stock levels, and it says so. The same code runs as a full shop when the API is hosted (see [Going live](#going-live)).

## Run it

You need Node 22.18 or newer.

```sh
npm install
npm run dev                                   # storefront only, http://localhost:3000
```

The full shop, with a database built in:

```sh
npm run build:full
WEB_DIR=apps/web/dist-full SEED_STOCK=10 PAY_ON_DELIVERY=true node apps/api/src/server.ts     # http://localhost:8787
```

Data is kept in `.data`. With Docker and real Postgres:

```sh
cp .env.example .env                          # then set POSTGRES_PASSWORD
docker compose up --build
```

To open the admin pages at `/admin`, register on the site, then give that account access. Without Docker, stop the server first, because the built-in database allows one program at a time:

```sh
node apps/api/src/make-admin.ts you@example.com                              # built-in database
docker compose exec shop node apps/api/src/make-admin.ts you@example.com     # Docker
```

## Check it

| Command | What it does |
| --- | --- |
| `npm run typecheck` | Types in all three packages |
| `npm test` | Prices, API and search. The API tests use a real Postgres engine |
| `npm run build:e2e && npm run e2e` | Real browser: buying, accounts, 3D, the Pages copy, accessibility, layout and speed |

To use an installed Chrome, set `PW_CHANNEL=chrome`. Otherwise run `npx playwright install chromium` first.

## Where things are

| Path | What it holds |
| --- | --- |
| `packages/shared` | Catalogue, prices, shop terms and validation, used by both the site and the API |
| `apps/web` | The storefront (Next.js, exported as static files) |
| `apps/api` | Orders, payment, stock, accounts and admin (Hono and Postgres) |
| `studio` | Blender scripts that make every product picture and 3D model |
| `e2e` | Browser tests |
| `legacy` | The original NOVA page, kept unchanged for reference |

More detail: [architecture](docs/architecture.md), [terms to confirm before selling](docs/before-selling.md).

## Going live

Every push to `main` runs all the checks and then publishes the browse-only site. If any check fails, the live site stays as it was.

To take orders:

1. Host the image built by `Dockerfile` anywhere that runs containers, with a Postgres database.
2. Set the variables listed in `.env.example`. Card payment needs a Stripe account, and email needs an SMTP server.
3. In Stripe, add a webhook to `https://<your-domain>/api/webhooks/stripe` for `checkout.session.*` events.
4. Enter real stock in `/admin`. New items start at zero.
5. Work through [before selling](docs/before-selling.md).

The container serves the shop and the API together, so point your domain at it. If you would rather keep GitHub Pages as the front, set the repository variable `API_URL` to `https://<api-host>/api` and set `WEB_ORIGINS=https://civitech-global.github.io` on the API. Some browsers block cookies between different sites, so sign-in is more reliable on a single domain.
