# FD Scents — Perfume store (MERN + Tailwind, plain JavaScript)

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
The name lives in `client/src/seo.js`, `client/index.html`, `client/public/manifest.webmanifest` and the logo in `client/src/components/Logo.jsx` (FD on top, Scents underneath; also used by `Bottle.jsx`).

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

## Courier: Insta World

Orders ship with Insta World. Create an API key in the Insta World portal (API Access) and add it to the
server settings:

    INSTAWORLD_API_KEY=iw_...
    INSTAWORLD_LOCATION_ID=      (only if your account has several pickup locations)
    INSTAWORLD_PREPAID_TYPE=     (payment type for orders already paid online; copy the exact value from the
                                  Insta World API docs, e.g. the word they list next to "cod")
    INSTAWORLD_PREPAID_AMOUNT=0  (amount the courier collects on a prepaid parcel; normally 0)

Without INSTAWORLD_PREPAID_TYPE, cash-on-delivery orders book as before and paid-online orders show a message asking you
to set it (or to book them in the Insta World portal). Orders paid by card / Easypaisa / JazzCash must be marked Paid first.

Then in Admin > Orders you can book a parcel with one button, download the label, cancel a parcel that has not
been picked up, and refresh the status. Customers see live courier status on their Orders page. At checkout
the City field suggests the cities Insta World delivers to. The key stays on the server only.

## SEO and how the site looks in Google

- **Name, logo and description:** set in `client/index.html` (title, description, `WebSite` and `Organization`
  data) and the icons in `client/public/` (`favicon.svg`, `favicon-48.png`, `logo-512.png`, `og-default.png`).
  The included icon is a gold "FD" monogram on black. To use your real logo, replace those files and keep the names.
- **Your website address:** on Cloudflare Pages add the variable `VITE_SITE_URL` (for example
  `https://www.yourdomain.com`, no trailing slash) and redeploy. Until it is set, the share image and the
  name/logo data are left out of the page.
- **Every page** sets its own title, description and share preview. Cart, orders, profile, admin and
  sign-in pages are marked `noindex`. Product pages also send Google the price (PKR), stock and star rating.
- **`/sitemap.xml` and `/robots.txt`** are made automatically by Cloudflare Functions (folder `client/functions`).
  The sitemap lists the home page, the shop and every perfume. It reads them through `VITE_API_URL`.
- **Photos:** each product photo also has a normal address, `/api/products/ID/image/0`, so Google can show it.
- **Google Search Console (one-time setup, after deploying):**
  1. Open https://search.google.com/search-console and click **Add property** > **URL prefix**, then enter your full
     address, e.g. `https://www.yourdomain.com/`.
  2. Choose the **HTML tag** verification method. Google shows a line like
     `<meta name="google-site-verification" content="AbC123..." />`. Copy only the part inside `content="..."`.
  3. On Cloudflare Pages add the variable `VITE_GOOGLE_SITE_VERIFICATION` with that value and redeploy
     (the build puts the tag in the page for you). Back in Search Console press **Verify**.
  4. Go to **Sitemaps**, type `sitemap.xml` and press Submit.
  5. Go to **URL Inspection**, paste your home page address and press **Request indexing**.
  Private pages (cart, orders, admin, sign-in...) are blocked in `robots.txt` and marked `noindex`.
  Note: `/sitemap.xml` and `/robots.txt` are Cloudflare Functions, so they only work on Cloudflare Pages
  (not on Vercel, which `vercel.json` would suggest).

## Parcel weight (Insta World)

Every fragrance has a **Weight (grams, packed)** field in Admin > Products (default 300 g). When an order is placed the weight
is saved on each order line, and "Book with Insta World" sends it as `kg` (kilograms of one bottle) on every item,
which is what Insta World's API requires.

## Banners and offers

Admin > **Banners & offers** adds:
- a **top strip** (rotates with "Pay on delivery on every order"),
- **big slides** at the start of the home slider,
- **offer tiles** under the home slider.

Each one can have a button link, a colour, an optional photo and an end date (it hides itself after that).
Put stars around words in a title to show them in italics, like `Winter sale *30% off*`.
Setting an **Old price** on a fragrance shows a sale badge (-X%) and a crossed-out price in the shop.

## Security: validation and rate limits

- **Server-side validation:** the server checks everything the browser sends (`server/validate.js`): types, lengths,
  email and phone format, quantities, ids, ratings, product fields and photos. Bad input gets a clear 400 message.
  Passwords must now be 8 to 72 characters. The browser's own checks are only a convenience.
- **Rate limits** (`server/rateLimit.js`): general API limit, failed sign-ins (per address and per account),
  sign-ups, orders, support messages, reviews and email sending. Request bodies are capped at 100 KB (10 MB only for
  product and banner photos).
- **Important when you deploy:** if the server sits behind a host or proxy (Render, Railway, Cloudflare, Nginx...),
  add `TRUST_PROXY=1` to `server/.env`. Without it every visitor looks like one address and the limits can block
  everybody at once.
- After pulling this update run `npm install` in `server` (it adds `express-rate-limit` and `nodemailer`).

