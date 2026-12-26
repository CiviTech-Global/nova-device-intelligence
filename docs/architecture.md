# Architecture

## The shape of it

```
packages/shared   catalogue, prices, terms, validation     no I/O, used by both sides
apps/web          static files                             works with or without the API
apps/api          one Node process and Postgres            can also serve the static files
studio            Blender and sharp                        run by hand; output is committed
```

The storefront is always a static export. One build setting, `API_URL`, decides whether it is a browse-only copy or a full shop. When it is empty, the pages leave out everything that needs a server: checkout, sign-in, stock and reviews.

## Decisions worth knowing

**One place computes totals.** `packages/shared/src/pricing.ts` works in whole cents and is the only code that does. The browser uses it to show a total. The API runs it again with database prices and refuses the order if the two differ, so nobody is charged a price they did not see.

**Stock cannot go below zero.** An order takes stock with one conditional update per item, always in the same item order, inside one transaction. If any item is short, everything is released. The database also has a check constraint. A test has 12 shoppers buy the last 5 of something at once.

**One submission, one order.** Each checkout sends an `Idempotency-Key`. A retry or double click gets the first order back.

**Payment is confirmed only by Stripe.** Card details are entered on Stripe's page and never reach this code. An order stays "waiting for payment" until a signed webhook, or a direct lookup with Stripe, says it is paid. Unpaid orders give their stock back when the session expires. A sweep every five minutes picks up missed webhooks. To use another gateway, implement the `Payments` interface in `apps/api/src/payments.ts`.

**Nothing is invented.** There are no made-up ratings, sales counts or stock levels. "Most bought" appears only when there are real sales, and reviews need a delivered order.

**The visitor's own things live in the browser.** The bag, wishlist, comparison and recently viewed list are in `localStorage` and are copied to the account after sign-in. Changes not yet sent win over the saved copy.

## Security

- Passwords use scrypt with a random salt. Session tokens are stored only as hashes, in `HttpOnly`, `SameSite=Lax`, `__Host-` cookies.
- State-changing requests from other origins are refused. Request bodies are limited in size and checked with zod.
- Sign-in, registration, password reset, checkout and order lookup are rate limited. The limits are kept in memory, so use a shared store before running more than one API process.
- Guest orders open only with a random key in the link. Admin routes check the role on the server.
- Every page carries a Content-Security-Policy that lists a hash for each inline script (`apps/web/scripts/postbuild.mjs`).
- Production refuses to start without a Postgres address, or with half of the Stripe settings.

## Pictures and 3D

`studio/devices.py` builds each device from its published measurements. `render.py` path-traces 208 stills and 8 campaign scenes, and exports 13 models. `media.mjs` turns those into AVIF, WebP and compressed GLB files.

```sh
node studio/art.mjs                                                        # wallpapers and marks
blender -b --factory-startup -P studio/render.py -- stills [product ...]   # also: scenes, glb
node studio/media.mjs                                                      # writes apps/web/public
```

The viewer loads three.js only when it comes near the screen. It renders only when something changes, lowers its resolution on slow hardware, and leaves the still in place if WebGL is missing.

## Adding a product

1. Add it to `packages/shared/src/catalog.ts`, with sources, and its colours to `finishes.json`.
2. Add its geometry to `studio/devices.py`, then render and run `media.mjs`. Real photographs work too: save them as `<product>--<finish>--<shot>.png` in `studio/out`.
3. The API adds the new versions at its next start, with zero stock.

After the first start, the database holds the live prices and stock. Changing a price in the catalogue does not change it there; use `/admin`.
