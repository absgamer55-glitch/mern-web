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