## Email offers (opt-in) and sending to subscribers

- At sign-up there is an **unticked** box: "Email me about new fragrances, offers and sales." Only customers who tick it
  are subscribers. Existing customers are not subscribed. Customers can change this in **Profile**, or with the
  **Unsubscribe** link in every email (`/unsubscribe/<key>`).
- To send: **Admin > Email**. Write a subject and a message, press **Send test to me**, then **Send to N customers**.
  It goes to subscribers only, one separate email each, at a gentle pace, and the page shows progress and failures.
- Set up an email account in `server/.env` (any SMTP service: Gmail app password, Brevo, Zoho, your host's mail):

      SMTP_HOST=smtp.gmail.com
      SMTP_PORT=587
      SMTP_USER=you@gmail.com
      SMTP_PASS=your-app-password
      MAIL_FROM=FD Scents <you@gmail.com>
      PUBLIC_API_URL=https://your-api-domain.com/api     (optional: adds one-click unsubscribe in Gmail)
      MAIL_DELAY_MS=400                                  (optional: pause between emails)

  Free mailboxes allow only a few hundred emails a day. For a big list use a bulk email service (Brevo, Mailgun, SES).
  If the server restarts while sending, the email is marked "Stopped" and the rest are not sent.

### How to set up email (SMTP)

**Option A: Gmail (quick, about 500 emails a day)**
1. Sign in to the Gmail account you will send from and turn on **2-Step Verification** (Google Account > Security).
2. Open https://myaccount.google.com/apppasswords, create an app password called "FD Scents" and copy the 16 letters (no spaces).
3. In `server/.env`: `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, `SMTP_USER=you@gmail.com`, `SMTP_PASS=<the 16 letters>`,
   `MAIL_FROM=FD Scents <you@gmail.com>`.

**Option B: Brevo (free 300 emails a day, better for inboxes)**
1. Create a free account at brevo.com and verify your sender email.
2. Go to **SMTP & API** > **SMTP** and generate an SMTP key.
3. In `server/.env`: `SMTP_HOST=smtp-relay.brevo.com`, `SMTP_PORT=587`, `SMTP_USER=<the SMTP login shown on that page>`,
   `SMTP_PASS=<the SMTP key>`, `MAIL_FROM=FD Scents <your verified sender email>`.

Then restart the server, open **Admin > Email** and press **Send test to me**. When you deploy, add the same variables in your
hosting dashboard (the `.env` file is not uploaded).

## Policies

`/privacy` (Privacy policy) and `/returns` (refund within 48 hours of delivery, exchange only after that) are public pages linked
from the footer, the cart and sign-up. The wording lives in `client/src/pages/PrivacyPolicy.jsx` and `ReturnPolicy.jsx`.

## Delivery charge

**Admin > Settings**: tick **Free delivery**, or untick it and type the delivery charge in Rs. The charge is added to every new
order at checkout (the server works it out, so it cannot be changed from the browser). Old orders keep the charge they were
placed with. Cash-on-delivery parcels book with the full total (items + delivery).

## Logo in Google search results

Google shows the small round logo next to your site name from `/favicon.ico` (also `favicon.svg`, `favicon-48.png`, `favicon-96.png`).
After you deploy, open Search Console > URL Inspection, enter your home page and press **Request indexing**. Google can take
a few days to a few weeks to swap the grey globe for your logo.

## Forgot password

Customers use **Sign in > Forgot your password?**. The link is emailed (valid 30 minutes, single use), so the SMTP settings above must be in `server/.env`. Without them no email can be sent.

## Meta Pixel and Conversions API

- The pixel is in `client/index.html`. The website sends PageView, ViewContent, AddToCart, InitiateCheckout and Purchase.
- Purchase is sent once per order, with the order id as its event id. A card order is counted only once it is paid.
- To also send Purchase from the server (Conversions API), add to `server/.env`:

      META_PIXEL_ID=your pixel id
      META_CAPI_TOKEN=access token made in Events Manager > Settings > Conversions API
      META_TEST_EVENT_CODE=TEST12345   # only while testing, then remove

  The token is a secret: it lives only on the server, never in the website. Browser and server send the same event id, so Meta counts each purchase once.

## Security notes

- `JWT_SECRET` should be a random value of 32+ characters and `ADMIN_PASSWORD` a strong password. The server prints a warning at start if they are weak.
- `.env` must never be committed. If it ever was, change every secret in it.

## FAQ and pages, Google Analytics, Merchant Center
- **Admin > FAQ & pages**: questions show at `/faq`; pages show at `/page/your-address` and are listed under the FAQ.
- **GA4**: add `VITE_GA4_ID=G-XXXXXXXXXX` to the site's variables and redeploy. In GA4 > Data streams > Enhanced measurement, switch OFF "Page changes based on browser history events" (the site sends page views itself).
- **Merchant Center**: add `https://your-site/merchant.xml` as a scheduled fetch data source (country Pakistan, currency PKR), and set shipping and return policy there. The feed runs as a Cloudflare Pages Function, like the sitemap. Products without a photo are left out.
