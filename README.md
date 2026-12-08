# FTD — Perfume store (MERN + Tailwind, plain JavaScript)

Pages: Home, Shop, Product, Cart/Checkout, plus Sign in, Sign up and an Admin panel.

## Run it
You need Node 18+ and MongoDB running locally (or an Atlas URI).

### 1. Server
```
cd server
npm install
cp .env.example .env     # set MONGO_URI and JWT_SECRET
npm run seed             # adds 5 sample perfumes + an admin user
npm run dev              # http://localhost:5000
```
Admin login comes from ADMIN_EMAIL / ADMIN_PASSWORD in `.env`
(default admin@example.com / admin12345). Change it before going live.

### 2. Client
```
cd client
npm install
cp .env.example .env
npm run dev              # http://localhost:5173
```

## What the admin can do
- Add, edit and delete fragrances (price, stock, notes, colour, image URL)
- See every order and change its status (pending → confirmed → shipped → delivered / cancelled)

## Rename the brand
Search for "FTD" in `client/index.html`, `Bottle.jsx`, `Navbar.jsx`, `Footer.jsx`, `Home.jsx`, `Register.jsx`, `TicketThread.jsx`.

## Product photos, notes and payments

**Photos.** In Admin > Products you can add up to 4 photos per fragrance (upload from your
computer, or paste a link). Uploaded photos are shrunk in the browser and saved with the product.
For this to work, in `server/index.js` change

    app.use(express.json());

to

    app.use(express.json({ limit: '10mb' }));

and restart the server.

**Payments.**
- *Cash on delivery* works out of the box.
- *Card* is automatic through Safepay (hosted checkout). Setup:
  1. In `server`, run `npm install @sfpy/node-core`.
  2. Create a Safepay sandbox (test) account, open Developers > API in its dashboard and copy the
     Public API Key and the Private API Secret Key.
  3. Put them in `server/.env` and restart the server:

         SAFEPAY_ENV=sandbox
         SAFEPAY_API_KEY=sec_...
         SAFEPAY_SECRET_KEY=...
         CLIENT_URL=http://localhost:5173

  4. Pay with one of Safepay's test cards. For real payments, get a live Safepay account, then use
     its keys and set `SAFEPAY_ENV=production`. `CLIENT_URL` must be your real website address.
  Until the keys are set, the Card option shows as "Coming soon" at checkout.
- *Easypaisa / JazzCash* are optional and hidden by default. They show up only if you add
  `EASYPAISA_NUMBER` / `JAZZCASH_NUMBER` (and `..._TITLE`) to `.env`. The customer sends the money and
  enters the transaction ID, and you mark the order Paid in Admin > Orders.

Prices are shown in Rs.

## Cart and reviews

The cart is saved in the database for each signed-in customer (so it follows them from phone to laptop).
Visitors who are not signed in are asked to sign in when they add something to the cart.
Customers can leave one star rating and review per fragrance on the product page; admins can delete any
review there. The shop shows the average rating on each card.

## Zelvo Express tracking (booking webhook)

1. In `server/index.js` change the JSON line to (it keeps the raw body so the signature can be checked):

       app.use(express.json({ limit: '10mb', verify: (req, res, buf) => { req.rawBody = buf; } }));

2. In the Zelvo Seller Portal > API & Webhooks set the Callback Webhook URL to
   `https://YOUR-BACKEND.onrender.com/api/orders/zelvo-webhook`, set Webhook Delivery Status to Active,
   and Save. Copy the Signing Secret that appears.
3. On Render add `ZELVO_WEBHOOK_SECRET` with that secret and redeploy.
4. When you book a parcel in Zelvo, type the **Order reference** shown in Admin > Orders as the order
   reference. When Zelvo confirms the booking, the order gets its tracking number, courier and shipped status
   automatically. Use "Send Test Webhook" to check the connection (it reports an unknown reference in the Render logs).

Zelvo's webhook only reports bookings. Live tracking scans need Zelvo's Tracking API.

## SEO and how the site looks in Google

- **Name, logo and description:** set in `client/index.html` (title, description, `WebSite` and `Organization`
  data) and the icons in `client/public/` (`favicon.svg`, `favicon-48.png`, `logo-512.png`, `og-default.png`).
  The included logo is a simple "FTD" placeholder. To use your real logo, replace those files and keep the names.
- **Your website address:** on Cloudflare Pages add the variable `VITE_SITE_URL` (for example
  `https://www.yourdomain.com`, no trailing slash) and redeploy. Until it is set, the share image and the
  name/logo data are left out of the page.
- **Every page** sets its own title, description and share preview. Cart, orders, profile, admin and
  sign-in pages are marked `noindex`. Product pages also send Google the price (PKR), stock and star rating.
- **`/sitemap.xml` and `/robots.txt`** are made automatically by Cloudflare Functions (folder `client/functions`).
  The sitemap lists the home page, the shop and every perfume. It reads them through `VITE_API_URL`.
- **Photos:** each product photo also has a normal address, `/api/products/ID/image/0`, so Google can show it.
- **After deploying:** add your site in Google Search Console, submit `https://YOUR-DOMAIN/sitemap.xml`
  and use "Request indexing" on the home page.
