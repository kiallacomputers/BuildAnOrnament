# Print a Bauble

A Nuxt 4 editor for designing a Christmas ornament, previewing it in 3D and purchasing a binary STL through Stripe Checkout.

New ornaments are flat silhouettes with through-cut decorations and stencilled lettering. Small bridges keep the centres of letters and digits attached.

On a round bauble, select **Open frame** for a hollow outline with supported lettering and ornaments, or **Raised details** for a solid backing with a 1.2 mm raised design. A raised-detail purchase includes the whole STL plus aligned backing and detail STLs for filament assignment. Use the **Stencil** style for details cut through a solid backing on any of the 12 outlines.

Open-frame lettering refits to the rim as you move it. Choose from 18 fonts grouped by style. You can place decorations anywhere inside the frame. Short joins attach pieces that would otherwise float. The open-frame hanger is an outside hoop fixed at the top. The fonts are bundled with their SIL Open Font Licenses in `public/fonts`.

Choose a preset or start with any of the 12 outlines. Set a border, hanger, preview colour, lettering size and second text line. Use **Arrange** to drag text and cutouts, or select an item and move it with the arrow buttons. Add up to eight extra objects and resize, rotate, duplicate or remove them. The editor clips cutouts inside the ornament edge and keeps material around a punched hanging hole.

## Run locally

Use Node.js 22 or a newer supported LTS version.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. The editor works immediately. It saves the draft in the current browser.

## Enable checkout

Copy `.env.example` to `.env`. Set `NUXT_STRIPE_SECRET_KEY` to a Stripe test-mode secret key for local testing. Leave `NUXT_SITE_URL=http://localhost:3000` for local use. Restart the dev server after editing the file.

Stripe charges **A$4.95 (AUD)** for each custom STL. When changing the price, update the storefront price in `shared/ornament.mjs` and add a new product version in `server/utils/checkout.ts` so existing orders still validate against their original price and currency.

The **Red stocking** preset pairs a cranberry body with a white cuff. Choosing a separate cuff colour includes the whole stocking STL and two aligned part STLs in the same purchase. Import the body and cuff together as one multipart model to assign each part its filament colour. STL files carry geometry, with colours assigned in the slicer.

The checkout redirects back to the store after payment. The server verifies the Stripe session, checks the browser's purchase cookie and regenerates the original design stored in session metadata. Customers can bookmark the completion page and download again from the same browser for 30 days. There is no account or email recovery flow. STL geometry is in millimetres. Preview colours are illustrative because STL does not encode colour.

## Deploy

Run `npm run build`, then run `node .output/server/index.mjs` on a Node host. Set `NUXT_SITE_URL` to the public HTTPS origin and `NUXT_STRIPE_SECRET_KEY` through the host's secrets settings. The production server uses runtime environment variables. Use a test-mode key on staging and verify an end-to-end test payment before switching to a live key.

The checkout design follows [Stripe Checkout fulfilment](https://docs.stripe.com/checkout/fulfillment) for server-side session checks. This implementation checks synchronously when the customer returns and only enables card payments. It does not send email or fulfil orders in the background.

The included Playfair Display font is distributed under the SIL Open Font License in `public/fonts/OFL.txt`.
